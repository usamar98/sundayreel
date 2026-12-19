import { brand, bridgeSignal } from "../lib/brand";
import { test, expect } from "@playwright/test";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import type { EventRow } from "../lib/model";
import { bridgePolicy, browserConfig } from "../lib/pixel-bridge";

const base = process.env.BASE || "http://127.0.0.1:3210";
test("public measurement honors consent, strips private input and counts a book turn", async ({
  page,
}) => {
  test.skip(
    new URL(base).hostname !== "127.0.0.1" || process.env.REEL_MODE === "cloud",
    "Only inspect the local test database",
  );
  const external: string[] = [];
  await page.route("**/*", async (route) => {
    const u = new URL(route.request().url());
    if (u.origin === base || !u.protocol.startsWith("http"))
      return route.continue();
    external.push(u.hostname);
    return route.abort();
  });
  const probe = "private-probe-" + Date.now();
  await page.goto(
    "/?utm_source=instagram&utm_medium=paid_social&utm_campaign=party&utm_content=" +
      probe,
  );
  const opt = page.getByLabel("Allow optional analytics and ad measurement");
  await expect(opt).not.toBeChecked();
  expect(
    await page.evaluate(() => localStorage.getItem("sr-visitor")),
  ).toBeNull();
  const optRequest = page.waitForResponse((r) =>
    r.url().endsWith("/api/consent"),
  );
  await opt.check();
  expect((await optRequest).ok()).toBe(true);
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("sr-visitor")))
    .toBeTruthy();
  const visitor = await page.evaluate(() =>
    localStorage.getItem("sr-visitor")!,
  );
  const journey = createHash("sha256")
    .update("visitor:" + visitor)
    .digest("hex");
  const db = new DatabaseSync(
    path.resolve(process.env.REEL_DATA || ".private", "reel.sqlite"),
    { readOnly: true },
  );
  try {
    const events = () =>
      db
        .prepare(
          "SELECT body FROM records WHERE kind='event' AND json_extract(body,'$.journey')=?",
        )
        .all(journey)
        .map((row) => JSON.parse(String(row.body)) as EventRow);
    await expect
      .poll(() => events().map((r) => r.event))
      .toContain("public_visit");
    await page.locator(".shelfHead nav button").first().click();
    await page.locator(".giftPhone button").click();
    await page.locator(".giftPhone textarea").fill(probe);
    await page.locator(".giftPhone .row button").first().click();
    await expect
      .poll(() => events().map((r) => r.event))
      .toEqual(expect.arrayContaining(["story_selected", "reveal_demo"]));
    expect(events().filter((r) => r.event === "reveal_demo")).toMatchObject([
      { device: "mobile", path: "/" },
    ]);
    expect(events().map((r) => r.event)).not.toContain("gift_opened");
    expect(events().map((r) => r.event)).not.toContain("recipient_reply");
    await page.goto("/de/erinnerungsbuch?private=" + probe);
    await expect(page.locator(".rb-spread")).toBeVisible();
    await expect
      .poll(() => events().map((r) => r.event))
      .toContain("book_open");
    await page.locator(".rb-nav>button").last().click();
    await expect
      .poll(() => events().map((r) => r.event))
      .toContain("book_turn");
    const count = events().length;
    for (const [name, pathname, privacy] of [
      ["payment", "/pricing", ""],
      ["book_open", "/de/geschenk", ""],
      ["public_visit", "/gift#" + probe, ""],
      ["sample_play", "/", "dnt"],
      ["public_visit", "/", "sec-gpc"],
    ]) {
      const response = await page.request.post("/api/event", {
        headers: { origin: base, ...(privacy ? { [privacy]: "1" } : {}) },
        data: { consent: true, visitor, name, path: pathname, filename: probe },
      });
      expect(response.ok()).toBeTruthy();
    }
    const rows = events();
    expect(rows).toHaveLength(count);
    expect(
      rows.every((row) => row.campaign === "party" && row.scope === "test"),
    ).toBeTruthy();
    expect(rows.find((row) => row.event === "book_turn")).toMatchObject({
      path: "/de/erinnerungsbuch",
      attribution: {
        source: "instagram",
        medium: "paid_social",
        campaign: "party",
      },
    });
    expect(JSON.stringify(rows)).not.toContain(probe);
    expect(JSON.stringify(rows)).not.toContain(visitor);
    expect((await page.request.get("/measurement")).status()).toBe(404);
    expect(await page.locator('iframe[src="/measurement"]').count()).toBe(0);
    await page.goto("/pricing");
    await expect(opt).toBeChecked();
    const revoke = page.waitForResponse((r) =>
      r.url().endsWith("/api/consent"),
    );
    await opt.uncheck();
    expect((await revoke).ok()).toBeTruthy();
    expect(
      await page.evaluate(() => [
        localStorage.getItem("sr-visitor"),
        sessionStorage.getItem("sr-utm"),
      ]),
    ).toEqual([null, null]);
    expect(external).toEqual([]);
  } finally {
    db.close();
  }
});

// Every endpoint below is intercepted in memory, including each external SDK.
// An attempt to load any unrecognized network resource fails the test.
test("the isolated ad frame dispatches only anonymous, deduplicated events", async ({
  page,
}) => {
  const origin = "https://scenes-of-us.invalid";
  const frameSource = await readFile("public/measurement.js", "utf8");
  const config = browserConfig({
    META_BROWSER_PIXEL_ID: "112233445566",
    SNAP_PIXEL_ID: "abcdef1234567890",
    TIKTOK_PIXEL_ID: "ABCDE12345678",
    GA4_MEASUREMENT_ID: "G-ABCDE12345",
    GOOGLE_ADS_ID: "AW-1122334455",
    GOOGLE_ADS_CONVERSION_LABEL: "abcde_6789",
  });
  const ids = encodeURIComponent(
    JSON.stringify({ ...config, brand, ready: bridgeSignal }),
  );
  const fetched: string[] = [];
  const unexpected: string[] = [];
  const probe = "secret-scene-" + Date.now();
  await page.route("**/*", async (route) => {
    const u = new URL(route.request().url());
    if (u.origin === origin && u.pathname === "/") {
      return route.fulfill({
        contentType: "text/html",
        body:
          '<script>window.bridgeReady=false;addEventListener("message",e=>{if(e.data===' +
          JSON.stringify(bridgeSignal) +
          ')window.bridgeReady=true})</script><iframe sandbox="allow-scripts" referrerpolicy="no-referrer" src="/measurement"></iframe>',
      });
    }
    if (u.origin === origin && u.pathname === "/measurement")
      return route.fulfill({
        contentType: "text/html",
        headers: {
          "Content-Security-Policy": bridgePolicy,
          "Referrer-Policy": "no-referrer",
          "X-Frame-Options": "SAMEORIGIN",
        },
        body:
          '<script src="/measurement.js" data-settings="' + ids + '"></script>',
      });
    if (u.origin === origin && u.pathname === "/measurement.js")
      return route.fulfill({
        contentType: "text/javascript",
        body: frameSource,
      });
    if (
      [
        "sc-static.net",
        "www.googletagmanager.com",
        "connect.facebook.net",
        "analytics.tiktok.com",
      ].includes(u.hostname)
    ) {
      fetched.push(u.hostname);
      if (route.request().headers().referer || u.href.includes(probe))
        unexpected.push("Leaked referrer");
      return route.fulfill({
        contentType: "text/javascript",
        body: "/* local stub */",
      });
    }
    unexpected.push(u.hostname);
    return route.abort();
  });
  await page.goto(origin + "/?memory=" + probe);
  await expect
    .poll(() => page.evaluate(() => Reflect.get(window, "bridgeReady")))
    .toBe(true);
  const frame = page.frames().find((f) => f.url() === origin + "/measurement")!;
  expect(
    await frame.evaluate(() => {
      try {
        void parent.document.title;
        return false;
      } catch {
        return true;
      }
    }),
  ).toBe(true);
  const id = "b".repeat(64);
  await page.evaluate(
    ({ id, probe }) => {
      const frame = document.querySelector("iframe")!.contentWindow!;
      const purchase = {
        id,
        name: "Purchase",
        value: 64.9,
        currency: "EUR",
        url: probe,
        secret: probe,
      };
      frame.postMessage(purchase, "*");
      frame.postMessage(purchase, "*");
      frame.postMessage(
        { ...purchase, id: "c".repeat(64), name: "ForbiddenEvent" },
        "*",
      );
      frame.postMessage(
        { ...purchase, id: "d".repeat(64), currency: "XYZ" },
        "*",
      );
      frame.postMessage(
        { id: "e".repeat(64), name: "MemoryBookOpened", personal: probe },
        "*",
      );
    },
    { id, probe },
  );
  const captured = () =>
    frame.evaluate(() => ({
      meta: Reflect.get(window, "fbq").queue.map((args: unknown[]) =>
        Array.from(args),
      ),
      snap: Reflect.get(window, "snaptr").queue.map((args: unknown[]) =>
        Array.from(args),
      ),
      google: Reflect.get(window, "dataLayer").map((args: unknown[]) =>
        Array.from(args),
      ),
      tiktok: Array.from(Reflect.get(window, "ttq")) as unknown[][],
    }));
  await expect
    .poll(async () => JSON.stringify(await captured()))
    .toContain("MemoryBookOpened");
  const calls = await captured();
  expect(calls.meta.filter((a: unknown[]) => a[1] === "Purchase")).toEqual([
    ["track", "Purchase", { value: 64.9, currency: "EUR" }, { eventID: id }],
  ]);
  expect(calls.snap.filter((a: unknown[]) => a[1] === "PURCHASE")).toEqual([
    [
      "track",
      "PURCHASE",
      { price: 64.9, currency: "EUR", transaction_id: id, client_dedup_id: id },
    ],
  ]);
  expect(calls.tiktok.filter((a) => a[1] === "Purchase")).toEqual([
    ["track", "Purchase", { value: 64.9, currency: "EUR" }, { event_id: id }],
  ]);
  expect(
    calls.google.filter(
      (a: unknown[]) =>
        a[0] === "event" && ["purchase", "conversion"].includes(a[1] as string),
    ),
  ).toEqual([
    [
      "event",
      "purchase",
      expect.objectContaining({
        currency: "EUR",
        value: 64.9,
        transaction_id: id,
        send_to: config.ga,
        items: [expect.objectContaining({ item_name: brand })],
      }),
    ],
    [
      "event",
      "conversion",
      expect.objectContaining({
        currency: "EUR",
        value: 64.9,
        transaction_id: id,
        send_to: config.ads + "/" + config.label,
      }),
    ],
  ]);
  expect(JSON.stringify(calls)).not.toContain(probe);
  expect(JSON.stringify(calls)).not.toMatch(/ForbiddenEvent|XYZ/);
  expect(fetched).toHaveLength(4);
  expect(unexpected).toEqual([]);
});

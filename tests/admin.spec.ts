import { test, expect } from "@playwright/test";
import { readFile, readdir } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import { append, fitPace, type Asset } from "../lib/timeline";
import { offers } from "../lib/catalog";
import type { Studio } from "../lib/model";

test("isolated email login, private admin render, delivery and sign-out", async ({
  page,
  baseURL,
  browser,
}) => {
  test.skip(
    process.env.REEL_STAGE !== "local" ||
      process.env.REEL_MODE !== "local" ||
      process.env.ENABLE_ADMIN_TEST_MODE !== "1" ||
      process.env.ADMIN_TEST_EMAIL !== "tester@example.test" ||
      !process.env.REEL_DATA?.startsWith("tmp/"),
    "Use an isolated local admin fixture.",
  );
  test.setTimeout(420000);
  expect(new URL(baseURL!).hostname).toBe("127.0.0.1");
  const root = process.env.REEL_DATA!;
  const dir = path.join(root, "mail");
  const files = () => readdir(dir).catch(() => [] as string[]);
  const admin = "/studio?admin=1";
  const headers = { origin: baseURL!, "X-Reel-Sample": "admin-test" };
  const normal = { origin: baseURL! };
  const request = page.request;
  const post = (name: string, data: object = {}, testMode = true) =>
    request.post("/api/" + name, {
      headers: testMode ? headers : normal,
      data,
    });
  async function call<T = Studio>(name: string, data: object = {}) {
    const r = await post(name, data);
    expect(r.status(), name + " " + (r.ok() ? "" : await r.text())).toBe(200);
    return r.json() as Promise<T>;
  }
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  const owner = await (await post("state", {}, false)).json();
  expect(owner.local).toBe(true);
  expect(owner.adminTest).toBeUndefined();
  expect((await post("state")).status()).toBe(403);
  expect(
    (
      await post(
        "admin-export",
        { adminTest: true, email: "tester@example.test" },
        false,
      )
    ).status(),
  ).toBe(403);
  expect((await post("admin-ai", { enabled: true }, false)).status()).toBe(403);
  await page.goto("/de/studio?admin=1");
  await expect(page.getByLabel("Admin-E-Mail")).toBeVisible();
  const before = await files();
  expect(await call("admin-login", { email: "other@example.test" })).toEqual(
    {},
  );
  expect(await files()).toEqual(before);
  const login = async () => {
    const prev = await files();
    await page.goto(admin);
    await page.getByLabel("Admin email").fill("Tester@example.test");
    await btn("Send sign-in link").click();
    await expect(page.getByText(/If the address matches/)).toBeVisible();
    const file = (await files()).find((f) => !prev.includes(f))!;
    const link = await readFile(path.join(dir, file), "utf8");
    expect(new URL(link).origin).toBe(baseURL);
    await page.goto(link);
    await btn("Confirm email and open film").click();
    await expect(page.locator(".adminTools")).toBeVisible();
    expect(
      (await post("verify", { secret: new URL(link).hash.slice(1) })).status(),
    ).toBe(403);
    expect(
      await page.evaluate(() => document.body.scrollWidth <= innerWidth),
    ).toBe(true);
    expect(
      await page.evaluate(() => document.cookie.includes("reel-owner-admin")),
    ).toBe(false);
  };
  await login();
  await page.goto("/studio");
  await expect(page).toHaveURL(/\/studio\?admin=1$/);
  await expect(page.locator(".adminTools")).toBeVisible();
  await btn("Open regular Studio").click();
  await expect(btn("Return to admin test")).toBeVisible();
  expect((await (await post("state", {}, false)).json()).id).toBe(owner.id);
  await btn("Return to admin test").click();
  await expect(page.getByText("Admin test · No payment")).toBeVisible();
  let p = await call("state");
  expect(p.id).not.toBe(owner.id);
  expect(p).toMatchObject({
    adminTest: true,
    adminAI: false,
    ai: false,
    motionEnabled: false,
  });
  expect((await post("checkout")).status()).toBe(403);
  expect((await post("mail", { email: "tester@example.test" })).status()).toBe(
    403,
  );
  const outsider = await browser.newContext({ baseURL });
  expect(
    (await outsider.request.post("/api/state", { headers, data: {} })).status(),
  ).toBe(403);
  await page.getByLabel("Test edition").selectOption("extended");
  await expect(page.locator(".selectedEdition")).toContainText("Keepsake");
  await expect
    .poll(async () => (await call("state")).draft.tier)
    .toBe("extended");
  p = await call("state");
  let d = p.draft;
  d.name = "Mom";
  d.market = "US";
  d.language = "en";
  const lines = [
    "I kept the road map.",
    "We left before breakfast.",
    "You drove slowly.",
    "We stopped for peaches.",
    "I took this photo.",
    "You let me choose the road.",
    "I remember the blue house.",
    "You knew a shortcut.",
    "There was the sea.",
    "We ran down the hill.",
    "I still have those shells.",
    "Thank you for that day.",
  ];
  for (let i = 0; i < offers.extended.min; i++) {
    const data = await readFile(
      "public/stills/" + (i < 9 ? i : "strip-" + (i - 8)) + ".webp",
    );
    const { id } = await call("ticket", { rights: true, bytes: data.length });
    expect(
      (
        await request.put("/api/upload", {
          data,
          headers: { ...headers, "X-Upload": id },
        })
      ).ok(),
    ).toBe(true);
    const photo = await call<Asset>("complete", { id });
    d = append(d, photo.id, lines[i]);
  }
  d = fitPace(d, offers.extended)!;
  d.scenes.at(-1)!.chapter = "Dedication";
  d.scenes.forEach((s) => (s.approved = true));
  p = await call("save", { draft: d, revision: p.revision });
  await page.reload();
  await expect(btn("Keep this opening")).toBeEnabled();
  expect((await post("keep", { revision: p.revision - 1 })).status()).toBe(409);
  const events: string[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith("/api/played")) events.push(r.url());
  });
  await btn("Keep this opening").click();
  await expect(
    page.getByText("Your storyboard", { exact: false }).first(),
  ).toBeVisible();
  expect(events).toHaveLength(0);
  const data = { hash: p.hash, expected: { amount: 0, currency: "usd" } };
  expect((await post("admin-export", data)).status()).toBe(409);
  // Reload the draft after the fixture uploads. Hash-only navigation keeps
  // the previous client-side Studio mounted.
  await page.reload();
  const regions = page.getByLabel("Test region and currency");
  await expect(regions).toBeVisible();
  await expect(regions.locator("option:checked")).toContainText("$0 USD");
  await call("preview", { full: true });
  await page.goto("about:blank");
  await page.goto(admin + "#review");
  const video = page.locator("video").first();
  await expect(video).toBeVisible({ timeout: 130000 });
  await video.evaluate((v) => (v as HTMLVideoElement).play());
  await page.getByText(/I’ve reviewed every line/).click();
  const submit = page.getByRole("button", { name: /Generate as admin · \$0/ });
  await expect(submit).toBeEnabled();
  const [response] = await Promise.all([
    page.waitForResponse((r) => r.url().endsWith("/api/admin-export"), {
      timeout: 15000,
    }),
    submit.click(),
  ]);
  const order = await response.json();
  expect(order.test).toBe(true);
  expect(order.url).toBeUndefined();
  expect(await call("admin-export", data)).toEqual(order);
  await expect(
    page.getByRole("link", { name: "Download MP4", exact: true }),
  ).toBeVisible({ timeout: 220000 });
  p = await call("state");
  expect(p.orders).toHaveLength(1);
  expect(p.orders[0]).toMatchObject({
    status: "test",
    amount: 0,
    tier: "extended",
  });
  const finals = p.jobs.filter((j) => j.kind === "final");
  expect(finals).toHaveLength(1);
  expect(finals[0].vertical).toBeTruthy();
  const db = new DatabaseSync(path.join(root, "reel.sqlite"), {
    readOnly: true,
  });
  try {
    expect(
      db
        .prepare(
          "select count(*) as n from records where kind in ('ledger','orderRef') and id=?",
        )
        .get(order.id)?.n,
    ).toBe(0);
  } finally {
    db.close();
  }
  const asset =
    "/api/media?sample=admin-test&download=1&id=" + finals[0].output;
  expect(
    (await request.get(asset, { headers: { range: "bytes=0-99" } })).headers()[
      "content-type"
    ],
  ).toContain("video/mp4");
  expect((await outsider.request.get(asset)).ok()).toBe(false);
  await btn("Create private gift link").click();
  const link = await page
    .getByLabel("Private link", { exact: true })
    .inputValue();
  const gift = await outsider.newPage();
  await gift.goto(link);
  await gift
    .getByRole("button", { name: "Open your film", exact: true })
    .click();
  await gift
    .locator("video")
    .first()
    .evaluate((v) => (v as HTMLVideoElement).play());
  expect(
    (
      await outsider.request.post("/api/admin-export", { headers, data })
    ).status(),
  ).toBe(403);
  await outsider.close();
  await btn("Sign out of test").click();
  await expect(page.getByLabel("Admin email")).toBeVisible();
  expect((await post("state")).status()).toBe(403);
  expect((await request.get(asset)).ok()).toBe(false);
  await login();
  expect((await call("state")).id).toBe(p.id);
  await call("delete", { confirm: true });
  expect((await post("state")).status()).toBe(403);
  expect((await (await post("state", {}, false)).json()).id).toBe(owner.id);
  expect((await post("delete", { confirm: true }, false)).ok()).toBe(true);
});

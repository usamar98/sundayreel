import { test, expect } from "@playwright/test";
import { readFile, writeFile } from "node:fs/promises";
import { inspect } from "../worker/render";
import { quote, offers, price } from "../lib/catalog";
import { append, fitPace, type Asset } from "../lib/timeline";
import type { Studio } from "../lib/model";
import { attachVoiceFixture } from "./voice-browser";
import { stockVoice } from "../lib/fal";

test("early country and edition choices survive delayed scripts and reach Studio", async ({
  page,
}) => {
  let release!: () => void;
  const scripts = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(/\/_next\/static\/.*\.js(?:\?|$)/, async (route) => {
    await scripts;
    await route.continue();
  });
  const form = page.locator("#prices");
  try {
    await page.goto("/60th-birthday-video", { waitUntil: "commit" });
    await form.locator("select").selectOption("CA");
    await form.locator(".editionChoice").first().click();
    await expect(form.locator('input[value="short"]')).toBeChecked();
  } finally {
    release();
  }
  await expect(form.locator(".editionFigures b").first()).toHaveText(
    price("short", "CA", "en-US"),
  );
  await expect(form.locator(".editionDetails h3")).toContainText("portrait");
  await form.locator("button[type=submit]").click();
  await expect(page.locator(".selectedEdition")).toContainText(
    price("short", "CA", "en-US"),
  );
  await expect(page.getByLabel("Occasion")).toHaveValue("sixty");
  const params = new URL(page.url()).searchParams;
  expect(params.get("market")).toBe("CA");
  expect(params.get("edition")).toBe("short");
});

test("pricing sends the chosen edition and region even before JavaScript starts", async ({
  browser,
}) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  try {
    await page.route("**/de/studio?*", (route) =>
      route.fulfill({
        contentType: "text/html",
        body: "<html lang='de'></html>",
      }),
    );
    await page.goto("/de/preise");
    const form = page.locator("#prices");
    await form.locator("select").selectOption("AT");
    await form.locator(".editionChoice").last().click();
    await form.locator("button[type=submit]").click();
    const target = new URL(page.url());
    expect(target.pathname).toBe("/de/studio");
    expect(Object.fromEntries(target.searchParams)).toEqual({
      market: "AT",
      edition: "extended",
    });
  } finally {
    await page.close();
  }
});

test("filmstrips and regional prices match the edition received in Studio", async ({
  page,
}) => {
  test.setTimeout(240000);
  for (const path of ["/", "/de", "/pricing", "/de/preise"]) {
    await page.goto(path);
    const chooser = page.locator("#prices");
    await chooser.scrollIntoViewIfNeeded();
    await expect(chooser.locator(".editionChoice")).toHaveCount(3);
    if (!path.startsWith("/de")) {
      await expect(chooser.locator("#editions-title")).toHaveText(
        "pay once. no subscription",
      );
      await expect(chooser.locator("#editions-title em")).toHaveCSS(
        "display",
        "block",
      );
      await expect(chooser.locator(".editionFigures b")).toHaveText([
        "$29",
        "$39",
        "$59",
      ]);
      await expect(chooser.locator(".editionFigures strong")).toHaveText([
        "30 sec",
        "1 min",
        "2 min",
      ]);
    }
    for (const width of [320, 375, 390, 430, 768, 1024, 1240, 1440]) {
      await page.setViewportSize({ width, height: 930 });
      await page.evaluate(() => document.fonts.ready);
      const errors = await page.evaluate(() => {
        const problems = Array.from(
          document.querySelectorAll<HTMLElement>(
            ".editionChoice,.editionTitle,.editionFigures,.editionDetails,.fine,.pitch h1,.editionHead",
          ),
        )
          .filter((el) => el.scrollWidth > el.clientWidth + 2)
          .map((el) => el.className || el.tagName);
        if (document.body.scrollWidth > innerWidth) problems.push("body");
        return problems;
      });
      expect(errors, path + " @" + width).toEqual([]);
    }
    const de = path.startsWith("/de");
    const currency = chooser.locator("select");
    await expect(currency).toHaveValue(de ? "DE" : "US");
    for (const market of ["US", "CA", "AT", "DE"] as const) {
      await currency.selectOption(market);
      for (const tier of ["extended", "family", "short"] as const) {
        const label = chooser
          .locator(".editionChoice")
          .filter({ has: page.locator('input[value="' + tier + '"]') });
        await label.click();
        await expect(label.locator("input")).toBeChecked();
        await expect(label.locator("b")).toHaveText(
          price(tier, market, de ? "de-DE" : "en-US"),
        );
        await expect(chooser).toHaveAttribute(
          "action",
          (de ? "/de/studio" : "/studio") +
            (path === "/" || path === "/de" ? "#guide" : ""),
        );
        expect(
          await chooser.evaluate((form: HTMLFormElement) =>
            Object.fromEntries(new FormData(form)),
          ),
        ).toEqual({ edition: tier, market });
      }
    }
    await chooser.locator(".btn").click();
    await expect(page.locator(".selectedEdition")).toContainText("00:30");
    await expect(page.locator(".selectedEdition")).toContainText(
      price("short", "DE", de ? "de-DE" : "en-US"),
    );
    await expect(page.locator(".selectedEdition")).toContainText("EUR");
  }
});
for (const variant of [
  {
    tier: "short",
    label: "Portrait",
    seconds: 30,
    market: "DE",
    currency: "eur",
    previousAmount: 3990,
  },
  {
    tier: "family",
    label: "Family",
    seconds: 60,
    market: "US",
    currency: "usd",
    previousAmount: 6900,
  },
  {
    tier: "extended",
    label: "Keepsake",
    seconds: 120,
    market: "CA",
    currency: "cad",
    previousAmount: 6497,
  },
] as const) {
  test(`local German ${variant.label} checkout rejects stale amounts, delivers one ${variant.seconds}-second movie and deletes it`, async ({
    baseURL,
    page,
  }) => {
    test.setTimeout(320000);
    expect(new URL(baseURL!).hostname).toBe("127.0.0.1");
    const request = page.request;
    const narrated =
      variant.tier === "extended" && process.env.TEST_FAL_VOICE === "1";
    const headers = { origin: baseURL! };
    async function call<T = Studio>(name: string, data: object = {}) {
      const r = await request.post("/api/" + name, { headers, data });
      expect(r.status(), name + " " + (r.ok() ? "" : await r.text())).toBe(200);
      return r.json() as Promise<T>;
    }
    let p = await call("state");
    expect(p.local).toBe(true);
    let d = p.draft;
    d.name = "Mama";
    d.language = "de";
    d.market = variant.market;
    d.tier = variant.tier;
    if (narrated) d.narration = "female";
    for (let i = 0; i < offers[variant.tier].min; i++) {
      const still = i < 9 ? i : "strip-" + (i - 8);
      const data = await readFile("public/stills/" + still + ".webp");
      const { id } = await call("ticket", { rights: true, bytes: data.length });
      expect(
        (
          await request.put("/api/upload", {
            headers: { ...headers, "X-Upload": id },
            data,
          })
        ).ok(),
      ).toBe(true);
      const photo = await call<Asset>("complete", { id });
      d = append(
        d,
        photo.id,
        [
          "Dieses Foto war immer in deiner Tasche.",
          "Wir fuhren ans Meer.",
          "Du hattest das Picknick dabei.",
          "Ich durfte den Weg aussuchen.",
          ...(variant.tier !== "short"
            ? [
                "Hinter der Kurve lag der Strand.",
                "Die Schuhe blieben im Auto.",
                "Wir bauten eine kleine Burg.",
              ]
            : []),
          ...(variant.tier === "extended"
            ? [
                "Du hast uns die Muscheln gezeigt.",
                "Eine davon nahm ich mit.",
                "Heute steht sie in meinem Regal.",
                "Und die Erinnerung ist geblieben.",
              ]
            : []),
          "Danke für diese Tage, Mama.",
        ][i],
      );
    }
    d = fitPace(d, offers[variant.tier])!;
    d.scenes.at(-1)!.chapter = "Dedication";
    d.scenes.forEach((s) => (s.approved = true));
    p = await call("save", { draft: d, revision: p.revision });
    await call("played");
    await call("keep");
    const { url } = await call<{ url: string }>("mail", {
      email: "cinema-" + p.id + "@example.test",
    });
    await call("verify", { secret: new URL(url).hash.slice(1) });
    if (narrated) {
      const calls = await attachVoiceFixture(page, baseURL!);
      await page.goto("/de/preise");
      p = await call("state");
      for (const scene of p.draft.scenes) {
        const status = await page.evaluate(
          async ({ id, project, revision }) => {
            const res = await fetch("/api/narration", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "x-reel-project": project,
              },
              body: JSON.stringify({
                id,
                full: true,
                permission: true,
                revision,
              }),
            });
            return res.status;
          },
          { id: scene.id, project: p.id, revision: p.revision },
        );
        expect(status).toBe(200);
      }
      expect(calls).toHaveLength(12);
      expect(
        calls.every(
          (c) =>
            c.language_code === "de" && c.voice === stockVoice("de", "female"),
        ),
      ).toBe(true);
      expect((await call("state")).readings).toHaveLength(12);
    }
    const wait = async (kind: string) => {
      for (let i = 0; i < 170; i++) {
        p = await call("state");
        const job = p.jobs.find((j) => j.kind === kind);
        expect(job?.status).not.toBe("failed");
        if (job?.status === "ready") return job;
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
      throw Error("Timed out on " + kind);
    };
    await call("preview", { full: true });
    const proof = await wait("proof");
    await call("reviewed", { id: proof.id });
    const expected = quote(d);
    const hash = p.hash;
    expect(
      (
        await request.post("/api/checkout", {
          headers,
          data: {
            hash,
            expected: { ...expected, amount: variant.previousAmount },
          },
        })
      ).status(),
    ).toBe(409);
    const { id } = await call("checkout", { hash, expected });
    await call("pay", { id });
    await call("pay", { id });
    const final = await wait("final");
    expect(p.orders[0]).toMatchObject({
      amount: expected.amount,
      currency: variant.currency,
      catalog: "cinema-v2",
      tier: variant.tier,
    });
    expect(p.jobs.filter((j) => j.kind === "final")).toHaveLength(1);
    const file = "/api/media?id=" + final.output;
    const res = await request.get(file);
    expect(res.ok()).toBe(true);
    expect(res.headers()["content-type"]).toContain("video/mp4");
    const path = `tmp/cinema-${variant.label.toLowerCase()}-${variant.seconds}s.mp4`;
    await writeFile(path, await res.body());
    const movie = await inspect(path);
    expect(Number(movie.format.duration)).toBeCloseTo(variant.seconds, 1);
    expect(movie.streams[0]).toMatchObject({
      width: 1920,
      height: 1080,
      codec_name: "h264",
    });
    expect(movie.streams[1].codec_name).toEqual("aac");
    await call("delete", { confirm: true });
    expect((await request.get(file)).status()).toBe(404);
  });
}

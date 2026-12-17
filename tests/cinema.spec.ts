import { test, expect } from "@playwright/test";
import { readFile, writeFile } from "node:fs/promises";
import { inspect } from "../worker/render";
import { cinemaPricing, quote, offers, price } from "../lib/catalog";
import { append, fitPace, type Asset } from "../lib/timeline";
import type { Studio } from "../lib/model";

test.skip(
  !cinemaPricing,
  "Run with the cinema catalogue for both Next.js and Playwright.",
);

test("filmstrips and regional prices match the edition received in Studio", async ({
  page,
}) => {
  test.setTimeout(240000);
  for (const path of ["/", "/de", "/pricing", "/de/preise"]) {
    await page.goto(path);
    const chooser = page.locator("#prices");
    await chooser.scrollIntoViewIfNeeded();
    for (const width of [320, 375, 390, 430, 768, 1024, 1240, 1440]) {
      await page.setViewportSize({ width, height: 930 });
      await page.evaluate(() => document.fonts.ready);
      const errors = await page.evaluate(() => {
        const problems = Array.from(
          document.querySelectorAll<HTMLElement>(
            ".editionChoice,.editionTitle,.editionFigures,.editionDetails,.fine,.hero h1,.editionHead",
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
        await expect(chooser.locator(".btn")).toHaveAttribute(
          "href",
          (de ? "/de" : "") + "/studio?edition=" + tier + "&market=" + market,
        );
      }
    }
    await chooser.locator(".btn").click();
    await expect(page.locator(".selectedEdition")).toContainText("01:30");
    await expect(page.locator(".selectedEdition")).toContainText("EUR");
  }
});
test("local German Portrait checkout rejects stale amounts, delivers one 90-second movie and deletes it", async ({
  baseURL,
  request,
}) => {
  test.setTimeout(320000);
  expect(new URL(baseURL!).hostname).toBe("127.0.0.1");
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
  d.market = "DE";
  d.tier = "short";
  for (let i = 0; i < 5; i++) {
    const data = await readFile("public/stills/" + i + ".webp");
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
        "Danke für diese Tage, Mama.",
      ][i],
    );
  }
  d = fitPace(d, offers.short)!;
  d.scenes.at(-1)!.chapter = "Dedication";
  d.scenes.forEach((s) => (s.approved = true));
  p = await call("save", { draft: d, revision: p.revision });
  await call("played");
  await call("keep");
  const { url } = await call<{ url: string }>("mail", {
    email: "cinema-" + p.id + "@example.test",
  });
  await call("verify", { secret: new URL(url).hash.slice(1) });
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
        data: { hash, expected: { ...expected, amount: 1 } },
      })
    ).status(),
  ).toBe(409);
  const { id } = await call("checkout", { hash, expected });
  await call("pay", { id });
  await call("pay", { id });
  const final = await wait("final");
  expect(p.orders[0]).toMatchObject({
    amount: 3990,
    currency: "eur",
    catalog: "cinema",
    tier: "short",
  });
  expect(p.jobs.filter((j) => j.kind === "final")).toHaveLength(1);
  const file = "/api/media?id=" + final.output;
  const res = await request.get(file);
  expect(res.ok()).toBe(true);
  expect(res.headers()["content-type"]).toContain("video/mp4");
  await writeFile("tmp/cinema-portrait.mp4", await res.body());
  const movie = await inspect("tmp/cinema-portrait.mp4");
  expect(Number(movie.format.duration)).toBeCloseTo(90, 1);
  expect(movie.streams[0]).toMatchObject({
    width: 1920,
    height: 1080,
    codec_name: "h264",
  });
  expect(movie.streams[1].codec_name).toEqual("aac");
  await call("delete", { confirm: true });
  expect((await request.get(file)).status()).toBe(404);
});

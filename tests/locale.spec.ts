import { test, expect } from "@playwright/test";
import { routes } from "../lib/search";
import { localizedPath, privatePaths, alternates } from "../lib/locales";
import { origin } from "../lib/catalog";

test("German pages have localized HTML, reciprocal alternates, sitemap entries and private exclusions", async ({
  request,
}) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  const robots = await (await request.get("/robots.txt")).text();
  for (const path of Object.keys(routes)) {
    const de = localizedPath(path, "de-DE");
    const response = await request.get(de);
    expect(response.status(), de).toBe(200);
    const html = await response.text(),
      head = html.split("</head>")[0];
    expect(head, de).toContain('lang="de-DE"');
    expect(head, de).toContain('rel="canonical" href="' + origin + de + '"');
    for (const [name, link] of Object.entries(alternates(path).languages)) {
      const tag = head
        .match(/<link rel="alternate"[^>]+>/g)
        ?.find((t) => t.includes('"' + name + '"'));
      expect(tag, name + " on " + de).toContain(
        new URL(link).href.replace(/\/$/, "") + '"',
      );
    }
    expect(sitemap).toContain("<loc>" + origin + de + "</loc>");
    const body = html.replace(/<script[\s\S]*?<\/script>/g, "");
    expect(body, de).toContain('href="/de/studio');
    expect(body, de).not.toMatch(
      /Preview my film free|Start a film|Try editing a copy|Turn photo over|The Long Way Home|Birthday video maker|Privacy<\/a>/,
    );
  }
  for (const path of privatePaths) {
    const de = localizedPath(path, "de-AT");
    const headers = (await request.get(de)).headers();
    expect(headers["x-robots-tag"]).toContain("noindex");
    expect(headers["referrer-policy"]).toBe("no-referrer");
    expect(sitemap).not.toContain("<loc>" + origin + de + "</loc>");
    expect(robots).toContain("Disallow: " + de);
  }
  const ca = await request.get("/", {
    headers: { "Accept-Language": "en-CA,en;q=0.9" },
  });
  expect((await ca.text()).includes('lang="en-CA"')).toBe(true);
  const at = await request.get("/de", {
    headers: { "Accept-Language": "de-AT,de;q=0.9" },
  });
  expect((await at.text()).includes('lang="de-AT"')).toBe(true);
});

test("the language selector preserves sample, guest, query, personal text and film output", async ({
  page,
}) => {
  test.skip(
    new URL(process.env.BASE || "http://127.0.0.1:3210").hostname !==
      "127.0.0.1" || process.env.REEL_MODE === "cloud",
    "Local fixtures only",
  );
  await page.goto("/studio?occasion=retirement");
  const lang = page.locator(".languageSwitch select");
  await page.getByLabel("Who is the film for?").fill("Mom");
  await page.locator("textarea").first().fill("I still remember that Sunday.");
  await lang.selectOption("de-AT");
  await expect(page).toHaveURL(/\/de\/studio\?occasion=retirement/);
  await expect(page.locator("html")).toHaveAttribute("lang", "de-AT");
  await expect(page.getByLabel("Für wen ist der Film?")).toHaveValue("Mom");
  await expect(page.getByLabel("Anlass")).toHaveValue("retirement");
  await expect(page.getByText("Pension", { exact: true })).toHaveCount(1);
  await expect(page.getByText("Privat gespeichert")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Für wen ist der Film?")).toHaveValue("Mom");
  await expect(page.locator("textarea").first()).toHaveValue(
    "I still remember that Sunday.",
  );
  await page.goto("/de/studio?sample=1");
  await expect(page.getByLabel("Für wen ist der Film?")).toHaveValue("Papa");
  await expect(page.locator("textarea").first()).toHaveValue(/von deinem Tag/);
  await lang.selectOption("en-CA");
  await expect(page.locator("html")).toHaveAttribute("lang", "en-CA");
  await expect(page.getByLabel("Who is the film for?")).toHaveValue("Papa");
  await page.goto("/studio");
  await expect(page.getByLabel("Who is the film for?")).toHaveValue("Mom");
  await page.getByRole("button", { name: "Start over" }).click();
  await page
    .getByRole("button", { name: "Permanently delete film & links" })
    .click();
  await expect(page.getByLabel("Who is the film for?")).toHaveValue("");
});

test("German preview renders real German subtitles and local confirmation retains the project", async ({
  page,
}) => {
  test.skip(
    new URL(process.env.BASE || "http://127.0.0.1:3210").hostname !==
      "127.0.0.1" || process.env.REEL_MODE === "cloud",
    "Local fixtures only",
  );
  await page.goto("/de/studio?occasion=anniversary");
  const line = "Wir teilten die letzte Orange auf dem Weg zum Meer.";
  await page.getByLabel("Für wen ist der Film?").fill("Nora");
  await page.getByText(/Ich bin mindestens 18/).click();
  await page
    .locator("input[type=file]")
    .first()
    .setInputFiles("public/stills/7.webp");
  await expect(page.getByAltText("Dein Filmanfang")).toBeVisible();
  await page.locator("textarea").first().fill(line);
  await page.getByRole("button", { name: "Kostenlos ausprobieren" }).click();
  await expect(page.getByLabel("Erster Satz")).toHaveValue(line);
  await expect(page.getByLabel("Filmsprache")).toHaveValue("de");
  const film = page.locator("video.movie").first();
  await expect(film).toBeVisible({ timeout: 65000 });
  await expect(film.locator("track")).toHaveAttribute("srclang", "de");
  const vtt = await film
    .locator("track")
    .evaluate(async (e) => (await fetch((e as HTMLTrackElement).src)).text());
  expect(vtt).toContain(line);
  await film.evaluate(async (v) => {
    const movie = v as HTMLVideoElement;
    movie.muted = true;
    await movie.play();
  });
  expect(
    await film.evaluate((v) => (v as HTMLVideoElement).duration),
  ).toBeCloseTo(15, 0);
  await page.getByRole("button", { name: "Diesen Anfang behalten" }).click();
  await expect(page.getByText(/Dein Storyboard/).first()).toBeVisible();
  await page.locator(".languageSwitch select").selectOption("en-US");
  await expect(page.getByLabel("Film language")).toHaveValue("de");
  await expect(page.getByLabel("Scene words")).toHaveValue(line);
  await page.locator(".languageSwitch select").selectOption("de-DE");
  await page.getByText("Auf einem anderen Gerät fortsetzen").click();
  await page
    .getByLabel("E-Mail-Adresse zum Wiederöffnen")
    .fill("film-" + Date.now() + "@example.test");
  await page.getByRole("button", { name: "Bestätigungslink senden" }).click();
  await page.getByText("Simulierten E-Mail-Link öffnen").click();
  await page
    .getByRole("button", { name: "E-Mail bestätigen und Film öffnen" })
    .click();
  await expect(page.getByLabel("Szenentext")).toHaveValue(line);
  await page.getByRole("button", { name: "Neu beginnen" }).click();
  await page
    .getByRole("button", { name: "Film und Links endgültig löschen" })
    .click();
  await expect(page.getByLabel("Für wen ist der Film?")).toHaveValue("");
});

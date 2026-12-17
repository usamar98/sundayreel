import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import sitemap from "../app/sitemap";
import { GET as readingList } from "../app/llms.txt/route";
import { origin, samplePath } from "../lib/catalog";
import { answers, helpSections } from "../lib/answers";
import { guides } from "../lib/guides";
import { filmNotes } from "../lib/film-notes";
import { subjects } from "../lib/new-routes";
import {
  englishPath,
  localizedPath,
  locales,
  privatePaths,
} from "../lib/locales";
import { watchFilm, videoObject } from "../lib/public-films";
import { canIndex, robotsFor, schema } from "../lib/search";

test("one canonical sitemap covers both languages and no private or query URLs", async () => {
  const entries = sitemap();
  const urls = new Set(entries.map((e) => e.url));
  assert.equal(urls.size, entries.length);
  assert.equal(urls.size, 72);
  for (const entry of entries) {
    const url = new URL(entry.url);
    assert.equal(url.origin, "https://www.scenesofus.com");
    assert.equal(url.href, origin + url.pathname);
    assert.ok(!privatePaths.includes(englishPath(url.pathname)));
    const langs = entry.alternates?.languages;
    assert.ok(langs);
    for (const alternate of Object.values(langs)) {
      assert.ok(urls.has(String(alternate)));
      assert.deepEqual(
        entries.find((e) => e.url === alternate)?.alternates?.languages,
        langs,
      );
    }
    for (const image of entry.images ?? []) {
      assert.equal(new URL(image).origin, origin);
      assert.ok(existsSync("public" + new URL(image).pathname));
    }
  }
  const directory = await readingList().text();
  const links = [...directory.matchAll(/\]\((https:[^)]+)\)/g)].map(
    (m) => m[1],
  );
  assert.ok(links.length >= 40);
  for (const link of links) assert.ok(urls.has(link), link);
});

test("all public video entries match their playable assets, caption text and schema", () => {
  let count = 0;
  for (const entry of sitemap()) {
    const path = new URL(entry.url).pathname;
    const de = path.startsWith("/de/");
    const locale = de ? "de-DE" : "en-US";
    const route = englishPath(path);
    const watch = watchFilm(route, de);
    const items = entry.videos ?? [];
    assert.equal(items.length, watch ? 1 : 0);
    if (!watch) continue;
    count++;
    const { data } = watch;
    const vtt = readFileSync("public" + data.captions, "utf8")
      .trim()
      .replaceAll("\r", "")
      .split("\n\n")
      .slice(1);
    const transcript = vtt
      .map((cue) => cue.split("\n").slice(1).join(" "))
      .join(" ");
    const video = videoObject(watch, locale, transcript);
    assert.equal(items[0].content_loc, video.contentUrl);
    assert.equal(items[0].thumbnail_loc, video.thumbnailUrl[0]);
    assert.equal(items[0].publication_date, video.uploadDate);
    assert.equal(video.inLanguage, de ? "de" : "en");
    assert.equal(video.mainEntityOfPage["@id"], entry.url + "#page");
    assert.ok(existsSync("public" + data.video));
    assert.ok(existsSync("public" + data.poster));
    assert.ok(data.posterAlt.length > 20);
    if (route === samplePath)
      assert.ok(
        schema(samplePath, locale)["@graph"].some(
          (obj) => "transcript" in obj && obj.transcript === transcript,
        ),
      );
    else assert.ok(guides[filmNotes[data.slug].guide]);
    if (watch.full) {
      assert.deepEqual(
        video.hasPart?.map((c) => c.startOffset),
        [0, 15, 78],
      );
      assert.equal(items[0].duration, 92);
    } else {
      assert.ok(!video.hasPart);
      assert.equal(items[0].duration, 15);
      assert.equal(data.lines.join(" ").replaceAll("\n", " "), transcript);
    }
  }
  assert.equal(count, 28);
  assert.equal(watchFilm("/examples/../../api/media", false), undefined);
});

test("guide, help and public navigation stay useful across locales", () => {
  assert.deepEqual(Object.keys(subjects).sort(), Object.keys(guides).sort());
  const urls = new Set(sitemap().map((e) => e.url));
  for (const locale of locales) {
    const i = locale.startsWith("de") ? 1 : 0;
    for (const g of Object.values(guides)) {
      assert.equal(new Set(g.steps[i]).size, 3);
      assert.ok(guides[g.related]);
      assert.ok(g.heading[i].length > 8 && g.check[i].length > 8);
      assert.notEqual(g.answer[i], g.answer[1 - i]);
    }
    const ids = helpSections(locale).flatMap((x) => [
      x.id,
      ...x.questions.map((q) => q.id),
    ]);
    assert.equal(ids.length, new Set(ids).size);
    for (const q of answers(locale)) {
      const path = q.path?.split(/[?#]/)[0];
      if (path && path !== "/studio")
        assert.ok(urls.has(origin + localizedPath(path, locale)), path);
    }
  }
});
test("preview builds, protected paths and training controls remain separate from public search", () => {
  const base = { NODE_ENV: "production" as const };
  for (const VERCEL_ENV of ["development", "preview"])
    assert.equal(canIndex({ ...base, VERCEL_ENV }), false);
  assert.equal(canIndex({ ...base, REEL_STAGE: "staging" }), false);
  assert.equal(canIndex({ ...base, VERCEL_ENV: "production" }), true);
  const [search, training] = robotsFor(true, false);
  for (const agent of [
    "Googlebot",
    "OAI-SearchBot",
    "PerplexityBot",
    "Claude-SearchBot",
  ])
    assert.ok(search.userAgent.includes(agent));
  for (const agent of ["GPTBot", "CCBot", "ClaudeBot", "Google-Extended"])
    assert.ok(training.userAgent.includes(agent));
  assert.equal(training.disallow, "/");
  for (const locale of locales)
    for (const path of privatePaths)
      assert.ok(search.disallow.includes(localizedPath(path, locale)));
});

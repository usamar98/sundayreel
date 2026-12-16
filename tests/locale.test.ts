import test from "node:test";
import assert from "node:assert/strict";
import { origin } from "../lib/catalog";
import {
  alternates,
  localeFor,
  locales,
  localizedPath,
  englishPath,
  germanPaths,
  privatePaths,
} from "../lib/locales";
import { planLabel, translator } from "../lib/translations";
import { routes, pageInfo } from "../lib/search";
import { newPublicPaths } from "../lib/new-routes";

test("German routes are unique, reciprocal and keep query parameters and fragments", () => {
  const paths = [...Object.keys(routes), ...newPublicPaths, ...privatePaths];
  assert.equal(new Set(Object.values(germanPaths)).size, paths.length);
  for (const path of paths) {
    const german = germanPaths[path];
    assert.match(german, /^\/de(?:\/|$)/);
    assert.equal(englishPath(german), path);
    for (const locale of locales) {
      const local = locale.startsWith("de") ? german : path;
      const tail = "?occasion=birthday&template=first-pancake#review";
      assert.equal(localizedPath(path + tail, locale), local + tail);
      assert.equal(localizedPath(german + tail, locale), local + tail);
      const a = alternates(path, locale);
      assert.equal(a.canonical, origin + local);
      assert.deepEqual(a.languages, alternates(german, locale).languages);
      assert.equal(a.languages["x-default"], origin + path);
    }
  }
  for (const uri of [
    "https://example.org/path",
    "//example.org",
    "#preview",
    "/api/state",
    "/book/reader.js",
  ])
    assert.equal(localizedPath(uri, "de-DE"), uri);
});
test("Path determines language. Preference then browser determine the selected region", () => {
  assert.equal(localeFor("/de/preise", "en-CA", "de-AT,de;q=0.9"), "de-AT");
  assert.equal(localeFor("/de", "de-AT", "de-DE"), "de-AT");
  assert.equal(localeFor("/studio", "de-AT", "en-CA,en;q=0.9"), "en-CA");
  assert.equal(localeFor("/", "en-US", "en-CA"), "en-US");
  assert.equal(localeFor("/de/studio", undefined, "en-CA"), "de-DE");
  assert.equal(localeFor("/demo", "de-DE"), "en-US");
  for (const path of Object.keys(routes))
    assert.notEqual(
      pageInfo(path, "de-DE").title,
      pageInfo(path, "en-US").title,
    );
});
test("Localized labels support regions, validation and existing saved film plans", () => {
  const { t } = translator("de-DE");
  assert.equal(t("Retirement"), "Ruhestand");
  assert.equal(translator("de-AT").t("Retirement"), "Pension");
  assert.equal(
    t("Choose 8–15 distinct photos (2 selected)."),
    "Wähle 8–15 verschiedene Fotos (2 ausgewählt).",
  );
  assert.equal(t("Uploading 2 of 5"), "Hochladen 2 von 5");
  const plan = "12 photos · 3 voice notes · 02:00 planned",
    german = "12 Fotos · 3 Sprachnachrichten · 02:00 geplant";
  assert.equal(planLabel(plan, "de-AT"), german);
  assert.equal(planLabel(german, "en-CA"), plan);
  assert.equal(
    planLabel("Unknown legacy summary", "de-DE"),
    "Unknown legacy summary",
  );
});

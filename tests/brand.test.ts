import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { NextRequest } from "next/server";
import { proxy } from "../proxy";
import {
  brand,
  brandConfig,
  canonicalOrigin,
  bookName,
  mediaName,
} from "../lib/brand";
import {
  aliases,
  previousHost,
  redirectDestination,
  hostedOrigin,
  allowedDeployments,
} from "../lib/domain";
import { trustedSite } from "../lib/origins";
import { germanPaths, privatePaths } from "../lib/locales";
import { mailboxes } from "../lib/contact";
import { meta, schema } from "../lib/search";
import { proposedPricing, enabled, quote, defaultMarket } from "../lib/pricing";
import manifest from "../app/manifest";

const retired = /sunday(?:[\W_]|%20|&nbsp;|&#160;|\\u00a0)*reels?/i;
const production: NodeJS.ProcessEnv = {
  NODE_ENV: "production",
  REEL_STAGE: "production",
  REEL_MODE: "cloud",
  ENABLE_DOMAIN_REDIRECTS: "1",
};
test("the retired brand is absent from filenames, source, public assets and generated browser code", () => {
  function scan(dir: string) {
    for (const f of readdirSync(dir, { withFileTypes: true })) {
      const file = join(dir, f.name).replaceAll("\\", "/");
      if (
        [
          ".git",
          ".private",
          "node_modules",
          ".next",
          "tmp",
          ".seo-cache",
          "test-results",
          "playwright-report",
          "docs/qa",
          "supabase/.temp",
          ".vercel",
          ".codex",
          ".agents",
        ].includes(file)
      )
        continue;
      if (
        f.isSymbolicLink() ||
        (/^\.env/.test(f.name) && f.name !== ".env.example")
      )
        continue;
      assert.doesNotMatch(file, retired);
      if (f.isDirectory()) {
        scan(file);
        continue;
      }
      if (
        !/\.(?:m?[jt]sx?|cjs|mts|json|css|svg|txt|vtt|html?|xml|sql|md|toml|yml|yaml|webmanifest|example)$|Dockerfile$/i.test(
          file,
        )
      )
        continue;
      let text = readFileSync(file, "utf8");
      if (file === "lib/domain.ts")
        text = text.replace(
          `export const previousHost = "${previousHost}";`,
          "",
        );
      if (file === "REBRANDING-REPORT.md")
        text = text.replace(previousHost, "");
      assert.ok(!retired.test(text), "Retired branding in " + file);
    }
  }
  scan(".");
  if (existsSync(".next/static")) scan(".next/static");
  assert.match(previousHost, retired);
  assert.doesNotMatch(
    "Every Sunday, Mom saved the first pancake for me.",
    retired,
  );
  for (const gap of ["", " ", "_", "-", "%20", "&nbsp;"])
    assert.match("SUNDAY" + gap + "Reels", retired);
  assert.ok(
    readFileSync("supabase/templates/recovery.html", "utf8").split(brand)
      .length === 3,
  );
});
test("metadata and new files use the permanent name in both languages", () => {
  assert.equal(brand, "Scenes of Us");
  assert.equal(canonicalOrigin, "https://www.scenesofus.com");
  assert.equal(brandConfig.domain, "scenesofus.com");
  assert.ok(aliases.includes(brandConfig.domain));
  assert.ok(!aliases.includes(new URL(canonicalOrigin).hostname));
  assert.equal(
    meta("/").title,
    brand + " | Personalized Family Documentary Films",
  );
  assert.equal(manifest().short_name, brand);
  assert.equal(mediaName("video/mp4"), "Scenes-of-Us-Family-Film.mp4");
  assert.match(mediaName("video/mp4", true), /-Vertical\.mp4$/);
  assert.match(mediaName("text/vtt"), /^Scenes-of-Us-.*\.vtt$/);
  assert.match(bookName, /^Scenes-of-Us-.*\.html$/);
  for (const locale of ["en-US", "de-AT"] as const) {
    const data = schema("/", locale)["@graph"];
    for (const kind of ["Organization", "WebSite", "Service"])
      assert.ok(
        data.some(
          (x) =>
            "@type" in x &&
            x["@type"] === kind &&
            "name" in x &&
            x.name === brand,
        ),
      );
    const products = schema("/pricing", locale)["@graph"].filter(
      (x) => "@type" in x && x["@type"] === "Product",
    );
    assert.equal(products.length, proposedPricing ? 0 : enabled.length);
    products.forEach((x, i) =>
      assert.equal(
        Number((x as { offers: { price: string } }).offers.price),
        quote({ tier: enabled[i], market: defaultMarket(locale) }).amount / 100,
      ),
    );
  }
});
test("only explicitly verified new inboxes surface and existing support remains available", () => {
  const address = "support@" + brandConfig.domain;
  const old = "help@example.test";
  const env = {
    NODE_ENV: "production" as const,
    NEXT_PUBLIC_SUPPORT: old,
    SUPPORT_EMAIL: address,
    HELLO_EMAIL: "hello@" + brandConfig.domain,
    PRIVACY_EMAIL: "privacy@" + brandConfig.domain,
    SENDER_EMAIL: "noreply@" + brandConfig.domain,
  };
  assert.deepEqual(mailboxes(env), {
    displayName: brand,
    hello: "",
    support: old,
    privacy: "",
    sender: "",
  });
  assert.equal(
    mailboxes({ ...env, VERIFIED_MAILBOXES: address }).support,
    address,
  );
  assert.equal(mailboxes({ ...env, NEXT_PUBLIC_SUPPORT: address }).support, "");
});
test("auth, QR and checkout origins are isolated and requests remain same-origin", () => {
  assert.equal(
    hostedOrigin({ NODE_ENV: "development" }),
    "http://127.0.0.1:3210",
  );
  assert.equal(hostedOrigin(production), canonicalOrigin);
  const preview = {
    ...production,
    VERCEL: "1",
    VERCEL_ENV: "preview",
    VERCEL_URL: "pr-123.example",
    NEXT_PUBLIC_ORIGIN: canonicalOrigin,
  };
  assert.equal(hostedOrigin(preview), "https://pr-123.example");
  assert.ok(!allowedDeployments(preview).includes(previousHost));
  for (const bad of [
    "http://example.test",
    "https://a.example/secret",
    "https://a.example?key=1",
    "https://u@a.test",
    "http://127.0.0.1:3210",
  ])
    assert.throws(() =>
      hostedOrigin({ ...production, NEXT_PUBLIC_ORIGIN: bad }),
    );
  for (const host of aliases) {
    assert.equal(
      trustedSite(
        "https://" + host,
        host,
        false,
        canonicalOrigin,
        allowedDeployments(production),
      ),
      true,
    );
    assert.equal(
      trustedSite(
        canonicalOrigin,
        host,
        false,
        canonicalOrigin,
        allowedDeployments(production),
      ),
      false,
    );
  }
});
test("only explicit production GET/HEAD public pages can cross domains and retain attribution", () => {
  const path = "/de/erinnerungsbuch";
  const query =
    "?story=kitchen-dance&page=2&utm_source=family%20day&fbclid=one&gclid=two";
  for (const host of aliases) {
    for (const method of ["GET", "HEAD"])
      assert.equal(
        redirectDestination(host, method, path, query, production),
        canonicalOrigin + path + query + "#",
      );
    for (const en of Object.keys(germanPaths))
      for (const route of [en, germanPaths[en]]) {
        assert.equal(
          redirectDestination(host, "GET", route, "", production),
          privatePaths.includes(en) ? undefined : canonicalOrigin + route + "#",
        );
      }
    for (const env of [
      { ENABLE_DOMAIN_REDIRECTS: undefined },
      { VERCEL_ENV: "preview" },
      { REEL_STAGE: "staging" },
      { REEL_STAGE: "local" },
      { NEXT_PUBLIC_ORIGIN: "https://other.example" },
    ])
      assert.equal(
        redirectDestination(host, "GET", path, query, {
          ...production,
          ...env,
        }),
        undefined,
      );
    for (const p of [
      "/api/webhook",
      "/api/state",
      "/measurement",
      "/auth/callback",
      "/checkout",
      "/preview",
      "//outside.test",
      "/unknown",
    ])
      assert.equal(
        redirectDestination(host, "GET", p, "", production),
        undefined,
      );
    for (const q of [
      "?code=secret",
      "?token_hash=secret",
      "?utm_source=x&request=secret",
      "?url=outside",
      "?ref=%23secret",
      "?utm_campaign=token%3Dabc",
    ])
      assert.equal(
        redirectDestination(host, "GET", path, q, production),
        undefined,
      );
    for (const method of ["POST", "PUT", "OPTIONS", "PATCH"])
      assert.equal(
        redirectDestination(host, method, path, query, production),
        undefined,
      );
  }
  for (const host of [
    new URL(canonicalOrigin).hostname,
    "localhost:3210",
    "some-preview.vercel.app",
    previousHost + ".example",
  ])
    assert.equal(
      redirectDestination(host, "GET", path, query, production),
      undefined,
    );
});
test("actual proxy returns a single-hop 308 only when enabled and never sends private hashes", () => {
  const saved = process.env;
  try {
    process.env = { ...production };
    const get = (path: string) =>
      proxy(
        new NextRequest("https://" + previousHost + path, {
          headers: { host: previousHost },
        }),
      );
    const res = get("/de?utm_campaign=summer#private");
    const returning = proxy(
      new NextRequest("https://" + previousHost + "/", {
        headers: { host: previousHost, cookie: "reel-owner=fixture" },
      }),
    );
    assert.equal(returning.headers.has("location"), false);
    assert.equal(res.status, 308);
    assert.equal(
      res.headers.get("location"),
      canonicalOrigin + "/de?utm_campaign=summer#",
    );
    for (const p of [
      "/gift",
      "/de/geschenk",
      "/resume?request=secret",
      "/de/studio",
    ]) {
      const r = get(p);
      assert.equal(r.headers.has("location"), false);
      assert.match(r.headers.get("x-robots-tag") || "", /noindex/);
    }
  } finally {
    process.env = saved;
  }
});

# Scenes of Us rebranding report

> Historical migration snapshot. Production redirects the root domain to `www`. Use the [current search and submission guide](docs/search-console.md) for canonical URLs and indexing. Keep private callbacks on their configured operational origin.

Local release candidate · 17 December 2026 · base commit `2b00b5a`

The application now identifies itself as **Scenes of Us** in English and German. Its canonical website is [scenesofus.com](https://scenesofus.com/). All verification in this report used the local Next.js production build, fictional examples and disposable test data. The workstation retains the changes. No commit, push, deployment, public redirect, provider edit, real email, campaign, live transaction or paid render was performed for this migration.

[Compare the original and updated screens](docs/qa/rebrand/index.html) · [Local website](http://127.0.0.1:3210/) · [Memory book](http://127.0.0.1:3210/examples/memory-book) · [Social card](public/brand/scenes-of-us.jpg)

## 1. Changes and preservation

- Inspected the Git inventory, code, paths, migrations, worker, assets, integrations and existing guides. Captured six views at each of four widths before implementation. The sunrise, palette, typography, motion, layout, photo treatment, Dad example, original public paths and current pricing are intact. The only screen-specific styling adjustment reduces the German masthead wordmark to 21px with a 5px icon gap at 360px and below.
- [Brand configuration](lib/brand.ts) owns the English display name, short name, SOU abbreviation, domain, URL, technical identifier `scenesofus`, slug `scenes-of-us`, code and component forms `scenesOfUs` and `ScenesOfUs`, asset paths, download prefix and analytics handshake. The shared logo still reads `brand` through the catalog. Stale display-name overrides cannot change public identity.
- Updated titles for the studio, verification, family invitation and gift. Reused the shared logo on public navigation, footer, editor, private screens and missing-page view. Browser sharing, email draft subjects and messages, approved recipient resharing, print layouts and the QR gift card now identify the service. Sharing still requires an explicit user action. Clipboard buttons copy just the private link.
- Rebranded the existing Supabase email in both languages and supplied its subject. Kept the one-time token in the fragment. The support, privacy and general contact selectors validate configured addresses. New-domain addresses require separate verification. The current provider controls outbound delivery and Stripe controls its receipts.
- Changed the npm package name and lockfile root entries, implementation guide, operational docs, tests and sample asset paths. No package was added. The review-only pricing catalog, activation switches and historical entitlements were preserved. The default family documentary remains a one-time US$69 purchase.
- Added source and browser regression tests, export checks and a wordmark collision check. No database migration, storage move, customer media rewrite or account conversion is required.

## 2. File inventory

Paths below are relative to the repository root. The previous implementation log was renamed. The four Dad source assets changed folders with their file contents preserved.

| Area | Paths |
| --- | --- |
| Root | `.env.example`, `package.json`, `package-lock.json`, `proxy.ts`, `README.md`, `CHECKLIST.md`, `SCENES_OF_US_IMPLEMENTATION.md`, `REBRANDING-REPORT.md` |
| Libraries | `lib/brand.ts`, `lib/domain.ts`, `lib/contact.ts`, `lib/answers.ts`, `lib/catalog.ts`, `lib/search.ts`, `lib/locales.ts`, `lib/auth.ts`, `lib/db.ts`, `lib/commerce.ts`, `lib/extra.ts`, `lib/pixels.ts` |
| Navigation and public pages | `app/layout.tsx`, `app/globals.css`, `app/locale.css`, `app/(public)/content.tsx`, `app/(public)/editorial.tsx`, `app/(public)/examples/[slug]/page.tsx` |
| Studio and sharing | `app/studio/page.tsx`, `app/studio/sharing.tsx`, `app/gift/page.tsx`, `app/contribute/page.tsx`, `app/private-link.tsx`, `app/resume/layout.tsx`, `app/book.tsx`, `public/book/reader.js` |
| Services | `app/api/[action]/route.ts`, `app/api/media/route.ts`, `app/measurement/route.ts`, `public/measurement.js`, `supabase/templates/recovery.html`, `supabase/templates/recovery.subject.txt` |
| Artwork | `app/icon.svg`, `app/apple-icon.png`, `app/manifest.ts`, `public/brand/icon-192.png`, `public/brand/icon-512.png`, `public/brand/maskable-512.png`, `public/brand/scenes-of-us.jpg` |
| Renderer | `worker/render.ts`, `worker/gallery.ts`, `worker/drive.ts`, `worker/sample.ts`, `worker/assets/the-long-way-home/{0.wav,1.wav,2.wav,window.webp}` |
| Verification | `scripts/brand-assets.ts`, `scripts/layout-audit.mjs`, `scripts/compare-brand.mjs`, `tests/brand.test.ts`, `tests/brand.spec.ts`, `tests/access.test.ts`, `tests/book.test.ts`, `tests/buyer.spec.ts`, `tests/films.ts`, `tests/locale.spec.ts`, `tests/measurement.spec.ts`, `tests/media.ts`, `tests/solo.ts` |
| Supporting docs | `docs/delivery.md`, `docs/example-library.md`, `docs/locale.md`, `docs/media-rights.md`, `docs/search-measurement.md`, `docs/upgrade-checklist.md`, `docs/upgrade-files.md` |

## 3. Artwork, films and books

- `npm run brand:assets` renders the existing sunrise from `app/ui.tsx`, local Newsreader and the authorized original Dad still into a 1200 × 630 social card. It also exports an SVG favicon, a 180px Apple icon, 192px and 512px application icons, and a 512px maskable icon. The web manifest uses relative launch paths so an installation stays on its own origin. There is no new service worker caching private content.
- Inspected all 36 public MP4s, their 36 WebVTT tracks, the render and narration sources and 58 public image files present before migration. FFprobe found no previous brand tags. Reviewed beginning, middle and final samples for each video plus the image contact sheets. These samples and the source templates showed no obsolete on-screen credits or watermark. Existing public film, poster, soundtrack and caption files were left byte-for-byte intact. The word Sunday still describes actual days in family stories.
- New exports strip inherited file metadata and set MP4 title and artist to the brand. Direct and signed downloads use neutral filenames such as `Scenes-of-Us-Family-Film.mp4`, `Scenes-of-Us-Family-Film-Vertical.mp4` and `Scenes-of-Us-Family-Film.vtt`. Filenames exclude customer names, grant keys and storage paths. A new visible watermark would change the film itself, so the clean composition remains.
- The online and offline reader share the accessible book label and branded save name. `Scenes-of-Us-Family-Memory-Book.html` contains the selected local media, licenses, controls, localized title and a branded footer. Private media permissions still apply before embedding. Existing saved copies are unchanged. The printable browser views cover the gift card and planner. There is no dedicated PDF generator to migrate.
- Local review outputs are [captioned](docs/qa/the-long-way-home.mp4) and [clean](docs/qa/the-long-way-home-clean.mp4) 1080p Dad masters. The three [first](docs/qa/rebrand/assets-0.jpg), [second](docs/qa/rebrand/assets-60.jpg) and [third](docs/qa/rebrand/assets-120.jpg) contact sheets are review artifacts only.

## 4. Search and bilingual discovery

- The English homepage title is **Scenes of Us | Personalized Family Documentary Films**. The description reads “Turn family photos, memories and voice messages into a personalized documentary film. Create a meaningful gift for birthdays, anniversaries and the people you love.” The German homepage uses **Scenes of Us | Persönliche Dokumentarfilme für deine Familie**. The name stays in English across all four regional locales.
- The canonical base, Open Graph, Twitter card, social images, sitemap and JSON-LD resolve to the apex site. Public pages have reciprocal `en-US`, `en-CA`, `de-DE`, `de-AT`, `en`, `de` and `x-default` links. Regional variants share the appropriate language URL. English remains the default. No route slug was changed.
- Connected the Organization, WebSite and SoftwareApplication entities to the same publisher, with localized breadcrumbs and video references. Pricing products read from the enabled catalog and quote function. Review-only packages do not advertise public offers. Help answers and FAQPage data share one bilingual source covering the product, starting from old prints, Mom’s birthday, parents’ anniversaries, contribution controls, costs, privacy and downloads. No reviews or audience figures were added.
- Indexing stays disabled on Vercel previews and staging. The production sitemap contains 72 public URLs. Robots rules cover private routes in both languages, the tracking frame and APIs. Private pages additionally return noindex and no-store directives and omit public canonicals. Existing OAI-SearchBot access and the separate GPTBot training switch are preserved. There is no RSS, separate video sitemap or llms.txt in the existing product. Search ranking, rich snippets, crawling and recommendations remain unverified.

## 5. Origins, sessions and backend changes

[Domain policy](lib/domain.ts) separates canonical URLs from operational links. The web process and worker need the same operational origin. Local mode defaults to `http://127.0.0.1:3210`. Preview builds prefer the exact platform deployment hostname and reject a production origin fallback. Cloud operations require HTTPS. Authentication email callbacks, signed grant destinations, QR codes and Meta server events use the operational origin. Checkout returns to the exact origin that already passed the API host and Origin check. An existing owner on an alias therefore gets the same host-only cookie after payment.

Only a configured production build with `ENABLE_DOMAIN_REDIRECTS=1` and the apex operational origin is eligible to redirect. The server checks the exact www and legacy production aliases. A known public English or German GET or HEAD receives one 308 response. Existing owner or sample cookies suppress the redirect to protect draft navigation. Known attribution fields, story choice and book page are preserved. Unknown parameters, encoded fragments and credential-shaped values suppress the redirect. The explicit empty fragment discards an unseen hash on cross-host moves. Old public in-page anchors may therefore open at the top. Private gift, contributor, recovery and studio routes never take this redirect. API calls, webhooks, static media, unknown paths and POST requests stay on the requested host.

Authorization still requires same-origin requests, exact allowed deployment hosts, project sessions and grant checks. Host-only cookies and browser storage cannot be moved between unrelated domains. Keep both hosts attached to the same backend for current customer access. A returning guest should first reopen the studio on the original browser and domain. Verified owners can request a new recovery email. A grant is still required on a private link. No session, old draft or family recording is inferred from another host.

## 6. Environment configuration

The checked-in [.env.example](.env.example) contains empty placeholders and local defaults. These are proposed settings for a future authorized release. Never put server credentials into a public environment variable or this report.

| Setting | Action |
| --- | --- |
| `NEXT_PUBLIC_ORIGIN` | Use `https://www.scenesofus.com` on the production web build and worker while the apex redirects to www. Switch both to `https://scenesofus.com` only when it serves the app directly. Use an isolated HTTPS origin for staging. Leave the production value out of preview scope. |
| `NEXT_PUBLIC_BRAND` | Retire the obsolete display override. The brand is defined in code. |
| `REEL_MODE`, `REEL_STAGE` | Preserve the existing mode. Production uses `cloud` and `production` respectively. Keep local development on `local` and isolated staging on `staging` for the stage. |
| `ENABLE_DOMAIN_REDIRECTS` | Leave at `0` until DNS, TLS, old access and new callbacks pass. Use `1` only on the verified production release. |
| `NEXT_PUBLIC_SUPPORT`, `SUPPORT_EMAIL`, `HELLO_EMAIL`, `PRIVACY_EMAIL`, `SENDER_EMAIL`, `VERIFIED_MAILBOXES` | Keep the working support setting. Follow section 10 before selecting new addresses. The last field is a comma-separated list of independently verified addresses. |
| `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION` | Optional ownership tag contents from the matching site properties. No placeholder tokens. Prefer DNS verification for a domain property. |
| `VERIFIED_BRAND`, `NEXT_PUBLIC_PIXELS`, `ENABLE_META`, `ENABLE_LIVE`, `ENABLE_AI`, `ALLOW_TRAINING` | Retain existing approvals and consent gates. This change does not authorize activating any of them. |
| `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Preserve existing production identities and secrets. Update a webhook secret in the secret manager only if the destination changes its signing secret. |
| `NEXT_PUBLIC_CATALOG`, `NEXT_PUBLIC_SHORT`, `NEXT_PUBLIC_EXTENDED`, `NEXT_PUBLIC_FAMILY_BOOK` and regional amount settings | No change. Keep the review catalog off in production. |
| `ENABLE_GROUP_GIFTING`, `QA_DECODE_QR` | Local test controls only. The QR decoder in the extended browser test requires the locally installed Python OpenCV and NumPy. Normal application operation requires neither. |

## 7. Existing third-party dashboards

All items below are pending operator checks. The repository has no authority over an external dashboard. Reuse existing properties, merchant accounts and pixel IDs. Only apply a conditional item if that integration is active.

| Dashboard location | Desired setting and validation |
| --- | --- |
| Google Search Console → property selector → Add property | Verify the Domain property `scenesofus.com` with its assigned DNS record. Retain ownership of the former host. In Sitemaps submit `https://scenesofus.com/sitemap.xml`, then use URL Inspection for the root, `/de`, pricing and an example in each language. After permanent redirects work, use the **old** root property → Settings → Change of Address to select the new verified site if eligible. Do not file a separate www move. [Google migration guidance](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes) and [Change of Address requirements](https://support.google.com/webmasters/answer/9370220?hl=en). |
| Bing Webmaster Tools → Sites → Add a site → Sitemaps | Verify or import the apex property, submit the same sitemap, and check both languages. [Bing sitemap guidance](https://blogs.bing.com/webmaster/2025/7/Keeping-Content-Discoverable-with-Sitemaps-in-AI-Powered-Search/). |
| GA4 → Admin → Data collection and modification → Data streams → existing web stream → Edit | Set the stream name to Scenes of Us and URL to `https://scenesofus.com`. Keep `GA4_MEASUREMENT_ID`. Check consented example playback and one test conversion. [Edit a GA4 stream](https://support.google.com/analytics/answer/9304776?hl=en). |
| Google Ads → Goals → Conversions → Summary → existing Purchase action | Keep `GOOGLE_ADS_ID` and `GOOGLE_ADS_CONVERSION_LABEL`. Verify transaction-ID deduplication. Review existing ad and asset final URLs, preserving paths and UTMs when changing the host. Keep campaigns paused. [Google Ads URL editing](https://support.google.com/google-ads/answer/2375287) and [transaction IDs](https://support.google.com/google-ads/answer/6386790). |
| Meta business settings → Domains, then Events Manager → existing dataset → Settings and Test events | If domain verification is in use, add and verify `scenesofus.com` in the existing business. If traffic permissions restrict domains, add the apex and keep the old host during transition. Keep `META_BROWSER_PIXEL_ID` and `META_PIXEL_ID` on the same dataset. Preserve `META_TOKEN` and `META_VERSION`. Verify one consented Purchase with the same opaque browser/server event ID. [Meta deduplication](https://developers.facebook.com/documentation/ads-commerce/conversions-api/deduplicate-pixel-and-server-events). |
| TikTok Ads Manager → Events Manager → web data source, and Snapchat Ads Manager → Events Manager → existing pixel | Reuse `TIKTOK_PIXEL_ID` and `SNAP_PIXEL_ID`. Enter the new homepage as the test URL. Check any URL-based rules and existing landing page destinations. Verify consent and purchase IDs with platform test tools. [TikTok pixel verification](https://ads.tiktok.com/help/article/get-started-pixel?lang=en) and [Snap test events](https://businesshelp.snapchat.com/s/article/review-test-event?language=en_US). |

The measurement bridge still runs in a sandbox only after consent. Server and browser receipts keep the same event IDs and currency amounts. A browser receipt depends on an eligible owner returning to a public page within 24 hours. Host changes can require fresh consent and affect cross-domain attribution. No cross-domain tracking cookie, social handle or second tag was added. A Google tag loader exists without a separate GTM container. No Google OAuth, Clarity, Resend, Postmark, independent error-monitoring service or provider-specific DNS proxy was found. Existing OpenAI, ElevenLabs, local narration, optional colorization and FFmpeg services do not require a public domain change. Keep existing provider credentials and budgets.

## 8. Vercel and DNS

1. In the existing project open **Settings → Domains**. Attach `scenesofus.com` and `www.scenesofus.com` to Production. Keep the original project and production alias. Choose direct project connections for both new hosts. A blanket registrar or Vercel domain forward would also move private requests.
2. At the current authoritative DNS provider copy the exact apex and www records and any ownership challenge displayed by Vercel. Preserve MX, TXT and sender verification records. Wait for both hosts to show valid configuration and HTTPS certificates. [Vercel custom domain setup](https://vercel.com/docs/domains/working-with-domains/add-a-domain).
3. In **Settings → Environment Variables** scope the values in section 6 to the appropriate environment. Use separate backend credentials for previews. Confirm the existing project deployment settings and review `vercel.json` before any future push. Rebuild the web app for changed public variables. Restart the worker with the matching origin. [Vercel environment scopes](https://vercel.com/docs/environment-variables).
4. Before enabling permanent redirects test both new hosts directly and keep current private URLs and callbacks operational on the old one. Use the application switch only. Verify the apex responds directly and each eligible alias needs just one hop.

## 9. Supabase authentication and storage

- In **Authentication → URL Configuration**, match Site URL to `NEXT_PUBLIC_ORIGIN` without a trailing slash. While the apex redirects to www, use `https://www.scenesofus.com`. Add each email redirect pattern separately. Keep the question mark and final asterisk as shown. The dashboard rejects backslashes. [Supabase redirect matching](https://supabase.com/docs/guides/auth/redirect-urls).
  - `https://www.scenesofus.com/resume?request=*`
  - `https://www.scenesofus.com/de/fortsetzen?request=*`
- When the apex serves the app directly, add `https://scenesofus.com/resume?request=*` and `https://scenesofus.com/de/fortsetzen?request=*` before switching Site URL. Verify both languages and retain existing approved callbacks during the transition.
- **Authentication → Emails → Templates**. Apply the [HTML body](supabase/templates/recovery.html) and [bilingual subject](supabase/templates/recovery.subject.txt) to **Magic Link** and **Confirm signup**. The app calls `signInWithOtp` for both saving and recovery. Preserve `{{ .RedirectTo }}#token_hash={{ .TokenHash }}`. Test a new organizer, a returning owner, both locales, replay rejection and the 15-minute expiry. Disable click rewriting of these sensitive links. [Template variables](https://supabase.com/docs/guides/auth/auth-email-templates).
- **Storage → Buckets → family-media**. Keep the bucket private, with the same identifier and policies. Confirm signed upload, range playback and allowed download from each approved origin. Test unauthorized access and revocation. An already signed URL may be usable for up to 120 seconds. The existing private database, Supabase hostname, RLS and migration history remain unchanged. There is no OAuth redirect to edit.

## 10. Mail verification and contact routing

Use **Authentication → Emails → SMTP Settings** in Supabase for the current SMTP integration. Retain the working sender account until the provider has verified domain ownership, the exact sending identity and the required DNS records. Set the sender display name to **Scenes of Us** when approved. Confirm SPF, DKIM, DMARC alignment, delivery and reply handling with controlled test mailboxes. Use provider-assigned values for DNS. [Supabase custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp).

Proposed mailbox assignments are private configuration instructions. None were enabled, published on a page or contacted.

| Purpose | Address after verification | Server setting |
| --- | --- | --- |
| General inquiries | `hello@scenesofus.com` | `HELLO_EMAIL` |
| Monitored support | `support@scenesofus.com` | `SUPPORT_EMAIL` |
| Verified transactions | `noreply@scenesofus.com` | `SENDER_EMAIL` and the Supabase sender address |
| Privacy requests | `privacy@scenesofus.com` | `PRIVACY_EMAIL` |

Add each confirmed address individually to `VERIFIED_MAILBOXES`. This is an operator-managed confirmation list. It performs no automatic DNS verification. A preferred support address that has not been verified falls back to the working `NEXT_PUBLIC_SUPPORT`. The privacy contact falls back to support. The sender setting records the intended identity and does not change Supabase SMTP on its own. Cloud checkout still requires a configured support inbox. The application has no independent email campaign, abandoned-cart flow, password-based login, or video notification mailer. Invitation and gift messages open the organizer’s own share sheet or mail program.

## 11. Stripe

- **Settings → Business → Branding and public details**. Use Scenes of Us as the customer-facing business name, `https://scenesofus.com` as the website, the [512px sunrise](public/brand/icon-512.png) as the icon and the verified monitored support mailbox when ready. Review hosted payment screens, receipt and refund message previews. Preserve legal entity, ownership, banking and tax details. New Checkout sessions also set the display name and localized line item in code. [Stripe Checkout appearance](https://docs.stripe.com/payments/checkout/customization/appearance).
- In **Workbench → Webhooks**, test in the sandbox first. Use `https://www.scenesofus.com/api/webhook` while the apex redirects to www. Switch to `https://scenesofus.com/api/webhook` only when it accepts requests directly. Stripe treats redirects as failed deliveries. Keep `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired` and `charge.refunded`. Verify the matching endpoint signature, idempotent retries, delayed success, refund, amount and currency. Keep one active destination per intended environment. [Stripe webhook configuration](https://docs.stripe.com/webhooks).
- Production return paths are `/studio#delivery` and `/studio#review`, or `/de/studio#delivery` and `/de/studio#review`, on the validated checkout host. Existing sessions keep their stored URLs. Leave existing price records and payment IDs intact. There is no subscription portal or separate billing service to update. Real charges remain outside this migration.

## 12. Intentional historical references

The sole previous branded hostname is `sundayreel.vercel.app`. Its one server-side declaration in `lib/domain.ts` is needed for a public redirect and continued strict same-host access to private sessions. Tests import the declaration. This report records the reason. The automatic check permits the single declaration and this one explanatory reference only. Prior screenshots in the local baseline preserve the original wordmark for comparison.

- The original Git remote, project and deployment identities, existing absolute workstation folder, previous commits and local evidence remain historical. The old implementation filename and sample source folder appear as removals until the renamed paths are committed together.
- The `reel` database schema, `reel.records`, `reel_backend`, `reel.sqlite`, `REEL_MODE`, `REEL_STAGE`, `REEL_DATA` and historical migration are stable contracts. The existing `family-media` bucket and private object keys remain intact.
- `reel-owner`, sample variants, `reel-invite`, `reel-gift`, `reel-region`, `reel-opt-in`, `X-Reel-Locale`, `X-Reel-Sample` and `sr-` storage keys preserve authorization, draft selection, region, revocation, consent and attribution across versions. The reader entry point `openReelBook`, internal font aliases, gallery event, styles, local temporary folder names and test-only host names remain internal. These identifiers contain a single generic word or abbreviation, never the former display name.
- Fictional Sunday breakfasts, captions, questions, test memories and all private customer words remain unedited. No search or rewrite of private family media was performed.

## 13. Test evidence and screenshots

| Local check | Result |
| --- | --- |
| `npm run build` | Passed on Next.js 16.5.2 with webpack. Generated all 22 static build outputs alongside dynamic routes. |
| `npm run typecheck`, `npm run lint`, `git diff --check` | Passed. |
| `npm run test` | 36 passed, including the six tests available separately through `npm run test:brand`. Covered redirect gates, production and preview hosts, alias cookies, query safety, verification requirements, pricing, UI names, permissions, payments and measurement. SQLite emitted its Node experimental API warning. |
| Local Playwright suite | 27 passed in 3.3 minutes on the final run. One earlier QR test compared compressed PNG bytes from Chrome and Node. The replacement compares decoded pixels and also ran a separate OpenCV QR decode against the exact private URL. |
| `npm run seed` and `node --import tsx tests/solo.ts --german` | Both completed with actual media rendering. Each finished fixture was a 92-second 1920 × 1080 H.264/AAC file with the new title and artist. Verified failed payment, duplicate confirmation, payment retry, one final job, revision, scheduled gift, PIN, unauthorized requests and purge. The German run also checked book language, approved story, hidden message and authorized photograph. |
| `npm run test:media` and `npm run test:recovery` | Passed a 45-second HD test, audio placement, 30-second vertical export, 188-second extended export, three intentional worker failures, retry against the original order and deletion while queued. |
| `npm run test:gallery` and `npm run sample:review` | 36 of 36 files passed stream, duration, frame-count, dimension, track, metadata and three-frame decode checks. Both local Dad masters were 15 seconds, 1080p, H.264/AAC with Scenes of Us tags. [Media results](docs/qa/gallery-media.json). |
| Public HTML and links | 72 unique titles and 149 distinct internal destinations checked. Verified both languages, canonical, Open Graph, Twitter, image responses, all seven alternate declarations, XML sitemap, robots, JSON-LD, icons and manifest. Tested private noindex headers and absent public canonical links. |
| `npm run test:layout` | 82 entry states × 9 widths = 738 checks. No wordmark collisions, horizontal overflow or broken loaded images. Tested 320, 375, 390, 430, 768, 1024, 1240, 1440 and 1920px. [Layout results](docs/qa/layout.json). |
| `npm run lab` | 22 Chrome runs over 11 routes at 390 and 1440px. Axe reported zero violations in the configured WCAG 2.0 and 2.1 A/AA rules. [Raw measurements](docs/qa/lab.json). |

**Customer journey.** Real browser interactions covered public navigation, gallery and book playback, page turn, note flip, before/after drag, a template without demo identities, an isolated sample, fresh draft, photo upload, unique written memory, a 15-second preview, edit and reload, language switching, narrator, restoration approval, verification, family invite, private contribution and organizer controls. Checkout generated a finished downloadable film. The recipient opened the QR destination, watched the film, read and saved the book, played embedded video offline, left and removed a reply, and the organizer revoked the gift and deleted the project. The tests used synthetic camera/audio inputs, local mail verification, a local payment adapter and intercepted advertising SDKs. The browser, server, file storage, FFmpeg, QR encode/decode and offline playback actually ran.

**Local measurements.** Chrome 158.0.8127.108, loopback production build, reduced motion, normal CPU and network settings, one browser context per width. Home LCP was 580ms at 390px and 284ms at 1440px. CLS was 0.0069 and 0.0107 respectively. Both home loads requested zero MP4s. The maximum observed event duration was 64ms and maximum CLS was 0.0222 when rounded up. These are lab observations. Field INP, worldwide delivery and accessibility with assistive devices require separate validation.

**Visual evidence.** [Side-by-side viewer](docs/qa/rebrand/index.html) · [Download the 48 original captures and viewer](docs/qa/Scenes-of-Us-Design-Review.zip) · [Pixel comparison](docs/qa/rebrand/comparison.json). The viewer includes 320, 390, 768 and 1440px for each row below. The maximum changed area was 0.417% of a viewport. No pixels below the header passed the change threshold of 12 levels in any RGB channel. The comparison excludes the first 100px for normal pages and 140px for the album when counting changes below the header.

| View | Before | After |
| --- | --- | --- |
| Home, desktop | [1440px](docs/qa/rebrand/before/home-1440.png) | [1440px](docs/qa/rebrand/after/home-1440.png) |
| Home, mobile | [390px](docs/qa/rebrand/before/home-390.png) | [390px](docs/qa/rebrand/after/home-390.png) |
| German home | [320px](docs/qa/rebrand/before/de-320.png) | [320px](docs/qa/rebrand/after/de-320.png) |
| Memory book | [Desktop](docs/qa/rebrand/before/book-1440.png) and [mobile](docs/qa/rebrand/before/book-390.png) | [Desktop](docs/qa/rebrand/after/book-1440.png) and [mobile](docs/qa/rebrand/after/book-390.png) |
| Studio | [390px](docs/qa/rebrand/before/studio-390.png) | [390px](docs/qa/rebrand/after/studio-390.png) |
| Example gallery | [1440px](docs/qa/rebrand/before/examples-1440.png) | [1440px](docs/qa/rebrand/after/examples-1440.png) |
| Pricing | [768px](docs/qa/rebrand/before/pricing-768.png) | [768px](docs/qa/rebrand/after/pricing-768.png) |

The QA folder is deliberately local and Git-ignored. It is outside the web application. `node scripts/compare-brand.mjs` regenerates the viewer and comparison from the matched screenshot folders.

## 14. Boundaries and outstanding verification

- No external tenant, DNS ownership, mail delivery, billing service, storage policy, analytics account, social preview cache, indexing state or payment destination was changed or verified live. Some dashboard labels vary by account. Production configuration must be checked by an authorized operator.
- Redirects passed isolated tests against the actual proxy and synthetic origins. The local site ran with redirection disabled. Real alias routing, edge caches, TLS and historical customer sessions still require an authorized hosted check. A loopback QR works on the same computer. A physical phone scan against the production host has not been performed.
- Chrome viewport emulation cannot certify Safari, Android installation, physical camera/microphone capture or real email clients. Film inspection used frame samples plus source, tags and captions. It did not review every video frame manually. No private purchases were re-encoded. An older downloaded video or HTML book stays as originally delivered.
- Brand detection covers product filenames, source, template and public text files, generated browser bundles, rendered responses and sampled public media. It deliberately avoids secrets, customer files, generated caches and historical materials. Existing customer-authored strings always take priority over automated renaming.

## 15. Launch and repeatable QA checklist

1. Retain the known-good web deployment, worker image, application settings, provider configuration and DNS records for rollback. Confirm the operator approves the cutover. Protect the old domain throughout.
2. From a clean checkout use Node 22, npm and installed Chrome. Run `npm ci --include=dev` when dependencies are absent. Keep local configuration isolated. Start `npm run worker` in one terminal. In another run `npm run build` followed by `npm start`. Open [the local app](http://127.0.0.1:3210/). Set `ENABLE_GROUP_GIFTING=1` for the local server and the test shell only when repeating the group flow.
3. Run `npm run lint`, `npm run typecheck`, `npm run test`, `npm run test:gallery`, `npm run test:media` and `npm run test:recovery`. Run `npm run seed` before `npm run e2e` to create its offline playback fixture. The final full run used `QA_DECODE_QR=1`. Repeat the German seed, layout and lab checks. Use an isolated QA directory for all data.
4. Complete sections 6–11 in a controlled environment first. Check all aliases and production routes with redirects disabled. Verify current pricing, consent gates, cancellations, signed webhook replay, refund, storage, preview, paid film and private offline book. Confirm both old and new gift and verification links.
5. After separate authorization, release the web application and worker together with the approved domain and verified sender. Check a controlled transaction in Stripe test mode. Verify old-host drafts, support, share links, campaign attribution and expiry. Activate permanent public redirects only after the apex is working and authorized. Check single-hop GET and HEAD requests, preserved campaign queries, token-bearing exceptions and direct customer links.
6. Submit and monitor the sitemap, inspect canonical selection in both languages and check payment delivery, failed jobs, 403/404 rates and email delivery. Keep public redirects in place long-term and retain old private routing while any old customer access is valid. Google recommends a minimum of 180 days after a [Search Console move](https://support.google.com/webmasters/answer/9370220?hl=en). Expiry and operator commitments can extend the required overlap.

## 16. Safe rollback

1. Disable `ENABLE_DOMAIN_REDIRECTS`, rebuild and verify both hosts resolve directly. Keep TLS and both domain mappings available. Do not introduce a reverse redirect while a permanent redirect may be cached.
2. Restore the known-good application and worker pair, including the corresponding public environment and origin settings. Keep at least one compatible worker active until queued items settle. Preserve all existing private data, completed outputs, grant hashes, access policies and payment records.
3. Restore the prior Supabase template, callback allowlist and SMTP configuration as needed. Preserve both valid callback hosts while outstanding messages expire. Repoint the existing Stripe destination to the functioning handler and verify its signature. Reconcile pending events and use existing order IDs for idempotent retries.
4. Test an old guest draft, verified owner, paid export, PIN gift and revoked invite before returning to normal traffic. If a Search Console move was submitted, review its cancellation procedure. Preserve the analytics dataset, with no duplicate pixel or manual purchase replay. No database rollback or bulk media operation is needed.

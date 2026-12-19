# Scenes of Us implementation and verification

## 19 December 2026 · English and German homepage

- The homepage brings 13 openings, the 92-second film, an interactive photo and memory example, both public albums and a gift reveal into the same journey. The printable demo QR opens the localized public example. Preview replies stay in page memory. Reading a public note aloud depends on a matching local device voice.
- A selected story travels to Studio with the chosen edition and billing region. The existing catalog still controls prices, timing, limits and checkout. Optional paid generation follows the existing server configuration. This release requires no new keys, schema migration or worker deployment.
- Use `node --import tsx scripts/landing-stills.ts` after changing the public story photos. These derivatives use the curated public catalog only. Movie requests wait for playback.
- The existing private report now includes `landing.overall`, `byDevice`, `byLanguage` and `byCampaign`. Each group counts consenting browsers once per step from the first public visit in the reporting period. Time to first preview measures elapsed time from that visit, including time away from the page. Device means initial viewport below 768 px or larger. Older rows can have unknown device. Public book and gift interactions are separate from private actions and purchases.
- Local QA included the production build, lint, type checking, 67 unit tests and 54 distinct browser tests across runs. The layout check covered 82 routes at nine widths. FFmpeg and failed-job recovery checks used isolated fixtures. Paid provider responses and checkout were tested locally without external charges.

## 18 December 2026 · Customer rendering

- Enabled the hosted renderer for guest openings, storyboard proofs, verified purchases and authorized admin tests. [Vercel free-mode settings](docs/vercel-free-render.env.example) replace old render overrides. The [worker guide](docs/hosted-worker.md) explains the allowance, costs and rollback.
- Added shared reservations in the existing records table, priority for paid and admin exports, retry accounting, IP limits and an explicit free-mode block on paid providers. No new database table or change to checkout prices.
- Local checks covered 57 automated tests, nine Chromium journeys, recovery after three failures and the production build. The new guest check decoded a 15-second opening and a 90-second review film, checked the subtitle timing, confirmed duplicate reuse and cross-browser isolation, and deleted the draft.
- Production verification on 78ade75 exposed an upload stall when the first name save and ticket request overlapped. The direct API test succeeded. Saving first in the browser let both guest renders complete using five public sample photos. The 360p opening and review film used 12.9s and 28.6s of cloud compute respectively. No payment, email or paid AI request was made. The test removed the disposable project.
- Studio now flushes pending edits before requesting photo or opening-audio tickets. A timed-out upload confirmation can reuse its original ticket once. Hosted render polling waits for each response and slows down in background tabs. Added a Chromium regression that holds a save open, loses the upload response and verifies a single ticket, asset and scene.

## 18 December 2026 · Studio opening and on-demand worker

- Keeping an opening confirms the current saved revision. Listening to AI narration registers real playback. The review and delivery checks remain in place.
- An authenticated admin visiting bare Studio resumes the separate test project. Explicit sample links, recovery links and customer checkout returns keep their own context.
- The [Trigger.dev worker](docs/hosted-worker.md) uses the same FFmpeg pipeline as the local runner. Production worker access is pinned to the designated project and tasks. Customer rendering has a separate rollout switch.
- Added tests for session switching, audio playback, no playback before keeping a draft, stale revisions, work isolation, lease expiry, cancellation and duplicate completion.
- Verification covered 53 automated tests, nine local Chromium journeys, a three-failure recovery test and a disposable live guest draft saved in English, recovered in German and deleted. Local admin delivery used an isolated mailbox and produced a three-minute film with a vertical cut.
- Trigger.dev version 20261218.5 authenticated successfully. Its automatic five-minute schedule checked in on production. The cloud diagnostic used three public stills, rendered 90 seconds at 1080p and 24 fps, verified H.264, AAC, WebVTT and a matching private download, then removed the test objects. The run took 58 seconds of compute and recorded $0.0099 in usage. The test used no paid AI or production admin login.

## 18 December 2026 · Automatic narration and one-time film prices

- New cloud drafts use a female narrator when fal narration is configured. Customers can select male, female or no AI voice and choose English or German. The preview action discloses the transfer of written text. The service skips personal recordings, clips with audio and muted scenes. Approved narration stays in the private project and is reused for delivery.
- The homepage, pricing, Studio, metadata and checkout use the same cinema catalog. The US prices are $29 for 1:30, $39 for 2:00 and $45 for 3:00. Canadian and European prices and previous purchases retain their terms.
- Use the [Vercel settings](docs/vercel-narration.env.example) and [setup and test guide](docs/fal-and-cinema.md). All three prices are built into the application and work without pricing environment variables. The new fields live in existing project records. There is no new SQL migration.
- Local verification used an isolated SQLite database, a simulated fal audio response, test payments and real FFmpeg rendering. Lint, type checking, 45 Node tests and the production build passed. No hosted provider quality or production configuration was verified.
- Thirteen distinct Playwright checks passed across the local runs. The English and German price selectors fit eight viewport widths from 320 to 1440 pixels. FFprobe found H.264 video at 1920 × 1080 and AAC audio in the 90, 120 and 180 second MP4 downloads. The three-minute test prepared twelve German lines and rejected an incorrect checkout amount. Replaying the payment confirmation created a single final render.

## Original implementation

17 December 2026 · Local review in the existing repository on `main` · Starting revision `45cbf5f`

This report covers local implementation and testing. The web app and media worker run separately. The examples are fictional. Testing used no live payments, production data changes, ad delivery, external transcription, external restoration or paid media calls.

The GitHub handoff commit includes `[skip vercel]` in its subject. The repository's [Vercel configuration](vercel.json) requests that Vercel ignore builds for commits carrying that marker. An ordinary subsequent commit can trigger deployment through a connected project.

## Review links

| What to try | English | German |
| --- | --- | --- |
| Original homepage | [Home](http://127.0.0.1:3210/) | [Startseite](http://127.0.0.1:3210/de) |
| Private creation and first opening | [Studio](http://127.0.0.1:3210/studio) | [Studio](http://127.0.0.1:3210/de/studio) |
| Film selection | [Gallery](http://127.0.0.1:3210/examples) | [Beispiele](http://127.0.0.1:3210/de/beispiele) |
| Interactive album | [The First Pancake](http://127.0.0.1:3210/examples/memory-book) | [Der erste Pfannkuchen](http://127.0.0.1:3210/de/erinnerungsbuch) |
| Anniversary album | [The Kitchen Dance](http://127.0.0.1:3210/examples/memory-book?story=kitchen-dance) | [Der Tanz in der Küche](http://127.0.0.1:3210/de/erinnerungsbuch?story=kitchen-dance) |
| Original example | [The Long Way Home](http://127.0.0.1:3210/examples/the-long-way-home) | [Der lange Heimweg](http://127.0.0.1:3210/de/beispiele/der-lange-heimweg) |
| Full-length film | [The Saturday Bus](http://127.0.0.1:3210/examples/the-saturday-bus) | [Der Samstagsbus](http://127.0.0.1:3210/de/beispiele/der-samstagsbus) |

## P0 · Baseline and access

- [x] Inspected the Next 16, TypeScript, React, FFmpeg, SQLite/Postgres, Supabase and Stripe implementation. Preserved the existing design and records. Baseline 11 unit tests, types and lint passed. Local baseline captures in docs/qa/before at 390 and 1440 for home, Dad, pricing, help, studio and sample.
- [x] Reproduced the incorrect private error via POST /api/state before session handling. Live public GET returned canonical address on loopback, consistent with a missing or incorrect NEXT_PUBLIC_ORIGIN. The old guard rejected every hosted origin in that configuration. Production storage and live state POST remain unverified. No live writes attempted.
- [x] Require exact trusted HTTPS host and origin, accept only project/deployment hosts from Vercel system configuration or explicit canonical. Keep local loopback restrictions. Distinguish bad site address from unavailable private storage, PIN or grant. Scope sample state, media and upload sessions separately. Rate limit creation once per new project. Verified 13 unit tests and 3 local entry/privacy tests including all ten studio entry paths and browser isolation.
- [x] Local buyer and offline MP4 test passed in Chrome including denied mic, photo, typed memory, render, edit, resume, email verification, test payment, delivery, gift, thank-you, revocation and deletion. The integrated buyer test also exercises an offline album.

## P1 · Original media and albums

- [x] Generated original two-family triptychs, composed G major and waltz scores, four square captioned films. All aspect ratios and full films rendered. One 92-second documentary in English and German and 26 short openings including Dad. Eight extra aspect-ratio variants.
- [x] Applied exact binding, type, colors, photo, hidden writing, comparison and keyboard/touch interactions. QA at all eight requested widths.
- [x] Implemented personalized book, interactive timeline and offline copy from the approved film snapshot. The server checks the purchased edition and grant.

## P2 · Localization and commerce

- [x] Localized URLs, English and German, output language, local markets and currency, verified German checkout, captions, private chapter, flip note and deletion.
- [x] Catalog review flag, paid snapshots, server validation and sandbox funding.

## P3 · Family features

- [x] Interview and timeline, moderated contributions, recording and epilogue, photo restoration.
- [x] Ten bilingual stories, complete documentary, new templates, category selector and deep links.

## P4 · Distribution and quality

- [x] Twelve new editorial guides in both languages, 13 short-film detail routes, full story and gallery. All 36 H.264/AAC outputs passed asset and timing checks including 108 actual decoded frames. Results in docs/qa/gallery-media.json.
- [x] Consent-gated advertising adapters and aggregate reporting. Verified locally with vendor requests intercepted.
- [x] Media inspection, paid and guest recovery, privacy, offline delivery, desktop and mobile comparison. Type check, ESLint, production build and 30 Node tests passed.
- [x] Confirmed the local narrator and the buyer path individually after fixing timing failures. Confirmed 35 new subtitle files appear in the serverless build trace.
- [x] Passed 25 browser tests, 656 layout checks and 22 local performance and accessibility observations.
- [x] Handover with exact local status, dependencies, startup and rollback.

## What failed in the studio

The old state handler ran an origin check before it established a guest session. A missing or mismatched public origin fell back to loopback, so a request on the deployed host could fail immediately. The shared validation helper returned its default private-link message for that failure. Retrying against the same address repeated the check.

A read-only request to the public site showed a loopback canonical URL. That is consistent with this configuration failure. The rejection and the misleading response were reproduced in the local handler. The live environment variables, storage and the original failing request were unavailable for inspection. The deployed cause remains an inference. A live POST could create production data, so verification used local requests.

- [Origin policy](lib/origins.ts) and [API handlers](app/api/%5Baction%5D/route.ts) compare the exact HTTPS host and browser origin with the configured site or known Vercel project, branch and deployment hosts. HTTP is confined to matching local hosts. Invalid sources still receive 403. Storage configuration failures return a service error.
- [Session handling](lib/auth.ts) issues a scoped, HTTP-only cookie for new owners. New visitors start privately, returning guests recover their draft, and email verification rotates the organizer session. Public example copies use separate cookies per story, including their uploads and media. A structure-only entry carries the occasion and three interview prompts. Choosing sample photographs is explicit. Neither route overwrites the ongoing personal project.
- Invited guests receive only their request, chapter and contribution permissions. The recipient sees the paid revision after the grant, schedule and optional PIN checks. Invalid, expired, stale or revoked links cannot fall back to another project. Role and media checks remain on the server.
- Browser tests exercised the home hero, pricing, navigation, both Dad links, direct studio, sample, occasion, edition and resume paths. All ten returned 200 from local state initialization. Regression coverage is in [access](tests/access.test.ts), [entry](tests/entry.spec.ts), [private contributions](tests/family.spec.ts), [failed saves](tests/community.spec.ts) and [payment checks](tests/core.test.ts).

## Customer experience and implementation

| Area | What was added or retained |
| --- | --- |
| Website | The sunrise, typography, hero arrangement, original Dad imagery and film, background, filmstrip, buttons and footer remain. The player offers a compact story selector. The book and gallery sit alongside the established editorial sections. The original Dad actions precede the two new links. |
| Free preview | A real uploaded photograph and one memory become a 15-second opening. Guests can type, record or upload audio, crop an image, edit the line, hear an optional narrator, render again, keep the opening and add more memories. No customer registration or payment is required for that first preview. |
| Saving and identity | A revision check and debounced save protect existing drafts. Interrupted saves leave changes in the open tab with a retry action. Saved work survives refresh. Email recovery is available before checkout. The initial guest retention is seven days and verified drafts have 30 days. Final retention can be 30 or 90 days. |
| Script and timeline | [Interview](app/studio/interview.tsx) supports eight tones, a single question, skip, another question, undo, typed or recorded answers and optional consented model selection. The deterministic editor uses customer words. [Board](app/studio/board.tsx) and the existing story helper provide individual scene changes, extractive suggestions, locks, approval, clips, captions, crop, chapters, manual ordering, optional dates, location, milestone titles and date sorting. |
| Processing | The worker retains queued opening, proof, paid and revised outputs, hashes, progress, retry limits and failure recovery. Short customer clips are normalized on intake, then decoded into the relevant scene. The book can also play the approved clip. Long documentary rendering runs on the worker. |
| Restoration | [Studio restoration](app/studio/restoration.tsx) compares separate server-generated versions and requires approval. The local tools adjust color, brightness, contrast, sharpening, minor dust and scratches, upscaling and cropping. Originals are retained. Larger reconstruction is outside the local filter. Optional colorization needs an external HTTPS processor and explicit consent. |
| Family room | Shareable invitations, requests, chapters, deadlines, missing contributions, permission checks, independent video/audio/photo/text submissions, review, rejection, approval, scene ordering, optional bonuses and finishing without waiting. The test-only group contribution flow reserves balances, rechecks funds and handles repeated confirmations and refunds. |
| Delivery | The organizer chooses a recipient, cover, message, closing, reveal time, PIN and sharing and download permissions. The recipient can watch with captions, open the book, save eligible files and reply by text, audio or video. No recording starts automatically. Adding a reply as an epilogue requires recipient consent and organizer selection. Revocation and deletion block future access. |
| Recovery and privacy | Local SQLite WAL and the private vault are preserved. Hosted operation uses the existing server-only Postgres record store and private Supabase bucket. Session grants, scoped tickets, signed media expiry and a durable deletion record cover original files, derivatives and jobs. Customer media is excluded from public examples and advertising. |

### Albums and offline copies

The two [bilingual demos](app/examples/memory-book/sample.tsx) have three spreads and six numbered pages each. The leather binding, layered ivory paper, spine shadows, ribbon, taped print, handwriting, flip note and comparison handle share the [same CSS](public/book/reader.css) and [same reader](public/book/reader.js) as the private delivery. The reader supports keyboard arrows, touch swipes, direct page selection, range controls, tap alternatives, reduced motion, media teardown, seeking and fullscreen where supported. There is no initial sound.

[BookEditor and Reader](app/book.tsx) use the [project model](lib/book.ts). The automatic book draws an opening, selected milestones, comparisons, recordings and a closing from real scenes. A short story makes a shorter book. The editor supports up to six spreads, plus a personalized cover and consented reply pages. The reader offers text, video, scene, clip and listening controls according to the available media. The cover opens from **View cover** in the customer book. The timeline jumps to dated spreads. A full voice take is never substituted for a trimmed scene in the album.

Linked draft text follows its source until customized or approved. Structural changes require a fresh book approval. Delivery uses the frozen cut for the actual purchase. An authorized download embeds the reader, font files, license notices and deduplicated media in a standalone HTML file. Offline playback was checked with the browser network disabled, including the cover image and navigating after playback. The export contains no API link or grant. Saved offline files remain in their recipient's possession after revocation. Very large offline books require enough browser memory to embed the assets.

### Media inventory

The [complete media register](docs/example-library.md) lists the 36 generated fictional photographs, 36 playable MP4 files including the original, all VTT files, the stories, original scores, both language routes and reproduction commands. The four primary openings are [Pancake EN](public/films/first-pancake.en.mp4), [Pancake DE](public/films/first-pancake.de.mp4), [Dance EN](public/films/kitchen-dance.en.mp4) and [Dance DE](public/films/kitchen-dance.de.mp4). The new full documentary is available in [English](public/films/the-saturday-bus.en.mp4) and [German](public/films/the-saturday-bus.de.mp4). Original instrumental music and captions carry the new examples. Camera moves and dissolves operate on still photographs. The product also supports real user clips and approved voices. It does not fabricate facial motion, lip sync or cloned voices.

## Internationalization and public routes

The [locale layer](lib/locales.ts), [German dictionary](lib/de.json), [translation helpers](lib/translations.ts) and [regional interface](app/locale.tsx) support en-US, en-CA, de-DE and de-AT. Both English regions share existing English paths. Germany and Austria share German paths. Regional selection controls formatting, including some Austrian wording. Website, film language and billing market are separate. A switch leaves a family's words and media in place. The public selector and the studio, recovery links, errors, private gift, contributions, controls, captions, examples and help were localized. An offline book retains the approved film language. A native-speaker launch review of translations, commercial terms and voice pronunciation is still advisable.

The sitemap contains 72 public URLs, 36 in each language. The new templates add two gallery/reader pages, twelve new short-film pages, the full documentary and twelve editorial guides in each language. The individual short-film routes and transcripts are linked from the [example register](docs/example-library.md). The other public routes are listed below.

| English | German |
| --- | --- |
| [/](http://127.0.0.1:3210/) | [/de](http://127.0.0.1:3210/de) |
| [/60th-birthday-video](http://127.0.0.1:3210/60th-birthday-video) | [/de/video-zum-60-geburtstag](http://127.0.0.1:3210/de/video-zum-60-geburtstag) |
| [/birthday-video-maker](http://127.0.0.1:3210/birthday-video-maker) | [/de/geburtstagsvideo-erstellen](http://127.0.0.1:3210/de/geburtstagsvideo-erstellen) |
| [/examples/the-long-way-home](http://127.0.0.1:3210/examples/the-long-way-home) | [/de/beispiele/der-lange-heimweg](http://127.0.0.1:3210/de/beispiele/der-lange-heimweg) |
| [/pricing](http://127.0.0.1:3210/pricing) | [/de/preise](http://127.0.0.1:3210/de/preise) |
| [/tools/birthday-video-planner](http://127.0.0.1:3210/tools/birthday-video-planner) | [/de/geburtstagsvideo-planer](http://127.0.0.1:3210/de/geburtstagsvideo-planer) |
| [/guides/what-to-say-in-a-birthday-video](http://127.0.0.1:3210/guides/what-to-say-in-a-birthday-video) | [/de/ratgeber/geburtstagsgruesse](http://127.0.0.1:3210/de/ratgeber/geburtstagsgruesse) |
| [/help](http://127.0.0.1:3210/help) | [/de/hilfe](http://127.0.0.1:3210/de/hilfe) |
| [/privacy](http://127.0.0.1:3210/privacy) | [/de/datenschutz](http://127.0.0.1:3210/de/datenschutz) |
| [/examples](http://127.0.0.1:3210/examples) | [/de/beispiele](http://127.0.0.1:3210/de/beispiele) |
| [/examples/memory-book](http://127.0.0.1:3210/examples/memory-book) | [/de/erinnerungsbuch](http://127.0.0.1:3210/de/erinnerungsbuch) |
| [/examples/the-saturday-bus](http://127.0.0.1:3210/examples/the-saturday-bus) | [/de/beispiele/der-samstagsbus](http://127.0.0.1:3210/de/beispiele/der-samstagsbus) |
| [/birthday-video-for-mom](http://127.0.0.1:3210/birthday-video-for-mom) | [/de/geburtstagsvideo-fuer-mama](http://127.0.0.1:3210/de/geburtstagsvideo-fuer-mama) |
| [/birthday-video-for-dad](http://127.0.0.1:3210/birthday-video-for-dad) | [/de/geburtstagsvideo-fuer-papa](http://127.0.0.1:3210/de/geburtstagsvideo-fuer-papa) |
| [/grandparents-anniversary-video](http://127.0.0.1:3210/grandparents-anniversary-video) | [/de/goldene-hochzeit-video](http://127.0.0.1:3210/de/goldene-hochzeit-video) |
| [/family-documentary-maker](http://127.0.0.1:3210/family-documentary-maker) | [/de/familienfilm-erstellen](http://127.0.0.1:3210/de/familienfilm-erstellen) |
| [/digital-memory-book](http://127.0.0.1:3210/digital-memory-book) | [/de/digitales-erinnerungsbuch](http://127.0.0.1:3210/de/digitales-erinnerungsbuch) |
| [/interactive-photo-book](http://127.0.0.1:3210/interactive-photo-book) | [/de/interaktives-fotobuch](http://127.0.0.1:3210/de/interaktives-fotobuch) |
| [/video-memory-book](http://127.0.0.1:3210/video-memory-book) | [/de/fotobuch-mit-videos](http://127.0.0.1:3210/de/fotobuch-mit-videos) |
| [/wedding-anniversary-video](http://127.0.0.1:3210/wedding-anniversary-video) | [/de/hochzeitstag](http://127.0.0.1:3210/de/hochzeitstag) |
| [/retirement-video-maker](http://127.0.0.1:3210/retirement-video-maker) | [/de/abschiedsvideo](http://127.0.0.1:3210/de/abschiedsvideo) |
| [/memorial-video-maker](http://127.0.0.1:3210/memorial-video-maker) | [/de/erinnerungsvideo](http://127.0.0.1:3210/de/erinnerungsvideo) |
| [/family-timeline-maker](http://127.0.0.1:3210/family-timeline-maker) | [/de/familienchronik](http://127.0.0.1:3210/de/familienchronik) |
| [/photo-restoration](http://127.0.0.1:3210/photo-restoration) | [/de/foto-restaurieren](http://127.0.0.1:3210/de/foto-restaurieren) |

Private counterparts include `/de/studio`, `/de/fortsetzen`, `/de/mitmachen` and `/de/geschenk`. They are excluded from the sitemap and protected by authorization and private headers. [Search metadata](lib/search.ts), [sitemap](app/sitemap.ts), [localized paths](lib/new-routes.ts), [guides](lib/guides.ts), [editorial navigation and structured data](app/%28public%29/editorial.tsx) and [example detail](app/%28public%29/examples/%5Bslug%5D/page.tsx) supply canonical links, social metadata, reciprocal alternates, breadcrumbs, relevant video facts and transcripts. Product metadata uses the original verification switch. Public answers and examples are discoverable by search and answer engines. Visibility depends on indexing and relevance.

## Commerce, events and architecture

The current [edition list](docs/catalog.md) replaces the original and test offers. Portrait costs US$29 for 90 seconds, Family film costs US$39 for 120 seconds and Keepsake costs US$45 for 180 seconds. The price selector also offers the built-in Canadian and European prices. The server checks the displayed balance before starting checkout. Old settings cannot change which packages appear or the price of a new order.

**Data compatibility.** The application keeps the current [private records migration](supabase/migrations/20261216182530_private_records.sql). No SQL migration or production write was performed. New fields live on JSON records for projects, scene and book data, contribution and session actors, grant options, restored asset provenance, checkout snapshots, test pledges, consent, attribution, ledger and worker usage. The server checks the quote and current approval. New orders retain their terms and an approval snapshot. Existing unversioned orders resolve to the original catalog. Duplicate payment requests for one order schedule one final export.

**Measurement.** [The event map](lib/measurement.ts) covers page and example use, books, first creation, uploads, memories, opening renders and playback, approvals, invitations, checkout, confirmed purchase, delivery, opening the gift and replying. The vendor bridge requires configuration and opt-in. IDs for confirmed receipts keep browser and server Purchase events aligned. The tests intercepted vendor requests. No campaigns were created or real ad events sent. Approved campaign codes persist from an eligible public page to checkout. Names, personal messages, private URLs and private media stay out of the advertising payload. The existing operator interface is a private CLI. Run `npm run report` using the appropriate scope to inspect the funnel, dimensions, refunds, failures, costs and margin. Unknown costs remain unknown. Country is the selected billing market. See [measurement and reconciliation](docs/measurement.md).

**Generation cost.** No paid API calls were made. The deterministic script editor, local stock English voice, image adjustments and FFmpeg composition require no per-call media service. Production CPU time, storage, egress, payment charges and optional model calls still incur provider-specific costs. The worker records opening, proof and paid generation separately. Price each measured worker second with the configured rate and reconcile unpriced items against invoices. A measured production cost per film requires that billing data.

**Files and service boundaries.** The [changed-file register](docs/upgrade-files.md) lists implementation and test files. Key additions include [the gallery](app/%28public%29/showcase.tsx), [billing control](app/billing.tsx), [pricing](lib/pricing.ts), [funding](lib/funding.ts), [invitation and gift logic](lib/extra.ts), [private UI](app/private-link.tsx), [recording input](app/studio/video-input.tsx), [clip intake](lib/clip-media.ts), [restoration](lib/restoration.ts), [footage](worker/footage.ts), [the gallery renderer](worker/gallery.ts) and [measurement server](lib/measurement-server.ts). Existing HTTP handlers, store, queue, checkout and worker were extended in place.

## Verification results

| Command or journey | Observed outcome |
| --- | --- |
| `npm run lint`, `npm run typecheck`, `git diff --check` | Passed. No lint or type errors. |
| `npm run test` | 30 passed. Includes origin rejection, authorization, invalid and expired grants, revision and payment protection, test funding, approved assets, media normalization, local restoration, locale handling, consent, reconciliation, schema and embedded Postgres checks. |
| `npm run build` | Next.js production build succeeded. The build generated 20 static outputs during optimization and compiled the dynamic routes and proxy. The serverless example trace includes 35 new caption files. |
| `npm run e2e` | **25 of 25 passed in 2.9 minutes** in local Chrome against the production build. Covers the guest opening, refresh and editing, microphone denial, sample isolation, all gallery detail players, both localized readers, interview and undo, timeline, offline save retry, approved book, checkout, private film, replies, restoration, stale invitation tabs, revocation, offline HTML, offline MP4 and deletion. |
| `npm run seed` | English purchase completed. The opening was ready in 5.17 seconds on this run. A rejected test payment started no final job. Parallel confirmations produced one final job. The test checked ownership transfer, scheduled release, wrong PIN, ranged playback, downloads, revocation, one revision and deletion. |
| `node --import tsx tests/solo.ts --german` | German opening ready in 3.22 seconds on this run. Full checkout, captions, six-spread approved German book, hidden note, authorized picture access, revised proof and deletion passed. |
| `npm run test:recovery` | Forced three failures, recovered against the same order, deleted a project while more work was queued, then checked that the row and all six test files had disappeared from the private vault. |
| `npm run test:media` | Verified a 45-second HD film with an isolated trimmed audio window, 30-second portrait output at 720 × 1280 and a 188-second full export. [Media probes](docs/qa/media.json). |
| `npm run test:gallery` | All 36 files passed, including 108 decoded beginning, middle and ending frames. [Gallery probes](docs/qa/gallery-media.json). |
| `node scripts/review-pricing.mjs` | Passed for US, CA, DE and AT on the second local instance with an isolated data folder and the proposed catalog. The review instance was stopped. |
| `node scripts/layout-audit.mjs` | 72 sitemap pages and 10 private entry states at 320, 375, 390, 430, 768, 1024, 1240 and 1440 pixels. All 656 checks passed for document overflow, broken loaded images and browser exceptions. [Width audit](docs/qa/layout.json). |
| `npm run lab` | Zero automated Axe violations for the tested WCAG 2.0 and 2.1 A/AA rule sets on 11 routes at two widths. A manual assistive technology review remains useful. [Performance and accessibility run](docs/qa/lab.json). |

Earlier integration runs caught the album player losing its media node, a hidden audio field preceding the photo picker and a test attempting to operate the crop before it was enabled. Local narration could exceed the request budget when competing with the video worker. The reader now selects its active player, the interviewer mounts its form only when opened, the test waits for the actual control and the local speech engine limits CPU threads. The complete rerun passed. The camera test uses generated browser video and audio and an explicit permission interaction. SMTP, real mobile hardware and live payment networks were outside this local test.

### Performance and original design comparison

Chrome 158.0.8127.108, production build, Windows loopback, one fresh context per width, reduced motion, no CPU or network throttle, shared caches for subsequent routes. The largest observed LCP was 448 ms. Maximum measured CLS was 0.0222 rounded upward. The slowest sampled interaction event was 80 ms. The test did not measure field INP or real mobile network behavior. No MP4 requests occurred before interaction on any audited route. Real-world LCP, INP and CLS should be checked at the 75th percentile after an authorized release.

| First view | LCP at 390 px | CLS at 390 px | LCP at 1440 px | CLS at 1440 px |
| --- | --- | --- | --- | --- |
| Homepage | 448 ms | 0.0069 | 256 ms | 0.0026 |
| Studio | 340 ms | 0 | 212 ms | 0 |
| Demo book | 392 ms | 0.0218 | 208 ms | 0.0062 |

Before and after images cover home, the original Dad detail, pricing, help, studio and sample. The [comparison script](scripts/compare-design.mjs) counts a changed pixel when an RGB channel differs by more than 12 levels. It compares the first 844 mobile or 940 desktop pixels of height. Homepage changes measured 0.53% at 390 px and 0.44% at 1440 px. The original hero positioning is intact. New navigation and book content intentionally change some pixels and page lengths. Dad’s new related links were moved below his original actions following the comparison.

- [Desktop before and after](docs/qa/home-comparison-1440.png) · [Mobile before and after](docs/qa/home-comparison-390.png) · [Pixel counts](docs/qa/comparison.json)
- [All baseline captures](docs/qa/before/) · [All final captures](docs/qa/after/) · [Desktop book](docs/qa/book/en-1440-first.png) · [Mobile book](docs/qa/book/en-390-first.png)
- [German anniversary slider](docs/qa/book/de-390-dance-pair.png) · [German handwriting](docs/qa/book/de-1440-dance-back.png) · [Playing a film in the book](docs/qa/book/en-1440-pancake-play.png) · [Studio](docs/qa/studio.jpg) · [Private gift](docs/qa/gift.jpg)
- These are local QA artifacts. They remain excluded from Git with other private review outputs.

## Environment variables by name

The default local adapter requires no service credentials. [Configuration reference](.env.example). Server secrets must remain on the server.

| Use | Names |
| --- | --- |
| Brand and address | `NEXT_PUBLIC_ORIGIN`, `NEXT_PUBLIC_SUPPORT` |
| Film editions | No pricing environment variables are used. |
| Optional image provider | `ENABLE_COLORIZATION`, `COLORIZATION_URL`, `COLORIZATION_TOKEN`, `COLORIZATION_RESERVE_CENTS` |
| Application, local data and trust switches | `REEL_MODE`, `REEL_STAGE`, `REEL_DATA`, `ENABLE_GROUP_GIFTING`, `ALLOW_TRAINING`, `VERIFIED_BRAND` |
| Hosted persistence and recovery | `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `SUPABASE_PUBLISHABLE_KEY` |
| Stripe | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `ENABLE_LIVE` |
| Optional story, transcription and voice providers | `ENABLE_AI`, `OPENAI_API_KEY`, `STORY_MODEL`, `TRANSCRIPTION_MODEL`, `ELEVENLABS_KEY`, `ELEVENLABS_STOCK_VOICE`, `NARRATOR_LICENSED`, `LOCAL_NARRATOR` |
| Optional browser and server measurement | `NEXT_PUBLIC_PIXELS`, `META_BROWSER_PIXEL_ID`, `SNAP_PIXEL_ID`, `TIKTOK_PIXEL_ID`, `GA4_MEASUREMENT_ID`, `GOOGLE_ADS_ID`, `GOOGLE_ADS_CONVERSION_LABEL`, `ENABLE_META`, `META_TOKEN`, `META_PIXEL_ID`, `META_VERSION` |
| Operator reporting, budgets and render accounting | `EXPERIMENT_START`, `DAILY_CAP_CENTS`, `EXPORT_RESERVE_CENTS`, `PREVIEW_RESERVE_CENTS`, `AI_RESERVE_CENTS`, `RENDER_USD_PER_SECOND` |
| Media binaries | `FFMPEG_PATH`, `FFPROBE_PATH` |
| Hosting metadata | `VERCEL`, `VERCEL_ENV`, `VERCEL_PROJECT_PRODUCTION_URL`, `VERCEL_URL`, `VERCEL_BRANCH_URL` |

## Local startup and repeatable checks

Use Node 22.14 or a compatible Node 22 patch, npm and installed Chrome. This run used Node 22.14.0 and npm 10.9.2 on Windows. Keep the same loopback hostname throughout a session.

1. From the repository root install dependencies with `npm ci --include=dev` on a fresh checkout. The default local configuration creates a SQLite database and media vault in the private data directory. Do not share that directory, environment files or browser traces.
2. Run `npm run worker` in one terminal. Run `npm run build` and then `npm run start` in another. For development use `npm run dev` with the development environment. The server and worker must share the same configuration and data root.
3. Open [Scenes of Us](http://127.0.0.1:3210/). For a first test, try [an isolated copy](http://127.0.0.1:3210/studio?sample=1), confirm permission for the example, select the sample photo and play the opening. A private link on loopback works in another browser profile on the same computer. A separate phone cannot reach the computer via its own loopback address.
4. To repeat payment and delivery tests, use an isolated local data directory, run `npm run seed` first for the downloadable MP4 fixture, then `npm run e2e`. The group payment cases require the local funding switch. The reviewed local instance uses that switch. Hosted collection is disabled. See [family setup](docs/family.md) and [the optional local narrator](README.md).
5. To inspect proposed prices, use the separate review catalog described in [catalog settings](docs/catalog.md), a fresh local data folder and loopback port 3211. Then run `node scripts/review-pricing.mjs`. Keep the main review server on the current catalog. Rebuild after changing public configuration.

## External dependencies and launch checklist

These are release checks. No release was attempted.

- [ ] Obtain approval for any hosted release, paid use or production change. Keep the original offer, test payment configuration and advertising defaults until separately approved. Review domain, brand, image and music permissions, privacy and retention text, localization and regional tax handling.
- [ ] Prepare a separate staging database and private bucket. Back up existing records, verify access policies, confirm the storage limit and check upload, signed playback, expiry, revocation and deletion, including any provider backups. Confirm recoverable delivery after restarting the worker.
- [ ] Set the exact public HTTPS origin and check all intended aliases. Validate canonical URLs, language routes, the referral and privacy headers, blocked third-party requests and guest state initialization. Inspect the hosted studio and example with fresh browser profiles.
- [ ] Configure Supabase sign-in and verified email delivery. Set both recovery redirects, install the [bilingual template](supabase/templates/recovery.html) and test receipt and session rotation. [Locale setup](docs/locale.md) includes the redirect paths.
- [ ] Deploy matching web and durable worker versions only after approval. Verify FFmpeg, FFprobe, temporary storage and resource limits on the API host for short intake, and verify worker health, budgets, concurrency, retries and cleanup. Check large album downloads and Safari playback on actual phones.
- [ ] Use a Stripe sandbox and its signed webhook at `/api/webhook` to verify successful and cancelled checkout, repeated delivery, delayed callbacks, partial funding rules, refunds and recovery. The local test adapter never moves funds. Live group payment settlement is outside the test-only flow.
- [ ] Optional hosted generation requires provider accounts, approved processing terms, per-action consent and spend limits. Verify OpenAI story selection and transcription, licensed multilingual narration and German pronunciation, and colorization with approved fixtures. Local English narration uses an optional stock model. The German local path uses original recordings or captions and music.
- [ ] Check consent and platform diagnostics with approved test IDs before enabling Meta, Snapchat, Google or TikTok. Confirm anonymous deduplication and complete invoice inputs. No real advertising destination or hosted Conversions API was exercised.
- [ ] Check field performance, mobile recording, keyboard and screen-reader access, sharing previews, Search Console and the deployed sitemap. Monitor the first approved orders end to end before increasing traffic.

## Rollback

Keep the last known-good web and worker artifacts and a protected database backup. Disable new checkout or generation if a fault could affect orders. Preserve queued jobs, pending charges, webhook receipts and completed exports. For an isolated issue, turn off the relevant optional provider or catalog flag and rebuild public configuration. Roll application and worker back together to a compatible version that reads the order snapshots. Preserve the new JSON fields and all original private media. Check the worker heartbeat, a guest opening, a previously paid grant and webhook replay in staging before resuming. Reconcile interrupted orders against their existing payment IDs without creating replacement charges. Do not overwrite current customer records from an older backup as a routine code rollback.

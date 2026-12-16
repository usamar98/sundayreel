# Sunday Reel delivery and launch gates

Local validation ran December 16–17, 2026 in Asia/Karachi. The implementation is a local release candidate for US English and USD. There is no public deployment, campaign, verified domain, live payment, sent email or production database change.

## What works locally

| Area | Implemented behavior |
|---|---|
| Public experience | Responsive warm ivory layout, custom sun mark, editorial typography and photo strip. The poster and the public opening are local assets. The home, parent birthday entry, maker, pricing, example, planner, script guide, help and privacy pages use initial HTML, metadata, canonical links and a common registry. |
| Guest studio | Anonymous browser session, adult and media permissions, individual photo or recording uploads, typing, free personalized 15-second player, crop, text edits, replay, autosave, undo and explicit keep. The browser composition is approximate. The MP4 proof is the authoritative visual and audio review. |
| Story editing | Three chapters, per-scene source information, locked words, fixed opening, editable timings, date conflict review, sorting, drag and button reordering, then-and-now pairs, alternative perspectives and optional letter or recipe reading. Color adjustment and rotation are reversible. There is no face identification, voice cloning, manufactured footage or automatic scratch reconstruction. |
| AI and sound | The local editor uses literal memories and reading-time rules. The optional local Kokoro narrator works offline with explicit selection. A 24 fps camera moves through photos and overlaps cuts while captions remain stationary. A stereo piano and cello score ducks under speech. Optional hosted adapters support structured, source-bound excerpt and pacing suggestions, selected-page reading, transcription and licensed synthetic narration. Human approval is mandatory. Voice trim, mute, rerecord, optional local pronunciation preview, audio normalization, music ducking and separate or burned-in captions are implemented. |
| Family | A scoped link accepts a question response, picture or voice without access to the album. The host can review, accept, discard or share a text bonus. Deadline and outstanding replies are advisory. A late voice can go into a revised cut. |
| Commerce | Catalog-backed $69 Family checkout with a frozen approved version, server order, one revision and a retryable durable render. The $39 Short and $99 Extended switches default off. Extended adds the vertical cut and a second revision. Local checkout is simulated. Stripe Checkout and signed event handling are implemented separately. |
| Delivery | MP4 and WebVTT download, optional reveal time, PIN, replacement and revocation, printable QR gift card, private playback, optional downloadable gift and a removable thank-you recording. No automatic recipient notifications. |
| Safety | High-entropy link and session tokens stored as hashes, one-time email verification, scope and owner checks on private requests, protected storage, metadata-stripped photo derivatives, consent records, deletion intent, cancellation and cleanup. The original upload is private. Approved scenes reference the working derivative. |
| Measurement | Optional first-party funnel, allowlisted campaign codes, server-only Meta Purchase adapter with stable event ID, worker usage and a private operator report. No third-party client ad script or session replay. |

[Startup and test commands](../README.md) · [Image prompts and media rights](media-rights.md) · [Search plan and ten questions](search-measurement.md) · [Local review files](qa/README.md)

## Evidence

- For the December 17 recut, [watch the clean master](qa/the-long-way-home-clean.mp4) or [the captioned cut](qa/the-long-way-home.mp4). The 1080p masters and the 720p web version each have 360 frames and identical stereo AAC audio. The encoded mix measures −17.3 LUFS integrated with −2.5 dB true peak. The [previous version](qa/long-way-original.mp4) is available for comparison. The moving drive is an illustrative composite made specifically for this story. See [credits](media-rights.md).
- The 15-second [public example](../public/long-way.mp4) uses the same renderer as private films. [Captions](../public/long-way.vtt) and [poster](../public/stills/cover-1536.webp) accompany the fictional opening. Check the exact answer at 00:09.
- The second [private narrated film](../.private/the-saturday-bus.mp4) runs 92 seconds and has [separate captions](../.private/the-saturday-bus.vtt). The Saturday Bus uses the regular buyer pipeline with 11 photographs, five local AI readings and the original stereo score. Its 2,208 frames are 1920×1080 at 24 fps. Integrated loudness is −18.0 LUFS with −1.6 dB true peak. The simulated purchase, download, scheduled reveal, PIN, revocation and deletion test took 64.836 seconds including the voice takes. The review MP4 is 34,976,221 bytes. It is an intentionally fictional internal QA story. Independent illustrative photos vary in sharpness and character appearance. The downloaded file remains private after the source project is purged.
- [Phone poster](qa/recut-390.jpg) · [Phone playback](qa/recut-mobile-playing.jpg) · [Desktop player](qa/recut-1440.jpg). Offline Chrome opened, played and sought through both 1080p cuts of the opening and the full test download.
- The separate internal fictional script is in [tests/fixture.ts](../tests/fixture.ts). The latest seed produced a private 12,874,295-byte [fixture MP4](../.private/fixture.mp4). It is deliberately outside public/ and ignored by Git. Regenerate with npm run seed. The 92-second 1920×1080 H.264/yuv420p and AAC streams both start at zero. [Start](qa/frame-2.jpg), [middle](qa/frame-51.jpg) and [ending](qa/frame-89.jpg) were extracted. [Caption file](../.private/fixture.vtt)
- In the recorded loopback production test, 3.719 s elapsed from the start of fixture upload until an opening could be fetched, and 67.561 s elapsed through the purchase, scheduled-link checks, revision enqueue, and project removal. The latter includes automated interactions and an extra review render. The test did not measure a real buyer's time to press Play. The app measures client readiness and first play when measurement is allowed. No field percentile is inferred.
- Additional real files measured 45 seconds at 720p, 188 seconds at 1080p and 30 seconds at 720×1280. A generated tone trimmed to two seconds had measured PCM RMS of 0 before, 3,583 during and 0 after the speech window. [Probe results](qa/media.json)
- The failure harness forced three failed attempts, recovered with the same order and one job, then deleted a queued project before another worker run. The browser tests also played the downloaded file offline. The local checkout tests rejected a failed payment and duplicate fulfillment and verified that the earlier film remained available after a revision was requested.
- [1440](qa/home-1440.jpg) · [768](qa/home-768.jpg) · [390](qa/home-390.jpg) · [320](qa/home-320.jpg) · [60th page](qa/birthday-390.jpg) · [Planner](qa/planner-390.jpg) · [Studio](qa/studio.jpg) · [Opening](qa/opening.jpg) · [Storyboard](qa/storyboard.jpg) · [Review](qa/review.jpg) · [Delivery](qa/delivery.jpg) · [Recipient](qa/gift.jpg). Gift secrets are masked in saved screenshots.
- [Local lab data](qa/lab.json) records a Chrome loopback run on Windows, headless desktop Chrome with simulated CSS viewport sizes, reduced motion and no device or network throttling. The first navigation in each context is cold. Later pages can use the cache. The reported event duration is a sampled interaction, not field INP. Do not treat a zero for a page with no interaction as an INP measurement. The six automated accessibility checks per width are a subset of WCAG testing.
- The build produced 18 static entries and dynamic API handlers. Lint, TypeScript and the 11 automated checks passed. The earlier eight-check suite also passed with both extra tier switches turned on. The initial dependency advisory was addressed by upgrading Sharp to 0.35.6. npm then reported zero known vulnerabilities. Node 22.14 labels its built-in SQLite module experimental.

### Final production-build rerun

All 12 Playwright tests passed in about 1.3 minutes. This includes mobile preview and editing, microphone denial, recovery, approval, checkout and delivery, recipient thank-you deletion, offline playback, contributor isolation, interrupted save and retry, opt-in tracking, redaction, fictional sample editing, raw HTML and asset checks, planning, and viewport sweeps of the public routes and studio. The API stream cancellation error seen on an earlier run did not recur. The final server log contained only the local SQLite experimental warning. Both the downloadable fixture and sample MP4 put the index before the media data for fast start.

| Homepage lab measure | 390 px | 1440 px |
|---|---:|---:|
| Largest contentful paint | 420 ms | 320 ms |
| Cumulative layout shift | 0.0069 | 0.0026 |
| Observed interaction duration | 24 ms | 32 ms |
| Transferred resource bytes | 734,191 | 1,019,421 |
| MP4 requests before play | 0 | 0 |
| Automated axe findings on six templates | 0 | 0 |

A full field Core Web Vitals report, native device checks and real conversion data remain outstanding. Reports from these local fixtures deliberately stay out of paid acquisition metrics.

## Data and worker setup

The local adapter uses SQLite with WAL and an unserved directory. The cloud adapter uses server-only PostgreSQL and Supabase Storage and Auth. The versioned [migration](../supabase/migrations/20261216182530_private_records.sql) defines a private schema and row-level access, a no-login backend role and a non-public bucket. A project is a versioned JSON aggregate containing assets, memories, scene history, approvals, invitations, contributions, orders, purchased rights, grants and durable jobs. Payment activation and final job creation use the same compare-and-swap. Session, verification, budget, usage, event, deletion and financial records are separate. There is no browser database credential.

1. Create an isolated staging Supabase project under an approved account. Review other storage policies before applying the versioned migration with a trusted migration user. Grant membership in reel_backend to a dedicated application database login. Use a TLS connection string. Test anon, authenticated, organizer, contributor, recipient and revoked access. The local PGlite test exercised PostgreSQL grants against simulated Supabase roles and tables. It cannot validate a hosted tenant or its storage policies.
2. Set the origin and support contact before the web build. In Supabase allow the exact HTTPS resume route and its request query, use an email OTP template pointing at `{{ .RedirectTo }}#token_hash={{ .TokenHash }}`, and configure trusted SMTP. The query carries a hashed lookup key and the credential is in the fragment. The app consumes a one-time 15-minute record and checks the verified email before rotating ownership. Test first verification, cross-device links, expiration and email scanners. Recovery currently opens the most recently linked project for an address. A full multi-project account library is outside this implementation. [Passwordless Auth](https://supabase.com/docs/guides/auth/auth-email-passwordless)
3. Verify [private storage](https://supabase.com/docs/guides/storage/buckets/fundamentals) and [scoped uploads](https://supabase.com/docs/reference/javascript/storage-from-createsigneduploadurl). Use the Supabase hostname allowed by next.config.ts or add the operator’s exact storage origin. Test upload CORS, service limits, audio decoding, HEIC fallback and range playback. Cloud originals go directly to random signed destinations. The web process rechecks declared size, detected format and image decode or audio metadata. FFmpeg decodes audio during proof rendering. Purchased movies are served via 120-second signed URLs after a fresh scope check. Revocation cannot recall a still-valid URL, buffered video or downloaded file. The worker reaps abandoned upload keys after the upload grant window.
4. Build from the repository root with `docker build -f worker/Dockerfile -t sunday-reel-worker .`. Run as a separate non-root process with ephemeral scratch storage, current patched FFmpeg/ffprobe, restricted network access, CPU and memory limits, and the same cloud configuration. No listening port is needed. Keep at least one worker active for the heartbeat, leases, bounded retries, output validation, metadata delivery and expiry cleanup. Long jobs stay outside [Vercel Functions](https://vercel.com/docs/functions/limitations). Docker was installed but its daemon was unavailable, so the container itself was not built. Windows tests used the packaged local binaries.
5. Configure Stripe test keys and sign the endpoint at /api/webhook. Subscribe to checkout.session.completed, checkout.session.async_payment_succeeded, checkout.session.async_payment_failed, checkout.session.expired and charge.refunded. Validate full and delayed payment, wrong currency/amount, duplicate event, expired checkout, abandonment and full refund with [Stripe fulfillment](https://docs.stripe.com/checkout/fulfillment) and [webhook signing](https://docs.stripe.com/webhooks). The local adapters and signed-payload unit test do not replace a provider sandbox run. Full refunds revoke access. Partial adjustments require operator reconciliation.
6. Configure the optional providers only after approving cost, retention and processing terms. The OpenAI adapter uses [structured output](https://developers.openai.com/api/docs/guides/structured-outputs), [vision](https://developers.openai.com/api/docs/guides/images-vision) and [transcription](https://developers.openai.com/api/docs/guides/speech-to-text). Enable [ElevenLabs speech](https://elevenlabs.io/docs/api-reference/text-to-speech/convert) only with a commercially licensed stock voice. No cloned voice is required.
7. Cloud checkout requires an active worker heartbeat, verified organizer, project approval and proof, configured Stripe and storage, HTTPS origin, support and a positive budget reservation. The daily UTC cap starts at zero. Reservations are conservative admission controls, not invoice reconciliation. Set worst-case reserves for retries and provider costs. Test rate limits and reconcile costs with billing exports. The queue currently uses a project scan with an atomic job claim. Measure and move to indexed scheduling before increasing concurrency substantially.

## Configuration inventory

Values are absent from this list. The repository includes an example template without credentials.

| Function | Keys |
|---|---|
| Site and availability | NEXT_PUBLIC_ORIGIN, NEXT_PUBLIC_BRAND, NEXT_PUBLIC_SUPPORT, NEXT_PUBLIC_SHORT, NEXT_PUBLIC_EXTENDED, REEL_STAGE, REEL_MODE, REEL_DATA, VERIFIED_BRAND, ALLOW_TRAINING |
| Database and storage | DATABASE_URL, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY |
| Payments | STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, ENABLE_LIVE |
| Story and narration | ENABLE_AI, OPENAI_API_KEY, STORY_MODEL, TRANSCRIPTION_MODEL, ELEVENLABS_KEY, ELEVENLABS_STOCK_VOICE, NARRATOR_LICENSED |
| Worker and cost | FFMPEG_PATH, FFPROBE_PATH, RENDER_USD_PER_SECOND, DAILY_CAP_CENTS, PREVIEW_RESERVE_CENTS, EXPORT_RESERVE_CENTS, AI_RESERVE_CENTS |
| Campaign measurement | ENABLE_META, META_TOKEN, META_PIXEL_ID, META_VERSION, EXPERIMENT_START |

## Cost model in USD

No paid API call, card transaction, email or advertising spend was made. Local hardware and electricity costs are unknown. The example below uses published unit prices checked December 16, 2026 UTC. Confirm prices and commercial terms again before enabling providers.

| Component | Illustrative usage | Estimated variable cost |
|---|---|---|
| Literal opening | No model tokens or generated video seconds | $0 in model fees. Worker and storage separate |
| Optional story cut | 4,000 input and 800 output tokens at $0.75 and $4.50 per million with [GPT-5.4 mini](https://developers.openai.com/api/docs/models/gpt-5.4-mini) | $0.0066 |
| Optional transcription | Five minutes at $0.0045/minute with [GPT Transcribe](https://developers.openai.com/api/docs/models/gpt-transcribe) | $0.0225 |
| Optional narrator | 1,000 characters at $0.04 per thousand using [Flash/Turbo](https://elevenlabs.io/pricing/api) | $0.0400 plus any account minimum or license |
| Payment | One $69 US domestic card at [2.9% plus $0.30](https://stripe.com/pricing) | About $2.30 |
| Local measured worker time | Example records include 1.59–1.98 s for openings, about 10 s for proofs and 38–46 s for finals. Hardware, retries and load matter | Unknown hosted rate |
| Other | Reading an image, storage, egress, email, backups, observability, refunds, taxes, international fees and custom licenses | Unknown |

Those modeled API calls and the domestic card total about **$2.37**. That leaves roughly $6.63 under the proposed $9 ceiling for everything else. This is a budget hypothesis. The $0.10 opening ceiling also remains unverified on hosted infrastructure. No conversion, revenue or return estimate is implied.

## Production launch checklist

- [ ] Obtain approval for the brand, domain, support inbox, service region, recording rights, terms, refunds and privacy policy. Verify that all original imagery, music, fonts, H.264 distribution and any licensed voice can be used commercially in the intended markets.
- [ ] Review Supabase access roles, storage access, duplicate/oversized and malformed uploads, deletion logs, backups, restoration and retention. Verify that all abandoned tasks and temporary worker directories are purged after a crash. Document the provider-specific backup rotation and the required accounting retention period.
- [ ] Run the migration and worker in private staging. Enforce staging authentication at the hosting edge. Confirm that staging robots disallow crawling. Keep production, staging and local credentials isolated. Set server-only budgets and alerts. Rehearse a refund, worker loss and restoration before accepting money.
- [ ] Verify hosted email and disabled/live provider gates, checkout, async fulfillment, recipient access, signed URL expiration, PIN rate limiting, revoked links and actual MP4 downloads on real devices. The loopback server and QR code are local to this machine.
- [ ] Manually test iPhone HEIC and microphone permission, Android, Safari, Facebook and Instagram in-app browsers, screen readers, a physical TV, casting, keyboard-only operation and a printed QR scan. Measure real field vitals, sustained concurrency and storage/compute bills. Simulated widths alone cannot establish these results.
- [ ] Verify the final public origin, sample publication date, canonical redirects, sitemap and bot behavior through the actual CDN and firewall. Complete Search Console and Bing setup. No live indexation or citation checks were performed.
- [ ] Review consent and data sharing, prepare a separate Meta test dataset, reconcile the stable server-side Purchase with real sandbox orders and refunds, and verify the campaign report against accounting. Ads, live tracking and real money require separate authorization.
- [ ] Obtain explicit approval before a public release, enabling real payments or incurring any cost.

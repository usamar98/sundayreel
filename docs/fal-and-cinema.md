# Scenes of Us · fal and film editions

## Implementation checklist

- [x] Inspect the existing checkout, media worker, privacy gates and reference pricing. Capture mobile and desktop baselines.
- [x] Replace hosted story, voice, transcription, handwriting and colorization providers.
- [x] Queue optional photo animation, review private clips and render the chosen cut.
- [x] Add the evergreen cinema catalogue and filmstrip chooser across both languages.
- [x] Verify consent, limits, pricing, rendering and layouts. Document production settings.

## Enabling the new version

This change introduces one hosted AI credential and a selectable price list. It leaves the existing Stripe integration, Supabase database, authentication, private bucket, domain and local editor in place. The new motion records live in the existing project JSON. There is no new SQL migration.

1. Review fal pricing, account spending controls, processing terms for family media and commercial rights for the selected models. Create a server API key in [fal Keys](https://fal.ai/dashboard/keys). Never put the key in a public variable, a browser request or a committed file.
2. Use the [Vercel settings file](vercel-fal.env.example) for the **updated** app. In the [Vercel project settings](https://vercel.com/docs/environment-variables/managing-environment-variables), add or edit each key under Environment Variables for the target environment. Mark `FAL_KEY` sensitive. Keep existing database, storage, payments, domain, auth, Google and tracking values unchanged. Start with isolated staging data and Stripe test mode. Use the real secret only in the hosting consoles.
3. Apply [the worker settings](worker-fal.env.example) to the separate media worker using the same project, database, fal account, bucket and catalog. Keep its existing `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, origin, stage and storage settings. Build the image from the repository root with `docker build -f worker/Dockerfile -t scenes-of-us-worker .`, then run it as an always-on private service with environment variables supplied by the host. Alternatively use Node 22.13+ with FFmpeg and FFprobe and run `npm run worker` on a persistent host. The container listens on no port. Vercel web deployments alone do not start this process.
4. Restart the updated worker and redeploy the updated web build with the same catalog. A public environment value is compiled into the Next.js client bundle. If Vercel changes without a new build, customers may still see the previous prices. After the rollback window, retire `OPENAI_API_KEY`, `STORY_MODEL`, `TRANSCRIPTION_MODEL`, `ELEVENLABS_KEY`, `ELEVENLABS_STOCK_VOICE`, `COLORIZATION_URL` and `COLORIZATION_TOKEN` if no other service uses them.
5. Leave `NARRATOR_LICENSED=0` until the selected stock voice is cleared for your product, then set it to `1` on the web application and redeploy. The default multilingual voices are Elara and Darian. There is no voice cloning. For an AI-free staging check use `ENABLE_AI=0`; the film editor, original recordings, score, camera moves and free preview still work.
6. Keep a positive supervised budget. The example `DAILY_CAP_CENTS=1000` allows US$10 in **internal reservations** across the whole site per UTC day. The app debits the configured estimated amount before each hosted operation. This also covers previews and paid exports. Hitting the cap can block processing. Keep existing working values where appropriate, set separate provider-side spend controls, compare billing to actual traffic and adjust the reservations. No spending limit is changed just by these files.

## What gets sent

| Customer action | Server endpoint via fal | What travels |
|---|---|---|
| Follow-up, excerpt or scene pacing | [OpenRouter](https://fal.ai/models/openrouter/router/api) with `FAL_STORY_MODEL` | Selected text and editorial context. The editor checks quoted text against sources. |
| Read handwriting | [Vision](https://fal.ai/models/openrouter/router/vision/api) | Selected page image |
| Transcribe recording | [Scribe v2](https://fal.ai/models/fal-ai/elevenlabs/speech-to-text/scribe-v2/api) | Selected audio and film language |
| Speak a line | [ElevenLabs Turbo v2.5](https://fal.ai/models/fal-ai/elevenlabs/tts/turbo-v2.5/api) | Line, film language and stock voice |
| Colorize | [Bria](https://fal.ai/models/bria/fibo-edit/colorize/api) | Working JPEG with metadata removed |
| Create a motion shot | [LongCat 720p](https://fal.ai/models/fal-ai/longcat-video/image-to-video/720p/api) | Resized metadata-free JPEG and a fixed motion instruction |

The app sends the chosen media as data URIs and keeps Supabase private links out of the model requests. fal may route work to its model providers. The app requests disabled input/output history, one-hour output expiry and a deny-by-default file ACL. [fal's access controls](https://fal.ai/docs/documentation/model-apis/file-access-controls) apply to its v3b CDN. Other output hosts may allow access by URL. Confirm [retention](https://fal.ai/docs/documentation/model-apis/media-expiration), subprocessors, supported regions and provider policies before enabling customer uploads. The app downloads reviewed media into private storage and does not give the browser the provider's URL. Local editing and rendering use Sharp, FFmpeg and the original score.

## Automatic film narration

Use [the Vercel narration settings](vercel-narration.env.example) for this change. Only set `NARRATOR_LICENSED=1` when the selected voices are cleared for your product. The built-in [stock voice IDs](https://elevenlabs.io/docs/help-center/product/voices/my-voices/what-are-default-voices) are Elara (female) and Darian (male). The same pair is available in English and German via the film's language code. To use a different licensed preset, set `FAL_VOICE_EN_FEMALE`, `FAL_VOICE_EN_MALE`, `FAL_VOICE_DE_FEMALE` or `FAL_VOICE_DE_MALE` on the web app. Remove the former single `FAL_VOICE` setting. No separate ElevenLabs key is used.

A new cloud draft defaults to the female narrator when the service is configured. Older drafts keep their existing audio choice. Customers may change the film language and voice before preview, or choose **No AI voice**. The AI-labelled preview action and adjacent disclosure authorize processing the opening text or the unvoiced lines in the full storyboard. Saving or reloading never calls fal. Recordings, muted scenes and family videos with sound take priority. The original words stay in the chosen language. Narration does not translate them or clone voices.

The web app prepares one line per request and stores the resulting MP3 in the existing private bucket. A project reuses takes for identical text, voice selection and language. A new guest may try eight readings before keeping the opening. After that the project allows twice the edition's maximum photo count plus twelve total attempts. Each uncached attempt uses one AI reservation. Automatic narration does not use the personal recording quota. If a line runs long, shorten it or allow more time in that scene and recheck the film duration. When the provider fails, retry or switch to **No AI voice** and preview again.

The worker mixes the saved takes just like uploaded recordings. The final film uses the exact reviewed audio without a second generation charge. No new database tables or worker speech keys are needed. Keep the catalog in sync with the web deployment. Set fal credentials on the worker only for operations that call fal there, such as photo animation. Test both languages with non-sensitive fixtures before going live.

## Making a motion shot

1. Create the free opening with a photo and a true memory. It uses the local camera treatment and consumes no generative video credits.
2. Keep the opening and confirm the project recovery email. In the storyboard choose or unlock a single photo scene without an existing clip or comparison. Demo drafts cannot submit animation jobs.
3. Open **Animate this photo**, review the per-photo transfer consent and choose **Create a 5-second clip**. The worker must have sent a motion-enabled heartbeat within the past 45 seconds. The job stays on the project through refreshes.
4. Review the silent preview for face, hand and motion artifacts. Select **Use this animation** to attach it, or **Keep the still photo**. Removing a clip keeps the original. Approve each scene and review the complete film before buying. A failed job leaves the photo intact. A recorded request ID allows polling without another generation charge. A timeout with uncertain submission is never automatically resubmitted.
5. Each project allows up to six distinct animated photos, two pending at once, eight total attempts and a shared 30-operation project AI limit. The verified email limit is 18 animation requests in a day. There is no full-film automatic generation charge.

The [listed LongCat rate](https://fal.ai/models/fal-ai/longcat-video/image-to-video/720p) is US$0.04 per generated second. Each 162-frame request at 30 fps generates 5.4 seconds billed at about $0.216, trimmed to 5 seconds for editing. Six successful first attempts cost about **$1.30** for 30 seconds of AI movement. The camera, edited stills, customer clips and transitions fill the rest of the film. The app requires a motion reserve of at least 22 cents. The example uses 25. [Narration](https://fal.ai/models/fal-ai/elevenlabs/tts/turbo-v2.5) is listed at $0.05 per 1,000 characters and [colorization](https://fal.ai/models/bria/fibo-edit/colorize) at $0.04 per image. Prices can change. These estimates exclude other models, replacements, rendering, storage, delivery, tax and payment fees.

## One-time cinema prices

Set `NEXT_PUBLIC_CATALOG=cinema` for the filmstrip chooser on the homepage and pricing page. It uses the three-length format of [the pricing reference](https://www.unser-weihnachtsfilm.de/#preise) with Scenes of Us family photography and year-round stories. The updated amounts apply to USD. Canadian and European prices are unchanged. Existing regional overrides take precedence. Clear any unwanted `NEXT_PUBLIC_{ESSENTIAL,FAMILY,LEGACY}_{CA,DE,AT}_CENTS` overrides before rebuilding. These controls map to Portrait, Family film and Keepsake respectively. Confirm tax settings and costs for your market separately.

| Edition | Runtime | Photos | Voice notes | US | Germany and Austria | Canada |
|---|---:|---:|---:|---:|---:|---:|
| Portrait | 90 s | 5–10 | 2 | US$29 | €39.90 | CA$54.90 |
| Family film | 120 s | 8–20 | 5 | US$39 | €54.90 | CA$74.90 |
| Keepsake | 180 s | 12–30 | 10 | US$45 | €59.90 | CA$82.90 |

Every edition includes a 1080p export and a private gift link. Family film adds the interactive book and replies. Keepsake includes a vertical cut, timeline and offline book. The server recalculates the quote and freezes purchased entitlements. The earlier `2026` experiment remains test-only. Select `original` explicitly to restore the legacy catalog. The default is `cinema`.

## Testing narration without paid calls

Use a clean local test environment with no hosted secrets. Set the following values in each terminal used for the test.

```dotenv
REEL_MODE=local
REEL_STAGE=local
REEL_DATA=tmp/voice-check
NEXT_PUBLIC_ORIGIN=http://127.0.0.1:3210
BASE=http://127.0.0.1:3210
NEXT_PUBLIC_CATALOG=cinema
ENABLE_AI=0
ENABLE_LIVE=0
LOCAL_NARRATOR=0
```

1. Run `npm run build` and then `npm start`. In a second terminal run `npm run worker`.
2. In a third terminal set `TEST_FAL_VOICE=1` for Playwright only. Run `npm run e2e -- tests/voiceover.spec.ts tests/buyer.spec.ts tests/cinema.spec.ts tests/entry.spec.ts tests/studio-saving.spec.ts`. Use the same project directory for all commands.
3. The browser fixture checks for a local vault under `tmp/voice-*` and a loopback server. It replaces the fal response with an audio file in the test process. The real application reads the cached recording. The worker renders the movie locally. This tests language and voice selection, permissions, timing, playback, checkout and reuse of the approved audio. Listen to the live provider voices separately before rollout.

## Previous release verification

- Lint, standalone type checking and production builds for both the default and cinema catalogs passed. All 44 Node tests passed, including the model contracts, private queue, SQLite, PostgreSQL compatibility and frozen order terms.
- 37 existing Playwright scenarios passed with the original catalog. Two cinema scenarios passed with the new catalog. One additional Playwright scenario passed on both builds with simulated provider availability and a local movie. It checked consent, private playback, approval, saving, reloading and detachment. These are 40 distinct browser tests across the two configurations.
- The local German checkout rejected a changed amount, accepted the €39.90 test payment, handled a duplicate and produced one 90-second 1920 × 1080 H.264/AAC export. The private file was inaccessible after deletion. The rendering test used fixture media.
- Checked the English and German homepage and pricing pages at 320, 375, 390, 430, 768, 1024, 1240 and 1440 pixels. Mobile touch selection passed. The final screenshot run reported no page errors.
- The tests used mock fal responses and real FFmpeg processing. No paid inference, real checkout, deployment or Vercel environment change was performed. Model quality, provider billing, hosted storage and the live worker still need a staging check.

## Validation and rollback

- With a local-only database and no hosted credentials, run `npm run test`, `npm run lint`, `npm run typecheck` and `npm run build`. The fal tests intercept network calls, exercise restricted media, normalize a fixture with FFmpeg, test approval and render a short film. They do not establish live model quality.
- Run the server and worker with the same `NEXT_PUBLIC_CATALOG` and `REEL_DATA`. Use `npm start` and `npm run worker` in separate terminals. With the original catalog run `npm run e2e`. With a rebuilt cinema catalog run `npm run e2e -- tests/cinema.spec.ts tests/photo-motion.spec.ts`. Use loopback, local mode, test payments and synthetic photos only.
- With permission to spend, test a single consented staging photo, both narration languages, transcript, colorization and full checkout in test mode. Check the provider invoice, private playback and deletion before enabling production. Check price and currency in the browser and Stripe test checkout for all four markets.
- For rollback, first stop new generation on the web app with `ENABLE_PHOTO_MOTION=0` and `ENABLE_COLORIZATION=0`. Set `ENABLE_AI=0` to disable hosted AI. Let accepted jobs finish on the updated worker. Restore `NEXT_PUBLIC_CATALOG=original` on both services, rebuild the site and restart the worker with the same AI flags. Keep the current order reader, database and media for existing customers.

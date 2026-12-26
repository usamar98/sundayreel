# Scenes of Us · fal and film editions

## Production setup

The cloud FFmpeg worker runs on Trigger.dev. Vercel holds the fal key and authorizes the model requests. The full film option needs the updated recording worker. It uses the existing worker identity and private storage. No new worker secrets, database migration or separate ElevenLabs key are needed.

1. Keep the existing domain, Supabase, database, admin and Stripe settings. Use [the production variables](vercel-fal.env.example) in Vercel under **Settings → Environment Variables → Production**. Set `FAL_KEY` separately as a server secret using [fal keys](https://fal.ai/dashboard/keys). Use a restricted API key. Keep `NARRATOR_LICENSED=0` until the stock voices are cleared for your use.
2. Keep `TRIGGER_FREE_MODE=1` and `TRIGGER_RENDER_CAP_CENTS=300`. The hosted worker reserves an estimated $3 for renders over a rolling 31 days. See [worker limits](hosted-worker.md). Keep `ENABLE_AI=0` and `ENABLE_COLORIZATION=0` to leave legacy provider operations off.
3. `ENABLE_PAID_FAL=1` enables the separate, billable film tools. They require a positive `DAILY_CAP_CENTS` and an API key. The example permits $15 in internal reservations per UTC day across all projects. This is an operator-selected daily limit, separate from free hosting credits. Set an account spending limit or use a limited prepaid balance at fal. Credits, availability, pricing and refunds are controlled by the provider.
4. Deploy the matching Trigger.dev worker before the web app so Reference Director accepts 30-second and 60-second jobs. The updated worker also accepts earlier orders. Redeploy Vercel and check [worker status](https://www.scenesofus.com/api/worker). Expect `available`, `customers` and `freeMode` to be true. With all the tools configured, `paidMotion` lists `minimax` and `muse`, and `paidNarration` is true. Check that `directorWorker` is true after the next scheduler check and `directorDurations` is `[30,60,120]`. These fields report server configuration. They do not submit a job or validate account credits.
5. For an emergency stop, set `ENABLE_PAID_FAL=0` and redeploy. The [free-only settings](vercel-free-render.env.example) switch off all model calls. Allow outstanding jobs to complete before rolling the application back. Export any deferred purchases through **Export the version I approved at checkout** first. Older builds do not understand deferred orders.

## Checkout and consent

The free 15-second opening and the prepayment storyboard run on FFmpeg with photos, clips, original recordings, music and captions. They never need a fal request. A guest, verified email alone, demo, pending checkout, browser success URL, Stripe test session or refunded order cannot unlock the paid models.

When configured with live checkout, the owner can opt into AI editing after payment at the final review. Without that choice, a confirmed payment starts the ordinary export immediately. With it, the first export waits for a decision. The owner can export the reviewed original immediately or choose motion and narration from the storyboard, play and approve the updated proof, then export once without paying again or using a revision. AI is never requested in a payment webhook. Existing buyers can use AI during a remaining revision.

An isolated [verified admin](admin-test.md) can test paid processing after keeping the opening and explicitly selecting **Allow fal AI for this film**. A test skips Stripe but real fal calls still cost credits. Use only media you are permitted to send to the selected providers. No provider is contacted by signing in or by switching on permission alone.

## Fully AI-generated video

Use [MiniMax H3 Max Reference Director](https://fal.ai/models/minimax/h3-max/reference-director/api) for a continuous video track. Set `ENABLE_FAL_DIRECTOR=1` in Vercel Production only after the new worker is online. The master uses a 768p source scaled to the 1080p delivery format. The renderer discards model audio and adds the selected score, recordings, approved voice takes and captions. For Keepsake it renders the shorter portrait cut from the same recording.

1. Start with a real customer photo film or a verified admin test. For a purchase, select the AI review option before paying. No model runs on payment.
2. Open AI film options. Use single photographs and remove existing clips or comparisons. Approve the text. Choose narration if desired. The owner must consent to sending scene texts and up to nine image references to fal and MiniMax. References include the first and last unique photos and a selection from the rest. All scenes contribute timed cues.
3. Generate the AI film. Stay on the storyboard or return later. Playback and explicit approval are required before the private master becomes the gift. The app reuses that file, avoiding a second generation. Check likenesses carefully. AI can change faces, clothing, ages and details.
4. The original checkout cut remains available if the AI version fails or is unsuitable. There is one AI version per project and at most one manual retry of a failed attempt on the same storyboard. A failed or interrupted stream may still cost credits. For ordinary revisions, use the photo film editor.

| Edition | Model estimate at US$0.05 per generated second | App reservation per attempt |
|---|---:|---:|
| 30 seconds | $1.50 | $2.50 |
| 60 seconds | $3.00 | $4.00 |
| 120 seconds | $6.00 | $7.00 |

The reservation includes 20 seconds of headroom. The model can generate beyond the recorded runtime. Actual billing depends on provider output, voice, retries and other services. A $15 daily internal allowance can run out after one long film. Apply a separate fal account spending limit. Set `ENABLE_FAL_DIRECTOR=0` to stop new sessions independently of motion and narration. Drain pending recordings before switching it off.

## Motion and narration

| Provider | Input and output | Planning rate | App reservation |
|---|---|---|---|
| [MiniMax H3 Max Turbo](https://fal.ai/models/minimax/h3-max-turbo/image-to-video/api) | One JPEG, gentle camera movement, five seconds at 768P | $0.04/s | 25¢ per attempt including timing margin |
| [Meta Muse Video 2](https://fal.ai/models/meta/muse-video-2/image-to-video/api) | One JPEG, subtle expression, five seconds at 720p | $0.08/s standard | 40¢ per attempt |
| [ElevenLabs v3](https://fal.ai/models/fal-ai/elevenlabs/tts/eleven-v3/api) | Individual written lines and a stock voice, English or German MP3 | $0.10/1,000 characters | 2¢ per line up to 160 characters |

Select **Animate this photo**, choose a style, give consent and request a clip. Motion uses a metadata-stripped copy and a fixed prompt. Generated audio is removed so it cannot replace the original family soundtrack. Check faces and hands, then approve the clip or keep the photo. An existing clip can be detached. Use up to 8, 12 or 18 distinct photos in Portrait, Family film or Keepsake respectively, within the actual available photos. Up to two outstanding jobs and two additional attempts are allowed per film, subject to the per-email and daily caps. Do not resubmit ambiguous requests automatically.

Choose a narrator in the storyboard. The full voice preview action asks permission to send eligible lines. Personal audio, muted scenes and clips containing sound retain priority. Saved readings are reused in the final render. Choose **No AI voice** to retain captions, music and recordings. The preset IDs for [Elara and Darian](https://elevenlabs.io/docs/help-center/product/voices/my-voices/what-are-default-voices) are built in. Override them only with licensed voices if needed. No voice cloning is used.

For clip and voice requests, the app requests disabled fal history, one-hour file expiry and restricted access. For Reference Director, the app signs temporary JPEG copies for ten minutes, strips metadata and deletes those copies on completion, failure or lease cleanup. Only selected image links and timed prompts go into the recording session. The owner’s payment information and original uploads stay out of the model request. Provider processing and retention policies apply. Review [file access controls](https://fal.ai/docs/documentation/model-apis/file-access-controls) and [media expiry](https://fal.ai/docs/documentation/model-apis/media-expiration) before enabling paid use.

## One-time cinema prices

The homepage and pricing page display all three editions. New customer quotes come from [lib/pricing.ts](../lib/pricing.ts) and are independent of environment variables. The amounts below use the [17 December 2026 reference rates](../lib/price-rates.json) of 1.0711 USD and 1.5465 CAD per EUR. Read the [refresh instructions](catalog.md#billing-region-and-purchase-protection) before updating the snapshot. Confirm tax settings and costs for your market separately.

| Edition | Runtime | Photos | Voice notes | US | Germany and Austria | Canada |
|---|---:|---:|---:|---:|---:|---:|
| Portrait | 30 s | 5–10 | 2 | US$29 | €27.07 | CA$41.87 |
| Family film | 60 s | 8–20 | 5 | US$39 | €36.41 | CA$56.31 |
| Keepsake | 120 s | 12–30 | 10 | US$59 | €55.08 | CA$85.19 |

Every edition includes a 1080p export and a private gift link. Family film adds the interactive book and replies. Keepsake includes a vertical cut, timeline and offline book. The server recalculates the quote and freezes purchased entitlements.

## Testing narration without paid calls

Use a clean local test environment with no hosted secrets. Set the following values in each terminal used for the test.

```dotenv
REEL_MODE=local
REEL_STAGE=local
REEL_DATA=tmp/voice-check
NEXT_PUBLIC_ORIGIN=http://127.0.0.1:3210
BASE=http://127.0.0.1:3210
ENABLE_AI=0
ENABLE_LIVE=0
LOCAL_NARRATOR=0
```

1. Run `npm run build` and then `npm start`. In a second terminal run `npm run worker`.
2. In a third terminal set `TEST_FAL_VOICE=1` for Playwright only. Run `npm run e2e -- tests/voiceover.spec.ts tests/buyer.spec.ts tests/cinema.spec.ts tests/entry.spec.ts tests/studio-saving.spec.ts`. Use the same project directory for all commands.
3. The browser fixture checks for a local vault under `tmp/voice-*` and a loopback server. It replaces the fal response with an audio file in the test process. The real application reads the cached recording. The worker renders the movie locally. This tests language and voice selection, permissions, timing, playback, checkout and reuse of the approved audio. Listen to the live provider voices separately before rollout.

Run `npm run test` for the model contracts, the billing gates and delivery tests. Run `npm run e2e -- tests/paid-finishing.spec.ts tests/photo-motion.spec.ts` with the same local fixture settings for the finishing journey. These tests intercept external responses and encode actual files locally. They do not establish live provider quality or payment acceptance.

Run `node --import tsx scripts/check-director.ts` with local Chrome installed for an offline SDK and WebRTC recording test. The hosted `scenes-verify-director` diagnostic performs the same synthetic capture using bundled Chromium, consumes worker time and never calls fal. Neither verifies a paid provider session. Add `--full` locally to test a 90-second 1080p export and a 30-second portrait cut.

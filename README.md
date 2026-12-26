# Scenes of Us

Read the [domain migration and launch report](REBRANDING-REPORT.md) before a hosted release. Regenerate brand artwork with `npm run brand:assets`. Run `npm run test:brand` to check public naming and migration rules.

Private family films and interactive memory books from real family stories. English and German are available. The US editions cost $29 for 30 seconds, $39 for 1 minute and $59 for 2 minutes, paid once. All three editions are built in and need no pricing environment variables. See [automatic narration and pricing setup](docs/fal-and-cinema.md).

See the [implementation report](SCENES_OF_US_IMPLEMENTATION.md) for review links, test results, deployment checks and limitations. The [example library](docs/example-library.md) lists the original photographs, all film files and captions. See [language settings](docs/locale.md), [edition prices and purchase terms](docs/catalog.md), [family and gift controls](docs/family.md) and [measurement](docs/measurement.md) for configuration.

Use the [private admin test guide](docs/admin-test.md) to verify one email address and render test films on the deployed site without charging a card.

## Local run

Use Node 22.14 or a compatible recent Node 22 patch, npm and Chrome. The tested Windows setup has Node 22.14.0 and npm 10.9.2. Use a fresh local folder for private data. Do not share .private, .env.local or browser traces.

1. Run `npm ci --include=dev`. The lockfile pins the stack and platform FFmpeg packages.
2. Optional. Copy .env.example to .env.local for overrides. The default local path needs no secrets.
3. In terminal one run `npm run worker`. Leave this worker running during previews, exports, expiry and cleanup.
4. In terminal two run `npm run build` then `npm start`, or `npm run dev` for development. If NODE_ENV is globally set to production, clear it in the development terminal first.
5. Open [the home page](http://127.0.0.1:3210/) or [the 60th birthday entry](http://127.0.0.1:3210/60th-birthday-video). Keep the same host throughout. These services bind only to loopback.

The app uses SQLite WAL in .private and a local private vault. It creates the database automatically. The same worker and timeline generate a real browser-ready video in both modes. The fast in-browser composition gives immediate feedback. The worker export is authoritative for image processing, sound, captions and timing.

## Narration and film review

The local [15-second opening](http://127.0.0.1:3210/examples/the-long-way-home) uses the same 24 fps compositor, speech normalization, stereo sampler and H.264 encoder as customer exports. Its separately authored street scenery and road ambience are specific to that fictional story. Use `npm run sample:review` to render the captioned and clean 1080p review masters in docs/qa. The WAV performances and image assets are included, so no speech installation is required for the sample.

For local testing, use **Add AI narration on this computer** after opening the first preview, or **Voice & transcript** for a storyboard scene. Listen to the voice before approving. The local speech model is optional. It works on English text using a stock voice. It runs only on a loopback server outside cloud mode. There is no voice cloning. If the weights or Python packages are absent the control is hidden. Set `LOCAL_NARRATOR=0` to switch it off. The [paid film setup](docs/fal-and-cinema.md) adds MiniMax H3 Max Reference Director for fully generated films, MiniMax H3 Max Turbo, Meta Muse Video 2 and ElevenLabs v3 using a single fal key on Vercel. See the [production overrides](docs/vercel-fal.env.example) and [free-only configuration](docs/vercel-free-render.env.example).

The Windows review machine already has the optional model in .private. For a fresh Windows checkout with Python 3.13, install the local tools from the repository root and verify the [model release](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0) before starting the server. Keep these files out of public and out of Git.

```powershell
python -m pip install --target .private/speech --only-binary=:all: kokoro-onnx==0.6.1 onnxruntime==1.32.0 numpy==2.5.5 soundfile==0.14.0
curl.exe -fLsS -o .private/kokoro-v1.0.int8.onnx https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.int8.onnx
curl.exe -fLsS -o .private/voices-v1.0.bin https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
Get-FileHash .private/kokoro-v1.0.int8.onnx,.private/voices-v1.0.bin
```

The SHA-256 values used for this review were `6E742170D309016E5891A994E1CE1559C702A2CCD0075E67EF7157974F6406CB` and `BCA610B8308E8D99F32E6FE4197E7EC01679264EFED0CAC9140FE9C29F1FBF7D` in that order.

## Try the full journey

Use a private browser window. Choose authorized photos or the clearly fictional sample, add a name and memory, play and keep the opening. The sample option offers more photos in the storyboard. Add seven more pictures for Family. Give at least one middle photo a memory and write the closing message. Approve each scene, review the full cut, verify a test email such as buyer@example.test with the simulated link, then choose test payment. The local adapter sends no mail. Recovery from a different session writes a one-time link in .private/mail, accessible to the local operator only. No shared passwords or real accounts are seeded.

Once a film is delivered, download the MP4, create a gift link and print the QR card. Test in a different browser profile on the same computer. A loopback QR will not open on a separate phone. Replacing the link invalidates the old grant. Delete the project in the studio to test cleanup. See the [current handover](SCENES_OF_US_IMPLEMENTATION.md) for hosted setup and limitations.

## Verification

- `npm run gallery` generates missing story assets and `npm run test:gallery` verifies streams and captions. Run `node --import tsx tests/solo.ts --german` for the full German purchase and book test.
- `node scripts/layout-audit.mjs` checks every local sitemap URL and ten private entry pages at eight widths. `node scripts/compare-design.mjs` uses existing local captures to produce desktop and mobile comparisons.

- `npm run sample` regenerates public/long-way.mp4 and public/long-way.vtt. [Rights, assets and generation prompts](docs/media-rights.md)
- `npm run test` runs unit, structured-output, Stripe signature and embedded Postgres migration tests. The embedded database has test roles and a simulated storage schema.
- `npm run seed` uses the running local server and worker for a disposable eight-photo purchase. It writes the independent fictional full-length download to .private/fixture.mp4, stores captions beside it, then deletes the project. Never target a live service.
- `npm run seed:narrated` runs a private local purchase with the fictional Saturday Bus screenplay, 11 photographs and five offline narration takes. It writes .private/the-saturday-bus.mp4 and .private/the-saturday-bus.vtt and deletes the project.
- `npm run e2e` runs Playwright against the local server and worker. The offline test uses the film downloaded during the test purchase. The browser suite uses installed Chrome. The default port is 3210.
- `npm run test:media` checks other edition lengths, audio trim, side-by-side composition, rotation, vertical output and streams. `npm run test:recovery` uses a fresh local test database for failed worker recovery.
- `npm run lab` checks key templates and writes local metrics. `node scripts/layout.mjs` captures four viewports. `npm run lint`, `npm run typecheck` and `npm run build` are the release gates.
- `npm run report` prints the operator funnel. No ad spend is assumed. [Search measurement](docs/search-measurement.md) is documented separately. The operator keeps campaign plans and budgets locally.

## Map

Public pages and players live in app/(public), with editorial facts in lib/catalog.ts and lib/search.ts. The organizer interface lives in app/studio. app/gift, app/contribute and app/resume contain private link entry points. The API is under app/api. lib/db.ts and lib/projects.ts hold optimistic persistence and access checks. lib/commerce.ts, lib/ai.ts, lib/auth.ts and lib/store.ts isolate provider integrations. worker/main.ts consumes durable jobs. worker/render.ts and worker/music.ts produce the movie. The migration and container definition are in supabase/migrations and worker/Dockerfile.

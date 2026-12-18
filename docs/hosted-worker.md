# Hosted Studio rendering

The **scenesofus** project in the **scenseofus** Trigger.dev organization runs FFmpeg on demand. The project is separate from other connected organizations. It has no dependency on a desktop process, a Vercel daemon or a continuously running virtual machine.

## Test on production

1. Open [Admin Studio](https://www.scenesofus.com/studio?admin=1), verify the configured mailbox and check for **Admin test · No payment**.
2. Use authorized test media. Leave the paid fal option off for a free-credit test with music, captions and any recordings you provide. The paid option can incur real charges.
3. Choose **Keep this opening** after writing the opening line. Finish the storyboard, play the full preview and tick the review checkbox. Choose **Generate as admin**. The finished MP4 and gift controls appear under delivery.
4. You can close the tab. Return through the admin link to check the same project. Delete the test film when finished.

## How delivery works

- The production scheduler runs `scenes-check-queue` every five minutes. It checks FFmpeg, refreshes a short-lived trigger-only grant and picks up missed work. New jobs ask the worker to start immediately. A missed notification leaves the job in the durable project queue.
- `scenes-render-film` claims one job with a renewable four-minute lease. Competing or expired attempts cannot finish it. The project keeps the reviewed cut, including approved voice takes. Only the selected media and necessary edit data go to the hosted renderer. Short-lived signed URLs read the inputs and single-object upload links create fresh private files. The app checks the uploaded files before marking delivery complete. The scheduler cleans up abandoned output uploads.
- The production app validates [Trigger.dev workload identity](https://trigger.dev/docs/oidc) against the pinned issuer, signing key, project, environment, audience and task. Never give the worker the database password, Supabase service key, fal key, payment secrets, customer cookies or admin mailbox.
- The web service handles consented AI requests. It can submit and poll optional photo animation jobs using the existing budget and consent checks. Keep the original maintenance process for whole-project retention, conversion retries and other housekeeping. The hosted encoder does not perform general database cleanup.
- A Vercel deployment updates the web code. For changes in `trigger/`, `worker/` or shared encoding dependencies, deploy the worker separately from the same revision. Install dependencies with `npm ci --include=dev`, then run `npx --yes --package=node@22.22.0 --package=trigger.dev@4.9.9 trigger deploy --profile scenesofus --env prod --skip-sync-env-vars --project-ref proj_fusohckoyysbikwmvgbu --skip-update-check --skip-telemetry --depot-build` with an authorized account. This pins a runner with OIDC support and uses the managed builder on Windows. A deployment through an older connector may omit the run token. Check the project reference in `trigger.config.ts` before deploying. Never upload local vaults or workspace environment files.

## Operations

- [Worker status](https://www.scenesofus.com/api/worker) shows whether the scheduler checked in within 11 minutes. It does not expose a queue, projects or credentials. Check [Trigger.dev runs](https://cloud.trigger.dev/projects/v3/proj_fusohckoyysbikwmvgbu/runs?environment=prod) for actual render results. Run `scenes-verify-encoder` manually for a 90-second diagnostic using three public stills, private scratch uploads, download verification and deletion. It consumes compute and storage allowance.
- Hosted admin tests have a rolling allowance of 30 previews and five new exports in 24 hours across test drafts. Existing project limits still apply. [Trigger.dev Free](https://trigger.dev/pricing) has a monthly credit allowance. Runs may pause when credits run out. The schedule, retries, compute, storage, bandwidth and Vercel functions all count toward provider usage. No paid upgrade is required by this configuration.
- Only verified admin test films use this worker by default. Before rolling it out to customers, review media processing permissions, retention, support and available capacity, configure production budgets, then set `TRIGGER_ENABLE_CUSTOMERS=1` in Vercel Production and redeploy. This does not enable payments. Existing self-hosted workers still use their regular heartbeat.
- To pause the integration, disable the production schedule in Trigger.dev and set `DISABLE_HOSTED_RENDERER=1` on Vercel, then redeploy. Let running renders finish before a planned switch. Keep the same private database and bucket. Roll back matching web and worker revisions together. No schema change is needed.

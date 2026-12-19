# Private Studio tests on Scenes of Us

Use this workflow to check film creation, rendering and delivery on the deployed app. A test film has its own project and session. It receives the features of the selected edition. Stripe checkout, refunds, payment webhooks and purchase reporting remain separate.

## Enable one tester

In Vercel, open the web project's **Settings → Environment Variables**. Add these two **Production** variables from the [copyable template](vercel-admin-test.env.example), replacing the entire placeholder with a mailbox you control. Use one exact email address. Keep both variables server-only.

```dotenv
ENABLE_ADMIN_TEST_MODE=1
ADMIN_TEST_EMAIL=REPLACE_WITH_YOUR_EMAIL
```

Redeploy the production branch after saving. The test route is disabled by default. There is no new SQL migration, Stripe product, callback or public client key. Keep customer payment settings unchanged. The [hosted renderer](hosted-worker.md) verifies its identity with short-lived Trigger.dev tokens. Leave both admin variables on the website only.

## Test a film

1. Visit [English Studio](https://www.scenesofus.com/studio?admin=1) or [German Studio](https://www.scenesofus.com/de/studio?admin=1). Use a private window on a trusted device. Enter your configured email and choose **Send sign-in link**. The response deliberately hides which address is allowed.
2. Open the email in the browser where you want to test and select **Confirm email and open film**. Each link works once and expires after 15 minutes. The admin session lasts up to eight hours. The plain Studio URL resumes your verified test session. Use **Open regular Studio** for your separate customer project. Use **Return to admin test** to switch back.
3. Confirm the **Admin test · No payment** banner and zero balance. If you see a normal price or a Stripe checkout, stop and reopen the admin link.
4. Select Portrait (90 seconds), Family film (120 seconds) or Keepsake (180 seconds). Keepsake includes the widest feature set, including the timeline, offline book and vertical export. Use sample photos or files you have permission to use. You can keep a saved opening even while the MP4 is rendering. Add the required photos and captions to the storyboard, then play the rendered full preview.
5. For an ordinary film, confirm the review and choose **Generate as admin**. For an optional [full AI film](fal-and-cinema.md), enable **Allow fal AI for this film** on a new test project, keep the opening, finish the storyboard with individual photos and check the cost in the Reference Director panel. Only choose **Generate my AI film** if you want to spend fal credits. Play the result, check the likenesses and explicitly approve it.
6. Download the completed film and open its private gift link in a separate browser to check playback, downloads, replies and the book. Only share disposable test content with authorized testers.
7. Choose **Sign out of test** to end this browser's admin session. The next sign-in returns to the same active test film. Download anything you want to keep before using **Delete project** to remove that film and its private links. Sign in again for a fresh project or another edition.

No purchase is recorded. Real processing consumes worker, storage, bandwidth and daily budget capacity. Paid fal operations start disabled on each new admin sign-in. Only enable **Allow fal AI for this film** if you accept provider charges. Existing permissions, quotas, per-edition limits and configuration still apply. Turning off further calls cannot undo work already requested.

## Existing services

- Use the existing cloud setup with `REEL_MODE`, `REEL_STAGE`, `NEXT_PUBLIC_ORIGIN`, `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY`. Keep the private storage bucket and email provider available.
- Sign-in uses the same Supabase email flow as saved films. Check the [recovery email template](../supabase/templates/recovery.html) for both Magic Link and Confirm signup. If sign-ups are disabled, the tester must already have a confirmed Supabase Auth user. Use the matching operational host for your Supabase redirect allowlist. For the www host, add these URLs as separate entries.

```text
https://www.scenesofus.com/resume?request=*
https://www.scenesofus.com/de/fortsetzen?request=*
```

- If rendering is offline, check [worker availability](https://www.scenesofus.com/api/worker) and the Trigger.dev production runs. The next check is within five minutes under normal conditions. In [free mode](hosted-worker.md), admin tests and customer renders share one allowance. New paid provider requests are blocked and no separate preview or export reserve is required.
- Optional AI requires the existing fal configuration. See [the environment template](../.env.example) for narration, animation and colorization settings. No test action enables these features globally.

## Disable access

Delete or revoke any test gifts and invitations you no longer need. Sign out, set `ENABLE_ADMIN_TEST_MODE=0` in Vercel Production and redeploy. Changing the configured address also blocks the prior tester on the updated deployment. Independent gift and invitation links keep their own expiry dates until revoked or the film is deleted.

## Local regression

Use a disposable loopback build and worker on the same local data directory, for example `REEL_DATA=tmp/voice-admin-qa`, `REEL_STAGE=local`, `REEL_MODE=local`, `NEXT_PUBLIC_ORIGIN=http://127.0.0.1:3210`, `BASE=http://127.0.0.1:3210`, `ADMIN_TEST_EMAIL=tester@example.test`, `ENABLE_ADMIN_TEST_MODE=1`, `ENABLE_AI=0`, `ENABLE_LIVE=0` and `ENABLE_META=0`. Run `npm run test` and `npm run e2e -- tests/admin.spec.ts`. The browser test uses the local file outbox and private fixture media. It never needs a production credential.

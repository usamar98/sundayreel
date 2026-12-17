# Studio saving and MP4 availability

## When a customer sees unsaved changes

Ask them to keep their tab open, copy unsaved text and try **Retry save**. A successful save changes the status to **Saved privately**. Only then should they reload. If their session ended, they can allow first-party cookies and open their saved film in a separate tab. A guest without a valid owner cookie or verified email cannot reclaim access using a project ID. Never ask the customer to share their cookie or a private link.

## What changed

PostgreSQL received pre-serialized records as JSONB parameters. The driver serialized the text again, so a newly issued owner session was read back as a string. Opening Studio could succeed and the first authenticated write could fail with HTTP 403. SQLite stored plain JSON text and missed this failure.

The PostgreSQL store now binds the serialized text explicitly and casts it to JSONB in SQL. Both object records and old string-wrapped records can be read. The next normal write stores a correctly typed record. No schema change, data reset, RLS change or production backfill is required. The revision check still protects conflicting edits. An exact repeat of an acknowledged change keeps the original draft revision.

The browser also sends the expected project ID on Studio requests. Only a valid owner cookie can grant access. A stale tab receives HTTP 409 when its cookie points to a different project. Polling an expired session cannot create a replacement draft. Invitation and gift sessions retain their separate grant checks.

## Release and verification

1. Deploy the same Git revision to the web app and any separately hosted [media worker](../worker/Dockerfile). In a worker service using the repository root, use the existing Dockerfile or run `npm run worker` with FFmpeg and FFprobe available. Keep web and worker on the same database and private media bucket. The [delivery guide](delivery.md) lists the service configuration.
2. A new Studio session should return HTTP 200 from `/api/state`. Type a name and wait for `/api/save` to return 200. Refresh and check the same name and occasion. Verify again after switching language. Use a disposable draft for this check.
3. The owner state response includes `previewService`. A value of `offline` means the web app could not find a worker heartbeat within 45 seconds. Check that the worker is running and using the same database. A value of `unconfigured` means the cost reservation or daily cap does not allow a preview. Review `PREVIEW_RESERVE_CENTS` and `DAILY_CAP_CENTS` with the owner before enabling spend. A value of `ready` indicates a recent heartbeat and basic configuration in cloud mode. The actual daily budget is checked at render time.
4. Browser playback remains available during a rendering outage. A finished MP4, full rendered proof and paid export require the worker. Use test mode and isolated storage to check those paths. Never run the full browser test suite against a customer database.

## Regression checks

- `node --import tsx --test tests/postgres-records.test.ts` runs the installed postgres.js driver against embedded PostgreSQL. It checks the old encoding, normal writes, queue visibility, stable proof hashes, counters and revision-checked deletion.
- `npm run e2e -- tests/studio-saving.spec.ts` checks cookie loss, stale tabs, concurrent editing, interrupted responses, upload retries, pre-photo recordings and browser playback during a worker outage.
- `npm run test:recovery` tests failed renders and recovery on the original order. The full Playwright suite covers the purchase, private delivery and offline exports.

If an unrelated release must be rolled back, retain the PostgreSQL record fix in both processes. Restoring the old writer would reintroduce the session failure.

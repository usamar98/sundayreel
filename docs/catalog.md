# Pricing, purchased editions and photograph restoration

The [pricing module](../lib/pricing.ts) is the only source for new purchases. The site, Studio, search metadata, checkout and worker use the same three editions. No pricing environment variable is required. Older price and feature settings are ignored.

| Edition | US price | Photos | Film | Voice notes | Height | Revised exports |
| --- | --- | --- | --- | --- | --- | --- |
| Portrait | $29 | 5–10 | 0:30 | 2 | 1080p | 1 |
| Family film | $39 | 8–20 | 1:00 | 5 | 1080p | 2 |
| Keepsake | $59 | 12–30 | 2:00 | 10 | 1080p | 3 |

The free 15-second opening counts toward the finished runtime. With more photos, Studio can shorten the time each photo stays on screen. The pacing tool keeps the opening, locked scenes and audible recordings intact.

Each edition includes a private gift link. Portrait accepts three family contributions. Family film and Keepsake accept twenty. Family film includes an interactive memory book, recipient replies, three photo restorations and a printable QR card. Keepsake includes ten restorations, a timeline, an offline book and a 30-second vertical cut. A free opening still needs only one photo and one memory.

## Billing region and purchase protection

The three USD prices above are the basis for every market. Canada uses CAD. Germany and Austria both use EUR. [Regional prices](fal-and-cinema.md#one-time-cinema-prices) use a shared [ECB rate snapshot](../lib/price-rates.json), expressed as units per 10,000 EUR to keep the rate ratios exact. Divide the rate for the selected currency by the USD rate, multiply by the base price in cents and round once to the nearest local cent. The app adds no regional markup and does not calculate local tax.

Prices stay fixed between releases. To review the latest [ECB reference rates](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html), run `npm run prices:refresh -- --check`. Run `npm run prices:refresh` to update the snapshot locally. Check the diff, update the dated price table, run the validation below and ship the snapshot with the application. No API key, Vercel setting or runtime rate request is required.

New Stripe Checkout sessions use the saved amount and currency with [Adaptive Pricing](https://docs.stripe.com/payments/currencies/localize-prices/adaptive-pricing?payment-ui=stripe-hosted) disabled for the session. This keeps the selected currency through checkout. A card issuer may still apply its own exchange rate if the card uses another currency.

- The server rebuilds the quote, checks the approved draft and proof, and compares the displayed amount and currency with the remaining balance. A concurrent funding change forces a fresh review. [Group gift details](family.md) cover the test-only funding path.
- Each new pending order stores a copy of the server edition, market, currency, amount, funding and approved draft. The paid order determines revisions, resolution, portrait delivery, QR access, book export, replies and restoration allowances. Existing records without terms resolve to the original edition. Duplicate paid callbacks reuse the order and rendering job. Refunds cancel that order's deliverables and gift grants.
- Existing order snapshots stay intact. No migration is required. A new purchase always uses the current price for its selected edition and market.

## Private photo restoration

[Studio controls](../app/studio/restoration.tsx) send adjustments to the owner-only [restoration handler](../lib/restoration.ts). Sharp applies bounded color balancing, exposure and contrast, edge sharpening, optional cleaning of small dust spots and fine hairline scratches, portrait or landscape cropping with adjustable focus, and Lanczos enlargement up to twice the input size or a 3840-pixel long edge. Large missing areas and face reconstruction are outside this local filter's capabilities.

The original upload and normalized source stay intact. The owner can compare a separate private JPEG, explicitly approve its use, or return the scene to the original. Server-side scene validation rejects unapproved alternatives. Each approved source counts once against its edition even if it is later restored to the original in the storyboard. Up to three different previews per source are retained, with an overall limit of three times the edition allowance. Identical previews reuse their stored asset. Project deletion includes these variants.

Optional colorization uses [Bria through fal](https://fal.ai/models/bria/fibo-edit/colorize). Follow [the fal setup](fal-and-cinema.md). Each photo requires a separate explicit transfer permission. The service receives a JPEG without metadata. The server validates the returned image and preserves the original. The customer reviews and approves the result. Disable `ENABLE_COLORIZATION` to keep only local controls.

## Validation

- Run `npm run test` to check all three durations, price selection, stale settings, old orders, checkout and refunds.
- With a local server and worker, run `npm run e2e -- tests/cinema.spec.ts tests/buyer.spec.ts` for the purchase flows. Run `node scripts/review-pricing.mjs` for a read-only public page check. Pass `--live` to check the production domain without creating any drafts.

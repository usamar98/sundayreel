# Pricing, purchased editions and photograph restoration

The [pricing module](../lib/pricing.ts) is the only source for new purchases. The site, Studio, search metadata, checkout and worker use the same three editions. No pricing environment variable is required. Older price and feature settings are ignored.

| Edition | US price | Photos | Film | Voice notes | Height | Revised exports |
| --- | --- | --- | --- | --- | --- | --- |
| Portrait | $29 | 5–10 | 1:30 | 2 | 1080p | 1 |
| Family film | $39 | 8–20 | 2:00 | 5 | 1080p | 2 |
| Keepsake | $45 | 12–30 | 3:00 | 10 | 1080p | 3 |

Each edition includes a private gift link. Portrait accepts three family contributions. Family film and Keepsake accept twenty. Family film includes an interactive memory book, recipient replies, three photo restorations and a printable QR card. Keepsake includes ten restorations, a timeline, an offline book and a 30-second vertical cut. A free opening still needs only one photo and one memory.

## Billing region and purchase protection

The billing selector also offers Canada, Germany and Austria. See [regional prices](fal-and-cinema.md#one-time-cinema-prices) for the amounts in CAD and EUR. All prices are fixed in code. The app doesn't convert currencies or calculate local taxes.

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

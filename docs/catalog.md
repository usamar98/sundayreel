# Pricing, purchased editions and photograph restoration

See [cinema pricing and fal configuration](fal-and-cinema.md) for the new 90, 120 and 180 second editions. The cinema catalog is the default. Set `NEXT_PUBLIC_CATALOG=original` to use the previous offers. The separate `2026` experiment remains restricted to testing.

## Review an edition locally

The legacy catalog includes the original one-time Family documentary at US$69, with 8–15 photographs and a 90–150 second film. The optional original Short and Extended editions still use `NEXT_PUBLIC_SHORT` and `NEXT_PUBLIC_EXTENDED`. The Family book is included by default. `NEXT_PUBLIC_FAMILY_BOOK` controls it for the original catalog. A quote gets its amount, limits, currency and export options from [the pricing module](../lib/pricing.ts).

For a separate local review, set `NEXT_PUBLIC_CATALOG` to `2026` in the app and worker. Keep `REEL_MODE` local and `ENABLE_LIVE` off. Restart the dev server and worker after changing switches. A production-style build must be rebuilt when public variables change. A proposed edition is refused by the live payment path. These changes do not activate checkout with real funds.

| Edition | US price | Photos | Film | Recorded messages | Height | Revised exports |
| --- | --- | --- | --- | --- | --- | --- |
| Essential | $39 | 4–8 | 60 s | 2 | 720p | 1 |
| Family | $69 | 8–20 | 120–180 s | 5 | 1080p | 2 |
| Legacy | $109 | 15–50 | 240–360 s | 15 | 1080p | 3 |

All three test editions include a private gift link. Essential allows three family submissions. Family and Legacy allow twenty. Family includes an interactive book, recipient replies, three restored photographs and a printable QR card. Legacy adds offline book export, a timeline, ten restored photographs and a 30-second portrait version. I kept the existing photo minimums and chose three submissions for the basic room to distinguish it from the existing twenty-submission room. The existing one-photo opening is independent of those finished-film counts.

The private upload limit stays at 65 source assets for existing editions and the proposed Essential and Family editions. Legacy reserves 85 slots for 50 photographs, 15 recordings and space for submissions. A recipient with a valid reply-enabled gift has three additional slots for a reply, even when the organizer has used all available uploads. Generated restoration copies have their own limits and do not consume source or narration slots.

## Billing region and purchase protection

The region control in pricing and the studio is independent of the interface and film languages. US prices remain in USD. In the proposed catalog, Family also defaults to CA$89 in Canada and €64.90 each in Germany and Austria. Optional overrides use whole minor currency units.

| Region | Family | Optional Essential | Optional Legacy |
| --- | --- | --- | --- |
| Canada | `NEXT_PUBLIC_FAMILY_CA_CENTS` | `NEXT_PUBLIC_ESSENTIAL_CA_CENTS` | `NEXT_PUBLIC_LEGACY_CA_CENTS` |
| Germany | `NEXT_PUBLIC_FAMILY_DE_CENTS` | `NEXT_PUBLIC_ESSENTIAL_DE_CENTS` | `NEXT_PUBLIC_LEGACY_DE_CENTS` |
| Austria | `NEXT_PUBLIC_FAMILY_AT_CENTS` | `NEXT_PUBLIC_ESSENTIAL_AT_CENTS` | `NEXT_PUBLIC_LEGACY_AT_CENTS` |

Essential and Legacy stay USD-only in a region until that region has an explicit amount. The application performs no exchange-rate conversion or tax inference. Review the seller's applicable taxes, accounting, currency settlement and Stripe configuration before any live release.

- The server rebuilds the quote, checks the approved draft and proof, and compares the displayed amount and currency with the remaining balance. A concurrent funding change forces a fresh review. [Group gift details](family.md) cover the test-only funding path.
- Each new pending order stores a copy of the server edition, market, currency, amount, funding and approved draft. The paid order determines revisions, resolution, portrait delivery, QR access, book export, replies and restoration allowances. Existing records without terms resolve to the original edition. Duplicate paid callbacks reuse the order and rendering job. Refunds cancel that order's deliverables and gift grants.
- The storage change uses optional fields in existing project and order JSON records. No SQL migration is required. Roll back a pricing test by setting `NEXT_PUBLIC_CATALOG` to `original` and rebuilding the same application and worker code. Keep the snapshot reader for existing orders. An unpaid draft with an unavailable edition or region must select an active option before checkout.

## Private photo restoration

[Studio controls](../app/studio/restoration.tsx) send adjustments to the owner-only [restoration handler](../lib/restoration.ts). Sharp applies bounded color balancing, exposure and contrast, edge sharpening, optional cleaning of small dust spots and fine hairline scratches, portrait or landscape cropping with adjustable focus, and Lanczos enlargement up to twice the input size or a 3840-pixel long edge. Large missing areas and face reconstruction are outside this local filter's capabilities.

The original upload and normalized source stay intact. The owner can compare a separate private JPEG, explicitly approve its use, or return the scene to the original. Server-side scene validation rejects unapproved alternatives. Each approved source counts once against its edition even if it is later restored to the original in the storyboard. Up to three different previews per source are retained, with an overall limit of three times the edition allowance. Identical previews reuse their stored asset. Project deletion includes these variants.

Optional colorization uses [Bria through fal](https://fal.ai/models/bria/fibo-edit/colorize). Follow [the fal setup](fal-and-cinema.md). Each photo requires a separate explicit transfer permission. The service receives a JPEG without metadata. The server validates the returned image and preserves the original. The customer reviews and approves the result. Disable `ENABLE_COLORIZATION` to keep only local controls.

## Validation

- `node --import tsx --test tests/catalog.test.ts tests/core.test.ts` passed ten tests across the two catalogs, duration balancing, charge and refund behavior, entitlement snapshots, crop dimensions, source preservation, ownership and the existing database checks.
- `node node_modules/@playwright/test/cli.js test restoration.spec.ts` passed a local Chrome journey with a real uploaded image. It checked a second browser without ownership, draft rejection before approval, refresh, reversion and deletion.
- The proposed editions were exercised in an isolated Node process. The shared browser instance kept current prices. Live Stripe, hosted storage, regional tax handling and external colorization were not exercised.

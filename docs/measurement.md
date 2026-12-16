# Optional measurement and the private operator report

## Privacy and data flow

Measurement is off by default. The public footer controls an explicit browser choice. Global Privacy Control and Do Not Track override opt-in on collection. Disabling measurement clears the browser identifier and session attribution, removes the vendor frame, and updates the active owner's project when the request succeeds. Disabling also removes eligibility for pending unsent conversions on that project. A previously delivered event cannot be recalled. Separate operational usage and receipt records support billing and rendering.

The visitor ID is a random browser UUID created on opt-in. The server stores a SHA-256 digest for first-party funnel measurement. The only public input events are PageView, ViewContent, ExamplePlayed, ExampleCompleted, MemoryBookOpened and MemoryBookPageTurned. The server accepts exact English or German public paths from the site's route map. Query strings, fragments and private routes are rejected. [The central event map](../lib/measurement.ts) also defines the approved UTM source, medium and campaign codes. Only those codes survive. The session carries the latest approved public campaign into the project, then preserves the project's attribution through payment.

| Moment | First-party event |
| --- | --- |
| Guest begins a project | StartFilm |
| Photo accepted by the upload handler | PhotoUploaded and the first-upload milestone |
| First saved memory | MemoryAdded |
| Completed opening render and its verified playback | PreviewGenerated and PreviewPlayed |
| Approved storyboard and private invitation | StoryboardCompleted and FamilyInviteCreated |
| Server creates a checkout and confirms a payment | InitiateCheckout and Purchase |
| Final asset is ready | FilmDelivered |
| Recipient taps the reveal, first plays the gift or submits a reply | GiftOpened, FirstGiftPlayback and RecipientReplyCreated |
| Refund or final unsuccessful render attempt | Refund and TechnicalFailure |

Private activities are recorded first-party under the organizer's consent as project milestones. No recipient identifiers, family content, email, private links, contact information, playback filenames or raw UTM strings enter the ad payload. Retries use stable event IDs for orders, renders, invitations and submitted replies. The public event API cannot claim an upload, purchase or delivery. The [server consent and conversion code](../lib/measurement-server.ts) and the [commerce handler](../lib/commerce.ts) require an eligible confirmed order. No browser checkout redirect can create a purchase.

## Optional vendor adapters

Leave these disabled for development and during any unapproved advertising review. The vendor test in this repository substitutes local, in-memory scripts and sends no requests to real networks.

Browser measurement requires `NEXT_PUBLIC_PIXELS`, `VERIFIED_BRAND`, `REEL_MODE` set to cloud, a configured vendor ID, HTTPS and a consenting browser. Rebuild after changing the public switch. The private app keeps its original CSP. A separate same-site `/measurement` document is restricted to a no-referrer, script-only sandbox. The page must be public, the embedding browser must send the path-limited opt-in cookie, and configured SDKs load only within that frame. This design deliberately limits access to cookies, page contents and user identity. A vendor that requires storage access may lose matches or block events. Confirm compatibility with the specific SDK versions and regional consent requirements before launch.

| Adapter | Environment variable names | Payload |
| --- | --- | --- |
| Meta Pixel for Facebook, Instagram and Threads | `META_BROWSER_PIXEL_ID` | Public interactions and the confirmed receipt with [Meta event IDs](https://developers.facebook.com/documentation/ads-commerce/conversions-api/deduplicate-pixel-and-server-events) |
| Meta Conversions API | `ENABLE_META`, `META_TOKEN`, `META_PIXEL_ID`, `META_VERSION` | Worker sends a consented Purchase with a separate digest of the anonymous visitor key, purchase value, ISO currency and the same event ID as the browser |
| Snapchat | `SNAP_PIXEL_ID` | Public views and interactions, confirmed purchases with opaque [deduplication identifiers](https://developers.snap.com/marketing-api/Conversions-API/Parameters) |
| TikTok | `TIKTOK_PIXEL_ID` | Public page and example interactions and a [Purchase event](https://ads.tiktok.com/resources/help/article/standard-events-parameters?lang=en) |
| Google Analytics 4 | `GA4_MEASUREMENT_ID` | [Google tag events](https://developers.google.com/tag-platform/gtagjs/reference) including page views and ecommerce purchase |
| Google Ads | `GOOGLE_ADS_ID`, `GOOGLE_ADS_CONVERSION_LABEL` | Confirmed conversion with [transaction ID](https://support.google.com/google-ads/answer/6386790) |

The worker sends a Meta server purchase only with a verified HTTPS origin, enabled live Stripe processing and the separate server opt-in switch. The browser adapter can claim its anonymized receipt once, only when the same consenting owner browser returns to a public page within 24 hours of payment. Server and browser use a shared per-order nonce digest, independent of the Stripe ID, the private session and the order ID. Configure both Meta IDs to the same destination. Retries use a five-minute worker lease and the original event ID. Browser-only attribution will miss buyers who do not return, have blocked SDKs or lose their session. Local, demo, expired and refunded orders are ineligible for new vendor purchase events. No external platform delivery or attribution match was tested.

## Private reports and reconciliation

Run `npm run report` from the trusted operator environment. The default reads paid records. `npm run report -- --scope=test` and `npm run report -- --scope=demo` select separate datasets. There is no public reporting endpoint. The report reads the latest 90 days or the later `EXPERIMENT_START`. Use `--campaign=party`, `--campaign=one-organizer` or `--campaign=long-way` to limit the view. `--experiment=family` restores the original US Family experiment filter for recognized campaigns and includes its previous cost and decision fields.

- The funnel counts distinct, consented browser digests reaching each step in order. Reloads, repeat plays and out-of-sequence events cannot inflate it. Screen out test traffic using the report scope.
- Billing revenue groups actual settled balances by currency, selected billing region, package, film language, occasion, source and campaign. The report subtracts refunded receipts. Older or non-consenting records without an attribute appear under unavailable. Billing region reflects the buyer’s choice. Residence is unverified. Test group contributions are excluded from the organizer's balance.
- `RENDER_USD_PER_SECOND` prices measured worker time. Opening, proof and final jobs are separate operations. Terminal render failures are counted even without advertising consent. A missing price yields an unknown cost. The report never assumes a zero price or exchange rate.
- Supply `--spend` in USD only for reconciled ad spend over the same time window and filter. To reconcile an unpriced operation, pass a corresponding `--usd-<operation>` amount for **only the unpriced rows** from that invoice. A dated storage invoice, for instance, uses `--usd-storage`. Use `=` between a flag and the amount. Missing or mixed-currency inputs keep aggregate contribution margin unknown. The report rejects negative amounts and attempts to replace priced costs. This operation does not write to the database.

## Local verification

`node --import tsx --test tests/measurement.test.ts` passed four cases for consent, public/private separation, confirmed and deduplicated receipts, currency, billing reconciliation, visitor cohorts and refunds. `node node_modules/@playwright/test/cli.js test measurement.spec.ts privacy.spec.ts` passed four Chrome journeys. The isolated bridge test blocked outbound traffic, confirmed that its frame could not read its parent, and inspected the event arguments queued for all five browser adapters. The default-off journey verified consent removal, the German reader, unknown campaign values, fabricated conversion attempts and blocked identifiers. The CLI was exercised using the local test database.

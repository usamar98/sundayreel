# Family invitations and replies

## Invitation and review

After keeping the free opening, expand **Invite family** in the storyboard. Ask a question and optionally add up to six chapter names, one per line, and a local deadline. All invitees see these prompts. The deadline is stored as an instant and displayed in the recipient’s own time zone. It marks late replies without blocking them. Replace the invitation to publish changes or revoke it to stop further access.

Send the private link by copying it, choosing an installed share target or using the email draft action. No message is sent automatically. A contributor can reserve a chapter until submission or the end of their current browser session, up to a day. A reservation only displays availability to others. No other messages, photos, voices or names are listed.

An invitation requires no account. With permission, a contributor can write a message, add one photograph, include an audio note and add a short video. Camera and microphone recording start only on deliberate action. Video capture and upload are independent. Without device permission the guest can type or upload an existing file. Attachments are reviewed in the browser before submission. The owner can review submitted files privately, discard a submission, share it as a private bonus or add it as a scene. Move that scene in the normal timeline. **Finish with what I have** returns to final review without waiting.

In the studio, a scene can also include its own video. The film uses the part that fits the scene and returns to the photograph for any remaining time. A separate voice recording takes precedence over the clip soundtrack. The book keeps the individual clip playable. The studio and private forms show byte progress during upload and switch to a file verification status while the server processes it.

## Test contributions

Group funding requires loopback local mode and the server switch `ENABLE_GROUP_GIFTING`. Set the switch to 1 only for local verification and opt in when creating the invitation. Cloud mode and hosted deployments cannot use this adapter. The gift can still be completed by one organizer. The adapter uses the project’s currency and server quote, keeps pending reservations for 15 minutes and always leaves at least one currency unit for organizer checkout. A guest session has one pledge. Repeated confirmations cannot collect twice. Stale or excessive reservations are refused under the same optimistic write lock as orders.

Pending reservations can be cancelled. Confirmed test payments can be refunded before checkout. Starting checkout cancels pending reservations and subtracts only cleared funds. A full test order refund reverses the cleared family contributions. The test adapter never contacts a payment service. Live split collection, payouts and reconciliation require a separate payment design and merchant approval.

## Gift and reply

On each finished revision, choose the recipient, dedication, optional cover from that cut, closing message, reveal time, PIN, file downloads and sharing controls. The link grants access to that exact paid revision. The organizer can copy the link and, where included, print the private QR card. Share a PIN separately. Saved files cannot be recalled and anyone with a link can pass it along. The sharing switch controls the recipient’s sharing action.

After playback, eligible recipients can send a written, audio or video reply. They can review, retake, cancel and delete it from the submitting browser while the link remains valid. The private book can include it only after two actions. The recipient explicitly consents and the organizer chooses **Add as book epilogue**. This optional page leaves the original film and approved book snapshot unchanged. Removing the reply removes the page and its private files. An offline copy obtained before removal is unaffected.

## Implementation and hosting

- Session actors isolate uploads even when people use the same invitation. Server actions match tickets and staged assets against that actor and reject cross-session reuse. Unsubmitted guest attachments stay outside owner state and media routes. A per-tab marker rejects stale form submissions when a second invitation changes the browser’s session cookie. The marker by itself provides no access.
- Media is stored in the existing private vault. Video intake uses `FFMPEG_PATH` and `FFPROBE_PATH` or the installed FFmpeg binaries. Provide executable binaries and a writable temporary directory on the API host, as well as the existing worker. The API accepts MP4, MOV or WebM up to 20 MB, 30 seconds and 4K. It normalizes approved playback derivatives to H.264/AAC at 24 fps, up to 720p, removes metadata, and discards intake scratch files. Long film exports remain queued on the existing worker.
- The record store remains JSON. The fields added for session actors, grant options, contribution media, claims, consent, funding records and scene clips are optional. No SQL migrations are needed. Server controls continue to check the active grant, schedule, expiry, order and download terms.
- The local browser tests use fictional, isolated fixtures. The delivery test seeds a ready local job with a real sample movie to exercise post-purchase controls independently. The buyer test covers the real checkout and background rendering path. No production account, payment or physical camera is required.

## Local checks

Run `node --import tsx --test tests/family.test.ts` to check payment state transitions, independent guest sessions, private media eligibility and transcoding with audio and silent WebM inputs. With the local server running, run `npx playwright test tests/community.spec.ts tests/family.spec.ts --workers=1`. Enable `ENABLE_GROUP_GIFTING` before starting the server to include the optional sandbox pledge scenario. The browser fixtures write local screenshots to `docs/qa/contribution-de-320.png` and `docs/qa/reveal-en-375.png`. These contain fictional test data and are excluded from version control.

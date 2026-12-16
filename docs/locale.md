# Languages in Scenes of Us

## How selection works

English URLs remain unchanged. German paths such as `/de`, `/de/studio`, `/de/preise`, `/de/beispiele`, `/de/erinnerungsbuch` and `/de/hilfe` serve localized HTML via same-origin rewrites. The language of that path takes precedence. A user's region preference in `reel-region` or the primary browser locale selects US or Canadian English and German or Austrian German. The selector works without an account. /de pages use informal German with regional terms such as “Pension” in Austria.

| Setting | What changes |
| --- | --- |
| Website language | Navigation, help, editor labels, date and number formats, recovery links, gift and book controls. Private views switch in place so selections, recording forms and unsaved words remain mounted. |
| Film language | The opening and storyboard offer a separate control for English or German. New drafts start in the website language. The output language informs transcription, narration, caption tracks and offline book controls. A change leaves the family's original words and recordings intact. |
| Billing region | Checkout and price controls use the configured markets and package. A change to the website language keeps the chosen currency. |

The language preference grants no access to private resources. Invitations, gifts and recovery still require their existing scoped credentials. Those routes in both languages have private headers, indexing exclusions and no sitemap entries. Public pages have canonical links and reciprocal regional alternatives. US and Canadian English share a URL and German and Austrian German share a URL.

## Adding content

- Register the English and German paths in `lib/locales.ts` or `lib/new-routes.ts`. Public pages also need a matching sitemap entry via `lib/search.ts` or `newPublicPaths`. Restart the development server after adding route mappings.
- Server components use `await serverLocale()`. Client components use `useLocale()`. Both offer `locale`, `de`, `href(path)` and `t(key)`. Use `t(english, german)` for local pairs or register shared keys in `lib/de.json`. Regional terms and restricted numeric templates live in `lib/translations.ts`.
- Translate interface labels and safe application errors. Render family text and names directly. For private narration or transcription, check provider eligibility and ask for consent before sending data.
- The local flow supports both languages with user recordings, captions and deterministic editing. Pronunciation preview uses installed offline browser voices. The local synthetic speaker supports English. A German synthetic narrator needs a licensed multilingual voice.

## Configuration before a production release

No translation API, database migration or new signing key is required by the language selector.

1. Set `NEXT_PUBLIC_ORIGIN` to the public HTTPS origin. Set Supabase Auth Site URL to the same origin without a trailing slash. Allow both `/resume?request=…` and `/de/fortsetzen?request=…` return paths on that exact host. Install `supabase/templates/recovery.html` as the sign-in email body for Magic Link and Confirm signup, using a bilingual subject. The [Supabase email template variables](https://supabase.com/docs/guides/auth/auth-email-templates) provide the redirect address and one-time token hash. Verify each path with the configured mail service using test recipients. Dependencies include `SUPABASE_URL`, `SUPABASE_SECRET_KEY` and `SUPABASE_PUBLISHABLE_KEY`.
2. Optional external storytelling and transcription use `ENABLE_AI`, `OPENAI_API_KEY`, `STORY_MODEL`, `TRANSCRIPTION_MODEL`, `DAILY_CAP_CENTS` and `AI_RESERVE_CENTS`. Check the selected models and account permissions before enabling paid processing.
3. Configure `ELEVENLABS_KEY`, `ELEVENLABS_STOCK_VOICE` and `NARRATOR_LICENSED` only with appropriate licensing and consent. The [ElevenLabs speech API](https://elevenlabs.io/docs/api-reference/text-to-speech/convert) receives the film language. Review generated pronunciation in both languages before rollout. `LOCAL_NARRATOR` controls the optional local English voice.

## Local verification

Run `npm run dev` and `npm run worker` with local data only. Run `node node_modules/tsx/dist/cli.mjs --test tests/locale.test.ts` and `node node_modules/@playwright/test/cli.js test tests/locale.spec.ts`. The mutation tests target local fixtures. They cover the draft, language switch, sample isolation, image upload, a real 15-second German render with a matching WebVTT track, the local email confirmation path and deletion. The browser SEO test checks generated HTML, alternate links, response headers, sitemap and private exclusions.

Local Chrome layout checks covered German public pages, the studio, the example reader, gallery and invalid gift and invitation states at 320, 375, 390, 430, 768, 1024, 1240 and 1440 pixels. Screenshots are under `docs/qa/locale/` in the QA workspace. Live SMTP, external speech, AI generation, real payment and deployed routing remain unverified.

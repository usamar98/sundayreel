# Scenes of Us search measurement

English and German share one [production sitemap](https://www.scenesofus.com/sitemap.xml). The site uses English for the US and Canada and German for Germany and Austria. See [Search Console setup](search-console.md). Treat the following queries as hypotheses until measured. Core pages live in `lib/search.ts`, occasion guides in `lib/guides.ts` and example media in `lib/public-films.ts`. Preserve each video's original public release date. Include page revision dates only when editorial changes can be verified.

| Path | Primary query | Two related questions | Intended action | Event |
|---|---|---|---|---|
| / | personalized family documentary maker | What will the opening look like? Can I start alone? | Play the example | sample_play |
| /birthday-video-maker | birthday video maker from photos | How do I collect messages? Can I use one voice? | Pick a starting path | start |
| /60th-birthday-video | 60th birthday video for Dad or Mom | Can I make it alone? What should I ask? | Watch a personal opening | preview_played |
| /examples/the-long-way-home | example birthday tribute video | What did the daughter supply? What fits in 15 seconds? | Play the timed film | sample_play |
| /tools/birthday-video-planner | birthday video length calculator | How long should each photo stay? Do voice clips add time? | Transfer the plan | start |
| /guides/what-to-say-in-a-birthday-video | what to say in a birthday video | How can a sibling be funny? How can I thank Mom? | Try a detail and begin | start |
| /pricing | family documentary gift cost | Can I try it free? Are changes included? | Review an offer and continue | checkout |
| /help | play a birthday film offline | Where is my download? What if a message is late? | Resume a film | delivery |
| /privacy | private birthday video sharing | Who can watch? Can I erase my uploads? | Manage access in the studio | public_visit |
| /digital-memory-book | make a digital memory book with videos | Can I add a letter? Can it be kept offline? | Explore an example spread | book_open |
| /de/geburtstagsvideo-erstellen | Geburtstagsvideo mit Fotos erstellen | Wie starte ich allein? Wer kann mitmachen? | Begin a birthday film | start |
| /de/goldene-hochzeit-video | Video zur goldenen Hochzeit | Wie erzähle ich 50 Jahre? Wie sammeln wir Stimmen? | Watch the anniversary example | sample_play |
| /examples/the-saturday-bus | family documentary example | How are three chapters paced? Do captions work? | Play a chapter | sample_play |

## Verification after authorized launch

1. Confirm HTTPS, a single preferred hostname, response and cache headers, XML membership, no staging host and no exposed credentials. Use URL Inspection on all templates and test the watch page with the Rich Results Test. Check the HTML response before and after rendering. Confirm robots and CDN/firewall policy with Googlebot, Bingbot and OAI-SearchBot. Keep GPTBot policy separate. See [Google’s generative search guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide), [video discovery](https://developers.google.com/search/docs/appearance/video), [VideoObject](https://developers.google.com/search/docs/appearance/structured-data/video), [noindex behavior](https://developers.google.com/search/docs/crawling-indexing/block-indexing) and [OpenAI’s crawler list](https://developers.openai.com/api/docs/bots).
2. Verify the domain in Google Search Console using an approved DNS record. Submit the production sitemap. Review discovered, crawled and indexed pages, selected canonicals, video indexing and Core Web Vitals. Track impressions and clicks per landing page and country weekly. Field targets at p75 are LCP ≤2.5 s, INP ≤200 ms and CLS ≤0.1. [Web Vitals definitions](https://web.dev/articles/vitals)
3. Verify ownership in Bing Webmaster Tools, submit the same sitemap and check URL Inspection. Where available export [AI Performance](https://blogs.bing.com/webmaster/2026/2/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview/) citations, cited URLs and grounding queries. Keep AI traffic and citation counts separate. Never attribute a citation from referrer traffic alone.
4. Compare visits, sample plays, starts, first uploads, playable previews, checkout, payments and verified deliveries. Use a first upload as a qualified visit proxy. Use permissions and aggregate counts. The local funnel stores public path and allowlisted campaign codes. It does not identify returning people across devices. Treat incomplete consent coverage and small counts as limitations. Validate the full path with synthetic data excluded from paid reports.
5. Each month ask the questions below in a clean US English session. Save a dated row only after observing an answer. Record product, surface, locale, exact question, displayed answer, cited URL, supported or incorrect claims, evidence link and the relevant correction. Do not use real family material.

## Fixed accuracy audit

1. Can one person make a private 60th birthday film with Scenes of Us?
2. What can I preview before signing up?
3. How many family photographs fit two minutes?
4. Does a voice over a still count twice in the planner?
5. Can I use original voice notes or only captions?
6. How much does the Family documentary cost and is it recurring?
7. Can I change a date before paying?
8. Can I take an MP4 to a party without internet?
9. What happens to late family messages and the original cut?
10. How can I revoke the gift and remove the source photos?

## Observations

No external indexation, AI answers or citations tested. The local HTML and browser checks are documented separately in the delivery report.

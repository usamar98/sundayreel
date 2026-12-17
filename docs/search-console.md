# Scenes of Us · Google Search Console

**Domain property** `scenesofus.com`

**Preferred website** [www.scenesofus.com](https://www.scenesofus.com/)

**Sitemap to submit** [https://www.scenesofus.com/sitemap.xml](https://www.scenesofus.com/sitemap.xml)

## Submit once

1. Open [Search Console](https://search.google.com/search-console/welcome) and choose the Domain property **scenesofus.com**. If it is missing, select **Add property → Domain**, enter `scenesofus.com` without a protocol or www and select **Continue**.
2. If Google asks for verification, select **Verify** against your existing DNS record. If it fails, compare Google's account-specific TXT value with the root records in Vercel. Add Google's exact TXT value at the root only if it is missing. Keep existing records in place. Check **Settings → Ownership verification** for confirmation. [Google ownership instructions](https://support.google.com/webmasters/answer/9008080)
3. Open [Sitemaps for scenesofus.com](https://search.google.com/search-console/sitemaps?resource_id=sc-domain%3Ascenesofus.com). Paste the full sitemap URL above and select **Submit**. If the input already shows `https://www.scenesofus.com/`, enter only `sitemap.xml`. If that exact sitemap already has a successful status, Google can read future changes at the same URL.
4. Check **Status** and **Last read**. If Google cannot fetch it, open the URL in a signed-out browser. Check for a 200 XML response, a firewall challenge or a redirect, and confirm the same URL is listed in [robots.txt](https://www.scenesofus.com/robots.txt). [Sitemaps report help](https://support.google.com/webmasters/answer/7451001)
5. In **URL inspection**, paste a full URL from the list below. Select **Test live URL**, confirm that Google can fetch and index the page, then **Request indexing** for a few important new or changed pages. Repeating a request for one URL does not speed up crawling. [Google recrawl guidance](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl)

## First URLs to inspect

| Page | Purpose |
| --- | --- |
| [Home](https://www.scenesofus.com/) | Check that the declared and Google-selected canonical converge on the www version. |
| [Birthday video maker](https://www.scenesofus.com/birthday-video-maker) | Check a high-intent product page and its free preview action. |
| [Digital memory book](https://www.scenesofus.com/digital-memory-book) | Check the book guide and link to the working album. |
| [The Saturday Bus](https://www.scenesofus.com/examples/the-saturday-bus) | Check the 92-second video, visible poster, transcript and chapters. |
| [German birthday video maker](https://www.scenesofus.com/de/geburtstagsvideo-erstellen) | Check the German heading and self-canonical. |
| [German memory book](https://www.scenesofus.com/de/digitales-erinnerungsbuch) | Check the translated guide and alternate links. |

## What the files do

- **sitemap.xml** combines English and German page URLs, language alternates, images and videos. Google accepts these [combined extensions](https://developers.google.com/search/docs/crawling-indexing/sitemaps/combine-sitemap-extensions). Submit the live URL. The downloaded copy is for reference.
- **robots.txt** is read automatically at the website root. Search crawlers can access public pages. The application also protects private pages with access checks and noindex headers. Keep private links out of inspection requests and marketing.
- **llms.txt** is an optional reading list for tools that use it. Google Search does not require an AI file. Keep answers and examples visible in HTML. [Google guidance on generative search](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)
- **Domain verification** uses DNS. The Domain property needs no HTML verification file. For a separate URL-prefix property, Google generates its own token or HTML file. The optional `GOOGLE_SITE_VERIFICATION` variable accepts only the meta tag's content value. Ownership verification for OAuth branding is a separate review.

## First four weeks

- **Day 1** · Save the date, sitemap status and the initial inspection results. Check the [Rich Results Test](https://search.google.com/test/rich-results) on an example film and the pricing page. A valid result does not guarantee display.
- **Week 1** · Review **Pages** and **Video pages**. Inspect any unexpected blocks, soft 404s, duplicate canonicals or inaccessible posters. Compare against the submitted www URLs. A redirect on the bare domain is expected.
- **Weeks 2–4** · Compare **Performance → Search results** by page, query, country and device. Review impressions, clicks, CTR and average position. Compare equivalent date ranges. For pages with impressions but few clicks, align the title and first paragraph with the real query. For pages with clicks but few previews, test the example and creation flow on mobile.
- **Ongoing** · Share useful examples or the [film length planner](https://www.scenesofus.com/tools/birthday-video-planner) with relevant audiences. Use genuine editorial outreach. Avoid link schemes, manufactured reviews and duplicate pages. Check field performance when there is enough traffic.

Google decides when to crawl, index, rank or cite a page. Discovery can take days to weeks. Keep a record of measured outcomes separately from release tests.

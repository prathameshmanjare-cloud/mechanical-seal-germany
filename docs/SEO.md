# SEO: what is built and what to do at launch

No one can guarantee a position on Google. The site now has the technical base and content to compete; authority
(links, mentions, time) has to be earned after launch.

## Built

| Part | Detail |
|---|---|
| Finished HTML | 210 pages, 500 series pages and 15 German pages are static HTML; article pages are rendered by `api/product-page.js` |
| Titles, H1s, descriptions | `content/seo/pages.mjs`; unique for every page, the build fails on duplicates |
| Series pages | `/series/<maker>-<series>/`, one per seal series with at least 4 articles, with every size, part number and material |
| Articles | 38,881 articles. Those that differ only in material share one canonical address, so the sitemap lists 11,809 |
| German | `/de/…` in `content/seo/de.mjs`, paired with the English pages by hreflang |
| Guides | How a seal works, face materials, failure patterns (English and German), `content/seo/guides.mjs` |
| Structured data | Organization, WebSite, BreadcrumbList, CollectionPage, ItemList, TechArticle, Product (`shared/seo.mjs`) |
| Old site | 301/308 redirects for all pages found in the menu of the present live site, incl. `kontakt.html`, `unternehmen.html` |
| Unknown addresses | Real 404 status |
| Fonts | Served from our own domain (`src/fonts/`), no request to Google |

Product data has no price or offer, because the catalogue has none. Google therefore shows no price or star results,
and Search Console may list "missing offers" for articles. Do not invent prices or ratings to remove that notice.

## Before going live

1. An engineer checks the guides and the German pages; a native speaker reads the German text.
2. Confirm company data: the client's legal text gives the phone as `+49 217 362 9923`, the site shows `+49 2171 3629923`.
   The street address is not in the client's text. Both appear in the structured data (`shared/seo.mjs`).
3. Clarify who runs the present live site: it lists another email address (sepatecseals@t-online.de).
4. Set `www.mechanical-seal-germany.com` as main domain in Vercel and redirect the bare domain to it.

## On launch day

1. Open an article page, view source, and check that the text is there. Open `/does-not-exist/` and check status 404.
2. Google Search Console: add the domain, submit `/sitemap.xml`, request indexing for home, `/shop/`, `/de/`.
3. Bing Webmaster Tools: import from Search Console.
4. Google Business Profile for the Leverkusen address.

## After launch, in this order

1. Links: pump repair shops, distributors, suppliers, trade directories (wlw, Europages), associations, trade press.
2. Watch Search Console each week: which series and part numbers get impressions; extend those pages first.
3. Replace the standard paragraphs of the client package. About three quarters of all paragraphs repeat on other pages.
4. Real photos, drawings and case reports from the workshop: the strongest proof of experience.
5. More languages only with real translation, after German works.

Realistic order of results: part numbers and series names first, then German category terms, the single word
"mechanical seal" last. That one is held by large makers and distributors.

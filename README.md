# SAP Parts webshop (V7.1)

React + Vite site for the SAP Parts mechanical seal catalogue, built from the client's developer package
(`content/sap-parts/`: 210 pages, 38,881 articles). Deployed on Vercel at https://www.mechanical-seal-germany.com.

## Commands

```bash
npm install
npm run dev       # content build + Vite dev server (API mounted at /api)
npm run build     # content build + vite build + server build + postbuild (finished HTML pages, sitemaps, robots)
npm run preview   # serves dist/ with the API
npm run content   # regenerate src/generated + public/data only
```

## How it fits together

| Path | Role |
|---|---|
| `content/sap-parts/` | Client package: category tree, page texts, product CSV (gzipped), filter tables, import notes, QA report |
| `scripts/build-content.mjs` | Validates the package and writes `src/generated/site.json` (page tree, SEO, filters) and `public/data/pages/*.json` (parsed copy). Fails on duplicate routes/SKUs or broken links |
| `shared/catalog.mjs` | Loads and normalises products (used by the build and the API) |
| `shared/search.mjs` | Search/filter/sort rules shared by API and UI |
| `api/search.js`, `api/product.js` | Vercel Functions for listings and article pages |
| `content/seo/` | Search titles and H1s, knowledge guides, German pages. See `docs/SEO.md` |
| `scripts/postbuild.mjs` | Renders every page, series and German page to HTML with head and structured data; 404 page, sitemaps, robots, llms.txt; checks `vercel.json` |
| `api/product-page.js` | Renders `/product/<sku>/` on the server; unknown numbers answer 404 |
| `src/lib/redirects.js` | Old URLs → new routes (mirrored as 301s in `vercel.json`) |

Templates: Home, Listing (Template A), Information (Template B), Legal, Product (`/product/<sku>/`).

## Open items before go-live

- **Legal review:** the Legal Notice shows the street address from company data (`src/data.js`); it is not in the
  client's text. Directors, register and VAT come from the client text as supplied.
- **Enquiries** go to `europe@sapparts.com` via the visitor's mail app (no server-side form yet).
- **Data governance:** all articles are flagged `PUBLISHED`/approved in the package although the package notes say
  values are not independently verified. Product pages carry a verify-before-ordering note.
- **Images** are 8 representative category renders; per-page and per-SKU images are still to be produced.
- **First deploy check:** open `/api/search?scope=P005` on the deployment and confirm `"total": 5211`
  (proves the CSV files are bundled with the functions).
- **SEO launch steps:** see `docs/SEO.md`.

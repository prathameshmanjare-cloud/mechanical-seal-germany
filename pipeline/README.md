# SAP Parts image pipeline: phase 2 (locked templates)

Deterministic category and product layouts. The logo, text, icons, banner and accents are code; only the product cutout is an input.

```
npm install                 # in pipeline/
npm test                    # logo hash, 37-category fit, master diff, golden, copy rules
npm run export:templates    # editable SVGs -> 01_templates/{category,product}_master
npm run render:categories   # layout check of all 37 with placeholder art -> 03_working/ (never release)
```

| File | Role |
|---|---|
| `src/template.mjs` | Locked layout constants, colours, icons. Bump `TEMPLATE_VERSION` on any change. |
| `src/text.mjs` | Locked Montserrat fonts, measurement, wrapping. Copy that does not fit throws; it is never clipped. |
| `src/content.mjs` | Builds slots from `categories.csv`, doc 02 matrix and `products_import.csv.gz`. Missing source data omits the statement. |
| `src/render.mjs` | SVG to PNG (resvg) to sRGB WEBP (sharp). `assertReleasable` blocks placeholder art. |
| `src/diff.mjs` | Pixel-diff helpers. |
| `00_sources/` | Approved master crop, original logo (SHA-256 pinned), doc 02 matrix as JSON. |
| `04_qa/golden/` | Golden render for drift detection. Re-bless only with SAP Parts sign-off. |

## Rules enforced by tests
- Logo file hash equals the approved asset.
- Category images never carry the disclaimer; product images carry exactly `Bild nur zur Visualisierung | Image for illustration purposes only`; no SKU in artwork.
- All 37 page ids, URLs and filenames match `categories.csv` and doc 02.
- Title is one line at 44 px or more; otherwise the "Mechanical Seal – " prefix is dropped. Feature rows wrap to at most 2 lines at 26 px or more.
- No banned supplier names and no "not verified" text.

## Known gaps (need client input)
1. Font is Montserrat as a stand-in; the master's exact typeface is unknown.
2. The logo in the approved screenshot differs in detail from the original logo file. The template uses the original file, as the brief requires. Logo is 383 x 150 px, so exports above about 1.0x show softness; a vector or large original is needed.
3. Export size: layout is 1418 x 1132 (5:4, measured from the master). Confirm the shop's size and aspect ratio.
4. Row 1 icon is chosen per category family; the other three icons are fixed. Confirm.
5. Category titles follow `Mechanical Seal – <name>`; parent titles use the page name. Confirm wording and approve the doc 02 draft feature copy (`copy_approval` is false for all).

# Phase 3 (models, in progress)

```
node src/families.mjs                 # internal family registry -> 02_models/registry.generated.json (gitignored)
node src/render-pilot-categories.mjs  # P004-P007 Blender cutouts composited into the locked template -> 03_working/pilot
blender -b -P blender/build_seal.py -- spec.json   # one parametric scene
```

| File | Role |
|---|---|
| `blender/build_seal.py` | Parametric scene for 4 construction classes: SS single spring, MS multi-spring, CS conical, CY cylindrical, WS wave spring. Rotary head + separate stationary seat, "SAP Parts" engraving, transparent PNG out. Dimensions are nominal proportions of shaft diameter until drawings are approved (`geometry_status: NOMINAL_PROPORTIONS`). |
| `02_models/materials.json` | Appearance library. SiCAR and PTFE are `PENDING` (Q6). |
| `src/materials.mjs` | Resolves a row to rotating / stationary / secondary slots. Ambiguity gives `NEEDS_REVIEW`, pending appearance gives `BLOCKED`. |
| `src/families.mjs` | Groups all 38,881 articles into 77 candidate families by construction class + source sheet. |
| `src/render-model.mjs` | Row to Blender spec to cutout, hash-cached. |

Status: nothing here is `MODEL_APPROVED`. Pilot renders are candidates for SAP Parts review. Blender 5.3 on Apple GPU: about 15 s per 1200 px / 48 spp cutout.

# Batch runner (`src/batch.mjs`)

```
node src/batch.mjs run --pages P004,P005 --combos "CAR/CER/NBR" --sizes 20,22,24 [--series "GD A1"] [--family FAM-..] [--limit N] [--workers 4] [--dry-run]
node src/batch.mjs sample  --family FAM-..       # 10% (min 6) contact sheet -> 04_qa/samples/
node src/batch.mjs signoff --family FAM-.. --by NAME --model-approved --sample-passed    # or --sample-failed
node src/batch.mjs release [--family FAM-..]     # promote + copy to 05_release + 06_import/product_images.csv
node src/batch.mjs categories                    # 37-row manifest; renders pages with a scene model
node src/batch.mjs report                        # 04_qa/reports/summary.md
```

- **Resumable and idempotent.** Each article stores an input hash (row fields, template version, scene script hash, model hash). Unchanged articles are skipped; changing a material only re-renders the articles that use it.
- **Dedupe.** Cutouts are cached by geometry hash. 12,040 spring-category articles need 1,172 unique cutouts (about 5 h on this machine) while geometry is nominal. When drawings give real per-series dimensions the count grows toward one per series x material x diameter.
- **Gates.** `run` stops at `AUTOMATED_QA_PASSED`. Only `release` can set `RELEASED`, and only when the family is `MODEL_APPROVED` in `02_models/approvals.json` and a sample sign-off passed. A failed sample blocks the family. Tested in `test/batch.test.mjs`.
- **Never auto-approves.** `approvals.json` ships empty. Sign-off is an explicit, named command run after SAP Parts reviews the sample sheet.
- **Statuses** follow the brief: SOURCE_MISSING, MODEL_PENDING, MODEL_APPROVED, RENDERED, AUTOMATED_QA_PASSED, SAMPLE_QA_PASSED, RELEASED, BLOCKED.

# Catalogue pictures (all seal pictures of the site)

```
blender -b -P blender/catalogue.py -- --out DIR --res 1400 --samples 40 [--only cartridge,multi-CAR-CER-NBR]
node src/catalogue-images.mjs DIR     # -> public/img/{seals,spring,category,home,404}
node src/render-type13.mjs            # Typ 13 / 13N article pictures with the new cutouts
```

Our own models in a plain catalogue look: parts lying on a table, one soft window light, neutral metal, light grey ground. Each model is a generic example of its design (not a manufacturer's product, not to scale) and stays labelled as representative. Which page shows which picture: `SEAL_PICTURE` in `scripts/build-content.mjs`; menu cards: `MENU` in `src/catalogue-images.mjs`.

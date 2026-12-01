# SAP Parts image and copy pipeline: review and implementation proposal

Prepared 2026-12-01 against the handover package (docs 00, 01, 02, `categories.csv`, `product_category_links.csv`, approved master screenshot, logo JPG) and the full product master (`content/sap-parts/01_Artikel_und_Filter/products_import.csv.gz`, already in this repo from the 15 Nov package).
All numbers below come from `scripts/profile-image-catalog.py` (output: `docs/image-pipeline-profile.json`). Rerun it any time.

## 1. Package review: what is solid

| Check | Result |
|---|---|
| Article records | 38,881 unique SKUs, 0 duplicates, matches the historic count |
| `product_category_links.csv` vs product master | 38,881 links, 0 orphans either way, 0 page mismatches |
| Technical category pages | exactly 37 (P003 to P039), 7 parents + 30 children, matches doc 02 |
| SKU as filename | all 38,881 are filename-safe, no case-insensitive collisions |
| Drive folder | holds the 8 listed files, no hidden extras |

## 2. Package review: what the brief does not say (needs a client decision)

1. **16,278 articles (42%) sit in P210 "Other", which is outside P003 to P039.** No category image, no geometry cue, image group `IMAGE_OTHER_PENDING_REVIEW`. They hold 451 of the series. The brief's "38,881 articles" cannot be done correctly without deciding what these are (see question Q1).
2. **20 of the 37 category pages have zero articles** (P003, P009, P012, P017, P018, P020 to P022, P024 to P027, P030 to P034, P036 to P038). The 37 category images are still needed, but there are no SKUs to check their geometry against, so those need catalogue pages directly (Q2).
3. **Geometry workload is far larger than 37.** 697 raw series labels, 741 series x type, 790 series x type x configuration x spring design. Only 479 series have any drawing reference; 8,687 articles have none. The brief already warns against reading 697 as 697 constructions. The honest number comes out of the drawing review in phase 3.
4. **Materials are not 4 combinations.** There are 20, including `SiCAR` (SiC-impregnated carbon, 630 rows) and `PTFE` secondary seals, which the brief's appearance library does not cover. 1,498 seats have no rotating face. 392 rows have no secondary seal. Case variants (`SIC`, `SICAR`) need normalising.
5. **2,991 articles have no shaft diameter** (seats, kits, components). The product-image layout must degrade cleanly, not print "Ø mm".
6. **6,080 SKUs use `P` as the decimal point** (`D63P5` = 63.5 mm). The parser must convert it or Ø text will be wrong.
7. **Third-party names are everywhere in the source.** `manufacturer_display` carries Vulcan (6,780), EagleBurgmann (3,431), Alfa Laval (2,557), ANGA, Chesterton, John Crane and others, and `technical_drawing` points at competitor catalogue PDFs. The brief blacklists several suppliers on artwork and defaults to no third-party names. The pipeline will never read those columns into artwork or copy unless the client signs a whitelist.
8. **The existing `product_description` is one template**, about 627 characters, ending in generic boilerplate ("supports selection of mating-face materials... using the existing reference, drawing and duty data"). It does not meet the new copy rules, so all 38,881 are rewritten.
9. **Logo and master are low resolution.** The logo JPG is about 383 x 149 px with a yellow JPEG background. The master is a phone screenshot. A 4:3 or 16:9 export at 1600 px would visibly blur the logo (Q3).
10. **"AI or CAD" is left open.** I recommend a CAD-style parametric render, not an image model, for anything per-SKU (section 4).

## 3. Open questions for the client (these block specific phases)

| # | Question | Blocks |
|---|---|---|
| Q1 | What are the 16,278 "Other" articles (LKH, Alfa Laval style, etc.)? Give them a category image and geometry, or exclude from this scope? | Phase 6 scope, 42% of volume |
| Q2 | Which catalogue pages define the 20 empty categories (split, tandem, hygienic double, wave, press-fit seats and so on)? | P012, P017, P018, P020 to P027, P030 to P034, P036 to P038 |
| Q3 | Vector or 2000 px+ logo, and the layered master (SVG, AI, PSD, Figma) | Phase 2 |
| Q4 | Final image size, aspect ratio (4:3 per the earlier import notes?), WEBP quality, and the shop's image-import and copy-import CSV schema | Phase 2 and 6 outputs |
| Q5 | All catalogue PDFs and CAD, with a catalogue-page to series index | Phase 3 |
| Q6 | Approve a material appearance for `SiCAR` and `PTFE` secondary seal | Phase 3 |
| Q7 | Manufacturer-name whitelist (default: none shown) | copy and artwork |
| Q8 | Sign-off owner and turnaround per family (this is the critical path) | all |

## 4. Proposed architecture

Principle from the brief, kept strictly: **the model image is the only generated asset. Logo, text, icons, dimensions and layout are deterministic code.**

```
products_import.csv.gz ─┐
categories.csv ─────────┼─► 1 INGEST/VALIDATE ─► 2 CLASSIFY ─► 3 RENDER ─► 4 COMPOSE ─► 5 QA ─► 6 RELEASE
product_category_links ─┘     (profile, normalise)  (family map)  (model PNG)  (SVG→WEBP)   (auto+sample) (CSV+Drive)
catalogues / CAD ──────────────────────────────────────► model library (per family, approved once)
```

### 4.1 Template layer (deterministic)
- `01_templates/category_master.svg` and `product_master.svg`: yellow logo block, divider, header text, navy title and cyan rule, blue banner, four icon rows, corner accents. Fonts embedded, positions fixed, version-hashed.
- Rendering with Playwright or resvg (SVG to PNG) and `cwebp` (PNG to sRGB WEBP). Node 22, Python and `cwebp` are already on this machine.
- The logo is embedded as an immutable asset and its SHA-256 is checked on every build. No image model ever sees or redraws it.
- Pixel-diff test: render the approved Conical Spring layout with a test product image and diff against the approved master. Drift over a tolerance fails the build.
- Category variant: no disclaimer. Product variant: same brand system plus the exact line `Bild nur zur Visualisierung | Image for illustration purposes only`, never the SKU.

### 4.2 Model layer (the hard part)
Two options, I recommend the first:

| | A. Parametric 3D (Blender, headless) | B. AI image per variant |
|---|---|---|
| Consistent faces and materials | Yes, material slots per component | Drifts, recolours wrongly |
| Size-correct geometry | Yes, driven by `other_dimensions_mm` (d3, d7, l1, l3, l4...) which 30,117 rows already carry | No |
| Spring and bellows accuracy | Modelled once per family, approved once | Looks right, often is not |
| Repeatable and diffable | Yes, scene files in git | No |
| Cost | Modelling time up front | Cheap per image, expensive in review |

Plan: one Blender family scene per construction (single spring, multi-spring pockets, conical, cylindrical, wave, rubber, metal, welded, PTFE bellows, single/double/tandem/split cartridge, hygienic, seat types, rotary unit, face set, assembly). Each takes parameters (shaft Ø, seat OD, length, spring count) and a material map (`CAR`, `CER`, `SiC`, `TC`, `SiCAR`, `NBR/FKM/EPDM/PTFE`), renders a transparent PNG cutout with a fixed camera and studio lighting, and engraves "SAP Parts" on the housing as a texture decal. Blender is not installed here yet (`brew install --cask blender`).

For the 37 hero category images I would use the same scenes (multi-product compositions for the 7 parents), optionally with an AI polish pass for photographic finish, only after the geometry is approved.

### 4.3 Family library and classification
- `02_models/<family_id>/family.yaml`: source catalogue file and page, drawing ref, geometry notes, spring or bellows placement, ring orientation, seat design, allowed materials, shaft range, approver, approved-at, scene hash.
- A classifier maps each article to a family from `(seal_series, seal_type, seal_configuration, spring_design, image_group)`. Unmapped rows become `MODEL_PENDING` automatically and are never rendered with a stand-in.
- Rule engine for materials: rotating face, stationary face and elastomer each resolve to a visual from the approved library. Ambiguous or incomplete combos go to `NEEDS_REVIEW`. A seat-only article renders the seat alone.

### 4.4 Copy generation (deterministic plus light variation)
- Built only from fields present in the CSV: type, series, Ø, face order, secondary seal, construction note from the approved family file. Missing field means that sentence is omitted and an internal flag is raised. Never "not verified".
- Template banks per family, German-neutral English first, so 38,881 descriptions are not all identical. No pressure, speed or temperature numbers. No interchangeability claims. No manufacturer names unless whitelisted (Q7).
- Outputs the brief's full field list: title, short and detailed description, SEO title, meta description, flags.

### 4.5 QA and release gates
Implements the brief's statuses exactly: `SOURCE_MISSING, MODEL_PENDING, MODEL_APPROVED, RENDERED, AUTOMATED_QA_PASSED, SAMPLE_QA_PASSED, RELEASED, BLOCKED`.
- Automated per image: valid WEBP, expected pixel size, filename equals SKU, logo hash and template version, title and category match master, text matches CSV, material slots match combination, no banned strings (`not verified`, blacklist brands, bare SKU text), checksum recorded.
- Sample QA: 10% (or more) per new family via an auto-generated contact sheet, family approved once by SAP Parts, failed sample blocks the family batch.
- State lives in a SQLite ledger (`04_qa/ledger.sqlite`) plus CSV exports, so runs are resumable and idempotent: output path is a pure function of SKU plus input hash, unchanged inputs are skipped.
- Only `RELEASED` rows are copied to `05_release/` and then to Drive.

### 4.6 Automation workflow (one command per stage)
```
make ingest     # parse, validate, write profile + exceptions
make classify   # map every SKU to a family or MODEL_PENDING
make models     # render approved families' cutouts per (family, materials, dims)
make compose    # SVG template + cutout + text -> WEBP, parallel workers
make qa         # automated checks, contact sheets for sample review
make copy       # product_copy.csv
make release    # RELEASED rows -> 05_release, 06_import CSVs, Drive upload
```
Each stage reads and writes the ledger, so re-running only does new or changed work. Workload for sizing: 2,024 series x material combinations and 35,600 series x material x diameter combinations; with cached cutouts and parallel compose, a full run is hours, not weeks. Rendering time per image is the variable I will benchmark in the pilot.

### 4.7 Folder layout
Exactly the brief's tree (`00_sources` to `06_import`), kept outside git for binaries; scripts, scene files, YAML and templates in this repo under `pipeline/`.

## 5. Phasing and acceptance

| Phase | Deliverable | Gate |
|---|---|---|
| 1 Ingest and profile | Profile (done: `docs/image-pipeline-profile.json`), exceptions list, family candidate list | Client answers Q1, Q2 |
| 2 Lock templates | Category and product SVG templates, pixel-diff test vs approved master | Q3, Q4 answered, visual sign-off |
| 3 Models | Scenes for P003 to P007 families first, then the rest in batches | Family approval by SAP Parts |
| 4 Pilot | P003 to P007 as 5 independent files, plus CAR/CER/NBR, CAR/SiC/FKM, SiC/SiC/FKM, TC/TC/EPDM at 20, 22, 24 mm, plus copy for those SKUs, shown on the staging shop | Client signoff (first milestone) |
| 5 Categories | P008 to P039, individual files, manifest CSV | All 37 distinct, correctly named, no disclaimer |
| 6 Articles | Family-by-family batches, `product_images.csv`, `product_copy.csv`, QA report | Sample QA passed per family |

Dependencies are on the client side (Q1 to Q8). Nothing in phases 1 to 2 waits on them except Q3 and Q4.

## 6. Risks

- **Catalogue evidence gaps** (8,687 articles with no drawing, 20 categories with no articles) mean some families cannot be approved. They stay `SOURCE_MISSING` and are listed, not guessed.
- **Approval latency**, not render speed, is the critical path. Batch families so review is one contact sheet per family.
- **Logo resolution** (Q3) could force a vector original; blocks final quality.
- **Competitor brand and catalogue exposure** in the source columns; mitigated by never reading those fields into outputs.
- **Scope creep from P210**: 42% of articles, undefined geometry.

## 7. Reply to client (draft)

> Thank you for the thorough package. We reviewed everything, including the full product master, and validated it: 38,881 unique articles, all correctly linked, 37 category pages as specified.
>
> Our approach: deterministic SVG templates for logo, layout and all text (the logo is never regenerated), parametric 3D renders of each seal family for the product image, approved once per family, then a resumable batch pipeline that produces one WEBP per article number plus the copy and import CSVs, with automated checks and sample QA before anything is released.
>
> Before we start we need your decision on a few points: (1) what to do with the 16,278 articles in "Other", which have no category or geometry defined; (2) catalogue pages for the 20 categories that currently contain no articles; (3) a vector or high-resolution logo and layered master; (4) image size and the shop's import schema; (5) the complete catalogues and page index; (6) appearance approval for SiCAR and PTFE; (7) whether any manufacturer names may appear. Full details are in the attached proposal. We will start with the pilot (P003 to P007 plus sample articles) and take it to you for sign-off.

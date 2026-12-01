#!/usr/bin/env python3
"""Phase 1 profiler for the SAP Parts image pipeline.

Reads the three authoritative CSVs, validates them against each other and
writes docs/image-pipeline-profile.json. Read-only: touches no source file.

    python3 scripts/profile-image-catalog.py
"""
import collections as C
import csv
import gzip
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "content/sap-parts/01_Artikel_und_Filter"
OUT = ROOT / "docs/image-pipeline-profile.json"


def read(path):
    opener = gzip.open if str(path).endswith(".gz") else open
    with opener(path, "rt", encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


products = read(SRC / "products_import.csv.gz")
cats = {r["page_id"]: r for r in read(SRC / "categories.csv")}
links = read(SRC / "product_category_links.csv")

tech_ids = [f"P{n:03d}" for n in range(3, 40)]
skus = [p["sap_article_number"] for p in products]
link_map = {l["sap_article_number"]: l["page_id"] for l in links}

# filename-safe check: SKU is used verbatim as <sku>.webp
unsafe = [s for s in skus if not re.fullmatch(r"[A-Za-z0-9._-]+", s)]
# case-insensitive collisions would break on macOS/Windows file systems
lower = C.Counter(s.lower() for s in skus)
collisions = [s for s, n in lower.items() if n > 1]
# "D63P5" style diameter token = 63.5 mm
p_decimal = [s for s in skus if re.search(r"-D\d+P\d+$", s)]

pages_with_sku = C.Counter(p["category_page_id"] for p in products)
empty_pages = [pid for pid in tech_ids if pages_with_sku.get(pid, 0) == 0]

geometry_key = lambda p: (p["seal_series"], p["seal_type"], p["seal_configuration"], p["spring_design"])

report = {
    "counts": {
        "products": len(products),
        "unique_skus": len(set(skus)),
        "links": len(links),
        "category_rows": len(cats),
        "technical_category_pages_P003_P039": len([i for i in tech_ids if i in cats]),
    },
    "integrity": {
        "sku_without_link": sum(1 for s in skus if s not in link_map),
        "link_without_sku": sum(1 for l in links if l["sap_article_number"] not in set(skus)),
        "link_page_differs_from_product_page": sum(
            1 for p in products if link_map.get(p["sap_article_number"]) != p["category_page_id"]
        ),
        "unsafe_filenames": len(unsafe),
        "case_insensitive_collisions": len(collisions),
        "skus_with_P_decimal_diameter": len(p_decimal),
    },
    "category_coverage": {
        "pages_P003_P039_with_zero_articles": empty_pages,
        "articles_in_P210_other": pages_with_sku.get("P210", 0),
        "articles_per_page": dict(sorted(pages_with_sku.items())),
    },
    "geometry": {
        "raw_seal_series_labels": len({p["seal_series"] for p in products}),
        "series_x_seal_type": len({(p["seal_series"], p["seal_type"]) for p in products}),
        "series_x_type_x_config_x_spring": len({geometry_key(p) for p in products}),
        "series_with_drawing_reference": len({p["seal_series"] for p in products if p["technical_drawing"]}),
        "articles_without_drawing_reference": sum(1 for p in products if not p["technical_drawing"]),
        "articles_with_other_dimensions": sum(1 for p in products if p["other_dimensions_mm"]),
        "seal_types": dict(C.Counter(p["seal_type"] for p in products).most_common()),
    },
    "materials": {
        "distinct_material_combinations": len({p["material_combination"] for p in products}),
        "combinations": dict(C.Counter(p["material_combination"] for p in products).most_common()),
        "rotating_face_values": dict(C.Counter(p["rotating_face_material"] for p in products)),
        "stationary_face_values": dict(C.Counter(p["stationary_face_material"] for p in products)),
        "secondary_values": dict(C.Counter(p["secondary_seal_material"] for p in products)),
        "no_secondary_seal": sum(1 for p in products if not p["secondary_seal_material"]),
        "no_rotating_face_seat_only": sum(1 for p in products if not p["rotating_face_material"]),
    },
    "dimensions": {
        "no_shaft_diameter": sum(1 for p in products if not p["shaft_diameter_mm"]),
        "distinct_shaft_diameters": len({p["shaft_diameter_mm"] for p in products if p["shaft_diameter_mm"]}),
    },
    "render_workload": {
        "series_x_material": len({(p["seal_series"], p["material_combination"]) for p in products}),
        "series_x_material_x_diameter": len(
            {(p["seal_series"], p["material_combination"], p["shaft_diameter_mm"]) for p in products}
        ),
        "articles": len(products),
    },
    "third_party_exposure": {
        "manufacturer_display_values": dict(C.Counter(p["manufacturer_display"] for p in products).most_common(20)),
        "catalogue_pdfs_referenced": len({p["technical_drawing"].split(" (")[0] for p in products if p["technical_drawing"]}),
    },
    "copy": {
        "distinct_description_templates_first_60_chars": len({p["product_description"][:60] for p in products}),
        "avg_description_chars": round(sum(len(p["product_description"]) for p in products) / len(products)),
    },
}

OUT.parent.mkdir(exist_ok=True)
OUT.write_text(json.dumps(report, indent=2, ensure_ascii=False))
print(json.dumps(report, indent=2, ensure_ascii=False))

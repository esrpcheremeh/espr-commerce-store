"""Builds the ESPR load and undo SQL from espr_catalog.py.

Run from the repository root (Python reads the catalogue from this folder):
    python3 -I docs/catalog/espr/make_espr_sql.py
Writes espr-catalog-load.sql, espr-catalog-undo.sql and espr-catalog.csv next to this file.
Nothing is applied by this script; applying the load is a production data change that needs owner approval.
"""
import csv, json, pathlib, re, sys

sys.dont_write_bytecode = True
HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from espr_catalog import CATS, P  # noqa: E402

US_CATS = ["auto-accessories", "womens-fashion", "kids-fashion", "water-bottles", "activewear"]
STOCK = 10  # placeholder opening stock per variant; replace with the real factory/warehouse quantity


def slug(s):
    return re.sub(r"-+", "-", re.sub(r"[^a-z0-9]+", "-", s.lower().replace("'", "").replace('"', "-inch"))).strip("-")


def q(s):
    return "'" + s.replace("'", "''") + "'"


def lst(xs):
    return "(" + ",".join(q(x) for x in xs) + ")"


rows, out = [], [
    "-- ESPR electronics catalogue for Hug Choice US (ADR 0003). Prices in US cents. One transaction.",
    "BEGIN;",
    "-- 1. Hide the current US categories and archive their products (reversible: espr-catalog-undo.sql).",
    f"UPDATE public.categories SET is_active = false WHERE slug IN {lst(US_CATS)};",
    "UPDATE public.products p SET status = 'archived', updated_at = now() FROM public.categories c "
    f"WHERE p.category_id = c.id AND c.slug IN {lst(US_CATS)} AND p.status = 'active';",
    "-- 2. ESPR categories.",
]
for i, (s, n, d) in enumerate(CATS, 1):
    out.append(f"INSERT INTO public.categories (name, slug, description, is_active, sort_order) VALUES ({q(n)}, {q(s)}, {q(d)}, true, {i});")
out.append("-- 3. ESPR products and variants (brand = ESPR).")
seen, nv = set(), 0
for pi, (cat, name, price, opts, desc) in enumerate(P, 1):
    ps = slug(name)
    assert ps not in seen, ps
    seen.add(ps)
    if isinstance(price, list):
        variants = price
    elif opts:
        (k, vals), = opts.items()
        variants = [(v, {k: v}, price) for v in vals]
    else:
        variants = [("Default", {}, price)]
    out.append(
        f"INSERT INTO public.products (category_id, name, slug, description, brand, status) SELECT id, {q(name)}, {q(ps)}, "
        f"{q(desc)}, 'ESPR', 'active' FROM public.categories WHERE slug = {q(cat)};")
    for vi, (vn, attrs, vp) in enumerate(variants, 1):
        sku = f"ESPR-US-{pi:03d}-{vi:02d}"
        nv += 1
        out.append(
            f"INSERT INTO public.product_variants (product_id, sku, name, attributes, price_pesewas, currency, stock_quantity, is_active) "
            f"SELECT id, {q(sku)}, {q(vn)}, {q(json.dumps(attrs))}::jsonb, {vp}, 'USD', {STOCK}, true FROM public.products WHERE slug = {q(ps)};")
        rows.append({"category": cat, "product": name, "variant": vn, "sku": sku, "price_usd": f"{vp / 100:.2f}", "brand": "ESPR"})
out.append(
    f"INSERT INTO public.inventory_movements (variant_id, movement_type, quantity_delta, idempotency_key, reason) SELECT id, 'restock', {STOCK}, "
    "'opening-' || sku, 'Opening stock, ESPR catalogue' FROM public.product_variants WHERE sku LIKE 'ESPR-US-%';")
out.append("COMMIT;")
(HERE / "espr-catalog-load.sql").write_text("\n".join(out) + "\n")

undo = [
    "-- Undo the ESPR catalogue load: hide ESPR, restore the previous US catalogue. One transaction.",
    "-- ESPR rows are archived, not deleted, so any orders that reference them stay intact.",
    "BEGIN;",
    "UPDATE public.products SET status = 'archived', updated_at = now() WHERE brand = 'ESPR';",
    f"UPDATE public.categories SET is_active = false WHERE slug IN {lst([c[0] for c in CATS])};",
    f"UPDATE public.categories SET is_active = true WHERE slug IN {lst(US_CATS)};",
    "UPDATE public.products p SET status = 'active', updated_at = now() FROM public.categories c "
    f"WHERE p.category_id = c.id AND c.slug IN {lst(US_CATS)} AND p.status = 'archived' AND NOT p.is_starter;",
    "COMMIT;",
]
(HERE / "espr-catalog-undo.sql").write_text("\n".join(undo) + "\n")

with open(HERE / "espr-catalog.csv", "w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0]))
    w.writeheader()
    w.writerows(rows)
print(len(P), "products", nv, "variants")

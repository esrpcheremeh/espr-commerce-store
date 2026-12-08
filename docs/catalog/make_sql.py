import itertools, re, sys, json
sys.path.insert(0, sys.argv[1]); from catalog import CATS, P
def slug(s): return re.sub(r"-+", "-", re.sub(r"[^a-z0-9]+", "-", s.lower().replace("'", ""))).strip("-")
def q(s): return "'" + s.replace("'", "''") + "'"
STOCK = 25
out = ["-- Hug Choice US catalogue, owner-approved 2026-12-08. Prices in US cents."]
out.append("UPDATE public.categories SET is_active = false WHERE slug IN ('electronics','home-living','fashion','beauty','groceries');")
out.append("UPDATE public.products SET status = 'archived', updated_at = now() WHERE is_starter;")
for i, (s, n, d) in enumerate(CATS, 1):
    out.append(f"INSERT INTO public.categories (name, slug, description, is_active, sort_order) VALUES ({q(n)}, {q(s)}, {q(d)}, true, {i});")
nv = 0; seen = set()
for pi, item in enumerate(P, 1):
    cat, name, price, opts, desc = item if len(item) == 5 else (item[0], item[1], item[2], None, item[3])
    ps = slug(name); assert ps not in seen; seen.add(ps)
    if isinstance(price, list): variants = price
    elif opts:
        keys = list(opts); variants = []
        for combo in itertools.product(*[opts[k] for k in keys]):
            attrs = dict(zip(keys, combo)); variants.append((" / ".join(combo), attrs, price))
    else: variants = [("Default", {}, price)]
    out.append(f"INSERT INTO public.products (category_id, name, slug, description, status) SELECT id, {q(name)}, {q(ps)}, {q(desc)}, 'active' FROM public.categories WHERE slug = {q(cat)};")
    for vi, (vn, attrs, vp) in enumerate(variants, 1):
        sku = f"HC-{pi:03d}-{vi:03d}"; nv += 1
        out.append(f"INSERT INTO public.product_variants (product_id, sku, name, attributes, price_pesewas, currency, stock_quantity, is_active) SELECT id, {q(sku)}, {q(vn)}, {q(json.dumps(attrs))}::jsonb, {vp}, 'USD', {STOCK}, true FROM public.products WHERE slug = {q(ps)};")
out.append(f"INSERT INTO public.inventory_movements (variant_id, movement_type, quantity_delta, idempotency_key, reason) SELECT id, 'restock', {STOCK}, 'opening-' || sku, 'Opening stock, Hug Choice US catalogue' FROM public.product_variants WHERE sku LIKE 'HC-%';")
open(sys.argv[2], "w").write("\n".join(out) + "\n")
print(len(P), "products", nv, "variants")

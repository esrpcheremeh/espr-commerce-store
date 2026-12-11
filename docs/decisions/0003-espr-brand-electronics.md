# ADR 0003: Hug Choice sells ESPR-branded electronics (US)

Date: 2026-12-11 | Status: accepted (owner decision) | Scope: product line and branding; no code, database or deployment change

## Decision
- The store stays **Hug Choice LLC** (US market, USD). The storefront brand, domain and design do not change.
- **ESPR** becomes the store's own **product brand** (private label): electronics such as TVs, made by a manufacturer and sold under the ESPR name.
- Option B (restoring the ESPR storefront brand for the US) was declined. `design-archive/ESPR-Ghana/` stays frozen.

## Consequences (to resolve before ESPR products go live)
As brand owner and importer, Hug Choice LLC carries the duties a distributor would otherwise carry:
1. FCC: US responsible party with test reports and a Supplier's Declaration of Conformity; certified radio modules for Wi-Fi/Bluetooth models; FCC marking.
2. Safety and insurance: safety testing (UL or equivalent, especially power supplies) and product liability insurance.
3. Import: customs clearance, duties, required labels (country of origin, rating label).
4. Trademark: clearance search, then USPTO filing for "ESPR" in electronics.
5. Product pages: written warranty terms shown before purchase (Magnuson-Moss pre-sale availability) and technical specifications.
6. Checkout and policies: state electronic-waste fees (for example California covered-device fee on TVs), lithium battery shipping limits, freight for large TVs, electronics return terms (opened box, restocking, dead on arrival). Legal review recommended.

## Data model
Reuse existing tables first: `categories` (for example TVs, Audio), `products` (`brand` text = ESPR), `product_variants` (model/screen size in attributes, price, stock), `product_images`. A dedicated specifications structure is proposed only if variant attributes prove insufficient, with owner approval (DATABASE_REGISTRY.md expansion protocol).

## Open owner inputs
Product list from the manufacturer (models, sizes, specs, prices), whether current US categories stay or are hidden, shipping model (own, drop-ship, warehouse; freight for TVs), warranty length and coverage.

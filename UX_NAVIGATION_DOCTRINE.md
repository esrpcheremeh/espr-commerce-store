# UX navigation doctrine

> **Governed by `HUG_CHOICE_DESIGN_CONSTITUTION.md`** (owner-adopted 2026-12-14). Read it first. This document records the approved navigation and workflow details that implement it. Conflicts are listed in its Annex A for the owner to decide; never resolve them silently.

Users come to complete tasks, not spend time in the app. Prioritize speed, clarity and continuity. Storefront: Home, categories/search, product detail, cart, checkout, confirmation, order tracking, account. Admin: Overview, Orders, Products, Inventory, Customers, Sales & Reports, Deliveries, Team, Settings, Logout. Hide unimplemented or unauthorized destinations. Use role-aware routing and server-side authorization; one login experience may route by verified role if approved.

## Surface hierarchy
Page for primary workflows; drawer for contextual detail/edit on wide screens; tabs for related content; inline controls for small edits; modal only for focused confirmations or short blocking tasks. On narrow screens drawers may become full-screen pages. Preserve search, filters, pagination and scroll when returning. Real browser back/forward, deep links and meaningful URLs. Warn before discarding unsaved edits. Do not stack modals or trap users in dead ends.

## Responsive rules
Mobile-first layouts; 320px minimum target, safe areas and touch targets around 44px. Desktop sidebar collapsible; Logout visible in sidebar or account section. Mobile admin bottom navigation with More for secondary actions; storefront cart and search accessible without clutter. Tables adapt to cards or bounded horizontal scrolling, not whole-page overflow. Test real iPhone and Android browsers, tablets and laptops. Do not hide essential information on small screens.

## Workflow details
Product management: searchable paginated list → add/edit → validate → save → return to prior context. Archive with confirmation. Checkout: cart → delivery → payment → review and place order, one compact step at a time with a progress indicator, Back (ChevronLeft) and Next (ChevronRight), validation before moving on, details preserved across steps and reloads, and each step opening at its top (DESIGN_SYSTEM.md, "Guided checkout"). Every multi-step workflow uses the same progress and Back/Next pattern. Retry is always possible. Never lose cart on recoverable failure. Tracking: chronological verified events, last updated time, support path for exceptions. Receipt: clear download action. Dashboard: show actionable exceptions first, then trends; AI insight links open supporting data. All mutations show pending state and prevent accidental duplicate submission. Background refresh targeted; reconcile authoritative state and announce errors accessibly.

## Acceptance
Keyboard navigation, focus management, accessible labels, contrast, loading/empty/error states, browser back, refresh persistence, slow connection and session expiry tests. No fake notifications, misleading disabled controls or generic decorative clutter.

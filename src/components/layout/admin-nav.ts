import { FolderTree } from "lucide-react";
import { IconAnalytics, IconChat, IconCustomers, IconDashboard, IconGrid, IconIncrease, IconInventory, IconList, IconOrders, IconRating, IconRoles, IconSettings } from "@/components/ui/icons";

/**
 * Admin destinations (owner 2026-12-23): seven main modules always visible, then "Additional tools".
 * Products opens to its own pages (section "products": All Products, Add Product, Categories, Reviews;
 * approved mockup, 2026-12-23). Each destination appears once. `mobile` items are on the phone bottom bar (with More for the rest).
 * Team shows for super admins only (the database checks again). Analytics is the sales and reports page.
 */
export const ADMIN_NAV = [
  { href: "/admin", label: "Dashboard", section: "main", icon: IconDashboard, mobile: true },
  { href: "/admin/products", label: "Products", section: "main", icon: IconGrid, mobile: true },
  { href: "/admin/orders", label: "Orders", section: "main", icon: IconOrders, mobile: true },
  { href: "/admin/customers", label: "Customers", section: "main", icon: IconCustomers, mobile: true },
  { href: "/admin/marketing", label: "Marketing", section: "main", icon: IconChat, mobile: false },
  { href: "/admin/reports", label: "Analytics", section: "main", icon: IconAnalytics, mobile: false },
  { href: "/admin/settings", label: "Settings", section: "main", icon: IconSettings, mobile: false },
  { href: "/admin/products/new", label: "Add Product", section: "products", icon: IconIncrease, mobile: false },
  { href: "/admin/categories", label: "Categories", section: "products", icon: FolderTree, mobile: false },
  { href: "/admin/reviews", label: "Reviews", section: "products", icon: IconRating, mobile: false },
  { href: "/admin/inventory", label: "Inventory", section: "tools", icon: IconInventory, mobile: false },
  { href: "/admin/team", label: "Team", section: "tools", icon: IconRoles, mobile: false, ownerOnly: true },
] as const;

export type AdminNavItem = (typeof ADMIN_NAV)[number];
export const ADDITIONAL_TOOLS = "Additional tools";

/** The destinations a person may open: Team is for super admins only (the database checks again). */
export function adminNavFor(isOwner: boolean): AdminNavItem[] {
  return ADMIN_NAV.filter((n) => isOwner || !("ownerOnly" in n));
}

/** "All Products" inside the Products menu: the list and product editing, not Add Product. */
export const ALL_PRODUCTS = { href: "/admin/products", label: "All Products", icon: IconList } as const;
export function isAllProducts(path: string): boolean {
  return path === "/admin/products" || (path.startsWith("/admin/products/") && !path.startsWith("/admin/products/new"));
}

export function isActive(path: string, href: string): boolean {
  if (href === "/admin/products/new") return path.startsWith(href);
  return href === "/admin" ? path === "/admin" : path === href || path.startsWith(`${href}/`);
}

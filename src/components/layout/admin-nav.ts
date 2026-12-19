import { FolderTree } from "lucide-react";
import { IconChat, IconCustomers, IconDashboard, IconGrid, IconInventory, IconOrders, IconRating, IconReports, IconRoles, IconSettings } from "@/components/ui/icons";

/**
 * Admin destinations grouped in the constitution's module order (HUG_CHOICE_DESIGN_CONSTITUTION.md,
 * section 9): Overview, Catalogue, Inventory, Orders, Customers, Reports, Settings. Only implemented
 * modules appear; Payments/Refunds (inside Orders today), Content, AI, Security and Audit are added
 * when they are built; Team shows for super admins only. `primary` items are on the phone bottom bar; the rest are under More.
 */
export const ADMIN_NAV = [
  { href: "/admin", label: "Overview", group: "Overview", icon: IconDashboard, primary: true },
  { href: "/admin/products", label: "Products", group: "Catalogue", icon: IconGrid, primary: true },
  { href: "/admin/categories", label: "Categories", group: "Catalogue", icon: FolderTree, primary: false },
  { href: "/admin/reviews", label: "Reviews", group: "Catalogue", icon: IconRating, primary: false },
  { href: "/admin/inventory", label: "Inventory", group: "Inventory", icon: IconInventory, primary: true },
  { href: "/admin/orders", label: "Orders", group: "Orders", icon: IconOrders, primary: true },
  { href: "/admin/customers", label: "Customers", group: "Customers", icon: IconCustomers, primary: false },
  { href: "/admin/marketing", label: "Marketing", group: "Customers", icon: IconChat, primary: false },
  { href: "/admin/reports", label: "Sales & Reports", group: "Reports", icon: IconReports, primary: false },
  { href: "/admin/settings", label: "Settings", group: "Settings", icon: IconSettings, primary: false },
  { href: "/admin/team", label: "Team", group: "Settings", icon: IconRoles, primary: false, ownerOnly: true },
] as const;

export type AdminNavItem = (typeof ADMIN_NAV)[number];

/** The destinations a person may open: Team is for super admins only (the database checks again). */
export function adminNavFor(isOwner: boolean): AdminNavItem[] {
  return ADMIN_NAV.filter((n) => isOwner || !("ownerOnly" in n));
}

/** Consecutive items of the same module, in order; a heading is shown only for modules with more than one page. */
export function adminGroups(items: readonly AdminNavItem[]): { group: string; items: AdminNavItem[] }[] {
  const out: { group: string; items: AdminNavItem[] }[] = [];
  for (const item of items) {
    const last = out[out.length - 1];
    if (last && last.group === item.group) last.items.push(item);
    else out.push({ group: item.group, items: [item] });
  }
  return out;
}

export function isActive(path: string, href: string): boolean {
  return href === "/admin" ? path === "/admin" : path === href || path.startsWith(`${href}/`);
}

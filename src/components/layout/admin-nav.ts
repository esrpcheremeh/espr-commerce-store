import { BarChart3, Boxes, FolderTree, LayoutDashboard, MessageCircle, Package, Settings, ShoppingCart, Star, Users } from "lucide-react";

/** Implemented admin destinations only (Deliveries, Team, AI Insights are hidden until built). */
export const ADMIN_NAV = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, primary: true },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart, primary: true },
  { href: "/admin/products", label: "Products", icon: Package, primary: true },
  { href: "/admin/inventory", label: "Inventory", icon: Boxes, primary: true },
  { href: "/admin/categories", label: "Categories", icon: FolderTree, primary: false },
  { href: "/admin/customers", label: "Customers", icon: Users, primary: false },
  { href: "/admin/marketing", label: "WhatsApp reminders", icon: MessageCircle, primary: false },
  { href: "/admin/reviews", label: "Reviews", icon: Star, primary: false },
  { href: "/admin/reports", label: "Sales & Reports", icon: BarChart3, primary: false },
  { href: "/admin/settings", label: "Settings", icon: Settings, primary: false },
] as const;

export function isActive(path: string, href: string): boolean {
  return href === "/admin" ? path === "/admin" : path === href || path.startsWith(`${href}/`);
}

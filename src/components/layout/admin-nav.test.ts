import { describe, expect, it } from "vitest";
import { adminNavFor } from "./admin-nav";

describe("adminNavFor", () => {
  it("shows Team to super admins only", () => {
    expect(adminNavFor(true).some((n) => n.href === "/admin/team")).toBe(true);
    expect(adminNavFor(false).some((n) => n.href === "/admin/team")).toBe(false);
    expect(adminNavFor(false).length).toBe(adminNavFor(true).length - 1);
  });

  it("keeps the seven main modules in order, each destination once", () => {
    const nav = adminNavFor(true);
    expect(nav.filter((n) => n.section === "main").map((n) => n.label)).toEqual(["Dashboard", "Products", "Orders", "Customers", "Marketing", "Analytics", "Settings"]);
    expect(nav.filter((n) => n.section === "tools").map((n) => n.label)).toEqual(["Categories", "Inventory", "Reviews", "Team"]);
    expect(new Set(nav.map((n) => n.href)).size).toBe(nav.length);
    expect(nav.filter((n) => n.mobile).length).toBe(4);
  });
});

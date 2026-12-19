import { describe, expect, it } from "vitest";
import { adminNavFor } from "./admin-nav";

describe("adminNavFor", () => {
  it("shows Team to super admins only", () => {
    expect(adminNavFor(true).some((n) => n.href === "/admin/team")).toBe(true);
    expect(adminNavFor(false).some((n) => n.href === "/admin/team")).toBe(false);
    expect(adminNavFor(false).length).toBe(adminNavFor(true).length - 1);
  });
});

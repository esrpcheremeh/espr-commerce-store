import { describe, expect, it } from "vitest";
import { describeEvent, initials, pageOf, searchRecords } from "./team-data";

describe("team data", () => {
  it("makes initials from a name, else from the email", () => {
    expect(initials("Nicholas Kioko", "n@x.com")).toBe("NK");
    expect(initials("", "esrpcheremeh@gmail.com")).toBe("ES");
  });
  it("searches names and emails without case", () => {
    const rows = [{ email: "a@x.com", name: "Ann Lee" }, { email: "b@y.com", name: "" }];
    expect(searchRecords(rows, "LEE")).toHaveLength(1);
    expect(searchRecords(rows, "y.com")[0]?.email).toBe("b@y.com");
    expect(searchRecords(rows, " ")).toHaveLength(2);
  });
  it("keeps the page in range", () => {
    const rows = Array.from({ length: 23 }, (_, i) => i);
    expect(pageOf(rows, 3)).toMatchObject({ page: 3, pageCount: 3, from: 21, to: 23 });
    expect(pageOf(rows, 9).page).toBe(3);
    expect(pageOf([], 1)).toMatchObject({ page: 1, pageCount: 1, from: 0, to: 0 });
  });
  it("words history plainly", () => {
    expect(describeEvent({ id: 1, at: "", actor: "o@x.com", action: "team.role_set", email: null, role: "owner", previousRole: "admin" })).toBe("Changed from Admin to Super admin by o@x.com");
    expect(describeEvent({ id: 2, at: "", actor: null, action: "team.invite_accepted", email: null, role: "admin", previousRole: null })).toBe("Joined as Admin with an invite");
  });
});

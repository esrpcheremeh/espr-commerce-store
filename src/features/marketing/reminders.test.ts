import { describe, expect, it } from "vitest";
import { parseCartSummary, reminderMessage, whatsappSendUrl } from "./reminders";

describe("WhatsApp reminders", () => {
  it("writes a friendly checkout reminder with the items and a way to stop", () => {
    const text = reminderMessage({ name: "Ama Mensah", unfinished: true, cart: [{ name: "Smart Watch", quantity: 1 }, { name: "Backpack", quantity: 2 }] });
    expect(text).toContain("Hello Ama, this is ESPR Commerce Store.");
    expect(text).toContain("Smart Watch and 2 × Backpack");
    expect(text).toContain("https://esprstore.vercel.app/cart");
    expect(text).toContain("reply STOP");
  });

  it("welcomes deal subscribers and shortens long carts", () => {
    expect(reminderMessage({ name: null, unfinished: false, cart: [] })).toContain("Hello there");
    expect(reminderMessage({ name: null, unfinished: false, cart: [] })).toContain("/deals");
    const many = reminderMessage({ name: "Kofi", unfinished: true, cart: ["A", "B", "C", "D"].map((name) => ({ name, quantity: 1 })) });
    expect(many).toContain("A, B and 2 more");
  });

  it("builds a wa.me link and parses stored carts safely", () => {
    expect(whatsappSendUrl("+233241234567", "Hi there")).toBe("https://wa.me/233241234567?text=Hi%20there");
    expect(parseCartSummary([{ name: "Lamp", quantity: 3 }, { name: "" }, null, "x", { name: "Pot", quantity: -1 }])).toEqual([{ name: "Lamp", quantity: 3 }, { name: "Pot", quantity: 1 }]);
    expect(parseCartSummary("nope")).toEqual([]);
  });
});

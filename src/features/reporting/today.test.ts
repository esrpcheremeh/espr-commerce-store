import { describe, expect, it } from "vitest";
import { buildToday, daysLeft, type TodayInput } from "./today";

const none: TodayInput = { lateDeliveries: 0, overdueToShip: 0, oldestWaitHours: 0, soldOut: 0, runningOut: [], staleUnpaid: 0, lowReviews: 0, thinMargins: 0 };

describe("buildToday", () => {
  it("is empty when there is nothing to do", () => {
    expect(buildToday(none)).toEqual([]);
  });

  it("ranks customer-facing problems first", () => {
    const items = buildToday({ ...none, thinMargins: 2, lowReviews: 1, overdueToShip: 3, oldestWaitHours: 30, lateDeliveries: 2 });
    expect(items.map((i) => i.id)).toEqual(["late", "ship", "reviews", "margin"]);
    expect(items[0]!.text).toBe("2 shipped orders are past the delivery date promised to the customer");
    expect(items[1]!.text).toBe("3 paid orders not shipped after 24 hours (oldest waiting 30 hours)");
  });

  it("states days of stock from the recorded pace, soonest first, at most two", () => {
    const items = buildToday({
      ...none,
      runningOut: [
        { name: "Soundbar 2.1", stock: 6, perDay: 4, href: "/a" },
        { name: "HDMI cable", stock: 10, perDay: 2, href: "/b" },
        { name: "Wall mount", stock: 3, perDay: 0.5, href: "/c" },
      ],
    });
    expect(items.map((i) => i.href)).toEqual(["/a", "/b"]);
    expect(items[0]!.text).toBe("Soundbar 2.1 sells 4 a day and has 6 left: about 1 day of stock at the last 14 days' pace");
  });

  it("uses weeks for slow sellers and days for long waits", () => {
    expect(buildToday({ ...none, runningOut: [{ name: "Mount", stock: 2, perDay: 0.5, href: "/m" }] })[0]!.text).toContain("sells about 4 a week");
    expect(buildToday({ ...none, overdueToShip: 1, oldestWaitHours: 75 })[0]!.text).toBe("1 paid order not shipped after 24 hours (oldest waiting 3 days)");
  });

  it("caps the list", () => {
    expect(buildToday({ ...none, lateDeliveries: 1, overdueToShip: 1, soldOut: 1, staleUnpaid: 1, lowReviews: 1, thinMargins: 1 }, 3)).toHaveLength(3);
  });
});

describe("daysLeft", () => {
  it("is infinite without sales", () => {
    expect(daysLeft(5, 0)).toBe(Infinity);
    expect(daysLeft(7, 2)).toBe(3);
  });
});

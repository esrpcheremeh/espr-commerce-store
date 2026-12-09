import { describe, expect, it } from "vitest";
import { PHOTO_CREDITS, photoCredit } from "./photo-credits";

describe("photoCredit", () => {
  it("credits a known Unsplash photo with referral links", () => {
    const [id, who] = Object.entries(PHOTO_CREDITS)[0]!;
    const credit = photoCredit(`https://images.unsplash.com/${id}?w=1000&fit=crop`);
    expect(credit?.name).toBe(who.name);
    expect(credit?.profileUrl).toBe(`https://unsplash.com/@${who.username}?utm_source=hug_choice&utm_medium=referral`);
    expect(credit?.unsplashUrl).toBe("https://unsplash.com/?utm_source=hug_choice&utm_medium=referral");
  });

  it("returns null for other or missing photos", () => {
    expect(photoCredit(null)).toBeNull();
    expect(photoCredit("https://example.com/a.jpg")).toBeNull();
    expect(photoCredit("https://images.unsplash.com/photo-0000-unknown")).toBeNull();
  });
});

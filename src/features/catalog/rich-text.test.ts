import { describe, expect, it } from "vitest";
import { cardBlurb, parseInline, parseRichText, plainText } from "./rich-text";

describe("rich text", () => {
  it("reads bold, italic, underline and links", () => {
    expect(parseInline("A **big** *new* ++one++ [here](https://espr.example/x)")).toEqual([
      { kind: "text", text: "A " }, { kind: "bold", children: [{ kind: "text", text: "big" }] }, { kind: "text", text: " " },
      { kind: "italic", children: [{ kind: "text", text: "new" }] }, { kind: "text", text: " " },
      { kind: "underline", children: [{ kind: "text", text: "one" }] }, { kind: "text", text: " " },
      { kind: "link", href: "https://espr.example/x", children: [{ kind: "text", text: "here" }] },
    ]);
  });

  it("leaves unsafe links and unclosed marks as typed", () => {
    expect(parseInline("[x](javascript:alert(1)) **open")).toEqual([{ kind: "text", text: "[x](javascript:alert(1)) **open" }]);
    expect(parseInline("<b>hi</b>")).toEqual([{ kind: "text", text: "<b>hi</b>" }]);
  });

  it("groups checklist and numbered lines", () => {
    const blocks = parseRichText("Intro\n- one\n- two\n1. first\n2. second");
    expect(blocks.map((b) => b.kind)).toEqual(["paragraph", "bullets", "numbers"]);
    expect(plainText("**Bold** intro\n- one\n- two")).toBe("Bold intro\none; two");
  });
});

describe("cardBlurb", () => {
  it("keeps short text as it is and strips formatting", () => {
    expect(cardBlurb("**Bold** sound.", 80)).toBe("Bold sound.");
    expect(cardBlurb(null, 80)).toBe("");
  });
  it("keeps whole sentences that fit", () => {
    expect(cardBlurb("Bigger, clearer TV sound with deep bass. Specs: 2.1 channel, 200W. Wall mount included.", 70))
      .toBe("Bigger, clearer TV sound with deep bass. Specs: 2.1 channel, 200W.");
  });
  it("cuts a long first sentence at a word with an ellipsis", () => {
    const out = cardBlurb("Slim, high-capacity power bank that charges your phone up to twice on a full charge and more", 40);
    expect(out.endsWith("…")).toBe(true);
    expect(out.length).toBeLessThanOrEqual(40);
    expect(out).toBe("Slim, high-capacity power bank that…");
  });
  it("does not split decimals like 2.1 as sentences", () => {
    expect(cardBlurb("Specs: 2.1 channel sound for movies. Easy setup.", 40)).toBe("Specs: 2.1 channel sound for movies.");
  });
});


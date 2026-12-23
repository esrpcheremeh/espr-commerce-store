import { describe, expect, it } from "vitest";
import { parseInline, parseRichText, plainText } from "./rich-text";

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

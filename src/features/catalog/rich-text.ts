/**
 * Product descriptions are stored as plain text with a few light marks, written by the editor's
 * toolbar: **bold**, *italic*, ++underline++, [text](https://link), lines starting "- " (a checklist)
 * and "1. " (a numbered list). Parsed here into a tree that is rendered as React elements only
 * (never as HTML), so nothing typed or imported can inject markup. Unknown marks stay as typed.
 */
export type Inline =
  | { kind: "text"; text: string }
  | { kind: "bold" | "italic" | "underline"; children: Inline[] }
  | { kind: "link"; href: string; children: Inline[] };
export type Block =
  | { kind: "paragraph"; children: Inline[] }
  | { kind: "bullets" | "numbers"; items: Inline[][] };

const MARKS: { open: string; close: string; kind: "bold" | "italic" | "underline" }[] = [
  { open: "**", close: "**", kind: "bold" },
  { open: "++", close: "++", kind: "underline" },
  { open: "*", close: "*", kind: "italic" },
];
const LINK = /^\[([^\]\n]{1,200})\]\((https?:\/\/[^\s)]{1,2048})\)/;

export function parseInline(text: string, depth = 0): Inline[] {
  const out: Inline[] = [];
  let plain = "";
  const flush = () => { if (plain) { out.push({ kind: "text", text: plain }); plain = ""; } };
  let i = 0;
  while (i < text.length) {
    const rest = text.slice(i);
    const link = depth < 3 ? LINK.exec(rest) : null;
    if (link) {
      flush();
      out.push({ kind: "link", href: link[2]!, children: parseInline(link[1]!, depth + 1) });
      i += link[0].length;
      continue;
    }
    const mark = depth < 3 ? MARKS.find((m) => rest.startsWith(m.open)) : undefined;
    if (mark) {
      const end = rest.indexOf(mark.close, mark.open.length + 1);
      if (end > mark.open.length) {
        flush();
        out.push({ kind: mark.kind, children: parseInline(rest.slice(mark.open.length, end), depth + 1) });
        i += end + mark.close.length;
        continue;
      }
    }
    plain += text[i];
    i += 1;
  }
  flush();
  return out;
}

export function parseRichText(text: string): Block[] {
  const blocks: Block[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const bullet = /^[-•]\s+/.exec(line) ?? /^\*\s+/.exec(line);
    const number = /^\d{1,3}[.)]\s+/.exec(line);
    const last = blocks.at(-1);
    if (bullet || number) {
      const kind = bullet ? "bullets" : "numbers";
      const item = parseInline(line.slice((bullet ?? number)![0].length));
      if (last && last.kind === kind) last.items.push(item);
      else blocks.push({ kind, items: [item] });
    } else {
      blocks.push({ kind: "paragraph", children: parseInline(line) });
    }
  }
  return blocks;
}

/** The description without marks, for search results, page descriptions and structured data. */
export function plainText(text: string): string {
  const flat = (nodes: Inline[]): string => nodes.map((n) => (n.kind === "text" ? n.text : flat(n.children))).join("");
  return parseRichText(text).map((b) => (b.kind === "paragraph" ? flat(b.children) : b.items.map(flat).join("; "))).join("\n");
}

/**
 * Short card description from the product description (owner 2026-12-24): whole sentences that fit
 * in `max` characters; when even the first sentence is longer, it is cut at a word boundary with an
 * ellipsis, never mid-word. Formatting marks and list markers are removed. Empty when there is no text.
 */
export function cardBlurb(text: string | null | undefined, max: number): string {
  const flat = text ? plainText(text).replace(/\s+/g, " ").trim() : "";
  if (!flat) return "";
  if (flat.length <= max) return flat;
  const sentences = flat.split(/(?<=[.!?])\s+/).filter(Boolean);
  let out = "";
  for (const s of sentences) {
    const next = out ? `${out} ${s}` : s;
    if (next.length > max) break;
    out = next;
  }
  if (out) return out;
  const cut = flat.slice(0, max - 1);
  const atWord = cut.lastIndexOf(" ") > max * 0.5 ? cut.slice(0, cut.lastIndexOf(" ")) : cut;
  return `${atWord.replace(/[\s,;:–-]+$/, "")}…`;
}

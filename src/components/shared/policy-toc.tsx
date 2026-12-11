"use client";
import { useEffect, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

export type PolicyTocItem = { id: string; title: string };

/** Smooth-scrolls to a section (instant with reduced motion) and keeps the address bar in step. */
function jump(e: React.MouseEvent<HTMLAnchorElement>, id: string, after?: () => void) {
  const el = document.getElementById(id);
  if (!el) return;
  e.preventDefault();
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  history.replaceState(null, "", `#${id}`);
  el.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
  after?.();
}

/** The section currently being read: the last heading that has passed the top quarter of the screen. */
function useActiveSection(ids: string[]) {
  const [active, setActive] = useState(ids[0] ?? "");
  useEffect(() => {
    const onScroll = () => {
      const line = window.innerHeight * 0.25;
      let current = ids[0] ?? "";
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = id;
      }
      // At the very bottom, the last section is the one being read.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) current = ids[ids.length - 1] ?? current;
      setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); };
  }, [ids]);
  return active;
}

/**
 * Policy table of contents (DESIGN_SYSTEM.md "Policy pages"): a sticky list beside the text from
 * 1024px with the section being read highlighted, and a compact expandable list above the text on
 * smaller screens.
 */
export function PolicyToc({ items }: { items: PolicyTocItem[] }) {
  const key = items.map((i) => i.id).join("|");
  const ids = useMemo(() => key.split("|"), [key]);
  const active = useActiveSection(ids);
  const [open, setOpen] = useState(false);

  const list = (onPick?: () => void) => (
    <ol className="divide-y divide-line">
      {items.map((item, i) => (
        <li key={item.id}>
          <a
            href={`#${item.id}`}
            onClick={(e) => jump(e, item.id, onPick)}
            aria-current={active === item.id ? "location" : undefined}
            className={cn(
              "flex gap-2.5 border-l-2 px-3 py-2 text-sm leading-snug transition-colors",
              active === item.id ? "border-accent bg-accent/5 font-semibold text-accent" : "border-transparent text-ink hover:bg-canvas hover:text-navy",
            )}
          >
            <span className={cn("w-5 shrink-0 tabular-nums", active === item.id ? "text-accent" : "text-muted")}>{i + 1}.</span>
            <span>{item.title}</span>
          </a>
        </li>
      ))}
    </ol>
  );

  return (
    <>
      <nav aria-label="On this page" className="hidden overflow-hidden rounded-lg border border-line lg:sticky lg:top-24 lg:block">
        <p className="bg-navy px-4 py-2.5 text-sm font-bold text-white">On this page</p>
        <div className="max-h-[calc(100vh-10rem)] overflow-y-auto">{list()}</div>
      </nav>
      <nav aria-label="On this page" className="mb-6 rounded-lg border border-line bg-surface lg:hidden">
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center justify-between px-4 py-3 text-sm font-semibold text-navy">
          On this page
          <ChevronDown aria-hidden className={cn("size-4 transition-transform", open && "rotate-180")} />
        </button>
        {open ? <div className="border-t border-line p-2">{list(() => setOpen(false))}</div> : null}
      </nav>
    </>
  );
}

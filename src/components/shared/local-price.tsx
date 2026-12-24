"use client";
import { useSyncExternalStore } from "react";
import { MARKET } from "@/config/market";
import { formatMoney, type Pesewas } from "@/lib/money/format";
import { formatConverted, type Rates } from "@/lib/money/local-currency";
import { cn } from "@/lib/cn";

/**
 * Approximate prices in the visitor's own currency, shown beside the real price (which is what is
 * charged). The country comes from /api/currency (the hosting edge's location, never stored); the
 * shopper can pick another currency or turn it off. Pages render the real price first, then the
 * local figure appears; once loaded it is kept for the session.
 */
/**
 * Switched off (owner 2026-12-24: "let's go by dollars for now"): prices show in US dollars only and the
 * footer picker is hidden. Set to true to bring back approximate local prices; nothing else changes.
 */
export const LOCAL_PRICES_ON = false;

type Info = { country: string | null; currency: string | null; rates: Rates | null; source: { name: string; url: string } };
type Local = { code: string; rate: number; info: Info; choice: string };

const CACHE = "espr.fx.v1";
const CHOICE = "espr.currency";
const FRESH_MS = 6 * 60 * 60 * 1000;
const listeners = new Set<() => void>();
let info: Info | null = null;
let choice = "auto";
let started = false;
let snapshot: Local | null = null;
let ready = false;

function compute() {
  const code = choice === "auto" ? info?.currency : choice === "off" ? null : choice;
  const rate = code ? info?.rates?.rates[code] : undefined;
  snapshot = info && code && rate && code !== info.rates?.base ? { code, rate, info, choice } : null;
  listeners.forEach((l) => l());
}

function start() {
  if (!LOCAL_PRICES_ON || started || typeof window === "undefined") return;
  started = true;
  try { choice = localStorage.getItem(CHOICE) ?? "auto"; } catch { /* storage unavailable */ }
  try {
    const cached = JSON.parse(sessionStorage.getItem(CACHE) ?? "null") as { info: Info; at: number } | null;
    if (cached && Date.now() - cached.at < FRESH_MS) { info = cached.info; ready = true; compute(); return; }
  } catch { /* unreadable */ }
  void fetch("/api/currency").then((r) => (r.ok ? (r.json() as Promise<Info>) : null)).then((x) => {
    if (!x) return;
    info = x;
    ready = true;
    try { sessionStorage.setItem(CACHE, JSON.stringify({ info: x, at: Date.now() })); } catch { /* storage unavailable */ }
    compute();
  }).catch(() => {});
}

function subscribe(l: () => void) { listeners.add(l); start(); return () => listeners.delete(l); }
const getLocal = () => { start(); return snapshot; };

/** The visitor's display currency, or null (show only the real price). */
export function useLocalCurrency(): Local | null {
  return useSyncExternalStore(subscribe, getLocal, () => null);
}

/** Choose a currency to show ("auto" = by location, "off" = none). */
export function setDisplayCurrency(next: string) {
  choice = next;
  try { localStorage.setItem(CHOICE, next); } catch { /* storage unavailable */ }
  compute();
}

/** "≈ KSh 64,371" for an amount in the store's minor units, or null. */
export function useLocalAmount(minor: Pesewas): string | null {
  const local = useLocalCurrency();
  if (!local) return null;
  const text = formatConverted(minor, local.rate, local.code, MARKET.lang);
  return text ? `≈ ${text}` : null;
}

/** Under a cart or checkout total: the approximate local amount and the currency actually charged. */
export function ChargedInNote({ minor, className }: { minor: Pesewas; className?: string }) {
  const local = useLocalAmount(minor);
  if (!local) return null;
  return (
    <p className={cn("text-xs text-muted", className)} data-testid="charged-in">
      <span className="font-semibold text-ink">{local}</span>. You pay {formatMoney(minor)} in {currencyName(MARKET.currency)}; your bank converts it.
    </p>
  );
}

function rateDate(updated = ""): string {
  const d = new Date(updated);
  return Number.isNaN(d.getTime()) ? updated : d.toLocaleDateString(MARKET.lang, { month: "short", day: "numeric", timeZone: "UTC" });
}

function currencyName(code: string): string {
  try { return new Intl.DisplayNames([MARKET.lang], { type: "currency" }).of(code) ?? code; } catch { return code; }
}

/** Footer control: show prices in another currency, by location, or not at all. */
export function CurrencyPicker({ className }: { className?: string }) {
  const local = useLocalCurrency();
  const loaded = useSyncExternalStore(subscribe, () => { start(); return ready ? info : null; }, () => null);
  const codes = Object.keys(loaded?.rates?.rates ?? {}).filter((c) => c !== loaded?.rates?.base).sort();
  if (!loaded?.rates || !codes.length) return null;
  const current = local?.choice ?? choice;
  const auto = loaded.currency && loaded.currency !== loaded.rates.base ? `By location (${loaded.currency})` : "By location";
  return (
    <div className={cn("flex flex-wrap items-center gap-x-2 gap-y-1 text-sm", className)}>
      <label htmlFor="display-currency" className="text-white/80">Show prices in</label>
      <select id="display-currency" value={current} onChange={(e) => setDisplayCurrency(e.target.value)}
        className="h-9 rounded-md border border-white/30 bg-navy px-2 text-sm text-white">
        <option value="auto">{auto}</option>
        <option value="off">{currencyName(loaded.rates.base)} only</option>
        {codes.map((c) => <option key={c} value={c}>{c} · {currencyName(c)}</option>)}
      </select>
      {local ? (
        <span className="text-xs text-white/70">
          Approximate, at {rateDate(local.info.rates?.updated)} rates from <a href={loaded.source.url} target="_blank" rel="noopener noreferrer" className="underline">{loaded.source.name}</a>. Charged in {loaded.rates.base}.
        </span>
      ) : null}
    </div>
  );
}

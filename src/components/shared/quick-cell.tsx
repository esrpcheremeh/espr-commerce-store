"use client";
import { useState, useTransition } from "react";
import { IconClose, IconLoading, IconSelected } from "@/components/ui/icons";
import { cn } from "@/lib/cn";

export type QuickResult = { ok: boolean; message: string };
let keySeq = 0;
/** A one-time key for one counted figure, so a repeated save records it once. */
export const countKey = () => `l${Date.now().toString(36)}${(keySeq++).toString(36)}`;

/** A value that turns into a small input on click: Enter or the tick saves, Escape or the cross cancels. */
export function QuickCell<R extends QuickResult>({ label, display, initial, inputMode, prefix, clean, save, onSaved, tone }: {
  label: string; display: string; initial: string; inputMode: "decimal" | "numeric"; prefix?: string; clean?: (t: string) => string;
  save: (text: string) => Promise<R>; onSaved: (r: R) => void; tone?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(initial);
  const [message, setMessage] = useState<QuickResult | null>(null);
  const [busy, start] = useTransition();
  const submit = () => start(async () => {
    if (text.trim() === initial) { setEditing(false); return; }
    const r = await save(text.trim()).catch(() => null);
    setMessage(r ?? { ok: false, message: "Not saved. Check your connection." });
    if (r?.ok) { onSaved(r); setEditing(false); }
  });

  if (!editing) {
    return (
      <span className="inline-flex flex-col items-end">
        <button type="button" onClick={() => { setText(initial); setMessage(null); setEditing(true); }} aria-label={`${label}: ${display}. Change`}
          className={cn("rounded px-1.5 py-1 text-sm tabular-nums underline decoration-line-strong decoration-dotted underline-offset-4 hover:bg-canvas hover:decoration-navy", tone)}>
          {display}
        </button>
        {message?.ok ? <span role="status" className="text-xs font-medium text-success">{message.message}</span> : null}
      </span>
    );
  }
  return (
    <span className="inline-flex flex-col items-end">
      <span className="inline-flex items-center gap-1">
        <span className="flex h-9 w-28 items-center rounded-md border border-line-strong bg-surface px-2 focus-within:outline-2 focus-within:outline-navy">
          {prefix ? <span aria-hidden className="text-xs text-muted">{prefix}</span> : null}
          <input
            autoFocus aria-label={label} inputMode={inputMode} value={text} disabled={busy}
            onChange={(e) => setText(clean ? clean(e.target.value) : e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); submit(); } if (e.key === "Escape") setEditing(false); }}
            className="h-full w-full min-w-0 bg-transparent px-1 text-right text-sm tabular-nums outline-none"
          />
        </span>
        <button type="button" onClick={submit} disabled={busy} aria-label="Save" className="flex size-8 items-center justify-center rounded text-success hover:bg-success-50">
          {busy ? <IconLoading aria-hidden className="size-4 animate-spin" /> : <IconSelected aria-hidden className="size-4" strokeWidth={2.5} />}
        </button>
        <button type="button" onClick={() => setEditing(false)} disabled={busy} aria-label="Cancel" className="flex size-8 items-center justify-center rounded text-muted hover:bg-canvas"><IconClose aria-hidden className="size-4" /></button>
      </span>
      {message && !message.ok ? <span role="alert" className="max-w-48 text-right text-xs font-medium text-danger">{message.message}</span> : null}
    </span>
  );
}

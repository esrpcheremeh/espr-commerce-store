"use client";
import * as React from "react";
import { IconClose, IconError, IconSuccess } from "./icons";
import { cn } from "@/lib/cn";

export type ToastInput = { message: string; tone?: "success" | "error"; action?: { label: string; onClick: () => void } };
type Toast = ToastInput & { id: number };

const ToastContext = React.createContext<(t: ToastInput) => void>(() => {});

/** Shows a short notification after an action (ALL_SYSTEMS section 6): one at a time, announced
 *  to screen readers, closes itself after a few seconds (longer when it carries an action). */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = React.useState<Toast | null>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = React.useCallback((t: ToastInput) => {
    if (timer.current) clearTimeout(timer.current);
    const next = { ...t, id: Date.now() };
    setToast(next);
    timer.current = setTimeout(() => setToast((cur) => (cur?.id === next.id ? null : cur)), t.action ? 10000 : t.tone === "error" ? 7000 : 4000);
  }, []);
  React.useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const Icon = toast?.tone === "error" ? IconError : IconSuccess;
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite" role="status" className="pointer-events-none fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-[60] flex justify-center px-4 lg:bottom-6">
        {toast ? (
          <div key={toast.id} className={cn("pointer-events-auto flex max-w-[min(32rem,100%)] items-center gap-2 rounded-lg px-3.5 py-2.5 text-sm text-white shadow-raised motion-safe:animate-in", toast.tone === "error" ? "bg-danger" : "bg-navy")}>
            <Icon aria-hidden className="size-4 shrink-0" />
            <span className="min-w-0 flex-1">{toast.message}</span>
            {toast.action ? (
              <button type="button" className="shrink-0 rounded px-2 py-1 font-semibold underline-offset-2 hover:underline" onClick={() => { toast.action?.onClick(); setToast(null); }}>{toast.action.label}</button>
            ) : null}
            <button type="button" aria-label="Dismiss" className="inline-flex size-8 shrink-0 items-center justify-center rounded text-white/80 hover:text-white" onClick={() => setToast(null)}><IconClose aria-hidden className="size-4" /></button>
          </div>
        ) : null}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return React.useContext(ToastContext);
}

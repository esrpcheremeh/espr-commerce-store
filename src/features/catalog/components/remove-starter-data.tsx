"use client";
import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { removeStarterData, type RemoveStarterResult } from "../actions";

/** Admin: clear the starter products and test orders once the real catalogue is ready. */
export function RemoveStarterData({ count }: { count: number }) {
  const [confirming, setConfirming] = useState(false);
  const [result, setResult] = useState<RemoveStarterResult | null>(null);
  const [pending, start] = useTransition();

  if (result?.ok) return <Notice tone="success" role="status" title="Starter products removed">{result.message}</Notice>;
  return (
    <section aria-labelledby="starter-h" className="mb-4 rounded-xl border border-line bg-surface p-4 shadow-card">
      <h2 id="starter-h" className="font-bold">Starter products</h2>
      <p className="mt-1 text-sm text-muted">
        Your shop shows {count} starter product{count === 1 ? "" : "s"} until you add your own. When your real products are in, remove them together with the orders placed before launch.
      </p>
      {result && !result.ok ? <p role="alert" className="mt-2 text-sm text-danger">{result.message}</p> : null}
      {confirming ? (
        <div className="mt-3 rounded-lg bg-canvas p-3" role="group" aria-labelledby="starter-confirm">
          <p id="starter-confirm" className="text-sm font-semibold text-navy">Remove {count} starter product{count === 1 ? "" : "s"} and all orders placed before launch? This can&apos;t be undone. Your own products and real orders are kept.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="danger" disabled={pending} onClick={() => start(async () => setResult(await removeStarterData()))}>
              <Trash2 aria-hidden /> {pending ? "Removing…" : "Yes, remove them"}
            </Button>
            <Button variant="outline" disabled={pending} onClick={() => setConfirming(false)}>Keep them</Button>
          </div>
        </div>
      ) : (
        <Button variant="outline" className="mt-3" onClick={() => setConfirming(true)}><Trash2 aria-hidden /> Remove starter products</Button>
      )}
    </section>
  );
}

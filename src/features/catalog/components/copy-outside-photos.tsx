"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { IconImage, IconLoading } from "@/components/ui/icons";
import { copyOutsidePhotos } from "../import-actions";

/**
 * One-time tool on All Products while some photos still load from other sites or the app's built-in
 * pictures: copies them into our storage in small batches, showing progress, then disappears.
 */
export function CopyOutsidePhotos({ count }: { count: number }) {
  const router = useRouter();
  const [state, setState] = useState<{ busy: boolean; copied: number; failed: string[]; message?: string }>({ busy: false, copied: 0, failed: [] });

  async function run() {
    setState({ busy: true, copied: 0, failed: [] });
    let copied = 0;
    const failed: string[] = [];
    for (let round = 0; round < 60; round++) {
      const r = await copyOutsidePhotos(failed).catch(() => null);
      if (!r || !r.ok) { setState({ busy: false, copied, failed, message: r?.message || "Copying stopped. Check your connection and try again." }); router.refresh(); return; }
      copied += r.copied;
      failed.push(...r.failed);
      setState({ busy: true, copied, failed: [...failed] });
      if (r.remaining === 0) break;
    }
    setState({ busy: false, copied, failed, message: `${copied} photo${copied === 1 ? "" : "s"} copied into your storage.` });
    router.refresh();
  }

  const hosts = [...new Set(state.failed.map((f) => { try { return new URL(f).hostname; } catch { return f; } }))];
  return (
    <section aria-labelledby="outside-photos-h" className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-line-soft bg-surface px-4 py-3 shadow-card">
      <IconImage aria-hidden className="size-5 shrink-0 text-navy" />
      <div className="min-w-0 flex-1 text-sm">
        <h2 id="outside-photos-h" className="font-semibold text-navy">{count} photo{count === 1 ? "" : "s"} still load from outside your storage</h2>
        <p role="status" aria-live="polite" className="text-muted">
          {state.busy ? `Copying… ${state.copied} done` : state.message ?? "Copy them so the store never depends on another site."}
          {!state.busy && hosts.length ? <span className="text-danger"> {state.failed.length} couldn&apos;t be fetched ({hosts.join(", ")}); replace them in the product editor.</span> : null}
        </p>
      </div>
      <Button type="button" variant="outline" size="sm" onClick={run} disabled={state.busy}>
        {state.busy ? <IconLoading aria-hidden className="animate-spin" /> : null}Copy photos into our storage
      </Button>
    </section>
  );
}

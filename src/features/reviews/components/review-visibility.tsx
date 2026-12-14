"use client";
import { useState, useTransition } from "react";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { setReviewHidden } from "../actions";

/** Admin: hide a review from the store, or show it again. */
export function ReviewVisibility({ id, hidden }: { id: string; hidden: boolean }) {
  const [pending, start] = useTransition();
  const [note, setNote] = useState("");
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" variant="outline" disabled={pending} onClick={() => start(async () => setNote((await setReviewHidden(id, !hidden)).message))}>
        {pending ? <LoaderCircle aria-hidden className="animate-spin" /> : hidden ? <Eye aria-hidden /> : <EyeOff aria-hidden />}
        {hidden ? "Show in store" : "Hide from store"}
      </Button>
      <span role="status" className="text-xs text-muted">{note}</span>
    </div>
  );
}

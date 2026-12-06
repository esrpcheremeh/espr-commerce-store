"use client";
import { RotateCcw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "./empty-state";

/** Shared error boundary body: plain-language message and a retry that keeps the user in place. */
export function RouteError({ reset, title = "This page could not load" }: { reset: () => void; title?: string }) {
  return (
    <div role="alert" className="py-10">
      <EmptyState
        icon={TriangleAlert}
        title={title}
        action={<Button variant="secondary" onClick={reset}><RotateCcw aria-hidden /> Try again</Button>}
      >
        Check your connection and try again. Your cart is saved on this device.
      </EmptyState>
    </div>
  );
}

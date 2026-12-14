"use client";
import { useLinkStatus } from "next/link";
import { IconLoading } from "@/components/ui/icons";

/**
 * Inside a `<Link>`: the link's label, with a spinner in place of `icon` from the moment it is
 * tapped until the next page shows, so a tap always gets an instant response (constitution
 * section 14, instant updates doctrine).
 */
export function LinkPending({ children, icon }: { children: React.ReactNode; icon?: React.ReactNode }) {
  const { pending } = useLinkStatus();
  return (
    <>
      {children}
      {pending ? <IconLoading aria-hidden className="animate-spin" /> : icon}
      {pending ? <span className="sr-only" role="status">Opening…</span> : null}
    </>
  );
}

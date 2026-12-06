"use client";
import { useSyncExternalStore } from "react";

const noop = () => () => {};

/** Current year on the visitor's device; the pre-rendered page carries the build year until then. */
export function CopyrightYear({ fallback }: { fallback: number }) {
  return <>{useSyncExternalStore(noop, () => new Date().getFullYear(), () => fallback)}</>;
}

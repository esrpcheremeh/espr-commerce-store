"use client";
import { RouteError } from "@/components/shared/route-error";

export default function AccountError({ reset }: { error: Error; reset: () => void }) {
  return <RouteError reset={reset} title="Your account could not load" />;
}

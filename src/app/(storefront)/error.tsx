"use client";
import { RouteError } from "@/components/shared/route-error";

export default function StorefrontError({ reset }: { error: Error; reset: () => void }) {
  return <div className="container-page"><RouteError reset={reset} /></div>;
}

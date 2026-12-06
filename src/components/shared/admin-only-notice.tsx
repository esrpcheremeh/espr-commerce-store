"use client";
import { useSearchParams } from "next/navigation";
import { Notice } from "@/components/ui/notice";

/** Shown on the home page after a signed-in non-admin is sent away from /admin (?notice=admin-only). */
export function AdminOnlyNotice() {
  const params = useSearchParams();
  if (params.get("notice") !== "admin-only") return null;
  return (
    <div className="container-page pt-4">
      <Notice tone="warning" role="alert" title="Admin access required">Your account does not have access to the admin workspace.</Notice>
    </div>
  );
}

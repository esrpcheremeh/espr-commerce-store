import { PRE_LAUNCH, PRE_LAUNCH_NOTICE } from "@/config/launch";
import { IconInfo } from "@/components/ui/icons";

/** Thin bar above the storefront header while the store is not yet open (src/config/launch.ts). */
export function PreLaunchNotice() {
  if (!PRE_LAUNCH) return null;
  return (
    <div role="note" aria-label="Store status" className="bg-navy-50 text-navy">
      <p className="container-page flex min-h-8 items-center justify-center gap-1.5 py-1 text-center text-xs font-medium md:text-sm">
        <IconInfo aria-hidden className="size-4 shrink-0" />
        {PRE_LAUNCH_NOTICE}
      </p>
    </div>
  );
}

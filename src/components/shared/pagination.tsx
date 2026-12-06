import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";

/** URL-based pagination: deep-linkable and preserves other query parameters. */
export function Pagination({
  page,
  pageCount,
  basePath,
  params,
}: {
  page: number;
  pageCount: number;
  basePath: string;
  params: Record<string, string | undefined>;
}) {
  if (pageCount <= 1) return null;
  const href = (p: number) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => v && k !== "page" && sp.set(k, v));
    if (p > 1) sp.set("page", String(p));
    const qs = sp.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };
  const linkCls = "inline-flex h-11 items-center gap-1 rounded-md border border-line px-3 text-sm font-medium text-navy hover:bg-canvas";
  return (
    <nav aria-label="Pagination" className="mt-8 flex items-center justify-between gap-2">
      {page > 1 ? (
        <Link className={linkCls} href={href(page - 1)} scroll>
          <ChevronLeft aria-hidden className="size-4" /> Previous
        </Link>
      ) : <span />}
      <p className="text-sm text-muted" aria-live="polite">
        Page {page} of {pageCount}
      </p>
      {page < pageCount ? (
        <Link className={cn(linkCls)} href={href(page + 1)} scroll>
          Next <ChevronRight aria-hidden className="size-4" />
        </Link>
      ) : <span />}
    </nav>
  );
}

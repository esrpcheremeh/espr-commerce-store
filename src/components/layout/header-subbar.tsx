"use client";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { SearchBox } from "@/features/catalog/components/search-box";

/**
 * Rows under the header: on phones the search (every page); on desktop a
 * search row on every page except home, which has its own search beside the category sidebar.
 */
export function HeaderSubbar() {
  const path = usePathname();
  const home = path === "/";
  // Order pages keep the search but in a slimmer row, so the order starts higher (owner 2026-12-25).
  const slim = path.startsWith("/track");
  return (
    <>
      <div className={cn("container-page lg:hidden", slim ? "pt-2" : "pt-3 pb-1")} data-mobile-search>
        <SearchBox size={slim ? "md" : "lg"} withButton />
      </div>
      {home ? null : (
        <div className="hidden border-b border-line bg-surface lg:block">
          <div className={cn("container-page", slim ? "py-2" : "py-3")}><SearchBox size={slim ? "md" : "lg"} withButton /></div>
        </div>
      )}
    </>
  );
}

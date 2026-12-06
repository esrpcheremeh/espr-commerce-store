"use client";
import { usePathname } from "next/navigation";
import { DeliverTo } from "@/features/delivery/components/deliver-to";
import { SearchBox } from "@/features/catalog/components/search-box";

/**
 * Rows under the header: on phones the "Deliver to" picker and search (every page); on desktop a
 * search row on every page except home, which has its own search beside the category sidebar.
 */
export function HeaderSubbar() {
  const path = usePathname();
  const home = path === "/";
  return (
    <>
      <div className="container-page space-y-2.5 pt-3 pb-1 lg:hidden" data-mobile-search>
        <DeliverTo variant="bar" />
        <SearchBox size="lg" withButton />
      </div>
      {home ? null : (
        <div className="hidden border-b border-line bg-surface lg:block">
          <div className="container-page py-3"><SearchBox size="lg" withButton /></div>
        </div>
      )}
    </>
  );
}

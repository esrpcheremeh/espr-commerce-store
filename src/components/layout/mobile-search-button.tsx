"use client";
import { Search } from "lucide-react";

/** Phones: jumps to the search field under the header. */
export function MobileSearchButton() {
  return (
    <button
      type="button"
      aria-label="Search products"
      onClick={() => {
        const input = document.querySelector<HTMLInputElement>("[data-mobile-search] input[type=search]");
        input?.scrollIntoView({ block: "center" });
        input?.focus();
      }}
      className="inline-flex size-11 items-center justify-center rounded-md text-navy hover:bg-navy-50 lg:hidden"
    >
      <Search aria-hidden className="size-6" strokeWidth={1.8} />
    </button>
  );
}

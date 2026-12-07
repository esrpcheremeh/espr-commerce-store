"use client";
import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { itemCount } from "../cart-model";
import { useCart, useHydrated } from "../use-cart";

export function CartLink() {
  const { state } = useCart();
  const hydrated = useHydrated();
  const count = hydrated ? itemCount(state) : 0;
  return (
    <Link href="/cart" className="relative inline-flex size-12 items-center justify-center rounded-md text-navy hover:bg-navy-50" aria-label={count ? `Cart, ${count} item${count === 1 ? "" : "s"}` : "Cart, empty"}>
      <ShoppingCart aria-hidden className="size-7" strokeWidth={1.6} />
      {count > 0 ? (
        <span aria-hidden className="absolute top-0.5 right-0 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[0.6875rem] font-bold text-white ring-2 ring-surface">
          {count > 99 ? "99+" : count}
        </span>
      ) : null}
    </Link>
  );
}

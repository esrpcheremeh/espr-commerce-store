"use client";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { itemCount } from "../cart-model";
import { useCart, useHydrated } from "../use-cart";

export function CartLink() {
  const { state } = useCart();
  const hydrated = useHydrated();
  const count = hydrated ? itemCount(state) : 0;
  return (
    <Link href="/cart" className="relative inline-flex size-11 items-center justify-center rounded-md text-navy hover:bg-navy-50" aria-label={count ? `Cart, ${count} item${count === 1 ? "" : "s"}` : "Cart, empty"}>
      <ShoppingBag aria-hidden className="size-5" />
      {count > 0 ? (
        <span aria-hidden className="absolute top-1 right-1 inline-flex min-w-5 items-center justify-center rounded-full bg-orange px-1 text-[0.6875rem] font-bold text-navy">
          {count > 99 ? "99+" : count}
        </span>
      ) : null}
    </Link>
  );
}

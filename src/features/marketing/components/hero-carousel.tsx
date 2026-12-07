"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, PackageSearch, Tag } from "lucide-react";
import { cn } from "@/lib/cn";
import { MARKET } from "@/config/market";
import { GhanaFlag } from "./ghana-flag";
import heroDesktop from "../../../../public/preview/hero-desktop.webp";
import heroMobile from "../../../../public/preview/hero-mobile.webp";
// Same photo without the ESPR orange swoosh at its left edge (cropped, not edited), for other brands.
import heroDesktopPlain from "../../../../public/preview/hero-desktop-plain.webp";
import { BRAND } from "@/config/brand";

const heroWide = BRAND.id === "espr" ? heroDesktop : heroDesktopPlain;

const cta = "inline-flex h-11 items-center gap-2 rounded-lg bg-accent px-5 text-base font-semibold text-white shadow-card hover:bg-accent-600 md:h-12 md:px-6 md:text-lg";

/**
 * Home banner: swipeable slides with dot controls (no auto-advance, so nothing moves on its own).
 * Banner photography is taken from the owner's design mockups until campaign images are supplied.
 */
export function HeroCarousel({ showDeals }: { showDeals: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const slides = [
    <div key="main" className="relative grid h-full grid-cols-[1.15fr_1fr] items-center overflow-hidden rounded-2xl bg-gradient-to-br from-[#f3f4f6] to-[#e6e9ee] md:block md:bg-[linear-gradient(120deg,var(--color-royal)_0%,var(--color-navy)_100%)]">
      <div className="relative z-10 p-4 pr-0 sm:p-6 md:max-w-[60%] md:p-8 xl:px-10">
        <h1 className="text-[1.375rem] leading-tight font-extrabold text-navy sm:text-3xl md:text-[1.75rem] md:text-white xl:text-[2.6rem]">
          <span className="md:hidden">Quality General Merchandise</span>
          <span className="hidden md:inline"><span className="block xl:whitespace-nowrap">{MARKET.hero.headline}</span> in <span className="text-accent">{MARKET.hero.place}</span>{MARKET.hero.showFlag ? <> <GhanaFlag className="inline-block h-[0.75em] w-auto align-baseline" /></> : null}</span>
        </h1>
        <p className="mt-2 text-xs text-ink md:mt-3 md:text-sm md:text-white/90 xl:text-lg">
          <span className="md:hidden">Electronics • Home • Fashion • Beauty</span>
          <span className="hidden md:inline">Electronics • Home &amp; Living • Fashion • Beauty • More</span>
        </p>
        <Link href="/products" className={cn(cta, "mt-4 md:mt-6")}>Shop Now <ArrowRight aria-hidden className="size-4" /></Link>
      </div>
      <Image src={heroMobile} alt="" priority sizes="45vw" className="h-full w-full object-cover object-left md:hidden" />
      <Image src={heroWide} alt="" priority sizes="(min-width: 1024px) 50vw, 60vw" className="absolute inset-y-0 right-0 hidden h-full w-[52%] object-cover object-left [mask-image:linear-gradient(90deg,transparent,#000_14%)] md:block" />
    </div>,
    ...(showDeals
      ? [
          <div key="deals" className="flex h-full items-center justify-between gap-4 overflow-hidden rounded-2xl bg-accent-50 p-4 sm:p-6 md:p-10">
            <div>
              <p className="text-[1.375rem] leading-tight font-extrabold text-navy sm:text-3xl md:text-4xl">Deals for you</p>
              <p className="mt-2 text-xs text-ink md:text-lg">Lower prices on selected products.</p>
              <Link href="/deals" className={cn(cta, "mt-4 md:mt-6")}>See deals <ArrowRight aria-hidden className="size-4" /></Link>
            </div>
            <Tag aria-hidden className="size-24 shrink-0 text-accent md:size-40" strokeWidth={1.2} />
          </div>,
        ]
      : []),
    <div key="track" className="flex h-full items-center justify-between gap-4 overflow-hidden rounded-2xl bg-navy-50 p-4 sm:p-6 md:p-10">
      <div>
        <p className="text-[1.375rem] leading-tight font-extrabold text-navy sm:text-3xl md:text-4xl">Track your order</p>
        <p className="mt-2 text-xs text-ink md:text-lg">Follow every step from confirmation to delivery.</p>
        <Link href="/track" className={cn(cta, "mt-4 md:mt-6")}>Track order <ArrowRight aria-hidden className="size-4" /></Link>
      </div>
      <PackageSearch aria-hidden className="size-24 shrink-0 text-navy md:size-40" strokeWidth={1.2} />
    </div>,
  ];

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const onScroll = () => setIndex(Math.round(el.scrollLeft / Math.max(el.clientWidth, 1)));
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  const goTo = (i: number) => track.current?.scrollTo({ left: i * track.current.clientWidth, behavior: "smooth" });

  return (
    <section aria-roledescription="carousel" aria-label="Highlights" className="relative">
      <div ref={track} className="flex snap-x snap-mandatory overflow-x-auto rounded-2xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {slides.map((slide, i) => (
          <div key={i} role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${slides.length}`} className="h-44 w-full shrink-0 snap-start sm:h-52 md:h-72 xl:h-[17.5rem]">
            {slide}
          </div>
        ))}
      </div>
      <div className="absolute inset-x-0 bottom-2 z-20 flex justify-end pr-3 md:bottom-3 md:justify-center md:pr-0">
        {slides.map((_, i) => (
          <button key={i} type="button" onClick={() => goTo(i)} aria-label={`Show slide ${i + 1}`} aria-current={i === index ? "true" : undefined} className="group inline-flex size-6 items-center justify-center">
            <span className={cn("size-2 rounded-full transition-colors", i === index ? "bg-accent" : "bg-white ring-1 ring-navy/25 group-hover:bg-navy-50")} />
          </button>
        ))}
      </div>
    </section>
  );
}

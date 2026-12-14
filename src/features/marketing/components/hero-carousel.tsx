"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronRight, PackageSearch, Tag } from "lucide-react";
import { cn } from "@/lib/cn";
import { MARKET } from "@/config/market";
import { GhanaFlag } from "./ghana-flag";
import heroDesktop from "../../../../public/preview/hero-desktop.webp";
import heroMobile from "../../../../public/preview/hero-mobile.webp";
// Same photo without the ESPR orange swoosh at its left edge (cropped, not edited), for other brands.
import heroDesktopPlain from "../../../../public/preview/hero-desktop-plain.webp";
import { BRAND } from "@/config/brand";
import { HERO_ART_US } from "../home-art";

const heroWide = BRAND.id === "espr" ? heroDesktop : heroDesktopPlain;

const cta = "inline-flex h-11 items-center gap-2 rounded-lg bg-accent px-5 text-base font-semibold text-white shadow-[0_6px_16px_-4px_rgb(0_0_0/0.35)] hover:bg-accent-600 md:h-[3.25rem] md:px-7 md:text-lg";

/**
 * Home banner: swipeable slides with dot controls (no auto-advance, so nothing moves on its own).
 * Banner photography is taken from the owner's design mockups until campaign images are supplied.
 */
export function HeroCarousel({ showDeals }: { showDeals: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const h = MARKET.hero;
  /** Premium banner layout (eyebrow, two-line headline, place tag): markets that set an eyebrow. */
  const premium = h.eyebrow !== null;
  const wide = MARKET.id === "us" ? HERO_ART_US : heroWide;
  const narrow = MARKET.id === "us" ? HERO_ART_US : heroMobile;
  const slides = [
    <div key="main" className={cn("relative grid h-full grid-cols-[1.15fr_1fr] items-center overflow-hidden rounded-2xl bg-gradient-to-br from-[#f3f4f6] to-[#e6e9ee] md:block", premium ? "md:bg-[linear-gradient(115deg,var(--color-navy)_0%,var(--color-royal)_55%,var(--color-navy)_100%)]" : "md:bg-[linear-gradient(120deg,var(--color-royal)_0%,var(--color-navy)_100%)]")}>
      <div className={cn("relative z-10 p-4 pr-0 sm:p-6 md:p-8 xl:px-10", premium ? "md:max-w-[58%] xl:max-w-[52%] xl:pt-9" : "md:max-w-[60%]")}>
        {h.eyebrow ? (
          <p className="mb-2 hidden items-center gap-3 text-sm font-medium tracking-wide text-white/95 uppercase md:flex xl:mb-3 xl:text-base">
            <span aria-hidden className="h-5 w-1 rounded-full bg-accent" />{h.eyebrow}
          </p>
        ) : null}
        <h1 className={cn("text-[1.375rem] leading-tight font-extrabold text-navy sm:text-3xl md:text-[1.625rem] md:text-white xl:text-[2.375rem] xl:leading-[1.12] 2xl:text-[2.75rem]", premium ? "md:italic" : "md:text-[1.75rem] xl:text-[2.6rem] xl:leading-tight")}>
          <span className="md:hidden">{h.mobileHeadline}</span>
          {premium ? (
            // Premium layout (US): "Shop Quality / Products in the [USA]" with the place in a red tag.
            <span className="hidden md:inline">
              <span className="block xl:whitespace-nowrap">{h.headline.split(" ").slice(0, -1).join(" ")}</span>
              <span className="block xl:whitespace-nowrap">{h.headline.split(" ").at(-1)} in {h.placePrefix}<span className="ml-1 inline-block -skew-x-6 rounded-lg bg-accent px-2.5 text-white shadow-card">{h.place}</span></span>
            </span>
          ) : (
            <span className="hidden md:inline"><span className="block xl:whitespace-nowrap">{h.headline}</span> in <span className="text-accent">{h.placePrefix}{h.place}</span>{h.showFlag ? <> <GhanaFlag className="inline-block h-[0.75em] w-auto align-baseline" /></> : null}</span>
          )}
        </h1>
        <p className="mt-2 text-xs text-ink md:mt-3 md:text-sm md:text-white/90 xl:text-base 2xl:text-lg">
          <span className="md:hidden">{h.lineup.short}</span>
          <span className="hidden md:inline">{h.lineup.full}</span>
        </p>
        <Link href="/products" className={cn(cta, "mt-4 md:mt-6")}>Shop Now <ChevronRight aria-hidden className="size-4" /></Link>
      </div>
      <Image src={narrow} alt="" priority sizes="45vw" className={cn("h-full w-full object-cover md:hidden", MARKET.id === "us" ? "object-[72%_center]" : "object-left")} />
      <Image src={wide} alt="" priority sizes="(min-width: 1024px) 55vw, 60vw" className={cn("absolute inset-y-0 right-0 hidden h-full object-cover object-left md:block", MARKET.id === "us" ? "w-[50%] [mask-image:linear-gradient(90deg,transparent,#000_10%)] xl:w-[60%]" : "w-[52%] [mask-image:linear-gradient(90deg,transparent,#000_14%)]")} />
    </div>,
    ...(showDeals
      ? [
          <div key="deals" className="flex h-full items-center justify-between gap-4 overflow-hidden rounded-2xl bg-accent-50 p-4 sm:p-6 md:p-10">
            <div>
              <p className="text-[1.375rem] leading-tight font-extrabold text-navy sm:text-3xl md:text-4xl">Deals for you</p>
              <p className="mt-2 text-xs text-ink md:text-lg">Lower prices on selected products.</p>
              <Link href="/deals" className={cn(cta, "mt-4 md:mt-6")}>See deals <ChevronRight aria-hidden className="size-4" /></Link>
            </div>
            <Tag aria-hidden className="size-24 shrink-0 text-accent md:size-40" strokeWidth={1.2} />
          </div>,
        ]
      : []),
    <div key="track" className="flex h-full items-center justify-between gap-4 overflow-hidden rounded-2xl bg-navy-50 p-4 sm:p-6 md:p-10">
      <div>
        <p className="text-[1.375rem] leading-tight font-extrabold text-navy sm:text-3xl md:text-4xl">Track your order</p>
        <p className="mt-2 text-xs text-ink md:text-lg">Follow every step from confirmation to delivery.</p>
        <Link href="/track" className={cn(cta, "mt-4 md:mt-6")}>Track order <ChevronRight aria-hidden className="size-4" /></Link>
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
          <div key={i} role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${slides.length}`} className={cn("h-44 w-full shrink-0 snap-start sm:h-52 md:h-72", premium ? "xl:h-[20.5rem]" : "xl:h-[17.5rem]")}>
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

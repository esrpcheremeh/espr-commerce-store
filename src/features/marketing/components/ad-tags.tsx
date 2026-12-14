"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { Cookie } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ADS_CONFIGURED, GOOGLE_TAG_ID, META_PIXEL_ID } from "../ads";
import { useAdsConsent } from "../consent";
import { SITE } from "@/config/site";

/** Loads the ad tags after consent and counts page views on navigation. */
export function AdTags() {
  const { consent } = useAdsConsent();
  const path = usePathname();
  const first = useRef(true);
  useEffect(() => {
    if (consent !== "granted") return;
    if (first.current) { first.current = false; return; } // the base code counts the first view
    const w = window as Window & { fbq?: (...a: unknown[]) => void; gtag?: (...a: unknown[]) => void };
    w.fbq?.("track", "PageView");
    if (GOOGLE_TAG_ID) w.gtag?.("event", "page_view", { page_path: path });
  }, [path, consent]);

  if (!ADS_CONFIGURED || consent !== "granted") return null;
  return (
    <>
      {META_PIXEL_ID ? (
        <Script id="meta-pixel" strategy="afterInteractive">{`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${META_PIXEL_ID}');fbq('track','PageView');`}</Script>
      ) : null}
      {GOOGLE_TAG_ID ? (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GOOGLE_TAG_ID}`} strategy="afterInteractive" />
          <Script id="google-tag" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;gtag('js',new Date());gtag('config','${GOOGLE_TAG_ID}');`}</Script>
        </>
      ) : null}
    </>
  );
}

/** Friendly cookie question, shown once, only when ad tags are configured. */
export function ConsentBanner() {
  const { consent, setConsent } = useAdsConsent();
  const path = usePathname();
  if (!ADS_CONFIGURED || consent !== null || path.startsWith("/checkout")) return null;
  return (
    <div role="dialog" aria-labelledby="consent-h" className="fixed right-20 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] left-3 z-50 mx-auto max-w-xl lg:inset-x-3 rounded-2xl bg-surface p-4 shadow-raised ring-1 ring-line lg:bottom-6">
      <p id="consent-h" className="flex items-center gap-2 font-semibold text-navy"><Cookie aria-hidden className="size-5 text-accent" /> Can we show you our offers later?</p>
      <p className="mt-1 text-sm text-muted">With your OK, we use cookies so Facebook, Instagram and Google can show you {SITE.shortName} deals you may like. We never share your name, phone or address. <Link href="/privacy#cookies" className="font-semibold text-navy underline">Learn more</Link></p>
      <div className="mt-3 flex gap-2">
        <Button size="sm" onClick={() => setConsent("granted")}>Yes, that&apos;s fine</Button>
        <Button size="sm" variant="outline" onClick={() => setConsent("denied")}>No, thanks</Button>
      </div>
    </div>
  );
}

/** Lets visitors change their answer later (used on the Privacy page). */
export function CookieChoice() {
  const { consent, setConsent } = useAdsConsent();
  if (!ADS_CONFIGURED) return <p>We do not use advertising cookies at the moment.</p>;
  return (
    <p>
      Your choice: <strong>{consent === "granted" ? "Yes, show me offers" : consent === "denied" ? "No advertising cookies" : "Not chosen yet"}</strong>.{" "}
      <button type="button" className="font-semibold text-navy underline" onClick={() => setConsent(consent === "granted" ? "denied" : "granted")}>
        {consent === "granted" ? "Turn off advertising cookies" : "Allow advertising cookies"}
      </button>
    </p>
  );
}

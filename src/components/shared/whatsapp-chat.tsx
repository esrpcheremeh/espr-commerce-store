"use client";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { SITE, whatsappUrl } from "@/config/site";
import { MARKET } from "@/config/market";
import { US_SUPPORT_HOURS } from "@/config/us-policies";
import { WhatsAppIcon } from "./whatsapp-icon";

/** Floating WhatsApp chat: a friendly greeting, then the chat opens in WhatsApp. */
export function WhatsAppChat() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  if (path.startsWith("/checkout")) return null; // keep the pay button clear
  return (
    <div className="fixed right-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-40 flex flex-col items-end gap-3 lg:right-6 lg:bottom-6 print:hidden">
      {open ? (
        <div role="dialog" aria-labelledby="wa-title" className="w-72 overflow-hidden rounded-2xl bg-surface shadow-raised ring-1 ring-line">
          <div className="flex items-start justify-between gap-2 bg-whatsapp-dark p-4 text-white">
            <div>
              <p id="wa-title" className="font-semibold">{SITE.shortName} Customer Care</p>
              <p className="text-xs text-white/80">{MARKET.id === "us" ? `We reply ${US_SUPPORT_HOURS.short}` : "We usually reply within a few minutes"}</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close chat" className="-m-1 rounded p-1 hover:bg-white/10"><X aria-hidden className="size-4" /></button>
          </div>
          <div className="bg-whatsapp-chat p-4">
            <p className="rounded-lg rounded-tl-none bg-surface p-3 text-sm shadow-sm">Hello! 👋 How can we help you today? Ask us about a product, your order or delivery.</p>
          </div>
          <div className="p-3">
            <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)} className="flex min-h-11 items-center justify-center gap-2 rounded-full bg-whatsapp-dark px-4 text-sm font-semibold text-white hover:bg-whatsapp-dark/90">
              <WhatsAppIcon className="size-5" /> Start chat
            </a>
          </div>
        </div>
      ) : null}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={open ? "Close WhatsApp chat" : "Chat with us on WhatsApp"}
        className="flex size-14 items-center justify-center rounded-full bg-whatsapp-dark text-white shadow-raised ring-4 ring-surface transition hover:scale-105"
      >
        <WhatsAppIcon className="size-7" />
      </button>
    </div>
  );
}

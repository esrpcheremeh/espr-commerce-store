import { Clock, Mail, Phone } from "lucide-react";
import { SITE, whatsappUrl } from "@/config/site";
import { cn } from "@/lib/cn";
import { WhatsAppIcon } from "./whatsapp-icon";

/** The ways to reach us, as big tappable cards. One source for Contact, Help and policies. */
export function ContactOptions({ className }: { className?: string }) {
  const card = "flex min-h-20 items-center gap-4 rounded-xl border border-line bg-surface p-4 shadow-card transition hover:border-navy/40 hover:shadow-raised";
  return (
    <div className={className}>
      <ul className="grid gap-3 sm:grid-cols-3">
        <li>
          <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer" className={cn(card, "border-[#25D366]/40")}>
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#25D366] text-white"><WhatsAppIcon className="size-6" /></span>
            <span className="min-w-0"><span className="block font-semibold text-navy">Chat on WhatsApp</span><span className="block text-sm text-muted">Fastest reply</span></span>
          </a>
        </li>
        <li>
          <a href={`tel:${SITE.phone.tel}`} className={card}>
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-navy-50 text-navy"><Phone aria-hidden className="size-5" /></span>
            <span className="min-w-0"><span className="block font-semibold text-navy">Call us</span><span className="block text-sm text-muted">{SITE.phone.display}</span></span>
          </a>
        </li>
        <li>
          <a href={`mailto:${SITE.email}`} className={card}>
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-navy-50 text-navy"><Mail aria-hidden className="size-5" /></span>
            <span className="min-w-0"><span className="block font-semibold text-navy">Email us</span><span className="block truncate text-sm text-muted">{SITE.email}</span></span>
          </a>
        </li>
      </ul>
      <p className="mt-3 flex items-center gap-2 text-sm text-muted"><Clock aria-hidden className="size-4 shrink-0" /> We reply {SITE.hours}.</p>
    </div>
  );
}

/** One friendly line at the end of a policy instead of repeating every contact detail. */
export function PolicyHelp() {
  return (
    <p className="mt-8 rounded-xl bg-navy-50 p-4 text-[0.9375rem]">
      Still have a question? <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer">Chat with us on WhatsApp</a> or see <a href="/contact">all the ways to reach us</a>. We are happy to help.
    </p>
  );
}

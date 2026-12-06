import { MapPin, Truck, Wallet } from "lucide-react";
import { DELIVERY_ZONES, FREE_DELIVERY_FROM_PESEWAS } from "@/config/delivery";
import { formatGhs } from "@/lib/money/format";

/** Delivery information, from the same zones and fees checkout uses (src/config/delivery.ts). */
export function DeliveryInfo({ compact = false }: { compact?: boolean }) {
  const rows = [
    { Icon: MapPin, title: "Delivery across Ghana", text: Object.values(DELIVERY_ZONES).map((z) => `${z.label} ${formatGhs(z.feePesewas)} (${z.days[0]}–${z.days[1]} days)`).join(" · ") },
    { Icon: Truck, title: `Free delivery from ${formatGhs(FREE_DELIVERY_FROM_PESEWAS)}`, text: "Your exact fee and arrival date are shown before you pay." },
    { Icon: Wallet, title: "Mobile Money, card or pay on delivery", text: "MTN MoMo, Telecel Cash, AirtelTigo Money, Visa and Mastercard." },
  ];
  return (
    <ul className={compact ? "space-y-3" : "grid gap-4 md:grid-cols-3"}>
      {rows.map(({ Icon, title, text }) => (
        <li key={title} className="flex gap-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-md bg-navy-50 text-navy"><Icon aria-hidden className="size-5" /></span>
          <div>
            <p className="text-sm font-semibold text-navy">{title}</p>
            <p className="text-sm text-muted">{text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

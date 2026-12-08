import { MapPin, Truck, Wallet } from "lucide-react";
import { DELIVERY_RATE } from "@/config/delivery";
import { formatMoney } from "@/lib/money/format";
import { MARKET } from "@/config/market";

/** Delivery information for the market: Ghana from the same pricing checkout uses (src/config/delivery.ts); US shipping summary. */
export function DeliveryInfo({ compact = false }: { compact?: boolean }) {
  const rows = MARKET.id === "us" ? [
    { Icon: MapPin, title: "Shipping to all 50 states", text: "Plus Washington, D.C. You get a tracking number by email when your order ships." },
    { Icon: Truck, title: "Shipping shown before you pay", text: "Your shipping charge and estimated delivery date are shown at checkout." },
    { Icon: Wallet, title: "Secure card payment", text: "Visa, Mastercard, American Express and Discover. New York orders include New York sales tax." },
  ] : [
    { Icon: MapPin, title: "Delivery across Ghana", text: "All 16 regions. 1–2 days in and around Accra, 2–5 days elsewhere." },
    { Icon: Truck, title: "Priced by distance", text: `Like a ride fare: from ${formatMoney(DELIVERY_RATE.minPesewas)}, depending on where it goes. Your exact fee and arrival date are shown before you pay.` },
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

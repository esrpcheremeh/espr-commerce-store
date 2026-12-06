import { MapPin, Truck, Wallet } from "lucide-react";
import { GHANA_CITIES } from "@/config/locale";

/**
 * Delivery information. Fees, partners and times are not yet confirmed by the owner
 * (PRODUCT_REQUIREMENTS.md), so nothing here promises a price or a delivery date.
 */
export function DeliveryInfo({ compact = false }: { compact?: boolean }) {
  const rows = [
    { Icon: MapPin, title: "Delivery across Ghana", text: `Planned for all regions, including ${GHANA_CITIES.slice(0, 6).join(", ")} and more.` },
    { Icon: Truck, title: "Fees shown before you pay", text: "Your delivery fee and estimated time are confirmed at checkout for your address." },
    { Icon: Wallet, title: "Mobile Money and cards", text: "Pay securely with MTN MoMo, Telecel Cash, AirtelTigo Money or card (coming soon)." },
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

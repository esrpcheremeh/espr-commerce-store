import type { Metadata } from "next";
import { MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/empty-state";
import { listMyAddresses } from "@/features/customers/server/profile";
import { requireViewer } from "@/server/auth/viewer";
import { MARKET } from "@/config/market";

export const metadata: Metadata = { title: "My addresses" };

export default async function AddressesPage() {
  const { supabase } = await requireViewer("/account/addresses");
  const addresses = await listMyAddresses(supabase);
  if (!addresses.length) {
    return (
      <EmptyState icon={MapPin} title="No saved addresses">
        {MARKET.id === "us" ? "You will add your shipping address at checkout, and it will be saved here." : "You will add your delivery address (region, city, street and GhanaPost digital address) at checkout, and it will be saved here."}
      </EmptyState>
    );
  }
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {addresses.map((a) => (
        <li key={a.id} className="rounded-lg border border-line p-4 text-sm">
          <div className="mb-2 flex items-center justify-between gap-2"><p className="font-semibold text-navy">{a.recipient_name}</p>{a.is_default ? <Badge tone="navy">Default</Badge> : null}</div>
          <address className="not-italic text-ink">
            <span className="block">{a.address_line}</span>
            <span className="block">{a.city}, {a.region}</span>
            {a.digital_address ? <span className="block">GhanaPost: {a.digital_address}</span> : null}
            <span className="block">{a.phone}</span>
          </address>
        </li>
      ))}
    </ul>
  );
}

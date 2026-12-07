import type { Metadata } from "next";
import Link from "next/link";
import { Pending } from "@/components/shared/pending-approval";
import { PolicyPage, StoreContact } from "@/components/shared/policy-page";
import { DELIVERY_ZONES, FREE_DELIVERY_FROM_PESEWAS } from "@/config/delivery";
import { GHANA_REGIONS } from "@/config/locale";
import { SITE } from "@/config/site";
import { formatGhs } from "@/lib/money/format";

export const metadata: Metadata = { title: "Shipping & Delivery", description: "Delivery areas, fees and times across Ghana." };

const ZONE_REGIONS: Record<string, string> = {
  accra: "Greater Accra",
  south: "Ashanti, Central, Eastern, Western, Western North, Volta, Oti, Bono, Bono East, Ahafo",
  north: "Northern, Savannah, North East, Upper East, Upper West",
};

export default function ShippingPage() {
  return (
    <PolicyPage
      title="Shipping & Delivery"
      updated={SITE.policiesUpdated}
      intro={
        <>
          <p>{SITE.legalName} delivers to all {GHANA_REGIONS.length} regions of Ghana. This policy explains how long orders take to process and deliver, what delivery costs, and what to do if something goes wrong. You will always see your delivery fee and expected arrival date before you pay.</p>
        </>
      }
      sections={[
        { id: "processing", title: "Order Processing Time", body: <p>Orders are prepared within 1 working day of being placed (Monday to Saturday, excluding public holidays). Orders placed on Sundays or public holidays are prepared the next working day. You will see each step on your order page as it happens.</p> },
        { id: "fees", title: "Delivery Rates and Estimates", body: (
          <>
            <div className="overflow-x-auto rounded-lg border border-line">
              <table className="w-full min-w-[32rem] text-left text-sm">
                <caption className="sr-only">Delivery fees and times by area</caption>
                <thead className="bg-canvas text-navy">
                  <tr><th scope="col" className="p-3">Area</th><th scope="col" className="p-3">Regions</th><th scope="col" className="p-3">Fee</th><th scope="col" className="p-3">Arrives in</th></tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {Object.values(DELIVERY_ZONES).map((z) => (
                    <tr key={z.id}>
                      <th scope="row" className="p-3 font-semibold">{z.label}</th>
                      <td className="p-3">{ZONE_REGIONS[z.id]}</td>
                      <td className="p-3"><Pending note="courier rates">{formatGhs(z.feePesewas)}</Pending></td>
                      <td className="p-3"><Pending note="delivery times">{z.days[0]}–{z.days[1]} working days</Pending></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>Delivery is free on orders of <Pending note="free-delivery threshold">{formatGhs(FREE_DELIVERY_FROM_PESEWAS)}</Pending> or more.</p>
          </>
        ) },
        { id: "how", title: "How Delivery Works", body: (
          <ul>
            <li>Choose your area under &quot;Deliver to&quot; or at checkout, and add a house number, street or landmark.</li>
            <li>We prepare your order and hand it to our rider or courier.</li>
            <li>The rider calls the phone number on your order before arriving.</li>
            <li>Follow every step on <Link href="/track">My orders</Link>.</li>
          </ul>
        ) },
        { id: "missed", title: "Missed Deliveries", body: <p>If the rider cannot reach you, we will call or message to arrange a new time. <Pending note="missed-delivery rule">After two missed attempts, the order is returned to us and refunded, minus the delivery fee.</Pending></p> },
        { id: "pod", title: "Pay on Delivery", body: <p>Choose &quot;Pay on delivery&quot; at checkout and pay the rider in cash or by Mobile Money when your order arrives. Please check your items before paying.</p> },
        { id: "status", title: "How Do I Check the Status of My Order?", body: <p>Open <Link href="/track">My orders</Link> to follow your order from confirmation to delivery. If you cannot find your order or have a question about it, contact us with your order number.</p> },
        { id: "damage", title: "Damaged or Missing Items", body: <p>Please check your order when it arrives. If anything is damaged, missing or wrong, tell us within <Pending note="reporting window">48 hours</Pending> and we will put it right. See <Link href="/returns">Returns &amp; Refunds</Link>.</p> },
        { id: "contact", title: "Contact", body: <StoreContact /> },
      ]}
    />
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Pending } from "@/components/shared/pending-approval";
import { PolicyPage } from "@/components/shared/policy-page";
import { DELIVERY_ORIGIN, DELIVERY_RATE } from "@/config/delivery";
import { GHANA_PLACES } from "@/config/ghana-places";
import { quoteFor } from "@/features/delivery/location";
import { GHANA_REGIONS } from "@/config/locale";
import { SITE } from "@/config/site";
import { MARKET } from "@/config/market";
import { formatMoney } from "@/lib/money/format";

export const metadata: Metadata = { title: "Shipping & Delivery", description: MARKET.id === "us" ? "Where we ship, shipping charges and delivery times in the United States." : "Delivery areas, fees and times across Ghana." };

const EXAMPLES = ["East Legon", "Madina", "Tema", "Kasoa", "Cape Coast", "Kumasi", "Tamale", "Bolgatanga"];

function examples() {
  return EXAMPLES.map((name) => {
    const p = GHANA_PLACES.find((x) => x.place === name)!;
    return { name, region: p.region, ...quoteFor({ place: p.place, city: p.city, region: p.region }) };
  });
}

function GhanaShipping() {
  return (
    <PolicyPage
      title="Shipping & Delivery"
      updated={SITE.policiesUpdated}
      keyPoints={[
        "We deliver to all 16 regions of Ghana.",
        "The delivery fee depends on distance, like a ride fare. You see it before you pay.",
        "Most orders in and around Accra arrive in 1–2 days.",
        "Please give a correct address and phone number so the rider can find you.",
      ]}
      intro={
        <>
          <p>{SITE.legalName} delivers to all {GHANA_REGIONS.length} regions of Ghana. This policy explains how long orders take to process and deliver, what delivery costs, and what to do if something goes wrong. You will always see your delivery fee and expected arrival date before you pay.</p>
        </>
      }
      sections={[
        { id: "processing", title: "Order Processing Time", body: <p>Orders are prepared within 1 working day of being placed (Monday to Saturday, excluding public holidays). Orders placed on Sundays or public holidays are prepared the next working day. You will see each step on your order page as it happens.</p> },
        { id: "fees", title: "Delivery Rates and Estimates", body: (
          <>
            <p>Delivery is priced by distance, the way a ride fare is. Your fee is worked out at checkout from where your order is going, measured from our dispatch point in {DELIVERY_ORIGIN.label}:</p>
            <ul>
              <li><Pending note="courier rates">{formatMoney(DELIVERY_RATE.basePesewas)} base fee, plus {formatMoney(DELIVERY_RATE.perKmCityPesewas)} per km for the first {DELIVERY_RATE.cityKm} km and {formatMoney(DELIVERY_RATE.perKmLongPesewas)} per km after that;</Pending></li>
              <li>never less than {formatMoney(DELIVERY_RATE.minPesewas)} and never more than {formatMoney(DELIVERY_RATE.maxPesewas)}, rounded up to a whole cedi.</li>
            </ul>
            <p>Some examples:</p>
            <div className="overflow-x-auto rounded-lg border border-line">
              <table className="w-full min-w-[26rem] text-left text-sm">
                <caption className="sr-only">Example delivery fees and times</caption>
                <thead className="bg-canvas text-navy">
                  <tr><th scope="col" className="p-3">Delivering to</th><th scope="col" className="p-3">About</th><th scope="col" className="p-3">Fee</th><th scope="col" className="p-3">Arrives in</th></tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {examples().map((e) => (
                    <tr key={e.name}>
                      <th scope="row" className="p-3 font-semibold">{e.name}<span className="block text-xs font-normal text-muted">{e.region}</span></th>
                      <td className="p-3 whitespace-nowrap">{e.km} km</td>
                      <td className="p-3 whitespace-nowrap">{formatMoney(e.feePesewas)}</td>
                      <td className="p-3 whitespace-nowrap">{e.days[0]}–{e.days[1]} days</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>Times are in working days. Your exact fee and arrival date are shown in your cart and at checkout before you pay.</p>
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
        { id: "missed", title: "Missed Deliveries", body: (
          <>
            <p>A delivery can be missed if the address or phone number on the order is wrong or incomplete, if no one is available to receive it, or if the rider cannot reach you by phone.</p>
            <ul>
              <li>Please check your address, landmark and phone number before placing your order. If you notice a mistake, <Link href="/contact">contact us</Link> straight away and we will update it before dispatch.</li>
              <li>If the rider cannot find you or reach you, we will call or message to confirm the details and arrange a new delivery time.</li>
              <li><Pending note="missed-delivery rule">If a second attempt also fails, or we cannot reach you within 3 days, the order is returned to us and refunded, minus the delivery fee. A new delivery to a corrected address is charged at the usual rate for that address.</Pending></li>
            </ul>
          </>
        ) },
        { id: "pod", title: "Pay on Delivery", body: <p>Choose &quot;Pay on delivery&quot; at checkout and pay the rider in cash or by Mobile Money when your order arrives. Please check your items before paying.</p> },
        { id: "status", title: "How Do I Check the Status of My Order?", body: <p>Open <Link href="/track">My orders</Link> to follow your order from confirmation to delivery. If you cannot find your order or have a question about it, contact us with your order number.</p> },
        { id: "damage", title: "Damaged or Missing Items", body: <p>Please check your order when it arrives. If anything is damaged, missing or wrong, tell us within <Pending note="reporting window">48 hours</Pending> and we will put it right. See <Link href="/returns">Returns &amp; Refunds</Link>.</p> },
      ]}
    />
  );
}

/** United States shipping policy: all 50 states and DC. Rates come from the checkout once carriers are set. */
function UsShipping() {
  return (
    <PolicyPage
      title="Shipping & Delivery"
      updated={SITE.policiesUpdated}
      keyPoints={[
        "We ship to all 50 states and Washington, D.C.",
        "Your shipping charge and estimated delivery date are shown at checkout before you pay.",
        "You get a tracking number by email when your order ships.",
        "Lost or damaged in transit? We replace it or refund you.",
      ]}
      intro={<p>{SITE.legalName} is an online store based in {SITE.area}. We sell online and ship to customers across the United States.</p>}
      sections={[
        { id: "where", title: "Where We Ship", body: <p>We ship to addresses in all 50 states and Washington, D.C. We do not currently ship to US territories, military (APO/FPO/DPO) addresses or outside the United States.</p> },
        { id: "cost", title: "Shipping Charges", body: <p>Shipping charges depend on the size and weight of your order and where it is going. The exact charge is shown at checkout before you pay, and is listed on your order confirmation.</p> },
        { id: "processing", title: "Processing and Delivery Times", body: <p>We process orders Monday to Saturday. Your estimated delivery date is shown at checkout. Delivery times are estimates from the carrier and can be affected by weather, holidays and carrier delays; we will keep you informed if your order is delayed.</p> },
        { id: "tracking", title: "Tracking Your Order", body: <p>When your order ships, we email you a tracking number. You can also see your order status in <Link href="/track">My orders</Link>.</p> },
        { id: "address", title: "Shipping Address", body: <p>Please check your shipping address carefully at checkout. If you notice a mistake, contact us as soon as possible; we can change the address until your order ships. Orders returned to us because of an incorrect address can be reshipped at your cost or refunded, less the original shipping charge.</p> },
        { id: "issues", title: "Lost, Late or Damaged Packages", body: <p>If tracking shows your order as delivered but you cannot find it, please check with neighbors and your building&apos;s mail area, then contact us within 7 days. If a package is lost in transit or arrives damaged, we will send a replacement or refund you in full. See our <Link href="/returns">Returns &amp; Refunds</Link> policy for details.</p> },
        { id: "tax", title: "Sales Tax", body: <p>Orders shipped to New York addresses are charged New York State and local sales tax at the rate for the delivery address. We do not currently collect sales tax on orders shipped to other states.</p> },
        { id: "contact", title: "Questions", body: <p>Email <a href={`mailto:${SITE.email}`}>{SITE.email}</a> or call <a href={`tel:${SITE.phone.tel}`}>{SITE.phone.display}</a>, {SITE.hours}.</p> },
      ]}
    />
  );
}

export default function ShippingPage() {
  return MARKET.id === "us" ? <UsShipping /> : <GhanaShipping />;
}

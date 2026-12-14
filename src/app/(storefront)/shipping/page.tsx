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
import { US_SHIPPING, US_TV_SHIPPING_ZONES, US_WARRANTY } from "@/config/us-policies";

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
      summary="Where we ship, what shipping costs and how long delivery takes."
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

/** United States shipping policy for the ESPR line. Rates and times come from src/config/us-policies.ts. */
function UsShipping() {
  const s = US_SHIPPING;
  const zones = US_TV_SHIPPING_ZONES;
  const tvParcelFrom = zones[0].parcelCents, tvParcelTo = zones[3].parcelCents;
  const tvFreightFrom = zones[0].freightCents, tvFreightTo = zones[3].freightCents;
  const rows = [
    { what: "Audio, TV accessories and charging", how: "USPS, UPS or FedEx Ground", cost: `Free when these items total ${formatMoney(s.freeOverCents)} or more; otherwise ${formatMoney(s.flatRateCents)}`, days: s.smallItemDays },
    { what: `TVs up to ${s.tvParcelMaxInches} inches`, how: "UPS or FedEx Ground, signature required", cost: `${formatMoney(tvParcelFrom)}–${formatMoney(tvParcelTo)} per TV by zone (below)`, days: s.tvParcelDays },
    { what: `TVs larger than ${s.tvParcelMaxInches} inches`, how: "Curbside freight delivery by appointment", cost: `${formatMoney(tvFreightFrom)}–${formatMoney(tvFreightTo)} per TV by zone (below)`, days: s.tvFreightDays },
  ];
  return (
    <PolicyPage
      title="Shipping & Delivery"
      summary="Where we ship, what shipping costs and how long delivery takes."
      updated={SITE.policiesUpdated}
      keyPoints={[
        `Audio, TV accessories and charging ship free when they total ${formatMoney(s.freeOverCents)} or more.`,
        `TV shipping is charged per TV by delivery zone: ${formatMoney(tvParcelFrom)}–${formatMoney(tvParcelTo)} up to ${s.tvParcelMaxInches} inches, ${formatMoney(tvFreightFrom)}–${formatMoney(tvFreightTo)} for larger TVs.`,
        "We ship from our US warehouse. You get a tracking number by email when your order ships.",
        "TVs ship to the 48 contiguous states; other items ship to all 50 states and Washington, D.C.",
      ]}
      intro={<p>{SITE.legalName} sells ESPR electronics online and ships them from a fulfillment warehouse in the United States. This policy explains where we ship, what shipping costs and how long it takes.</p>}
      sections={[
        { id: "cost", title: "Shipping Charges and Times", body: (
          <>
            <div className="overflow-x-auto rounded-lg border border-line">
              <table className="w-full min-w-[30rem] text-left text-sm">
                <caption className="sr-only">Shipping charges and delivery times</caption>
                <thead className="bg-canvas text-navy">
                  <tr><th scope="col" className="p-3">Item</th><th scope="col" className="p-3">Ships by</th><th scope="col" className="p-3">Cost</th><th scope="col" className="p-3">Arrives in</th></tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.map((r) => (
                    <tr key={r.what}>
                      <th scope="row" className="p-3 font-semibold">{r.what}</th>
                      <td className="p-3">{r.how}</td>
                      <td className="p-3">{r.cost}</td>
                      <td className="p-3 whitespace-nowrap">{r.days[0]}–{r.days[1]} business days</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-6 space-y-3">
            <h3 id="tv-zones">TV Shipping by Zone</h3>
            <p>TV shipping is charged per TV and depends on how far the delivery address is from our East Coast warehouse.</p>
            <div className="overflow-x-auto rounded-lg border border-line">
              <table className="w-full min-w-[30rem] text-left text-sm">
                <caption className="sr-only">TV shipping charge per TV by delivery zone</caption>
                <thead className="bg-canvas text-navy">
                  <tr><th scope="col" className="p-3">Zone</th><th scope="col" className="p-3">States</th><th scope="col" className="p-3 whitespace-nowrap">Up to {s.tvParcelMaxInches}&Prime;</th><th scope="col" className="p-3 whitespace-nowrap">Larger TVs</th></tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {zones.map((z) => (
                    <tr key={z.id}>
                      <th scope="row" className="p-3 font-semibold">{z.name}</th>
                      <td className="p-3">{z.states.join(", ")}</td>
                      <td className="p-3 whitespace-nowrap">{formatMoney(z.parcelCents)}</td>
                      <td className="p-3 whitespace-nowrap">{formatMoney(z.freightCents)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </div>
            <p className="mt-3">Times are counted from when your order ships and are estimates from the carrier. Weather, holidays and carrier delays can affect them; we will keep you informed if your order is delayed. Your shipping charge is shown at checkout before you pay.</p>
          </>
        ) },
        { id: "where", title: "Where We Ship", body: (
          <ul>
            <li>Audio, TV accessories and charging products: all 50 states and Washington, D.C., including PO boxes.</li>
            <li>TVs: the 48 contiguous states and Washington, D.C., to a street address. We cannot currently ship TVs to Alaska, Hawaii or PO boxes.</li>
            <li>We do not currently ship to US territories, military (APO/FPO/DPO) addresses or outside the United States.</li>
          </ul>
        ) },
        { id: "processing", title: "Order Processing", body: <p>Orders are processed Monday to Saturday, usually within {s.processingDays} business day. Orders placed on Sundays or holidays are processed the next business day. The delivery dates shown at checkout and on your order page include this processing day.</p> },
        { id: "freight", title: "Large TV Freight Delivery", body: (
          <>
            <p>The carrier will call or text to book a delivery appointment. Freight delivery is to the curb or the ground floor entrance; it does not include carrying the TV inside, unpacking or setup.</p>
            <p>Please inspect the box before you sign. If it is visibly damaged, write &quot;damaged&quot; on the delivery receipt, take photos and contact us within {US_WARRANTY.deadOnArrivalHours} hours.</p>
          </>
        ) },
        { id: "batteries", title: "Products with Batteries", body: <p>Headphones, earbuds, speakers and power banks contain lithium-ion batteries and ship by ground only. Express air shipping is not available for these items.</p> },
        { id: "tracking", title: "Tracking Your Order", body: <p>When your order ships, we email you a tracking number. You can also see your order status in <Link href="/track">My orders</Link>.</p> },
        { id: "address", title: "Shipping Address", body: <p>Please check your shipping address carefully at checkout. If you notice a mistake, contact us as soon as possible; we can change the address until your order ships. Orders returned to us because of an incorrect address can be reshipped at your cost or refunded, less any shipping charge.</p> },
        { id: "issues", title: "Lost, Late or Damaged Packages", body: <p>If tracking shows your order as delivered but you cannot find it, please check with neighbors and your building&apos;s mail area, then contact us within 7 days. If a package is lost in transit or arrives damaged, we will send a replacement or refund you in full. See our <Link href="/returns">Returns &amp; Refunds</Link> and <Link href="/warranty">Warranty</Link> pages.</p> },
        { id: "tax", title: "Sales Tax", body: <p>Orders shipped to New York addresses are charged New York State and local sales tax, calculated at checkout from the delivery address. We do not currently collect sales tax on orders shipped to other states. TVs shipped to California include the state&apos;s electronic waste recycling fee, shown at checkout.</p> },
        { id: "contact", title: "Questions", body: <p>Email <a href={`mailto:${SITE.email}`}>{SITE.email}</a> or call <a href={`tel:${SITE.phone.tel}`}>{SITE.phone.display}</a>, {SITE.hours}.</p> },
      ]}
    />
  );
}

export default function ShippingPage() {
  return MARKET.id === "us" ? <UsShipping /> : <GhanaShipping />;
}

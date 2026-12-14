import type { Metadata } from "next";
import Link from "next/link";
import { PolicyPage } from "@/components/shared/policy-page";
import { SITE, whatsappUrl } from "@/config/site";
import { MARKET } from "@/config/market";
import { US_CANCELLATION, US_RETURNS, US_WARRANTY } from "@/config/us-policies";

export const metadata: Metadata = { title: "Returns & Refunds", description: "How to return an item and get your money back." };

function GhanaReturns() {
  return (
    <PolicyPage
      title="Returns & Refunds"
      summary="How to return an item, get a refund or exchange an item when something isn't right with your order."
      updated={SITE.policiesUpdated}
      keyPoints={[
        "Changed your mind? Ask for a return within 7 days of delivery.",
        "Item damaged or wrong? Tell us within 48 hours and we will fix it at no cost to you.",
        "Your money goes back the way you paid, within 5 working days.",
        "You can cancel any order before it leaves for delivery.",
      ]}
      intro={
        <>
          <p>We have a 7-day return policy, which means you have 7 days after receiving your item to request a return.</p>
          <p>To be eligible for a return, your item must be in the same condition you received it: unworn or unused, with tags, and in its original packaging. You will also need your order number or receipt as proof of purchase.</p>
          <p>To start a return, <a href={whatsappUrl(`Hello ${SITE.shortName}, I would like to return an item. My order number is `)} target="_blank" rel="noopener noreferrer">message us on WhatsApp</a> or email <a href={`mailto:${SITE.email}`}>{SITE.email}</a> with your order number. If your return is accepted, we will tell you how and where to send your package, or arrange collection. Items sent back without first requesting a return will not be accepted.</p>
        </>
      }
      sections={[
        { id: "damages", title: "Damages and Issues", body: <p>Please inspect your order when it arrives and contact us within 48 hours if the item is defective, damaged or if you received the wrong item, so that we can look into it and put it right. A photo helps us resolve it quickly. We cover the cost of collecting the item and of the replacement or refund, including delivery.</p> },
        { id: "exceptions", title: "Exceptions / Non-returnable Items", body: (
          <>
            <p>For hygiene and safety reasons, certain items cannot be returned unless they arrive damaged or incorrect:</p>
            <ul>
              <li>perishable goods, such as fresh food and opened groceries;</li>
              <li>opened beauty and personal care products, including cosmetics and fragrances;</li>
              <li>underwear and swimwear;</li>
              <li>sale items and gift cards.</li>
            </ul>
            <p>Please get in touch if you have questions or concerns about your specific item.</p>
          </>
        ) },
        { id: "exchanges", title: "Exchanges", body: <p>The fastest way to get what you want is to return the item you have and, once the return is accepted, make a separate order for the new item.</p> },
        { id: "cancellations", title: "Cancellations", body: <p>You can cancel an order from <Link href="/track">My orders</Link> at any time before it is out for delivery. If you have already paid, we refund you in full.</p> },
        { id: "refunds", title: "Refunds", body: (
          <>
            <p>We will notify you once we have received and inspected your return, and let you know whether the refund was approved. If approved, you will be refunded automatically to your original payment method (Mobile Money or card; pay-on-delivery orders are refunded by Mobile Money) within 5 working days. Please remember it can take some time for your bank or card issuer to process and post the refund.</p>
            <p>Return delivery for change-of-mind returns is paid by you. If more than 10 working days have passed since we approved your return, please contact us.</p>
          </>
        ) },
      ]}
    />
  );
}

/** United States returns policy for ESPR electronics. Terms come from src/config/us-policies.ts. */
function UsReturns() {
  const r = US_RETURNS;
  return (
    <PolicyPage
      title="Returns & Refunds"
      summary="How to return an ESPR product, get a refund or exchange an item when something isn't right with your order."
      updated={SITE.policiesUpdated}
      keyPoints={[
        `Start a return within ${r.days} days of delivery.`,
        `Unopened items get a full refund. Opened TVs that work are refunded less a ${r.tvRestockingPercent}% restocking fee.`,
        `Damaged, defective or wrong item? Tell us within ${r.problemReportDays} days (${US_WARRANTY.deadOnArrivalHours} hours for a TV that arrives damaged) and we put it right at no cost to you.`,
        US_CANCELLATION.text,
        "Approved refunds go back to your original payment method within 5 business days.",
      ]}
      sections={[
        { id: "eligibility", title: "Return Eligibility", body: (
          <>
            <p>You may request a return within <strong>{r.days} days</strong> of the date your order is delivered, subject to the conditions in this policy.</p>
            <ul>
              <li><strong>Return window:</strong> {r.days} days from delivery.</li>
              <li><strong>Condition:</strong> unopened, or opened and returned complete in the original box (see Return Conditions).</li>
              <li><strong>Proof of purchase:</strong> your order number.</li>
            </ul>
          </>
        ) },
        { id: "conditions", title: "Return Conditions", body: (
          <ul>
            <li><strong>Unopened items</strong> in their sealed original box receive a full refund of the item price.</li>
            <li><strong>Opened items</strong> must be undamaged and returned in the original box with all accessories, remote, stand, cables, manuals and packing materials.</li>
            <li><strong>Opened TVs</strong> that are not defective are refunded less a {r.tvRestockingPercent}% restocking fee. No restocking fee applies to audio, accessories or charging products, or to any item that is defective or that we sent in error.</li>
            <li>Items with damage that happened after delivery (such as a cracked screen), missing parts or signs of misuse cannot be accepted as a change-of-mind return.</li>
          </ul>
        ) },
        { id: "request", title: "How to Request a Return", body: (
          <>
            <ol>
              <li>Find your order number in your order confirmation email or in <Link href="/track">My orders</Link>.</li>
              <li>Email <a href={`mailto:${SITE.email}`}>{SITE.email}</a> or <a href={whatsappUrl(`Hello ${SITE.shortName}, I would like to return an item. My order number is `)} target="_blank" rel="noopener noreferrer">message us on WhatsApp</a> with your order number and the item you want to return.</li>
              <li>If your return is accepted, we send you instructions and a return label or, for large TVs, arrange a freight pickup.</li>
            </ol>
            <p>Please contact us before sending anything back. Items returned without an accepted return request cannot be accepted.</p>
          </>
        ) },
        { id: "damaged", title: "Damaged, Defective or Wrong Items", body: (
          <>
            <p>Please inspect your order when it arrives. If an item is damaged, does not work or is not what you ordered, contact us within <strong>{r.problemReportDays} days</strong> of delivery, or within <strong>{US_WARRANTY.deadOnArrivalHours} hours</strong> for a TV that arrives damaged or not working. Photos help us resolve it quickly.</p>
            <p>We will send a prepaid label or arrange a pickup, then replace the item or refund you in full, including any shipping charge. After that period, defects are covered by the <Link href="/warranty">ESPR {US_WARRANTY.years}-year limited warranty</Link>.</p>
          </>
        ) },
        { id: "non-returnable", title: "Non-returnable Items", body: <p>Items marked &quot;final sale&quot; and gift cards cannot be returned unless they arrive damaged, defective or incorrect. For hygiene reasons, earbuds can only be returned unopened unless they are defective.</p> },
        { id: "refunds", title: "Refunds", body: (
          <>
            <p>We will let you know once we have received and inspected your return, and whether your refund is approved. Approved refunds go back to your original payment method within <strong>5 business days</strong>. Your bank or card issuer may take a few more days to post it.</p>
            <p>Sales tax is refunded with the item. If more than 10 business days have passed since we approved your return and you have not received your refund, please contact us.</p>
          </>
        ) },
        { id: "exchanges", title: "Exchanges", body: <p>The fastest way to get a different model or size is to return the item you have and, once the return is accepted, place a new order.</p> },
        { id: "cancellations", title: "Order Cancellations", body: <p>{US_CANCELLATION.text} Open the order in <Link href="/track">My orders</Link> and choose Cancel order; if you have already paid, the full amount is refunded to your original payment method. Once an order has shipped, return it under this policy instead.</p> },
        { id: "return-shipping", title: "Return Shipping", body: (
          <ul>
            <li><strong>Change of mind:</strong> return shipping is paid by you (we can provide a discounted label), and the original shipping charge is not refunded.</li>
            <li><strong>Damaged, defective or wrong items:</strong> we pay for return shipping with a prepaid label or pickup.</li>
          </ul>
        ) },
        { id: "rights", title: "Your Consumer Rights", body: <p>This policy does not limit any rights you have under applicable consumer protection law. Product defects are also covered by the <Link href="/warranty">ESPR Limited Warranty</Link>, and our <Link href="/terms">Terms &amp; Conditions</Link> apply to every order.</p> },
        { id: "contact", title: "Contact Us", body: <p>{SITE.legalName}, {SITE.area}. Email <a href={`mailto:${SITE.email}`}>{SITE.email}</a> or call <a href={`tel:${SITE.phone.tel}`}>{SITE.phone.display}</a>, {SITE.hours}. You can also use our <Link href="/contact">Contact Us</Link> page.</p> },
      ]}
    />
  );
}

export default function ReturnsPage() {
  return MARKET.id === "us" ? <UsReturns /> : <GhanaReturns />;
}

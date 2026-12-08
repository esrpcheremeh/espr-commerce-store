import type { Metadata } from "next";
import Link from "next/link";
import { PolicyPage } from "@/components/shared/policy-page";
import { SITE, whatsappUrl } from "@/config/site";
import { MARKET } from "@/config/market";

export const metadata: Metadata = { title: "Returns & Refunds", description: "How to return an item and get your money back." };

function GhanaReturns() {
  return (
    <PolicyPage
      title="Returns & Refunds"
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

/** United States returns policy. The 30-day window is the US norm and the default until the owner sets another. */
function UsReturns() {
  return (
    <PolicyPage
      title="Returns & Refunds"
      updated={SITE.policiesUpdated}
      keyPoints={[
        "Changed your mind? Start a return within 30 days of delivery.",
        "Item damaged, defective or wrong? Tell us within 7 days and we will fix it at no cost to you.",
        "Refunds go back to your original payment method within 5 business days of approval.",
        "You can cancel any order before it ships.",
      ]}
      intro={
        <>
          <p>You have 30 days after your order is delivered to request a return.</p>
          <p>To be eligible, your item must be in the same condition you received it: unworn or unused, with tags attached, and in its original packaging. You will also need your order number as proof of purchase.</p>
          <p>To start a return, email <a href={`mailto:${SITE.email}`}>{SITE.email}</a> or <a href={whatsappUrl(`Hello ${SITE.shortName}, I would like to return an item. My order number is `)} target="_blank" rel="noopener noreferrer">message us on WhatsApp</a> with your order number. If your return is accepted, we will send you instructions and a return address. Items sent back without first requesting a return will not be accepted.</p>
        </>
      }
      sections={[
        { id: "damages", title: "Damaged, Defective or Wrong Items", body: <p>Please inspect your order when it arrives and contact us within 7 days of delivery if an item is damaged, defective or not what you ordered. A photo helps us resolve it quickly. We will send a prepaid return label and replace the item or refund you in full, including the original shipping charge.</p> },
        { id: "exceptions", title: "Non-returnable Items", body: (
          <>
            <p>For hygiene and safety reasons, the following cannot be returned unless they arrive damaged, defective or incorrect:</p>
            <ul>
              <li>underwear, socks and swimwear;</li>
              <li>opened personal care products;</li>
              <li>auto parts that have been installed or used;</li>
              <li>items marked &quot;final sale&quot; and gift cards.</li>
            </ul>
            <p>Please get in touch if you have questions about a specific item.</p>
          </>
        ) },
        { id: "exchanges", title: "Exchanges", body: <p>The fastest way to get a different size or color is to return the item you have and, once the return is accepted, place a new order.</p> },
        { id: "cancellations", title: "Cancellations", body: <p>You can cancel an order at any time before it ships by contacting us with your order number. If you have already paid, we refund you in full.</p> },
        { id: "refunds", title: "Refunds", body: (
          <>
            <p>We will let you know once we have received and inspected your return, and whether the refund is approved. Approved refunds go back to your original payment method within 5 business days. Your bank or card issuer may take a few more days to post it.</p>
            <p>For change-of-mind returns, return shipping is paid by you, and the original shipping charge is not refunded. Sales tax is refunded with the item. If more than 10 business days have passed since we approved your return, please contact us.</p>
          </>
        ) },
      ]}
    />
  );
}

export default function ReturnsPage() {
  return MARKET.id === "us" ? <UsReturns /> : <GhanaReturns />;
}

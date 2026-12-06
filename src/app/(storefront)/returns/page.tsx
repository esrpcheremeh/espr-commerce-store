import type { Metadata } from "next";
import Link from "next/link";
import { Pending } from "@/components/shared/pending-approval";
import { PolicyPage } from "@/components/shared/policy-page";
import { SITE } from "@/config/site";

export const metadata: Metadata = { title: "Returns & Refunds", description: "How to return an item and get your money back." };

export default function ReturnsPage() {
  return (
    <PolicyPage
      title="Returns & Refunds"
      updated={SITE.policiesUpdated}
      summary={<p>Changed your mind? Return most items within <Pending note="returns window (also shown on the home page)">7 days</Pending> of delivery for a full refund. If something arrives damaged or wrong, we fix it at no cost to you.</p>}
      sections={[
        { id: "change", title: "Changed your mind", body: (
          <ul>
            <li>Return unused items in their original packaging within <Pending note="returns window">7 days</Pending> of delivery.</li>
            <li><Pending note="who pays return delivery for change-of-mind returns">Return delivery for change-of-mind returns is paid by you.</Pending></li>
          </ul>
        ) },
        { id: "faulty", title: "Damaged, faulty or wrong items", body: <p>Tell us within <Pending note="reporting window">48 hours</Pending> of delivery, with a photo if you can. We will collect the item and send a replacement or give you a full refund, including delivery. Faults that appear later are covered by the manufacturer&apos;s warranty where one applies.</p> },
        { id: "exceptions", title: "Items we can't take back", body: (
          <>
            <p>For hygiene and safety, we cannot accept returns of these unless they are faulty or wrong:</p>
            <ul>
              <li><Pending note="non-returnable items list">opened beauty and personal care products;</Pending></li>
              <li><Pending note="non-returnable items list">fresh food and opened groceries;</Pending></li>
              <li><Pending note="non-returnable items list">underwear and swimwear.</Pending></li>
            </ul>
          </>
        ) },
        { id: "how", title: "How to return an item", body: (
          <ol className="ml-5 list-decimal space-y-1.5">
            <li>Find your order on <Link href="/track">My orders</Link> and note the order number.</li>
            <li><Link href="/contact">Contact us</Link> with the order number and the item you want to return.</li>
            <li>We arrange collection or tell you where to drop it off.</li>
          </ol>
        ) },
        { id: "refunds", title: "Refunds", body: (
          <ul>
            <li>We refund to the way you paid: Mobile Money, card, or Mobile Money for pay-on-delivery orders.</li>
            <li>Refunds are sent within <Pending note="refund timeline">5 working days</Pending> of us receiving the item. Card refunds can take a few more days to show, depending on your bank.</li>
            <li>If you cancel before your order is out for delivery, you get a full refund straight away.</li>
          </ul>
        ) },
      ]}
    />
  );
}

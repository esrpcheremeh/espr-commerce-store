import type { Metadata } from "next";
import Link from "next/link";
import { PolicyPage, StoreContact } from "@/components/shared/policy-page";
import { SITE } from "@/config/site";

export const metadata: Metadata = { title: "Contact", description: `How to reach ${SITE.name}.` };

export default function ContactPage() {
  return (
    <PolicyPage
      title="Contact"
      updated={SITE.policiesUpdated}
      intro={<p>The quickest way to check on an order is your order page: every step is shown there as it happens. For anything else, we are happy to help.</p>}
      sections={[
        { id: "orders", title: "About an order", body: <p>Open <Link href="/track">My orders</Link> to follow your order, see your receipt or cancel before it is out for delivery. Have your order number ready if you contact us.</p> },
        { id: "reach", title: "Reach us", body: (
          <>
            <StoreContact />
            <p>WhatsApp: <a href={SITE.phone.whatsapp}>chat with us</a>. Hours: {SITE.hours}.</p>
          </>
        ) },
        { id: "help", title: "Help topics", body: <p>Answers about delivery, payment and returns are in our <Link href="/help">Help centre</Link>, <Link href="/shipping">Shipping &amp; Delivery</Link> and <Link href="/returns">Returns &amp; Refunds</Link> pages.</p> },
      ]}
    />
  );
}

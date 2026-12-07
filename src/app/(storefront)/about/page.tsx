import type { Metadata } from "next";
import Link from "next/link";
import { Pending } from "@/components/shared/pending-approval";
import { PolicyPage, StoreContact } from "@/components/shared/policy-page";
import { GHANA_REGIONS } from "@/config/locale";
import { SITE } from "@/config/site";

export const metadata: Metadata = { title: "About Us", description: SITE.description };

export default function AboutPage() {
  return (
    <PolicyPage
      title="About Us"
      updated={SITE.policiesUpdated}
      intro={<p>{SITE.name} makes it easy to buy quality everyday products online and have them delivered to your door, anywhere in Ghana.</p>}
      sections={[
        { id: "what", title: "What we do", body: <p>We bring together electronics, home and living, fashion, beauty and groceries in one simple store. Shop on your phone or computer, pay the way that suits you, and follow your order until it reaches you.</p> },
        { id: "promise", title: "Our promise", body: (
          <ul>
            <li><strong>Clear prices:</strong> the price you see, plus a delivery fee shown before you pay.</li>
            <li><strong>Pay your way:</strong> Mobile Money, card or pay on delivery.</li>
            <li><strong>Delivery across Ghana:</strong> all {GHANA_REGIONS.length} regions, with every step shown on your order page.</li>
            <li><strong>Easy returns:</strong> see our <Link href="/returns">Returns &amp; Refunds</Link> policy.</li>
          </ul>
        ) },
        { id: "story", title: "Our story", body: <p><Pending note="owner's story: founding, location, team">ESPR was started in Ghana to make online shopping simple, honest and reliable for everyone.</Pending></p> },
        { id: "contact", title: "Contact", body: <StoreContact /> },
      ]}
    />
  );
}

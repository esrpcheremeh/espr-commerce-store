import type { Metadata } from "next";
import Link from "next/link";
import { Pending } from "@/components/shared/pending-approval";
import { PolicyPage } from "@/components/shared/policy-page";
import { SITE } from "@/config/site";

export const metadata: Metadata = { title: "Terms & Conditions", description: `The terms for shopping with ${SITE.name}.` };

export default function TermsPage() {
  return (
    <PolicyPage
      title="Terms & Conditions"
      updated={SITE.policiesUpdated}
      summary={<p>These terms explain how ordering, payment, delivery and returns work when you shop with us. By placing an order you agree to them. Prices are in Ghana cedis (GHS).</p>}
      sections={[
        { id: "about", title: "About these terms", body: <p>These terms apply to every order placed on {SITE.name}. <Pending note="registered business name and address">ESPR Commerce Store is operated by [registered business name], [business address], Ghana.</Pending></p> },
        { id: "account", title: "Your account", body: <p>You can shop with or without an account. If you create one, keep your password private and let us know if you think someone else has used your account. Please give accurate contact and delivery details so we can reach you.</p> },
        { id: "products", title: "Products and prices", body: (
          <ul>
            <li>We describe and photograph products as accurately as we can. Colours may look slightly different on screen.</li>
            <li>All prices are in Ghana cedis (GHS) and <Pending note="VAT and levies treatment">include VAT and applicable levies</Pending>. Delivery is shown separately before you pay.</li>
            <li>If a price is clearly wrong, we will contact you before sending your order, and you can cancel for a full refund.</li>
          </ul>
        ) },
        { id: "orders", title: "Placing an order", body: <p>When you place an order, you will see a confirmation with your order number. We may cancel an order if an item is out of stock, the price was wrong or we cannot deliver to your address. If that happens, we will tell you and refund anything you paid in full.</p> },
        { id: "payment", title: "Payment", body: <p>You can pay by Mobile Money (MTN, Telecel, AirtelTigo), card or on delivery. Online payments are processed securely by our payment partner. For pay on delivery, please have the exact amount ready in cash or Mobile Money.</p> },
        { id: "delivery", title: "Delivery", body: <p>Delivery fees, areas and times are explained on our <Link href="/shipping">Shipping &amp; Delivery</Link> page. Ownership of the goods passes to you when they are delivered.</p> },
        { id: "cancel", title: "Cancelling an order", body: <p>You can cancel from your order page until it is out for delivery. If you have already paid, we refund you in full to the way you paid.</p> },
        { id: "returns", title: "Returns and refunds", body: <p>See our <Link href="/returns">Returns &amp; Refunds</Link> page. Nothing in these terms affects your rights under Ghanaian consumer law.</p> },
        { id: "liability", title: "Our responsibility to you", body: <p><Pending note="liability limitation wording (legal review)">If something goes wrong with an order, our responsibility is limited to the value of that order, except where the law does not allow this to be limited.</Pending> We are not responsible for delays caused by events outside our control, such as severe weather or road closures; we will keep you informed.</p> },
        { id: "law", title: "Governing law", body: <p>These terms are governed by the laws of the Republic of Ghana. If you have a complaint, please <Link href="/contact">contact us</Link> first so we can put it right.</p> },
        { id: "changes", title: "Changes to these terms", body: <p>We may update these terms from time to time. The version on this page when you place an order applies to that order.</p> },
      ]}
    />
  );
}

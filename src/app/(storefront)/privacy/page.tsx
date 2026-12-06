import type { Metadata } from "next";
import Link from "next/link";
import { Pending } from "@/components/shared/pending-approval";
import { PolicyPage } from "@/components/shared/policy-page";
import { SITE } from "@/config/site";

export const metadata: Metadata = { title: "Privacy Policy", description: `How ${SITE.name} collects, uses and protects your personal information.` };

export default function PrivacyPage() {
  return (
    <PolicyPage
      title="Privacy Policy"
      updated={SITE.policiesUpdated}
      summary={<p>We only ask for what we need to deliver your order: your name, phone number and delivery address. We never sell your information, and we never see your card details. You can ask us to see, correct or delete your information at any time.</p>}
      sections={[
        { id: "who", title: "Who we are", body: <p>{SITE.name} (&quot;ESPR&quot;, &quot;we&quot;) is an online store selling everyday products for delivery across Ghana. We are responsible for the personal information described here, in line with Ghana&apos;s Data Protection Act, 2012 (Act 843). <Pending note="DPC registration number and legal business name">Our registration with the Data Protection Commission: [registration number].</Pending></p> },
        { id: "collect", title: "What we collect", body: (
          <ul>
            <li><strong>Order details:</strong> your name, phone number, delivery address, optional GhanaPost GPS address and the items you buy.</li>
            <li><strong>Account details:</strong> your email address and password if you create an account (passwords are stored securely and we cannot read them).</li>
            <li><strong>Payment details:</strong> the payment method and reference. Card and Mobile Money payments are handled by our payment partner; we never see or store your card number or PIN.</li>
            <li><strong>Your location:</strong> only if you tap &quot;Use my current location&quot;, to fill in your address.</li>
            <li><strong>On your device:</strong> your cart, saved items, delivery area and recent orders are kept in your browser so they are there when you come back.</li>
          </ul>
        ) },
        { id: "use", title: "How we use it", body: (
          <ul>
            <li>To process, deliver and support your orders, including calls or messages from our delivery team.</li>
            <li>To take payments and give refunds.</li>
            <li>To keep your account secure and prevent fraud.</li>
            <li>To meet our legal and tax obligations.</li>
            <li>To send offers only if you have agreed to receive them. You can stop them at any time.</li>
          </ul>
        ) },
        { id: "share", title: "Who we share it with", body: (
          <>
            <p>We share only what each partner needs to do their job:</p>
            <ul>
              <li>Delivery partners: your name, phone number and address.</li>
              <li><Pending note="confirm payment provider">Our payment partner (Paystack)</Pending>: what is needed to process your payment.</li>
              <li>Our hosting and database providers, who store information securely on our behalf.</li>
              <li>Address search: when you search for an address, the text you type (or your location, if you share it) is sent to OpenStreetMap to suggest addresses.</li>
              <li>Authorities, where the law requires it.</li>
            </ul>
            <p>We never sell your personal information.</p>
          </>
        ) },
        { id: "keep", title: "How long we keep it", body: <p>We keep order and payment records for <Pending note="retention period for tax and accounting records">six years</Pending> to meet tax and accounting rules. Account details are kept while your account is open. Information stored in your browser stays until you clear it.</p> },
        { id: "rights", title: "Your rights", body: (
          <>
            <p>You can ask us to:</p>
            <ul>
              <li>show you the personal information we hold about you;</li>
              <li>correct anything that is wrong;</li>
              <li>delete your information, unless we must keep it by law;</li>
              <li>stop using it for marketing.</li>
            </ul>
            <p>Contact us using the details on our <Link href="/contact">Contact page</Link>. We will reply within <Pending note="response time">30 days</Pending>. If you are not happy with our answer, you can complain to the Data Protection Commission of Ghana.</p>
          </>
        ) },
        { id: "security", title: "Keeping your information safe", body: <p>Your information is sent over encrypted connections and stored with access limited to the people who need it. No system is perfectly secure, so please keep your password private.</p> },
        { id: "changes", title: "Changes to this policy", body: <p>If we make important changes, we will update this page and the date at the top.</p> },
      ]}
    />
  );
}

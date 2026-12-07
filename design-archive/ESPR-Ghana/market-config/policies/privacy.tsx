import type { Metadata } from "next";
import Link from "next/link";
import { Pending } from "@/components/shared/pending-approval";
import { PolicyPage } from "@/components/shared/policy-page";
import { SITE } from "@/config/site";
import { CookieChoice } from "@/features/marketing/components/ad-tags";

export const metadata: Metadata = { title: "Privacy Policy", description: `How ${SITE.name} collects, uses and protects your personal information.` };

export default function PrivacyPage() {
  return (
    <PolicyPage
      title="Privacy Policy"
      updated={SITE.policiesUpdated}
      keyPoints={[
        "We only ask for what we need to deliver your order: your name, phone number and address.",
        "We never sell your information.",
        "We never see your card number or Mobile Money PIN.",
        "You can ask us to show, correct or delete your information at any time.",
      ]}
      intro={
        <>
          <p>{SITE.legalName} (&quot;{SITE.shortName}&quot;, &quot;we&quot;, &quot;us&quot; or &quot;our&quot;) runs this online store and website, including all related information, content, features, tools, products and services (together, the &quot;Services&quot;). This Privacy Policy explains how we collect, use and share your personal information when you visit or use the Services, place an order, or contact us.</p>
          <p>Please read it carefully. By using the Services, you confirm that you have read this Privacy Policy. If you do not agree with it, please do not use the Services.</p>
        </>
      }
      sections={[
        { id: "changes", title: "Changes to This Privacy Policy", body: <p>We may update this Privacy Policy from time to time, including to reflect changes in our practices or for legal or regulatory reasons. We will post the updated version on this page and change the &quot;Last updated&quot; date above.</p> },
        { id: "collect", title: "Personal Information We Collect", body: (
          <>
            <p>&quot;Personal information&quot; means information that identifies you or can reasonably be linked to you. Depending on how you use the Services, we may collect:</p>
            <h3>Information you give us directly</h3>
            <ul>
              <li><strong>Contact details:</strong> your name, phone number, delivery address, optional GhanaPost GPS address and email address.</li>
              <li><strong>Order information:</strong> the items you buy, prices, delivery details, payment method and order history.</li>
              <li><strong>Account information:</strong> your email address and password if you create an account. Passwords are stored securely and we cannot read them.</li>
              <li><strong>Customer support information:</strong> what you tell us when you call, message or email us.</li>
            </ul>
            <h3>Information collected automatically</h3>
            <ul>
              <li><strong>Device and usage information:</strong> such as your browser, device type, pages viewed and how you use the Services.</li>
              <li><strong>Information stored on your device:</strong> your cart, saved items, delivery area and recent orders are kept in your browser so they are there when you return.</li>
              <li><strong>Location:</strong> only if you choose &quot;Use my current location&quot; to fill in your delivery address.</li>
            </ul>
            <h3>Information from third parties</h3>
            <p>Our payment partner tells us whether a payment succeeded and gives us a reference. We never see or store your full card number or Mobile Money PIN.</p>
          </>
        ) },
        { id: "use", title: "How We Use Your Personal Information", body: (
          <ul>
            <li><strong>To provide the Services:</strong> processing and delivering orders, taking payments, arranging returns and refunds, and keeping you updated about your order.</li>
            <li><strong>To communicate with you:</strong> answering your questions and contacting you about your delivery.</li>
            <li><strong>Marketing:</strong> sending offers only where you have agreed to receive them. You can opt out at any time.</li>
            <li><strong>WhatsApp deals and reminders:</strong> if you join &quot;Get deals on WhatsApp&quot; or tick the WhatsApp box at checkout, we keep your phone number, your name if given, the date you agreed and, for checkout, the names of the items in your cart. We use them only to send you our offers and, if you leave checkout before ordering, a reminder. We send these messages ourselves, one by one. Reply STOP at any time and we will stop.</li>
            <li><strong>Security and fraud prevention:</strong> protecting your account, our customers and our business.</li>
            <li><strong>Legal obligations:</strong> meeting our tax, accounting and other legal requirements.</li>
          </ul>
        ) },
        { id: "disclose", title: "How We Disclose Personal Information", body: (
          <>
            <p>We share personal information only where needed, with:</p>
            <ul>
              <li><strong>Delivery partners:</strong> your name, phone number and address, so they can deliver your order.</li>
              <li><strong>Payment providers:</strong> the information needed to process your payment or refund.</li>
              <li><strong>Service providers:</strong> companies that host our website and store data securely on our behalf.</li>
              <li><strong>Maps and address search:</strong> our map and address suggestions come from OpenStreetMap. When you search for an address, the text you type (or your location, if you share it) is sent to OpenStreetMap to suggest addresses.</li>
              <li><strong>Authorities:</strong> where the law requires it, or to protect our rights or the safety of others.</li>
            </ul>
            <p>We do not sell your personal information.</p>
          </>
        ) },
        { id: "cookies", title: "Cookies and Advertising", body: (
          <>
            <p>Your cart, saved items and orders are kept in your browser so the site works. These are always on.</p>
            <p>Only if you say yes, we also use advertising cookies from Meta (Facebook and Instagram) and Google. They let us show you {SITE.shortName} offers on those sites after your visit, and tell us which ads work. They record the pages and products you looked at and what you bought; we never share your name, phone number or address with them.</p>
            <CookieChoice />
          </>
        ) },
        { id: "rights", title: "Your Rights", body: (
          <>
            <p>Under Ghana&apos;s Data Protection Act, 2012 (Act 843), you have the right to:</p>
            <ul>
              <li>ask for access to the personal information we hold about you;</li>
              <li>ask us to correct information that is inaccurate or incomplete;</li>
              <li>ask us to delete your information, unless we must keep it by law;</li>
              <li>object to, or ask us to stop, using your information for marketing.</li>
            </ul>
            <p>To make a request, <Link href="/contact">contact us</Link>. We may need to confirm your identity first. We aim to respond within 30 days.</p>
          </>
        ) },
        { id: "complaints", title: "Complaints", body: <p>If you have a complaint about how we handle your personal information, please contact us first. If you are not satisfied with our response, you can complain to the Data Protection Commission of Ghana. <Pending note="add the DPC registration number once issued">Our registration with the Data Protection Commission is in progress; we will publish our registration number here once it is issued.</Pending></p> },
        { id: "security", title: "Security and Retention of Your Information", body: <p>We protect your information with encrypted connections and by limiting access to the people who need it. No method of transmission or storage is completely secure, so please keep your password private. We keep order and payment records for six years to meet tax and accounting rules, account details while your account is open, and other information only as long as we need it for the purposes above.</p> },
      ]}
    />
  );
}

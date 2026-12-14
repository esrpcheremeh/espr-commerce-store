import type { Metadata } from "next";
import Link from "next/link";
import { PolicyPage } from "@/components/shared/policy-page";
import { SITE } from "@/config/site";
import { MARKET } from "@/config/market";
import { US_CA_EWASTE_FEE, US_CANCELLATION } from "@/config/us-policies";
import { formatMoney } from "@/lib/money/format";

export const metadata: Metadata = { title: "Terms & Conditions", description: `The terms for shopping with ${SITE.name}.` };

function GhanaTerms() {
  return (
    <PolicyPage
      title="Terms & Conditions"
      summary={`The terms that apply when you use this website or buy from ${SITE.legalName}.`}
      updated={SITE.policiesUpdated}
      keyPoints={[
        "Prices are in Ghana cedis and include taxes. Delivery is shown before you pay.",
        "You can pay with Mobile Money, card or cash on delivery.",
        "You can cancel before your order leaves for delivery.",
        "If we make a mistake with your order, we will put it right or refund you.",
      ]}
      sections={[
        { id: "overview", title: "Overview", body: (
          <>
            <p>This website is operated by {SITE.legalName}. Throughout the site, the terms &quot;we&quot;, &quot;us&quot; and &quot;our&quot; refer to {SITE.legalName}. We offer this website, including all information, tools and services available from it, to you on the condition that you accept all the terms, conditions, policies and notices stated here.</p>
            <p>By visiting our site or buying from us, you agree to these Terms &amp; Conditions (&quot;Terms&quot;), including the policies they refer to: our <Link href="/privacy">Privacy Policy</Link>, <Link href="/shipping">Shipping &amp; Delivery</Link> and <Link href="/returns">Returns &amp; Refunds</Link> policies. Please read these Terms carefully before using the site. If you do not agree with them, please do not use the site.</p>
          </>
        ) },
        { id: "store", title: "Online Store Terms", body: <p>By agreeing to these Terms, you confirm that you are at least 18 years old, or that you have the consent of a parent or guardian to use this site. You may not use our products for any illegal or unauthorised purpose, and you must not break any law in your use of the site.</p> },
        { id: "general", title: "General Conditions", body: <p>We may refuse service to anyone for any reason at any time. Your information, except card details, may be sent unencrypted between networks and devices; card details are always encrypted and handled only by our payment partner. You agree not to copy, sell or exploit any part of the site without our written permission.</p> },
        { id: "accuracy", title: "Accuracy of Information", body: <p>We work to keep the information on this site accurate and up to date, but it is provided for general information and may not always be complete or current. We may change the content of the site at any time.</p> },
        { id: "prices", title: "Changes to Products and Prices", body: <p>Prices are shown in Ghana cedis (GHS) and include any applicable taxes. Delivery fees are shown at checkout before you pay. Prices and products may change without notice, and we may discontinue a product at any time. The price that applies to your order is the one shown when you place it.</p> },
        { id: "products", title: "Products", body: <p>We describe and photograph our products as accurately as we can, but colours and details may look slightly different on your screen. Some products are available in limited quantities. If an item you ordered is no longer available, we will tell you and refund anything you paid for it.</p> },
        { id: "orders", title: "Orders, Billing and Account Information", body: <p>When you place an order you will see a confirmation with your order number. We may cancel or limit an order, for example if an item is out of stock, a price was clearly wrong or we cannot deliver to your address. If that happens, we will contact you and refund any payment in full. You agree to give accurate contact, delivery and payment details, and to keep your account details up to date.</p> },
        { id: "payment", title: "Payment", body: <p>You can pay by Mobile Money (MTN, Telecel or AirtelTigo), card or on delivery. Online payments are processed securely by our payment partner. For pay on delivery, please have the amount ready in cash or Mobile Money when your order arrives.</p> },
        { id: "delivery", title: "Delivery, Cancellations and Returns", body: <p>Delivery areas, fees and times are set out in our <Link href="/shipping">Shipping &amp; Delivery</Link> policy. You can cancel an order until it is out for delivery. Returns and refunds are covered by our <Link href="/returns">Returns &amp; Refunds</Link> policy. Ownership of goods passes to you on delivery.</p> },
        { id: "third", title: "Third-Party Links and Tools", body: <p>Some features rely on third parties, such as payment processing and address search. We are not responsible for third-party websites or services, and your use of them may be subject to their own terms.</p> },
        { id: "personal", title: "Personal Information", body: <p>Your personal information is handled in line with our <Link href="/privacy">Privacy Policy</Link>.</p> },
        { id: "errors", title: "Errors, Inaccuracies and Omissions", body: <p>Occasionally the site may contain errors in product descriptions, prices, promotions or availability. We may correct them, and update or cancel orders affected by them, at any time, including after you have placed an order. If we cancel an order for this reason, we will refund you in full.</p> },
        { id: "prohibited", title: "Prohibited Uses", body: <p>You may not use the site for any unlawful purpose; to harass, abuse or harm others; to submit false or misleading information; to upload viruses or malicious code; to collect other people&apos;s personal information; or to interfere with the security or operation of the site.</p> },
        { id: "liability", title: "Disclaimer and Limitation of Liability", body: <p>We do not guarantee that the site will always be uninterrupted or error-free. To the extent allowed by law, our liability for any order is limited to the amount you paid for it. We are not responsible for delays caused by events outside our control, such as severe weather or road closures, but we will keep you informed. Nothing in these Terms limits your rights under Ghanaian consumer protection law.</p> },
        { id: "indemnification", title: "Indemnification", body: <p>You agree to compensate us for any claims or costs arising from your breach of these Terms or your misuse of the site.</p> },
        { id: "severability", title: "Severability and Termination", body: <p>If any part of these Terms is found to be unenforceable, the rest remains in effect. These Terms apply until ended by you or us. You may end them at any time by no longer using the site. We may suspend your access if you break these Terms.</p> },
        { id: "law", title: "Governing Law", body: <p>These Terms are governed by the laws of the Republic of Ghana. If you have a complaint, please contact us first so we can put it right.</p> },
        { id: "changes", title: "Changes to These Terms", body: <p>We may update these Terms by posting changes on this page. The version shown when you place an order applies to that order. Continuing to use the site after changes are posted means you accept them.</p> },
      ]}
    />
  );
}

/** United States terms (Hug Choice LLC, New York). */
function UsTerms() {
  return (
    <PolicyPage
      title="Terms & Conditions"
      summary={`The terms that apply when you use this website or buy from ${SITE.legalName}.`}
      updated={SITE.policiesUpdated}
      keyPoints={[
        "Prices are in US dollars. Shipping and any sales tax are shown at checkout before you pay.",
        "New York sales tax is calculated at checkout from your delivery address.",
        "TVs shipped to California carry the state's e-waste recycling fee, shown on its own line.",
        "TVs ship to the 48 contiguous states; other items to all 50 states and Washington, D.C.",
        "If we make a mistake with your order, we will put it right or refund you.",
      ]}
      sections={[
        { id: "overview", title: "Overview", body: (
          <>
            <p>This website is operated by {SITE.legalName}, based in {SITE.area}. Throughout the site, the terms &quot;we&quot;, &quot;us&quot; and &quot;our&quot; refer to {SITE.legalName}. We offer this website, including all information, tools and services available from it, to you on the condition that you accept all the terms, conditions, policies and notices stated here.</p>
            <p>By visiting our site or buying from us, you agree to these Terms &amp; Conditions (&quot;Terms&quot;), including the policies they refer to: our <Link href="/privacy">Privacy Policy</Link>, <Link href="/shipping">Shipping &amp; Delivery</Link> and <Link href="/returns">Returns &amp; Refunds</Link> policies. Please read these Terms carefully. If you do not agree with them, please do not use the site.</p>
          </>
        ) },
        { id: "store", title: "Online Store Terms", body: <p>By agreeing to these Terms, you confirm that you are at least 18 years old, or that you are using the site with the involvement of a parent or guardian. You may not use our products for any illegal or unauthorized purpose, and you must not break any law in your use of the site.</p> },
        { id: "general", title: "General Conditions", body: <p>We may refuse service to anyone for any lawful reason at any time. Card details are always encrypted and handled only by our payment processor; we never see or store your full card number. You agree not to copy, sell or exploit any part of the site without our written permission.</p> },
        { id: "accuracy", title: "Accuracy of Information", body: <p>We work to keep the information on this site accurate and up to date, but it is provided for general information and may not always be complete or current. We may change the content of the site at any time.</p> },
        { id: "prices", title: "Prices and Sales Tax", body: (
          <>
            <p>Prices are shown in US dollars (USD). Shipping charges and any applicable sales tax are added at checkout and shown before you pay. Prices and products may change without notice. The price that applies to your order is the one shown when you place it.</p>
            <p>We are registered to collect sales tax in New York. Orders shipped to a New York address are charged New York State and local sales tax, calculated at checkout from your delivery address and shown before you pay. We do not currently collect sales tax on orders shipped to other states. Depending on where you live, you may owe use tax to your state on purchases from out-of-state sellers.</p>
            <p>California charges a Covered Electronic Waste Recycling Fee on TVs sold to California addresses: {US_CA_EWASTE_FEE.map((f) => `${formatMoney(BigInt(f.cents))} (${f.label.toLowerCase()})`).join(", ")} per TV, set by the California Department of Tax and Fee Administration. We collect it at checkout, show it on its own line and pay it to the state. It is not sales tax.</p>
          </>
        ) },
        { id: "products", title: "Products", body: <p>We describe and photograph our products as accurately as we can, but colors and details may look slightly different on your screen. Sizes are listed on each product page; please check them before you order. Some products are available in limited quantities. If an item you ordered is no longer available, we will tell you and refund anything you paid for it.</p> },
        { id: "orders", title: "Orders, Billing and Account Information", body: <p>When you place an order, you will see a confirmation with your order number. We may cancel or limit an order, for example if an item is out of stock, a price was clearly wrong, or we suspect fraud. If that happens, we will contact you and refund any payment in full. You agree to give accurate contact, shipping and payment details, and to keep your account details up to date.</p> },
        { id: "payment", title: "Payment", body: <p>We accept Visa, Mastercard, American Express and Discover credit and debit cards. If another payment method is offered, it is shown at checkout before you pay. Payments are processed securely by our payment processor. Your card is charged when you place your order.</p> },
        { id: "delivery", title: "Shipping, Cancellations and Returns", body: <p>Shipping areas, charges and times are set out in our <Link href="/shipping">Shipping &amp; Delivery</Link> policy. {US_CANCELLATION.text} Returns and refunds are covered by our <Link href="/returns">Returns &amp; Refunds</Link> policy, and product defects by the <Link href="/warranty">ESPR Limited Warranty</Link>. Risk of loss passes to you when your order is delivered to the carrier-confirmed delivery address.</p> },
        { id: "third", title: "Third-Party Services", body: <p>Some features rely on third parties, such as payment processing and shipping carriers. We are not responsible for third-party websites or services, and your use of them may be subject to their own terms.</p> },
        { id: "personal", title: "Personal Information", body: <p>Your personal information is handled in line with our <Link href="/privacy">Privacy Policy</Link>.</p> },
        { id: "errors", title: "Errors, Inaccuracies and Omissions", body: <p>Occasionally the site may contain errors in product descriptions, prices, promotions or availability. We may correct them, and update or cancel orders affected by them, at any time, including after you have placed an order. If we cancel an order for this reason, we will refund you in full.</p> },
        { id: "prohibited", title: "Prohibited Uses", body: <p>You may not use the site for any unlawful purpose; to harass, abuse or harm others; to submit false or misleading information; to upload viruses or malicious code; to collect other people&apos;s personal information; or to interfere with the security or operation of the site.</p> },
        { id: "liability", title: "Disclaimer and Limitation of Liability", body: <p>The site is provided &quot;as is&quot; and &quot;as available&quot;. This does not apply to products you buy, which are covered by the <Link href="/warranty">ESPR Limited Warranty</Link>. To the fullest extent permitted by law, our total liability for any claim relating to an order is limited to the amount you paid for that order, and we are not liable for indirect or consequential losses. We are not responsible for delays caused by events outside our control, such as severe weather or carrier disruptions, but we will keep you informed. Nothing in these Terms limits any rights you have under applicable consumer protection law.</p> },
        { id: "indemnification", title: "Indemnification", body: <p>You agree to compensate us for any claims or costs arising from your breach of these Terms or your misuse of the site.</p> },
        { id: "severability", title: "Severability and Termination", body: <p>If any part of these Terms is found to be unenforceable, the rest remains in effect. These Terms apply until ended by you or us. You may end them at any time by no longer using the site. We may suspend your access if you break these Terms.</p> },
        { id: "law", title: "Governing Law", body: <p>These Terms are governed by the laws of the State of New York and applicable federal law of the United States. If you have a complaint, please contact us first so we can put it right. Any dispute that we cannot resolve together will be heard by the state or federal courts located in New York, unless the law where you live gives you the right to bring it elsewhere.</p> },
        { id: "changes", title: "Changes to These Terms", body: <p>We may update these Terms by posting changes on this page. The version shown when you place an order applies to that order. Continuing to use the site after changes are posted means you accept them.</p> },
        { id: "contact", title: "Contact", body: <p>{SITE.legalName}, {SITE.area}. Email <a href={`mailto:${SITE.email}`}>{SITE.email}</a> or call <a href={`tel:${SITE.phone.tel}`}>{SITE.phone.display}</a>, {SITE.hours}.</p> },
      ]}
    />
  );
}

export default function TermsPage() {
  return MARKET.id === "us" ? <UsTerms /> : <GhanaTerms />;
}

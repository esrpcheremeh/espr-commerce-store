import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PolicyPage } from "@/components/shared/policy-page";
import { SITE } from "@/config/site";
import { MARKET } from "@/config/market";
import { US_WARRANTY } from "@/config/us-policies";

export const metadata: Metadata = { title: "ESPR Limited Warranty", description: `The ESPR ${US_WARRANTY.years}-year limited warranty: what is covered and how to get service.` };

/**
 * ESPR limited warranty (US). Shown before purchase and linked from every product page, as US law
 * requires for written warranties on consumer products over $15. Terms: src/config/us-policies.ts.
 */
export default function WarrantyPage() {
  if (MARKET.id !== "us") notFound();
  const w = US_WARRANTY;
  const term = `${w.years} year${w.years === 1 ? "" : "s"}`;
  return (
    <PolicyPage
      title="ESPR Limited Warranty"
      summary="What the ESPR limited warranty covers and how to get service."
      updated={SITE.policiesUpdated}
      keyPoints={[
        `Every ESPR product has a ${term} limited warranty on parts and labor.`,
        "It covers defects in materials and workmanship from the date of delivery.",
        `Arrived damaged or not working? Tell us within ${w.deadOnArrivalHours} hours for a free replacement.`,
        "Warranty service is free: we send a prepaid label or arrange a pickup.",
      ]}
      sections={[
        { id: "coverage", title: "Warranty Coverage", body: <p>{SITE.legalName} (&quot;we&quot;) warrants to the original purchaser that new ESPR products bought from {SITE.name} are free from defects in materials and workmanship for {term} from the date of delivery, under normal household use. This limited warranty gives you specific legal rights, and you may also have other rights that vary from state to state.</p> },
        { id: "covered", title: "What This Warranty Covers", body: (
          <ul>
            <li>Parts and labor to repair a product that fails because of a defect in materials or workmanship.</li>
            <li>If we cannot repair it, a replacement with the same or a comparable model, or a refund of the price you paid.</li>
            <li>Shipping to and from our service center, or freight pickup and delivery for large TVs.</li>
          </ul>
        ) },
        { id: "not-covered", title: "What This Warranty Does Not Cover", body: (
          <ul>
            <li>Accidental damage, drops, liquid damage, and screens cracked or broken after delivery.</li>
            <li>Damage from misuse, power surges, improper installation or mounting, or unauthorized repair or modification.</li>
            <li>Normal wear, cosmetic damage, and batteries losing capacity over time through normal use.</li>
            <li>Commercial or rental use, products bought from other sellers, and products whose serial number is removed.</li>
            <li>Software, streaming apps and third-party content and services.</li>
          </ul>
        ) },
        { id: "doa", title: "Products Damaged or Not Working on Arrival", body: <p>If a product arrives damaged or does not work, contact us within {w.deadOnArrivalHours} hours of delivery with your order number and photos. We will replace it at no cost. For freight TVs, please also note any box damage on the delivery receipt. See <Link href="/returns">Returns &amp; Refunds</Link>.</p> },
        { id: "service", title: "How to Get Warranty Service", body: (
          <ol>
            <li>Email <a href={`mailto:${SITE.email}`}>{SITE.email}</a> or call <a href={`tel:${SITE.phone.tel}`}>{SITE.phone.display}</a> ({SITE.hours}) with your order number, the product&apos;s model and serial number, and a description or video of the problem.</li>
            <li>We try simple fixes with you first, such as a settings reset or software update.</li>
            <li>If the product needs service, we send a prepaid shipping label or arrange a freight pickup. Please keep the original box if you can.</li>
            <li>We repair, replace or refund the product and keep you updated until it is resolved.</li>
          </ol>
        ) },
        { id: "limits", title: "Limitation of Implied Warranties and Damages", body: (
          <>
            <p>Implied warranties, including merchantability and fitness for a particular purpose, are limited to the {term} length of this warranty. We are not responsible for incidental or consequential damages. Some states do not allow limits on how long an implied warranty lasts or the exclusion of incidental or consequential damages, so these limits may not apply to you.</p>
            <p>Repair, replacement or refund as described here is your remedy under this warranty. Nothing in this warranty limits your rights under the <Link href="/returns">Returns &amp; Refunds</Link> policy.</p>
          </>
        ) },
        { id: "contact", title: "Contact Us", body: <p>This warranty is provided by {SITE.legalName}, {SITE.area}. Email <a href={`mailto:${SITE.email}`}>{SITE.email}</a> or call <a href={`tel:${SITE.phone.tel}`}>{SITE.phone.display}</a>, {SITE.hours}. You can also use our <Link href="/contact">Contact Us</Link> page.</p> },
      ]}
    />
  );
}

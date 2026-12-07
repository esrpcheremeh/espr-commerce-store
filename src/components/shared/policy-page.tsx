import Link from "next/link";
import { SITE } from "@/config/site";

export type PolicySection = { id: string; title: string; body: React.ReactNode };

/**
 * Store policy layout in the familiar online-store format: centred title, last-updated date,
 * an opening paragraph, then plain headed sections in one readable column.
 * `numbered` prefixes headings with "Section N –" (terms of service style).
 */
export function PolicyPage({ title, updated, intro, sections, numbered = false, children }: {
  title: string;
  updated: string;
  intro?: React.ReactNode;
  sections: PolicySection[];
  numbered?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className="container-page py-6 md:py-12">
      <nav aria-label="Breadcrumb" className="mx-auto mb-4 max-w-3xl text-sm text-muted"><Link href="/" className="hover:underline">Home</Link> / <span aria-current="page">{title}</span></nav>
      <article className="mx-auto max-w-3xl text-[0.9375rem] leading-relaxed text-ink md:text-base [&_a]:font-semibold [&_a]:text-navy [&_a]:underline [&_ol]:ml-5 [&_ol]:list-decimal [&_ol]:space-y-1.5 [&_p+p]:mt-3 [&_ul]:ml-5 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_h3]:mt-4 [&_h3]:mb-1 [&_h3]:font-semibold">
        <header className="mb-8 text-center">
          <h1 className="text-2xl font-bold md:text-4xl">{title}</h1>
          <p className="mt-2 text-sm text-muted">Last updated: {updated}</p>
        </header>
        {intro ? <div className="mb-6 space-y-3">{intro}</div> : null}
        {sections.map((s, i) => (
          <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="scroll-mt-24 pt-6">
            <h2 id={`${s.id}-h`} className="mb-2 text-lg font-bold md:text-xl">{numbered ? `Section ${i + 1} – ${s.title}` : s.title}</h2>
            <div className="space-y-3">{s.body}</div>
          </section>
        ))}
        {children}
      </article>
    </div>
  );
}

/** The store's contact details, as listed at the end of each policy. */
export function StoreContact() {
  return (
    <ul className="!ml-0 !list-none">
      <li><strong>{SITE.legalName}</strong></li>
      <li>{SITE.address}</li>
      <li>Phone and WhatsApp: <a href={`tel:${SITE.phone.tel}`}>{SITE.phone.display}</a></li>
      <li>Email: <a href={`mailto:${SITE.email}`}>{SITE.email}</a></li>
    </ul>
  );
}

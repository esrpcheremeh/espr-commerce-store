import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { PolicyHelp } from "./contact-options";

export type PolicySection = { id: string; title: string; body: React.ReactNode };

/**
 * Store policy layout in the familiar online-store format: centred title, last-updated date,
 * an opening paragraph, then plain headed sections in one readable column.
 * `numbered` prefixes headings with "Section N –" (terms of service style).
 */
export function PolicyPage({ title, updated, keyPoints, intro, sections, numbered = false, children }: {
  title: string;
  updated: string;
  /** "In simple words": 3–5 short plain-language points shown first. */
  keyPoints?: React.ReactNode[];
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
        {keyPoints?.length ? (
          <section aria-labelledby="simple-h" className="mb-8 rounded-2xl border border-navy/10 bg-navy-50 p-5 md:p-6">
            <h2 id="simple-h" className="mb-3 text-lg font-bold">In simple words</h2>
            <ul className="!ml-0 !list-none space-y-2.5">
              {keyPoints.map((k, i) => (
                <li key={i} className="flex gap-2.5"><CheckCircle2 aria-hidden className="mt-0.5 size-5 shrink-0 text-success" /><span>{k}</span></li>
              ))}
            </ul>
          </section>
        ) : null}
        {intro ? <div className="mb-6 space-y-3">{intro}</div> : null}
        {sections.map((s, i) => (
          <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="scroll-mt-24 pt-6">
            <h2 id={`${s.id}-h`} className="mb-2 text-lg font-bold md:text-xl">{numbered ? `Section ${i + 1} – ${s.title}` : s.title}</h2>
            <div className="space-y-3">{s.body}</div>
          </section>
        ))}
        {children}
        <PolicyHelp />
      </article>
    </div>
  );
}

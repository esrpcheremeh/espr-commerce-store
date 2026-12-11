import Link from "next/link";
import { SITE } from "@/config/site";
import { PolicyToc } from "./policy-toc";

export type PolicySection = { id: string; title: string; body: React.ReactNode };

/**
 * The one layout for every policy page (DESIGN_SYSTEM.md "Policy pages"): title with effective date
 * and a Contact link, optional summary, then numbered sections with a sticky table of contents
 * (expandable on mobile). Content comes from each page; terms and figures from src/config.
 */
export function PolicyPage({ title, summary, updated, keyPoints, intro, sections, children }: {
  title: string;
  /** One sentence under the title saying what the policy covers. */
  summary?: string;
  /** Effective date, as published (SITE.policiesUpdated). */
  updated: string;
  /** "At a glance": 3–5 short points shown before the sections. */
  keyPoints?: React.ReactNode[];
  intro?: React.ReactNode;
  sections: PolicySection[];
  children?: React.ReactNode;
}) {
  return (
    <div className="container-page py-5 md:py-8">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li><Link href="/" className="hover:text-navy hover:underline">Home</Link></li>
          <li aria-hidden>/</li>
          <li><Link href="/help" className="hover:text-navy hover:underline">Help</Link></li>
          <li aria-hidden>/</li>
          <li aria-current="page" className="text-ink">{title}</li>
        </ol>
      </nav>

      <header className="mb-6 border-b border-line pb-5 md:mb-8 md:pb-6">
        <h1 className="border-l-4 border-accent pl-3 text-2xl font-extrabold text-navy md:text-4xl">{title}</h1>
        {summary ? <p className="mt-3 max-w-3xl text-base text-ink md:text-lg">{summary}</p> : null}
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
          <span>Effective date: <time className="font-semibold text-ink">{updated}</time></span>
          <span>Questions? <Link href="/contact" className="font-semibold text-navy underline hover:text-accent">Contact us</Link></span>
        </p>
      </header>

      <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10 xl:grid-cols-[16rem_minmax(0,1fr)] xl:gap-14">
        <aside className="lg:order-none"><PolicyToc items={sections.map(({ id, title: t }) => ({ id, title: t }))} /></aside>

        <article className="max-w-3xl text-[0.9375rem] leading-relaxed text-ink md:text-base [&_a]:font-semibold [&_a]:text-navy [&_a]:underline [&_a:hover]:text-accent [&_ol]:ml-5 [&_ol]:list-decimal [&_ol]:space-y-1.5 [&_p+p]:mt-3 [&_ul]:ml-5 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_li]:pl-1 [&_h3]:mt-5 [&_h3]:mb-1.5 [&_h3]:font-bold [&_h3]:text-navy [&_table_a]:font-semibold">
          {keyPoints?.length ? (
            <section aria-labelledby="glance-h" className="mb-6 rounded-lg border border-line bg-canvas px-4 py-4 md:px-5">
              <h2 id="glance-h" className="mb-2 text-sm font-bold tracking-wide text-navy uppercase">At a glance</h2>
              <ul className="!ml-0 !list-none space-y-1.5">
                {keyPoints.map((k, i) => (
                  <li key={i} className="relative !pl-4 before:absolute before:top-[0.6em] before:left-0 before:size-1.5 before:rounded-full before:bg-accent">{k}</li>
                ))}
              </ul>
            </section>
          ) : null}
          {intro ? <div className="mb-2 space-y-3">{intro}</div> : null}

          {sections.map((s, i) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="scroll-mt-24 border-t border-line pt-6 pb-2 first:border-t-0 first:pt-2 md:pt-7">
              <h2 id={`${s.id}-h`} tabIndex={-1} className="mb-3 flex items-baseline gap-3 text-lg font-bold text-navy outline-none md:text-xl">
                <span aria-hidden className="inline-flex size-7 shrink-0 translate-y-[-1px] items-center justify-center self-center rounded-md bg-accent text-sm font-bold text-white">{i + 1}</span>
                <span><span className="sr-only">{i + 1}. </span>{s.title}</span>
              </h2>
              <div className="space-y-3">{s.body}</div>
            </section>
          ))}
          {children}

          <p className="mt-8 rounded-lg border border-line bg-canvas px-4 py-3 text-[0.9375rem]">
            Questions about this policy? <Link href="/contact">Contact us</Link> or email <a href={`mailto:${SITE.email}`}>{SITE.email}</a>. We reply {SITE.hours}.
          </p>
        </article>
      </div>
    </div>
  );
}

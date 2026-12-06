import Link from "next/link";

export type PolicySection = { id: string; title: string; body: React.ReactNode };

/** Layout for policy and information pages: title, last updated, short summary, contents, sections. */
export function PolicyPage({ title, updated, summary, sections, children }: {
  title: string;
  updated: string;
  summary?: React.ReactNode;
  sections: PolicySection[];
  children?: React.ReactNode;
}) {
  return (
    <div className="container-page py-6 md:py-10">
      <nav aria-label="Breadcrumb" className="mb-2 text-sm text-muted"><Link href="/" className="hover:underline">Home</Link> / <span aria-current="page">{title}</span></nav>
      <h1 className="text-2xl font-bold md:text-4xl">{title}</h1>
      <p className="mt-1 text-sm text-muted">Last updated {updated}</p>
      <div className="mt-6 grid gap-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-12">
        <nav aria-label="On this page" className="self-start rounded-xl border border-line bg-canvas p-4 text-sm lg:sticky lg:top-24">
          <p className="mb-2 font-semibold text-navy">On this page</p>
          <ol className="space-y-1.5">
            {sections.map((s, i) => (
              <li key={s.id}><a href={`#${s.id}`} className="text-ink hover:text-navy hover:underline">{i + 1}. {s.title}</a></li>
            ))}
          </ol>
        </nav>
        <article className="min-w-0 max-w-3xl">
          {summary ? (
            <div className="mb-8 rounded-xl border border-navy/15 bg-navy-50 p-4 text-[0.9375rem] leading-relaxed md:p-5">
              <p className="mb-1 font-semibold text-navy">In short</p>
              {summary}
            </div>
          ) : null}
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="scroll-mt-24 border-t border-line py-6 first:border-t-0 first:pt-0">
              <h2 id={`${s.id}-h`} className="mb-3 text-lg font-bold md:text-xl">{i + 1}. {s.title}</h2>
              <div className="space-y-3 text-[0.9375rem] leading-relaxed text-ink [&_a]:font-semibold [&_a]:text-navy [&_a]:underline [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1.5">{s.body}</div>
            </section>
          ))}
          {children}
        </article>
      </div>
    </div>
  );
}

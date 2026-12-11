import Link from "next/link";

/**
 * Centered page header shared by policy, Contact and About pages (DESIGN_SYSTEM.md "Policy pages"):
 * left-aligned breadcrumb, then a centered navy title with a red rule, an optional summary and an
 * optional meta line or action, closed by a thin rule.
 */
export function PageHeader({ title, current, summary, crumbs, children }: {
  title: string;
  /** This page's name in the breadcrumb when the title is a slogan (defaults to the title). */
  current?: string;
  summary?: React.ReactNode;
  /** Breadcrumb trail between Home and this page, e.g. [{ href: "/help", label: "Help" }]. */
  crumbs?: { href: string; label: string }[];
  children?: React.ReactNode;
}) {
  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li><Link href="/" className="hover:text-navy hover:underline">Home</Link></li>
          {crumbs?.map((c) => (
            <li key={c.href} className="flex items-center gap-1.5"><span aria-hidden>/</span><Link href={c.href} className="hover:text-navy hover:underline">{c.label}</Link></li>
          ))}
          <li aria-hidden>/</li>
          <li aria-current="page" className="text-ink">{current ?? title}</li>
        </ol>
      </nav>

      <header className="mb-6 border-b border-line pb-5 text-center md:mb-8 md:pb-7">
        <h1 className="inline-block border-l-4 border-accent pl-3 text-2xl font-extrabold text-navy md:text-4xl">{title}</h1>
        {summary ? <p className="mx-auto mt-3 max-w-2xl text-base text-ink md:text-lg">{summary}</p> : null}
        {children}
      </header>
    </>
  );
}

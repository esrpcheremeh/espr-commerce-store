import { FlaskConical } from "lucide-react";
import type { DataSource } from "../types";

/** Mandatory label whenever preview fixtures are displayed. */
export function SampleCatalogueNotice({ source }: { source: DataSource }) {
  if (source !== "preview-fixture") return null;
  return (
    <div role="note" className="border-b border-orange/40 bg-orange-50">
      <p className="container-page flex items-start gap-2 py-2 text-xs text-navy sm:items-center sm:text-sm">
        <FlaskConical aria-hidden className="mt-0.5 size-4 shrink-0 sm:mt-0" />
        <span>
          <strong>Preview: sample catalogue.</strong>{" "}
          <span className="sm:hidden">Example products, not for sale.</span>
          <span className="hidden sm:inline">These products are examples for reviewing the design and are not for sale. No real orders or payments are possible.</span>
        </span>
      </p>
    </div>
  );
}

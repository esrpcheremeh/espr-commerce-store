"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Button } from "@/components/ui/button";
import { IconDownload, IconPrint } from "@/components/ui/icons";

/** QR code for a private order link (drawn in the browser; the link itself is signed by the server). */
export function OrderQr({ url }: { url: string }) {
  const [svg, setSvg] = useState<{ url: string; svg: string } | null>(null);
  useEffect(() => {
    let live = true;
    void QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M" }).then((s) => { if (live) setSvg({ url, svg: s }); });
    return () => { live = false; };
  }, [url]);
  return (
    <a href={url} className="receipt-qr block size-24 shrink-0 rounded-md border border-line bg-surface p-1" aria-label="Open this order's private tracking link" data-testid="receipt-qr">
      {svg?.url === url ? <span aria-hidden className="block size-full [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: svg.svg }} /> : null}
    </a>
  );
}

/**
 * Print the receipt on letter or A4 paper, on an 80 mm receipt printer, or save it as a PDF (the
 * browser's print window, "Save as PDF"). Only the receipt is printed (globals.css, [data-receipt]).
 */
export function ReceiptActions() {
  function print(size: "page" | "80mm") {
    const root = document.documentElement;
    const style = document.createElement("style");
    style.textContent = size === "80mm" ? "@page { size: 80mm auto; margin: 3mm; }" : "@page { margin: 14mm; }";
    document.head.appendChild(style);
    root.dataset.print = size;
    const done = () => { style.remove(); delete root.dataset.print; window.removeEventListener("afterprint", done); };
    window.addEventListener("afterprint", done);
    window.print();
  }
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <Button type="button" variant="outline" onClick={() => print("page")}><IconPrint aria-hidden /> Print</Button>
        <Button type="button" variant="outline" onClick={() => print("page")}><IconDownload aria-hidden /> Save as PDF</Button>
      </div>
      <Button type="button" variant="ghost" size="sm" className="w-full" onClick={() => print("80mm")}><IconPrint aria-hidden /> Print on a receipt printer (80 mm)</Button>
      <p className="text-center text-xs text-muted">To save a PDF, choose &ldquo;Save as PDF&rdquo; in the print window.</p>
    </div>
  );
}

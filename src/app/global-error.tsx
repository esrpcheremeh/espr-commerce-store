"use client";
import { BRAND } from "@/config/brand";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en-GH">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: "2rem", color: "#172536" }}>
        <h1 style={{ color: BRAND.themeColor }}>Something went wrong</h1>
        <p>Please try again. If the problem continues, come back in a few minutes.</p>
        <button onClick={reset} style={{ marginTop: "1rem", padding: "0.75rem 1rem", background: BRAND.themeColor, color: "#ffffff", border: 0, borderRadius: 8, fontWeight: 600 }}>
          Try again
        </button>
      </body>
    </html>
  );
}

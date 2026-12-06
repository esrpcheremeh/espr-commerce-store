import { StorefrontHeader } from "./storefront-header";
import { StorefrontFooter } from "./storefront-footer";
import { SampleCatalogueNotice } from "@/features/catalog/components/sample-notice";
import { loadCatalog } from "@/features/catalog/server/repository";

export async function StorefrontShell({ children }: { children: React.ReactNode }) {
  const source = await loadCatalog().then((c) => c.source).catch(() => "live" as const);
  return (
    <div className="flex min-h-dvh flex-col">
      <SampleCatalogueNotice source={source} />
      <StorefrontHeader />
      <main id="main" className="flex-1">{children}</main>
      <StorefrontFooter />
    </div>
  );
}

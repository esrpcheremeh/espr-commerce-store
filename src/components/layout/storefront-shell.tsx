import { StorefrontHeader } from "./storefront-header";
import { HeaderSubbar } from "./header-subbar";
import { StorefrontFooter } from "./storefront-footer";
import { StorefrontBottomNav } from "./storefront-bottom-nav";
import { SampleCatalogueNotice } from "@/features/catalog/components/sample-notice";
import { listCategories, loadCatalog } from "@/features/catalog/server/repository";
import { getViewer } from "@/server/auth/viewer";

export async function StorefrontShell({ children }: { children: React.ReactNode }) {
  const [source, viewer, catalog] = await Promise.all([
    loadCatalog().then((c) => c.source).catch(() => "live" as const),
    getViewer(),
    listCategories().catch(() => ({ categories: [] })),
  ]);
  const categories = catalog.categories.map((c) => ({ name: c.name, slug: c.slug }));
  return (
    <div className="flex min-h-dvh flex-col pb-[calc(3.5rem+env(safe-area-inset-bottom))] lg:pb-0">
      <SampleCatalogueNotice source={source} />
      <StorefrontHeader viewer={viewer} categories={categories} />
      <HeaderSubbar />
      <main id="main" className="flex-1">{children}</main>
      <StorefrontFooter />
      <StorefrontBottomNav signedIn={!!viewer} />
    </div>
  );
}

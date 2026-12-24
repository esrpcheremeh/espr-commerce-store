import { StorefrontHeader } from "./storefront-header";
import { PreLaunchNotice } from "./pre-launch-notice";
import { HeaderSubbar } from "./header-subbar";
import { StorefrontFooter } from "./storefront-footer";
import { StorefrontBottomNav } from "./storefront-bottom-nav";
import { WhatsAppChat } from "@/components/shared/whatsapp-chat";
import { AdTags, ConsentBanner } from "@/features/marketing/components/ad-tags";
import { DealsSignup } from "@/features/marketing/components/deals-signup";
import { EmailSignup } from "@/features/marketing/components/email-signup";
import { listCategories } from "@/features/catalog/server/repository";

/**
 * Storefront chrome. Uses only cached, public catalogue data (no cookies), so shop pages can be
 * pre-rendered and served from the CDN; account state is shown client-side (useAccount).
 */
export async function StorefrontShell({ children }: { children: React.ReactNode }) {
  const catalog = await listCategories().catch(() => ({ categories: [] }));
  const categories = catalog.categories.map((c) => ({ name: c.name, slug: c.slug }));
  return (
    <div className="flex min-h-dvh flex-col pb-[calc(3.5rem+env(safe-area-inset-bottom))] lg:pb-0">
      <PreLaunchNotice />
      <StorefrontHeader categories={categories} />
      <HeaderSubbar />
      <main id="main" className="flex-1">{children}</main>
      <DealsSignup />
      <EmailSignup />
      <StorefrontFooter />
      <StorefrontBottomNav />
      <WhatsAppChat />
      <ConsentBanner />
      <AdTags />
    </div>
  );
}

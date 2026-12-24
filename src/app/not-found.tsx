import Link from "next/link";
import { SearchX } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/layout/brand-logo";

export default function NotFound() {
  return (
    <main className="container-page flex min-h-dvh flex-col items-center justify-center gap-8 py-16">
      <BrandLogo href="/" priority />
      <EmptyState icon={SearchX} title="Page not found" action={<Button asChild><Link href="/">Back to the store</Link></Button>}>
        The page you are looking for does not exist or has moved.
      </EmptyState>
    </main>
  );
}

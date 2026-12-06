import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return <div aria-busy className="space-y-3"><span className="sr-only">Loading…</span><Skeleton className="h-20 w-full" /><Skeleton className="h-20 w-full" /></div>;
}

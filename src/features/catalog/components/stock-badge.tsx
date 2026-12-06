import { CheckCircle2, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function StockBadge({ inStock }: { inStock: boolean }) {
  return inStock ? (
    <Badge tone="success"><CheckCircle2 aria-hidden /> In stock</Badge>
  ) : (
    <Badge tone="neutral"><XCircle aria-hidden /> Out of stock</Badge>
  );
}

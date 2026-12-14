import { CircleCheck, CircleX } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function StockBadge({ inStock }: { inStock: boolean }) {
  return inStock ? (
    <Badge tone="success"><CircleCheck aria-hidden /> In stock</Badge>
  ) : (
    <Badge tone="neutral"><CircleX aria-hidden /> Out of stock</Badge>
  );
}

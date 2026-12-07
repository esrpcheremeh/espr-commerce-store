import { formatMoney } from "@/lib/money/format";
import { cn } from "@/lib/cn";

export function Price({ pesewas, from, className }: { pesewas: string; from?: boolean; className?: string }) {
  return (
    <p className={cn("font-bold text-ink", className)}>
      {from ? <span className="mr-1 text-xs font-medium text-muted">from</span> : null}
      {formatMoney(pesewas)}
    </p>
  );
}

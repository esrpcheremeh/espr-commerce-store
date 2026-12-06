import { Badge } from "@/components/ui/badge";
import { ADMIN_STATUS_LABEL, CUSTOMER_STATUS_LABEL, STATUS_TONE, asOrderStatus } from "../status";

export function OrderStatusBadge({ status, audience = "customer" }: { status: string | null; audience?: "customer" | "admin" }) {
  const s = asOrderStatus(status);
  return <Badge tone={STATUS_TONE[s]}>{(audience === "admin" ? ADMIN_STATUS_LABEL : CUSTOMER_STATUS_LABEL)[s]}</Badge>;
}

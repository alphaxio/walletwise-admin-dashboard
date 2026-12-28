import { Badge } from "@/components/ui/badge";
import type { LedgerCheck } from "@/lib/hooks/useLedger";

import { CHECKS } from "../../helpers/ledger";

const COLORS: Record<LedgerCheck, string> = {
  balanced: "border-green-600/40 text-green-700 dark:text-green-400",
  refunded: "border-blue-600/40 text-blue-700 dark:text-blue-400",
  pending: "border-amber-600/40 text-amber-700 dark:text-amber-400",
  failed: "border-red-600/40 text-red-700 dark:text-red-400",
  unbalanced: "border-red-600/40 text-red-700 dark:text-red-400",
};

export default function CheckBadge({ check }: { check: LedgerCheck }) {
  return (
    <Badge variant="outline" className={COLORS[check]} title={CHECKS[check].meaning}>
      {CHECKS[check].label}
    </Badge>
  );
}

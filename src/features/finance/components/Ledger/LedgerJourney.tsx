import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import type { LedgerStep, LedgerTransaction } from "@/lib/hooks/useLedger";

import { CHECKS, KINDS, accountLabel, capitalize, detailRows, formatMoney } from "../../helpers/ledger";
import CheckBadge from "./CheckBadge";

const STEP_COLORS: Record<LedgerStep["status"], string> = {
  successful: "text-green-700 dark:text-green-400",
  pending: "text-amber-700 dark:text-amber-400",
  failed: "text-red-700 dark:text-red-400",
};

const Fact = ({ label, value }: { label: string; value: string }) => (
  <div>
    <dt className="text-xs text-muted-foreground">{label}</dt>
    <dd className="break-all">{value}</dd>
  </div>
);

const route = (step: LedgerStep) => {
  if (step.purpose === "received") return "Added to the receiver's wallet";
  if (step.kind === "covered") return "WalletWise paid this charge, not the user";
  if (step.kind === "wallet") {
    const wallet = (step.to ?? step.from) === "commission wallet" ? "commission wallet" : "wallet";
    return step.to ? `Added to the user's ${wallet}` : `Taken from the user's ${wallet}`;
  }
  if (step.kind === "kept") return `Stayed in: ${accountLabel(step.from, step.fromName)}`;
  return `${accountLabel(step.from, step.fromName)} → ${accountLabel(step.to, step.toName)}`;
};

/** Every step of one transaction, in a panel on the right. */
export default function LedgerJourney({ transaction, onClose }: { transaction: LedgerTransaction | null; onClose: () => void }) {
  return (
    <Sheet open={transaction !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        {transaction && (
          <>
            <SheetHeader>
              <SheetTitle>
                {capitalize(transaction.action)}: {formatMoney(transaction.amount, transaction.currency)}
              </SheetTitle>
              <SheetDescription>{transaction.happenedAt}</SheetDescription>
            </SheetHeader>
            <div className="space-y-6 px-4 pb-6 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <CheckBadge check={transaction.check} />
                <span className="text-muted-foreground">{CHECKS[transaction.check].meaning}</span>
              </div>
              <dl className="grid gap-3 sm:grid-cols-2">
                <Fact label="User" value={transaction.email ?? "—"} />
                <Fact label="Reference" value={transaction.reference} />
              </dl>
              <ol className="space-y-3">
                {transaction.steps.map((step, index) => (
                  <li key={step.id} className="space-y-3 rounded-lg border p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Step {index + 1} · {KINDS[step.kind]}
                        </p>
                        <p className="font-medium">{capitalize(step.purpose)}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">{formatMoney(step.amount, step.currency)}</p>
                        <p className={`text-xs ${STEP_COLORS[step.status]}`}>{capitalize(step.status)}</p>
                      </div>
                    </div>
                    <p>{route(step)}</p>
                    <dl className="grid gap-3 sm:grid-cols-2">
                      <Fact label="Recorded" value={step.recordedAt} />
                      {step.bankReference && <Fact label="Bank reference" value={step.bankReference} />}
                      {detailRows(step.details).map((d) => (
                        <Fact key={d.label} label={d.label} value={d.value} />
                      ))}
                    </dl>
                  </li>
                ))}
              </ol>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

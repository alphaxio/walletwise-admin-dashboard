import type { LedgerCheck, LedgerStep, LedgerTransaction } from "@/lib/api/ledger";
import type { DateRange } from "@/lib/api/depositCharge";

import { downloadCsv } from "./depositCharges";
import { formatNaira } from "./walletAdjustments";

export const CHECKS: Record<LedgerCheck, { label: string; meaning: string }> = {
  balanced: { label: "Balanced", meaning: "Every naira is accounted for." },
  refunded: { label: "Refunded", meaning: "It failed and the user got all the money back." },
  pending: { label: "Pending", meaning: "No final answer yet. For a bank transfer, check the bank statement." },
  failed: { label: "Failed step", meaning: "A step failed, so that money did not move as it should." },
  unbalanced: { label: "Not balanced", meaning: "The steps do not add up to what changed in the wallet." },
};

export const KINDS: Record<LedgerStep["kind"], string> = {
  wallet: "Wallet balance",
  bank: "Bank transfer",
  kept: "Stayed in account",
  covered: "Covered by WalletWise",
};

export const formatMoney = (amount: number, currency: string) =>
  currency === "NGN"
    ? formatNaira(amount)
    : `${currency} ${amount.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** "Company account (0111669972)", the bare number when we do not know it, or a dash. */
export const accountLabel = (number: string | null, name: string | null) => {
  if (!number) return "—";
  if (!name) return number;
  return ["wallet", "commission wallet", "bank"].includes(number) ? name : `${name} (${number})`;
};

const DETAIL_LABELS: Record<string, string> = {
  cardId: "Card ID",
  amountSent: "Amount sent (₦)",
  ourFee: "Our fee (₦)",
  paymentReference: "Our reference",
  bankName: "Receiver's bank",
  receiver: "Receiver",
  senderName: "Sender",
  virtualAccount: "One-day account paid into",
  chargeOption: "Charge option",
  sentTo: "Sent to",
  receiverTag: "Receiver's usertag",
  sentBy: "Sent by",
  senderTag: "Sender's usertag",
  addedTo: "Wallet credited",
  product: "Product",
  customer: "Phone, meter or card number",
  providerCommission: "Provider's commission to us (₦)",
  providerReference: "Our reference with the provider",
  providerStatus: "Provider's status",
  error: "Error",
  usd: "Dollars",
  usdCharged: "Dollars charged",
  rate: "Rate used",
  providerRate: "Our cost rate",
  providerCost: "Our cost (₦)",
  profit: "Profit (₦)",
  leftInUserAccount: "Left in the user's account (₦)",
  bankMessage: "Bank's message",
  bankFee: "Bank fee (₦)",
  bankVat: "VAT on bank fee (₦)",
};

/** Details with a value, with a readable name. */
export const detailRows = (details: LedgerStep["details"]): { label: string; value: string }[] =>
  Object.entries(details ?? {})
    .filter(([, value]) => value !== null && value !== undefined && value !== "")
    .map(([key, value]) => ({
      label: DETAIL_LABELS[key] ?? capitalize(key.replace(/([A-Z])/g, " $1").toLowerCase()),
      value: typeof value === "object" ? JSON.stringify(value) : String(value),
    }));

const CSV_HEADER = [
  "Date and time", "Reference", "User", "Service", "Action", "Result", "Step", "What for", "From account", "From",
  "To account", "To", "Amount", "Currency", "Step status", "Bank reference", "Details",
];

/** One line per step, so the file shows the whole journey of each transaction. */
export const ledgerLines = (rows: LedgerTransaction[]): (string | number)[][] => [
  CSV_HEADER,
  ...rows.flatMap((t) =>
    t.steps.map((s) => [
      s.recordedAt, t.reference, t.email ?? "", capitalize(t.service), capitalize(t.action), CHECKS[t.check].label,
      KINDS[s.kind], capitalize(s.purpose), s.from ?? "", s.fromName ?? "", s.to ?? "", s.toName ?? "",
      s.amount, s.currency, capitalize(s.status), s.bankReference ?? "",
      detailRows(s.details).map((d) => `${d.label}: ${d.value}`).join("; "),
    ]),
  ),
];

export const downloadLedger = (rows: LedgerTransaction[], range: DateRange) =>
  downloadCsv(`ledger-${range.startDate}-to-${range.endDate}.csv`, ledgerLines(rows));

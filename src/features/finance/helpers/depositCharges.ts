import type { DateRange, DepositChargeRow } from "@/lib/api/depositCharge";

/** Today's date in Lagos, like 2026-12-22. */
export const lagosToday = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date());

export const presetRange = (preset: "today" | "week" | "month"): DateRange => {
  const endDate = lagosToday();
  if (preset === "today") return { startDate: endDate, endDate };
  if (preset === "month") return { startDate: `${endDate.slice(0, 7)}-01`, endDate };
  const start = new Date(`${endDate}T00:00:00Z`);
  start.setUTCDate(start.getUTCDate() - 6);
  return { startDate: start.toISOString().slice(0, 10), endDate };
};

/** The first problem with the dates, or null when they can be used. */
export const rangeError = ({ startDate, endDate }: DateRange): string | null => {
  if (!startDate || !endDate) return "Choose both dates.";
  if (startDate > endDate) return "The first date must come before the last one.";
  const days = (new Date(endDate).getTime() - new Date(startDate).getTime()) / 86_400_000;
  return days >= 366 ? "Choose a period of one year or less." : null;
};

const csvCell = (value: string | number) => {
  // A leading = + - @ would run as a formula when the file is opened in Excel.
  const text = typeof value === "number" ? value.toFixed(2) : /^\s*[=+@-]/.test(value) ? `'${value}` : value;
  return `"${text.replace(/"/g, '""')}"`;
};

export const downloadCsv = (fileName: string, lines: (string | number)[][]) => {
  const csv = lines.map((line) => line.map(csvCell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

export const downloadDepositCharges = (rows: DepositChargeRow[], range: DateRange) => {
  const header = [
    "Date and time", "User", "Transaction ID", "Option", "Deposit (NGN)", "User paid (NGN)",
    "Bank fee covered (NGN)", "VAT and stamp duty covered (NGN)", "Total covered (NGN)",
  ];
  const lines = rows.map((r) => [
    r.depositedAt, r.email, r.transactionId ?? "", r.optionLabel, r.amount, r.userPaid,
    r.coveredFee, r.coveredTaxes, r.covered,
  ]);
  downloadCsv(`deposit-charges-${range.startDate}-to-${range.endDate}.csv`, [header, ...lines]);
};

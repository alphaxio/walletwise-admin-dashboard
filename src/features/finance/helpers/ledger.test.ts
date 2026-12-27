import { describe, expect, it } from "vitest";

import type { LedgerTransaction } from "@/lib/api/ledger";

import { accountLabel, detailRows, formatMoney, ledgerLines } from "./ledger";

describe("ledger helpers", () => {
  it("names the accounts we know and shows the number of the others", () => {
    expect(accountLabel("0111669972", "Company account")).toBe("Company account (0111669972)");
    expect(accountLabel("wallet", "Wallet")).toBe("Wallet");
    expect(accountLabel("5015107134", null)).toBe("5015107134");
    expect(accountLabel(null, null)).toBe("—");
  });

  it("does not show naira for another currency", () => {
    expect(formatMoney(16000, "NGN")).toBe("₦16,000.00");
    expect(formatMoney(10, "USD")).toBe("USD 10.00");
  });

  it("skips empty details but keeps zero", () => {
    expect(detailRows({ bankFee: 0, bankVat: null, someNewThing: "x" })).toEqual([
      { label: "Bank fee (₦)", value: "0" },
      { label: "Some new thing", value: "x" },
    ]);
    expect(detailRows(null)).toEqual([]);
  });

  it("exports one line per step", () => {
    const step = {
      id: "1", recordedAt: "2026-12-27 10:00:00", purpose: "card top-up", from: null, fromName: null, to: null, toName: null,
      amount: 16000, currency: "NGN", status: "successful" as const, bankReference: null, details: null,
    };
    const transaction: LedgerTransaction = {
      reference: "T1", happenedAt: step.recordedAt, email: "a@b.c", service: "virtual card", action: "card top-up",
      amount: 16000, currency: "NGN", check: "balanced",
      steps: [{ ...step, kind: "wallet" }, { ...step, id: "2", kind: "bank" }],
    };
    const lines = ledgerLines([transaction]);
    expect(lines).toHaveLength(3);
    expect(lines.every((line) => line.length === lines[0].length)).toBe(true);
    expect(lines[2]).toContain("Bank transfer");
  });
});

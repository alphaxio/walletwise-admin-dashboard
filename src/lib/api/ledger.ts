import { axiosInstance } from "../axiosInstance";
import type { DateRange } from "./depositCharge";

export type LedgerCheck = "balanced" | "refunded" | "pending" | "failed" | "unbalanced";

export type LedgerStep = {
  id: string;
  recordedAt: string;
  kind: "wallet" | "bank" | "kept" | "covered";
  purpose: string;
  from: string | null;
  fromName: string | null;
  to: string | null;
  toName: string | null;
  amount: number;
  currency: string;
  status: "successful" | "failed" | "pending";
  bankReference: string | null;
  details: Record<string, unknown> | null;
};

export type LedgerTransaction = {
  reference: string;
  happenedAt: string;
  email: string | null;
  service: string;
  action: string;
  amount: number;
  currency: string;
  check: LedgerCheck;
  steps: LedgerStep[];
};

export type LedgerSummary = Record<LedgerCheck | "total" | "toCompany" | "fromCompany", number>;

export type LedgerPage = {
  summary: LedgerSummary;
  total: number;
  page: number;
  limit: number;
  items: LedgerTransaction[];
  /** True only for the one admin allowed to use the on/off switch. */
  canControl: boolean;
};

export type LedgerFilters = DateRange & { search: string; check: LedgerCheck | "all" };

export type LedgerSwitch = { on: boolean; updatedAt: string | null; updatedBy: string | null };

export const getLedger = async (params: LedgerFilters & { page: number; limit: number }): Promise<LedgerPage> => {
  const { data } = await axiosInstance.get("/admin/ledger", { params });
  return data?.data;
};

export const getLedgerSwitch = async (): Promise<LedgerSwitch> => {
  const { data } = await axiosInstance.get("/admin/ledger/switch");
  return data?.data;
};

export const updateLedgerSwitch = async (on: boolean): Promise<{ message?: string }> => {
  const { data } = await axiosInstance.put("/admin/ledger/switch", { on });
  return data;
};

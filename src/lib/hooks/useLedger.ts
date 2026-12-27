import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { toast } from "@/lib/toast";

import {
  type LedgerCheck,
  type LedgerFilters,
  type LedgerStep,
  type LedgerTransaction,
  getLedger,
  getLedgerSwitch,
  updateLedgerSwitch,
} from "../api/ledger";
import { promiseErrorFunction } from "../helpers/promiseError";
import { ApiErrorResponse } from "../types";

export type { LedgerCheck, LedgerFilters, LedgerStep, LedgerTransaction };

const LEDGER_QUERY_KEY = ["ledger"];
const SWITCH_QUERY_KEY = ["ledger switch"];
const EXPORT_PAGE_SIZE = 500;

export const useLedger = (params: LedgerFilters & { page: number; limit: number }) =>
  useQuery({
    queryKey: [...LEDGER_QUERY_KEY, params],
    queryFn: () => getLedger(params),
    placeholderData: keepPreviousData,
  });

/** Every transaction matching the filters, read page by page. */
export const useAllLedger = () =>
  useMutation({
    mutationFn: async (filters: LedgerFilters) => {
      const rows: LedgerTransaction[] = [];
      for (let page = 1; ; page += 1) {
        const batch = await getLedger({ ...filters, page, limit: EXPORT_PAGE_SIZE });
        rows.push(...batch.items);
        if (batch.items.length < EXPORT_PAGE_SIZE) return rows;
      }
    },
    onError: () => {
      toast.error("Could not export the ledger. Please try again.");
    },
  });

export const useLedgerSwitch = () =>
  useQuery({ queryKey: SWITCH_QUERY_KEY, queryFn: getLedgerSwitch, retry: false });

export const useUpdateLedgerSwitch = (onDone?: () => void) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateLedgerSwitch,
    onSuccess: (data) => {
      toast.success(data?.message || "Ledger updated.");
      queryClient.invalidateQueries({ queryKey: SWITCH_QUERY_KEY });
      onDone?.();
    },
    onError: (error: ApiErrorResponse) => {
      promiseErrorFunction(error);
    },
  });
};

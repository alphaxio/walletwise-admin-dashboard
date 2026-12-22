import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { toast } from "@/lib/toast";

import {
  type DateRange,
  type DepositChargeOption,
  type DepositChargeRow,
  type DepositListParams,
  getDepositCharge,
  getDepositChargeHistory,
  getDepositChargeList,
  getDepositChargeSummary,
  updateDepositCharge,
} from "../api/depositCharge";
import { promiseErrorFunction } from "../helpers/promiseError";
import { ApiErrorResponse } from "../types";

export type { DateRange, DepositChargeOption };

export const DEPOSIT_CHARGE_QUERY_KEY = ["deposit charge setting"];

export const useDepositCharge = () =>
  useQuery({ queryKey: DEPOSIT_CHARGE_QUERY_KEY, queryFn: getDepositCharge, retry: false });

export const useDepositChargeSummary = (range: DateRange) =>
  useQuery({
    queryKey: [...DEPOSIT_CHARGE_QUERY_KEY, "summary", range],
    queryFn: () => getDepositChargeSummary(range),
  });

export const useDepositChargeList = (params: DepositListParams) =>
  useQuery({
    queryKey: [...DEPOSIT_CHARGE_QUERY_KEY, "deposits", params],
    queryFn: () => getDepositChargeList(params),
    placeholderData: keepPreviousData,
  });

const EXPORT_PAGE_SIZE = 1000;

/** Every deposit matching the filters, read page by page. */
export const useAllDepositCharges = () =>
  useMutation({
    mutationFn: async (filters: DateRange & { option: DepositChargeOption | "all" }) => {
      const rows: DepositChargeRow[] = [];
      for (let page = 1; ; page += 1) {
        const batch = await getDepositChargeList({ ...filters, page, limit: EXPORT_PAGE_SIZE });
        rows.push(...batch.items);
        if (batch.items.length < EXPORT_PAGE_SIZE) return rows;
      }
    },
    onError: () => {
      toast.error("Could not export the deposits. Please try again.");
    },
  });

export const useDepositChargeHistory = () =>
  useQuery({ queryKey: [...DEPOSIT_CHARGE_QUERY_KEY, "history"], queryFn: getDepositChargeHistory });

export const useUpdateDepositCharge = (onDone?: () => void) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateDepositCharge,
    onSuccess: (data) => {
      toast.success(data?.message || "Deposit charge updated.");
      queryClient.invalidateQueries({ queryKey: DEPOSIT_CHARGE_QUERY_KEY });
      onDone?.();
    },
    onError: (error: ApiErrorResponse) => {
      promiseErrorFunction(error);
    },
  });
};

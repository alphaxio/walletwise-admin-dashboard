import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { toast } from "@/lib/toast";

import { getDepositCharge, updateDepositCharge } from "../api/depositCharge";
import { promiseErrorFunction } from "../helpers/promiseError";
import { ApiErrorResponse } from "../types";

export const DEPOSIT_CHARGE_QUERY_KEY = ["deposit charge setting"];

export const useDepositCharge = () =>
  useQuery({ queryKey: DEPOSIT_CHARGE_QUERY_KEY, queryFn: getDepositCharge, retry: false });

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

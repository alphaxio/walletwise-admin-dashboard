import { axiosInstance } from "../axiosInstance";

export type DepositChargeMode = "full" | "provider_fee" | "free";

export type DepositChargeSetting = {
  mode: DepositChargeMode | null;
  updatedAt: string | null;
  updatedBy: string | null;
  options: { value: DepositChargeMode; label: string }[];
  canChange: boolean;
};

export const getDepositCharge = async (): Promise<DepositChargeSetting> => {
  const { data } = await axiosInstance.get("/admin/settings/deposit-charge");
  return data?.data;
};

export const updateDepositCharge = async (mode: DepositChargeMode) => {
  const { data } = await axiosInstance.put("/admin/settings/deposit-charge", { mode });
  return data;
};

export type DepositChargeOption = DepositChargeMode | "first_deposit";

export type DepositChargeSums = {
  deposits: number;
  amount: number;
  userPaid: number;
  coveredFee: number;
  coveredTaxes: number;
  covered: number;
};

export type DepositChargeSummary = {
  startDate: string;
  endDate: string;
  totals: DepositChargeSums;
  byOption: ({ option: DepositChargeOption; label: string } & DepositChargeSums)[];
  byDay: ({ day: string } & DepositChargeSums)[];
};

export type DepositChargeRow = {
  id: number;
  transactionId: string | null;
  email: string;
  depositedAt: string;
  amount: number;
  userPaid: number;
  coveredFee: number;
  coveredTaxes: number;
  covered: number;
  option: DepositChargeOption;
  optionLabel: string;
};

export type DepositChargeList = { total: number; page: number; limit: number; items: DepositChargeRow[] };

export type DepositChargeChange = { id: string; change: string; changedAt: string; changedBy: string };

export type DateRange = { startDate: string; endDate: string };
export type DepositListParams = DateRange & { option: DepositChargeOption | "all"; page: number; limit: number };

export const getDepositChargeSummary = async (params: DateRange): Promise<DepositChargeSummary> => {
  const { data } = await axiosInstance.get("/admin/settings/deposit-charge/summary", { params });
  return data?.data;
};

export const getDepositChargeList = async (params: DepositListParams): Promise<DepositChargeList> => {
  const { data } = await axiosInstance.get("/admin/settings/deposit-charge/deposits", { params });
  return data?.data;
};

export const getDepositChargeHistory = async (): Promise<DepositChargeChange[]> => {
  const { data } = await axiosInstance.get("/admin/settings/deposit-charge/history");
  return data?.data;
};

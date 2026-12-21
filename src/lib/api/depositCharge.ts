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

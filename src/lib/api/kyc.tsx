import { axiosInstance } from "../axiosInstance";
import { fetchDataProps } from "../types";

export const getAllKYC = async ({
  currentPage,
  limit,
  search,
  tier,
  status,
}: fetchDataProps) => {
  try {
    const params = new URLSearchParams();
    params.set("page", currentPage.toString());
    params.set("limit", limit.toString());

    if (search) params.set("search", search);
    if (tier) params.set("tier", tier.toString());
    if (status) params.set("status", status);
    const url = `/kyc?${params.toString()}`;
    const { data } = await axiosInstance.get(url);
    return data?.data;
  } catch (error) {
    throw error;
  }
};

export const getKycInfo = async ({ kycId }: { kycId: string }) => {
  try {
    const url = `/kyc/${kycId}`;
    const { data } = await axiosInstance.get(url);
    return data?.data;
  } catch (error) {
    throw error;
  }
};

export type KycDocument = "passport" | "validID" | "proofOfAddress";

export const KYC_DOCUMENT_LABELS: Record<KycDocument, string> = {
  passport: "Passport photo",
  validID: "Valid ID",
  proofOfAddress: "Proof of address",
};

export const updateKycStatus = async ({
  kycId,
  action,
  message,
  wrongDocuments,
}: {
  kycId: string;
  action: "decline" | "approve";
  message: string;
  // Decline only: which documents were wrong. Empty: the user re-uploads all 3.
  wrongDocuments?: KycDocument[];
}) => {
  try {
    const url = `/kyc/${kycId}/status`;
    const { data } = await axiosInstance.patch(url, {
      action,
      message,
      ...(action === "decline" && wrongDocuments?.length ? { wrongDocuments } : {}),
    });
    return data;
  } catch (error) {
    throw error;
  }
};

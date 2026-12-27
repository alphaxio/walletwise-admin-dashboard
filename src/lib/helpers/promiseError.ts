import { toast } from "@/lib/toast";
import { ApiErrorResponse } from "../types";

const NO_REPLY_CODES = ["ERR_NETWORK", "ECONNABORTED", "ETIMEDOUT"];

export const promiseErrorFunction = (error: ApiErrorResponse) => {
  const { response } = error || {};
  const { data } = response || {};
  const { errors, message } = data || {};

  if (Array.isArray(errors) && errors.length > 0 && errors[0]?.message) {
    return toast.error(errors[0].message);
  }

  if (message) {
    return toast.error(message);
  }

  // No reply at all: the request never reached the server, or it timed out.
  if (!response && NO_REPLY_CODES.includes(error?.code ?? "")) {
    return toast.error(
      "Could not reach the server. Check your internet connection and try again."
    );
  }

  return toast.error("Internal Server Error! Please contact support.");
};

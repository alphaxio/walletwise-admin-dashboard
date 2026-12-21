"use client";

import { Wallet } from "lucide-react";
import { useState } from "react";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { DepositChargeMode } from "@/lib/api/depositCharge";
import { useDepositCharge, useUpdateDepositCharge } from "@/lib/hooks/useDepositCharge";

const DESCRIPTIONS: Record<DepositChargeMode, string> = {
  full: "Users pay the whole bank charge: bank fee + VAT + stamp duty.",
  provider_fee: "Users pay only the bank fee (₦50). WalletWise covers VAT and stamp duty.",
  free: "Users pay nothing. WalletWise covers the whole bank charge.",
};

/** Lets Admins choose what users pay when money comes into their account. Shown on the Security page. */
const DepositChargeCard = () => {
  const { data, isLoading, isError } = useDepositCharge();
  const [pending, setPending] = useState<DepositChargeMode | null>(null);
  const { mutate, isPending } = useUpdateDepositCharge(() => setPending(null));

  if (isLoading || isError || !data || !data.canChange) return null;

  const labelOf = (mode: DepositChargeMode | null) =>
    data.options.find((o) => o.value === mode)?.label ?? "Not set";

  return (
    <section className="mb-10 rounded-md border p-6">
      <div className="mb-3 flex items-center gap-2">
        <Wallet className="h-5 w-5" />
        <h2 className="text-lg font-semibold">Deposit charges</h2>
      </div>

      <p className="mb-4 text-sm text-gray-600 dark:text-gray-300">
        What users pay when money comes into their account. Changes apply to new deposits within a minute.
        Transfers out are not affected.
      </p>

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        {data.options.map((option) => {
          const selected = data.mode === option.value;
          return (
            <button
              key={option.value}
              type="button"
              disabled={selected || isPending}
              onClick={() => setPending(option.value)}
              className={`rounded-md border p-4 text-left transition ${
                selected ? "border-primary ring-2 ring-primary" : "hover:border-primary/60"
              }`}
            >
              <div className="mb-1 flex items-center justify-between">
                <span className="font-medium">{option.label}</span>
                {selected && <span className="text-xs font-medium text-primary">Current</span>}
              </div>
              <p className="text-xs text-gray-600 dark:text-gray-300">{DESCRIPTIONS[option.value]}</p>
            </button>
          );
        })}
      </div>

      {data.updatedBy && data.updatedAt && (
        <p className="text-xs text-gray-500">
          Last changed by {data.updatedBy} on {new Date(data.updatedAt).toLocaleString("en-NG")}
        </p>
      )}

      <AlertDialog open={pending !== null} onOpenChange={(open) => !open && !isPending && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Change deposit charges to &quot;{labelOf(pending)}&quot;?</AlertDialogTitle>
            <AlertDialogDescription>
              {pending ? DESCRIPTIONS[pending] : ""} This applies to every new deposit.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <Button disabled={isPending || !pending} onClick={() => pending && mutate(pending)}>
              {isPending ? "Saving..." : "Yes, change it"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
};

export default DepositChargeCard;

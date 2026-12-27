"use client";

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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useLedgerSwitch, useUpdateLedgerSwitch } from "@/lib/hooks/useLedger";

/** Turns ledger recording on or off. Rendered only for the owner; the server refuses everyone else. */
export default function LedgerSwitchCard() {
  const { data, isLoading, isError, refetch } = useLedgerSwitch();
  const [confirming, setConfirming] = useState(false);
  const { mutate, isPending } = useUpdateLedgerSwitch(() => setConfirming(false));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-3">
          Ledger recording
          {data && <Badge variant={data.on ? "default" : "secondary"}>{data.on ? "On" : "Off"}</Badge>}
        </CardTitle>
        <CardDescription>Only you can see and use this switch. Turning it off does not affect the app or any payment.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-4">
        {isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}
        {isError && (
          <p className="text-sm text-red-600">
            Could not load the switch.{" "}
            <button type="button" className="underline" onClick={() => refetch()}>
              Try again
            </button>
          </p>
        )}
        {data && (
          <>
            <Button size="sm" variant={data.on ? "outline" : "default"} onClick={() => setConfirming(true)}>
              {data.on ? "Turn off" : "Turn on"}
            </Button>
            {data.updatedAt && (
              <p className="text-xs text-muted-foreground">
                Last changed by {data.updatedBy ?? "unknown"} on{" "}
                {new Date(data.updatedAt).toLocaleString("en-NG", { timeZone: "Africa/Lagos" })}
              </p>
            )}
          </>
        )}
      </CardContent>

      {data && (
        <AlertDialog open={confirming} onOpenChange={(open) => !isPending && setConfirming(open)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Turn the ledger {data.on ? "off" : "on"}?</AlertDialogTitle>
              <AlertDialogDescription>
                {data.on
                  ? "Transactions that happen while it is off will not be in the ledger. What is already recorded stays."
                  : "New transactions will be recorded within a minute."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
              <Button disabled={isPending} onClick={() => mutate(!data.on)}>
                {isPending ? "Saving…" : data.on ? "Yes, turn it off" : "Yes, turn it on"}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </Card>
  );
}

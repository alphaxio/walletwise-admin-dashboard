"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  type DateRange,
  type DepositChargeOption,
  useAllDepositCharges,
  useDepositChargeHistory,
  useDepositChargeList,
  useDepositChargeSummary,
} from "@/lib/hooks/useDepositCharge";

import { downloadDepositCharges, lagosToday, presetRange, rangeError } from "../../helpers/depositCharges";
import { formatNaira } from "../../helpers/walletAdjustments";

const PAGE_SIZE = 20;

const PRESETS = [
  { value: "today", label: "Today" },
  { value: "week", label: "Last 7 days" },
  { value: "month", label: "This month" },
] as const;

const OPTIONS: { value: DepositChargeOption | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "full", label: "Full charge" },
  { value: "provider_fee", label: "Bank fee only" },
  { value: "free", label: "Free" },
  { value: "first_deposit", label: "First deposit free" },
];

const Stat = ({ label, value, hint }: { label: string; value: string; hint?: string }) => (
  <div className="rounded-lg border p-4">
    <p className="text-xs uppercase text-muted-foreground">{label}</p>
    <p className="mt-1 text-xl font-semibold">{value}</p>
    {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
  </div>
);

const MessageRow = ({ span, children }: { span: number; children: React.ReactNode }) => (
  <TableRow>
    <TableCell colSpan={span} className="text-center text-muted-foreground">
      {children}
    </TableCell>
  </TableRow>
);

export default function DepositCharges() {
  const [range, setRange] = useState<DateRange>(() => presetRange("month"));
  const [draft, setDraft] = useState<DateRange>(range);
  const [option, setOption] = useState<DepositChargeOption | "all">("all");
  const [page, setPage] = useState(1);

  const summary = useDepositChargeSummary(range);
  const list = useDepositChargeList({ ...range, option, page, limit: PAGE_SIZE });
  const history = useDepositChargeHistory();
  const exporter = useAllDepositCharges();

  const totals = summary.data?.totals;
  const pages = list.data ? Math.max(Math.ceil(list.data.total / PAGE_SIZE), 1) : 1;
  const problem = rangeError(draft);

  const applyRange = (next: DateRange) => {
    setRange(next);
    setDraft(next);
    setPage(1);
  };

  const exportRows = () =>
    exporter.mutate({ ...range, option }, { onSuccess: (rows) => downloadDepositCharges(rows, range) });

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>What WalletWise covered on deposits</CardTitle>
          <CardDescription>
            Bank charges users did not pay because of the option in use when their deposit came in.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => {
                const preset = presetRange(p.value);
                const active = preset.startDate === range.startDate && preset.endDate === range.endDate;
                return (
                  <Button key={p.value} size="sm" variant={active ? "default" : "outline"} onClick={() => applyRange(preset)}>
                    {p.label}
                  </Button>
                );
              })}
            </div>
            <div className="space-y-1">
              <Label htmlFor="charges-from">From</Label>
              <Input
                id="charges-from"
                type="date"
                max={lagosToday()}
                value={draft.startDate}
                onChange={(e) => setDraft({ ...draft, startDate: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="charges-to">To</Label>
              <Input
                id="charges-to"
                type="date"
                max={lagosToday()}
                value={draft.endDate}
                onChange={(e) => setDraft({ ...draft, endDate: e.target.value })}
              />
            </div>
            <Button size="sm" disabled={problem !== null} onClick={() => applyRange(draft)}>
              Show
            </Button>
            {problem && <p className="text-sm text-red-600">{problem}</p>}
          </div>

          {summary.isError && (
            <p className="text-sm text-red-600">
              Could not load the totals.{" "}
              <button type="button" className="underline" onClick={() => summary.refetch()}>
                Try again
              </button>
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat
              label="Total covered"
              value={formatNaira(totals?.covered)}
              hint={totals ? `${totals.deposits.toLocaleString("en-NG")} deposits` : undefined}
            />
            <Stat label="Bank fee covered" value={formatNaira(totals?.coveredFee)} />
            <Stat label="VAT and stamp duty covered" value={formatNaira(totals?.coveredTaxes)} />
            <Stat
              label="Users paid"
              value={formatNaira(totals?.userPaid)}
              hint={totals ? `On ${formatNaira(totals.amount)} deposited` : undefined}
            />
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <div className="space-y-2">
              <h3 className="font-medium">By option</h3>
              <div className="overflow-x-auto rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Option</TableHead>
                      <TableHead className="text-right">Deposits</TableHead>
                      <TableHead className="text-right">Users paid</TableHead>
                      <TableHead className="text-right">We covered</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {summary.isLoading && <MessageRow span={4}>Loading…</MessageRow>}
                    {summary.data?.byOption.map((o) => (
                      <TableRow key={o.option}>
                        <TableCell>{o.label}</TableCell>
                        <TableCell className="text-right">{o.deposits.toLocaleString("en-NG")}</TableCell>
                        <TableCell className="text-right">{formatNaira(o.userPaid)}</TableCell>
                        <TableCell className="text-right font-medium">{formatNaira(o.covered)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="font-medium">By day</h3>
              <div className="max-h-[320px] overflow-auto rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Day</TableHead>
                      <TableHead className="text-right">Deposits</TableHead>
                      <TableHead className="text-right">Users paid</TableHead>
                      <TableHead className="text-right">We covered</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {summary.isLoading && <MessageRow span={4}>Loading…</MessageRow>}
                    {summary.data?.byDay.length === 0 && <MessageRow span={4}>No deposits in this period</MessageRow>}
                    {summary.data?.byDay.map((d) => (
                      <TableRow key={d.day}>
                        <TableCell className="whitespace-nowrap">{d.day}</TableCell>
                        <TableCell className="text-right">{d.deposits.toLocaleString("en-NG")}</TableCell>
                        <TableCell className="text-right">{formatNaira(d.userPaid)}</TableCell>
                        <TableCell className="text-right font-medium">{formatNaira(d.covered)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Deposits</CardTitle>
          <CardDescription>Every deposit in the period above, with what the user paid and what we covered.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {OPTIONS.map((o) => (
                <Button
                  key={o.value}
                  size="sm"
                  variant={option === o.value ? "default" : "outline"}
                  onClick={() => {
                    setOption(o.value);
                    setPage(1);
                  }}
                >
                  {o.label}
                </Button>
              ))}
            </div>
            <Button size="sm" variant="outline" disabled={exporter.isPending || !list.data?.total} onClick={exportRows}>
              {exporter.isPending ? "Exporting…" : "Export CSV"}
            </Button>
          </div>

          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>When</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Option</TableHead>
                  <TableHead className="text-right">Deposit</TableHead>
                  <TableHead className="text-right">User paid</TableHead>
                  <TableHead className="text-right">Bank fee covered</TableHead>
                  <TableHead className="text-right">VAT and stamp duty covered</TableHead>
                  <TableHead className="text-right">Total covered</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.isLoading && <MessageRow span={8}>Loading…</MessageRow>}
                {list.isError && <MessageRow span={8}>Could not load the deposits</MessageRow>}
                {list.data?.items.length === 0 && <MessageRow span={8}>No deposits to show</MessageRow>}
                {list.data?.items.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell className="whitespace-nowrap">{d.depositedAt}</TableCell>
                    <TableCell className="max-w-[240px] truncate" title={d.email}>{d.email}</TableCell>
                    <TableCell className="whitespace-nowrap">{d.optionLabel}</TableCell>
                    <TableCell className="text-right">{formatNaira(d.amount)}</TableCell>
                    <TableCell className="text-right">{formatNaira(d.userPaid)}</TableCell>
                    <TableCell className="text-right">{formatNaira(d.coveredFee)}</TableCell>
                    <TableCell className="text-right">{formatNaira(d.coveredTaxes)}</TableCell>
                    <TableCell className="text-right font-medium">{formatNaira(d.covered)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="flex items-center justify-end gap-3">
            <span className="text-sm text-muted-foreground">Page {page} of {pages}</span>
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
            <Button size="sm" variant="outline" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Changes to this setting</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>When</TableHead>
                  <TableHead>By</TableHead>
                  <TableHead>Change</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {history.isLoading && <MessageRow span={3}>Loading…</MessageRow>}
                {history.isError && <MessageRow span={3}>Could not load the changes</MessageRow>}
                {history.data?.length === 0 && <MessageRow span={3}>No changes yet</MessageRow>}
                {history.data?.map((h) => (
                  <TableRow key={h.id}>
                    <TableCell className="whitespace-nowrap">
                      {new Date(h.changedAt).toLocaleString("en-NG", { timeZone: "Africa/Lagos" })}
                    </TableCell>
                    <TableCell>{h.changedBy}</TableCell>
                    <TableCell>{h.change}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

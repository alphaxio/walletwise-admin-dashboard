"use client";

import { type FormEvent, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { type LedgerFilters, type LedgerTransaction, useAllLedger, useLedger } from "@/lib/hooks/useLedger";

import { lagosToday, presetRange, rangeError } from "../../helpers/depositCharges";
import { CHECKS, capitalize, downloadLedger, formatMoney } from "../../helpers/ledger";
import { formatNaira } from "../../helpers/walletAdjustments";
import CheckBadge from "./CheckBadge";
import LedgerJourney from "./LedgerJourney";
import LedgerSwitchCard from "./LedgerSwitchCard";

const PAGE_SIZE = 20;
const COLUMNS = 6;

const PRESETS = [
  { value: "today", label: "Today" },
  { value: "week", label: "Last 7 days" },
  { value: "month", label: "This month" },
] as const;

const CHECK_FILTERS: { value: LedgerFilters["check"]; label: string }[] = [
  { value: "all", label: "All" },
  { value: "balanced", label: CHECKS.balanced.label },
  { value: "refunded", label: CHECKS.refunded.label },
  { value: "pending", label: CHECKS.pending.label },
  { value: "failed", label: CHECKS.failed.label },
  { value: "unbalanced", label: CHECKS.unbalanced.label },
];

const Stat = ({ label, value, hint }: { label: string; value: string; hint: string }) => (
  <div className="rounded-lg border p-4">
    <p className="text-xs uppercase text-muted-foreground">{label}</p>
    <p className="mt-1 text-xl font-semibold">{value}</p>
    <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
  </div>
);

const MessageRow = ({ children }: { children: React.ReactNode }) => (
  <TableRow>
    <TableCell colSpan={COLUMNS} className="text-center text-muted-foreground">
      {children}
    </TableCell>
  </TableRow>
);

const count = (n: number | undefined) => (n === undefined ? "—" : n.toLocaleString("en-NG"));

export default function Ledger() {
  const [filters, setFilters] = useState<LedgerFilters>(() => ({ ...presetRange("month"), search: "", check: "all" }));
  const [draft, setDraft] = useState(filters);
  const [page, setPage] = useState(1);
  const [opened, setOpened] = useState<LedgerTransaction | null>(null);

  const { data, isLoading, isError, refetch } = useLedger({ ...filters, page, limit: PAGE_SIZE });
  const exporter = useAllLedger();

  const summary = data?.summary;
  const pages = data ? Math.max(Math.ceil(data.total / PAGE_SIZE), 1) : 1;
  const problem = rangeError(draft);

  const apply = (change: Partial<LedgerFilters>) => {
    const next = { ...filters, ...change };
    setFilters(next);
    setDraft(next);
    setPage(1);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!problem) apply({ ...draft, check: filters.check, search: draft.search.trim() });
  };

  const exportRows = () => exporter.mutate(filters, { onSuccess: (rows) => downloadLedger(rows, filters) });

  return (
    <div className="space-y-6">
      {data?.canControl && <LedgerSwitchCard />}

      <Card>
        <CardHeader>
          <CardTitle>Transactions</CardTitle>
          <CardDescription>
            Click a transaction to see where its money went. It covers virtual cards, bank transfers, deposits, usertag transfers and bills.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => {
                const preset = presetRange(p.value);
                const active = preset.startDate === filters.startDate && preset.endDate === filters.endDate;
                return (
                  <Button key={p.value} type="button" size="sm" variant={active ? "default" : "outline"} onClick={() => apply(preset)}>
                    {p.label}
                  </Button>
                );
              })}
            </div>
            <div className="space-y-1">
              <Label htmlFor="ledger-from">From</Label>
              <Input
                id="ledger-from"
                type="date"
                max={lagosToday()}
                value={draft.startDate}
                onChange={(e) => setDraft({ ...draft, startDate: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="ledger-to">To</Label>
              <Input
                id="ledger-to"
                type="date"
                max={lagosToday()}
                value={draft.endDate}
                onChange={(e) => setDraft({ ...draft, endDate: e.target.value })}
              />
            </div>
            <div className="min-w-[240px] flex-1 space-y-1">
              <Label htmlFor="ledger-search">Search</Label>
              <Input
                id="ledger-search"
                maxLength={100}
                placeholder="Email, reference, account or type, like deposit"
                value={draft.search}
                onChange={(e) => setDraft({ ...draft, search: e.target.value })}
              />
            </div>
            <Button type="submit" size="sm" disabled={problem !== null}>
              Show
            </Button>
            {problem && <p className="text-sm text-red-600">{problem}</p>}
          </form>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Transactions" value={count(summary?.total)} hint={`${count(summary?.balanced)} balanced, ${count(summary?.refunded)} refunded`} />
            <Stat
              label="Need checking"
              value={count(summary && summary.pending + summary.failed + summary.unbalanced)}
              hint={`${count(summary?.failed)} failed, ${count(summary?.pending)} pending, ${count(summary?.unbalanced)} not balanced`}
            />
            <Stat label="Into company account" value={formatNaira(summary?.toCompany)} hint="Successful bank transfers" />
            <Stat label="Out of company account" value={formatNaira(summary?.fromCompany)} hint="Successful bank transfers" />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {CHECK_FILTERS.map((f) => (
                <Button
                  key={f.value}
                  size="sm"
                  variant={filters.check === f.value ? "default" : "outline"}
                  onClick={() => {
                    setFilters({ ...filters, check: f.value });
                    setPage(1);
                  }}
                >
                  {f.label}
                </Button>
              ))}
            </div>
            <Button size="sm" variant="outline" disabled={exporter.isPending || !data?.total} onClick={exportRows}>
              {exporter.isPending ? "Exporting…" : "Export for Excel"}
            </Button>
          </div>

          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>When</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Result</TableHead>
                  <TableHead>
                    <span className="sr-only">Details</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading && <MessageRow>Loading…</MessageRow>}
                {isError && (
                  <MessageRow>
                    Could not load the ledger.{" "}
                    <button type="button" className="underline" onClick={() => refetch()}>
                      Try again
                    </button>
                  </MessageRow>
                )}
                {!isError && data?.items.length === 0 && <MessageRow>Nothing recorded in this period</MessageRow>}
                {!isError &&
                  data?.items.map((t) => (
                    <TableRow key={t.reference} className="cursor-pointer" onClick={() => setOpened(t)}>
                      <TableCell className="whitespace-nowrap">{t.happenedAt.slice(0, 16)}</TableCell>
                      <TableCell className="max-w-[240px] truncate" title={t.email ?? undefined}>{t.email ?? "—"}</TableCell>
                      <TableCell className="whitespace-nowrap">{capitalize(t.action)}</TableCell>
                      <TableCell className="text-right font-medium">{formatMoney(t.amount, t.currency)}</TableCell>
                      <TableCell><CheckBadge check={t.check} /></TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" variant="ghost" aria-label={`View ${t.action} ${t.reference}`}>View</Button>
                      </TableCell>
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

      <LedgerJourney transaction={opened} onClose={() => setOpened(null)} />
    </div>
  );
}

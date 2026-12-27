"use client";

import { useId, useState } from 'react';
import Link from 'next/link';
import { ArrowUpDown, Coins, Download, Ticket, TrendingUp, Users } from 'lucide-react';
import { Area, Bar, BarChart, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { chartPoints, compactMoney, lagosDate, money, months, percent } from './data';
import { useGreeting } from './useGreeting';
import { useOverviewV2, type TransactionSortKey } from './useOverviewV2';
import { defaultSummaryFilter, summaryPeriods, summarySelection, type SummaryPeriod } from './summaryFilter';
import { ActiveUsersSkeleton, Placeholder, RevenueSkeleton, ServicesSkeleton, SummarySkeleton, TransactionRowsSkeleton } from './OverviewSkeletons';

const panel = 'rounded-xl border border-gray-200/80 bg-white dark:border-gray-700 dark:bg-gray-800';
const muted = 'text-gray-500 dark:text-gray-400';
const yearOptions = Array.from({ length: lagosDate().year - 2024 + 1 }, (_, i) => lagosDate().year - i);
function YearSelect({ value, onChange, label }: { value: number; onChange: (year: number) => void; label: string }) {
  return <select aria-label={label} value={value} onChange={e => onChange(Number(e.target.value))} className="rounded-lg border border-gray-200 bg-transparent px-3 py-1.5 text-sm dark:border-gray-600">{yearOptions.map(year => <option key={year} value={year}>{year}</option>)}</select>;
}

export default function OverviewV2() {
  const [year, setYear] = useState(() => lagosDate().year);
  const [activeYear, setActiveYear] = useState(() => lagosDate().year);
  const [metric, setMetric] = useState<'revenue' | 'profit'>('revenue');
  const [sort, setSort] = useState<{ key: TransactionSortKey; ascending: boolean }>({ key: 'date', ascending: false });
  const [summaryFilter, setSummaryFilter] = useState(() => defaultSummaryFilter());
  const selection = summarySelection(summaryFilter);
  const greeting = useGreeting();
  const gradient = useId().replace(/:/g, '');
  const queries = useOverviewV2(year, activeYear, metric, sort, summaryFilter);
  const { canViewFinancials } = queries;
  const summary = queries.summary.data;
  const chart = queries.chart.data;
  const points = chartPoints(chart?.points ?? []);
  const total = chart?.summary.totalMinor;
  const previousTotal = chart?.summary.previousTotalMinor;
  const best = chart?.summary.bestMonth;
  const lowest = chart?.summary.lowestMonth;
  const period = chart ? `Jan to ${months[chart.throughMonth - 1]}` : '—';
  const colors = ['#3182ff', '#ef7900', '#06c65b', '#6026d9', '#ff304a'];
  const services = (queries.services.data?.services ?? []).map((service, index) => ({ name: service.label, amount: service.amountMinor / 100, color: colors[index % colors.length] }));
  const maxServiceAmount = Math.max(0, ...services.map(service => service.amount));
  const activeUsers = [...(queries.activeUsers.data?.months ?? [])].sort((a, b) => a.month - b.month).map(point => ({ month: months[point.month - 1], users: point.activeUsers }));
  const sortedTransactions = queries.transactions.data?.transactions ?? [];
  const exportReport = () => {
    if (!canViewFinancials) return;
    const rows = [['Year', 'Metric', 'Month', 'Current (NGN)', 'Previous (NGN)'], ...points.map(point => [year, metric, point.month, point.current ?? '', point.previous])];
    const url = URL.createObjectURL(new Blob([rows.map(row => row.join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' }));
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = `overview-${metric}-${year}.csv`; anchor.click(); URL.revokeObjectURL(url);
  };
  const cards = [
    ...(canViewFinancials ? [
    { title: 'Total revenue', value: summary ? compactMoney(summary.revenue.amountMinor / 100) : '—', change: summary?.revenue.changePercent, note: selection.label, Icon: Coins, color: 'bg-blue-100 text-blue-500' },
    { title: 'Total profit', value: summary ? compactMoney(summary.profit.amountMinor / 100) : '—', change: summary?.profit.changePercent, note: selection.label, Icon: TrendingUp, color: 'bg-green-100 text-green-600' },
    ] : []),
    { title: 'Total disputes', value: summary?.disputes.total.toLocaleString() ?? '—', change: undefined, note: summary ? `${summary.disputes.open.toLocaleString()} open, ${summary.disputes.resolved.toLocaleString()} resolved` : selection.label, Icon: Ticket, color: 'bg-red-100 text-red-500' },
    { title: 'New users', value: summary?.users.newInPeriod?.toLocaleString() ?? '—', change: summary?.users.newChangePercent, note: summary ? `${selection.label} · ${summary.users.total.toLocaleString()} users in total` : selection.label, Icon: Users, color: 'bg-violet-100 text-violet-500' },
  ];
  return <div className="min-w-0 max-w-full space-y-4 rounded-xl bg-[#fafafa] p-3 text-gray-900 dark:bg-gray-900 dark:text-gray-100 sm:p-6">
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div><h1 className="text-xl font-semibold">{greeting}</h1><p className={`mt-1 text-sm ${muted}`}>Here’s how WalletWise is performing</p></div>
      {canViewFinancials && <button disabled={!chart || queries.chart.isFetching || queries.chart.isError || !points.length} onClick={exportReport} className={`${panel} flex shrink-0 items-center gap-2 px-4 py-2 text-sm hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-gray-700`}><Download size={16} className="text-violet-600" />Export</button>}
    </header>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-sm font-medium">Account summary</h2>
      <div className="flex min-w-0 flex-wrap items-center gap-3 text-sm">
        <label className="flex items-center gap-2">Period
          <select aria-label="Summary period" value={summaryFilter.period} onChange={event => setSummaryFilter({ ...summaryFilter, period: event.target.value as SummaryPeriod })} className={`${panel} min-h-10 px-3 py-2`}>
            {summaryPeriods.map(period => <option key={period.value} value={period.value}>{period.label}</option>)}
          </select>
        </label>
        {summaryFilter.period === 'year' && <YearSelect label="Summary year" value={summaryFilter.year} onChange={year => setSummaryFilter({ ...summaryFilter, year })} />}
        {summaryFilter.period === 'monthly' && <label className="flex items-center gap-2">Month<input aria-label="Summary month" type="month" min="2024-01" max={lagosDate().date.slice(0, 7)} value={summaryFilter.month} onChange={event => setSummaryFilter({ ...summaryFilter, month: event.target.value })} className={`${panel} min-h-10 min-w-0 px-3 py-2`} /></label>}
        {summaryFilter.period === 'range' && <>
          <label className="flex items-center gap-2">From<input aria-label="Summary start date" type="date" min="2024-01-01" max={summaryFilter.endDate || lagosDate().date} value={summaryFilter.startDate} onChange={event => setSummaryFilter({ ...summaryFilter, startDate: event.target.value })} className={`${panel} min-h-10 min-w-0 px-3 py-2`} /></label>
          <label className="flex items-center gap-2">To<input aria-label="Summary end date" type="date" min={summaryFilter.startDate || '2024-01-01'} max={lagosDate().date} value={summaryFilter.endDate} onChange={event => setSummaryFilter({ ...summaryFilter, endDate: event.target.value })} className={`${panel} min-h-10 min-w-0 px-3 py-2`} /></label>
        </>}
      </div>
    </div>
    {selection.error ? <p role="alert" className="text-sm text-red-600 dark:text-red-400">{selection.error}</p> : <>
    <RequestState query={queries.summary} label="summary" />
    {queries.summary.isPending ? <SummarySkeleton financials={canViewFinancials} /> : <div className={`grid min-w-0 gap-3 sm:grid-cols-2 ${canViewFinancials ? "xl:grid-cols-4" : ""}`}>{cards.map(({ title, value, change, note, Icon, color }) => <section key={title} className={`${panel} min-w-0 p-4`}><div className="flex items-center justify-between gap-2"><h2 className={`text-sm ${muted}`}>{title}</h2><span className={`rounded-lg p-2 ${color}`}><Icon size={17} /></span></div><div className="mt-3 flex flex-wrap items-center gap-2"><p className="text-3xl font-semibold tracking-tight">{value}</p>{change != null && <span className={`flex items-center gap-1 text-xs font-medium ${change < 0 ? "text-red-600" : "text-green-600 dark:text-green-400"}`}><TrendingUp size={12} />{percent(change)}</span>}</div><p className={`mt-3 text-xs ${muted}`}>{note}</p></section>)}</div>}
    </>}
    {canViewFinancials && <section className={`${panel} min-w-0 p-4 sm:p-6`}>
      <div className="flex flex-wrap justify-between gap-4"><div><h2 className={`text-sm ${muted}`}>Total {metric}, {year}</h2><div className="mt-1 flex items-center gap-3"><div className="text-3xl font-semibold">{queries.chart.isPending ? <Placeholder className="h-9 w-32" /> : total == null ? '—' : compactMoney(total / 100)}</div><span className={`text-xs ${(chart?.summary.changePercent ?? 0) < 0 ? "text-red-600" : "text-green-600 dark:text-green-400"}`}>{percent(chart?.summary.changePercent)}</span></div><div className={`mt-1 text-xs ${muted}`}>{queries.chart.isPending ? <Placeholder className="h-4 w-64 max-w-full" /> : `${period}, compared with the same period in ${year - 1}`}</div></div>
        <div className="flex flex-wrap items-start gap-3"><div className="flex items-center gap-3 py-2 text-xs"><span><span className="mr-1 inline-block w-4 border-t-2 border-violet-600" />{year}</span><span><span className="mr-1 inline-block w-4 border-t border-dashed border-gray-500" />{year - 1}</span></div><YearSelect label="Revenue chart year" value={year} onChange={setYear} /><div role="group" aria-label="Chart metric" className="flex rounded-lg bg-gray-100 p-1 dark:bg-gray-900">{(['revenue', 'profit'] as const).map(value => <button key={value} aria-pressed={metric === value} onClick={() => setMetric(value)} className={`rounded-md px-3 py-1 text-xs capitalize ${metric === value ? 'bg-white shadow-sm dark:bg-gray-700' : muted}`}>{value}</button>)}</div></div>
      </div>
      <RequestState query={queries.chart} label={`${metric} chart`} empty={Boolean(chart && !points.some(point => point.current != null || point.previous != null))} />
      {queries.chart.isPending && <RevenueSkeleton />}
      {chart && !queries.chart.isError && <><div className="mt-7 h-72 w-full sm:h-80"><ResponsiveContainer width="100%" height="100%"><ComposedChart data={points} margin={{ top: 12, right: 8, left: 8, bottom: 0 }}><defs><linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7138ff" stopOpacity={0.18} /><stop offset="100%" stopColor="#7138ff" stopOpacity={0.01} /></linearGradient></defs><CartesianGrid vertical={false} strokeDasharray="3 4" stroke="#9ca3af" strokeOpacity={0.15} /><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#888' }} dy={8} /><YAxis axisLine={false} tickLine={false} tickFormatter={compactMoney} tick={{ fontSize: 12, fill: '#888' }} width={66} /><Tooltip content={({ active, payload, label }) => {
        if (!active || !payload?.length) return null;
        const point = payload[0].payload as typeof points[number];
        return <div className={`${panel} min-w-44 p-3 text-xs shadow-lg`}><p className={`mb-3 ${muted}`}>{label} {year}</p><p className="flex justify-between gap-6"><span>{year}</span><strong>{point.current == null ? '—' : compactMoney(point.current)}</strong></p><p className="mt-2 flex justify-between gap-6"><span>{year - 1}</span><strong>{point.previous == null ? '—' : compactMoney(point.previous)}</strong></p>{point.current != null && point.previous != null && point.previous !== 0 && <p className={`mt-3 ${point.current < point.previous ? 'text-red-600' : 'text-green-600'}`}>{percent((point.current / point.previous - 1) * 100)} vs {label} {year - 1}</p>}</div>;
      }} /><Area type="monotone" dataKey="current" stroke="#7138ff" strokeWidth={2.5} fill={`url(#${gradient})`} activeDot={{ r: 5, fill: 'white', strokeWidth: 2 }} /><Line type="monotone" dataKey="previous" stroke="#888" strokeDasharray="4 4" dot={false} strokeWidth={1.3} /></ComposedChart></ResponsiveContainer></div>
      <div className="mt-6 grid grid-cols-2 gap-5 border-t border-gray-100 pt-5 dark:border-gray-700 lg:grid-cols-4">{[{ label: `Same period, ${year - 1}`, value: previousTotal == null ? '—' : compactMoney(previousTotal / 100), note: period }, { label: 'Monthly average', value: compactMoney(chart.summary.monthlyAverageMinor / 100), note: `Across ${chart.throughMonth} months` }, { label: 'Best month', value: best ? compactMoney(best.amountMinor / 100) : '—', note: best ? months[best.month - 1] : '—' }, { label: 'Lowest month', value: lowest ? compactMoney(lowest.amountMinor / 100) : '—', note: lowest ? months[lowest.month - 1] : '—' }].map(item => <div key={item.label}><p className={`text-xs ${muted}`}>{item.label}</p><p className="mt-2 text-sm font-medium">{item.value}</p><p className={`mt-1 text-xs ${muted}`}>{item.note}</p></div>)}</div>
    </>}
    </section>}
    <div className={`grid min-w-0 grid-cols-1 gap-4 ${canViewFinancials ? "xl:grid-cols-2" : ""}`}>{canViewFinancials && <section className={`${panel} min-w-0 p-4 sm:p-5`}><h2 className="text-sm font-medium">Top 5 services</h2><RequestState query={queries.services} label="top services" empty={Boolean(queries.services.data && !services.length)} />{queries.services.isPending ? <ServicesSkeleton /> : <div className="mt-9 space-y-5">{services.map(service => <div key={service.name} className="flex items-center gap-3 text-sm"><span className={`w-16 shrink-0 truncate ${muted}`} title={service.name}>{service.name}</span><div className="min-w-0 flex-1"><div className="h-2.5 rounded-full" style={{ background: service.color, width: `${(maxServiceAmount > 0 ? service.amount / maxServiceAmount * 100 : 0)}%` }} /></div><span className={`w-16 shrink-0 text-right text-xs ${muted}`}>{compactMoney(service.amount)}</span></div>)}</div>}</section>}
      <section className={`${panel} min-w-0 p-4 sm:p-5`}><div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h2 className="text-sm font-medium">Monthly active users</h2><YearSelect label="Monthly active users year" value={activeYear} onChange={setActiveYear} /></div><RequestState query={queries.activeUsers} label="active users" empty={Boolean(queries.activeUsers.data && !activeUsers.length)} />{queries.activeUsers.isPending && <ActiveUsersSkeleton />}{queries.activeUsers.data && !queries.activeUsers.isError && <div className="h-52"><ResponsiveContainer width="100%" height="100%"><BarChart data={activeUsers}><CartesianGrid vertical={false} stroke="#9ca3af" strokeOpacity={0.1} /><XAxis dataKey="month" tick={{ fontSize: 12, fill: '#888' }} axisLine={false} tickLine={false} /><YAxis tick={{ fontSize: 12, fill: '#888' }} axisLine={false} tickLine={false} width={30} /><Tooltip cursor={{ fill: '#88888810' }} contentStyle={{ borderRadius: 10, color: '#111' }} /><Bar dataKey="users" name="Active users" fill="#3182ff" radius={[10, 10, 0, 0]} maxBarSize={44} /></BarChart></ResponsiveContainer></div>}</section></div>
    <section className={`${panel} min-w-0 p-4`}><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="text-sm font-medium">Recent transactions</h2><Link href="/all-transactions" className="text-sm text-violet-600 hover:underline dark:text-violet-400">View all</Link></div><RequestState query={queries.transactions} label="recent transactions" empty={Boolean(queries.transactions.data && !sortedTransactions.length)} /><div role="region" aria-label="Recent transactions table" tabIndex={0} className="max-w-full overflow-x-auto rounded-lg border border-gray-100 dark:border-gray-700"><table aria-busy={queries.transactions.isPending} className="w-full min-w-[850px] whitespace-nowrap text-left text-sm"><thead className="bg-gray-50 dark:bg-gray-900"><tr>{([['date', 'Date'], ['type', 'Transaction type'], ['asset', 'Asset'], ['service', 'Service'], ['amount', 'Amount'], ['fullName', 'Full name'], ['status', 'Status']] as const).map(([key, label]) => <th key={key} aria-sort={sort.key === key ? sort.ascending ? 'ascending' : 'descending' : 'none'} className="px-3 py-3 font-normal"><button className="flex w-full items-center justify-between gap-3" onClick={() => setSort({ key, ascending: sort.key === key ? !sort.ascending : true })}>{label}<ArrowUpDown size={12} className={muted} /></button></th>)}</tr></thead><tbody>{queries.transactions.isPending ? <TransactionRowsSkeleton /> : sortedTransactions.map(transaction => <tr key={transaction.id} className="border-t border-gray-100 dark:border-gray-700"><td className="px-3 py-4 text-xs">{new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Lagos' }).format(new Date(transaction.date))}</td><td className="px-3 py-4"><Badge positive={transaction.type === 'credit'}>{transaction.type}</Badge></td><td className="px-3 py-4">{transaction.asset}</td><td className="px-3 py-4">{transaction.service}</td><td className="px-3 py-4 tabular-nums">{money(transaction.amountMinor / 100)}</td><td className="px-3 py-4">{transaction.user?.fullName ?? '—'}</td><td className="px-3 py-4"><Badge positive={transaction.status === 'success'}>{transaction.status}</Badge></td></tr>)}</tbody></table></div></section>
  </div>;
}
function Badge({ positive, children }: { positive: boolean; children: React.ReactNode }) {
  return <span className={`rounded-full px-2 py-1 text-xs capitalize ${positive ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300' : 'bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-300'}`}>{children}</span>;
}

function RequestState({ query, label, empty = false }: {
  query: { isPending: boolean; isError: boolean; refetch: () => unknown };
  label: string;
  empty?: boolean;
}) {
  if (query.isPending) return label === "recent transactions" ? <span role="status" className="sr-only">Loading recent transactions…</span> : null;
  if (query.isError) return <div role="alert" className="flex flex-wrap items-center gap-3 py-4 text-sm text-red-600 dark:text-red-400">Unable to load {label}.<button onClick={() => void query.refetch()} className="underline">Retry</button></div>;
  if (empty) return <p role="status" className={`py-4 text-sm ${muted}`}>No {label} data for this period.</p>;
  return null;
}

'use client';

import { useId, useMemo, useState } from 'react';
import Link from 'next/link';
import { CalendarDays, Coins, Download, Filter, RefreshCw, Search, Ticket, TrendingUp, Users } from 'lucide-react';
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { AnalyticsTable, type Column } from './AnalyticsTable';
import { amount, compactAmount, dateKey, downloadCsv, formattedDate, periodRange, topStates, unknownState } from './helpers';
import { palette, serviceOptions } from './constants';
import { useAnalyticsV2, useDebouncedSearch, useRemoteTable } from './useAnalyticsV2';
import { RequestState } from './RequestState';
import type { ActiveUser, AnalyticsQuery, AnalyticsTransaction, AnalyticsView, Change, Comparison, Period, SearchUser, StateStat, VolumeStat } from './types';

const panel = 'min-w-0 rounded-xl border border-gray-200/80 bg-white dark:border-gray-700 dark:bg-gray-800';
const muted = 'text-gray-500 dark:text-gray-400';
const control = 'min-h-10 rounded-full border border-gray-200 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800';
const periods: { value: Period; label: string }[] = [{ value: 'today', label: 'Today' }, { value: 'yesterday', label: 'Yesterday' }, { value: 'last7days', label: 'Last 7 days' }, { value: 'last30days', label: 'Last 30 days' }, { value: 'thisMonth', label: 'This month' }, { value: 'custom', label: 'Custom range' }];
function Badge({ children, positive, neutral = false }: { children: React.ReactNode; positive: boolean; neutral?: boolean }) {
  return <span className={`rounded-full px-2 py-1 text-xs capitalize ${neutral ? 'bg-amber-100 text-amber-700' : positive ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300' : 'bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-300'}`}>{children}</span>;
}
const transactionColumns: Column<AnalyticsTransaction>[] = [
  { key: 'date', label: 'Date', value: row => row.date, render: row => formattedDate(row.date) },
  { key: 'fullName', label: 'Full name', value: row => row.user.fullName },
  { key: 'transactionId', label: 'Transaction ID', value: row => row.transactionId },
  { key: 'amount', label: 'Amount', exportLabel: 'Amount (NGN)', exportValue: row => row.amountMinor / 100, value: row => row.amountMinor, render: row => amount(row.amountMinor) },
  { key: 'type', label: 'Transaction type', value: row => row.type, render: row => <Badge positive={row.type === 'credit'}>{row.type}</Badge> },
  { key: 'channel', label: 'Channel', value: row => row.channel },
  { key: 'service', label: 'Service', value: row => row.service, render: row => serviceOptions.find(([value]) => value === row.service)?.[1] ?? row.service },
  { key: 'status', label: 'Status', value: row => row.status, render: row => <Badge positive={row.status === 'success'} neutral={row.status === 'pending'}>{row.status}</Badge> },
];
const stateColumns: Column<StateStat>[] = [
  { key: 'name', label: 'State', value: row => row.name },
  { key: 'users', label: 'Users', value: row => row.users, render: row => row.users.toLocaleString() },
  { key: 'share', label: 'Share', value: row => row.sharePercent, render: row => `${row.sharePercent.toFixed(1)}%` },
  { key: 'active', label: 'Active', value: row => row.activeUsers ?? '', render: row => row.activeUsers?.toLocaleString() ?? '—' },
];

export default function AnalyticsV2() {
  const [view, setView] = useState<AnalyticsView>('revenue');
  const [service, setService] = useState('all');
  const [period, setPeriod] = useState<Period>('today');
  const [comparison, setComparison] = useState<Comparison>('previousPeriod');
  const [custom, setCustom] = useState({ startDate: dateKey(new Date()), endDate: dateKey(new Date()) });
  const [now, setNow] = useState(() => new Date());
  const [refreshed, setRefreshed] = useState(false);
  const [allStates, setAllStates] = useState(false);
  const [stateSearch, setStateSearch] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchIndex, setSearchIndex] = useState(-1);
  const [selectedUser, setSelectedUser] = useState<SearchUser | null>(null);
  const searchId = useId();
  const gradient = useId().replace(/:/g, '');
  const range = periodRange(period, custom, now);
  const rangeError = range.startDate < '2024-01-01' || range.endDate > dateKey(now) || range.startDate > range.endDate;
  const query: AnalyticsQuery = useMemo(() => ({ startDate: rangeError ? dateKey(now) : range.startDate, endDate: rangeError ? dateKey(now) : range.endDate, service, comparison, timezone: 'Africa/Lagos' }), [range.startDate, range.endDate, rangeError, service, comparison, now]);
  const activeTable = useRemoteTable(`${query.startDate}-${query.endDate}`, 'transactions', 5);
  const activityTable = useRemoteTable(`${selectedUser?.id}-${query.startDate}-${query.endDate}`, 'date', 5);
  const search = useDebouncedSearch(userSearch);
  const queries = useAnalyticsV2(query, view, !rangeError, searchOpen ? search : '', selectedUser?.id, activeTable, activityTable);
  const summary = queries.summary.data;
  const userSummary = queries.userSummary.data;
  const series = queries.series.data;
  const categories = queries.categories.data?.categories ?? [];
  const states = queries.states.data?.states ?? [];
  const unknown = unknownState(queries.states.data);
  const knownUsers = states.reduce((total, state) => total + state.users, 0);
  const knownNote = queries.states.data ? `Known for ${knownUsers.toLocaleString()} of ${queries.states.data.totalUsers.toLocaleString()} users, from their verification details. This is where they are from, not where they live.` : null;
  const comparisonLabel = comparison === 'previousYear' ? 'vs same period last year' : period === 'today' ? 'vs yesterday' : 'vs previous period';
  const foundUsers = search.length >= 2 ? queries.users.data?.users ?? [] : [];
  const selectUser = (user: SearchUser) => { setSelectedUser(user); setUserSearch(''); setSearchOpen(false); setSearchIndex(-1); };
  const activeColumns: Column<ActiveUser>[] = [
    { key: 'fullName', label: 'Full name', value: row => row.fullName, render: row => <button onClick={() => selectUser(row)} className="hover:text-violet-600 hover:underline">{row.fullName}</button> },
    { key: 'userTag', label: 'User tag', value: row => row.userTag, render: row => `@${row.userTag}` },
    { key: 'transactions', label: 'Transactions', value: row => row.transactions },
    { key: 'amountSpent', label: 'Amount spent', exportLabel: 'Amount spent (NGN)', exportValue: row => row.amountSpentMinor / 100, value: row => row.amountSpentMinor, render: row => amount(row.amountSpentMinor) },
    { key: 'lastActive', label: 'Last active', value: row => row.lastActive ?? '', render: row => row.lastActive ? formattedDate(row.lastActive) : '—' },
  ];
  const serviceLabel = serviceOptions.find(([value]) => value === service)?.[1] ?? 'All services';
  const volumeCard = (title: string, stat: VolumeStat | undefined) => ({ title, value: stat ? compactAmount(stat.amountMinor) : '—', change: stat?.amountChange, detail: stat ? `${stat.transactionCount.toLocaleString()} transactions · average ${amount(stat.averageMinor)}` : undefined });
  const revenueCards = !summary ? [] : service === 'all' ? [
    volumeCard('Total transactions', summary.volume?.total),
    volumeCard('In-app transactions', summary.volume?.inApp),
    volumeCard('Transfers', summary.volume?.transfers),
    { title: 'Largest service share', value: `${summary.concentrationPercent.toFixed(1)}%`, change: summary.concentrationChange },
  ] : [
    { title: `${serviceLabel} value`, value: compactAmount(summary.amountMinor), change: summary.amountChange },
    { title: `${serviceLabel} transactions`, value: summary.transactionCount.toLocaleString(), change: summary.transactionChange },
    { title: 'Avg per transaction', value: amount(summary.averageTransactionMinor), change: summary.averageTransactionChange },
    { title: 'Share of all transactions', value: `${summary.concentrationPercent.toFixed(1)}%`, change: summary.concentrationChange },
  ];
  const profitCards = summary ? [
    { title: 'Total profit', value: compactAmount(summary.amountMinor), change: summary.amountChange },
    { title: 'Blended margin', value: `${summary.blendedMarginPercent.toFixed(2)}%`, change: summary.blendedMarginChange },
    { title: 'Best margin service', value: summary.bestMarginService?.label ?? '—', note: summary.bestMarginService ? `${summary.bestMarginService.marginPercent.toFixed(2)}% margin` : 'No successful transactions' },
    { title: 'Zero-margin volume', value: compactAmount(summary.zeroMarginVolumeMinor), note: `${summary.zeroMarginVolumePercent.toFixed(1)}% of transaction volume` },
  ] : [];
  const userCards = userSummary ? [
    { title: 'Total users', value: userSummary.totalUsers.toLocaleString(), change: userSummary.totalUsersChange },
    { title: 'Active in period', value: userSummary.activeUsers.toLocaleString(), change: userSummary.activeUsersChange },
    { title: 'States of origin', value: `${userSummary.coveredStates} of ${userSummary.totalStates}`, note: userSummary.lowestState ? `${userSummary.lowestState.name}: ${userSummary.lowestState.users.toLocaleString()} users` : 'No location data' },
    { title: 'Referred sign-ups', value: userSummary.referredSignups.toLocaleString(), change: userSummary.referredSignupsChange },
  ] : [];
  const cards = view === 'revenue' ? revenueCards : view === 'profit' ? profitCards : userCards;
  const icons = [Coins, TrendingUp, Ticket, Users];
  const iconColors = ['bg-blue-100 text-blue-500', 'bg-green-100 text-green-600', 'bg-red-100 text-red-500', 'bg-violet-100 text-violet-600'];
  const stateRows = topStates(states);
  const categoryMax = Math.max(0, ...categories.map(row => row.amountMinor));
  const exportData = () => downloadCsv(`analytics-${view === 'revenue' ? 'transactions' : view}-${range.startDate}-${range.endDate}.csv`, view === 'users' ? [['State of origin', 'Users', 'Share of known (%)', 'Active users'], ...states.map(state => [state.name, state.users, state.sharePercent, state.activeUsers]), ...(unknown && unknown.users > 0 ? [[unknown.name, unknown.users, null, unknown.activeUsers]] : [])] : [['Date', `${view === 'profit' ? 'Profit' : 'Transaction value'} (NGN)`, 'Previous (NGN)'], ...(series?.points ?? []).map(point => [point.date, point.amountMinor / 100, point.previousAmountMinor == null ? null : point.previousAmountMinor / 100])]);
  return <div className="min-w-0 space-y-4 rounded-xl bg-[#fafafa] p-3 text-gray-900 dark:bg-gray-900 dark:text-gray-100 sm:p-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex min-w-0 flex-wrap items-center gap-2">
      {view === 'users' ? <div className="relative w-full sm:w-72" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setSearchOpen(false); }}>
        <Search size={16} className="pointer-events-none absolute left-3 top-3 text-gray-500" /><input role="combobox" aria-label="Find a user by name, tag or phone" aria-expanded={searchOpen && !!userSearch.trim()} aria-controls={searchId} aria-autocomplete="list" aria-activedescendant={searchIndex >= 0 ? `${searchId}-${searchIndex}` : undefined} placeholder="Find a user by name, tag or phone" className="min-h-10 w-full rounded-lg border border-gray-200 bg-white py-2 pl-9 pr-3 text-sm outline-violet-500 dark:border-gray-700 dark:bg-gray-800" value={userSearch} onFocus={() => setSearchOpen(true)} onChange={event => { setUserSearch(event.target.value); setSearchOpen(true); setSearchIndex(-1); }} onKeyDown={event => {
          if (event.key === 'Escape') { setSearchOpen(false); setSearchIndex(-1); }
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); setSearchOpen(true); if (!foundUsers.length) return; setSearchIndex(index => Math.max(0, Math.min(foundUsers.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)))); }
          if (event.key === 'Enter' && searchOpen && foundUsers[searchIndex]) { event.preventDefault(); selectUser(foundUsers[searchIndex]); }
        }} />
        {searchOpen && userSearch.trim() && <div id={searchId} role="listbox" className={`${panel} absolute left-0 top-full z-20 mt-1 max-h-72 w-full overflow-y-auto p-2 shadow-lg`}><p className={`px-2 py-1 text-xs ${muted}`}>{queries.users.data?.total ?? foundUsers.length} users</p>{foundUsers.map((user, i) => <button role="option" aria-selected={searchIndex === i} id={`${searchId}-${i}`} key={user.id} className={`flex w-full flex-col gap-1 rounded p-2 text-left text-sm hover:bg-gray-50 dark:hover:bg-gray-700 ${searchIndex === i ? 'bg-gray-100 dark:bg-gray-700' : ''}`} onClick={() => selectUser(user)}><span>{user.fullName}</span><span className={`text-xs ${muted}`}>@{user.userTag} · {user.maskedPhone}</span></button>)}{userSearch.trim().length >= 2 && <RequestState query={queries.users} label="user search" table />}
        {!foundUsers.length && (!queries.users.isPending && !queries.users.isError || userSearch.trim().length < 2) && <p className={`p-2 text-sm ${muted}`}>{userSearch.trim().length < 2 ? 'Type at least 2 characters.' : 'No matching users.'}</p>}</div>}
      </div> : <label className={`${control} flex items-center gap-2`}><Filter size={15} className="text-violet-600" /><span className="sr-only">Service</span><select aria-label="Service" value={service} onChange={event => setService(event.target.value)} className="max-w-44 bg-transparent outline-none">{serviceOptions.map(([value, label]) => <option key={value} value={value}>{value === 'all' ? label : `Service: ${label}`}</option>)}</select></label>}
      <label className={`${control} flex items-center gap-2`}><CalendarDays size={15} className="text-violet-600" /><select aria-label="Period" value={period} onChange={event => setPeriod(event.target.value as Period)} className="bg-transparent outline-none">{periods.map(item => <option value={item.value} key={item.value}>Period: {item.label}</option>)}</select></label>
      <label className={`${control} flex items-center gap-2`}><CalendarDays size={15} className="text-violet-600" /><select aria-label="Compare period" value={comparison} onChange={event => setComparison(event.target.value as Comparison)} className="max-w-48 bg-transparent outline-none"><option value="previousPeriod">Compare previous period</option><option value="previousYear">Compare previous year</option><option value="none">No comparison</option></select></label>
      <button disabled={rangeError || queries.isRefreshing} className={`${control} flex items-center gap-2 disabled:opacity-40`} onClick={async () => { setNow(new Date()); setRefreshed(false); const results = await queries.refresh(); setRefreshed(results.every(result => !result.isError)); }}><RefreshCw size={15} className={`text-violet-600 ${queries.isRefreshing ? "animate-spin motion-reduce:animate-none" : ""}`} />Refresh</button><button disabled={rangeError || (view === 'users' ? !queries.states.data || queries.states.isError || queries.states.isFetching : !series || queries.series.isError || queries.series.isFetching)} className={`${control} flex items-center gap-2 disabled:opacity-40`} onClick={exportData}><Download size={15} className="text-violet-600" />Export</button>
    </div><div role="tablist" aria-label="Analytics view" className="flex rounded-lg bg-gray-100 p-1 dark:bg-gray-800">{(['revenue', 'profit', 'users'] as const).map(item => <button role="tab" aria-selected={view === item} id={`analytics-tab-${item}`} aria-controls="analytics-panel" key={item} className={`rounded-md px-4 py-2 text-sm capitalize ${view === item ? 'bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-white' : muted}`} onClick={() => { setView(item); setSearchOpen(false); }} onKeyDown={event => {
      const tabs = ['revenue', 'profit', 'users'] as const;
      if (['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) { event.preventDefault(); const next = event.key === 'Home' ? 'revenue' : event.key === 'End' ? 'users' : tabs[(tabs.indexOf(item) + (event.key === 'ArrowRight' ? 1 : 2)) % 3]; setView(next); document.getElementById(`analytics-tab-${next}`)?.focus(); }
    }} tabIndex={view === item ? 0 : -1}>{item === 'revenue' ? 'transactions' : item}</button>)}</div></div>
    {period === 'custom' && <div className="flex flex-wrap gap-3 text-sm"><label>From <input type="date" aria-label="Start date" min="2024-01-01" max={custom.endDate} value={custom.startDate} onChange={event => setCustom({ ...custom, startDate: event.target.value })} className={`${control} rounded-lg`} /></label><label>To <input type="date" aria-label="End date" min={custom.startDate || '2024-01-01'} max={dateKey(now)} value={custom.endDate} onChange={event => setCustom({ ...custom, endDate: event.target.value })} className={`${control} rounded-lg`} /></label></div>}
    <p role="status" className={`text-xs ${muted}`}>{range.startDate} to {range.endDate} · Africa/Lagos{refreshed ? ` · Refreshed ${formattedDate(now.toISOString())}` : ''}</p>
    {rangeError ? <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-600">Choose a valid date range between 1 January 2024 and today.</p> : <div id="analytics-panel" role="tabpanel" aria-labelledby={`analytics-tab-${view}`} className="space-y-4">
      <RequestState query={view === 'users' ? queries.userSummary : queries.summary} label="summary" kind="summary"><div className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">{cards.map((card, index) => { const Icon = icons[index]; return <section key={card.title} className={`${panel} p-4`}><div className="flex items-center justify-between gap-2"><h2 className={`text-sm ${muted}`}>{card.title}</h2><span className={`rounded-lg p-2 ${iconColors[index]}`}><Icon size={17} /></span></div><p className="mt-4 break-words text-3xl font-semibold tracking-tight">{card.value}</p>{'detail' in card && card.detail && <p className={`mt-2 text-xs ${muted}`}>{card.detail}</p>}<div className="mt-3 min-h-5 text-xs">{'change' in card && card.change && comparison !== 'none' ? <ChangeLabel change={card.change} label={comparisonLabel} /> : 'note' in card ? <span className={muted}>{card.note}</span> : null}</div></section>; })}</div></RequestState>
      {view !== 'users' ? <>
        <div className="grid min-w-0 gap-4 xl:grid-cols-2"><section className={`${panel} p-5`}><h2 className="text-sm font-medium capitalize">{view === 'profit' ? 'Profit' : 'Transaction value'} over time</h2><RequestState query={queries.series} label={view === 'profit' ? 'profit chart' : 'transactions chart'} empty={Boolean(series && !series.points.length)}><div className="mt-6 h-64 sm:h-72"><ResponsiveContainer width="100%" height="100%"><ComposedChart data={series?.points ?? []}><defs><linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#00b34f" stopOpacity={0.13} /><stop offset="100%" stopColor="#00b34f" stopOpacity={0.01} /></linearGradient></defs><CartesianGrid vertical={false} strokeOpacity={0.08} /><XAxis dataKey="date" axisLine={false} tickLine={false} minTickGap={28} tick={{ fontSize: 12, fill: '#888' }} tickFormatter={value => new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', ...(series?.granularity === 'hour' ? { hour: '2-digit', minute: '2-digit' } as const : { month: 'short', day: 'numeric' } as const) }).format(new Date(value))} /><Tooltip labelFormatter={value => formattedDate(String(value))} formatter={(value, name) => [amount(Number(value)), name === 'amountMinor' ? view === 'profit' ? 'Profit' : 'Transaction value' : 'Previous period']} contentStyle={{ borderRadius: 10, color: '#111', fontSize: 12 }} /><Area type="linear" dataKey="amountMinor" stroke="#00b34f" strokeWidth={1.5} fill={`url(#${gradient})`} />{comparison !== 'none' && <Line type="linear" dataKey="previousAmountMinor" stroke="#9ca3af" strokeDasharray="4 4" dot={false} />}</ComposedChart></ResponsiveContainer></div></RequestState></section>
          <section className={`${panel} p-5`}><h2 className="text-sm font-medium">By category</h2><RequestState query={queries.categories} label="categories" kind="bars" empty={Boolean(queries.categories.data && !categories.length)}><div className="mt-8 space-y-5">{categories.map((row, i) => <div key={row.service} className="grid grid-cols-[5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2 text-sm sm:grid-cols-[5rem_minmax(0,1fr)_6rem]"><span className={`truncate ${muted}`}>{row.label}</span><div className="h-1.5 rounded-full bg-gray-100 dark:bg-gray-700"><div className="h-full rounded-full" style={{ width: `${categoryMax ? row.amountMinor / categoryMax * 100 : 0}%`, background: palette[i % palette.length] }} /></div><span className={`col-start-2 text-right text-xs sm:col-start-auto ${muted}`}>{amount(row.amountMinor)}</span></div>)}</div></RequestState></section></div>
      </> : <>
        <section className={`${panel} p-4 sm:p-5`}><div className="mb-7 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-sm font-medium">Users by state of origin</h2>{knownNote && <p className={`mt-1 text-xs ${muted}`}>{knownNote}</p>}</div><button onClick={() => setAllStates(true)} className="text-sm text-violet-600 dark:text-violet-400">View all {queries.states.data?.totalStates ?? 37} states</button></div><RequestState query={queries.states} label="users by state of origin" kind="bars" empty={Boolean(queries.states.data && !stateRows.length)}><div className="space-y-5">{stateRows.map((state, i) => <div key={state.code} className="grid grid-cols-[5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2 text-sm sm:grid-cols-[5rem_minmax(0,1fr)_8rem]"><span className={muted}>{state.name}</span><div className="h-1.5 rounded-full bg-gray-100 dark:bg-gray-700"><div className="h-full rounded-full" style={{ width: `${state.users / Math.max(1, ...stateRows.map(state => state.users)) * 75}%`, background: palette[i % palette.length] }} /></div><span className="col-start-2 text-right text-xs sm:col-start-auto"><strong>{state.users.toLocaleString()}</strong><span className={muted}> · {state.sharePercent.toFixed(1)}%</span></span></div>)}</div></RequestState></section>
        <section className={`${panel} p-4`}><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-base font-medium">Most active users</h2><p className={`mt-1 text-xs ${muted}`}>Users who transacted or logged in during this period, ranked by transactions. Select a user to see their activity.</p></div><Link href="/manage-user" className="text-sm text-violet-600 dark:text-violet-400">View all users</Link></div><RequestState query={queries.active} label="active users" table /><AnalyticsTable key={`${range.startDate}-${range.endDate}-${activeTable.page}-${activeTable.sortBy}-${activeTable.sortOrder}`} rows={queries.active.data?.users ?? []} loading={queries.active.isPending} failed={queries.active.isError} remote={{ ...activeTable, pagination: queries.active.data?.pagination }} columns={activeColumns} rowId={row => row.id} label="Most active users" pageSize={5} /></section>
      </>}
    </div>}
    <Dialog open={allStates} onOpenChange={setAllStates}><DialogContent className="inset-y-0 left-auto right-0 top-0 flex h-dvh w-full max-w-full translate-x-0 translate-y-0 flex-col gap-4 overflow-y-auto rounded-none border-0 p-5 sm:max-w-lg"><DialogTitle className="pr-8 text-base">All states of origin</DialogTitle><DialogDescription>{knownNote} Period: {periods.find(item => item.value === period)?.label}</DialogDescription><label className="relative"><Search size={16} className="absolute left-3 top-3 text-gray-500" /><span className="sr-only">Search states</span><input placeholder="Search states" value={stateSearch} onChange={event => setStateSearch(event.target.value)} className="min-h-10 w-full rounded-lg border bg-transparent py-2 pl-9 pr-3 text-sm dark:border-gray-700" /></label><RequestState query={queries.states} label="all states" table /><AnalyticsTable loading={queries.states.isPending} failed={queries.states.isError} rows={states.filter(state => state.name.toLowerCase().includes(stateSearch.trim().toLowerCase()))} columns={stateColumns} rowId={row => row.code} label="All states" selectable={false} pageSize={37} /></DialogContent></Dialog>
    <Dialog open={!!selectedUser} onOpenChange={open => { if (!open) setSelectedUser(null); }}><DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-4xl"><DialogTitle>{selectedUser?.fullName}</DialogTitle><DialogDescription>@{selectedUser?.userTag} · {selectedUser?.maskedPhone} · Activity in selected period</DialogDescription>{selectedUser && <><RequestState query={queries.activity} label="user activity" table /><AnalyticsTable key={`${selectedUser.id}-${query.startDate}-${query.endDate}-${activityTable.page}-${activityTable.sortBy}-${activityTable.sortOrder}`} rows={queries.activity.data?.transactions ?? []} loading={queries.activity.isPending} failed={queries.activity.isError} remote={{ ...activityTable, pagination: queries.activity.data?.pagination }} columns={transactionColumns} rowId={row => row.id} label="User activity" pageSize={5} selectable={false} /></>}</DialogContent></Dialog>
  </div>;
}
function ChangeLabel({ change, label }: { change: Change; label: string }) {
  if (change.value == null) return <span className={muted}>No comparison available</span>;
  return <span className={`${change.value < 0 ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'} inline-flex items-center gap-1`}><TrendingUp size={12} />{change.value > 0 ? '+' : ''}{change.unit === 'count' ? change.value.toLocaleString() : change.value.toFixed(2)}{change.unit === 'percent' ? '%' : change.unit === 'percentagePoints' ? ' pts' : ''} {label}</span>;
}

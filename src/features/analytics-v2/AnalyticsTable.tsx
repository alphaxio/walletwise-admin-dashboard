'use client';

import { useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Download } from 'lucide-react';
import { downloadCsv } from './helpers';
import { Placeholder } from '@/features/overview-v2/OverviewSkeletons';
import type { PageInfo } from './types';

export interface RemoteTable {
  page: number; limit: number; sortBy: string; sortOrder: 'asc' | 'desc';
  onPageChange: (page: number) => void;
  onSortChange: (key: string, order: 'asc' | 'desc') => void;
  pagination?: PageInfo;
}

export interface Column<T> { key: string; label: string; value: (row: T) => string | number; render?: (row: T) => ReactNode; exportValue?: (row: T) => string | number; exportLabel?: string }
export function AnalyticsTable<T>({ rows, columns, rowId, label, pageSize = 11, selectable = true, remote, loading = false, failed = false }: {
  rows: T[]; columns: Column<T>[]; rowId: (row: T) => string; label: string; pageSize?: number; selectable?: boolean; remote?: RemoteTable; loading?: boolean; failed?: boolean;
}) {
  const [localSort, setSort] = useState({ key: '', ascending: false });
  const sort = remote ? { key: remote.sortBy, ascending: remote.sortOrder === 'asc' } : localSort;
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const column = columns.find(column => column.key === sort.key);
  const sorted = !remote && column ? [...rows].sort((a, b) => {
    const left = column.value(a), right = column.value(b);
    return (typeof left === 'number' && typeof right === 'number' ? left - right : String(left).localeCompare(String(right))) * (sort.ascending ? 1 : -1);
  }) : rows;
  const current = remote?.page ?? Math.min(page, Math.max(1, Math.ceil(rows.length / pageSize)));
  const size = remote?.limit ?? pageSize;
  const total = remote?.pagination?.total ?? rows.length;
  const pages = remote?.pagination?.totalPages ?? Math.ceil(rows.length / pageSize);
  const visible = remote ? rows : sorted.slice((current - 1) * pageSize, current * pageSize);
  const chosen = (loading || failed ? [] : rows).filter(row => selected.has(rowId(row)));
  const allSelected = visible.length > 0 && visible.every(row => selected.has(rowId(row)));
  function toggle(id: string) { setSelected(previous => { const next = new Set(previous); if (next.has(id)) next.delete(id); else next.add(id); return next; }); }
  return <div className="min-w-0">
    {chosen.length > 0 && <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm"><span>{chosen.length} selected</span><button className="flex items-center gap-2 text-violet-600 dark:text-violet-400" onClick={() => downloadCsv('analytics-selected.csv', [columns.map(column => column.exportLabel ?? column.label), ...chosen.map(row => columns.map(column => column.exportValue ? column.exportValue(row) : column.value(row)))])}><Download size={14} />Export selected</button></div>}
    <div role="region" aria-label={label} tabIndex={0} className="max-w-full overflow-x-auto rounded-lg border border-gray-100 dark:border-gray-700">
      <table aria-busy={loading} className="w-full whitespace-nowrap text-left text-sm"><thead className="bg-gray-50 dark:bg-gray-900"><tr>
        {selectable && <th className="px-3 py-3"><input type="checkbox" aria-label={`Select all ${label} on this page`} disabled={loading || failed} checked={allSelected} ref={element => { if (element) element.indeterminate = !allSelected && visible.some(row => selected.has(rowId(row))); }} onChange={() => setSelected(previous => { const next = new Set(previous); visible.forEach(row => { if (allSelected) next.delete(rowId(row)); else next.add(rowId(row)); }); return next; })} /></th>}
        {columns.map(column => <th key={column.key} className="px-3 py-3 font-normal" aria-sort={sort.key === column.key ? sort.ascending ? 'ascending' : 'descending' : 'none'}><button className="flex min-h-6 w-full items-center justify-between gap-5" onClick={() => { const ascending = sort.key === column.key ? !sort.ascending : true; if (remote) remote.onSortChange(column.key, ascending ? 'asc' : 'desc'); else { setSort({ key: column.key, ascending }); setPage(1); } }}>{column.label}{sort.key === column.key ? sort.ascending ? <ArrowUp size={13} /> : <ArrowDown size={13} /> : <ArrowUpDown size={13} className="text-gray-400" />}</button></th>)}
      </tr></thead><tbody>{loading ? Array.from({ length: size }, (_, row) => <tr key={row} aria-hidden="true" className="border-t border-gray-100 dark:border-gray-700">{Array.from({ length: columns.length + (selectable ? 1 : 0) }, (_, cell) => <td key={cell} className="px-3 py-4"><Placeholder className="h-5 min-w-12 w-full" /></td>)}</tr>) : failed ? null : visible.map(row => <tr key={rowId(row)} className="border-t border-gray-100 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-900/40">{selectable && <td className="px-3 py-4"><input type="checkbox" aria-label={`Select ${columns[0].value(row)}`} checked={selected.has(rowId(row))} onChange={() => toggle(rowId(row))} /></td>}{columns.map(column => <td key={column.key} className="px-3 py-4">{column.render ? column.render(row) : column.value(row)}</td>)}</tr>)}</tbody></table>
      {!loading && !failed && !rows.length && <p role="status" className="p-8 text-center text-sm text-gray-500">No results for these filters.</p>}
    </div>
    {total > size && <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-gray-500"><span>{(current - 1) * size + 1}–{Math.min(current * size, total)} of {total}</span><div className="flex items-center gap-3"><button className="rounded border px-3 py-2 disabled:opacity-40" disabled={loading || failed || current === 1} onClick={() => remote ? remote.onPageChange(current - 1) : setPage(current - 1)}>Previous</button><button className="rounded border px-3 py-2 disabled:opacity-40" disabled={loading || failed || current >= pages} onClick={() => remote ? remote.onPageChange(current + 1) : setPage(current + 1)}>Next</button></div></div>}
  </div>;
}

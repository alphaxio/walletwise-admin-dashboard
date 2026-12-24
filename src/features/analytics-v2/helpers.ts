import type { Comparison, DateRange, Period, StateStat, StatesResponse } from './types';
export const timezone = 'Africa/Lagos';
const dateFormatter = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' });
export function dateKey(date: Date) {
  const parts = dateFormatter.formatToParts(date);
  const get = (type: string) => parts.find(part => part.type === type)!.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}
function shift(date: string, days: number) { return new Date(Date.parse(`${date}T12:00:00Z`) + days * 86400000).toISOString().slice(0, 10); }
export function periodRange(period: Period, custom: DateRange, now = new Date()): DateRange {
  const today = dateKey(now);
  if (period === 'custom') return custom;
  if (period === 'yesterday') return { startDate: shift(today, -1), endDate: shift(today, -1) };
  return { startDate: period === 'last7days' ? shift(today, -6) : period === 'last30days' ? shift(today, -29) : period === 'thisMonth' ? `${today.slice(0, 7)}-01` : today, endDate: today };
}
export function comparisonRange(range: DateRange, comparison: Comparison): DateRange | null {
  if (comparison === 'none') return null;
  if (comparison === 'previousYear') {
    const previous = (day: string) => {
      const [year, month, date] = day.split('-').map(Number);
      const lastDay = new Date(Date.UTC(year - 1, month, 0)).getUTCDate();
      return `${year - 1}-${String(month).padStart(2, '0')}-${String(Math.min(date, lastDay)).padStart(2, '0')}`;
    };
    return { startDate: previous(range.startDate), endDate: previous(range.endDate) };
  }
  const days = Math.round((Date.parse(range.endDate) - Date.parse(range.startDate)) / 86400000) + 1;
  return { startDate: shift(range.startDate, -days), endDate: shift(range.startDate, -1) };
}
export function topStates(states: StateStat[]) {
  const sorted = [...states].sort((a, b) => b.users - a.users);
  if (sorted.length <= 9) return sorted;
  const remaining = sorted.slice(9);
  return [...sorted.slice(0, 9), { code: 'others', name: `Others (${remaining.length})`, users: remaining.reduce((sum, state) => sum + state.users, 0), sharePercent: remaining.reduce((sum, state) => sum + state.sharePercent, 0), activeUsers: remaining.reduce((sum, state) => sum + (state.activeUsers ?? 0), 0) }];
}
export function csv(rows: (string | number | null)[][]) {
  return rows.map(row => row.map(cell => {
    let value = String(cell ?? '');
    if (/^[=+@\-\t\r]/.test(value)) value = `'${value}`;
    return `"${value.replaceAll('"', '""')}"`;
  }).join(',')).join('\r\n');
}
export function downloadCsv(name: string, rows: (string | number | null)[][]) {
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv(rows)], { type: 'text/csv;charset=utf-8;' }));
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = name; anchor.click();
  URL.revokeObjectURL(url);
}
export const amount = (minor: number) => new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 2 }).format(minor / 100);
export const compactAmount = (minor: number) => `₦${new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 2 }).format(minor / 100)}`;
export const formattedDate = (value: string) => new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: timezone }).format(new Date(value));

export function unknownState(data: StatesResponse | undefined): StateStat | null {
  if (data?.unknown == null) return null;
  const unknown = typeof data.unknown === 'number' ? { users: data.unknown } : data.unknown;
  return { code: 'unknown', name: 'Unknown', users: unknown.users,
    sharePercent: unknown.sharePercent ?? (data.totalUsers ? unknown.users / data.totalUsers * 100 : 0),
    activeUsers: unknown.activeUsers ?? null };
}

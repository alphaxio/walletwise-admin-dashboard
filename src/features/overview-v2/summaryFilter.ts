import { lagosDate, months } from './data';

export type SummaryPeriod = 'all' | 'year' | 'monthly' | 'last6months' | 'yesterday' | 'today' | 'range';
export interface SummaryFilter {
  period: SummaryPeriod;
  year: number;
  month: string;
  startDate: string;
  endDate: string;
}
export const summaryPeriods: { value: SummaryPeriod; label: string }[] = [
  { value: 'all', label: 'All time' },
  { value: 'year', label: 'Year' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'last6months', label: 'Last 6 months' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'today', label: 'Today' },
  { value: 'range', label: 'Date range' },
];
export function defaultSummaryFilter(now = lagosDate()): SummaryFilter {
  return { period: 'monthly', year: now.year, month: now.date.slice(0, 7), startDate: now.date, endDate: now.date };
}
function validDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
}
export function summarySelection(filter: SummaryFilter, now = lagosDate()) {
  const params: Record<string, string | number> = { period: filter.period, timezone: 'Africa/Lagos' };
  let startDate = '', endDate = now.date;
  let label = summaryPeriods.find(period => period.value === filter.period)?.label ?? '';
  if (filter.period === 'all') startDate = '2024-01-01';
  if (filter.period === 'today') startDate = now.date;
  if (filter.period === 'yesterday') {
    startDate = new Date(Date.parse(`${now.date}T12:00:00Z`) - 86400000).toISOString().slice(0, 10);
    endDate = startDate;
  }
  if (filter.period === 'year') {
    startDate = `${filter.year}-01-01`;
    endDate = filter.year === now.year ? now.date : `${filter.year}-12-31`;
    params.year = filter.year;
    label = `${filter.year}${filter.year === now.year ? ' to date' : ''}`;
  }
  if (filter.period === 'monthly' && /^\d{4}-\d{2}$/.test(filter.month)) {
    const [year, month] = filter.month.split('-').map(Number);
    if (month >= 1 && month <= 12) {
      startDate = `${filter.month}-01`;
      endDate = new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
      if (filter.month === now.date.slice(0, 7)) endDate = now.date;
      params.year = year; params.month = month;
      label = `${months[month - 1]} ${year}${filter.month === now.date.slice(0, 7) ? ' to date' : ''}`;
    }
  }
  if (filter.period === 'last6months') {
    startDate = new Date(Date.UTC(now.year, now.month - 6, 1)).toISOString().slice(0, 10);
    if (startDate < '2024-01-01') startDate = '2024-01-01';
  }
  if (filter.period === 'range') {
    startDate = filter.startDate; endDate = filter.endDate;
    label = `${startDate} – ${endDate}`;
  }
  const error = !validDate(startDate) || !validDate(endDate) || startDate < '2024-01-01' || endDate > now.date || startDate > endDate
    ? 'Choose a valid period between 1 January 2024 and today.' : null;
  return { params: { ...params, startDate, endDate }, label, error };
}

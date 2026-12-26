import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import { checkPermissions } from '@/lib/helpers/checkPermissions';
import type { RootState } from '@/store';
import { fetchAnalytics } from './api';
import type { AnalyticsQuery, AnalyticsResponses, AnalyticsView } from './types';
import type { RemoteTable } from './AnalyticsTable';

export function useRemoteTable(scope: string, defaultSort: string, limit: number): RemoteTable {
  const initial = { scope, page: 1, sortBy: defaultSort, sortOrder: 'desc' as const };
  const [state, setState] = useState<{ scope: string; page: number; sortBy: string; sortOrder: 'asc' | 'desc' }>(initial);
  if (state.scope !== scope) setState(initial);
  const current = state.scope === scope ? state : initial;
  return {
    ...current, limit,
    onPageChange: page => setState({ ...current, page }),
    onSortChange: (sortBy, sortOrder) => setState({ ...current, page: 1, sortBy, sortOrder }),
  };
}
export function useDebouncedSearch(value: string) {
  const [debounced, setDebounced] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value.trim()), 300);
    return () => clearTimeout(timer);
  }, [value]);
  // Never show a previous search's results while a new query is being typed.
  return debounced === value.trim() ? debounced : '';
}
function useAnalyticsQuery<K extends keyof AnalyticsResponses>(endpoint: K, params: Record<string, string | number>, enabled: boolean) {
  const user = useSelector((state: RootState) => state.auth.user);
  const allowed = checkPermissions(user?.permissions, ['admin_management.read', 'admin_management.write', 'admin_management.create'], false);
  return useQuery({
    queryKey: ['analytics-v2', user?.id, allowed, endpoint, params],
    queryFn: ({ signal }) => fetchAnalytics(endpoint, params, signal),
    enabled: Boolean(user?.id) && allowed && enabled,
    staleTime: 60 * 1000,
    retry: (count, error) => {
      const status = (error as { response?: { status?: number } }).response?.status;
      return count < 1 && status !== 401 && status !== 403 && status !== 400;
    },
  });
}
export function useAnalyticsV2(query: AnalyticsQuery, view: AnalyticsView, valid: boolean, search: string, selectedUserId: string | undefined, transactionsTable: RemoteTable, activeTable: RemoteTable, activityTable: RemoteTable) {
  const { startDate, endDate, timezone, service, comparison } = query;
  const dates = { startDate, endDate, timezone };
  const financial = { ...dates, service, metric: view === 'profit' ? 'profit' : 'revenue' };
  const isFinancial = view !== 'users';
  const summary = useAnalyticsQuery('/summary', { ...financial, comparison }, valid && isFinancial);
  const days = Math.floor((Date.parse(endDate) - Date.parse(startDate)) / 86400000) + 1;
  // Only single-day ranges request hourly buckets; longer ranges always use days.
  const series = useAnalyticsQuery('/timeseries', { ...financial, comparison, granularity: days === 1 ? 'hour' : 'day' }, valid && isFinancial);
  const categories = useAnalyticsQuery('/categories', financial, valid && isFinancial);
  const pagination = (table: RemoteTable) => ({ page: table.page, limit: table.limit, sortBy: table.sortBy, sortOrder: table.sortOrder });
  const transactions = useAnalyticsQuery('/transactions', { ...dates, service, ...pagination(transactionsTable) }, valid && view === 'revenue');
  const userSummary = useAnalyticsQuery('/users/summary', { ...dates, comparison }, valid && view === 'users');
  const states = useAnalyticsQuery('/users/states', { ...dates, sortBy: 'users', sortOrder: 'desc' }, valid && view === 'users');
  const active = useAnalyticsQuery('/users/active', { ...dates, ...pagination(activeTable) }, valid && view === 'users');
  const users = useAnalyticsQuery('/users/search', { search, limit: 5 }, valid && view === 'users' && search.length >= 2);
  const activity = useAnalyticsQuery('/transactions', { ...dates, userId: selectedUserId ?? '', service: 'all', ...pagination(activityTable) }, valid && Boolean(selectedUserId));
  const visible = [...(isFinancial ? [summary, series, categories, ...(view === 'revenue' ? [transactions] : [])] : [userSummary, states, active]), ...(selectedUserId ? [activity] : []), ...(search.length >= 2 && view === 'users' ? [users] : [])];
  return { summary, series, categories, transactions, userSummary, states, active, users, activity,
    isRefreshing: visible.some(query => query.isFetching),
    refresh: () => Promise.all(visible.map(query => query.refetch())),
  };
}

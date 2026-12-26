import { useQuery } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import type { RootState } from '@/store';
import { fetchOverview, type Metric, type OverviewResponses } from './api';
import { lagosDate, throughMonth } from './data';
import { defaultSummaryFilter, summarySelection, type SummaryFilter } from './summaryFilter';
import { checkPermissions } from '@/lib/helpers/checkPermissions';

export type TransactionSortKey = 'date' | 'type' | 'asset' | 'service' | 'amount' | 'fullName' | 'status';
function useOverviewQuery<K extends keyof OverviewResponses>(endpoint: K, params: Record<string, string | number>, allowed = true) {
  const adminId = useSelector((state: RootState) => state.auth.user?.id);
  return useQuery({
    queryKey: ['overview-v2', adminId, endpoint, params],
    queryFn: ({ signal }) => fetchOverview(endpoint, params, signal),
    enabled: Boolean(adminId) && allowed,
    staleTime: 60 * 1000,
    retry: 1,
  });
}
export function useOverviewV2(year: number, activeYear: number, metric: Metric, sort: { key: TransactionSortKey; ascending: boolean }, summaryFilter?: SummaryFilter) {
  const permissions = useSelector((state: RootState) => state.auth.user?.permissions);
  const canViewFinancials = checkPermissions(permissions, [
    'admin_management.read',
    'admin_management.write',
    'admin_management.create',
  ], false);
  const now = lagosDate();
  const timezone = 'Africa/Lagos';
  const selection = summarySelection(summaryFilter ?? defaultSummaryFilter(now), now);
  const summary = useOverviewQuery('summary', selection.params, !selection.error);
  const chart = useOverviewQuery('revenue-chart', { year, comparisonYear: year - 1, metric, throughMonth: throughMonth(year, now), timezone }, canViewFinancials);
  const services = useOverviewQuery('top-services', { startDate: `${now.year}-01-01`, endDate: now.date, metric: 'volume', limit: 5, timezone }, canViewFinancials);
  const toMonth = throughMonth(activeYear, now);
  const activeUsers = useOverviewQuery('active-users', { year: activeYear, fromMonth: Math.max(1, toMonth - 5), toMonth, timezone });
  const transactions = useOverviewQuery('recent-transactions', { page: 1, limit: 8, sortBy: sort.key, sortOrder: sort.ascending ? 'asc' : 'desc' });
  return { summary, chart, services, activeUsers, transactions, canViewFinancials };
}

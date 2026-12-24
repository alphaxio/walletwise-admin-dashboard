import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { fetchOverview } from './api';
import { chartPoints, lagosDate, percent, throughMonth } from './data';
import { defaultSummaryFilter, summarySelection, type SummaryFilter } from './summaryFilter';
import { useOverviewV2 } from './useOverviewV2';

const { get, auth } = vi.hoisted(() => ({ get: vi.fn(), auth: { id: 'admin-1', permissions: ['admin_management.read'] as string[] } }));
vi.mock('@/lib/axiosInstance', () => ({ axiosInstance: { get } }));
vi.mock('react-redux', () => ({ useSelector: (selector: (state: unknown) => unknown) => selector({ auth: { user: auth } }) }));

beforeEach(() => {
  vi.setSystemTime(new Date('2026-12-10T12:00:00Z'));
  auth.id = 'admin-1';
  auth.permissions = ['admin_management.read'];
  get.mockReset();
  get.mockResolvedValue({ data: { data: {} } });
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

function wrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

describe('Overview v2 integration', () => {
  it('unwraps the agreed envelope and forwards query parameters and cancellation', async () => {
    const summary = { revenue: { amountMinor: 520000000000, changePercent: null } };
    get.mockResolvedValueOnce({ data: { data: summary } });
    const signal = new AbortController().signal;
    expect(await fetchOverview('summary', { timezone: 'Africa/Lagos' }, signal)).toEqual(summary);
    expect(get).toHaveBeenCalledWith('/admin/overview-v2/summary', { params: { timezone: 'Africa/Lagos' }, signal });
  });

  it('requests all five endpoints with the agreed query names and Lagos dates', async () => {
    const { result } = renderHook(() => useOverviewV2(2026, 2025, 'revenue', { key: 'date', ascending: false }), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.transactions.isSuccess).toBe(true));
    const requested = Object.fromEntries(get.mock.calls.map(([url, options]) => [url, options.params]));
    expect(requested).toEqual({
      '/admin/overview-v2/summary': { period: 'monthly', year: 2026, month: 12, startDate: '2026-12-01', endDate: '2026-12-10', timezone: 'Africa/Lagos' },
      '/admin/overview-v2/revenue-chart': { year: 2026, comparisonYear: 2025, metric: 'revenue', throughMonth: 12, timezone: 'Africa/Lagos' },
      '/admin/overview-v2/top-services': { startDate: '2026-01-01', endDate: '2026-12-10', metric: 'volume', limit: 5, timezone: 'Africa/Lagos' },
      '/admin/overview-v2/active-users': { year: 2025, fromMonth: 7, toMonth: 12, timezone: 'Africa/Lagos' },
      '/admin/overview-v2/recent-transactions': { page: 1, limit: 8, sortBy: 'date', sortOrder: 'desc' },
    });
  });

  it('refetches changed chart, active-user, and sort queries without refetching independent sections', async () => {
    const { result, rerender } = renderHook(({ year, activeYear, metric, ascending }: { year: number; activeYear: number; metric: 'revenue' | 'profit'; ascending: boolean }) => useOverviewV2(year, activeYear, metric, { key: 'amount', ascending }), {
      wrapper: wrapper(), initialProps: { year: 2026, activeYear: 2026, metric: 'revenue', ascending: false },
    });
    await waitFor(() => expect(result.current.chart.isSuccess).toBe(true));
    get.mockClear();
    rerender({ year: 2025, activeYear: 2024, metric: 'profit', ascending: true });
    await waitFor(() => expect(get).toHaveBeenCalledTimes(3));
    expect(get).toHaveBeenCalledWith('/admin/overview-v2/revenue-chart', expect.objectContaining({ params: expect.objectContaining({ year: 2025, comparisonYear: 2024, metric: 'profit', throughMonth: 12 }) }));
    expect(get).toHaveBeenCalledWith('/admin/overview-v2/active-users', expect.objectContaining({ params: expect.objectContaining({ year: 2024 }) }));
    expect(get).toHaveBeenCalledWith('/admin/overview-v2/recent-transactions', expect.objectContaining({ params: expect.objectContaining({ sortBy: 'amount', sortOrder: 'asc' }) }));
  });

  it('does not request financial charts or services without the original overview permissions', async () => {
    auth.permissions = ['user_management.read'];
    const { result } = renderHook(() => useOverviewV2(2026, 2026, 'revenue', { key: 'date', ascending: false }), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.transactions.isSuccess).toBe(true));
    expect(result.current.canViewFinancials).toBe(false);
    expect(result.current.chart.fetchStatus).toBe('idle');
    expect(result.current.services.fetchStatus).toBe('idle');
    expect(get.mock.calls.map(([url]) => url)).toEqual([
      '/admin/overview-v2/summary', '/admin/overview-v2/active-users', '/admin/overview-v2/recent-transactions',
    ]);
  });

  it.each(['admin_management.read', 'admin_management.write', 'admin_management.create'])('allows financial sections with %s alone', async permission => {
    auth.permissions = [permission];
    const { result } = renderHook(() => useOverviewV2(2026, 2026, 'revenue', { key: 'date', ascending: false }), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.chart.isSuccess).toBe(true));
    expect(result.current.canViewFinancials).toBe(true);
    expect(result.current.services.isSuccess).toBe(true);
  });

  it('exposes request failures for section retry without replacing them with sample data', async () => {
    get.mockRejectedValue(new Error('Request failed'));
    await expect(fetchOverview('summary', {})).rejects.toThrow('Request failed');
  });

  it('converts kobo once and preserves missing future values and actual zero values', () => {
    expect(chartPoints([
      { month: 12, currentMinor: null, previousMinor: 100 },
      { month: 1, currentMinor: 12345, previousMinor: 0 },
    ])).toEqual([
      { month: 'Jan', current: 123.45, previous: 0 },
      { month: 'Dec', current: null, previous: 1 },
    ]);
    expect(percent(null)).toBe('—');
    expect(percent(-6.2)).toBe('-6.2%');
    expect(percent(0)).toBe('0.0%');
  });

  it('uses the Lagos calendar at month boundaries and full months for historical years', () => {
    expect(lagosDate(new Date('2026-11-30T23:30:00Z'))).toEqual({ year: 2026, month: 12, date: '2026-12-01' });
    expect(throughMonth(2026, { year: 2026, month: 2, date: '2026-02-04' })).toBe(2);
    expect(throughMonth(2025, { year: 2026, month: 2, date: '2026-02-04' })).toBe(12);
  });
});

describe('Overview summary filters', () => {
  const today = { year: 2026, month: 12, date: '2026-12-10' };
  const initial = defaultSummaryFilter(today);
  it.each([
    ['all', '2024-01-01', '2026-12-10'],
    ['year', '2026-01-01', '2026-12-10'],
    ['monthly', '2026-12-01', '2026-12-10'],
    ['last6months', '2026-07-01', '2026-12-10'],
    ['yesterday', '2026-12-09', '2026-12-09'],
    ['today', '2026-12-10', '2026-12-10'],
    ['range', '2026-11-01', '2026-11-30'],
  ] as const)('resolves %s to inclusive Lagos dates', (period, startDate, endDate) => {
    const selection = summarySelection({ ...initial, period, startDate: '2026-11-01', endDate: '2026-11-30' }, today);
    expect(selection.error).toBeNull();
    expect(selection.params).toMatchObject({ period, startDate, endDate, timezone: 'Africa/Lagos' });
  });
  it('handles full historical years, leap months, and six months crossing a year boundary', () => {
    expect(summarySelection({ ...initial, period: 'year', year: 2024 }, today).params.endDate).toBe('2024-12-31');
    expect(summarySelection({ ...initial, month: '2024-02' }, today).params.endDate).toBe('2024-02-29');
    expect(summarySelection({ ...initial, period: 'last6months' }, { year: 2026, month: 1, date: '2026-01-15' }).params.startDate).toBe('2025-08-01');
    expect(summarySelection({ ...initial, period: 'yesterday' }, { year: 2026, month: 1, date: '2026-01-01' }).params.startDate).toBe('2025-12-31');
  });
  it('rejects invalid, future, reversed, or pre-launch ranges', () => {
    for (const filter of [
      { ...initial, month: '' }, { ...initial, month: '2027-01' },
      { ...initial, period: 'range' as const, startDate: '2026-02-30', endDate: '2026-03-01' },
      { ...initial, period: 'range' as const, startDate: '2023-01-01' },
      { ...initial, period: 'range' as const, endDate: '2026-01-01' },
    ]) expect(summarySelection(filter, today).error).toBeTruthy();
  });
  it('refetches only summary when its filter changes and skips invalid ranges', async () => {
    const { result, rerender } = renderHook((filter: SummaryFilter) => useOverviewV2(2026, 2026, 'revenue', { key: 'date', ascending: false }, filter), { wrapper: wrapper(), initialProps: initial });
    await waitFor(() => expect(result.current.summary.isSuccess).toBe(true));
    get.mockClear();
    rerender({ ...initial, period: 'today' });
    await waitFor(() => expect(get).toHaveBeenCalledTimes(1));
    expect(get).toHaveBeenCalledWith('/admin/overview-v2/summary', expect.objectContaining({ params: expect.objectContaining({ period: 'today', startDate: '2026-12-10', endDate: '2026-12-10' }) }));
    get.mockClear();
    rerender({ ...initial, period: 'range', startDate: '', endDate: '' });
    expect(result.current.summary.fetchStatus).toBe('idle');
    expect(get).not.toHaveBeenCalled();
  });
});

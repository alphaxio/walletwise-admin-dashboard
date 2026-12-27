import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within, waitFor } from '@testing-library/react';
import AnalyticsV2 from './AnalyticsV2';
import { comparisonRange, csv, periodRange, topStates, unknownState } from './helpers';
import { filterTransactions, financialData, makeSampleTransactions, states } from './sampleData';
import type { AnalyticsQuery, AnalyticsResponses } from './types';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { responseFixtures } from './testFixtures';
const { get, auth } = vi.hoisted(() => ({ get: vi.fn(), auth: { id: 'admin-1', permissions: ['admin_management.read'] as string[] } }));
vi.mock('@/lib/axiosInstance', () => ({ axiosInstance: { defaults: { baseURL: 'https://admin.example.com/api/v1/' }, get } }));
vi.mock('react-redux', () => ({ useSelector: (selector: (state: unknown) => unknown) => selector({ auth: { user: auth } }) }));
beforeEach(() => {
  auth.permissions = ['admin_management.read'];
  get.mockReset();
  get.mockImplementation(async (endpoint: keyof AnalyticsResponses) => ({ data: { data: responseFixtures[endpoint] } }));
});
function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: 0 } } });
  return render(<QueryClientProvider client={client}><AnalyticsV2 /></QueryClientProvider>);
}

vi.mock('recharts', async () => ({ ...await vi.importActual<object>('recharts'), ResponsiveContainer: () => <div /> }));
afterEach(() => { cleanup(); vi.useRealTimers(); });
const now = new Date('2026-12-16T16:00:00+01:00');
const query: AnalyticsQuery = { startDate: '2026-12-16', endDate: '2026-12-16', service: 'all', comparison: 'previousPeriod', timezone: 'Africa/Lagos' };

describe('Analytics v2 data behavior', () => {
  it('resolves inclusive Lagos periods and equal-length comparisons across year boundaries', () => {
    const range = periodRange('last7days', query, new Date('2026-12-31T23:30:00Z'));
    expect(range).toEqual({ startDate: '2026-12-26', endDate: '2027-01-01' });
    expect(comparisonRange(range, 'previousPeriod')).toEqual({ startDate: '2026-12-19', endDate: '2026-12-25' });
    expect(comparisonRange({ startDate: '2024-02-29', endDate: '2024-02-29' }, 'previousYear')).toEqual({ startDate: '2023-02-28', endDate: '2023-02-28' });
    expect(comparisonRange(range, 'none')).toBeNull();
  });
  it('keeps revenue/profit totals consistent across summaries, categories, and hourly charts', () => {
    const records = makeSampleTransactions(now);
    for (const metric of ['revenue', 'profit'] as const) {
      const result = financialData(records, query, metric);
      expect(result.timeseries.points).toHaveLength(24);
      expect(result.timeseries.points.reduce((total, point) => total + point.amountMinor, 0)).toBe(result.summary.amountMinor);
      expect(result.categories.categories.reduce((total, category) => total + category.amountMinor, 0)).toBe(result.summary.amountMinor);
      expect(result.summary.transactionCount).toBe(result.transactions.filter(row => row.status === 'success').length);
    }
    const filtered = financialData(records, { ...query, service: 'airtime' }, 'revenue');
    expect(filtered.transactions.length).toBeGreaterThan(0);
    expect(filtered.transactions.every(row => row.service === 'airtime')).toBe(true);
    expect(filtered.categories.categories.map(row => row.service)).toEqual(['airtime']);
  });
  it('preserves all state totals when grouping smaller states into Others', () => {
    const grouped = topStates(states);
    expect(states).toHaveLength(37);
    expect(states.every(state => state.users >= 0)).toBe(true);
    expect(grouped).toHaveLength(10);
    expect(grouped.at(-1)?.name).toBe('Others (28)');
    expect(grouped.reduce((total, state) => total + state.users, 0)).toBe(20842);
    expect(grouped.reduce((total, state) => total + state.sharePercent, 0)).toBeCloseTo(100);
  });
  it('handles empty periods and disabled comparisons without invented changes or divide-by-zero', () => {
    const result = financialData([], { ...query, comparison: 'none' }, 'profit');
    expect(result.summary.amountMinor).toBe(0);
    expect(result.summary.amountChange.value).toBeNull();
    expect(result.summary.blendedMarginPercent).toBe(0);
    expect(result.summary.bestMarginService).toBeNull();
    expect(result.timeseries.points.every(point => point.previousAmountMinor === null)).toBe(true);
    expect(filterTransactions(makeSampleTransactions(now), { ...query, startDate: '2024-01-01', endDate: '2024-01-01' })).toEqual([]);
  });
  it('keeps unknown locations separate and does not invent an active-user count', () => {
    expect(unknownState({ totalUsers: 1000, totalStates: 37, states: [], unknown: 120 })).toEqual({ code: 'unknown', name: 'Unknown', users: 120, sharePercent: 12, activeUsers: null });
    expect(unknownState(responseFixtures['/users/states'])?.activeUsers).toBe(15);
  });
  it('quotes CSV fields and neutralizes spreadsheet formulas', () => {
    expect(csv([['a,b', 'a"b', '=SUM(A1)', '@tag']])).toBe('"a,b","a""b","\'=SUM(A1)","\'@tag"');
  });
});

describe('Analytics v2 interactions', () => {
  it('opens the all-states drawer, searches, and closes it', async () => {
    renderPage();
    fireEvent.click(screen.getByRole('tab', { name: 'users' }));
    fireEvent.click(screen.getByRole('button', { name: 'View all 37 states' }));
    const drawer = screen.getByRole('dialog');
    expect(within(drawer).getByText('All states of origin')).toBeTruthy();
    expect(await within(drawer).findByText('Lagos')).toBeTruthy();
    expect(within(drawer).queryByText('Unknown')).toBeNull();
    expect(within(drawer).getByText(/Known for 10,730 of 20,842 users/)).toBeTruthy();
    fireEvent.change(within(drawer).getByPlaceholderText('Search states'), { target: { value: 'Lagos' } });
    expect(within(drawer).getByText('Lagos')).toBeTruthy();
    expect(within(drawer).queryByText('Oyo')).toBeNull();
    fireEvent.click(within(drawer).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
  it('supports keyboard user search and rejects invalid custom ranges', async () => {
    renderPage();
    fireEvent.click(screen.getByRole('tab', { name: 'users' }));
    const search = screen.getByRole('combobox', { name: 'Find a user by name, tag or phone' });
    fireEvent.change(search, { target: { value: 'ada' } });
    expect(await screen.findByRole('option', { name: /Adamu Shehu/ })).toBeTruthy();
    fireEvent.keyDown(search, { key: 'ArrowDown' });
    fireEvent.keyDown(search, { key: 'Enter' });
    expect(within(screen.getByRole('dialog')).getByRole('heading', { name: 'Adamu Shehu' })).toBeTruthy();
    await waitFor(() => expect(get).toHaveBeenCalledWith('/transactions', expect.objectContaining({ params: expect.objectContaining({ userId: 'user-123', limit: 5 }) })));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Close' }));
    fireEvent.change(screen.getByRole('combobox', { name: 'Period' }), { target: { value: 'custom' } });
    fireEvent.change(screen.getByLabelText('Start date'), { target: { value: '2023-01-01' } });
    expect(screen.getByRole('alert').textContent).toContain('1 January 2024');
  });
});

describe('Analytics API integration', () => {
  it('shows transfers and in-app transactions apart, each with its own average', async () => {
    renderPage();
    expect(await screen.findByText('In-app transactions')).toBeTruthy();
    expect(screen.getByText('423 transactions · average ₦32,524.82')).toBeTruthy();
    expect(screen.getByText('58 transactions · average ₦592.38')).toBeTruthy();
    expect(screen.getByText('365 transactions · average ₦37,599.02')).toBeTruthy();
    expect(screen.queryByText(/revenue/i)).toBeNull();
  });
  it('still loads when the API does not send the split yet', async () => {
    get.mockImplementation(async (endpoint: keyof AnalyticsResponses) => ({ data: { data: endpoint === '/summary' ? { ...responseFixtures['/summary'], volume: undefined } : responseFixtures[endpoint] } }));
    renderPage();
    expect(await screen.findByText('In-app transactions')).toBeTruthy();
  });
  it('has no recent transactions list and does not request one', async () => {
    renderPage();
    await screen.findByText('Total transactions');
    expect(screen.queryByText('Recent transactions')).toBeNull();
    expect(get.mock.calls.some(([endpoint]) => endpoint === '/transactions')).toBe(false);
  });
  it('filters by education, events and dollar card', async () => {
    renderPage();
    for (const [value, label] of [['education', 'Education'], ['events', 'Events'], ['virtual-card', 'Dollar card']]) {
      fireEvent.change(screen.getByRole('combobox', { name: 'Service' }), { target: { value } });
      await waitFor(() => expect(get).toHaveBeenCalledWith('/summary', expect.objectContaining({ params: expect.objectContaining({ service: value }) })));
      expect(await screen.findByText(`${label} value`)).toBeTruthy();
    }
  });
  it('sorts active users on the server and goes back to page 1', async () => {
    renderPage();
    fireEvent.click(screen.getByRole('tab', { name: 'users' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Next' }));
    await waitFor(() => expect(get).toHaveBeenCalledWith('/users/active', expect.objectContaining({ params: expect.objectContaining({ page: 2 }) })));
    fireEvent.click(within(screen.getByRole('region', { name: 'Most active users' })).getByRole('button', { name: 'Amount spent' }));
    await waitFor(() => expect(get).toHaveBeenCalledWith('/users/active', expect.objectContaining({ params: expect.objectContaining({ page: 1, sortBy: 'amountSpent' }) })));
  });
  it('requests daily charts for ranges over 31 days and requests the selected profit metric', async () => {
    renderPage();
    fireEvent.click(screen.getByRole('tab', { name: 'profit' }));
    fireEvent.change(screen.getByRole('combobox', { name: 'Period' }), { target: { value: 'custom' } });
    fireEvent.change(screen.getByLabelText('Start date'), { target: { value: '2024-01-01' } });
    await waitFor(() => expect(get).toHaveBeenCalledWith('/timeseries', expect.objectContaining({ params: expect.objectContaining({ startDate: '2024-01-01', metric: 'profit', granularity: 'day' }) })));
  });
  it('shows retry for a failed section while other sections can load', async () => {
    get.mockImplementation(async (endpoint: keyof AnalyticsResponses) => {
      if (endpoint === '/categories') throw Object.assign(new Error('Bad request'), { response: { status: 400 } });
      return { data: { data: responseFixtures[endpoint] } };
    });
    renderPage();
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toContain('Unable to load categories');
    expect(await screen.findByText('Total transactions')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(get.mock.calls.filter(([endpoint]) => endpoint === '/categories')).toHaveLength(2));
  });
});

describe('Analytics permissions', () => {
  it('does not request analytics for an account without the original analytics permissions', async () => {
    auth.permissions = ['user_management.read'];
    renderPage();
    await Promise.resolve();
    expect(get).not.toHaveBeenCalled();
  });
});

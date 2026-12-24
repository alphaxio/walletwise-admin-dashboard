import type { ActiveUser, AnalyticsQuery, AnalyticsTransaction, CategoryTotals, FinancialMetric, FinancialSummary, StateStat, TimeSeries, UsersSummary } from './types';
import { comparisonRange, dateKey } from './helpers';

export const serviceOptions = [
  ['all', 'All services'], ['transfer', 'Transfer'], ['giftcard', 'Giftcard'], ['airtime', 'Airtime'], ['betting', 'Betting'], ['data', 'Data'], ['electricity', 'Electricity'], ['cable', 'Cable'], ['esim', 'E-SIM'], ['lock-save', 'Lock save'],
] as const;
export const palette = ['#3182ff', '#ed7b00', '#00b34f', '#ff304a', '#9f3900', '#ff7600', '#6027d9', '#f42b9a', '#6530de', '#737373'];
const names = ['Adamu Shehu', 'Amaka Obi', 'Tobi Adewale', 'Fatima Sani', 'Emeka Nnaji', 'Adaeze Nwosu', 'Ada Okonkwo', 'Yemi Balogun'];
const tags = ['adamu', 'amakao', 'tobiade', 'fatimas', 'emekan', 'adaeze', 'adaok', 'yemib'];
export const sampleUsers = names.map((fullName, i) => ({ id: `sample-user-${i + 1}`, fullName, userTag: tags[i], maskedPhone: `+234 803 *** ${4471 + i * 67}` }));
export function makeSampleTransactions(now = new Date()): AnalyticsTransaction[] {
  const today = dateKey(now);
  return Array.from({ length: 420 * 18 }, (_, i) => {
    const day = Math.floor(i / 18);
    const date = new Date(Date.parse(`${today}T00:00:00+01:00`) - day * 86400000 + (i % 18) * 3600000);
    return {
      id: `sample-tx-${i}`, transactionId: `WW${2026000000 + i}`, date: date.toISOString(),
      user: sampleUsers[(i * 7 + day) % sampleUsers.length],
      amountMinor: [150000000, 7500000, 750000, 500000, 35000, 120000, 50000000][i % 7] + (day % 5) * 10000,
      type: i % 3 ? 'credit' : 'debit', channel: i % 4 === 0 ? 'Usertag' : 'Bank',
      service: serviceOptions[1 + i % (serviceOptions.length - 1)][0], status: i % 11 === 0 ? 'failed' : i % 17 === 0 ? 'pending' : 'success',
    };
  });
}
export function filterTransactions(records: AnalyticsTransaction[], query: AnalyticsQuery) {
  return records.filter(row => {
    const day = dateKey(new Date(row.date));
    return day >= query.startDate && day <= query.endDate && (query.service === 'all' || row.service === query.service);
  });
}
// Sample-only revenue and provider cost assumptions; the backend supplies actual ledger aggregates.
const revenueMinor = (row: AnalyticsTransaction) => row.status !== 'success' ? 0 : Math.round(row.amountMinor * (row.service === 'transfer' ? 0.001 : 0.025));
const profitMinor = (row: AnalyticsTransaction) => row.id.endsWith('0') ? 0 : Math.round(revenueMinor(row) * (row.service === 'data' ? 0.6 : 0.25));
const sum = (rows: AnalyticsTransaction[], metric: FinancialMetric) => rows.reduce((value, row) => value + (metric === 'revenue' ? revenueMinor(row) : profitMinor(row)), 0);
const delta = (current: number, previous: number, compare: boolean) => !compare || previous === 0 ? null : (current / previous - 1) * 100;
export function financialData(records: AnalyticsTransaction[], query: AnalyticsQuery, metric: FinancialMetric) {
  const rows = filterTransactions(records, query);
  const comparison = comparisonRange(query, query.comparison);
  const previous = comparison ? filterTransactions(records, { ...query, ...comparison }) : [];
  const total = sum(rows, metric), previousTotal = sum(previous, metric);
  const successful = rows.filter(row => row.status === 'success');
  const previousSuccessful = previous.filter(row => row.status === 'success');
  const volume = successful.reduce((total, row) => total + row.amountMinor, 0);
  const previousVolume = previousSuccessful.reduce((total, row) => total + row.amountMinor, 0);
  const categories = serviceOptions.slice(1).map(([service, label]) => {
    const amountMinor = sum(rows.filter(row => row.service === service), metric);
    return { service, label, amountMinor, sharePercent: total ? amountMinor / total * 100 : 0 };
  }).filter(row => query.service === 'all' || query.service === row.service).sort((a, b) => b.amountMinor - a.amountMinor);
  const allTotal = sum(filterTransactions(records, { ...query, service: 'all' }), metric);
  const concentration = allTotal ? (categories[0]?.amountMinor ?? 0) / allTotal * 100 : 0;
  const previousCategories = serviceOptions.slice(1).map(([service]) => sum(previous.filter(row => row.service === service), metric));
  const previousAll = sum(comparison ? filterTransactions(records, { ...query, ...comparison, service: 'all' }) : [], metric);
  const previousConcentration = previousAll ? Math.max(0, ...previousCategories) / previousAll * 100 : 0;
  const margins = serviceOptions.slice(1).map(([service, label]) => {
    const categoryRows = rows.filter(row => row.service === service && row.status === 'success');
    const categoryVolume = categoryRows.reduce((sum, row) => sum + row.amountMinor, 0);
    return { service, label, marginPercent: categoryVolume ? sum(categoryRows, 'profit') / categoryVolume * 100 : 0, count: categoryRows.length };
  }).filter(row => row.count).sort((a, b) => b.marginPercent - a.marginPercent);
  const zeroMargin = successful.filter(row => profitMinor(row) === 0).reduce((total, row) => total + row.amountMinor, 0);
  const average = successful.length ? sum(rows, 'revenue') / successful.length : 0;
  const previousAverage = previousSuccessful.length ? sum(previous, 'revenue') / previousSuccessful.length : 0;
  const margin = volume ? sum(rows, 'profit') / volume * 100 : 0;
  const previousMargin = previousVolume ? sum(previous, 'profit') / previousVolume * 100 : 0;
  const summary: FinancialSummary = {
    metric, amountMinor: total, amountChange: { value: delta(total, previousTotal, !!comparison), unit: 'percent' },
    transactionCount: successful.length, transactionChange: { value: delta(successful.length, previousSuccessful.length, !!comparison), unit: 'percent' },
    averageTransactionMinor: Math.round(average), averageTransactionChange: { value: delta(average, previousAverage, !!comparison), unit: 'percent' },
    concentrationPercent: concentration, concentrationChange: { value: comparison ? concentration - previousConcentration : null, unit: 'percentagePoints' },
    blendedMarginPercent: margin, blendedMarginChange: { value: comparison ? margin - previousMargin : null, unit: 'percentagePoints' },
    bestMarginService: margins[0] ?? null, zeroMarginVolumeMinor: zeroMargin, zeroMarginVolumePercent: volume ? zeroMargin / volume * 100 : 0,
  };
  const days = Math.round((Date.parse(query.endDate) - Date.parse(query.startDate)) / 86400000) + 1;
  const hourly = days === 1;
  const bucketSize = hourly ? 3600000 : 86400000;
  const totals = (data: AnalyticsTransaction[], start: string) => {
    const startTime = Date.parse(`${start}T00:00:00+01:00`);
    const buckets = new Map<number, number>();
    for (const row of data) {
      const index = Math.floor((Date.parse(row.date) - startTime) / bucketSize);
      buckets.set(index, (buckets.get(index) ?? 0) + sum([row], metric));
    }
    return buckets;
  };
  const currentBuckets = totals(rows, query.startDate);
  const previousBuckets = comparison ? totals(previous, comparison.startDate) : null;
  const points = Array.from({ length: hourly ? 24 : days }, (_, i) => ({
    date: new Date(Date.parse(`${query.startDate}T00:00:00+01:00`) + i * bucketSize).toISOString(),
    amountMinor: currentBuckets.get(i) ?? 0,
    previousAmountMinor: previousBuckets ? previousBuckets.get(i) ?? 0 : null,
  }));
  return { summary, timeseries: { metric, granularity: hourly ? 'hour' : 'day', points } as TimeSeries, categories: { metric, categories } as CategoryTotals, transactions: rows.sort((a, b) => b.date.localeCompare(a.date)) };
}
const stateNames = ['Lagos', 'Oyo', 'FCT', 'Rivers', 'Niger', 'Enugu', 'Edo', 'Delta', 'Kano', 'Kaduna', 'Ogun', 'Katsina', 'Abia', 'Anambra', 'Imo', 'Kwara', 'Akwa Ibom', 'Adamawa', 'Bauchi', 'Bayelsa', 'Benue', 'Borno', 'Cross River', 'Ebonyi', 'Ekiti', 'Gombe', 'Jigawa', 'Kebbi', 'Kogi', 'Nasarawa', 'Ondo', 'Osun', 'Plateau', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara'];
const counts = [7420, 3310, 2690, 1980, 1240, 1060, 890, 720, 560, ...Array.from({ length: 28 }, (_, i) => i === 27 ? 0 : i === 26 ? 4 : Math.max(5, 60 - i * 2))];
counts[9] += 20842 - counts.reduce((sum, count) => sum + count, 0);
export const states: StateStat[] = stateNames.map((name, i) => ({ code: name.toLowerCase().replaceAll(' ', '-'), name, users: counts[i], sharePercent: counts[i] / 20842 * 100, activeUsers: Math.floor(counts[i] * 0.308) }));
export function usersData(records: AnalyticsTransaction[], query: AnalyticsQuery) {
  const rows = filterTransactions(records, { ...query, service: 'all' });
  const comparison = comparisonRange(query, query.comparison);
  const previous = comparison ? filterTransactions(records, { ...query, ...comparison, service: 'all' }) : [];
  const distinct = (data: AnalyticsTransaction[]) => new Set(data.map(row => row.user.id)).size;
  const active: ActiveUser[] = sampleUsers.map(user => {
    const activity = rows.filter(row => row.user.id === user.id);
    return { ...user, transactions: activity.length, amountSpentMinor: activity.filter(row => row.type === 'debit' && row.status === 'success').reduce((total, row) => total + row.amountMinor, 0), lastActive: activity.map(row => row.date).sort().at(-1) ?? '' };
  }).filter(user => user.transactions).sort((a, b) => b.transactions - a.transactions);
  const summary: UsersSummary = { totalUsers: 20842, totalUsersChange: { value: comparison ? 214 : null, unit: 'count' }, activeUsers: distinct(rows), activeUsersChange: { value: delta(distinct(rows), distinct(previous), !!comparison), unit: 'percent' }, coveredStates: states.filter(state => state.users > 0).length, totalStates: 37, lowestState: { name: 'Yobe', users: 4 }, referredSignups: 4654, referredSignupsChange: { value: comparison ? 46 : null, unit: 'count' } };
  return { summary, active };
}

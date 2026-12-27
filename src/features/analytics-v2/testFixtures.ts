import type { AnalyticsResponses } from './types';
const percent = { value: 8.4, unit: 'percent' as const };
const count = { value: 214, unit: 'count' as const };
export const user = { id: 'user-123', fullName: 'Adamu Shehu', userTag: 'adamu', maskedPhone: '+234 803 *** 4471' };
export const responseFixtures: AnalyticsResponses = {
  '/summary': {
    metric: 'revenue', amountMinor: 12345600, amountChange: percent, transactionCount: 110,
    volume: {
      total: { amountMinor: 1375800000, amountChange: percent, transactionCount: 423, averageMinor: 3252482 },
      inApp: { amountMinor: 3435800, amountChange: percent, transactionCount: 58, averageMinor: 59238 },
      transfers: { amountMinor: 1372364200, amountChange: percent, transactionCount: 365, averageMinor: 3759902 },
    },
    transactionChange: percent, averageTransactionMinor: 112233, averageTransactionChange: percent,
    concentrationPercent: 37, concentrationChange: { value: 1.8, unit: 'percentagePoints' },
    blendedMarginPercent: 0.03, blendedMarginChange: { value: 0.01, unit: 'percentagePoints' },
    bestMarginService: { service: 'data', label: 'Data', marginPercent: 4.8 }, zeroMarginVolumeMinor: 190000000, zeroMarginVolumePercent: 38,
  },
  '/timeseries': { metric: 'revenue', granularity: 'hour', points: [{ date: '2026-12-23T12:00:00+01:00', amountMinor: 12345600, previousAmountMinor: null }] },
  '/categories': { metric: 'revenue', categories: [{ service: 'airtime', label: 'Airtime', amountMinor: 12345600, sharePercent: 100 }] },
  '/transactions': { transactions: [{ id: 'tx-1', transactionId: 'WW202600001', date: '2026-12-23T14:32:00+01:00', user, amountMinor: 150000000, type: 'credit', channel: 'Bank', service: 'transfer', status: 'success' }], pagination: { page: 1, limit: 11, total: 25, totalPages: 3 } },
  '/users/summary': { totalUsers: 20842, totalUsersChange: count, activeUsers: 6424, activeUsersChange: percent, coveredStates: 36, totalStates: 37, lowestState: { name: 'Yobe', users: 4 }, referredSignups: 4654, referredSignupsChange: count },
  '/users/states': { totalUsers: 20842, totalStates: 37, states: [{ code: 'lagos', name: 'Lagos', users: 7420, sharePercent: 35.6, activeUsers: 2287 }, { code: 'oyo', name: 'Oyo', users: 3310, sharePercent: 15.9, activeUsers: 1020 }], unknown: { users: 120, sharePercent: 0.58, activeUsers: 15 } },
  '/users/active': { users: [{ ...user, transactions: 22, amountSpentMinor: 21230000, lastActive: null }], pagination: { page: 1, limit: 5, total: 6, totalPages: 2 } },
  '/users/search': { users: [user], total: 1 },
};

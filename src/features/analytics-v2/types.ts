export type FinancialMetric = 'revenue' | 'profit';
export type AnalyticsView = FinancialMetric | 'users';
export type Period = 'today' | 'yesterday' | 'last7days' | 'last30days' | 'thisMonth' | 'custom';
export type Comparison = 'previousPeriod' | 'previousYear' | 'none';
export interface DateRange { startDate: string; endDate: string }
export interface AnalyticsQuery extends DateRange {
  service: string;
  comparison: Comparison;
  timezone: 'Africa/Lagos';
}
export interface Change { value: number | null; unit: 'percent' | 'percentagePoints' | 'count' }
export interface VolumeStat { amountMinor: number; amountChange: Change; transactionCount: number; averageMinor: number }
export interface FinancialSummary {
  metric: FinancialMetric;
  /** Always across every service, whatever service is selected. */
  volume?: { total: VolumeStat; inApp: VolumeStat; transfers: VolumeStat };
  amountMinor: number;
  amountChange: Change;
  transactionCount: number;
  transactionChange: Change;
  averageTransactionMinor: number;
  averageTransactionChange: Change;
  concentrationPercent: number;
  concentrationChange: Change;
  blendedMarginPercent: number;
  blendedMarginChange: Change;
  bestMarginService: { service: string; label: string; marginPercent: number } | null;
  zeroMarginVolumeMinor: number;
  zeroMarginVolumePercent: number;
}
export interface TimeSeries {
  metric: FinancialMetric;
  granularity: 'hour' | 'day' | 'month';
  points: { date: string; amountMinor: number; previousAmountMinor: number | null }[];
}
export interface CategoryTotals {
  metric: FinancialMetric;
  categories: { service: string; label: string; amountMinor: number; sharePercent: number }[];
}
export interface AnalyticsTransaction {
  id: string;
  transactionId: string;
  date: string;
  user: { id: string; fullName: string; userTag: string };
  amountMinor: number;
  type: 'credit' | 'debit';
  channel: string;
  service: string;
  status: 'success' | 'failed' | 'pending';
}
export interface PageInfo { page: number; limit: number; total: number; totalPages: number }
export interface UsersSummary {
  totalUsers: number;
  totalUsersChange: Change;
  activeUsers: number;
  activeUsersChange: Change;
  coveredStates: number;
  totalStates: number;
  lowestState: { name: string; users: number } | null;
  referredSignups: number;
  referredSignupsChange: Change;
}
export interface StateStat { code: string; name: string; users: number; sharePercent: number; activeUsers: number | null }
export interface ActiveUser {
  id: string;
  fullName: string;
  userTag: string;
  maskedPhone: string;
  transactions: number;
  amountSpentMinor: number;
  lastActive: string | null;
}
export type SearchUser = Pick<ActiveUser, 'id' | 'fullName' | 'userTag' | 'maskedPhone'>;
export interface StatesResponse {
  totalUsers: number; totalStates: number; states: StateStat[];
  unknown?: number | { users: number; sharePercent?: number; activeUsers?: number | null } | null;
}
// All endpoints return { data: T }. Money uses integer kobo.
export interface AnalyticsResponses {
  '/summary': FinancialSummary;
  '/timeseries': TimeSeries;
  '/categories': CategoryTotals;
  '/transactions': { transactions: AnalyticsTransaction[]; pagination: PageInfo };
  '/users/summary': UsersSummary;
  '/users/states': StatesResponse;
  '/users/active': { users: ActiveUser[]; pagination: PageInfo };
  '/users/search': { users: SearchUser[]; total: number };
}

import { axiosInstance } from '@/lib/axiosInstance';

export type Metric = 'revenue' | 'profit';
export interface Summary {
  revenue: { amountMinor: number; changePercent: number | null };
  profit: { amountMinor: number; changePercent: number | null };
  disputes: { total: number; open: number; resolved: number };
  users: { total: number; changePercent: number | null; newInPeriod?: number; newChangePercent?: number | null };
}
export interface RevenueChart {
  year: number;
  comparisonYear: number;
  metric: Metric;
  throughMonth: number;
  points: { month: number; currentMinor: number | null; previousMinor: number | null }[];
  summary: {
    totalMinor: number;
    previousTotalMinor: number;
    changePercent: number | null;
    monthlyAverageMinor: number;
    bestMonth: { month: number; amountMinor: number } | null;
    lowestMonth: { month: number; amountMinor: number } | null;
  };
}
export interface TopServices {
  metric: 'volume' | Metric;
  services: { service: string; label: string; amountMinor: number }[];
}
export interface ActiveUsers {
  year: number;
  months: { month: number; activeUsers: number }[];
}
export interface RecentTransaction {
  id: string;
  date: string;
  type: string;
  asset: string;
  service: string;
  amountMinor: number;
  user: { id: string; fullName: string | null } | null;
  status: string;
}
export interface RecentTransactions {
  transactions: RecentTransaction[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}
export interface OverviewResponses {
  summary: Summary;
  'revenue-chart': RevenueChart;
  'top-services': TopServices;
  'active-users': ActiveUsers;
  'recent-transactions': RecentTransactions;
}
export async function fetchOverview<K extends keyof OverviewResponses>(
  endpoint: K,
  params: Record<string, string | number>,
  signal?: AbortSignal,
): Promise<OverviewResponses[K]> {
  const response = await axiosInstance.get<{ data: OverviewResponses[K] }>(
    `/admin/overview-v2/${endpoint}`, { params, signal },
  );
  return response.data.data;
}

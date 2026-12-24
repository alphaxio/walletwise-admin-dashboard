import { axiosInstance } from '@/lib/axiosInstance';
import type { AnalyticsResponses } from './types';

// The shared base may be an origin, /api/v1, or /api/v1/admin.
export function analyticsBaseURL(base = axiosInstance.defaults.baseURL ?? '') {
  const origin = base.replace(/\/+$/, '').replace(/\/api\/v1(?:\/admin)?$/, '');
  return `${origin}/api/v1/admin/analytics-v2`;
}
export async function fetchAnalytics<K extends keyof AnalyticsResponses>(
  endpoint: K,
  params: Record<string, string | number>,
  signal?: AbortSignal,
): Promise<AnalyticsResponses[K]> {
  const response = await axiosInstance.get<{ data: AnalyticsResponses[K] }>(endpoint, {
    baseURL: analyticsBaseURL(), params, signal,
  });
  return response.data.data;
}

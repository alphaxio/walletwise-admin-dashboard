import { afterEach, describe, expect, it, vi } from 'vitest';
import { axiosInstance } from '@/lib/axiosInstance';
import type { InternalAxiosRequestConfig } from 'axios';
import { analyticsBaseURL, fetchAnalytics } from './api';
import { responseFixtures } from './testFixtures';

vi.mock('@/lib/helpers/cookie', () => ({ readAuthCookie: () => 'test-admin-token' }));
const originalAdapter = axiosInstance.defaults.adapter;
const originalBase = axiosInstance.defaults.baseURL;
afterEach(() => { axiosInstance.defaults.adapter = originalAdapter; axiosInstance.defaults.baseURL = originalBase; });

describe('Analytics API transport', () => {
  it.each(['https://admin.example.com', 'https://admin.example.com/api/v1/', 'https://admin.example.com/api/v1/admin/'])('uses the exact analytics base with shared base %s', base => {
    expect(analyticsBaseURL(base)).toBe('https://admin.example.com/api/v1/admin/analytics-v2');
  });
  it('uses the existing Bearer token, query params and cancellation, and unwraps data', async () => {
    axiosInstance.defaults.baseURL = 'https://admin.example.com/api/v1/';
    const requests: InternalAxiosRequestConfig[] = [];
    axiosInstance.defaults.adapter = async config => {
      requests.push(config);
      return { config, data: { data: responseFixtures['/users/search'] }, status: 200, statusText: 'OK', headers: {} };
    };
    const signal = new AbortController().signal;
    expect(await fetchAnalytics('/users/search', { search: 'ada', limit: 5 }, signal)).toEqual(responseFixtures['/users/search']);
    expect(axiosInstance.getUri(requests[0])).toBe('https://admin.example.com/api/v1/admin/analytics-v2/users/search?search=ada&limit=5');
    expect(requests[0].headers.Authorization).toBe('Bearer test-admin-token');
    expect(requests[0].signal).toBe(signal);
  });
});

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { changePassword } from './index';
import { validatePassword } from '../helpers/validatePassword';

const { patch, post } = vi.hoisted(() => ({ patch: vi.fn(), post: vi.fn() }));
vi.mock('@/lib/axiosInstance', () => ({ axiosInstance: { patch, post } }));

beforeEach(() => {
  patch.mockReset();
  post.mockReset();
  patch.mockResolvedValue({ data: { success: true } });
});

describe('admin change password', () => {
  it('uses PATCH /admins/me/password, which is the route the API has', async () => {
    const body = { oldPassword: 'old', newPassword: 'Newpass12!x', confirmPassword: 'Newpass12!x' };
    await changePassword(body);
    expect(patch).toHaveBeenCalledWith('/admins/me/password', body);
    expect(post).not.toHaveBeenCalled();
  });
});

describe('new password rules match the API', () => {
  const allPass = (p: string) => Object.values(validatePassword(p)).every(Boolean);

  it('accepts a password the API accepts', () => {
    expect(allPass('Newpass12!x')).toBe(true);
  });

  it('needs at least 10 characters', () => {
    expect(validatePassword('Abcde12!x').minLength).toBe(false);
    expect(validatePassword('Abcdef12!x').minLength).toBe(true);
  });

  it('only counts the special characters the API allows', () => {
    expect(validatePassword('Newpass12#x').hasSpecialChar).toBe(false);
    expect(validatePassword('Newpass12#x').onlyAllowedChars).toBe(false);
    expect(allPass('Newpass12#x')).toBe(false);
  });

  it('handles an empty value', () => {
    expect(allPass('')).toBe(false);
  });
});

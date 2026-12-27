import { beforeEach, expect, it, vi } from 'vitest';
import { promiseErrorFunction } from './promiseError';

const { error } = vi.hoisted(() => ({ error: vi.fn() }));
vi.mock('@/lib/toast', () => ({ toast: { error } }));
beforeEach(() => error.mockReset());

it('says the server could not be reached when there was no reply', () => {
  promiseErrorFunction({ code: 'ERR_NETWORK' });
  expect(error).toHaveBeenCalledWith(expect.stringContaining('Could not reach the server'));
});
it('keeps the message the server sent', () => {
  promiseErrorFunction({ code: 'ERR_BAD_REQUEST', response: { data: { message: 'Invalid email or password' } } });
  expect(error).toHaveBeenCalledWith('Invalid email or password');
});
it('still reports a server error when the reply has no message', () => {
  promiseErrorFunction({ code: 'ERR_BAD_RESPONSE', response: {} });
  expect(error).toHaveBeenCalledWith(expect.stringContaining('Internal Server Error'));
});

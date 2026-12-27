import { expect, it } from 'vitest';
import { greetingFor } from './useGreeting';

it.each([
  ['2026-12-26T22:59:00Z', 'Good evening'],
  ['2026-12-26T23:00:00Z', 'Good morning'],
  ['2026-12-27T10:59:00Z', 'Good morning'],
  ['2026-12-27T11:00:00Z', 'Good afternoon'],
  ['2026-12-27T15:59:00Z', 'Good afternoon'],
  ['2026-12-27T16:00:00Z', 'Good evening'],
])('greets by Lagos time at %s', (time, greeting) => {
  expect(greetingFor(new Date(time))).toBe(greeting);
});

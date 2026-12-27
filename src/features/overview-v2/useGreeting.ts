import { useSyncExternalStore } from 'react';

/** Greeting for the time of day in Lagos. */
export function greetingFor(now: Date) {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', hourCycle: 'h23' }).format(now));
  return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
}
function everyMinute(onChange: () => void) {
  const timer = setInterval(onChange, 60_000);
  return () => clearInterval(timer);
}
/** Changes by itself while the page is open. The server can't know the time the page is read, so it renders "Hello". */
export const useGreeting = () => useSyncExternalStore(everyMinute, () => greetingFor(new Date()), () => 'Hello');

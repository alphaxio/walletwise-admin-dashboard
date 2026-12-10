export const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const compactMoney = (amount: number) => `₦${new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(amount)}`;
export const money = (amount: number) => new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(amount);
export const percent = (value: number | null | undefined) => value == null ? '—' : `${value > 0 ? '+' : ''}${value.toFixed(1)}%`;
export function lagosDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const part = (type: string) => parts.find(item => item.type === type)!.value;
  return { year: Number(part('year')), month: Number(part('month')), date: `${part('year')}-${part('month')}-${part('day')}` };
}
export const throughMonth = (year: number, now = lagosDate()) => year === now.year ? now.month : 12;
export function chartPoints(points: { month: number; currentMinor: number | null; previousMinor: number | null }[]) {
  return [...points].sort((a, b) => a.month - b.month).map(point => ({
    month: months[point.month - 1],
    current: point.currentMinor == null ? null : point.currentMinor / 100,
    previous: point.previousMinor == null ? null : point.previousMinor / 100,
  }));
}

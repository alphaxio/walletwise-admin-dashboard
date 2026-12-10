import type { ReactNode } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

export function Placeholder({ className = '' }: { className?: string }) {
  return <Skeleton aria-hidden="true" className={`bg-gray-200 dark:bg-gray-700 motion-reduce:animate-none ${className}`} />;
}
function Loading({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return <div role="status" aria-label={`Loading ${label}`} className={className}><span className="sr-only">Loading {label}…</span><div aria-hidden="true">{children}</div></div>;
}
export function SummarySkeleton({ financials = true }: { financials?: boolean }) {
  return <Loading label="summary" className="min-w-0"><div className={`grid min-w-0 gap-3 sm:grid-cols-2 ${financials ? "xl:grid-cols-4" : ""}`}>
    {Array.from({ length: financials ? 4 : 2 }, (_, i) => <div key={i} className="min-w-0 rounded-xl border border-gray-200/80 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
      <div className="flex items-center justify-between gap-2"><Placeholder className="h-4 w-24" /><Placeholder className="h-[33px] w-[33px] rounded-lg" /></div>
      <div className="mt-3 flex items-center gap-2"><Placeholder className="h-9 w-28" /><Placeholder className="h-3 w-12" /></div>
      <Placeholder className="mt-3 h-4 w-24" />
    </div>)}
  </div></Loading>;
}
export function RevenueSkeleton() {
  return <Loading label="revenue chart">
    <div className="mt-7 flex h-72 gap-3 sm:h-80"><div className="flex w-12 shrink-0 flex-col justify-between pb-8">{Array.from({ length: 5 }, (_, i) => <Placeholder key={i} className="h-3 w-10" />)}</div>
      <div className="flex min-w-0 flex-1 flex-col"><div className="relative flex-1 overflow-hidden border-b border-gray-100 dark:border-gray-700"><div className="absolute inset-0 flex flex-col justify-between">{Array.from({ length: 5 }, (_, i) => <div key={i} className="border-t border-dashed border-gray-100 dark:border-gray-700" />)}</div><svg viewBox="0 0 600 250" preserveAspectRatio="none" className="absolute inset-0 h-full w-full animate-pulse text-gray-200 motion-reduce:animate-none dark:text-gray-700"><path d="M0 180 Q55 150 100 175 T200 130 T300 110 T400 80 T500 100 T600 60 L600 250 L0 250 Z" fill="currentColor" /></svg></div><div className="flex h-8 items-end justify-between gap-2">{Array.from({ length: 6 }, (_, i) => <Placeholder key={i} className="h-3 w-6" />)}</div></div>
    </div>
    <div className="mt-6 grid grid-cols-2 gap-5 border-t border-gray-100 pt-5 dark:border-gray-700 lg:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <div key={i}><Placeholder className="h-4 w-24 max-w-full" /><Placeholder className="mt-2 h-5 w-20" /><Placeholder className="mt-1 h-4 w-16" /></div>)}</div>
  </Loading>;
}
export function ServicesSkeleton() {
  return <Loading label="top services" className="mt-9"><div className="space-y-5">{[100, 65, 55, 45, 35].map((width, i) => <div key={i} className="flex items-center gap-3"><Placeholder className="h-5 w-16 shrink-0" /><div className="min-w-0 flex-1"><div style={{ width: `${width}%` }}><Placeholder className="h-2.5 w-full rounded-full" /></div></div><Placeholder className="h-4 w-16 shrink-0" /></div>)}</div></Loading>;
}
export function ActiveUsersSkeleton() {
  return <Loading label="active users"><div className="flex h-52 gap-3"><div className="flex w-5 shrink-0 flex-col justify-between pb-6">{Array.from({ length: 4 }, (_, i) => <Placeholder key={i} className="h-3 w-5" />)}</div><div className="flex min-w-0 flex-1 items-end justify-around gap-2 border-b border-gray-100 pb-6 dark:border-gray-700">{[80, 70, 55, 75, 95, 72].map((height, i) => <div key={i} className="relative h-full min-w-0 flex-1"><div className="flex h-full items-end justify-center"><div className="w-full max-w-11" style={{ height: `${height}%` }}><Placeholder className="h-full w-full rounded-t-lg" /></div></div><Placeholder className="absolute -bottom-6 left-1/2 h-3 w-5 -translate-x-1/2" /></div>)}</div></div></Loading>;
}
export function TransactionRowsSkeleton() {
  return <>{Array.from({ length: 8 }, (_, row) => <tr key={row} aria-hidden="true" className="border-t border-gray-100 dark:border-gray-700">{[136, 58, 48, 64, 112, 112, 58].map((width, column) => <td key={column} className="px-3 py-4"><Placeholder className={`h-5 ${column === 1 || column === 6 ? 'rounded-full' : ''}`} /><span className="block h-0" style={{ width }} /></td>)}</tr>)}</>;
}

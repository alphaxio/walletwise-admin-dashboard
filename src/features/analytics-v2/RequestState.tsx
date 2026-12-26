import type { ReactNode } from 'react';
import { Placeholder } from '@/features/overview-v2/OverviewSkeletons';

export function SectionSkeleton({ kind = 'chart' }: { kind?: 'chart' | 'bars' | 'summary' }) {
  return <div aria-hidden="true" className={kind === 'summary' ? 'grid gap-3 sm:grid-cols-2 xl:grid-cols-4' : 'mt-6'}>
    {kind === 'summary' ? Array.from({ length: 4 }, (_, i) => <div key={i} className="rounded-xl border border-gray-200/80 bg-white p-4 dark:border-gray-700 dark:bg-gray-800"><div className="flex justify-between"><Placeholder className="h-5 w-28" /><Placeholder className="h-8 w-8" /></div><Placeholder className="mt-4 h-9 w-32" /><Placeholder className="mt-3 h-5 w-36" /></div>) : kind === 'bars' ? <div className="space-y-6 py-2">{Array.from({ length: 6 }, (_, i) => <div key={i} className="flex items-center gap-3"><Placeholder className="h-4 w-16 shrink-0" /><Placeholder className="h-2 flex-1" /><Placeholder className="h-4 w-16 shrink-0" /></div>)}</div> : <div className="flex h-64 flex-col justify-between sm:h-72">{Array.from({ length: 5 }, (_, i) => <Placeholder key={i} className="h-px w-full" />)}<div className="flex justify-between">{Array.from({ length: 6 }, (_, i) => <Placeholder key={i} className="h-3 w-6" />)}</div></div>}
  </div>;
}
export function RequestState({ query, label, children, kind = 'chart', empty = false, table = false }: {
  query: { isPending: boolean; isError: boolean; error: unknown; refetch: () => unknown };
  label: string; children?: ReactNode; kind?: 'chart' | 'bars' | 'summary'; empty?: boolean; table?: boolean;
}) {
  if (query.isPending) return <div role="status" aria-label={`Loading ${label}`}><span className="sr-only">Loading {label}…</span>{!table && <SectionSkeleton kind={kind} />}</div>;
  if (query.isError) {
    const status = (query.error as { response?: { status?: number } } | null)?.response?.status;
    return <div role="alert" className="flex flex-wrap items-center gap-3 py-4 text-sm text-red-600 dark:text-red-400">{status === 403 ? `You do not have permission to view ${label}.` : `Unable to load ${label}.`}{status !== 403 && <button className="underline" onClick={() => void query.refetch()}>Retry</button>}</div>;
  }
  if (empty) return <p role="status" className="py-8 text-center text-sm text-gray-500">No {label} data for this period.</p>;
  return <>{children}</>;
}

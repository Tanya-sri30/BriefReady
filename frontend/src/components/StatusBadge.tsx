import type { AnalysisStatus } from '../types/analysis'

type StatusBadgeProps = {
  status: AnalysisStatus
}

const statusStyles: Record<AnalysisStatus, string> = {
  Confirmed: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  Unclear: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  Missing: 'bg-rose-50 text-rose-700 ring-rose-600/20',
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyles[status]}`}
    >
      {status}
    </span>
  )
}

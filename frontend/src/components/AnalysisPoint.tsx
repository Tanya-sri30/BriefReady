import type { AnalysisPoint as AnalysisPointData } from '../types/analysis'
import { StatusBadge } from './StatusBadge'

type AnalysisPointProps = {
  point: AnalysisPointData
}

export function AnalysisPoint({ point }: AnalysisPointProps) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h4 className="min-w-0 flex-1 text-sm font-semibold leading-6 text-slate-900">
          {point.description}
        </h4>
        <StatusBadge status={point.status} />
      </div>

      <p className="mt-2 text-sm leading-6 text-slate-600">{point.explanation}</p>

      {point.evidenceQuote !== null && (
        <blockquote className="mt-4 whitespace-pre-wrap break-words rounded-r-lg border-l-2 border-indigo-300 bg-slate-50 px-3 py-2.5 text-sm leading-6 text-slate-600">
          {point.evidenceQuote}
        </blockquote>
      )}
    </article>
  )
}

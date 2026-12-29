import type {
  AnalysisCategory as AnalysisCategoryName,
  AnalysisPoint as AnalysisPointData,
} from '../types/analysis'
import { AnalysisPoint } from './AnalysisPoint'

type AnalysisCategoryProps = {
  category: AnalysisCategoryName
  points: AnalysisPointData[]
  totalCategoryPoints: number
}

export function AnalysisCategory({
  category,
  points,
  totalCategoryPoints,
}: AnalysisCategoryProps) {
  let emptyMessage = ''
  if (points.length === 0) {
    emptyMessage = totalCategoryPoints === 0
      ? 'No findings were returned for this category.'
      : 'No findings match the selected filter.'
  }

  return (
    <section
      aria-labelledby={`category-${category}`}
      className="scroll-mt-6"
      id={`category-panel-${category}`}
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3
          className="text-base font-semibold tracking-tight text-slate-900"
          id={`category-${category}`}
        >
          {category}
        </h3>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
          {points.length} {points.length === 1 ? 'finding' : 'findings'}
        </span>
      </div>

      {points.length > 0 ? (
        <div className="space-y-3">
          {points.map((point) => (
            <AnalysisPoint key={point.id} point={point} />
          ))}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-sm text-slate-500">
          {emptyMessage}
        </p>
      )}
    </section>
  )
}

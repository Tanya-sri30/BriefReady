import { useState } from 'react'
import type {
  AnalysisCategory as AnalysisCategoryName,
  AnalysisResponse,
  AnalysisStatus,
} from '../types/analysis'
import { AnalysisCategory } from './AnalysisCategory'
import { AnalysisSummary } from './AnalysisSummary'

type AnalysisResultsProps = {
  response: AnalysisResponse
}

type FindingFilter = 'All' | AnalysisStatus

const categories: AnalysisCategoryName[] = [
  'Deliverables',
  'Features',
  'Dates',
  'Constraints',
  'Responsibilities',
]

const filters: FindingFilter[] = ['All', 'Confirmed', 'Unclear', 'Missing']

export function AnalysisResults({ response }: AnalysisResultsProps) {
  const [filter, setFilter] = useState<FindingFilter>('All')

  return (
    <section
      aria-labelledby="analysis-results-title"
      className="mt-8 space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/60 sm:p-8"
    >
      <header className="border-b border-slate-100 pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-600">
          Client request analysis
        </p>
        <h2
          className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl"
          id="analysis-results-title"
        >
          Request Analysis Results
        </h2>
        {response.summary && (
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            {response.summary}
          </p>
        )}
      </header>

      <details className="group rounded-xl border border-slate-200 bg-slate-50">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-xl px-4 py-3.5 text-sm font-semibold text-slate-800 outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 [&::-webkit-details-marker]:hidden">
          Original request
          <span
            aria-hidden="true"
            className="text-slate-400 transition-transform group-open:rotate-180"
          >
            ▼
          </span>
        </summary>
        <p className="whitespace-pre-wrap break-words border-t border-slate-200 px-4 py-4 text-sm leading-6 text-slate-600">
          {response.originalRequest}
        </p>
      </details>

      <AnalysisSummary analysisPoints={response.analysisPoints} />

      <div>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Findings by category</h3>
            <p className="mt-1 text-sm text-slate-500">
              Review what is specified and what needs follow-up.
            </p>
          </div>
          <div
            aria-label="Filter findings by status"
            className="flex w-full gap-1 overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-1 sm:w-auto"
            role="group"
          >
            {filters.map((option) => (
              <button
                aria-pressed={filter === option}
                className={`min-h-9 flex-1 whitespace-nowrap rounded-md px-3 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-600 sm:flex-none ${
                  filter === option
                    ? 'bg-white text-indigo-700 shadow-sm ring-1 ring-slate-200'
                    : 'text-slate-600 hover:bg-white/70 hover:text-slate-900'
                }`}
                key={option}
                onClick={() => setFilter(option)}
                type="button"
              >
                {option === 'All' ? 'All findings' : option}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-7">
          {categories.map((category) => {
            const categoryPoints = response.analysisPoints.filter(
              (point) => point.category === category,
            )
            const visiblePoints = filter === 'All'
              ? categoryPoints
              : categoryPoints.filter((point) => point.status === filter)

            return (
              <AnalysisCategory
                category={category}
                key={category}
                points={visiblePoints}
                totalCategoryPoints={categoryPoints.length}
              />
            )
          })}
        </div>
      </div>
    </section>
  )
}

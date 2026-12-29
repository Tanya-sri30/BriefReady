import type { AnalysisPoint as AnalysisPointData, AnalysisStatus } from '../types/analysis'

type AnalysisSummaryProps = {
  analysisPoints: AnalysisPointData[]
}

const summaryCards: Array<{
  status: AnalysisStatus
  description: string
  styles: string
}> = [
  {
    status: 'Confirmed',
    description: 'Clearly specified',
    styles: 'border-emerald-200 bg-emerald-50/70 text-emerald-800',
  },
  {
    status: 'Unclear',
    description: 'Needs clarification',
    styles: 'border-amber-200 bg-amber-50/70 text-amber-800',
  },
  {
    status: 'Missing',
    description: 'Decision needed',
    styles: 'border-rose-200 bg-rose-50/70 text-rose-800',
  },
]

export function AnalysisSummary({ analysisPoints }: AnalysisSummaryProps) {
  return (
    <section aria-label="Finding counts" className="grid gap-3 sm:grid-cols-3">
      {summaryCards.map((card) => {
        const count = analysisPoints.filter((point) => point.status === card.status).length

        return (
          <article
            className={`rounded-xl border p-4 sm:p-5 ${card.styles}`}
            key={card.status}
          >
            <p className="text-sm font-medium">{card.status} points</p>
            <p className="mt-2 text-3xl font-semibold tracking-tight">{count}</p>
            <p className="mt-1 text-xs opacity-80">{card.description}</p>
          </article>
        )
      })}
    </section>
  )
}

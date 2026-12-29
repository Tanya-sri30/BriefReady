import type { AnalysisPoint, AnalysisResponse } from '../types/analysis'

const categories: readonly string[] = [
  'Deliverables',
  'Features',
  'Dates',
  'Constraints',
  'Responsibilities',
]

const statuses: readonly string[] = ['Confirmed', 'Unclear', 'Missing']

export function isAnalysisResponse(value: unknown): value is AnalysisResponse {
  return (
    isRecord(value)
    && typeof value.originalRequest === 'string'
    && Array.isArray(value.analysisPoints)
    && value.analysisPoints.every(isAnalysisPoint)
    && (typeof value.summary === 'string' || value.summary === null)
    && typeof value.success === 'boolean'
  )
}

function isAnalysisPoint(value: unknown): value is AnalysisPoint {
  return (
    isRecord(value)
    && typeof value.id === 'string'
    && typeof value.category === 'string'
    && categories.includes(value.category)
    && typeof value.description === 'string'
    && typeof value.status === 'string'
    && statuses.includes(value.status)
    && (typeof value.evidenceQuote === 'string' || value.evidenceQuote === null)
    && typeof value.explanation === 'string'
  )
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

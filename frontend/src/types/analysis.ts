export type AnalysisCategory =
  | 'Deliverables'
  | 'Features'
  | 'Dates'
  | 'Constraints'
  | 'Responsibilities'

export type AnalysisStatus = 'Confirmed' | 'Unclear' | 'Missing'

export interface AnalysisPoint {
  id: string
  category: AnalysisCategory
  description: string
  status: AnalysisStatus
  evidenceQuote: string | null
  explanation: string
}

export interface AnalysisResponse {
  originalRequest: string
  analysisPoints: AnalysisPoint[]
  summary: string | null
  success: boolean
}

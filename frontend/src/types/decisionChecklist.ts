import type { AnalysisStatus } from './analysis'

export type DecisionId =
  | 'pages-and-screens'
  | 'feature-scope'
  | 'content-requirements'
  | 'delivery-deadline'
  | 'deadline-milestones'
  | 'approved-budget'
  | 'definition-of-done'

export type DecisionCategory =
  | 'Pages and screens'
  | 'Features'
  | 'Content'
  | 'Deadline'
  | 'Budget'
  | 'Definition of done'

export type DecisionResolutionStatus = 'resolved' | 'unresolved'
export type DecisionEvidenceSource = 'analysis-finding' | 'original-request'

export interface DecisionEvidenceReference {
  source: DecisionEvidenceSource
  findingId: string | null
  findingDescription: string
  analysisStatus: AnalysisStatus | null
  quote: string | null
}

export interface ProjectDecision {
  id: DecisionId
  category: DecisionCategory
  title: string
  description: string
  initialResolutionStatus: DecisionResolutionStatus
  resolutionStatus: DecisionResolutionStatus
  supportingEvidence: DecisionEvidenceReference[]
}

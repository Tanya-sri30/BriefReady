import type { AnalysisResponse } from './analysis'
import type {
  DecisionId,
  DecisionResolutionStatus,
  ProjectDecision,
} from './decisionChecklist'
import type { ProjectBrief } from './projectBrief'

export type WorkspaceSnapshot =
  | {
      requestInput: string
      analysis: null
      brief: null
      decisions: null
    }
  | {
      requestInput: string
      analysis: AnalysisResponse
      brief: ProjectBrief
      decisions: ProjectDecision[]
    }

export interface SavedDecisionResolution {
  id: DecisionId
  resolutionStatus: DecisionResolutionStatus
}

export type PersistedWorkspaceV1 =
  | {
      schemaVersion: 1
      requestInput: string
      analysis: null
      brief: null
      decisionResolutions: null
    }
  | {
      schemaVersion: 1
      requestInput: string
      analysis: AnalysisResponse
      brief: ProjectBrief
      decisionResolutions: SavedDecisionResolution[]
    }

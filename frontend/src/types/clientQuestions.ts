import type { DecisionCategory, DecisionId } from './decisionChecklist'

export const MAX_CLIENT_QUESTIONS = 5

export interface ClientClarificationQuestion {
  id: string
  text: string
  decisionId: DecisionId
  category: DecisionCategory
  priority: number
}

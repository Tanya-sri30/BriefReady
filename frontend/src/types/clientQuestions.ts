import type { DecisionCategory, DecisionId } from './decisionChecklist'

export interface ClientClarificationQuestion {
  id: string
  text: string
  decisionId: DecisionId
  category: DecisionCategory
  priority: number
}

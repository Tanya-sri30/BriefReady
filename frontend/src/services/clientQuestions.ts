import type { AnalysisCategory, AnalysisResponse, AnalysisStatus } from '../types/analysis'
import {
  MAX_CLIENT_QUESTIONS,
  type ClientClarificationQuestion,
} from '../types/clientQuestions.ts'
import type { DecisionId, ProjectDecision } from '../types/decisionChecklist'
import {
  extractBudgetAmountMentions,
  extractDeliveryDateMentions,
  normalizeCalendarDate,
  containsAmbiguousLanguage,
} from './decisionChecklist.ts'

const questionPriority: Record<DecisionId, number> = {
  'pages-and-screens': 1,
  'feature-scope': 2,
  'delivery-deadline': 3,
  'deadline-milestones': 4,
  'content-requirements': 5,
  'approved-budget': 6,
  'definition-of-done': 7,
}

const deliveryCommitmentPattern =
  /\b(?:deliver(?:y|ed)?|deadline|due(?:\s+date)?|launch(?:\s+date)?|go[- ]live|ship(?:ped|ment)?|release(?:\s+date)?|project\s+completion)\b|\b(?:project|application|app|website|work)\s+(?:will|should|must|has\s+to)\s+be\s+completed?\b/i

type QuestionCandidate = {
  question: ClientClarificationQuestion
  originalIndex: number
}

export function generateClientQuestions(
  decisions: readonly ProjectDecision[],
  response: AnalysisResponse,
): ClientClarificationQuestion[] {
  const candidates: QuestionCandidate[] = decisions
    .map((decision, originalIndex) => {
      if (decision.resolutionStatus === 'resolved') {
        return null
      }

      return {
        question: {
          id: `clarification-${decision.id}`,
          text: createQuestionText(decision, response),
          decisionId: decision.id,
          category: decision.category,
          priority: questionPriority[decision.id],
        },
        originalIndex,
      }
    })
    .filter((candidate): candidate is QuestionCandidate => candidate !== null)
    .sort((left, right) =>
      left.question.priority - right.question.priority
      || left.originalIndex - right.originalIndex
      || left.question.id.localeCompare(right.question.id),
    )

  const seenQuestionTexts = new Set<string>()
  const questions: ClientClarificationQuestion[] = []
  for (const candidate of candidates) {
    const key = candidate.question.text.toLowerCase().replace(/\s+/g, ' ').trim()
    if (seenQuestionTexts.has(key)) {
      continue
    }

    seenQuestionTexts.add(key)
    questions.push(candidate.question)
    if (questions.length === MAX_CLIENT_QUESTIONS) {
      break
    }
  }

  return questions
}

function createQuestionText(
  decision: ProjectDecision,
  response: AnalysisResponse,
): string {
  switch (decision.id) {
    case 'pages-and-screens':
      return createPagesQuestion(response, decision)
    case 'feature-scope':
      return createFeaturesQuestion(response, decision)
    case 'content-requirements':
      return createContentQuestion(response)
    case 'delivery-deadline':
      return createDeadlineQuestion(decision)
    case 'deadline-milestones':
      return 'What dates should be agreed for the separately mentioned project milestones?'
    case 'approved-budget':
      return createBudgetQuestion(decision)
    case 'definition-of-done':
      return 'What acceptance criteria must be met before the project is considered complete?'
  }
}

function createPagesQuestion(
  response: AnalysisResponse,
  decision: ProjectDecision,
): string {
  if (hasConflictingExplicitScope(decision)) {
    return 'The request gives different page lists. Which complete list should be used?'
  }

  const deliverables = getFindingLabels(response, 'Deliverables', 'Confirmed')
    .map((description) => description.replace(/\s+deliverable$/i, '').toLowerCase())
  if (deliverables.length === 0) {
    return 'Which pages and screens should be included in the project?'
  }

  return `Which pages and screens should be included for the ${formatList(deliverables)}?`
}

function createFeaturesQuestion(
  response: AnalysisResponse,
  decision: ProjectDecision,
): string {
  const confirmedFeatures = getFindingLabels(response, 'Features', 'Confirmed')
    .map((description) => description.replace(/\s+feature$/i, '').toLowerCase())
  const unclearFeatures = getFindingLabels(response, 'Features', 'Unclear')
    .map((description) => description.replace(/\s+feature$/i, '').toLowerCase())

  if (hasConflictingExplicitScope(decision)) {
    return 'The request gives different feature scopes. Which features should be included in the initial release?'
  }

  if (unclearFeatures.length > 0 && confirmedFeatures.length > 0) {
    return `Should ${formatList(unclearFeatures)} be included in the initial release alongside the confirmed ${formatList(confirmedFeatures)}?`
  }
  if (unclearFeatures.length > 0) {
    return `Should ${formatList(unclearFeatures)} be included in the initial release?`
  }
  if (confirmedFeatures.length > 0) {
    return `Besides the confirmed ${formatList(confirmedFeatures)}, which other features are essential for the initial release?`
  }

  return 'Which features are essential for the initial release?'
}

function hasConflictingExplicitScope(decision: ProjectDecision): boolean {
  const explicitScopes = new Set(
    decision.supportingEvidence
      .flatMap((evidence) =>
        evidence.source === 'original-request' && evidence.quote !== null
          ? [evidence.quote.toLowerCase().replace(/\s+/g, ' ').trim()]
          : [],
      ),
  )
  return explicitScopes.size > 1
}

function createContentQuestion(response: AnalysisResponse): string {
  const confirmedResponsibilities = response.analysisPoints.filter((point) =>
    point.category === 'Responsibilities'
    && point.status === 'Confirmed'
    && (point.evidenceQuote === null
      || !containsAmbiguousLanguage(point.evidenceQuote))
    && /\b(?:content|copy|text|assets?|images?)\b/i.test(
      `${point.description} ${point.evidenceQuote ?? ''}`,
    ),
  )
  const providedItems = confirmedResponsibilities
    .map((point) => getProvidedContent(point.description))
    .filter((value): value is string => value !== null)

  if (providedItems.length > 0) {
    return `What additional content, if any, is needed beyond ${providedItems[0]}?`
  }

  return 'What content and assets are needed, and who will provide them?'
}

function getProvidedContent(description: string): string | null {
  const match = description.match(
    /^(client|customer|developer|development team|team|we|third[- ]party(?: provider)?)\s*[—-]\s*(?:will\s+)?(?:be\s+)?(?:provide|supply|create|write|deliver|manage|own|responsible\s+for)\s+(.+)$/i,
  )
  if (!match) {
    return null
  }

  const role = match[1].toLowerCase() === 'we' ? 'we' : `the ${match[1].toLowerCase()}`
  return `the ${match[2].replace(/[.!?]+$/, '').trim()} ${role} will provide`
}

function createDeadlineQuestion(decision: ProjectDecision): string {
  const deliveryQuotes = decision.supportingEvidence
    .map((evidence) => evidence.quote)
    .filter((quote): quote is string => quote !== null && deliveryCommitmentPattern.test(quote))
  const dateMentions = deliveryQuotes.flatMap(extractDeliveryDateMentions)
  const uniqueDates = new Map<string, string>()
  for (const date of dateMentions) {
    const normalized = normalizeCalendarDate(date)
    if (!uniqueDates.has(normalized)) {
      uniqueDates.set(normalized, date)
    }
  }

  if (uniqueDates.size > 1) {
    return `The request gives different delivery dates (${formatList([...uniqueDates.values()])}). Which date should the team work toward?`
  }
  if (uniqueDates.size === 1) {
    return `Can you confirm that ${[...uniqueDates.values()][0]} is the agreed delivery deadline?`
  }

  return 'What is the agreed delivery deadline?'
}

function createBudgetQuestion(decision: ProjectDecision): string {
  const budgetQuotes = decision.supportingEvidence
    .map((evidence) => evidence.quote)
    .filter((quote): quote is string => quote !== null && /\bbudget\b/i.test(quote))
  const amounts = new Map<string, string>()

  for (const quote of budgetQuotes) {
    for (const amount of extractBudgetAmountMentions(quote)) {
      const key = amount.toLowerCase().replace(/\s+/g, '')
      if (!amounts.has(key)) {
        amounts.set(key, amount)
      }
    }
  }

  if (amounts.size > 1) {
    return `Which of the mentioned amounts (${formatList([...amounts.values()])}) is the approved project budget?`
  }
  if (amounts.size === 1) {
    return `Is the mentioned budget of ${[...amounts.values()][0]} approved for the project?`
  }

  return 'What is the approved budget for the project?'
}

function getFindingLabels(
  response: AnalysisResponse,
  category: AnalysisCategory,
  status: AnalysisStatus,
): string[] {
  const labels = new Set<string>()
  for (const point of response.analysisPoints) {
    if (point.category !== category || point.status !== status) {
      continue
    }
    if (
      status === 'Confirmed'
      && point.evidenceQuote !== null
      && containsAmbiguousLanguage(point.evidenceQuote)
    ) {
      continue
    }

    const label = point.description
      .replace(/\s+deliverable$/i, '')
      .replace(/\s+feature$/i, '')
      .trim()
    if (label && !/^(?:specify|confirm|clarify)\b/i.test(label)) {
      labels.add(label)
    }
  }

  return [...labels]
}

function formatList(items: string[]): string {
  if (items.length < 2) {
    return items[0] ?? ''
  }
  if (items.length === 2) {
    return `${items[0]} and ${items[1]}`
  }

  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`
}

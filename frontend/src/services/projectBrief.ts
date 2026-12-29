import type { AnalysisCategory, AnalysisResponse } from '../types/analysis'
import type { ProjectBrief, ProjectBriefSection } from '../types/projectBrief'
import { containsAmbiguousLanguage, generateDecisionChecklist } from './decisionChecklist.ts'

type AnalysisBriefSection = Exclude<ProjectBriefSection, 'Goal'>

const redundantDeadlineFindingPattern =
  /^(?:set|specify|confirm)\s+(?:(?:a|the)\s+)?(?:project\s+)?delivery\s+deadline\.?$/i

const briefSectionByCategory: Record<AnalysisCategory, AnalysisBriefSection> = {
  Deliverables: 'Deliverables',
  Features: 'Features',
  Dates: 'Dates',
  Constraints: 'Constraints',
  Responsibilities: 'Responsibilities',
}

export function generateInitialProjectBrief(response: AnalysisResponse): ProjectBrief {
  const confirmed: Record<ProjectBriefSection, string[]> = {
    Goal: [],
    Deliverables: [],
    Features: [],
    Constraints: [],
    Dates: [],
    Responsibilities: [],
  }
  const unresolved: Record<ProjectBriefSection, string[]> = {
    Goal: [],
    Deliverables: [],
    Features: [],
    Constraints: [],
    Dates: [],
    Responsibilities: [],
  }
  const deliveryDeadlineResolved = generateDecisionChecklist(response)
    .find((decision) => decision.id === 'delivery-deadline')
    ?.initialResolutionStatus === 'resolved'

  for (const point of response.analysisPoints) {
    const description = point.description.trim()
    if (!description) {
      continue
    }
    if (
      deliveryDeadlineResolved
      && point.category === 'Dates'
      && point.status === 'Missing'
      && redundantDeadlineFindingPattern.test(description)
    ) {
      continue
    }

    const section = briefSectionByCategory[point.category]
    const ambiguousConfirmedEvidence = point.status === 'Confirmed'
      && point.evidenceQuote !== null
      && containsAmbiguousLanguage(point.evidenceQuote)
    const target = point.status === 'Confirmed' && !ambiguousConfirmedEvidence
      ? confirmed[section]
      : unresolved[section]
    const normalizedDescription = description.toLowerCase()
    if (!target.some((item) => item.toLowerCase() === normalizedDescription)) {
      target.push(description)
    }
  }

  return {
    Goal: 'To be confirmed',
    Deliverables: formatSection('Deliverables'),
    Features: formatSection('Features'),
    Constraints: formatSection('Constraints'),
    Dates: formatSection('Dates'),
    Responsibilities: formatSection('Responsibilities'),
  }

  function formatSection(section: AnalysisBriefSection): string {
    const confirmedItems = confirmed[section]
    const confirmedDescriptions = new Set(
      confirmedItems.map((description) => description.toLowerCase()),
    )
    const unresolvedItems = unresolved[section]
      .filter((description) => !confirmedDescriptions.has(description.toLowerCase()))
      .map((description) => `To be confirmed: ${description}`)
    const items = [...confirmedItems, ...unresolvedItems]

    return items.length > 0 ? items.join('\n') : 'To be confirmed'
  }
}

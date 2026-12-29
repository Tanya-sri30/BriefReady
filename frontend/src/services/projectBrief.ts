import type { AnalysisCategory, AnalysisResponse } from '../types/analysis'
import type { ProjectBrief, ProjectBriefSection } from '../types/projectBrief'

type AnalysisBriefSection = Exclude<ProjectBriefSection, 'Goal'>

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

  for (const point of response.analysisPoints) {
    const description = point.description.trim()
    if (!description) {
      continue
    }

    const section = briefSectionByCategory[point.category]
    const target = point.status === 'Confirmed' ? confirmed[section] : unresolved[section]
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

export const projectBriefSections = [
  'Goal',
  'Deliverables',
  'Features',
  'Constraints',
  'Dates',
  'Responsibilities',
] as const

export type ProjectBriefSection = typeof projectBriefSections[number]

export interface ProjectBrief {
  Goal: string
  Deliverables: string
  Features: string
  Constraints: string
  Dates: string
  Responsibilities: string
}

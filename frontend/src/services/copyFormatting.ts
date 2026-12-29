import {
  MAX_CLIENT_QUESTIONS,
  type ClientClarificationQuestion,
} from '../types/clientQuestions.ts'
import {
  projectBriefSections,
  type ProjectBrief,
} from '../types/projectBrief.ts'

export function formatProjectBriefForCopy(brief: ProjectBrief): string {
  const sections = projectBriefSections.map((section) => {
    const content = brief[section]
    return content.length > 0 ? `${section}\n${content}` : section
  })

  return ['PROJECT BRIEF', ...sections].join('\n\n')
}

export function formatClientQuestionsForCopy(
  questions: readonly ClientClarificationQuestion[],
): string {
  const numberedQuestions = questions
    .slice(0, MAX_CLIENT_QUESTIONS)
    .map((question, index) => `${index + 1}. ${question.text}`)

  return [
    'CLIENT CLARIFICATION QUESTIONS',
    numberedQuestions.join('\n'),
  ].filter(Boolean).join('\n\n')
}

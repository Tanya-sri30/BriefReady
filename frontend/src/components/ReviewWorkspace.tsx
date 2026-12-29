import { useState } from 'react'
import { generateClientQuestions } from '../services/clientQuestions'
import { generateDecisionChecklist } from '../services/decisionChecklist'
import { generateInitialProjectBrief } from '../services/projectBrief'
import type { DecisionId, ProjectDecision } from '../types/decisionChecklist'
import type { AnalysisResponse } from '../types/analysis'
import type { ProjectBrief, ProjectBriefSection } from '../types/projectBrief'
import { ClientQuestions } from './ClientQuestions'
import { DecisionChecklist } from './DecisionChecklist'
import { AnalysisSummary } from './AnalysisSummary'
import { AnalysisResults } from './AnalysisResults'
import { EditableBrief } from './EditableBrief'

type ReviewWorkspaceProps = {
  response: AnalysisResponse
}

export function ReviewWorkspace({ response }: ReviewWorkspaceProps) {
  const [brief, setBrief] = useState(() => generateInitialProjectBrief(response))
  const [decisions, setDecisions] = useState(() => generateDecisionChecklist(response))
  const questions = generateClientQuestions(decisions, response)

  function handleBriefChange(section: ProjectBriefSection, value: string) {
    setBrief((currentBrief): ProjectBrief => ({
      ...currentBrief,
      [section]: value,
    }))
  }

  function handleResolutionChange(decisionId: DecisionId, isResolved: boolean) {
    const resolutionStatus = isResolved ? 'resolved' : 'unresolved'
    setDecisions((currentDecisions): ProjectDecision[] =>
      currentDecisions.map((decision) =>
        decision.id === decisionId
          ? { ...decision, resolutionStatus }
          : decision,
      ),
    )
  }

  return (
    <section aria-label="Review workspace" className="mt-8 space-y-6">
      <AnalysisSummary analysisPoints={response.analysisPoints} />

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <article
          aria-labelledby="original-request-title"
          className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/60 sm:p-6"
        >
          <header className="border-b border-slate-100 pb-4">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-600">
              Source material
            </p>
            <h2
              className="mt-2 text-xl font-semibold tracking-tight text-slate-950"
              id="original-request-title"
            >
              Original client request
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Read-only source used for this analysis.
            </p>
          </header>

          <div
            aria-label="Original client request text"
            className="mt-4 max-h-[70vh] min-h-56 overflow-auto rounded-xl bg-slate-50 px-4 py-3.5 text-sm leading-6 text-slate-700 whitespace-pre-wrap break-words [overflow-wrap:anywhere]"
            role="region"
            tabIndex={0}
          >
            {response.originalRequest}
          </div>
        </article>

        <AnalysisResults response={response} />
      </div>

      <EditableBrief brief={brief} onChange={handleBriefChange} />

      <DecisionChecklist
        decisions={decisions}
        onResolutionChange={handleResolutionChange}
      />

      <ClientQuestions questions={questions} />
    </section>
  )
}

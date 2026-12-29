import { useRef, useState, type FormEvent } from 'react'
import { analyseRequest } from '../services/analysisApi'
import { generateDecisionChecklist } from '../services/decisionChecklist'
import { generateInitialProjectBrief } from '../services/projectBrief'
import {
  clearSavedWorkspace,
  createEmptyWorkspace,
  readSavedWorkspace,
  saveWorkspace,
  type WorkspaceReadResult,
} from '../services/workspaceStorage'
import type { DecisionId, ProjectDecision } from '../types/decisionChecklist'
import type { ProjectBriefSection } from '../types/projectBrief'
import type { WorkspaceSnapshot } from '../types/workspace'
import { CharacterCount } from './CharacterCount'
import { ReviewWorkspace } from './ReviewWorkspace'

const MIN_REQUEST_LENGTH = 30

export function ClientRequestForm() {
  const [initialRead] = useState(readSavedWorkspace)
  const [workspace, setWorkspace] = useState<WorkspaceSnapshot>(() =>
    initialRead.status === 'restored'
      ? initialRead.workspace
      : createEmptyWorkspace(),
  )
  const workspaceRef = useRef(workspace)
  const [hasBlurred, setHasBlurred] = useState(false)
  const [hasSubmitted, setHasSubmitted] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [apiError, setApiError] = useState('')
  const [analysisVersion, setAnalysisVersion] = useState(0)
  const [isConfirmingClear, setIsConfirmingClear] = useState(false)
  const [persistenceMessage, setPersistenceMessage] = useState(
    () => getInitialPersistenceMessage(initialRead),
  )
  const analysisRequestNumber = useRef(0)

  const trimmedRequest = workspace.requestInput.trim()
  const isEmpty = trimmedRequest.length === 0
  const isTooShort = !isEmpty && trimmedRequest.length < MIN_REQUEST_LENGTH
  const validationMessage = isEmpty && (hasBlurred || hasSubmitted)
    ? 'Please paste your client’s request before continuing.'
    : isTooShort && hasSubmitted
      ? `Please add a little more detail. Requests must be at least ${MIN_REQUEST_LENGTH} characters.`
      : ''

  function updateWorkspace(
    update: (current: WorkspaceSnapshot) => WorkspaceSnapshot,
  ) {
    const nextWorkspace = update(workspaceRef.current)
    workspaceRef.current = nextWorkspace
    setWorkspace(nextWorkspace)

    const result = saveWorkspace(nextWorkspace)
    setPersistenceMessage(
      result.success
        ? 'Workspace changes are saved in this browser.'
        : getStorageFailureMessage(result.reason),
    )
  }

  function handleBriefChange(section: ProjectBriefSection, value: string) {
    updateWorkspace((current) => {
      if (current.analysis === null) {
        return current
      }

      return {
        ...current,
        brief: { ...current.brief, [section]: value },
      }
    })
  }

  function handleResolutionChange(decisionId: DecisionId, isResolved: boolean) {
    updateWorkspace((current) => {
      if (current.analysis === null) {
        return current
      }

      const resolutionStatus = isResolved ? 'resolved' : 'unresolved'
      return {
        ...current,
        decisions: current.decisions.map((decision): ProjectDecision =>
          decision.id === decisionId
            ? { ...decision, resolutionStatus }
            : decision,
        ),
      }
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setHasSubmitted(true)
    setApiError('')

    if (isEmpty || isTooShort) {
      return
    }

    const requestNumber = ++analysisRequestNumber.current
    const submittedRequest = workspaceRef.current.requestInput
    setIsLoading(true)
    try {
      const response = await analyseRequest(submittedRequest)
      if (requestNumber !== analysisRequestNumber.current) {
        return
      }
      if (!response.success) {
        throw new Error('The analysis API could not complete the request. Please try again.')
      }

      updateWorkspace((current) => ({
        requestInput: current.requestInput,
        analysis: response,
        brief: generateInitialProjectBrief(response),
        decisions: generateDecisionChecklist(response),
      }))
      setAnalysisVersion((version) => version + 1)
    } catch (error) {
      if (requestNumber !== analysisRequestNumber.current) {
        return
      }
      setApiError(
        error instanceof Error
          ? error.message
          : 'An unexpected error occurred while analysing the request.',
      )
    } finally {
      if (requestNumber === analysisRequestNumber.current) {
        setIsLoading(false)
      }
    }
  }

  function handleConfirmClear() {
    const result = clearSavedWorkspace()
    if (!result.success) {
      setPersistenceMessage(getStorageFailureMessage(result.reason, 'clear'))
      setIsConfirmingClear(false)
      return
    }

    analysisRequestNumber.current += 1
    const emptyWorkspace = createEmptyWorkspace()
    workspaceRef.current = emptyWorkspace
    setWorkspace(emptyWorkspace)
    setHasBlurred(false)
    setHasSubmitted(false)
    setApiError('')
    setIsLoading(false)
    setAnalysisVersion((version) => version + 1)
    setIsConfirmingClear(false)
    setPersistenceMessage('Saved workspace cleared from this browser.')
  }

  return (
    <>
      <div className="mx-auto w-full max-w-3xl">
        <form
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/60 sm:p-8"
          onSubmit={handleSubmit}
        >
          <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
            <div>
              <label
                className="block text-sm font-semibold text-slate-900"
                htmlFor="client-request"
              >
                Original client request
              </label>
              <p className="mt-1 text-sm text-slate-500">
                Include the full message so important details aren’t missed.
              </p>
            </div>
            <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-500">
              Required
            </span>
          </div>

          <textarea
            aria-describedby="request-count request-error"
            aria-invalid={Boolean(validationMessage)}
            autoComplete="off"
            className="min-h-64 w-full resize-y rounded-xl border border-slate-300 bg-white px-4 py-3.5 text-sm leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 sm:min-h-72 sm:px-5 sm:py-4 sm:text-base"
            id="client-request"
            name="clientRequest"
            onBlur={() => setHasBlurred(true)}
            onChange={(event) => {
              updateWorkspace((current) => ({
                ...current,
                requestInput: event.currentTarget.value,
              }))
              setApiError('')
            }}
            placeholder="Paste your client's original project request here..."
            value={workspace.requestInput}
          />

          <div className="mt-3" id="request-count">
            <CharacterCount count={workspace.requestInput.length} minimum={MIN_REQUEST_LENGTH} />
          </div>

          <div aria-live="polite" className="min-h-6 pt-1.5" id="request-error">
            {validationMessage && <p className="text-sm text-rose-600">{validationMessage}</p>}
          </div>

          <div className="mt-4 flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-5 text-slate-500">
              A few complete sentences work best.
            </p>
            <button
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:bg-indigo-300 disabled:shadow-none sm:w-auto"
              disabled={isEmpty || isLoading}
              type="submit"
            >
              {isLoading && (
                <svg
                  aria-hidden="true"
                  className="size-4 animate-spin"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    d="M4 12a8 8 0 018-8"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeWidth="4"
                  />
                </svg>
              )}
              {isLoading ? 'Analysing request…' : 'Analyse Request'}
            </button>
          </div>

          {apiError && (
            <p aria-live="polite" className="mt-4 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
              {apiError}
            </p>
          )}
        </form>
      </div>

      {workspace.analysis !== null && (
        <ReviewWorkspace
          key={analysisVersion}
          brief={workspace.brief}
          decisions={workspace.decisions}
          onBriefChange={handleBriefChange}
          onResolutionChange={handleResolutionChange}
          response={workspace.analysis}
        />
      )}

      <section
        aria-label="Saved workspace controls"
        className="mx-auto mt-6 flex w-full max-w-3xl flex-col gap-3 rounded-xl border border-slate-200 bg-white px-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-5"
      >
        <p aria-live="polite" className="text-xs leading-5 text-slate-600" role="status">
          {persistenceMessage}
        </p>
        {isConfirmingClear ? (
          <div
            aria-labelledby="clear-workspace-confirmation"
            className="min-w-0 rounded-lg bg-slate-50 p-3 sm:max-w-sm"
            role="group"
          >
            <p className="text-sm leading-5 text-slate-700" id="clear-workspace-confirmation">
              Clear the saved request, analysis, brief and checklist from this browser?
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                className="min-h-9 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                onClick={() => setIsConfirmingClear(false)}
                type="button"
              >
                Cancel
              </button>
              <button
                className="min-h-9 rounded-lg bg-rose-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-rose-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
                onClick={handleConfirmClear}
                type="button"
              >
                Confirm clear
              </button>
            </div>
          </div>
        ) : (
          <button
            className="min-h-9 shrink-0 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            onClick={() => setIsConfirmingClear(true)}
            type="button"
          >
            Clear saved workspace
          </button>
        )}
      </section>
    </>
  )
}

function getInitialPersistenceMessage(result: WorkspaceReadResult): string {
  switch (result.status) {
    case 'restored':
      return 'Workspace restored from this browser. It is not synced across devices.'
    case 'missing':
      return 'Workspace changes are saved automatically in this browser.'
    case 'invalid':
      return 'Saved workspace data is invalid and was not restored. A change will replace it.'
    case 'unsupported':
      return 'Saved workspace version is unsupported and was not restored. A change will replace it.'
    case 'unavailable':
      return getStorageFailureMessage('unavailable')
  }
}

function getStorageFailureMessage(
  reason: 'unavailable' | 'operation-failed',
  operation: 'save' | 'clear' = 'save',
): string {
  if (reason === 'unavailable') {
    return 'Browser storage is unavailable. Workspace changes cannot be saved or cleared.'
  }

  return operation === 'clear'
    ? 'Could not clear the saved workspace. Your current workspace was kept.'
    : 'Could not save the workspace. Changes remain until this page is closed.'
}

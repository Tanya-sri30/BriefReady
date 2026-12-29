import { useState, type FormEvent } from 'react'
import { analyseRequest } from '../services/analysisApi'
import type { AnalysisResponse } from '../types/analysis'
import { CharacterCount } from './CharacterCount'
import { ReviewWorkspace } from './ReviewWorkspace'

const MIN_REQUEST_LENGTH = 30

export function ClientRequestForm() {
  const [request, setRequest] = useState('')
  const [hasBlurred, setHasBlurred] = useState(false)
  const [hasSubmitted, setHasSubmitted] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [apiError, setApiError] = useState('')
  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null)
  const [analysisVersion, setAnalysisVersion] = useState(0)

  const trimmedRequest = request.trim()
  const isEmpty = trimmedRequest.length === 0
  const isTooShort = !isEmpty && trimmedRequest.length < MIN_REQUEST_LENGTH
  const validationMessage = isEmpty && (hasBlurred || hasSubmitted)
    ? 'Please paste your client’s request before continuing.'
    : isTooShort && hasSubmitted
      ? `Please add a little more detail. Requests must be at least ${MIN_REQUEST_LENGTH} characters.`
      : ''

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setHasSubmitted(true)
    setApiError('')

    if (isEmpty || isTooShort) {
      return
    }

    setIsLoading(true)
    try {
      const response = await analyseRequest(request)
      if (!response.success) {
        throw new Error('The analysis API could not complete the request. Please try again.')
      }

      setAnalysis(response)
      setAnalysisVersion((version) => version + 1)
    } catch (error) {
      setApiError(
        error instanceof Error
          ? error.message
          : 'An unexpected error occurred while analysing the request.',
      )
    } finally {
      setIsLoading(false)
    }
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
              setRequest(event.target.value)
              setApiError('')
            }}
            placeholder="Paste your client's original project request here..."
            value={request}
          />

          <div className="mt-3" id="request-count">
            <CharacterCount count={request.length} minimum={MIN_REQUEST_LENGTH} />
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

      {analysis && (
        <ReviewWorkspace key={analysisVersion} response={analysis} />
      )}
    </>
  )
}

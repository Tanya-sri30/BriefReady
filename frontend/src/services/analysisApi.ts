import type {
  AnalysisResponse,
} from '../types/analysis'
import { isAnalysisResponse } from './analysisValidation'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000')
  .replace(/\/+$/, '')

export async function analyseRequest(originalRequest: string): Promise<AnalysisResponse> {
  let response: Response

  try {
    response = await fetch(`${API_BASE_URL}/api/analysis/analyse`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ originalRequest }),
    })
  } catch {
    throw new Error(
      'Could not reach the analysis API. Check that the backend is running and VITE_API_BASE_URL is correct.',
    )
  }

  const responseBody = await response.text()
  if (!response.ok) {
    throw new Error(getApiErrorMessage(response.status, responseBody))
  }

  let payload: unknown
  try {
    payload = JSON.parse(responseBody)
  } catch {
    throw new Error('The analysis API returned an invalid JSON response.')
  }

  if (!isAnalysisResponse(payload)) {
    throw new Error('The analysis API returned a response in an unexpected format.')
  }

  return payload
}

function getApiErrorMessage(status: number, responseBody: string): string {
  if (responseBody) {
    try {
      const payload: unknown = JSON.parse(responseBody)
      if (isRecord(payload)) {
        const validationMessages = readValidationMessages(payload.errors)
        if (validationMessages.length > 0) {
          return validationMessages.join(' ')
        }

        if (typeof payload.detail === 'string') {
          return payload.detail
        }

        if (typeof payload.title === 'string') {
          return payload.title
        }
      }
    } catch {
      return `The analysis API returned HTTP ${status}.`
    }
  }

  return `The analysis API returned HTTP ${status}. Please try again.`
}

function readValidationMessages(errors: unknown): string[] {
  if (!isRecord(errors)) {
    return []
  }

  return Object.values(errors).flatMap((value) => {
    if (typeof value === 'string') {
      return [value]
    }

    return Array.isArray(value)
      ? value.filter((message): message is string => typeof message === 'string')
      : []
  })
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export type { AnalysisCategory, AnalysisPoint, AnalysisStatus, AnalysisResponse } from '../types/analysis'

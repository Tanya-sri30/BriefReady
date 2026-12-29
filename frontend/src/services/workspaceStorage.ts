import type { ProjectBrief, ProjectBriefSection } from '../types/projectBrief.ts'
import { projectBriefSections } from '../types/projectBrief.ts'
import type {
  PersistedWorkspaceV1,
  SavedDecisionResolution,
  WorkspaceSnapshot,
} from '../types/workspace.ts'
import { generateDecisionChecklist } from './decisionChecklist.ts'
import { isAnalysisResponse } from './analysisValidation.ts'

export const WORKSPACE_STORAGE_KEY = 'briefready.workspace.v1'
const WORKSPACE_SCHEMA_VERSION = 1

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export type WorkspaceReadResult =
  | { status: 'restored'; workspace: WorkspaceSnapshot }
  | { status: 'missing' | 'invalid' | 'unsupported' | 'unavailable' }

export type StorageOperationResult =
  | { success: true }
  | { success: false; reason: 'unavailable' | 'operation-failed' }

export type WorkspaceValidationResult =
  | { valid: true; workspace: WorkspaceSnapshot }
  | { valid: false; reason: 'invalid' | 'unsupported' }

export function createEmptyWorkspace(requestInput = ''): WorkspaceSnapshot {
  return {
    requestInput,
    analysis: null,
    brief: null,
    decisions: null,
  }
}

export function readSavedWorkspace(
  storage?: StorageLike | null,
): WorkspaceReadResult {
  const target = resolveStorage(storage)
  if (!target) {
    return { status: 'unavailable' }
  }

  let storedValue: string | null
  try {
    storedValue = target.getItem(WORKSPACE_STORAGE_KEY)
  } catch {
    return { status: 'unavailable' }
  }

  if (storedValue === null) {
    return { status: 'missing' }
  }

  let parsedValue: unknown
  try {
    parsedValue = JSON.parse(storedValue)
  } catch {
    return { status: 'invalid' }
  }

  const validation = validateSavedWorkspace(parsedValue)
  if (!validation.valid) {
    return { status: validation.reason }
  }

  return { status: 'restored', workspace: validation.workspace }
}

export function saveWorkspace(
  workspace: WorkspaceSnapshot,
  storage?: StorageLike | null,
): StorageOperationResult {
  const target = resolveStorage(storage)
  if (!target) {
    return { success: false, reason: 'unavailable' }
  }

  try {
    target.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(toPersistedWorkspace(workspace)))
    return { success: true }
  } catch {
    return { success: false, reason: 'operation-failed' }
  }
}

export function clearSavedWorkspace(
  storage?: StorageLike | null,
): StorageOperationResult {
  const target = resolveStorage(storage)
  if (!target) {
    return { success: false, reason: 'unavailable' }
  }

  try {
    target.removeItem(WORKSPACE_STORAGE_KEY)
    return { success: true }
  } catch {
    return { success: false, reason: 'operation-failed' }
  }
}

export function validateSavedWorkspace(value: unknown): WorkspaceValidationResult {
  if (!isRecord(value) || typeof value.schemaVersion !== 'number') {
    return { valid: false, reason: 'invalid' }
  }
  if (value.schemaVersion !== WORKSPACE_SCHEMA_VERSION) {
    return { valid: false, reason: 'unsupported' }
  }
  if (typeof value.requestInput !== 'string') {
    return { valid: false, reason: 'invalid' }
  }

  if (value.analysis === null) {
    if (value.brief !== null || value.decisionResolutions !== null) {
      return { valid: false, reason: 'invalid' }
    }

    return {
      valid: true,
      workspace: createEmptyWorkspace(value.requestInput),
    }
  }

  if (
    !isAnalysisResponse(value.analysis)
    || !value.analysis.success
    || !isProjectBrief(value.brief)
  ) {
    return { valid: false, reason: 'invalid' }
  }

  const generatedDecisions = generateDecisionChecklist(value.analysis)
  const savedResolutions = value.decisionResolutions
  if (!isDecisionResolutions(savedResolutions, generatedDecisions)) {
    return { valid: false, reason: 'invalid' }
  }

  const resolutionById = new Map(
    savedResolutions.map(
      ({ id, resolutionStatus }) => [id, resolutionStatus],
    ),
  )
  const decisions = generatedDecisions.map((decision) => ({
    ...decision,
    resolutionStatus: resolutionById.get(decision.id) ?? decision.initialResolutionStatus,
  }))

  return {
    valid: true,
    workspace: {
      requestInput: value.requestInput,
      analysis: value.analysis,
      brief: value.brief,
      decisions,
    },
  }
}

function toPersistedWorkspace(workspace: WorkspaceSnapshot): PersistedWorkspaceV1 {
  if (workspace.analysis === null) {
    return {
      schemaVersion: WORKSPACE_SCHEMA_VERSION,
      requestInput: workspace.requestInput,
      analysis: null,
      brief: null,
      decisionResolutions: null,
    }
  }

  return {
    schemaVersion: WORKSPACE_SCHEMA_VERSION,
    requestInput: workspace.requestInput,
    analysis: workspace.analysis,
    brief: workspace.brief,
    decisionResolutions: workspace.decisions.map(({ id, resolutionStatus }) => ({
      id,
      resolutionStatus,
    })),
  }
}

function isProjectBrief(value: unknown): value is ProjectBrief {
  if (!isRecord(value)) {
    return false
  }

  const keys = Object.keys(value)
  return (
    keys.length === projectBriefSections.length
    && projectBriefSections.every(
      (section: ProjectBriefSection) =>
        Object.prototype.hasOwnProperty.call(value, section)
        && typeof value[section] === 'string',
    )
  )
}

function isDecisionResolutions(
  value: unknown,
  generatedDecisions: ReturnType<typeof generateDecisionChecklist>,
): value is SavedDecisionResolution[] {
  if (!Array.isArray(value) || value.length !== generatedDecisions.length) {
    return false
  }

  const seenIds = new Set<string>()
  for (const resolution of value) {
    if (
      !isRecord(resolution)
      || typeof resolution.id !== 'string'
      || (resolution.resolutionStatus !== 'resolved'
        && resolution.resolutionStatus !== 'unresolved')
      || seenIds.has(resolution.id)
      || !generatedDecisions.some((decision) => decision.id === resolution.id)
    ) {
      return false
    }
    seenIds.add(resolution.id)
  }

  return generatedDecisions.every((decision) => seenIds.has(decision.id))
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function resolveStorage(storage?: StorageLike | null): StorageLike | null {
  if (storage !== undefined) {
    return storage
  }

  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

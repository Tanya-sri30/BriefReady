import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  formatClientQuestionsForCopy,
  formatProjectBriefForCopy,
} from '../src/services/copyFormatting.ts'
import {
  WORKSPACE_STORAGE_KEY,
  clearSavedWorkspace,
  readSavedWorkspace,
  saveWorkspace,
  validateSavedWorkspace,
} from '../src/services/workspaceStorage.ts'
import { generateClientQuestions } from '../src/services/clientQuestions.ts'
import { generateDecisionChecklist } from '../src/services/decisionChecklist.ts'

class MemoryStorage {
  values = new Map()

  getItem(key) {
    return this.values.get(key) ?? null
  }

  setItem(key, value) {
    this.values.set(key, value)
  }

  removeItem(key) {
    this.values.delete(key)
  }
}

function createAnalysisResponse() {
  const originalRequest = 'The app will be delivered by 15 March 2027.'
  return {
    originalRequest,
    analysisPoints: [{
      id: 'delivery-date',
      category: 'Dates',
      description: 'Date or timeframe: 15 March 2027',
      status: 'Confirmed',
      evidenceQuote: originalRequest,
      explanation: 'The request directly states this date.',
    }],
    summary: null,
    success: true,
  }
}

function createWorkspace() {
  const analysis = createAnalysisResponse()
  const decisions = generateDecisionChecklist(analysis).map((decision) =>
    decision.id === 'feature-scope'
      ? { ...decision, resolutionStatus: 'resolved' }
      : decision,
  )

  return {
    requestInput: 'A newer draft that has not been analysed yet.',
    analysis,
    brief: {
      Goal: 'Launch an online store.\nKeep the existing catalogue.',
      Deliverables: 'Responsive e-commerce website.',
      Features: 'Login\nProduct search\nOnline payments',
      Constraints: 'Budget to be confirmed.',
      Dates: '15 March 2027',
      Responsibilities: 'Client provides product images.',
    },
    decisions,
  }
}

test('brief copy formatting includes all sections and preserves multiline values', () => {
  const brief = createWorkspace().brief
  const originalBrief = structuredClone(brief)
  const formatted = formatProjectBriefForCopy(brief)

  assert.equal(
    formatted,
    [
      'PROJECT BRIEF',
      'Goal\nLaunch an online store.\nKeep the existing catalogue.',
      'Deliverables\nResponsive e-commerce website.',
      'Features\nLogin\nProduct search\nOnline payments',
      'Constraints\nBudget to be confirmed.',
      'Dates\n15 March 2027',
      'Responsibilities\nClient provides product images.',
    ].join('\n\n'),
  )
  assert.deepEqual(brief, originalBrief)
  assert.ok(
    formatProjectBriefForCopy({ ...brief, Constraints: '' })
      .includes('Constraints\n\nDates\n15 March 2027'),
  )
})

test('question copy preserves current order and caps output at five', () => {
  const questions = Array.from({ length: 7 }, (_, index) => ({
    id: `question-${index + 1}`,
    text: `Current question ${index + 1}?`,
    decisionId: 'pages-and-screens',
    category: 'Pages and screens',
    priority: index + 1,
  }))

  assert.equal(
    formatClientQuestionsForCopy(questions),
    'CLIENT CLARIFICATION QUESTIONS\n\n1. Current question 1?\n2. Current question 2?\n3. Current question 3?\n4. Current question 4?\n5. Current question 5?',
  )
})

test('saved workspace restores current draft, manual brief edits, and decision state without duplicate evidence', () => {
  const storage = new MemoryStorage()
  storage.setItem('unrelated.key', 'keep me')
  const workspace = createWorkspace()

  assert.deepEqual(saveWorkspace(workspace, storage), { success: true })
  const storedValue = JSON.parse(storage.getItem(WORKSPACE_STORAGE_KEY))
  assert.equal(storedValue.schemaVersion, 1)
  assert.equal(storedValue.requestInput, workspace.requestInput)
  assert.equal(storedValue.analysis.originalRequest, workspace.analysis.originalRequest)
  assert.ok(!Object.hasOwn(storedValue, 'decisions'))
  assert.ok(!Object.hasOwn(storedValue, 'supportingEvidence'))

  const result = readSavedWorkspace(storage)
  assert.equal(result.status, 'restored')
  assert.equal(result.workspace.requestInput, workspace.requestInput)
  assert.equal(result.workspace.analysis.originalRequest, workspace.analysis.originalRequest)
  assert.deepEqual(result.workspace.brief, workspace.brief)
  assert.equal(result.workspace.decisions.find(
    (decision) => decision.id === 'feature-scope',
  ).resolutionStatus, 'resolved')
  assert.equal(result.workspace.decisions.find(
    (decision) => decision.id === 'feature-scope',
  ).initialResolutionStatus, 'unresolved')
  assert.ok(result.workspace.decisions.find(
    (decision) => decision.id === 'delivery-deadline',
  ).supportingEvidence.some((evidence) => evidence.quote === workspace.analysis.originalRequest))

  const questions = generateClientQuestions(result.workspace.decisions, result.workspace.analysis)
  assert.ok(!questions.some((question) => question.decisionId === 'feature-scope'))
  assert.equal(storage.getItem('unrelated.key'), 'keep me')
})

test('storage validation rejects malformed data and identifies unsupported versions', () => {
  const workspace = createWorkspace()
  const storage = new MemoryStorage()
  saveWorkspace(workspace, storage)
  const validPayload = JSON.parse(storage.getItem(WORKSPACE_STORAGE_KEY))

  assert.deepEqual(
    validateSavedWorkspace({ ...validPayload, schemaVersion: 2 }),
    { valid: false, reason: 'unsupported' },
  )
  assert.deepEqual(
    validateSavedWorkspace({
      ...validPayload,
      analysis: { ...validPayload.analysis, analysisPoints: [{ status: 'Bogus' }] },
    }),
    { valid: false, reason: 'invalid' },
  )
  assert.deepEqual(
    validateSavedWorkspace({
      ...validPayload,
      brief: { ...validPayload.brief, Goal: 4 },
    }),
    { valid: false, reason: 'invalid' },
  )
  assert.deepEqual(
    validateSavedWorkspace({
      ...validPayload,
      decisionResolutions: validPayload.decisionResolutions.slice(1),
    }),
    { valid: false, reason: 'invalid' },
  )

  storage.setItem(WORKSPACE_STORAGE_KEY, '{not json')
  assert.deepEqual(readSavedWorkspace(storage), { status: 'invalid' })
})

test('storage failures are reported and clearing leaves unrelated keys intact', () => {
  assert.deepEqual(readSavedWorkspace(null), { status: 'unavailable' })
  assert.deepEqual(saveWorkspace(createWorkspace(), null), {
    success: false,
    reason: 'unavailable',
  })

  const blockedStorage = {
    getItem: () => { throw new Error('Storage blocked') },
    setItem: () => { throw new Error('Storage blocked') },
    removeItem: () => { throw new Error('Storage blocked') },
  }
  assert.deepEqual(readSavedWorkspace(blockedStorage), { status: 'unavailable' })
  assert.deepEqual(clearSavedWorkspace(blockedStorage), {
    success: false,
    reason: 'operation-failed',
  })

  const quotaStorage = {
    getItem: () => null,
    setItem: () => { throw new Error('QuotaExceededError') },
    removeItem: () => { throw new Error('Storage blocked') },
  }
  assert.deepEqual(saveWorkspace(createWorkspace(), quotaStorage), {
    success: false,
    reason: 'operation-failed',
  })

  const storage = new MemoryStorage()
  storage.setItem(WORKSPACE_STORAGE_KEY, 'workspace')
  storage.setItem('unrelated.key', 'keep me')
  assert.deepEqual(clearSavedWorkspace(storage), { success: true })
  assert.equal(storage.getItem(WORKSPACE_STORAGE_KEY), null)
  assert.equal(storage.getItem('unrelated.key'), 'keep me')
})

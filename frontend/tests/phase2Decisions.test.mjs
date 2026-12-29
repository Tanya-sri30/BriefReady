import assert from 'node:assert/strict'
import { test } from 'node:test'
import { generateClientQuestions } from '../src/services/clientQuestions.ts'
import { generateDecisionChecklist } from '../src/services/decisionChecklist.ts'
import { generateInitialProjectBrief } from '../src/services/projectBrief.ts'

function createResponse(originalRequest, analysisPoints = []) {
  return {
    originalRequest,
    analysisPoints,
    summary: null,
    success: true,
  }
}

function createPoint(category, status, description, evidenceQuote = null, id = description) {
  return {
    id,
    category,
    status,
    description,
    evidenceQuote,
    explanation: 'Test finding',
  }
}

function findDecision(decisions, id) {
  const decision = decisions.find((item) => item.id === id)
  assert.ok(decision, `Expected decision '${id}'`)
  return decision
}

test('vague requests produce six unresolved core decisions and at most five ordered questions', () => {
  const response = createResponse(
    'We are exploring a project and will decide the details after reviewing the options.',
  )
  const decisions = generateDecisionChecklist(response)
  const questions = generateClientQuestions(decisions, response)

  assert.equal(decisions.filter((item) => item.id !== 'deadline-milestones').length, 6)
  assert.ok(decisions.every((item) => item.resolutionStatus === 'unresolved'))
  assert.equal(questions.length, 5)
  assert.deepEqual(
    questions.map((question) => question.category),
    ['Pages and screens', 'Features', 'Deadline', 'Content', 'Budget'],
  )
  assert.deepEqual(
    questions,
    generateClientQuestions(decisions, response),
  )
})

test('explicit complete decisions resolve without a redundant missing-deadline question', () => {
  const source = [
    'Complete page list: Home, About, Contact.',
    'Complete feature list: login, search, payments.',
    'The client will provide all required content, copy, and assets.',
    'The approved project budget is $8,000.',
    'The app will be delivered by 15 March 2027.',
    'Acceptance criteria are all listed pages load successfully and the client signs off.',
  ].join(' ')
  const response = createResponse(source, [
    createPoint('Features', 'Confirmed', 'Login feature', 'Complete feature list: login, search, payments.'),
    createPoint('Dates', 'Confirmed', 'Date or timeframe: 15 March 2027', 'The app will be delivered by 15 March 2027.'),
    createPoint('Dates', 'Missing', 'Set a delivery deadline.'),
    createPoint('Constraints', 'Confirmed', 'Budget constraint', 'The approved project budget is $8,000.'),
    createPoint('Responsibilities', 'Confirmed', 'client — will provide all required content, copy, and assets', 'The client will provide all required content, copy, and assets.'),
  ])
  const originalResponse = structuredClone(response)
  const decisions = generateDecisionChecklist(response)
  const questions = generateClientQuestions(decisions, response)

  for (const id of [
    'pages-and-screens',
    'feature-scope',
    'content-requirements',
    'delivery-deadline',
    'approved-budget',
    'definition-of-done',
  ]) {
    assert.equal(findDecision(decisions, id).initialResolutionStatus, 'resolved', id)
  }
  assert.ok(!questions.some((question) => question.decisionId === 'delivery-deadline'))
  assert.deepEqual(response, originalResponse)
})

test('delivery decisions ignore unrelated dates and retain conflicting delivery dates', () => {
  const deliverySentence = 'The application will be delivered by 15 March 2027.'
  const unrelatedDateResponse = createResponse(
    `The client meeting is on 1 March 2027. ${deliverySentence}`,
    [
      createPoint('Dates', 'Confirmed', 'Date or timeframe: 15 March 2027', deliverySentence),
      createPoint('Dates', 'Missing', 'Set a delivery deadline.'),
    ],
  )
  const unrelatedDecisions = generateDecisionChecklist(unrelatedDateResponse)

  assert.equal(
    findDecision(unrelatedDecisions, 'delivery-deadline').initialResolutionStatus,
    'resolved',
  )
  assert.ok(!generateClientQuestions(unrelatedDecisions, unrelatedDateResponse)
    .some((question) => question.decisionId === 'delivery-deadline'))

  const firstDelivery = 'The application will be delivered by 15 March 2027.'
  const secondDelivery = 'The application will be delivered by 20 March 2027.'
  const conflictResponse = createResponse(
    `${firstDelivery} ${secondDelivery}`,
    [
      createPoint('Dates', 'Confirmed', 'Date or timeframe: 15 March 2027', firstDelivery, 'first-date'),
      createPoint('Dates', 'Confirmed', 'Date or timeframe: 20 March 2027', secondDelivery, 'second-date'),
      createPoint('Dates', 'Missing', 'Set a delivery deadline.'),
    ],
  )
  const conflictDecisions = generateDecisionChecklist(conflictResponse)
  const deadlineQuestion = generateClientQuestions(conflictDecisions, conflictResponse)
    .find((question) => question.decisionId === 'delivery-deadline')

  assert.equal(
    findDecision(conflictDecisions, 'delivery-deadline').initialResolutionStatus,
    'unresolved',
  )
  assert.ok(deadlineQuestion?.text.includes('15 March 2027'))
  assert.ok(deadlineQuestion?.text.includes('20 March 2027'))
  assert.ok(
    generateInitialProjectBrief(conflictResponse).Dates
      .includes('To be confirmed: Set a delivery deadline.'),
  )
})

test('individual findings and optional dashboard findings do not resolve complete scope', () => {
  const source = 'Please create a website with login. The client will provide brand assets.'
  const response = createResponse(source, [
    createPoint('Deliverables', 'Confirmed', 'Website deliverable', source),
    createPoint('Deliverables', 'Missing', 'Dashboard deliverable'),
    createPoint('Features', 'Confirmed', 'Login feature', source),
    createPoint('Features', 'Missing', 'Specify the required features and expected behavior.'),
    createPoint('Responsibilities', 'Confirmed', 'client — will provide brand assets', 'The client will provide brand assets.'),
  ])
  const decisions = generateDecisionChecklist(response)
  const questions = generateClientQuestions(decisions, response)

  assert.equal(findDecision(decisions, 'pages-and-screens').resolutionStatus, 'unresolved')
  assert.equal(findDecision(decisions, 'feature-scope').resolutionStatus, 'unresolved')
  assert.equal(findDecision(decisions, 'content-requirements').resolutionStatus, 'unresolved')
  assert.ok(!questions.find((question) => question.decisionId === 'pages-and-screens')
    ?.text.toLowerCase().includes('dashboard'))
})

test('separate unresolved milestone dates remain eligible beside a confirmed delivery date', () => {
  const deliverySentence = 'The application will be delivered by 15 March 2027.'
  const milestoneSentence = 'The design milestone date is still TBD.'
  const response = createResponse(
    `${deliverySentence} ${milestoneSentence}`,
    [createPoint('Dates', 'Confirmed', 'Date or timeframe: 15 March 2027', deliverySentence)],
  )
  const decisions = generateDecisionChecklist(response)
  const questions = generateClientQuestions(decisions, response)

  assert.equal(findDecision(decisions, 'delivery-deadline').resolutionStatus, 'resolved')
  assert.equal(findDecision(decisions, 'deadline-milestones').resolutionStatus, 'unresolved')
  assert.ok(!questions.some((question) => question.decisionId === 'delivery-deadline'))
  assert.ok(questions.some((question) => question.decisionId === 'deadline-milestones'))
})

test('pending source evidence stays unresolved in the brief and is not described as confirmed', () => {
  const pendingEvidence =
    'The required pages, admin panel, budget and final acceptance criteria are yet to be decided.'
  const tentativeResponsibility = 'The client may provide product images.'
  const deliverySentence = 'The website must be delivered by 30 January 2027.'
  const response = createResponse(
    `The website requires user login. ${deliverySentence} ${pendingEvidence} ${tentativeResponsibility}`,
    [
      createPoint('Features', 'Confirmed', 'Login feature', 'The website requires user login.', 'login'),
      createPoint('Features', 'Confirmed', 'Admin panel feature', pendingEvidence, 'admin-panel'),
      createPoint('Dates', 'Confirmed', 'Date or timeframe: 30 January 2027', deliverySentence, 'delivery-date'),
      createPoint('Dates', 'Missing', 'Set a delivery deadline.'),
      createPoint(
        'Responsibilities',
        'Confirmed',
        'client — will provide product images',
        tentativeResponsibility,
        'tentative-images',
      ),
    ],
  )
  const originalResponse = structuredClone(response)
  const decisions = generateDecisionChecklist(response)
  const brief = generateInitialProjectBrief(response)
  const questions = generateClientQuestions(decisions, response)
  const featureDecision = findDecision(decisions, 'feature-scope')

  assert.equal(brief.Dates, 'Date or timeframe: 30 January 2027')
  assert.ok(brief.Features.includes('To be confirmed: Admin panel feature'))
  assert.equal(findDecision(decisions, 'delivery-deadline').resolutionStatus, 'resolved')
  assert.equal(findDecision(decisions, 'definition-of-done').resolutionStatus, 'unresolved')
  assert.ok(!featureDecision.supportingEvidence.some(
    (evidence) => evidence.findingId === 'admin-panel',
  ))
  assert.ok(!questions.find((question) => question.decisionId === 'feature-scope')
    ?.text.includes('admin panel'))
  assert.equal(
    questions.find((question) => question.decisionId === 'content-requirements')?.text,
    'What content and assets are needed, and who will provide them?',
  )
  assert.equal(
    response.analysisPoints.find((point) => point.id === 'admin-panel').status,
    'Confirmed',
  )
  assert.deepEqual(response, originalResponse)
})

test('acceptance criteria that still need confirmation remain unresolved', () => {
  const response = createResponse(
    'The acceptance criteria still need to be confirmed.',
  )
  const decisions = generateDecisionChecklist(response)

  assert.equal(
    findDecision(decisions, 'definition-of-done').initialResolutionStatus,
    'unresolved',
  )
})

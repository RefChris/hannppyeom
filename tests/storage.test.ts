import assert from 'node:assert/strict'
import { test } from 'node:test'
import { freshState, loadState, STORAGE_KEY } from '../src/storage.ts'
import { createLocalFeedback } from '../src/feedback-rules.ts'

const values = new Map<string, string>()
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (key: string) => values.get(key) ?? null }, configurable: true })
test('Learning records created before AI feedback retain draft and progress', () => {
  const old = { ...freshState(), draft: '지워지면 안 되는 나의 글', thought: '처음의 생각', started: true }
  delete (old as Partial<typeof old>).feedbackRecords
  values.set(STORAGE_KEY, JSON.stringify(old))
  const loaded = loadState()
  assert.equal(loaded.warning, '')
  assert.equal(loaded.state.draft, old.draft)
  assert.equal(loaded.state.thought, old.thought)
  assert.equal(loaded.state.started, true)
  assert.deepEqual(loaded.state.feedbackRecords, {})
})
test('Malformed AI records do not erase existing learner writing', () => {
  const state = { ...freshState(), draft: '남겨 둘 글', feedbackRecords: { writing: [{ id: 'bad', assessment: { summary: 'invalid' } }], invalidField: [] } }
  values.set(STORAGE_KEY, JSON.stringify(state))
  const loaded = loadState()
  assert.equal(loaded.warning, '')
  assert.equal(loaded.state.draft, state.draft)
  assert.deepEqual(loaded.state.feedbackRecords.writing, [])
  assert.equal('invalidField' in loaded.state.feedbackRecords, false)
})
test('Local feedback and valid old feedback can coexist without losing drafts', () => {
  const local = createLocalFeedback('writing', '우리 반은 자기 컵을 가져옵시다.')
  const legacy = { ...local, id: 'legacy-record', model: 'old-provider', rubricVersion: 'grade3-v1', assessment: { status: 'reviewed', summary: '과거에 받은 안내', criteria: [{ id: 'relevance', score: 2, reason: '과거 안내' }, { id: 'detail', score: 1, reason: '과거 안내' }, { id: 'expression', score: 2, reason: '과거 안내' }], strengths: ['과거 안내'], nextSteps: ['과거 안내'], question: '어떻게 고칠까요?', evidence: [] } }
  const state = { ...freshState(), draft: local.answer, feedbackRecords: { writing: [legacy, local] } }
  values.set(STORAGE_KEY, JSON.stringify(state))
  const loaded = loadState()
  assert.equal(loaded.warning, '')
  assert.equal(loaded.state.draft, local.answer)
  assert.equal(loaded.state.feedbackRecords.writing.length, 2)
  assert.deepEqual(loaded.state.feedbackRecords.writing[1].assessment.checks, local.assessment.checks)
})
test('Old submitted quizzes are restored as checked without losing writing', () => {
  const state = { ...freshState(), quizReview: true, draft: '보관할 글', attempts: [{ answers: [1, 2, 3, 0, 2], evidence: [1, -1, 4, -1, -1], at: '2026-11-26T00:00:00Z' }] }
  delete (state as Partial<typeof state>).quizChecked
  values.set(STORAGE_KEY, JSON.stringify(state))
  const loaded = loadState()
  assert.equal(loaded.warning, '')
  assert.deepEqual(loaded.state.quizChecked, [1, 2, 3, 0, 2])
  assert.equal(loaded.state.draft, state.draft)
})
test('Saved support feedback is updated once without issuing another review', () => {
  const proposal = '저는 재활용을 해볼래요'
  const answer = '재활용 박스를 만들면 친구들이 재활용을 더 할 수 있어요.'
  const legacy = { ...createLocalFeedback('plan:1', answer), rubricVersion: 'grade3-rules-v4', proposal: undefined }
  values.set(STORAGE_KEY, JSON.stringify({ ...freshState(), plan: [proposal, answer, ''], feedbackRecords: { 'plan:1': [legacy] } }))
  const loaded = loadState().state
  const updated = loaded.feedbackRecords['plan:1'][0]
  assert.equal(updated.id, legacy.id)
  assert.equal(updated.proposal, proposal)
  assert.equal(updated.assessment.checks?.find(check => check.id === 'evidence')?.state, 'found')

  loaded.plan[0] = '저는 텀블러를 쓰겠습니다.'
  values.set(STORAGE_KEY, JSON.stringify(loaded))
  assert.deepEqual(loadState().state.feedbackRecords['plan:1'], [updated])
})
test('Old unchecked answers remain selected but resume from the first unchecked question', () => {
  const state = { ...freshState(), question: 3, answers: [0, 2, -1, 1, -1] }
  delete (state as Partial<typeof state>).quizChecked
  values.set(STORAGE_KEY, JSON.stringify(state))
  const loaded = loadState()
  assert.equal(loaded.warning, '')
  assert.deepEqual(loaded.state.answers, state.answers)
  assert.equal(loaded.state.question, 0)
  assert.deepEqual(loaded.state.quizChecked, [-1, -1, -1, -1, -1])
})
test('Hint and first-choice records survive reload before the learner solves the question', () => {
  const state = { ...freshState(), answers: [0, -1, -1, -1, -1], quizHints: [0, -1, -1, -1, -1], quizFirstAnswers: [0, -1, -1, -1, -1] }
  values.set(STORAGE_KEY, JSON.stringify(state))
  const loaded = loadState()
  assert.equal(loaded.warning, '')
  assert.equal(loaded.state.quizChecked[0], -1)
  assert.equal(loaded.state.quizHints[0], 0)
  assert.equal(loaded.state.quizFirstAnswers[0], 0)
})

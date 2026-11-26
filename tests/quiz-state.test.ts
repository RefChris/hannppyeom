import assert from 'node:assert/strict'
import { test } from 'node:test'
import { freshState } from '../src/storage.ts'
import { confirmQuestion, firstUnchecked, restartQuiz } from '../src/quiz-state.ts'

test('An unanswered question cannot be confirmed or skipped', () => {
  const state = freshState()
  assert.equal(confirmQuestion(state), null)
  state.question = 1; state.answers[1] = 2
  assert.equal(confirmQuestion(state), null)
})
test('A wrong choice gets a hint and remains editable without revealing or completing the question', () => {
  const state = freshState(); state.answers[0] = 0
  const patch = confirmQuestion(state)!
  assert.equal(patch.quizChecked, undefined)
  assert.deepEqual(patch.quizHints, [0, -1, -1, -1, -1])
  assert.deepEqual(patch.quizFirstAnswers, [0, -1, -1, -1, -1])
  assert.equal(patch.attempts, undefined)
  assert.deepEqual(state.quizChecked, [-1, -1, -1, -1, -1])
})
test('A learner can correct a wrong answer while the first choice remains in the score record', () => {
  const state = freshState(); state.answers[0] = 0
  Object.assign(state, confirmQuestion(state))
  state.answers[0] = 1
  Object.assign(state, confirmQuestion(state))
  assert.equal(state.quizChecked[0], 1)
  assert.equal(state.quizHints[0], -1)
  assert.equal(state.quizFirstAnswers[0], 0)
  for (let i = 1; i < 5; i++) { state.question = i; state.answers[i] = [1, 2, 3, 0, 2][i]; Object.assign(state, confirmQuestion(state)) }
  assert.deepEqual(state.attempts[0].answers, [0, 2, 3, 0, 2])
  assert.deepEqual(state.attempts[0].resolvedAnswers, [1, 2, 3, 0, 2])
})
test('A checked answer remains fixed and cannot generate another confirmation', () => {
  const state = freshState(); state.answers[0] = 1
  Object.assign(state, confirmQuestion(state))
  state.answers[0] = 0
  assert.equal(confirmQuestion(state), null)
  assert.equal(state.quizChecked[0], 1)
  assert.equal(firstUnchecked(state.quizChecked), 1)
})
test('The fifth confirmation creates one complete attempt and repeated clicks do not duplicate it', () => {
  const state = freshState()
  for (let i = 0; i < 5; i++) {
    state.question = i; state.answers[i] = [1, 2, 3, 0, 2][i]
    Object.assign(state, confirmQuestion(state))
    assert.equal(state.attempts.length, i === 4 ? 1 : 0)
  }
  assert.deepEqual(state.attempts[0].answers, [1, 2, 3, 0, 2])
  assert.equal(confirmQuestion(state), null)
  assert.equal(state.attempts.length, 1)
})
test('Retry resets per-question checks while preserving previous attempts', () => {
  const state = freshState()
  state.attempts = [{ answers: [1, 2, 3, 0, 2], evidence: [-1, -1, -1, -1, -1], at: '2026-11-26T00:00:00Z' }]
  Object.assign(state, restartQuiz())
  assert.equal(state.attempts.length, 1)
  assert.deepEqual(state.quizChecked, [-1, -1, -1, -1, -1])
  assert.deepEqual(state.quizFirstAnswers, [-1, -1, -1, -1, -1])
  assert.deepEqual(state.quizHints, [-1, -1, -1, -1, -1])
  assert.equal(state.question, 0)
})

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { freshState } from '../src/storage.ts'
import { chooseBackground, confirmBackground } from '../src/background-state.ts'
test('Each background question is confirmed independently', () => {
  const state = freshState()
  assert.equal(confirmBackground(state, 0), null)
  Object.assign(state, chooseBackground(state, 0, 1), confirmBackground({ ...state, background: [1, -1] }, 0))
  assert.deepEqual(state.backgroundChecks, [1, -1])
  assert.equal(state.backgroundChecked, false)
  Object.assign(state, chooseBackground(state, 1, 0))
  assert.deepEqual(state.backgroundChecks, [1, -1])
  Object.assign(state, confirmBackground(state, 1))
  assert.deepEqual(state.backgroundChecks, [1, 0])
  assert.equal(state.backgroundChecked, true)
  Object.assign(state, chooseBackground(state, 0, 0))
  assert.deepEqual(state.backgroundChecks, [-1, 0])
  assert.equal(state.backgroundChecked, false)
})

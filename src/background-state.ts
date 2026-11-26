import type { LearningState } from './storage.ts'

export function chooseBackground(state: LearningState, index: number, answer: number): Partial<LearningState> {
  const background = [...state.background], backgroundChecks = [...state.backgroundChecks]
  background[index] = answer; backgroundChecks[index] = -1
  return { background, backgroundChecks, backgroundChecked: backgroundChecks.every(value => value >= 0) }
}
export function confirmBackground(state: LearningState, index: number): Partial<LearningState> | null {
  if (state.background[index] < 0) return null
  const backgroundChecks = [...state.backgroundChecks]
  backgroundChecks[index] = state.background[index]
  return { backgroundChecks, backgroundChecked: backgroundChecks.every(value => value >= 0) }
}

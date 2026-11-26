import { questions } from './content.ts'
import type { LearningState } from './storage.ts'

export function firstUnchecked(checked: number[]) {
  const first = checked.findIndex(answer => answer < 0)
  return first === -1 ? questions.length - 1 : first
}
export function confirmQuestion(state: LearningState): Partial<LearningState> | null {
  const index = state.question
  if (state.quizChecked[index] >= 0 || state.answers[index] < 0) return null
  // Prevent jumping ahead of an unchecked question, including restored sessions.
  if (index > firstUnchecked(state.quizChecked)) return null
  const quizChecked = [...state.quizChecked]
  const quizFirstAnswers = [...state.quizFirstAnswers], quizHints = [...state.quizHints]
  if (quizFirstAnswers[index] < 0) quizFirstAnswers[index] = state.answers[index]
  if (state.answers[index] !== questions[index].answer) {
    quizHints[index] = state.answers[index]
    return { quizFirstAnswers, quizHints }
  }
  quizChecked[index] = state.answers[index]
  quizHints[index] = -1
  if (quizChecked.some(answer => answer < 0)) return { quizChecked, quizFirstAnswers, quizHints }
  return { quizChecked, quizFirstAnswers, quizHints, attempts: [...state.attempts, { answers: [...quizFirstAnswers], resolvedAnswers: [...quizChecked], evidence: [-1, -1, -1, -1, -1], at: new Date().toISOString() }] }
}
export function restartQuiz(): Partial<LearningState> {
  return { answers: [-1, -1, -1, -1, -1], evidence: [-1, -1, -1, -1, -1], quizChecked: [-1, -1, -1, -1, -1], quizFirstAnswers: [-1, -1, -1, -1, -1], quizHints: [-1, -1, -1, -1, -1], question: 0, quizReview: false }
}

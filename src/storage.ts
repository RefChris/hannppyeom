import { MAX_ANSWER_LENGTH, RUBRIC_VERSION, isFeedbackRecord } from './feedback-contract.ts'
import type { FeedbackStore } from './feedback-contract'
import { questions } from './content.ts'
import { analyseAnswer } from './feedback-rules.ts'
export type Attempt = { answers: number[]; resolvedAnswers?: number[]; evidence: number[]; at: string }
export type Submission = { text: string; at: string }
export type LearningState = {
  version: 1; chapterId: 'green-classroom-v1'; started: boolean; current: number; completed: boolean[];
  thought: string; viewed: number[]; background: number[]; backgroundChecked: boolean; backgroundChecks: number[];
  notes: string[]; fontSize: number; answers: number[]; evidence: number[]; question: number; quizChecked: number[]; quizFirstAnswers: number[]; quizHints: number[];
  attempts: Attempt[]; quizReview: boolean; plan: string[]; draft: string; snapshot: string;
  checks: string[]; writingStep: number; submissions: Submission[]; reflection: string; savedAt: string;
  feedbackRecords: FeedbackStore;
}
export const STORAGE_KEY = 'hanppyeom-learning-v1'
export function freshState(): LearningState {
  return { version: 1, chapterId: 'green-classroom-v1', started: false, current: 0, completed: [false, false, false, false], thought: '', viewed: [], background: [-1, -1], backgroundChecked: false, backgroundChecks: [-1, -1], notes: ['', '', '', '', ''], fontSize: 18, answers: [-1, -1, -1, -1, -1], evidence: [-1, -1, -1, -1, -1], question: 0, quizChecked: [-1, -1, -1, -1, -1], quizFirstAnswers: [-1, -1, -1, -1, -1], quizHints: [-1, -1, -1, -1, -1], attempts: [], quizReview: false, plan: ['', '', ''], draft: '', snapshot: '', checks: ['', '', '', ''], writingStep: 0, submissions: [], reflection: '', savedAt: '', feedbackRecords: {} }
}
const numbers = (value: unknown, length: number, min: number, max: number) => Array.isArray(value) && value.length === length && value.every(n => Number.isInteger(n) && n >= min && n <= max)
const strings = (value: unknown, length: number) => Array.isArray(value) && value.length === length && value.every(n => typeof n === 'string')
export function loadState(): { state: LearningState; warning: string } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { state: freshState(), warning: '' }
    const s = JSON.parse(raw)
    if (s.version !== 1 || s.chapterId !== 'green-classroom-v1' || !Number.isInteger(s.current) || s.current < 0 || s.current > 3 || typeof s.started !== 'boolean' || !Array.isArray(s.completed) || s.completed.length !== 4 || !s.completed.every((v: unknown) => typeof v === 'boolean') || !Array.isArray(s.viewed) || !s.viewed.every((v: unknown) => Number.isInteger(v) && Number(v) >= 0 && Number(v) < 4) || !numbers(s.background, 2, -1, 1) || !strings(s.notes, 5) || !numbers(s.answers, 5, -1, 3) || !numbers(s.evidence, 5, -1, 5) || !strings(s.plan, 3) || !strings(s.checks, 4) || !s.checks.every((v: string) => ['', 'yes', 'more'].includes(v)) || !Number.isInteger(s.question) || s.question < 0 || s.question > 4 || ![0, 1, 2].includes(s.writingStep) || ![18, 20, 22].includes(s.fontSize) || !['thought', 'draft', 'snapshot', 'reflection', 'savedAt'].every(k => typeof s[k] === 'string') || typeof s.backgroundChecked !== 'boolean' || typeof s.quizReview !== 'boolean' || !Array.isArray(s.attempts) || !s.attempts.every((a: Attempt) => a && numbers(a.answers, 5, 0, 3) && numbers(a.evidence, 5, -1, 5) && typeof a.at === 'string') || !Array.isArray(s.submissions) || !s.submissions.every((a: Submission) => a && typeof a.text === 'string' && typeof a.at === 'string')) throw new Error('Invalid record')
    if ((s.quizReview && s.attempts.length === 0) || (s.completed[2] && s.attempts.length === 0) || (s.completed[3] && s.submissions.length === 0) || (s.current > 0 && !s.completed[s.current - 1]) || s.completed.some((done: boolean, i: number) => done && i > 0 && !s.completed[i - 1])) throw new Error('Incomplete record')
    // Old learning records remain readable. Invalid AI entries do not erase the learner's writing.
    const feedbackRecords: FeedbackStore = {}
    if (s.feedbackRecords && typeof s.feedbackRecords === 'object' && !Array.isArray(s.feedbackRecords)) {
      for (const [field, list] of Object.entries(s.feedbackRecords).slice(0, 300)) {
        if (/^(thought|note:[0-4]|plan:[0-2]|writing|reflection|submission:[\w:.+-]+)$/.test(field) && Array.isArray(list)) feedbackRecords[field] = list.filter(isFeedbackRecord).slice(-5)
      }
    }
    const supportHistory = feedbackRecords['plan:1']
    const supportReview = supportHistory?.at(-1)
    if (supportReview?.taskId === 'plan:1' && supportReview.proposal === undefined) {
      const proposal = s.plan[0].trim().slice(0, MAX_ANSWER_LENGTH)
      supportHistory[supportHistory.length - 1] = { ...supportReview, proposal, rubricVersion: RUBRIC_VERSION, assessment: analyseAnswer('plan:1', supportReview.answer, proposal) }
    }
    // Keep old answers and attempts. Only previously submitted answers count as checked.
    const previousChecked = numbers(s.quizChecked, 5, -1, 3) ? [...s.quizChecked] : s.quizReview && s.attempts.length > 0 ? [...s.attempts.at(-1).answers] : [-1, -1, -1, -1, -1]
    const quizFirstAnswers = numbers(s.quizFirstAnswers, 5, -1, 3) ? [...s.quizFirstAnswers] : s.quizReview && s.attempts.length ? [...s.attempts.at(-1).answers] : [...previousChecked]
    const quizChecked = previousChecked.map((answer: number, i: number) => answer >= 0 && (s.quizReview || answer === questions[i].answer) ? questions[i].answer : -1)
    const quizHints = numbers(s.quizHints, 5, -1, 3) ? [...s.quizHints] : previousChecked.map((answer: number, i: number) => answer >= 0 && answer !== questions[i].answer && !s.quizReview ? answer : -1)
    const backgroundChecks = numbers(s.backgroundChecks, 2, -1, 1) ? [...s.backgroundChecks] : s.backgroundChecked ? [...s.background] : [-1, -1]
    const frontier = quizChecked.findIndex((answer: number) => answer < 0)
    const question = s.quizReview || frontier === -1 ? s.question : Math.min(s.question, frontier)
    const answers = s.answers.map((answer: number, i: number) => quizChecked[i] >= 0 ? quizChecked[i] : answer)
    return { state: { ...s, answers, question, quizChecked, quizFirstAnswers, quizHints, backgroundChecks, backgroundChecked: backgroundChecks.every((answer: number) => answer >= 0), feedbackRecords } as LearningState, warning: '' }
  } catch {
    return { state: freshState(), warning: '저장된 기록을 불러오지 못했어요. 이 화면에서는 새로 시작할 수 있어요. 기존 기록을 확인하려면 먼저 새로고침해 주세요.' }
  }
}

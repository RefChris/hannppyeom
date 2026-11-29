import { paragraphs } from './content.ts'

export const RUBRIC_VERSION = 'grade3-rules-v7'
export const CONTENT_VERSION = 'green-classroom-grade3-v3'
export const MAX_ANSWER_LENGTH = 10000
export const criterionIds = ['relevance', 'detail', 'expression'] as const
export type CriterionId = typeof criterionIds[number]
export type RuleCheck = { id: string; title: string; state: 'found' | 'improve' | 'review'; reason: string; matches: string[]; question: string }
export type Assessment = {
  checks?: RuleCheck[]
  status: 'reviewed' | 'off_topic' | 'cannot_evaluate'
  summary: string
  criteria: { id: CriterionId; score: number; reason: string }[]
  strengths: string[]
  nextSteps: string[]
  question: string
  evidence: { paragraph: number; quote: string }[]
}
export type FeedbackRecord = {
  id: string; taskId: string; answer: string; evaluatedAt: string; model: string
  rubricVersion: string; contentVersion: string; assessment: Assessment
  proposal?: string
}
export type FeedbackStore = Record<string, FeedbackRecord[]>

export function latestFeedback(records: FeedbackStore, field: string): FeedbackRecord | undefined {
  if (field !== 'writing') return records[field]?.at(-1)

  // Earlier releases also stored writing feedback under a per-submission key.
  return Object.entries(records)
    .filter(([key]) => key === 'writing' || key.startsWith('submission:'))
    .flatMap(([, history]) => history)
    .filter(record => record.taskId === 'writing')
    .toReversed()
    .sort((a, b) => Date.parse(b.evaluatedAt) - Date.parse(a.evaluatedAt))[0]
}
export type AssessmentTask = {
  id: string; title: string; prompt: string; guidance: string
  labels: Record<CriterionId, string>; reference: { paragraph: number; text: string }[]
}
const allReferences = () => paragraphs.map((text, i) => ({ paragraph: i + 1, text }))
export function getAssessmentTask(id: string): AssessmentTask | null {
  if (id === 'thought') return {
    id, title: '읽기 전 나의 생각', prompt: '생일 파티 뒤 종이컵이 가득해요. 이런 물건을 덜 버리려면 어떻게 하면 좋을까요?',
    guidance: '읽기 전 자유로운 생각이다. 아직 배우지 않은 지식이나 지문 인용을 요구하지 않는다. 타당한 다양한 방법을 인정하고 구체적인 행동을 떠올리도록 돕는다.',
    labels: { relevance: '물음에 맞는 생각', detail: '방법의 구체성', expression: '생각을 전하는 표현' }, reference: [],
  }
  const note = /^note:([0-4])$/.exec(id)
  if (note) {
    const index = Number(note[1])
    return { id, title: `한 줄 메모 ${index + 1}`, prompt: '이 부분에서 가장 중요한 내용을 내 말로 요약해 보세요.',
      guidance: '한 줄 메모이므로 짧다는 이유로 감점하지 않는다. 해당 문단의 중심 내용을 정확히 담았는지, 사소한 예와 핵심을 구분했는지 본다. 다른 문단의 정보를 요구하지 않는다.',
      labels: { relevance: '중심 내용 찾기', detail: '핵심 내용과의 연결', expression: '내 말로 요약하기' }, reference: [{ paragraph: index + 1, text: paragraphs[index] }] }
  }
  const plan = /^plan:([0-2])$/.exec(id)
  if (plan) {
    const index = Number(plan[1])
    return { id, title: ['나의 제안', '내 생각을 뒷받침하는 내용', '나의 설명'][index],
      prompt: ['우리 반에서 일회용품을 줄이기 위해 실천할 방법 하나를 제안해 보세요.', '내 생각을 뒷받침 하는 내용은 무엇인가요?', '우리 반에서 일회용품을 줄이는 방법이 왜 도움이 되는지 설명해 보세요.'][index],
      guidance: ['생각 정리 메모다. 구체적이고 실행 가능한 방법인지 본다. 지문과 다른 타당한 실천 방법도 인정한다. 지문 인용은 필수가 아니다.', '생각 정리 메모다. 제안과 연결되는 지문 속 근거나, 제안이 도움이 되는 이유를 살펴본다. 지문 인용과 긴 글은 필수가 아니다.', '생각 정리 메모다. 방법과 기대되는 결과 사이의 이유를 설명하는지 본다. 다른 입력칸을 보지 않았으므로 그 칸의 내용이 없다고 추정하거나 감점하지 않는다.'][index],
      labels: { relevance: ['주제에 맞는 제안', '제안과의 연결', '이유 설명하기'][index], detail: ['실천 방법의 구체성', '근거나 이유의 구체성', '원인과 결과 연결'][index], expression: '생각을 전하는 표현' }, reference: allReferences() }
  }
  if (id === 'writing') return { id, title: '나의 초록 약속 글쓰기',
    prompt: '우리 반 친구들에게 일회용품을 줄일 실천 방법 하나를 제안하세요. 지문 속 근거와 그 방법이 도움이 되는 이유를 함께 쓰세요.',
    guidance: '초등 3학년의 제안하는 글이다. 지문과 다른 타당한 제안도 인정한다. 관련된 지문 내용을 정확히 활용했는지, 그 근거와 제안을 이유로 연결했는지 평가한다. 5~8문장은 권장일 뿐 분량만으로 감점하지 않는다. 맞춤법보다 내용과 연결을 우선하며 완성된 모범 답안이나 대필을 제공하지 않는다.',
    labels: { relevance: '제안과 주제', detail: '근거와 이유 연결', expression: '글의 흐름과 표현' }, reference: allReferences() }
  if (id === 'reflection') return { id, title: '배움을 돌아보는 생각',
    prompt: '읽고 쓴 뒤 새롭게 알게 된 내용이나 달라진 생각을 적어 보세요.',
    guidance: '개인적인 성찰이다. 감정과 의견의 옳고 그름을 채점하지 않는다. 배운 내용과 자신의 생각을 연결하고 구체적으로 설명하는지 본다. 읽기 전 답변은 제공되지 않았으므로 실제 변화 여부를 단정하지 않는다.',
    labels: { relevance: '배움 돌아보기', detail: '달라진 생각의 구체성', expression: '생각을 전하는 표현' }, reference: allReferences() }
  return null
}

const shortText = (v: unknown, max = 300): v is string => typeof v === 'string' && v.trim().length > 0 && v.length <= max
export function isAssessment(value: unknown): value is Assessment {
  if (!value || typeof value !== 'object') return false
  const a = value as Assessment
  return ['reviewed', 'off_topic', 'cannot_evaluate'].includes(a.status) && shortText(a.summary) && Array.isArray(a.criteria) && ((Array.isArray(a.checks) && a.checks.length > 0 && a.criteria.length === 0) || (a.criteria.length === 3 && criterionIds.every(id => a.criteria.filter(c => c?.id === id).length === 1) && a.criteria.every(c => Number.isInteger(c.score) && c.score >= 0 && c.score <= 3 && shortText(c.reason)))) && (!a.checks || (a.checks.length <= 12 && a.checks.every(c => c && shortText(c.id, 50) && shortText(c.title, 100) && ['found', 'improve', 'review'].includes(c.state) && shortText(c.reason, 600) && shortText(c.question, 300) && Array.isArray(c.matches) && c.matches.length <= 3 && c.matches.every(m => shortText(m, 200))))) && [a.strengths, a.nextSteps].every(list => Array.isArray(list) && list.length >= 1 && list.length <= 3 && list.every(item => shortText(item))) && shortText(a.question) && Array.isArray(a.evidence) && a.evidence.length <= 2 && a.evidence.every(e => Number.isInteger(e?.paragraph) && e.paragraph >= 1 && e.paragraph <= 5 && shortText(e.quote, 250))
}
export function isFeedbackRecord(value: unknown): value is FeedbackRecord {
  if (!value || typeof value !== 'object') return false
  const r = value as FeedbackRecord
  return shortText(r.id, 100) && shortText(r.taskId, 30) && !!getAssessmentTask(r.taskId) && shortText(r.answer, MAX_ANSWER_LENGTH) && shortText(r.evaluatedAt, 50) && Number.isFinite(Date.parse(r.evaluatedAt)) && shortText(r.model, 100) && shortText(r.rubricVersion, 100) && shortText(r.contentVersion, 100) && (r.proposal === undefined || (typeof r.proposal === 'string' && r.proposal.length <= MAX_ANSWER_LENGTH)) && isAssessment(r.assessment)
}

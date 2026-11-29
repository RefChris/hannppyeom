import { createContext, useContext, useState } from 'react'
import type { ReactNode } from 'react'
import { CONTENT_VERSION, MAX_ANSWER_LENGTH, RUBRIC_VERSION, getAssessmentTask } from './feedback-contract'
import type { FeedbackRecord, FeedbackStore } from './feedback-contract'
import { LOCAL_ENGINE, createLocalFeedback } from './feedback-rules'
import { Icon } from './art'
import { proposalHighlight, summarizeFeedback } from './feedback-summary'

const FeedbackContext = createContext<{ records: FeedbackStore; onSave: (field: string, record: FeedbackRecord) => void } | null>(null)
export function FeedbackProvider({ records, onSave, children }: { records: FeedbackStore; onSave: (field: string, record: FeedbackRecord) => void; children: ReactNode }) {
  return <FeedbackContext.Provider value={{ records, onSave }}>{children}</FeedbackContext.Provider>
}
function FeedbackResult({ record }: { record: FeedbackRecord }) {
  const highlight = proposalHighlight(record)
  return <div className="feedback-result feedback-brief" role="status">
    {highlight && <p className="feedback-highlight">{highlight}</p>}
    <h3><Icon name="pen" size={18} />이렇게 다듬어 보세요</h3>
    <ul>{summarizeFeedback(record).map(message => <li key={message}>{message}</li>)}</ul>
  </div>
}
export function FeedbackPanel({ field, taskId, answer, buttonLabel = '확인하기' }: { field: string; taskId: string; answer: string; buttonLabel?: '확인하기' | '평가 받기' }) {
  const context = useContext(FeedbackContext)
  if (!context) throw new Error('Feedback provider is missing')
  const { records, onSave } = context
  const [error, setError] = useState({ answer: '', message: '' })
  const task = getAssessmentTask(taskId)!
  const text = answer.trim()
  const history = records[field] || []
  const current = history.toReversed().find(r => r.answer === text && r.taskId === taskId && r.model === LOCAL_ENGINE && r.contentVersion === CONTENT_VERSION && r.rubricVersion === RUBRIC_VERSION)
  const tooLong = text.length > MAX_ANSWER_LENGTH
  const review = () => {
    if (!text || tooLong) return
    if (current) return
    try { onSave(field, createLocalFeedback(taskId, text)); setError({ answer: text, message: '' }) }
    catch (e) { setError({ answer: text, message: e instanceof Error ? e.message : '글을 살펴보지 못했어요. 다시 시도해 주세요.' }) }
  }
  return <section className={`feedback-panel ${current ? 'has-feedback' : ''}`} aria-label={`${task.title} 글 다듬기`}>
    <div className="feedback-panel-toolbar"><span><Icon name="sprout" size={17} />{buttonLabel === '평가 받기' ? '내가 완성한 글 평가하기' : '내 생각을 함께 살펴봐요'}</span><button type="button" className="feedback-request-button" aria-label={`${task.title} ${buttonLabel}`} disabled={!text || tooLong} onClick={review}><Icon name="search" size={17} />{buttonLabel}</button></div>
    {tooLong && <p className="feedback-error" role="alert">한 번에 10,000자까지 살펴볼 수 있어요. 작성한 글은 그대로 보관돼요.</p>}
    {error.answer === text && error.message && <p className="feedback-error" role="alert">{error.message}</p>}
    {current && <FeedbackResult record={current} />}
    {!current && history.length > 0 && <p className="feedback-stale">지금 쓴 글을 살펴보려면 ‘{buttonLabel}’를 눌러 주세요.</p>}
  </section>
}

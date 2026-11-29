import { createContext, useContext, useState } from 'react'
import type { ReactNode } from 'react'
import { MAX_ANSWER_LENGTH, firstFeedback, getAssessmentTask } from './feedback-contract'
import type { FeedbackRecord, FeedbackStore } from './feedback-contract'
import { createLocalFeedback } from './feedback-rules'
import { Icon } from './art'
import { feedbackReady, proposalHighlight, summarizeFeedback } from './feedback-summary'

const FeedbackContext = createContext<{ records: FeedbackStore; onSave: (field: string, record: FeedbackRecord) => void } | null>(null)
export function FeedbackProvider({ records, onSave, children }: { records: FeedbackStore; onSave: (field: string, record: FeedbackRecord) => void; children: ReactNode }) {
  return <FeedbackContext.Provider value={{ records, onSave }}>{children}</FeedbackContext.Provider>
}
type FeedbackNext = { label: string; onClick: () => void }

function FeedbackResult({ record, next, edited }: { record: FeedbackRecord; next?: FeedbackNext; edited: boolean }) {
  const highlight = proposalHighlight(record)
  const ready = feedbackReady(record)
  return <div className="feedback-result feedback-brief">
    <div role="status">
      {edited && <p className="feedback-highlight">처음 작성하신 글에 대한 피드백입니다.</p>}
      {highlight && <p className="feedback-highlight">{highlight}</p>}
      <h3><Icon name={ready ? 'check' : 'pen'} size={18} />{ready ? '작성 기준을 충족했습니다' : '이렇게 다듬어 보세요'}</h3>
      {ready ? (!edited && next && <p className="feedback-highlight">이 내용을 바탕으로 다음 글쓰기를 이어가세요.</p>) : <ul>{summarizeFeedback(record).map(message => <li key={message}>{message}</li>)}</ul>}
    </div>
    {ready && !edited && next && <button type="button" className="secondary-button" onClick={next.onClick}>{next.label}<Icon name="arrow" size={16} /></button>}
  </div>
}
export function FeedbackPanel({ field, taskId, answer, proposal = '', buttonLabel = '확인하기', next }: { field: string; taskId: string; answer: string; proposal?: string; buttonLabel?: '확인하기' | '평가 받기'; next?: FeedbackNext }) {
  const context = useContext(FeedbackContext)
  if (!context) throw new Error('Feedback provider is missing')
  const { records, onSave } = context
  const [error, setError] = useState({ answer: '', message: '' })
  const task = getAssessmentTask(taskId)!
  const text = answer.trim()
  const current = firstFeedback(records, field)
  const proposalText = proposal.trim().slice(0, MAX_ANSWER_LENGTH)
  const tooLong = text.length > MAX_ANSWER_LENGTH
  const review = () => {
    if (!text || tooLong || current) return
    try { onSave(field, createLocalFeedback(taskId, text, undefined, proposalText)); setError({ answer: text, message: '' }) }
    catch (e) { setError({ answer: text, message: e instanceof Error ? e.message : '글을 확인하지 못했습니다. 다시 시도해 주세요.' }) }
  }
  return <section className={`feedback-panel ${current ? 'has-feedback' : ''}`} aria-label={`${task.title} 글 다듬기`}>
    <div className="feedback-panel-toolbar"><span><Icon name="sprout" size={17} />피드백은 한 번 받을 수 있습니다.</span><button type="button" className="feedback-request-button" aria-label={`${task.title} ${current ? '피드백 완료' : buttonLabel}`} disabled={!text || tooLong || !!current} onClick={review}><Icon name={current ? 'check' : 'search'} size={17} />{current ? '피드백 완료' : buttonLabel}</button></div>
    {!current && tooLong && <p className="feedback-error" role="alert">최대 10,000자까지 확인할 수 있습니다. 작성하신 글은 보관됩니다.</p>}
    {error.answer === text && error.message && <p className="feedback-error" role="alert">{error.message}</p>}
    {current && <FeedbackResult record={current} next={next} edited={current.answer !== text || (current.proposal !== undefined && current.proposal !== proposalText)} />}
  </section>
}

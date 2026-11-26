import type { KeyboardEvent } from 'react'
import { backgroundQuestions } from './content'
import { chooseBackground, confirmBackground } from './background-state'
import type { LearningState } from './storage'
import { Icon } from './art'

function radioKeys(event: KeyboardEvent<HTMLDivElement>) {
  if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return
  const radios = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]')]
  const index = radios.indexOf(document.activeElement as HTMLButtonElement)
  if (index < 0) return
  event.preventDefault()
  const next = (index + (['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : -1) + radios.length) % radios.length
  radios[next].focus(); radios[next].click()
}
export function BackgroundQuestions({ learning, update }: { learning: LearningState; update: (patch: Partial<LearningState>) => void }) {
  return <section className="surface"><span className="activity-label">04 · 가볍게 확인해요</span><h2>낱말의 뜻을 이해했나요?</h2>{backgroundQuestions.map((q, i) => <fieldset className="background-question" key={q.question}><legend>{i + 1}. {q.question}</legend><div className="choices" role="radiogroup" aria-label={q.question} onKeyDown={radioKeys}>{q.choices.map((choice, j) => <button type="button" key={choice} role="radio" aria-checked={learning.background[i] === j} className={`choice ${learning.background[i] === j ? 'selected' : ''}`} onClick={() => update(chooseBackground(learning, i, j))}><span className="radio-dot" />{choice}</button>)}</div><button className="secondary-button background-confirm" aria-label={`배경지식 ${i + 1}번 정답 확인하기`} disabled={learning.background[i] < 0} onClick={() => { const patch = confirmBackground(learning, i); if (patch) update(patch) }}>정답 확인하기<Icon name="check" size={18} /></button>{learning.backgroundChecks[i] >= 0 && <div className={`answer-feedback ${learning.backgroundChecks[i] === q.answer ? 'correct' : 'retry'}`} role="status"><Icon name={learning.backgroundChecks[i] === q.answer ? 'check' : 'bulb'} size={19} /><span>{learning.backgroundChecks[i] === q.answer ? '맞았어요! ' : '다시 살펴봐요. '}{q.explanation}</span></div>}</fieldset>)}</section>
}

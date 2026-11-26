import { questions, questionHints } from './content'
import { confirmQuestion, firstUnchecked, restartQuiz } from './quiz-state'
import type { LearningState } from './storage'
import { Icon } from './art'

const score = (answers: number[]) => answers.filter((a, i) => a === questions[i].answer).length
export function Quiz({ learning, update, finish, openPassage }: { learning: LearningState; update: (patch: Partial<LearningState>) => void; finish: () => void; openPassage: () => void }) {
  const index = learning.question
  const question = questions[index]
  const checked = learning.quizChecked[index] >= 0
  const showHint = !checked && learning.quizHints[index] >= 0
  const allChecked = learning.quizChecked.every(answer => answer >= 0)
  const goQuestion = (next: number) => { update({ question: next }); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  if (learning.quizReview && learning.attempts.length > 0) {
    const attempt = learning.attempts.at(-1)!
    return <div className="lesson-body">
      <section className="quiz-result-banner"><span className="round-icon"><Icon name="star" size={30} /></span><div><span className="eyebrow">한 문제씩 차근차근 해냈어요</span><h2>다섯 문제를 모두 풀었어요!</h2><p>처음에 맞힌 문제 <strong>{score(attempt.answers)} / 5</strong><span>첫 도전 {score(learning.attempts[0].answers)} / 5</span></p></div></section>
      {questions.map((q, i) => <section className="surface answer-review" key={q.question}><div className="section-heading"><span className={`result-chip ${attempt.answers[i] === q.answer ? 'correct' : 'retry'}`}><Icon name={attempt.answers[i] === q.answer ? 'check' : 'bulb'} size={16} />{attempt.answers[i] === q.answer ? '정답이에요' : '함께 살펴봐요'}</span><span className="small-label">문제 {i + 1} · {q.type}</span></div><h3>{q.question}</h3><p>내 답: {attempt.answers[i] + 1}. {q.choices[attempt.answers[i]]}</p>{attempt.answers[i] !== q.answer && <p className="right-answer">정답: {q.answer + 1}. {q.choices[q.answer]}</p>}<div className="explanation"><strong>왜 그럴까요?</strong><p>{q.explanation}</p></div></section>)}
      <div className="lesson-actions"><button className="secondary-button" onClick={() => { update(restartQuiz()); window.scrollTo({ top: 0, behavior: 'smooth' }) }}><Icon name="refresh" size={17} />다시 도전하기</button><button className="primary-button" onClick={finish}>내 생각 쓰러 가기<Icon name="arrow" size={18} /></button></div>
    </div>
  }
  return <div className="lesson-body"><section className="surface quiz-surface">
    <div className="quiz-header"><span className="pill">{question.type}</span><button className="text-button" onClick={openPassage}><Icon name="book" size={17} />지문 보기</button></div>
    <div className="question-dots" aria-label="문항 이동">{questions.map((_, i) => <button key={i} className={`${index === i ? 'current' : ''} ${learning.quizChecked[i] >= 0 ? 'answered' : ''}`} disabled={i > firstUnchecked(learning.quizChecked)} onClick={() => goQuestion(i)} aria-label={`${i + 1}번 문제, ${learning.quizChecked[i] >= 0 ? '확인 완료' : '확인 전'}`} aria-current={index === i ? 'step' : undefined}>{i + 1}</button>)}<span>{learning.quizChecked.filter(a => a >= 0).length}/5 확인</span></div>
    <span className="question-label">문제 {index + 1} / 5</span><h2 className="question-title">{question.question}</h2>
    <div className="choices" role="group" aria-label="문제의 답 선택">{question.choices.map((choice, i) => <button key={choice} type="button" aria-pressed={learning.answers[index] === i} disabled={checked} className={`choice ${learning.answers[index] === i ? 'selected' : ''} ${checked && i === question.answer ? 'checked-correct' : ''}`} onClick={() => { const answers = [...learning.answers]; answers[index] = i; update({ answers }) }}><span className="choice-number">{i + 1}</span><span>{choice}</span>{checked && i === question.answer ? <span className="choice-result-label"><Icon name="check" size={16} />정답</span> : checked && i === learning.quizChecked[index] ? <span className="choice-result-label">내 답</span> : learning.answers[index] === i ? <Icon name="check" size={19} /> : null}</button>)}</div>
    {checked && <div className="question-feedback correct" role="status"><h3><Icon name="check" size={21} />정답이에요!</h3><p>{question.explanation}</p></div>}
    {showHint && <div className="question-feedback retry" role="status"><h3><Icon name="bulb" size={21} />다시 생각해 보세요.</h3><p>{questionHints[index]}</p></div>}
    <div className="quiz-navigation"><button className="secondary-button" disabled={index === 0} onClick={() => goQuestion(index - 1)}><Icon name="back" size={16} />이전</button>{!checked ? <button className="primary-button" disabled={learning.answers[index] < 0} onClick={() => { const patch = confirmQuestion(learning); if (patch) update(patch) }}>정답 확인하기<Icon name="check" size={18} /></button> : index < questions.length - 1 ? <button className="primary-button" onClick={() => goQuestion(index + 1)}>다음 문제<Icon name="arrow" size={18} /></button> : <button className="primary-button" disabled={!allChecked} onClick={() => { update({ quizReview: true }); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>문제 풀이 결과 보기<Icon name="arrow" size={18} /></button>}</div>
  </section><div className="gentle-note"><Icon name="bulb" size={19} /><span>틀려도 괜찮아요. 힌트를 보고 다시 풀어 보세요.</span></div></div>
}


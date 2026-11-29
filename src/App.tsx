import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { chapter, steps, words, paragraphs, questions } from './content'
import { freshState, loadState, STORAGE_KEY } from './storage'
import type { LearningState } from './storage'
import { GardenArt, Icon } from './art'
import { usePwa } from './usePwa'
import { Quiz } from './Quiz'
import { BackgroundQuestions } from './BackgroundQuestions'
import { StudyLockSettings } from './StudyLockSettings'
import { FeedbackPanel, FeedbackProvider } from './FeedbackPanel'
import { firstFeedback } from './feedback-contract'
import type { FeedbackRecord } from './feedback-contract'

type Page = 'home' | 'map' | 'records' | 'learn' | 'result'
type Modal = 'settings' | 'passage' | 'install' | 'delete' | null
const navigation = [{ id: 'home', label: '오늘의 학습', icon: 'home' }, { id: 'map', label: '학습 지도', icon: 'map' }, { id: 'records', label: '나의 기록', icon: 'chart' }] as const
const writingPlanFields = [
  { label: '나의 제안 · 우리 반에서 어떤 일을 해 볼까요?', placeholder: '우리 반에서는…', previewLabel: '제안' },
  { label: '내 생각을 뒷받침 하는 내용은 무엇인가요?', placeholder: '이 방법을 쓰면…', previewLabel: '근거' },
]
const date = (value: string) => new Date(value).toLocaleString('ko-KR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
const score = (answers: number[]) => answers.filter((a, i) => a === questions[i].answer).length
function getPage(): Page {
  const hash = window.location.hash.slice(1)
  return ['home', 'map', 'records', 'learn', 'result'].includes(hash) ? hash as Page : 'home'
}

function ModalBox({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return <dialog ref={ref} onCancel={close} onClick={e => { if (e.target === e.currentTarget) close() }} aria-labelledby="dialog-title">
    <div className="modal-inner"><div className="modal-heading"><h2 id="dialog-title">{title}</h2><button className="icon-button" onClick={close} aria-label="닫기"><Icon name="close" /></button></div>{children}</div>
  </dialog>
}

function App() {
  const [initial] = useState(loadState)
  const [learning, setLearning] = useState(initial.state)
  const [saveError, setSaveError] = useState('')
  const [warning, setWarning] = useState(initial.warning)
  const [saveRetry, setSaveRetry] = useState(0)
  const [page, setPage] = useState<Page>(getPage)
  const [modal, setModal] = useState<Modal>(null)
  const [notice, setNotice] = useState('')
  const [word, setWord] = useState<number | null>(null)
  const [showNotes, setShowNotes] = useState(false)
  const [saved, setSaved] = useState(false)
  const [developerStep, setDeveloperStep] = useState<number | null>(null)
  const pwa = usePwa()
  const done = learning.completed.filter(Boolean).length
  const allDone = done === 4
  const developerMode = developerStep !== null
  const canViewLesson = learning.started || developerMode
  const current = developerStep ?? learning.current
  const backgroundReady = learning.viewed.length >= 4 && learning.backgroundChecked
  const prerequisitesMet = (index: number) => index === 0 || learning.completed[index - 1]
  const stepLocked = (index: number) => !developerMode && !prerequisitesMet(index)
  const heading = useRef<HTMLHeadingElement>(null)
  const update = (patch: Partial<LearningState>) => setLearning(s => ({ ...s, ...patch, savedAt: new Date().toISOString() }))

  /* oxlint-disable react/set-state-in-effect -- Display the outcome of synchronizing external browser storage. */
  useEffect(() => {
    // An unreadable existing record is preserved until the learner chooses to start.
    if (warning) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(learning))
      setSaveError(''); setSaved(true)
    } catch { setSaveError('기기에 저장하지 못했어요. 이 화면을 닫기 전에 다시 시도해 주세요.'); setSaved(false) }
  }, [learning, saveRetry, warning])
  /* oxlint-enable react/set-state-in-effect */
  useEffect(() => {
    const onHash = () => setPage(getPage())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    heading.current?.focus({ preventScroll: true })
  }, [page, current])
  useEffect(() => {
    if (page === 'learn' && !canViewLesson) window.location.hash = 'home'
    if (page === 'result' && !allDone) window.location.hash = 'home'
  }, [page, canViewLesson, allDone])

  const saveFeedback = useCallback((field: string, record: FeedbackRecord) => {
    setLearning(s => firstFeedback(s.feedbackRecords, field) ? s : {
      ...s, feedbackRecords: { ...s.feedbackRecords, [field]: [record] }, savedAt: new Date().toISOString(),
    })
  }, [])
  function submitWriting() {
    const submission = { text: learning.draft.trim(), at: new Date().toISOString() }
    const completed = [...learning.completed]; completed[3] = prerequisitesMet(3)
    update({ started: true, completed, submissions: [...learning.submissions, submission] })
    if (completed[3]) go('result')
    else setNotice('글을 저장했어요. 앞 단계를 마치면 학습 결과를 볼 수 있어요.')
  }
  function openWritingReview() {
    update({ snapshot: learning.snapshot || learning.draft, writingStep: 2 })
  }
  function go(next: Page) { setNotice(''); window.location.hash = next; if (page === next) window.scrollTo({ top: 0, behavior: 'smooth' }) }
  function openStep(index: number) {
    if (stepLocked(index)) { setNotice('앞 단계를 마치면 열려요. 차근차근 함께해요!'); return }
    setWord(null)
    if (developerMode) setDeveloperStep(index)
    else { setWarning(''); update({ started: true, current: index }) }
    go('learn')
  }
  function finish(index: number) {
    const next = Math.min(index + 1, steps.length - 1)
    if (prerequisitesMet(index) && (index !== 0 || backgroundReady)) {
      const completed = [...learning.completed]; completed[index] = true
      update({ started: true, completed, current: next })
    }
    if (developerMode) setDeveloperStep(next)
    setWord(null); setNotice('')
    if (index === 3) go('result')
  }
  function start() {
    if (allDone) go('result')
    else openStep(learning.started ? current : 0)
  }
  function exportWriting() {
    const latest = learning.submissions.at(-1)
    if (!latest) return
    const blob = new Blob([`${chapter.title}\n\n${latest.text}\n\n내가 돌아본 생각\n${learning.reflection}`], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url; a.download = '한뼘_나의_초록_약속.txt'; a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  function reset() {
    try {
      const next = freshState()
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      setLearning(next); setDeveloperStep(null); setWarning(''); setSaveError(''); setWord(null); setShowNotes(false); setModal(null); go('home')
    } catch { setNotice('기록을 지우지 못했어요. 브라우저의 저장 설정을 확인해 주세요.') }
  }
  const passage = <div className={`passage passage-size-${learning.fontSize}`}>{paragraphs.map((text, i) => <div className="paragraph" key={text}><span className="paragraph-number">{i + 1}</span><p>{text}</p></div>)}</div>
  const nav = navigation.map(item => <button key={item.id} onClick={() => go(item.id)} className={`nav-item ${page === item.id || (item.id === 'home' && ['learn', 'result'].includes(page)) ? 'active' : ''}`} aria-current={page === item.id ? 'page' : undefined}><Icon name={item.icon} /><span>{item.label}</span>{item.id === 'home' && <span className="nav-dot" />}</button>)

  return <FeedbackProvider key={learning.started ? "learning" : "new"} records={learning.feedbackRecords} onSave={saveFeedback}><div className="app-shell">
    <aside className="sidebar">
      <button className="brand" onClick={() => go('home')} aria-label="한뼘 홈"><span className="brand-mark"><Icon name="sprout" size={25} /></span><span>한뼘<span className="brand-subtitle">생각이 자라는 문해력</span></span></button>
      <div className="sidebar-label">나의 배움터</div><nav aria-label="주요 메뉴">{nav}</nav>
      <div className="sidebar-bottom"><div className="little-garden"><Icon name="sprout" size={32} /><p>매일 조금씩,<br /><strong>생각도 한 뼘 자라요.</strong></p><span>초등 3·4학년을 위한 읽기</span></div><button className="settings-link" onClick={() => setModal('settings')}><Icon name="settings" size={19} />학습 설정</button></div>
    </aside>
    <div className="main-shell">
      <header className="topbar"><button className="mobile-brand" onClick={() => go('home')}><Icon name="sprout" />한뼘</button><div className="breadcrumb">나의 배움터 <span>/</span> <strong>{page === 'map' ? '학습 지도' : page === 'records' ? '나의 기록' : '오늘의 학습'}</strong></div><div className="topbar-right"><button className="reset-learning-button" onClick={() => { setNotice(''); setModal('delete') }}>학습 초기화</button><span className="level-badge">초등 3·4학년</span><button className="avatar" aria-label="학습 설정 열기" onClick={() => setModal('settings')}><Icon name="sprout" size={23} /></button></div></header>
      <main id="main-content" className={`main-content ${page === 'learn' ? 'learning-layout' : ''}`}>
        {(saveError || warning) && <div className="alert" role="alert"><Icon name="info" /><span>{saveError || warning}</span><button onClick={() => { setWarning(''); setSaveRetry(n => n + 1) }}>{warning ? '새 기록 시작' : '다시 저장'}</button></div>}
        {!pwa.online && <div className="offline-note"><Icon name="cloud" size={18} />인터넷 없이 학습 중이에요. 기록은 이 기기에 저장돼요.</div>}
        {pwa.updateReady && <div className="offline-note">새 버전이 준비됐어요.<button onClick={() => { if (!saveError) pwa.applyUpdate() }} disabled={!!saveError}>저장한 뒤 새로 열기</button></div>}
        {pwa.error && <div className="alert" role="alert">{pwa.error}</div>}

        {page === 'home' && <>
          <div className="welcome-heading"><div><div className="eyebrow"><span className="tiny-sun">✳</span> 오늘도 반가워요!</div><h1 ref={heading} tabIndex={-1}>생각이 자라는 시간,<br className="mobile-only" /> 오늘도 <span>한 뼘.</span></h1><p>읽고, 생각하고, 써 보며 나만의 생각을 키워요.</p></div><div className="date-stamp"><Icon name="book" size={19} /><span>하루 한 챕터<br /><strong>차근차근, 나의 속도로</strong></span></div></div>
          <section className="hero-card" aria-labelledby="chapter-title"><div className="hero-copy"><span className="chapter-tag">CHAPTER 01 <span>생활과 환경</span></span><h2 id="chapter-title">우리 반의<br />작은 <em>초록 약속</em></h2><p>작은 컵 하나가 만드는 변화.<br />우리 반에서 시작할 수 있는 일은 무엇일까요?</p><div className="hero-meta"><span><Icon name="clock" size={16} />약 25분</span><span><Icon name="book" size={16} />4개의 학습 활동</span></div><button className="primary-button" onClick={start}>{allDone ? '완성한 챕터 보기' : learning.started ? '이어서 학습하기' : '첫 챕터 시작하기'}<Icon name="arrow" size={19} /></button><span className="hero-footnote">{learning.started && !allDone ? `${current}. ${steps[current].title}에서 이어가요` : '준비물은 호기심과 나의 생각이면 충분해요'}</span></div><div className="hero-illustration"><span className="illustration-caption">작은 생각이<br /><strong>큰 변화로 자라요</strong></span><GardenArt /><span className="illustration-label"><span />오늘의 생각 씨앗</span></div></section>
          <div className="home-columns"><section className="journey-section"><div className="section-heading"><h2>오늘의 학습 여정 <span>4 STEP</span></h2><button className="text-button" onClick={() => go('map')}>전체 보기<Icon name="chevron" size={15} /></button></div><div className="step-grid">{steps.map((step, i) => <button key={step.title} className={`journey-card step-${i} ${learning.completed[i] ? 'is-done' : ''}`} onClick={() => openStep(i)} aria-disabled={stepLocked(i)}><div className="journey-top"><span className="step-art"><Icon name={step.icon} size={27} /></span><span className="step-index">0{i}</span></div><h3>{step.title}</h3><p>{step.description}</p><div className="journey-bottom"><span>{step.time}</span><span className="step-state">{learning.completed[i] ? <><Icon name="check" size={14} />완료</> : stepLocked(i) ? <Icon name="lock" size={14} /> : <Icon name="arrow" size={16} />}</span></div></button>)}</div><div className="gentle-note"><Icon name="bulb" size={19} /><span>정답보다 중요한 건, <strong>스스로 생각해 보는 거예요.</strong></span></div></section>
          <aside className="growth-card"><div className="growth-top"><span className="eyebrow">나의 작은 성장</span><Icon name="sprout" size={21} /></div><div className="growth-count">{done}<span>/ 4 활동</span></div><div className="progress-track"><span className={`progress-${done}`} /></div><p>{allDone ? '첫 번째 생각 나무가 자랐어요!' : learning.started ? '잘하고 있어요! 한 걸음씩 가 봐요.' : '첫 번째 생각 씨앗을 심어 볼까요?'}</p><div className="growth-divider"/><span className="small-label">오늘 키울 힘</span><div className="skill-tags"><span>내용 이해</span><span>근거 찾기</span><span>생각 표현</span></div></aside></div>
          <footer className="home-footer"><span><Icon name={pwa.offlineReady ? 'cloud' : 'check'} size={15} />{pwa.offlineReady ? '오프라인 학습 준비 완료' : '학습 기록은 이 기기에 보관해요'}</span><button onClick={() => setModal('install')}>홈 화면에 한뼘 추가<Icon name="download" size={15} /></button></footer>
        </>}

        {page === 'map' && <><div className="page-intro"><div className="eyebrow">한 걸음씩 자라는 생각</div><h1 ref={heading} tabIndex={-1}>나의 학습 지도</h1><p>네 가지 활동이 모이면 하나의 챕터가 완성돼요.</p></div><section className="map-chapter"><div className="section-heading"><div><span className="eyebrow">CHAPTER 01 · 생활과 환경</span><h2>{chapter.title}</h2></div><span className="pill">{allDone ? '학습 완료' : learning.started ? '학습 중' : '시작 전'}</span></div><p>{chapter.goal}</p><div className="map-steps">{steps.map((step, i) => <button className={`map-step ${learning.completed[i] ? 'is-done' : ''}`} key={step.title} onClick={() => openStep(i)} aria-disabled={stepLocked(i)}><span className={`map-step-icon step-${i}`}><Icon name={learning.completed[i] ? 'check' : step.icon} size={27} /></span><span><small>STEP 0{i} · {step.time}</small><strong>{step.title}</strong><span>{step.description}</span></span><Icon name={stepLocked(i) ? 'lock' : 'chevron'} size={20} /></button>)}</div></section><div className="coming-next"><Icon name="sprout" size={25} /><div><strong>다음 이야기도 차근차근 준비할게요.</strong><p>지금은 첫 번째 챕터를 끝까지 만나 볼 수 있어요.</p></div></div></>}

        {page === 'records' && <><div className="page-intro"><div className="eyebrow">내가 쌓아 온 배움</div><h1 ref={heading} tabIndex={-1}>나의 기록</h1><p>내 생각이 어떻게 자랐는지 살펴봐요.</p></div><div className="record-stats"><div><Icon name="book" /><strong>{allDone ? 1 : 0}<small>챕터</small></strong><span>끝까지 읽고 썼어요</span></div><div><Icon name="check" /><strong>{done}<small>활동</small></strong><span>차근차근 해냈어요</span></div><div><Icon name="pen" /><strong>{learning.submissions.length}<small>편</small></strong><span>생각을 글로 남겼어요</span></div></div>{!learning.started ? <section className="empty-state"><Icon name="sprout" size={48} /><h2>아직은 작은 씨앗이에요.</h2><p>첫 챕터를 시작하면 여기에 배움이 쌓여요.</p><button className="primary-button" onClick={start}>첫 학습 시작하기<Icon name="arrow" /></button></section> : <><section className="surface"><div className="section-heading"><h2>{chapter.title}</h2><span className="pill">{done}/4 완료</span></div><div className="mini-steps">{steps.map((s, i) => <span key={s.title} className={learning.completed[i] ? 'complete' : ''}><Icon name={learning.completed[i] ? 'check' : s.icon} size={16} />{s.short}</span>)}</div><button className="secondary-button" onClick={start}>{allDone ? '학습 결과 보기' : '이어서 학습하기'}<Icon name="arrow" size={18} /></button></section>{learning.attempts.length > 0 && <section className="surface"><h2>문제 풀이 기록</h2><div className="attempt-list">{learning.attempts.map((a, i) => <div key={`${a.at}-${i}`}><span>{i === 0 ? '첫 도전' : `${i}번째 재도전`}<small>{date(a.at)}</small></span><strong>{score(a.answers)} / 5</strong></div>)}</div></section>}{learning.submissions.length > 0 && <section className="surface"><div className="section-heading"><h2>내가 쓴 글</h2><button className="text-button" onClick={exportWriting}>최신 글 저장<Icon name="download" size={16} /></button></div>{learning.submissions.toReversed().map((s, i) => <details className="submission" key={`${s.at}-${i}`} open={i === 0}><summary>{learning.submissions.length - i}번째 제출 · {date(s.at)}</summary><p className="preserve-text">{s.text}</p><FeedbackPanel field="writing" taskId="writing" answer={s.text} buttonLabel="평가 받기" /></details>)}</section>}</> }<p className="privacy-note">기록은 현재 기기와 브라우저에 저장돼요. 브라우저 데이터를 지우면 기록도 사라져요.</p></>}

        {page === 'learn' && canViewLesson && <>
          <div className="learning-top"><button className="text-button" onClick={() => go('home')}><Icon name="back" size={18} />배움터로</button><span className="save-status" role="status"><Icon name={saved ? 'cloud' : 'info'} size={16} />{saveError ? '저장 확인 필요' : saved ? '기기에 저장됨' : '저장 중'}</span></div>
          <div className="learning-progress" aria-label="챕터 진행 단계">{steps.map((s, i) => <button key={s.title} className={`${current === i ? 'current' : ''} ${learning.completed[i] ? 'complete' : ''}`} onClick={() => openStep(i)} aria-current={current === i ? 'step' : undefined} aria-disabled={stepLocked(i)}><span>{learning.completed[i] ? <Icon name="check" size={15} /> : i}</span><strong>{s.short}</strong></button>)}</div>
          <div className="lesson-heading"><span className="eyebrow">CHAPTER 01 <span className="heading-dot">·</span> STEP 0{current}</span><h1 ref={heading} tabIndex={-1}>{steps[current].title}</h1><p>{['글을 만나기 전, 생각의 씨앗을 심어 볼까요?', '서두르지 않아도 괜찮아요. 한 문단씩 읽어 봐요.', '답을 찾았다면, 그렇게 생각한 이유도 찾아봐요.', '이제 여러분의 생각을 들려줄 차례예요.'][current]}</p></div>

          {current === 0 && <div className="lesson-body">
            <section className="surface thought-card"><span className="activity-label">01 · 먼저 생각해요</span><h2>한 번 쓰고 버리기, 아까웠던 적 있나요?</h2><p>생일 파티가 끝난 뒤 쓰레기통에 종이컵이 가득해요.<br />이런 물건을 덜 버리려면 어떻게 하면 좋을까요?</p><label htmlFor="thought">떠오르는 생각을 자유롭게 적어 봐요 <span className="optional">선택</span></label><textarea id="thought" placeholder="나는 이렇게 생각해요…" value={learning.thought} onChange={e => update({ thought: e.target.value })} rows={3} /><span className="input-hint">정답은 없어요. 글을 쓴 뒤 처음 생각과 비교해 볼 거예요.</span><FeedbackPanel field="thought" taskId="thought" answer={learning.thought} /></section>
            <section className="surface"><div className="section-heading"><div><span className="activity-label">02 · 낱말 씨앗</span><h2>네 가지 낱말을 만나 봐요</h2></div><span className="pill">{learning.viewed.length}/4</span></div><p>카드를 누르면 뜻과 예문을 볼 수 있어요.</p><div className="word-grid">{words.map((w, i) => <button className={`word-card ${learning.viewed.includes(i) ? 'viewed' : ''}`} key={w.word} onClick={() => { setWord(word === i ? null : i); if (!learning.viewed.includes(i)) update({ viewed: [...learning.viewed, i] }) }} aria-expanded={word === i}><Icon name={w.icon} size={26} /><strong>{w.word}</strong><span>{learning.viewed.includes(i) ? '다시 살펴보기' : '뜻 알아보기'}<Icon name="chevron" size={13} /></span>{learning.viewed.includes(i) && <span className="word-check"><Icon name="check" size={12} /></span>}</button>)}</div>{word !== null && <div className="word-definition" role="status"><strong>{words[word].word}</strong><p>{words[word].meaning}</p><span>{words[word].example}</span></div>}</section>
            <section className="surface"><span className="activity-label">03 · 알아 두면 좋아요</span><h2>물건의 다음 쓰임을 생각해요</h2><div className="concept-grid"><div><span className="concept-number">1</span><h3>한 번 쓰는 물건도 있어요</h3><p>일회용품은 쓰기 편리하지만, 쓴 뒤에는 쓰레기가 돼요. 언제 꼭 필요한지 생각해 볼 수 있어요.</p></div><div><span className="concept-number">2</span><h3>다시 쓰려면 준비가 필요해요</h3><p>여러 번 쓰는 물건은 깨끗하게 관리해야 해요. 쓰고 난 뒤 어디에 두고 어떻게 씻을지도 생각해 봐요.</p></div></div></section>
            <BackgroundQuestions learning={learning} update={update} />
            <div className="lesson-actions"><p>{developerMode && !backgroundReady ? '개발자 모드에서 바로 다음 단계로 갈 수 있어요.' : learning.viewed.length < 4 ? '낱말 카드 4개를 모두 열어 보세요.' : !learning.backgroundChecked ? '1번과 2번의 ‘정답 확인하기’를 각각 눌러 주세요.' : '준비됐어요! 이제 글을 만나러 가요.'}</p><button className="primary-button" disabled={!developerMode && !backgroundReady} onClick={() => finish(0)}>지문 읽으러 가기<Icon name="arrow" size={19} /></button></div>
          </div>}

          {current === 1 && <div className="lesson-body"><div className="reading-goal"><Icon name="search" size={24} /><div><strong>오늘의 읽기 목표</strong><p>친구들이 제안한 방법과 그 이유를 찾아보세요.</p></div></div><section className="surface reading-surface"><div className="reading-toolbar"><span className="pill">설명하는 글 · 5문단</span><div className="font-controls"><span>글자 크기</span><button aria-label="글자 작게" disabled={learning.fontSize === 18} onClick={() => update({ fontSize: learning.fontSize - 2 })}>가−</button><button aria-label="글자 크게" disabled={learning.fontSize === 22} onClick={() => update({ fontSize: learning.fontSize + 2 })}>가+</button></div></div><h2 className="passage-title">{chapter.title}</h2><div className="passage-byline">한뼘 창작 지문 · 초등 3·4학년</div>{passage}<div className="reading-words"><strong>낱말 도움</strong>{words.map((w, i) => <button key={w.word} onClick={() => setWord(word === i ? null : i)} aria-expanded={word === i}>{w.word}</button>)}</div>{word !== null && <div className="word-definition" role="status"><strong>{words[word].word}</strong><p>{words[word].meaning}</p><span>{words[word].example}</span></div>}</section><section className="surface"><button className="expand-button" onClick={() => setShowNotes(!showNotes)} aria-expanded={showNotes}><span><Icon name="pen" />문단마다 한 줄 메모 <small>선택 활동</small></span><span>{showNotes ? '접기 −' : '펼치기 +'}</span></button>{showNotes && <div className="notes-list"><p>각 문단에서 가장 중요하다고 생각한 내용을 내 말로 적어 봐요.</p>{paragraphs.map((_, i) => <div className="note-field" key={i}><label>한 줄 메모 {i + 1}<textarea value={learning.notes[i]} rows={2} placeholder="이 문단은 어떤 내용을 말하나요?" onChange={e => { const notes = [...learning.notes]; notes[i] = e.target.value; update({ notes }) }} /></label><FeedbackPanel field={`note:${i}`} taskId={`note:${i}`} answer={learning.notes[i]} /></div>)}</div>}</section><div className="lesson-actions"><p>다 읽었나요? 문제를 풀면서 글을 다시 볼 수 있어요.</p><button className="primary-button" onClick={() => finish(1)}>읽기 완료, 문제 풀기<Icon name="arrow" size={19} /></button></div></div>}

          {current === 2 && <Quiz learning={learning} update={update} finish={() => finish(2)} openPassage={() => setModal('passage')} />}

          {current === 3 && <div className="lesson-body"><section className="writing-prompt"><span className="activity-label">오늘의 쓰기 과제 · 제안하는 글</span><h2>우리 반에서 일회용품을 줄이려면?</h2><p>반 친구들에게 실천 방법 하나를 제안해 보세요.<br /><strong>지문 속 근거</strong>와 <strong>그 방법이 도움이 되는 이유</strong>를 함께 써요.</p><div className="prompt-footer"><span>5~8문장을 목표로, 분량은 자유롭게</span><button className="text-button" onClick={() => setModal('passage')}><Icon name="book" size={16} />지문 보기</button></div></section><div className="writing-tabs" aria-label="글쓰기 순서">{['생각 모으기', '초안 쓰기', '확인하고 제출'].map((text, i) => <button key={text} className={learning.writingStep === i ? 'active' : ''} onClick={() => { if (i === 2 && !learning.draft.trim()) { setNotice('먼저 나의 생각을 초안에 적어 주세요.'); return } update({ writingStep: i, ...(i === 2 && !learning.snapshot ? { snapshot: learning.draft } : {}) }); setNotice('') }}><span>{i + 1}</span>{text}</button>)}</div>
            {learning.writingStep === 0 && <section className="surface"><h2>생각을 두 칸에 모아 봐요</h2><p>짧은 낱말로 적어도 좋아요. 이 메모를 보면서 글을 쓸 거예요.</p>{writingPlanFields.map(({ label, placeholder }, i) => <div className="plan-field" key={label}><label className="plan-label"><span className="plan-number">{i + 1}</span>{label}<textarea id={`writing-plan-${i}`} rows={3} value={learning.plan[i]} placeholder={placeholder} onChange={e => { const plan = [...learning.plan]; plan[i] = e.target.value; update({ plan }) }} /></label><FeedbackPanel field={`plan:${i}`} taskId={`plan:${i}`} answer={learning.plan[i]} proposal={i === 1 ? learning.plan[0] : undefined} next={i === 0 ? { label: '2번 질문으로 이동', onClick: () => document.getElementById('writing-plan-1')?.focus() } : { label: '초안 쓰기로 이동', onClick: () => update({ writingStep: 1 }) }} /></div>)}<div className="inner-actions"><button className="primary-button" onClick={() => update({ writingStep: 1 })}>이제 글로 이어 보기<Icon name="arrow" size={18} /></button></div></section>}
            {learning.writingStep === 1 && <section className="surface"><div className="section-heading"><h2>나만의 글을 써요</h2><span className="pill">{Array.from(learning.draft).length}자</span></div><details className="plan-preview"><summary>내가 모은 생각 보기</summary>{writingPlanFields.map(({ previewLabel }, i) => <p key={previewLabel}><strong>{previewLabel}</strong> {learning.plan[i] || '아직 적은 메모가 없어요.'}</p>)}</details><label className="sr-only" htmlFor="draft">나의 초안</label><textarea id="draft" className="writing-editor" rows={12} value={learning.draft} placeholder={'우리 반 친구들에게 들려줄 글을 써 보세요.\n\n나는 우리 반에서…'} onChange={e => update({ draft: e.target.value })} /><FeedbackPanel field="writing" taskId="writing" answer={learning.draft} next={{ label: '확인하고 제출 단계로 이동', onClick: openWritingReview }} /><div className="editor-footer"><span><Icon name="cloud" size={15} />{saveError ? '저장 확인 필요' : '입력한 글은 자동으로 저장돼요'}</span><button className="text-button" onClick={() => { setSaveRetry(n => n + 1); setNotice('저장을 다시 요청했어요. 위의 저장 상태를 확인해 주세요.') }}>임시 저장</button></div><div className="inner-actions"><button className="secondary-button" onClick={() => update({ writingStep: 0 })}>생각 정리로</button><button className="primary-button" disabled={!learning.draft.trim()} onClick={openWritingReview}>글 완성하러 가기<Icon name="arrow" size={18} /></button></div></section>}
            {learning.writingStep === 2 && <><section className="surface"><div className="section-heading"><h2>다듬고, 내 글 완성하기</h2><span className="pill">{Array.from(learning.draft).length}자</span></div><label className="sr-only" htmlFor="final-draft">다듬은 나의 글</label><textarea id="final-draft" className="writing-editor" rows={10} value={learning.draft} onChange={e => update({ draft: e.target.value })} /><FeedbackPanel field="writing" taskId="writing" answer={learning.draft} /><details className="plan-preview"><summary>처음 쓴 초안과 비교하기</summary><p className="preserve-text">{learning.snapshot}</p></details><p className="input-hint">받으신 피드백을 참고해 글을 다듬은 뒤 제출해 주세요. 글의 분량은 자유롭습니다.</p><div className="inner-actions"><button className="secondary-button" onClick={() => update({ writingStep: 1 })}>초안 화면으로</button><button className="primary-button" disabled={!learning.draft.trim()} onClick={submitWriting}>내 글 제출하기<Icon name="check" size={18} /></button></div></section></>}
          </div>}
        </>}

        {page === 'result' && allDone && <div className="result-page"><div className="result-celebration"><div className="result-medal"><Icon name="sprout" size={44} /></div><span className="eyebrow">CHAPTER 01 COMPLETE</span><h1 ref={heading} tabIndex={-1}>생각이 한 뼘 자랐어요!</h1><p>읽고, 생각하고, 나만의 글까지.<br />작은 초록 약속을 끝까지 완성했어요.</p><div className="result-badges">{steps.map(s => <span key={s.title}><Icon name="check" size={15} />{s.short}</span>)}</div></div><section className="surface"><div className="section-heading"><h2>오늘의 배움</h2><span className="pill">네 가지 활동 완료</span></div><div className="result-overview"><div><span>처음 맞힌 문제</span><strong>{score(learning.attempts[0]?.answers || [])}<small>/ 5</small></strong></div><div><span>가장 최근 도전</span><strong>{score(learning.attempts.at(-1)?.answers || [])}<small>/ 5</small></strong></div><div><span>나만의 글</span><strong>{Array.from(learning.submissions.at(-1)?.text || '').length}<small>자</small></strong></div></div><p className="input-hint">‘평가 받기’를 눌러 내가 쓴 글의 좋은 점과 보완할 부분을 확인해 보세요.</p></section><section className="surface"><div className="section-heading"><h2>내가 완성한 초록 약속</h2><button className="text-button" onClick={exportWriting}>글 저장<Icon name="download" size={16} /></button></div><div className="finished-writing preserve-text">{learning.submissions.at(-1)?.text}</div>{learning.submissions.at(-1) && <FeedbackPanel field="writing" taskId="writing" answer={learning.submissions.at(-1)!.text} buttonLabel="평가 받기" />}<button className="secondary-button" onClick={() => { update({ current: 3, writingStep: 2 }); go('learn') }}>글 다시 다듬기<Icon name="pen" size={17} /></button></section><section className="surface"><h2>처음 생각과 비교해 볼까요?</h2><div className="first-thought"><span>읽기 전 나의 생각</span><p>{learning.thought || '처음에는 생각을 적지 않았어요. 지금 떠오르는 생각을 남겨 봐요.'}</p></div><label htmlFor="reflection">읽고 쓴 뒤, 새롭게 알게 되거나 달라진 생각 <span className="optional">선택</span></label><textarea id="reflection" rows={3} value={learning.reflection} onChange={e => update({ reflection: e.target.value })} placeholder="처음에는… 지금은…" /><span className="input-hint">돌아본 생각도 자동으로 저장돼요.</span><FeedbackPanel field="reflection" taskId="reflection" answer={learning.reflection} /></section><div className="lesson-actions"><button className="secondary-button" onClick={() => go('records')}>나의 기록 보기</button><button className="primary-button" onClick={() => go('home')}>배움터로 돌아가기<Icon name="home" size={18} /></button></div></div>}
        {notice && <div className="notice" role="status"><Icon name="info" size={19} /><span>{notice}</span><button aria-label="안내 닫기" onClick={() => setNotice('')}><Icon name="close" size={16} /></button></div>}
      </main>
      <nav className="mobile-navigation" aria-label="모바일 주요 메뉴">{nav}</nav>
    </div>

    {modal === 'passage' && <ModalBox title={chapter.title} close={() => setModal(null)}><p className="input-hint">문단 번호를 보며 내 생각의 근거를 찾아보세요.</p>{passage}</ModalBox>}
    {modal === 'settings' && <ModalBox title="학습 설정" close={() => setModal(null)}><div className="settings-section"><h3>개발자 모드</h3><p>문제를 풀지 않아도 네 학습 단계 사이를 자유롭게 이동할 수 있어요.</p><button type="button" className="secondary-button" aria-label="개발자 모드" aria-pressed={developerMode} onClick={() => { setWord(null); setDeveloperStep(developerMode ? null : learning.current) }}>{developerMode ? '켜짐' : '꺼짐'}</button></div><StudyLockSettings /><div className="settings-section"><h3>나에게 편한 글자 크기</h3><p>지문 읽기와 지문 보기 창에 적용돼요.</p><div className="size-options">{[18, 20, 22].map((n, i) => <button className={learning.fontSize === n ? 'selected' : ''} key={n} onClick={() => update({ fontSize: n })} aria-pressed={learning.fontSize === n}>{['기본', '크게', '더 크게'][i]}</button>)}</div></div><div className="settings-section"><h3>앱처럼 편하게 사용하기</h3><p>{pwa.offlineReady ? '이 챕터는 인터넷 없이도 학습할 수 있어요.' : '설치와 오프라인 사용은 배포용 실행 화면에서 지원돼요.'}</p><button className="secondary-button" onClick={() => setModal('install')}><Icon name="download" size={18} />홈 화면에 추가하기</button></div><div className="settings-section"><h3>학습 기록 관리</h3><p>기록은 이 기기에만 보관해요. 기기를 바꾸거나 브라우저 데이터를 지우면 기록이 사라져요.</p><button className="danger-link" onClick={() => setModal('delete')}>학습 초기화</button></div></ModalBox>}
    {modal === 'install' && <ModalBox title="한뼘을 홈 화면에 추가해요" close={() => setModal(null)}><div className="install-art"><span className="brand-mark"><Icon name="sprout" size={36} /></span></div>{pwa.installed ? <p>이미 앱으로 사용하고 있어요. 홈 화면에서 한뼘을 열어 주세요.</p> : <><p>안드로이드 Chrome에서 앱을 설치하면 홈 화면에서 바로 열 수 있어요.</p>{pwa.installable ? <button className="primary-button full-width" onClick={pwa.install}><Icon name="download" size={19} />한뼘 설치하기</button> : <ol className="install-instructions"><li>Chrome 오른쪽 위의 <strong>메뉴 ⋮</strong>를 열어요.</li><li><strong>홈 화면에 추가</strong> 또는 <strong>앱 설치</strong>를 눌러요.</li><li>추가한 한뼘 아이콘을 눌러 학습해요.</li></ol>}<p className="input-hint">설치 메뉴가 보이지 않으면 HTTPS로 제공되는 배포용 화면인지 확인해 주세요.</p></>}<div className="offline-note"><Icon name="cloud" size={19} />{pwa.offlineReady ? '이 챕터의 오프라인 학습 준비가 끝났어요.' : '온라인에서 챕터 저장이 끝난 뒤 오프라인으로 이용할 수 있어요.'}</div></ModalBox>}
    {modal === 'delete' && <ModalBox title="학습을 초기화할까요?" close={() => setModal(null)}><p>진행 상황, 답안, 메모, 작성한 글과 피드백이 모두 지워지고 처음부터 시작해요. 지운 기록은 되돌릴 수 없어요.</p><p>필요한 글은 먼저 ‘나의 기록’에서 저장해 주세요.</p><div className="inner-actions"><button className="secondary-button" onClick={() => setModal(null)}>취소</button><button className="danger-button" onClick={reset}>학습 초기화</button></div>{notice && <p role="alert">{notice}</p>}</ModalBox>}
  </div></FeedbackProvider>
}

export default App

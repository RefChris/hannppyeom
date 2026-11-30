import { useEffect, useState } from 'react'
import { backgroundLesson as content } from './content'
import { nativeStudyLock } from './native'

export function StudyLockSettings() {
  const [preview, setPreview] = useState(false)
  const [slide, setSlide] = useState(0)
  const native = nativeStudyLock()
  const [automatic, setAutomatic] = useState(false)
  useEffect(() => {
    if (!native?.isAutoStudyLockEnabled) return
    const refresh = () => setAutomatic(native.isAutoStudyLockEnabled())
    refresh()
    const timer = window.setInterval(refresh, 1500)
    return () => window.clearInterval(timer)
  }, [native])
  const close = () => { setPreview(false); setSlide(0) }
  return <div className="settings-section"><h3>읽고 여는 학습 잠금화면</h3><p>재활용의 뜻과 핵심 낱말을 읽고 밀어서 닫아요.</p>
    <button className="secondary-button" onClick={() => { if (native) native.openStudyLock(); else setPreview(true) }}>학습 잠금화면 체험</button>
    {native?.enableAutoStudyLock && <div className="study-lock-actions"><p role="status">잠금화면 자동 표시: {automatic ? '켜짐' : '꺼짐'}</p><button className="secondary-button" onClick={() => automatic ? native.disableAutoStudyLock() : native.enableAutoStudyLock()}>{automatic ? '자동 표시 끄기' : '잠금화면 자동 표시 켜기'}</button><p className="input-hint">‘다른 앱 위에 표시’를 허용한 뒤 돌아오세요. 휴대폰을 잠갔다 켜면 학습 화면이 나타나요. PIN·지문 잠금은 유지돼요.</p><p className="input-hint">휴대폰 재시작·강제 종료 후에는 앱을 다시 열어 주세요. 자동 표시가 멈추면 삼성 설정에서 한뼘의 배터리를 ‘제한 없음’으로 설정해 주세요.</p></div>}
    {native ? <div className="study-lock-actions"><button className="text-button" onClick={() => native.enableStudyNotification()}>잠금화면 알림 켜기</button><button className="text-button" onClick={() => native.disableStudyNotification()}>알림 끄기</button><p className="input-hint">알림을 누르면 학습 화면이 열려요. 원래 PIN·지문 잠금은 그대로 유지돼요.</p></div> : <p className="input-hint">휴대폰 잠금화면 위에 표시는 안드로이드 앱에서 지원해요. 여기서는 화면을 미리 볼 수 있어요.</p>}
    {preview && <section className="study-lock-preview" aria-label="학습 잠금화면 미리보기"><div className="study-lock-definition"><h3>{content.title}</h3><p>{content.definition}</p><p className="study-lock-example">예를 들어, {content.example}</p></div><h4>{content.glossaryTitle}</h4><dl className="background-glossary">{content.words.map(({ word, meaning }) => <div key={word}><dt>{word}</dt><dd>{meaning}</dd></div>)}</dl><label htmlFor="study-unlock">오른쪽 끝까지 밀어서 닫기</label><input id="study-unlock" type="range" min="0" max="100" value={slide} onChange={e => { const value = Number(e.target.value); setSlide(value); if (value === 100) close() }} onPointerUp={() => setSlide(0)} /><button className="text-button" onClick={close}>미리보기 닫기</button></section>}
  </div>
}

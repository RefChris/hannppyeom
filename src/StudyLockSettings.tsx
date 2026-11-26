import { useState } from 'react'
import content from './study-lock-content.json'
import { nativeStudyLock } from './native'

export function StudyLockSettings() {
  const [preview, setPreview] = useState(false)
  const [slide, setSlide] = useState(0)
  const native = nativeStudyLock()
  const close = () => { setPreview(false); setSlide(0) }
  return <div className="settings-section"><h3>읽고 여는 학습 잠금화면</h3><p>짧은 글을 읽고 밀어서 닫아요.</p>
    <button className="secondary-button" onClick={() => { if (native) native.openStudyLock(); else setPreview(true) }}>학습 잠금화면 체험</button>
    {native ? <div className="study-lock-actions"><button className="text-button" onClick={() => native.enableStudyNotification()}>잠금화면 알림 켜기</button><button className="text-button" onClick={() => native.disableStudyNotification()}>알림 끄기</button><p className="input-hint">알림을 누르면 학습 화면이 열려요. 원래 PIN·지문 잠금은 그대로 유지돼요.</p></div> : <p className="input-hint">휴대폰 잠금화면 위에 표시는 안드로이드 앱에서 지원해요. 여기서는 화면을 미리 볼 수 있어요.</p>}
    {preview && <section className="study-lock-preview" aria-label="학습 잠금화면 미리보기"><span className="eyebrow">잠깐, 한 뼘 읽기</span><h3>{content.title}</h3><p>{content.passage}</p><p className="study-lock-prompt">{content.prompt}</p><label htmlFor="study-unlock">오른쪽 끝까지 밀어서 닫기</label><input id="study-unlock" type="range" min="0" max="100" value={slide} onChange={e => { const value = Number(e.target.value); setSlide(value); if (value === 100) close() }} onPointerUp={() => setSlide(0)} /><button className="text-button" onClick={close}>미리보기 닫기</button></section>}
  </div>
}

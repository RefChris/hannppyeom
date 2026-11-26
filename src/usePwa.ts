import { useEffect, useRef, useState } from 'react'
type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
export function usePwa() {
  const [online, setOnline] = useState(navigator.onLine)
  const [offlineReady, setOfflineReady] = useState(false)
  const [updateReady, setUpdateReady] = useState(false)
  const [installed, setInstalled] = useState(window.matchMedia('(display-mode: standalone)').matches)
  const [installable, setInstallable] = useState(false)
  const [error, setError] = useState('')
  const promptRef = useRef<InstallPrompt | null>(null)
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null)
  useEffect(() => {
    const onNetwork = () => setOnline(navigator.onLine)
    const onInstallPrompt = (e: Event) => { e.preventDefault(); promptRef.current = e as InstallPrompt; setInstallable(true) }
    const onInstalled = () => { setInstalled(true); setInstallable(false) }
    window.addEventListener('online', onNetwork); window.addEventListener('offline', onNetwork)
    window.addEventListener('beforeinstallprompt', onInstallPrompt); window.addEventListener('appinstalled', onInstalled)
    if (import.meta.env.PROD && !window.Hannppyeom && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).then(reg => {
        registrationRef.current = reg
        if (reg.waiting) setUpdateReady(true)
        const trackInstall = (worker: ServiceWorker | null) => {
          if (!worker) return
          worker?.addEventListener('statechange', () => {
            if (worker.state === 'installed') {
              if (navigator.serviceWorker.controller) setUpdateReady(true)
              else setOfflineReady(true)
            }
          })
        }
        trackInstall(reg.installing)
        reg.addEventListener('updatefound', () => trackInstall(reg.installing))
        navigator.serviceWorker.ready.then(ready => setOfflineReady(!!ready.active))
      }).catch(() => setError('오프라인 학습을 준비하지 못했어요. 인터넷 연결을 확인한 뒤 새로고침해 주세요.'))
    }
    return () => {
      window.removeEventListener('online', onNetwork); window.removeEventListener('offline', onNetwork)
      window.removeEventListener('beforeinstallprompt', onInstallPrompt); window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])
  async function install() {
    const event = promptRef.current
    if (!event) return
    try { await event.prompt(); await event.userChoice } catch { setError('설치 창을 열지 못했어요. Chrome 메뉴에서 홈 화면에 추가해 주세요.') }
    promptRef.current = null; setInstallable(false)
  }
  function applyUpdate() {
    const waiting = registrationRef.current?.waiting
    if (!waiting) return
    navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true })
    waiting.postMessage({ type: 'SKIP_WAITING' })
  }
  return { online, offlineReady, updateReady, installed, installable, install, applyUpdate, error }
}

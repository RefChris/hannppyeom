import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'

function offlineChapter(): Plugin {
  return {
    name: 'offline-chapter', apply: 'build',
    generateBundle(_, bundle) {
      const assets = ['/', '/index.html', '/manifest.webmanifest', '/icon.svg', '/icon-192.png', '/icon-512.png', '/icon-maskable.png', ...Object.keys(bundle).filter(name => !name.endsWith('.map')).map(name => `/${name}`)]
      const version = `hanppyeom-${Date.now()}-${Object.keys(bundle).join('-')}`
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: `
const CACHE = ${JSON.stringify(version)};
const ASSETS = ${JSON.stringify(assets)};
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)));
});
self.addEventListener('activate', event => {
  // Keep old assets available to tabs that have not updated yet.
  event.waitUntil(self.clients.claim());
});
self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;
  if (event.request.mode === 'navigate') {
    if (!['/', '/index.html'].includes(url.pathname)) return;
    event.respondWith((async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      try {
        const response = await fetch(event.request, { signal: controller.signal });
        if (response.ok) {
          // Do not serve a newer HTML document from an older worker: its assets
          // may not yet be available offline. Update through the waiting worker.
          return response;
        }
      } catch { /* Offline or timed out: use the installed chapter. */ }
      finally { clearTimeout(timeout); }
      try {
        const cached = await (await caches.open(CACHE)).match('/index.html', { ignoreVary: true });
        if (cached) return cached;
      } catch { /* A failed cache must not reject the navigation promise. */ }
      return new Response('<!doctype html><html lang="ko"><meta charset="utf-8"><title>한뼘 연결 확인</title><h1>연결을 확인해 주세요.</h1><p>인터넷에 연결한 뒤 다시 열어 주세요. 학습 기록은 그대로 보관돼요.</p><a href="/">다시 열기</a></html>', { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'" } });
    })());
    return;
  }
  if (!ASSETS.includes(url.pathname)) return;
  event.respondWith((async () => {
    try {
      const cached = await (await caches.open(CACHE)).match(event.request, { ignoreVary: true }) || await caches.match(event.request, { ignoreVary: true });
      if (cached) return cached;
    } catch { /* Keep network loading usable when CacheStorage fails. */ }
    return fetch(event.request);
  })());
});
` })
    },
  }
}
export default defineConfig({ plugins: [react(), offlineChapter()], server: { host: '0.0.0.0' }, preview: { host: '0.0.0.0' } })

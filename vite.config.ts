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
    event.respondWith(caches.open(CACHE).then(cache => cache.match('/index.html', { ignoreVary: true })).then(cached => cached || fetch(event.request)));
    return;
  }
  event.respondWith(caches.open(CACHE).then(cache => cache.match(event.request, { ignoreVary: true })).then(cached => cached || caches.match(event.request, { ignoreVary: true })).then(cached => cached || fetch(event.request)));
});
` })
    },
  }
}
export default defineConfig({ plugins: [react(), offlineChapter()], server: { host: '0.0.0.0' }, preview: { host: '0.0.0.0' } })

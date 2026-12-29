/* sw.js — keeps Quill openable offline and serves library images.
 *
 * The app files are cached at install (the build writes their list into PRECACHE), so the
 * home-screen app opens in airplane mode. Requests under __vfs/ are images from the library,
 * which lives in the page's memory: the worker asks that page for the bytes. */
const VERSION = "18f0014b07f0"
const PRECACHE = ["./","agendas.js","aicontext.js","app/agendas-card.js","app/ai.js","app/app.js","app/assets/quill-icon.png","app/authorhq-numbers.js","app/authorhq.js","app/board.js","app/bridgebuilder.js","app/casebuilder.js","app/chapter.js","app/chat-markdown.js","app/concept-art.js","app/context-drawer.js","app/copy-text.js","app/craft.js","app/dnd.js","app/draft-ai.js","app/editor.bundle.js","app/editor.js","app/escape.js","app/fonts/Figtree-latin-ext.woff2","app/fonts/Figtree-latin.woff2","app/fonts/GFSBaskerville.otf","app/fonts/LiberationMono-Italic.ttf","app/fonts/LiberationMono-Regular.ttf","app/fonts/LiberationSans-Bold.ttf","app/fonts/LiberationSans-BoldItalic.ttf","app/fonts/LiberationSans-Italic.ttf","app/fonts/LiberationSans-Regular.ttf","app/fonts/Literata-latin-ext-italic.woff2","app/fonts/Literata-latin-ext-normal.woff2","app/fonts/Literata-latin-italic.woff2","app/fonts/Literata-latin-normal.woff2","app/fonts/Lora-Italic-Variable.ttf","app/fonts/Lora-Variable.ttf","app/fonts/Poppins-Italic.ttf","app/fonts/Poppins-Light.ttf","app/fonts/Poppins-LightItalic.ttf","app/fonts/Poppins-Medium.ttf","app/fonts/Poppins-Regular.ttf","app/fonts/Poppins-SemiBold.ttf","app/fonts/SchibstedGrotesk-latin-ext.woff2","app/fonts/SchibstedGrotesk-latin.woff2","app/fonts/SourceSerif4-latin-ext-italic.woff2","app/fonts/SourceSerif4-latin-ext-normal.woff2","app/fonts/SourceSerif4-latin-italic.woff2","app/fonts/SourceSerif4-latin-normal.woff2","app/fonts/readme.md","app/freewrite.js","app/help.js","app/icons.js","app/idea-ai.js","app/idea-art.js","app/ideas.js","app/index.html","app/landing.js","app/looks.css","app/looks.js","app/manuscript-docx.js","app/merge-review.js","app/models.js","app/pages.css","app/passage-move.js","app/phone.css","app/photo-crop.js","app/quill-web.js","app/read-draft.js","app/recovery-diff.js","app/revisions.js","app/scene-ai.js","app/scenebuilder.js","app/scraps.js","app/settings.js","app/sprint.js","app/story-date.js","app/structurebuilder.js","app/style.css","app/stylelab-reader.js","app/stylelab-study.js","app/stylelab-whatif.js","app/stylelab.js","app/threadspanel.js","app/tiles.css","app/toolbar.js","app/tree.js","app/ui.css","app/versions.js","app/web.css","app/xlsx-read.js","app/year-review.css","app/year-review.js","author-sales.js","author.js","bridge.js","case.js","craft.js","data/thesaurus.json","icons/apple-touch-icon.png","icons/icon-192.png","icons/icon-512.png","idea-board.js","index.html","manifest.webmanifest","release-notes.js","revisions.js","story-ai.js","structure.js","study.js","threads.js","unstuck.js","words.js"]
const CACHE = `quill-${VERSION}`

self.addEventListener('install', event => {
  // cache: 'reload' skips the browser's HTTP cache, which GitHub Pages lets hold files for ten
  // minutes; otherwise a new version could install with some old files.
  event.waitUntil(caches.open(CACHE)
    .then(cache => cache.addAll(PRECACHE.map(url => new Request(url, { cache: 'reload' }))))
    .then(() => self.skipWaiting()))
})

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('quill-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()))
})

async function fromPage(clientId, path) {
  const clients = await self.clients.matchAll({ type: 'window' })
  const client = clients.find(c => c.id === clientId) || clients[0]
  if (!client) return new Response('', { status: 404 })
  const reply = await new Promise(resolve => {
    const channel = new MessageChannel()
    channel.port1.onmessage = event => resolve(event.data)
    client.postMessage({ type: 'vfs-read', path }, [channel.port2])
    setTimeout(() => resolve({ ok: false }), 5000)
  })
  if (!reply.ok) return new Response('', { status: 404 })
  return new Response(reply.data, { headers: { 'Content-Type': reply.type, 'Cache-Control': 'no-store' } })
}

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url)
  if (url.origin !== location.origin) return
  const marker = url.pathname.indexOf('/__vfs/')
  if (marker !== -1) {
    const path = decodeURIComponent(url.pathname.slice(marker + '/__vfs'.length))
    event.respondWith(fromPage(event.clientId || event.resultingClientId, path))
    return
  }
  if (event.request.method !== 'GET') return
  event.respondWith(networkFirst(event))
})

// Online, every launch gets the current files (the HTTP cache makes unchanged ones cheap), so an
// update shows up without waiting for the full precache to finish in the background. Offline,
// or when the network stalls, the cached copy answers.
async function networkFirst(event) {
  const cache = await caches.open(CACHE)
  try {
    const response = await Promise.race([
      fetch(event.request),
      new Promise((_, reject) => setTimeout(() => reject(new Error('slow network')), 4000)),
    ])
    if (response.ok && response.type === 'basic') event.waitUntil(cache.put(event.request, response.clone()))
    return response
  } catch (error) {
    const hit = await caches.match(event.request, { ignoreSearch: true })
    if (hit) return hit
    throw error
  }
}

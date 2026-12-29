/* ideas.js — Ideas: catch it, sort it, grow it.
 *
 * The home page has the catch box, the tray of loose bits, and a card for each book idea. An idea
 * opens as a Board: premise, mood strip, a column of cards for each part of the story, and notes.
 * How cards are sorted is in ../idea-board.js; the drawings are idea-art.js; AI is idea-ai.js.
 *
 * A card's text is plain until it is clicked, so the whole card can be dragged. Every move and
 * delete offers Undo; a deleted picture's file goes only after that chance has passed.
 */
const Ideas = (() => {
  const B = QuillIdeaBoard
  const PAPER = ['yellow', 'peach', 'coral', 'pink', 'lavender', 'blue', 'aqua', 'mint', 'green', 'sand']
  const LOOSE = '_loose'          // where main.js keeps the loose bits' pictures
  const UNDO_MS = 10000           // a little longer than the toast stays up
  const MIME = Dnd.mime('idea-card')

  let _ideas       = []
  let _bits        = []
  let _currentIdea = null
  let _unsaved     = false        // the open idea has edits waiting on a debounce
  let _initialized = false
  let _drag        = null         // { idea: id or null, id }
  let _menu        = null
  const _home = { q: '', tag: '', sort: 'recent', lane: 'books' }

  const $ = id => document.getElementById(id)
  const esc = s => escapeHtml(s)
  const view = () => $('view-ideas')
  const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
  const titleOf = idea => String(idea?.title || '').trim() || 'Untitled idea'
  const ideaById = id => _ideas.find(idea => idea.id === id)
  const icon = name => QuillIcons.svg(name)

  function debounce(fn, ms) {
    let t
    return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms) }
  }
  const toast = (message, undo) => Dnd.undoToast(message, undo)
  const failed = error => toast(error?.message || error || 'That could not be saved.')

  // ── init ────────────────────────────────────────────────────
  async function init() {
    await loadIdeas()
    if (_initialized) return
    _initialized = true
    try { _home.sort = localStorage.getItem('quill_idea_sort') || 'recent' } catch {}

    initHome()
    initBoard()
    initDrag()
    initPictures()
    initStartDialog()
    initCoverDialog()
    IdeaAI.init()
  }

  async function loadIdeas() {
    const [ideas, bits] = await Promise.all([window.quill.getIdeas().catch(() => []), window.quill.getIdeaBits().catch(() => [])])
    _ideas = (Array.isArray(ideas) ? ideas : []).filter(idea => idea?.id)
    _bits = bits
    _bits.forEach(ensureId)
    // The open idea may have been changed on disk (Bring In Changes): show what's there now.
    if (_currentIdea && !_unsaved) {
      const fresh = ideaById(_currentIdea.id)
      if (fresh && !isListShowing()) showIdea(fresh)
      else _currentIdea = fresh || null
    }
    refreshLists()
  }

  function ensureId(card, i, all) {
    if (card.id === undefined || card.id === '' || all.findIndex(c => String(c.id) === String(card.id)) !== i) card.id = newId()
  }

  function persist(idea, { touch = true } = {}) {
    if (touch) idea.updated = new Date().toISOString()
    return window.quill.saveIdea(idea).then(result => { if (result && !result.ok) throw new Error(result.error) }).catch(failed)
  }

  /** The home page and the iPhone's rows. */
  function refreshLists() {
    renderHome()
    if (typeof Tree !== 'undefined') Tree.refreshIdeaSidebar()
  }

  const isListShowing = () => view().classList.contains('no-idea')

  // ── opening and creating ────────────────────────────────────
  function showList() {
    leaveIdea()
    view().classList.add('no-idea')
    refreshLists()
  }

  /** Before the page shows anything else: the last second of typing goes to the idea it was typed
   *  into, and a new idea nothing was put in is forgotten. */
  function leaveIdea() {
    closeMenu()
    hidePill()
    saveIfUnsaved()
    const idea = _currentIdea
    if (idea && !isListShowing() && idea.isNew && isBlank(idea)) {
      _ideas = _ideas.filter(other => other !== idea)
      window.quill.deleteIdea(idea.id)
    }
    if (idea) delete idea.isNew
    _currentIdea = null
    IdeaAI.show(null)
  }
  const isBlank = idea => !String(idea.title || '').trim() && !String(idea.premise || '').trim() && !B.plainText(idea.scratchpad)
    && !B.cardsOf(idea).some(card => !B.isEmpty(card)) && !idea.tags?.length && !idea.conversation?.length

  async function openIdea(id) {
    const idea = ideaById(id)
    if (!idea) return
    if (_currentIdea !== idea) leaveIdea()
    else saveIfUnsaved()
    showIdea(idea)
    refreshLists()
  }

  function newIdea(fields = {}) {
    return {
      id: newId(), title: '', status: 'hot', premise: '', scratchpad: '', tags: [], fragments: [], conversation: [],
      cover: { art: unusedArt(), auto: true }, created: new Date().toISOString(), ...fields,
    }
  }

  function createNewIdea() {
    leaveIdea()
    const idea = newIdea()
    Object.defineProperty(idea, 'isNew', { value: true, configurable: true, enumerable: false })   // not saved
    _ideas.unshift(idea)
    showIdea(idea)
    setTimeout(() => $('idea-title-input').focus(), 60)
  }

  async function createFromInbox(note) {
    const text = String(note?.text || '').trim()
    if (!text) throw new Error('The inbox note is empty.')
    const firstLine = text.split(/\n/)[0].trim()
    const title = firstLine.length > 80 ? firstLine.slice(0, 79).trimEnd() + '…' : firstLine
    const detail = String(note?.note || '').trim()
    const idea = newIdea({
      title: title || 'Untitled idea',
      scratchpad: [text, detail].filter(Boolean).map(value => `<p>${esc(value).replace(/\n/g, '<br>')}</p>`).join(''),
      source: { type: 'scratch-inbox', note_id: String(note.id || '') },
    })
    const result = await window.quill.saveIdea(idea)
    if (!result?.ok) throw new Error(result?.error || 'Could not create the idea.')
    leaveIdea()
    _ideas.unshift(idea)
    App.showView('ideas')
    showIdea(idea)
    refreshLists()
    return idea
  }

  function showIdea(idea) {
    _currentIdea = idea
    if (!Array.isArray(idea.fragments)) idea.fragments = []
    idea.fragments = B.cardsOf(idea)
    idea.fragments.forEach(ensureId)
    view().classList.remove('no-idea')
    $('idea-title-input').value = idea.title || ''
    $('idea-premise').value = idea.premise || ''
    $('idea-scratchpad').innerHTML = sanitizeRichHtml(idea.scratchpad)
    fitText()
    renderTags()
    renderBoard()
    renderNovelLink()
    IdeaAI.show(idea)
    $('idea-page').scrollTop = 0
  }

  /** Save edits still waiting on a debounce. */
  function saveIfUnsaved() { if (_unsaved) return saveCurrent() }

  function saveCurrent() {
    _unsaved = false
    if (!_currentIdea) return
    _currentIdea.title = $('idea-title-input').value.replace(/\s*\n\s*/g, ' ').trim()
    _currentIdea.premise = $('idea-premise').value.trim()
    _currentIdea.scratchpad = sanitizeRichHtml($('idea-scratchpad').innerHTML)
    return persist(_currentIdea)
  }
  const saveSoon = debounce(saveIfUnsaved, 800)
  const edited = () => { _unsaved = true; saveSoon() }
  const flushPending = async () => { await saveIfUnsaved(); await Promise.all(_bits.map(flushBit)) }

  // ── covers ──────────────────────────────────────────────────
  // `cover` is { art } or { image } when the writer chose it, { none } for no cover, and
  // { art, auto } for the drawing a new idea starts with, which gives way to its first picture.
  function coverOf(idea) {
    const cover = idea.cover || {}
    const pictures = B.cardsOf(idea).filter(card => card.image)
    if (!cover.auto) {
      if (cover.none) return null
      if (cover.image && (cover.own || pictures.some(card => card.image === cover.image))) return { image: cover.image }
      if (QuillIdeaArt.has(cover.art)) return { art: cover.art }
    }
    const first = pictures.find(card => B.sectionOf(card) === 'mood') || pictures[0]
    if (first) return { image: first.image }
    return { art: QuillIdeaArt.has(cover.art) ? cover.art : artFor(idea.id) }
  }
  // Ideas from before covers: always the same drawing for the same idea, without saving anything.
  function artFor(id) {
    let hash = 7
    for (const char of String(id)) hash = (hash * 31 + char.codePointAt(0)) >>> 0
    return QuillIdeaArt.ORIGINAL[hash % QuillIdeaArt.ORIGINAL.length]
  }
  function unusedArt() {
    const uses = Object.fromEntries(QuillIdeaArt.LIST.map(art => [art.name, 0]))
    _ideas.forEach(idea => { const art = coverOf(idea)?.art || idea.cover?.art; if (art) uses[art]++ })
    const least = Math.min(...Object.values(uses))
    const free = Object.keys(uses).filter(name => uses[name] === least)
    return free[Math.floor(Math.random() * free.length)]
  }
  function coverHtml(idea) {
    const cover = coverOf(idea)
    if (!cover) return ''
    return `<div class="idea-pic">${cover.art ? QuillIdeaArt.svg(cover.art) : pictureHtml(idea.id, cover.image)}</div>`
  }

  // ── pictures ────────────────────────────────────────────────
  const pictureHtml = (owner, file, alt = '') => `<img alt="${esc(alt)}" data-owner="${esc(owner)}" data-file="${esc(file)}">`
  /** Fill in the picture files for whatever was just drawn. */
  function loadPictures(root) {
    root.querySelectorAll('img[data-file]:not([src])').forEach(async img => {
      const found = await window.quill.ideaImagePath({ ideaId: img.dataset.owner, file: img.dataset.file }).catch(() => null)
      if (found?.fullPath) img.src = '../__vfs' + found.fullPath
      else img.closest('.idea-pic, .idea-slip-pic')?.classList.add('missing')
    })
  }

  async function storeFile(owner, file) {
    const allowed = await window.quill.allowDroppedImage(file).catch(() => null)
    const result = allowed?.filePath
      ? await window.quill.addIdeaImage({ ideaId: owner, srcPath: allowed.filePath })
      : await window.quill.addIdeaImageData({ ideaId: owner, mime: file.type, bytes: new Uint8Array(await file.arrayBuffer()) })
    if (!result?.ok) throw new Error(result?.error || 'That picture could not be added.')
    return result.file
  }
  async function pickFile(owner) {
    const res = await window.quill.openFilesDialog({ filters: [{ name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'webp', 'gif'] }] })
    if (!res?.filePaths?.[0]) return null
    const result = await window.quill.addIdeaImage({ ideaId: owner, srcPath: res.filePaths[0] })
    if (!result?.ok) throw new Error(result?.error || 'That picture could not be added.')
    return result.file
  }
  /** Delete a picture's file once Undo has passed. main.js refuses while anything still uses it. */
  const dropLater = (ideaId, file) => setTimeout(() => window.quill.dropIdeaPictures({ ideaId, file }), UNDO_MS)

  const pictureCard = (image, section) => ({ id: newId(), type: 'image', body: '', image, ...(section === undefined ? {} : { section }), created: new Date().toISOString() })

  async function addPictures(files, { idea = null, section = 'mood' } = {}) {
    let added = 0
    for (const file of files) {
      try {
        const name = await storeFile(idea ? idea.id : LOOSE, file)
        await placePicture(name, idea, section)
        added++
      } catch (error) { failed(error) }
    }
    if (added) toast(idea ? `Added to ${titleOf(idea)}, ${B.partLabel(section)}` : 'Caught. It’s in your loose bits.')
  }
  async function placePicture(image, idea, section = 'mood') {
    if (!idea) return addBit(pictureCard(image))
    if (idea === _currentIdea) syncFields()
    idea.fragments = [...B.cardsOf(idea), pictureCard(image, section)]
    await persist(idea)
    redraw(idea)
  }
  async function choosePicture(idea, section) {
    try {
      const image = await pickFile(idea ? idea.id : LOOSE)
      if (image) await placePicture(image, idea, section)
    } catch (error) { failed(error) }
  }

  const imagesIn = data => [...(data?.items || [])].filter(item => item.kind === 'file' && item.type.startsWith('image/'))
  function initPictures() {
    // Paste a picture anywhere on either page. In a text field, text on the clipboard wins (a
    // copied paragraph can carry a picture of itself).
    document.addEventListener('paste', e => {
      if (!view().classList.contains('active') || e.target.closest?.('dialog, #idea-ai-drawer')) return
      const images = imagesIn(e.clipboardData)
      if (!images.length) return
      if (e.target.closest?.('input, textarea, [contenteditable=true]') && [...e.clipboardData.types].includes('text/plain')) return
      e.preventDefault()
      e.stopImmediatePropagation()
      addPictures(images.map(item => item.getAsFile()).filter(Boolean), { idea: isListShowing() ? null : _currentIdea })
    }, true)
  }

  // ── cards ───────────────────────────────────────────────────
  const colorOf = card => (PAPER.includes(card.color) ? card.color : B.kindOf(card).color)
  const hasName = card => ['people', 'world'].includes(B.sectionOf(card))

  function slip(card, owner) {
    const kind = B.kindOf(card).label
    const picture = card.type === 'image' || card.image
    const about = B.plainText(card.name || card.body).slice(0, 60) || kind
    return `<article class="idea-slip scrap-${picture ? 'sand' : colorOf(card)}${picture ? ' picture' : ''}${card.type === 'dialogue' ? ' line' : ''}" data-card="${esc(card.id)}" draggable="true" tabindex="0" aria-label="${esc(`${kind}: ${about}`)}">
      ${picture ? `<div class="idea-slip-pic">${card.image ? pictureHtml(owner, card.image, B.plainText(card.body)) : '<button type="button" data-fill-picture>Choose a picture</button>'}</div>` : ''}
      ${card.name || hasName(card) ? `<div class="idea-name" data-field="name" data-placeholder="Name">${esc(card.name || '')}</div>` : ''}
      <div class="idea-text" data-field="body" data-placeholder="${picture ? 'Caption' : 'Write…'}">${sanitizeRichHtml(card.body)}</div>
      <footer><span class="idea-kind">${esc(kind)}</span><button class="btn ghost icon sm" type="button" data-card-menu title="Move, change or delete" aria-label="Actions for ${esc(about)}">⋯</button></footer>
    </article>`
  }

  /** The card an element belongs to, and the list it lives in. */
  function find(el) {
    const id = el.closest('[data-card]')?.dataset.card
    const idea = isListShowing() ? null : _currentIdea
    const list = idea ? idea.fragments : _bits
    const card = list.find(c => String(c.id) === id)
    return card ? { card, idea, list } : null
  }
  const cardEl = id => view().querySelector(`[data-card="${CSS.escape(String(id))}"]`)

  /** Turn a card's text into a field, with the caret where it was clicked. */
  function startEditing(field, point) {
    if (field.isContentEditable) return
    const found = find(field)
    const el = field.closest('[data-card]')
    if (!found) return
    const { card, idea, list } = found
    const key = field.dataset.field
    if (!el.classList.contains('editing')) el._before = { name: card.name, body: card.body, at: list.indexOf(card) }
    el.classList.add('editing')
    el.draggable = false
    el.querySelectorAll('[data-field]').forEach(part => {
      part.contentEditable = 'true'
      part.setAttribute('role', 'textbox')
      part.setAttribute('aria-label', part.dataset.placeholder)
      part.spellcheck = true
      if (part._wired) return
      part._wired = true
      part.addEventListener('input', () => {
        card[part.dataset.field] = part.dataset.field === 'name' ? part.textContent : sanitizeRichHtml(part.innerHTML)
        if (idea) edited()
        else saveBitSoon(card)
      })
      part.addEventListener('paste', e => {
        const text = e.clipboardData?.getData('text/plain')
        if (!text) return
        e.preventDefault()
        document.execCommand('insertText', false, part.dataset.field === 'name' ? text.replace(/\s+/g, ' ') : text)
      })
      part.addEventListener('keydown', e => {
        if (e.key === 'Escape') { e.stopPropagation(); part.blur(); el.focus() }
        if (e.key === 'Enter' && part.dataset.field === 'name') { e.preventDefault(); el.querySelector('[data-field=body]').focus() }
      })
      part.addEventListener('blur', e => { if (!el.contains(e.relatedTarget) || e.relatedTarget === el) setTimeout(() => stopEditing(el, card, idea), 0) })
    })
    field.focus()
    const range = point && document.caretRangeFromPoint?.(point.x, point.y)
    const selection = getSelection()
    if (range && field.contains(range.startContainer)) { selection.removeAllRanges(); selection.addRange(range) }
    else if (key === 'body') { selection.selectAllChildren(field); selection.collapseToEnd() }
  }

  function stopEditing(el, card, idea) {
    if (!el.classList.contains('editing') || el.querySelector('[data-field]:focus')) return
    el.classList.remove('editing')
    el.draggable = true
    el.querySelectorAll('[data-field]').forEach(part => { part.contentEditable = 'false'; part.removeAttribute('role') })
    const list = idea ? idea.fragments : _bits
    if (!list.includes(card)) return
    if (card.type !== 'image' && B.isEmpty(card)) {
      // Emptied out: a new card is forgotten, an old one is a delete that can be undone.
      const { at, ...text } = el._before || {}
      if (!B.isEmpty({ ...card, ...text })) { Object.assign(card, text); if (card.name === undefined) delete card.name; removeCard(card, idea); return }
      list.splice(list.indexOf(card), 1)
      if (idea) { _unsaved = true; saveIfUnsaved(); renderBoard() } else { window.quill.deleteIdeaBit(card.id); refreshLists() }
      return
    }
    if (idea) saveIfUnsaved()
    else flushBit(card)
    // Text can change what the page around it says (cover alt text, the checklist).
    el.setAttribute('aria-label', `${B.kindOf(card).label}: ${B.plainText(card.name || card.body).slice(0, 60)}`)
  }

  // Clicks and keys shared by the tray and the Board.
  function onCardClick(e) {
    const el = e.target.closest('[data-card]')
    if (!el) return
    if (e.target.closest('[data-card-menu]')) { const f = find(el); if (f) cardMenu(e.target.closest('button'), f); return }
    if (e.target.closest('[data-fill-picture]')) { const f = find(el); if (f) fillPicture(f); return }
    const field = e.target.closest('[data-field]') || (e.target.closest('footer, .idea-slip-pic') ? null : el.querySelector('[data-field=body]'))
    if (field) startEditing(field, { x: e.clientX, y: e.clientY })
  }
  function onCardKey(e) {
    const el = e.target
    if (!el.matches?.('[data-card]')) return
    const f = find(el)
    if (!f) return
    if (e.key === 'Enter') { e.preventDefault(); startEditing(el.querySelector('[data-field=body]')) }
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removeCard(f.card, f.idea) }
    else if (e.altKey && e.key.startsWith('Arrow') && f.idea) { e.preventDefault(); nudge(f.card, e.key) }
  }
  async function fillPicture({ card, idea }) {
    try {
      const image = await pickFile(idea ? idea.id : LOOSE)
      if (!image) return
      card.image = image
      if (idea) { syncFields(); await persist(idea); redraw(idea) } else { await window.quill.saveIdeaBit({ bit: card }); refreshLists() }
    } catch (error) { failed(error) }
  }

  // ── loose bits ──────────────────────────────────────────────
  async function addBit(bit, index = 0) {
    _bits.splice(index, 0, bit)
    const result = await window.quill.saveIdeaBit({ bit, index }).catch(error => ({ error: error.message }))
    if (!result?.ok) { _bits.splice(_bits.indexOf(bit), 1); failed(result?.error) }
    refreshLists()
    return Boolean(result?.ok)
  }
  const _bitTimers = new Map()
  function saveBitSoon(bit) {
    clearTimeout(_bitTimers.get(bit.id))
    _bitTimers.set(bit.id, setTimeout(() => flushBit(bit), 800))
  }
  function flushBit(bit) {
    if (!_bitTimers.has(bit.id)) return
    clearTimeout(_bitTimers.get(bit.id))
    _bitTimers.delete(bit.id)
    if (_bits.includes(bit)) return window.quill.saveIdeaBit({ bit }).catch(failed)
  }

  async function catchText(text, type) {
    const kind = type || B.guessKind(text)
    const bit = { id: newId(), type: kind, body: esc(text).replace(/\n/g, '<br>'), created: new Date().toISOString() }
    if (!await addBit(bit)) return false
    const label = B.KINDS[kind].label.toLowerCase()
    toast(`Caught${kind === 'note' ? '' : ` as a ${label}`}. It’s in your loose bits.`, () => removeCard(bit, null, { quiet: true }))
    return true
  }

  // ── moving and deleting ─────────────────────────────────────
  /** Keep what's typed in the open idea before something else saves or redraws it. */
  function syncFields() {
    if (!_currentIdea || isListShowing()) return
    _currentIdea.title = $('idea-title-input').value.replace(/\s*\n\s*/g, ' ').trim()
    _currentIdea.premise = $('idea-premise').value.trim()
    _currentIdea.scratchpad = sanitizeRichHtml($('idea-scratchpad').innerHTML)
    _unsaved = false
  }
  function redraw(idea) {
    if (idea === _currentIdea && !isListShowing()) renderBoard()
    refreshLists()
  }

  /** Put a card in `section`, before `next` (or last). Within one idea. */
  function place(card, idea, section, next = null) {
    const list = idea.fragments
    list.splice(list.indexOf(card), 1)
    card.section = section
    const at = next && list.includes(next) ? list.indexOf(next) : 1 + list.findLastIndex(c => B.sectionOf(c) === section)
    list.splice(at || list.length, 0, card)
  }
  function moveWithin(card, idea, section, next = null, { quiet = false } = {}) {
    if (next === card) return
    const from = B.sectionOf(card), was = card.section, at = idea.fragments.indexOf(card)
    if (from === section && !next && idea.fragments.filter(c => B.sectionOf(c) === section).at(-1) === card) return
    syncFields()
    place(card, idea, section, next)
    persist(idea)
    redraw(idea)
    if (quiet || from === section) return
    toast(`Moved to ${B.partLabel(section)}`, () => {
      const list = idea.fragments
      if (!list.includes(card)) return
      if (idea === _currentIdea) syncFields()
      list.splice(list.indexOf(card), 1)
      if (was === undefined) delete card.section; else card.section = was
      list.splice(Math.min(at, list.length), 0, card)
      persist(idea)
      redraw(idea)
    })
  }
  /** Alt+arrows: up and down in the column, left and right between columns. */
  function nudge(card, key) {
    const idea = _currentIdea, section = B.sectionOf(card)
    const cards = B.cardsIn(idea, section), at = cards.indexOf(card)
    const strip = section === 'mood' || section === ''
    const back = key === (strip ? 'ArrowLeft' : 'ArrowUp'), on = key === (strip ? 'ArrowRight' : 'ArrowDown')
    if (back && at > 0) moveWithin(card, idea, section, cards[at - 1], { quiet: true })
    else if (on && at < cards.length - 1) moveWithin(card, idea, section, cards[at + 2] || null, { quiet: true })
    else if (!strip && !back && !on) {
      const parts = B.partsFor(idea).filter(part => part.id !== 'mood').map(part => part.id)
      const to = parts[parts.indexOf(section) + (key === 'ArrowLeft' ? -1 : 1)]
      if (to) moveWithin(card, idea, to)
    }
    cardEl(card.id)?.focus()
  }

  /** Between the tray and a book, or two books. main.js moves the card and its picture safely. */
  async function moveAcross(card, from, to, { changes, index, next = null, quiet = false } = {}) {
    if (from === _currentIdea) syncFields()
    if (from) await persist(from, { touch: false })
    else await flushBit(card)
    const source = from ? from.fragments : _bits, at = source.indexOf(card), section = card.section
    if (next) index = B.cardsOf(to).indexOf(next)
    const result = await window.quill.moveIdeaBit({ from: from?.id ?? null, to: to?.id ?? null, id: card.id, changes, index })
      .catch(error => ({ error: error.message }))
    if (!result?.ok) { failed(result?.error); await loadIdeas(); return null }
    if (source.includes(card)) source.splice(source.indexOf(card), 1)
    if (to && !Array.isArray(to.fragments)) to.fragments = []
    const target = to ? to.fragments : _bits
    target.splice(index ?? (to ? target.length : 0), 0, result.card)
    if (to) await persist(to)
    redraw(from || to)
    if (!quiet) {
      const where = !to ? 'loose bits' : `${titleOf(to)}, ${B.partLabel(B.sectionOf(result.card)).replace('To sort', 'to sort')}`
      toast(`Moved to ${where}`, () => moveAcross(result.card, to, from, { changes: { section: section ?? null }, index: at, quiet: true }))
    }
    return result.card
  }

  function removeCard(card, idea, { quiet = false } = {}) {
    const list = idea ? idea.fragments : _bits
    const at = list.indexOf(card)
    if (at < 0) return
    if (idea === _currentIdea) syncFields()
    list.splice(at, 1)
    if (idea) persist(idea)
    else { _bitTimers.delete(card.id); window.quill.deleteIdeaBit(card.id).catch(failed) }
    if (card.image) dropLater(idea ? idea.id : LOOSE, card.image)
    redraw(idea)
    if (quiet) return
    toast('Deleted', () => {
      if (!idea) return addBit(card, Math.min(at, _bits.length))
      if (!_ideas.includes(idea)) return
      if (idea === _currentIdea) syncFields()
      idea.fragments.splice(Math.min(at, idea.fragments.length), 0, card)
      persist(idea)
      redraw(idea)
    })
  }

  /** A bit big enough to be a book. A title becomes the title; anything else is its first card. */
  async function growBit(card, from) {
    const text = B.plainText(card.body)
    const isTitle = card.type === 'title' && text
    const idea = newIdea({ title: card.type === 'image' && !text ? '' : isTitle ? text : B.nameFrom(card.name || text, '') })
    const result = await window.quill.saveIdea(idea).catch(error => ({ error: error.message }))
    if (!result?.ok) return failed(result?.error)
    _ideas.unshift(idea)
    const section = card.section
    const moved = await moveAcross(card, from, idea, { quiet: true, changes: from ? { section: null } : undefined })
    if (!moved) return deleteIdeaById(idea.id, { quiet: true })
    if (isTitle) { idea.fragments = []; await persist(idea) }
    leaveIdea()
    showIdea(idea)
    refreshLists()
    toast('It’s a book idea now', async () => {
      if (isTitle) { idea.fragments = [moved]; await persist(idea) }
      await moveAcross(moved, idea, from, { quiet: true, changes: { section: section ?? null } })
      const blank = !B.cardsOf(idea).length && !idea.premise && !B.plainText(idea.scratchpad)
      if (blank) await deleteIdeaById(idea.id, { quiet: true })
      if (from) openIdea(from.id)
    })
  }

  function setKind(card, idea, type) {
    if (idea) { syncFields(); card.section = B.sectionOf(card) }   // changing what it is never moves it
    card.type = type
    delete card.color
    if (idea) persist(idea)
    else window.quill.saveIdeaBit({ bit: card }).catch(failed)
    redraw(idea)
  }

  // ── menus ───────────────────────────────────────────────────
  function closeMenu() {
    if (!_menu) return
    const { el, anchor, off } = _menu
    _menu = null
    off.abort()
    if (el.contains(document.activeElement)) anchor?.focus?.({ preventScroll: true })
    el.remove()
  }
  /** `at` is the button it opens from, or { x, y }. Items: { label, action, danger }, { head } or { sep }. */
  function openMenu(at, items) {
    closeMenu()
    const el = document.createElement('div')
    el.className = 'idea-ctx-menu idea-menu'
    el.setAttribute('role', 'menu')
    for (const item of items.filter(Boolean)) {
      const row = document.createElement(item.label ? 'button' : 'div')
      if (item.label) {
        row.type = 'button'
        row.className = 'idea-ctx-item' + (item.danger ? ' danger' : '')
        row.setAttribute('role', 'menuitem')
        row.textContent = item.label
        row.addEventListener('click', () => { closeMenu(); item.action() })
      } else {
        row.className = item.head ? 'idea-menu-head' : 'idea-ctx-sep'
        row.textContent = item.head || ''
      }
      el.appendChild(row)
    }
    document.body.appendChild(el)
    const anchor = at instanceof Element ? at : null
    const box = anchor ? anchor.getBoundingClientRect() : { left: at.x, right: at.x, top: at.y, bottom: at.y }
    const { offsetWidth: w, offsetHeight: h } = el
    el.style.left = Math.max(8, Math.min(anchor ? box.right - w : box.left, innerWidth - w - 8)) + 'px'
    el.style.top = (box.bottom + 4 + h > innerHeight - 8 ? Math.max(8, box.top - h - 4) : Math.max(8, box.bottom + 4)) + 'px'
    const off = new AbortController()
    _menu = { el, anchor, off }
    const rows = [...el.querySelectorAll('button')]
    rows[0]?.focus({ preventScroll: true })
    document.addEventListener('pointerdown', e => { if (!el.contains(e.target)) closeMenu() }, { signal: off.signal, capture: true })
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeMenu() }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
      e.preventDefault()
      rows[(rows.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length].focus()
    }, { signal: off.signal, capture: true })
  }

  const activeIdeas = except => _ideas.filter(idea => idea !== except && B.groupOf(idea) === 'active').sort(SORTS.recent)

  function cardMenu(at, { card, idea }) {
    const here = idea && B.sectionOf(card)
    openMenu(at, [
      ...(idea ? [{ head: 'Move to' }, ...B.partsFor(idea).filter(part => part.id !== here).map(part => ({ label: part.label, action: () => moveWithin(card, idea, part.id) })),
        here !== '' && { label: 'Back to To sort', action: () => moveWithin(card, idea, '') }, { sep: true },
        { label: 'Back to loose bits', action: () => moveAcross(card, idea, null, { changes: { section: null } }) },
        activeIdeas(idea).length && { label: 'Move to another book…', action: () => bookMenu(at, card, idea) }]
        : [...(activeIdeas().length ? [{ label: 'Add to a book…', action: () => bookMenu(at, card, null) }] : [])]),
      { label: 'Make it a book idea', action: () => growBit(card, idea) },
      { sep: true },
      idea && card.image && { label: 'Use as the cover', action: () => setCover(idea, { image: card.image }) },
      card.type !== 'image' && { label: 'Change what it is…', action: () => openMenu(at, [{ head: 'It’s a…' },
        ...B.CATCH_KINDS.filter(type => type !== card.type).map(type => ({ label: B.KINDS[type].label, action: () => setKind(card, idea, type) }))]) },
      { label: 'Delete', danger: true, action: () => removeCard(card, idea) },
    ])
  }
  function bookMenu(at, card, from) {
    openMenu(at, [{ head: from ? 'Move to' : 'Add to' }, ...activeIdeas(from).map(idea => ({ label: titleOf(idea), action: () => moveAcross(card, from, idea) }))])
  }

  /** Everything you can do to a book idea, from its card, its page or its row on the iPhone. */
  function ideaMenu(at, id) {
    const idea = ideaById(id)
    if (!idea) return
    const group = B.groupOf(idea), open = idea === _currentIdea && !isListShowing()
    openMenu(at, [
      !open && { label: 'Open', action: () => { App.showView('ideas'); openIdea(id) } },
      group === 'novel' && { label: 'Open the novel', action: () => openNovel(idea) },
      group === 'active' && { label: 'Start this novel', action: () => { App.showView('ideas'); openIdea(id); showStart() } },
      { label: 'Change cover…', action: () => { App.showView('ideas'); showCovers(idea) } },
      open && idea.hideRelationship && { label: 'Show Relationship', action: () => { syncFields(); delete idea.hideRelationship; persist(idea); renderBoard() } },
      { label: 'Duplicate', action: () => duplicateIdea(id) },
      { sep: true },
      group === 'active' && { label: 'Let it rest', action: () => setIdeaStatus(id, 'shelved') },
      group === 'resting' && { label: 'Pick it back up', action: () => setIdeaStatus(id, 'hot') },
      group === 'novel' && { label: 'Make it a book idea again', action: () => unlinkNovel(idea) },
      { label: 'Delete', danger: true, action: () => deleteIdeaById(id) },
    ])
  }

  // ── book ideas ──────────────────────────────────────────────
  async function setIdeaStatus(id, status, { quiet = false } = {}) {
    const idea = ideaById(id)
    if (!idea) return
    if (idea === _currentIdea) syncFields()
    const was = idea.status
    idea.status = status
    await persist(idea)
    if (status === 'shelved' && idea === _currentIdea) showList()
    else refreshLists()
    if (!quiet) toast(status === 'shelved' ? 'Resting. It’s at the bottom of Ideas.' : 'Back with your book ideas', () => setIdeaStatus(id, was, { quiet: true }))
  }

  async function updateIdeaTitle(id, title) {
    const idea = ideaById(id)
    if (!idea) return
    if (idea === _currentIdea) { syncFields(); $('idea-title-input').value = title }
    idea.title = title
    await persist(idea)
    refreshLists()
  }

  async function duplicateIdea(id) {
    const idea = ideaById(id)
    if (!idea) return
    if (idea === _currentIdea) await saveIfUnsaved()
    const { novel, source, ...rest } = structuredClone(idea)
    const copy = { ...rest, id: newId(), title: `${titleOf(idea)} (copy)`, created: new Date().toISOString(), conversation: [] }
    await window.quill.copyIdeaImages({ fromId: idea.id, toId: copy.id })
    _ideas.unshift(copy)
    await persist(copy)
    App.showView('ideas')
    openIdea(copy.id)
  }

  async function deleteIdeaById(id, { quiet = false } = {}) {
    const idea = ideaById(id)
    if (!idea) return
    if (idea === _currentIdea) syncFields()
    const at = _ideas.indexOf(idea)
    _ideas.splice(at, 1)
    if (idea === _currentIdea) {
      _currentIdea = null
      IdeaAI.show(null)
      view().classList.add('no-idea')
    }
    await window.quill.deleteIdea({ id, keepPictures: true }).catch(failed)
    setTimeout(() => window.quill.dropIdeaPictures({ ideaId: id }), UNDO_MS)
    refreshLists()
    if (!quiet) toast(`Deleted ${titleOf(idea)}`, async () => {
      _ideas.splice(Math.min(at, _ideas.length), 0, idea)
      await persist(idea, { touch: false })
      refreshLists()
    })
  }

  function setCover(idea, cover) {
    const was = idea.cover
    if (idea === _currentIdea) syncFields()
    if (cover) idea.cover = cover; else delete idea.cover
    persist(idea)
    if (was?.own && was.image) dropLater(idea.id, was.image)
    redraw(idea)
    toast('Cover changed', () => { if (idea === _currentIdea) syncFields(); idea.cover = was; if (!was) delete idea.cover; persist(idea); redraw(idea) })
  }

  // ── home ────────────────────────────────────────────────────
  const touched = idea => String(idea.updated || idea.created || '')
  const SORTS = {
    recent: (a, b) => touched(b).localeCompare(touched(a)),
    far: (a, b) => B.progress(b) - B.progress(a) || SORTS.recent(a, b),
    title: (a, b) => titleOf(a).localeCompare(titleOf(b)),
  }

  function initHome() {
    $('idea-catch-kind').innerHTML = '<option value="">Any kind</option>' + B.CATCH_KINDS.map(type => `<option value="${type}">${B.KINDS[type].label}</option>`).join('')
    $('idea-catch').addEventListener('submit', async e => {
      e.preventDefault()
      const input = $('idea-catch-input'), text = input.value.trim()
      input.focus()
      if (!text) return
      const kind = $('idea-catch-kind').value
      input.value = ''
      _home.q = $('idea-search').value = ''
      if (await catchText(text, kind)) $('idea-catch-kind').value = ''
      else if (!input.value) input.value = text
    })
    $('idea-catch-picture').addEventListener('click', () => choosePicture(null))
    $('idea-new-btn').addEventListener('click', createNewIdea)
    $('idea-search').addEventListener('input', e => { _home.q = e.target.value; renderHome() })
    $('idea-sort').addEventListener('change', e => {
      _home.sort = e.target.value
      try { localStorage.setItem('quill_idea_sort', _home.sort) } catch {}
      renderHome()
    })
    $('idea-lanes').addEventListener('click', e => { const lane = e.target.closest('[data-lane]')?.dataset.lane; if (lane) { _home.lane = lane; renderHome() } })
    $('idea-tag-filter').addEventListener('click', e => { const chip = e.target.closest('[data-tag]'); if (chip) { _home.tag = chip.dataset.tag; renderHome() } })
    const bits = $('idea-bits')
    bits.addEventListener('click', onCardClick)
    bits.addEventListener('keydown', onCardKey)
    bits.addEventListener('contextmenu', e => { const f = e.target.closest('[data-card]') && find(e.target); if (f && !e.target.isContentEditable) { e.preventDefault(); cardMenu({ x: e.clientX, y: e.clientY }, f) } })
    $('idea-books-lane').addEventListener('click', e => {
      const id = e.target.closest('[data-id]')?.dataset.id
      if (!id) return
      const button = e.target.closest('[data-do]')
      if (button?.dataset.do === 'menu') ideaMenu(button, id)
      else if (button?.dataset.do === 'wake') setIdeaStatus(id, 'hot')
      else if (button?.dataset.do === 'novel') openNovel(ideaById(id))
      else openIdea(id)
    })
    $('idea-books-lane').addEventListener('contextmenu', e => {
      const id = e.target.closest('[data-id]')?.dataset.id
      if (id) { e.preventDefault(); ideaMenu({ x: e.clientX, y: e.clientY }, id) }
    })
  }

  const matches = (...texts) => {
    const text = texts.join(' ').toLowerCase()
    return _home.q.toLowerCase().split(/\s+/).every(word => text.includes(word))
  }

  function bookCard(idea) {
    const about = String(idea.premise || '').trim() || B.plainText(idea.scratchpad).replace(/\s+/g, ' ').slice(0, 180)
    const next = B.nextQuestion(idea)
    return `<article class="idea-book" data-id="${esc(idea.id)}">${coverHtml(idea)}<div class="idea-book-body">
      <div class="idea-book-head"><h3><button type="button" data-do="open">${esc(titleOf(idea))}</button></h3>
        <button class="btn ghost icon sm" type="button" data-do="menu" title="Actions" aria-label="Actions for ${esc(titleOf(idea))}">⋯</button></div>
      ${about ? `<p class="idea-book-premise">${esc(about)}</p>` : ''}
      <ul class="idea-parts">${B.checklist(idea).map(part => `<li class="${part.done ? 'has' : ''}" aria-label="${esc(part.label)}: ${part.done ? 'started' : 'empty'}">${esc(part.label)}</li>`).join('')}</ul>
      ${next ? `<p class="idea-next">Next: ${esc(next)}</p>` : ''}</div></article>`
  }

  function renderHome() {
    if (!_initialized || !isListShowing()) return
    // A redraw in the middle of typing in a bit would take the caret with it.
    if ($('idea-bits').querySelector('.editing')) return
    const tags = [...new Set(_ideas.filter(idea => B.groupOf(idea) !== 'novel').flatMap(idea => idea.tags || []))].sort((a, b) => a.localeCompare(b))
    if (_home.tag && !tags.includes(_home.tag)) _home.tag = ''
    $('idea-tag-filter').innerHTML = tags.length ? ['', ...tags].map(tag => `<button class="chip" type="button" data-tag="${esc(tag)}" aria-pressed="${_home.tag === tag}">${esc(tag) || 'All'}</button>`).join('') : ''
    $('idea-sort').value = _home.sort

    const shown = _ideas.filter(idea => (!_home.tag || idea.tags?.includes(_home.tag))
      && matches(titleOf(idea), idea.premise || '', B.plainText(idea.scratchpad), ...(idea.tags || []), ...B.cardsOf(idea).map(card => `${card.name || ''} ${B.plainText(card.body)}`)))
      .sort(SORTS[_home.sort] || SORTS.recent)
    const group = name => shown.filter(idea => B.groupOf(idea) === name)
    const bits = _bits.filter(bit => matches(bit.name || '', B.plainText(bit.body), B.kindOf(bit).label))
    const active = group('active'), filtering = _home.q.trim() || _home.tag

    $('idea-home-lanes').dataset.lane = _home.lane
    $('idea-lanes').querySelectorAll('[data-lane]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.lane === _home.lane)))
    $('idea-bits-tab').textContent = `Loose bits (${bits.length})`
    $('idea-bits-count').textContent = bits.length
    $('idea-books-count').textContent = active.length
    $('idea-bits').innerHTML = bits.map(bit => slip(bit, LOOSE)).join('')
      || `<p class="hint">${_home.q.trim() ? 'No loose bits match.' : _bits.length ? '' : 'Nothing loose. A line, a name or a picture you catch waits here until you know which book it’s for.'}</p>`
    $('idea-cards').innerHTML = active.map(bookCard).join('')
      || `<p class="hint">${filtering ? 'No book ideas match.' : 'No book ideas yet. Start one here, or catch something above and make it a book later.'}</p>`

    const wasOpen = new Set([...$('idea-folds').querySelectorAll('details[open]')].map(fold => fold.dataset.group))
    const fold = (name, label, button) => {
      const list = group(name)
      return list.length ? `<details class="idea-fold" data-group="${name}"${_home.q.trim() || wasOpen.has(name) ? ' open' : ''}><summary>${label} (${list.length})</summary><ul>${list.map(idea => `
        <li data-id="${esc(idea.id)}"><button type="button" class="idea-fold-title" data-do="open">${esc(titleOf(idea))}</button><span>${esc(idea.premise || '')}</span>${button}
        <button class="btn ghost icon sm" type="button" data-do="menu" title="Actions" aria-label="Actions for ${esc(titleOf(idea))}">⋯</button></li>`).join('')}</ul></details>` : ''
    }
    $('idea-folds').innerHTML = fold('resting', 'Resting', '<button class="btn sm" type="button" data-do="wake">Pick it back up</button>')
      + fold('novel', 'Became novels', '<button class="btn sm" type="button" data-do="novel">Open the novel</button>')
    loadPictures($('idea-list-page'))
  }

  // ── the Board ───────────────────────────────────────────────
  function initBoard() {
    $('idea-back-btn').addEventListener('click', showList)
    $('idea-start-btn').addEventListener('click', showStart)
    $('idea-more-btn').addEventListener('click', e => { if (_currentIdea) ideaMenu(e.currentTarget, _currentIdea.id) })
    for (const id of ['idea-title-input', 'idea-premise']) {
      $(id).addEventListener('input', () => { fitText(); edited() })
      $(id).addEventListener('keydown', e => { if (e.key === 'Enter' && (id === 'idea-title-input' || e.metaKey || e.ctrlKey)) { e.preventDefault(); e.target.blur() } })
    }
    new ResizeObserver(debounce(fitText, 50)).observe($('idea-page'))
    const notes = $('idea-scratchpad')
    notes.addEventListener('input', edited)
    notes.addEventListener('paste', e => {
      const html = e.clipboardData?.getData('text/html')
      if (!html) return
      e.preventDefault()
      document.execCommand('insertHTML', false, sanitizeRichHtml(html))
    })
    document.addEventListener('selectionchange', debounce(showPill, 180))
    $('idea-page').addEventListener('scroll', hidePill)

    const board = $('idea-board')
    board.addEventListener('click', e => {
      const add = e.target.closest('[data-add]')
      if (add) return addCard(add.dataset.add)
      const file = e.target.closest('[data-file]')
      if (file) { const f = find(file); if (f) moveWithin(f.card, f.idea, file.dataset.file); return }
      if (e.target.closest('[data-hide-relationship]')) return hideRelationship()
      if (e.target.closest('[data-add-picture]')) return choosePicture(_currentIdea, 'mood')
      onCardClick(e)
    })
    board.addEventListener('keydown', onCardKey)
    board.addEventListener('contextmenu', e => { const f = e.target.closest('[data-card]') && find(e.target); if (f && !e.target.isContentEditable) { e.preventDefault(); cardMenu({ x: e.clientX, y: e.clientY }, f) } })
  }

  /** The title and premise grow with their text. */
  function fitText() {
    if (isListShowing()) return
    for (const id of ['idea-title-input', 'idea-premise']) {
      const field = $(id)
      field.style.height = 'auto'
      if (field.scrollHeight) field.style.height = field.scrollHeight + 'px'
    }
  }

  function renderBoard() {
    const idea = _currentIdea
    if (!idea) return
    const cols = $('idea-board').querySelector('.idea-cols')
    const [left, stripLeft] = [cols?.scrollLeft || 0, $('idea-board').querySelector('.idea-strip')?.scrollLeft || 0]
    const slips = section => B.cardsIn(idea, section).map(card => slip(card, idea.id)).join('')
    const unsorted = B.cardsIn(idea, '')
    const mood = slips('mood')
    const add = part => `<button class="idea-add" type="button" data-add="${part.id}" aria-label="Add to ${part.label}">${icon('plus')}Add</button>`
    const ask = part => `<button class="idea-ask" type="button" data-add="${part.id}">${esc(part.ask)}</button>`
    $('idea-board').innerHTML = `
      ${unsorted.length ? `<section class="idea-sort" data-drop=""><h2>To sort</h2>${unsorted.map(card => `<div class="idea-sort-row">${slip(card, idea.id)}
        <div class="idea-sort-to" data-card="${esc(card.id)}">${B.partsFor(idea).map(part => `<button class="chip" type="button" data-file="${part.id}">${part.label}</button>`).join('')}</div></div>`).join('')}</section>` : ''}
      <section class="idea-mood" data-drop="mood"><h2>Mood</h2>${mood ? `<div class="idea-strip" data-strip>${mood}</div>` : ask(B.MOOD)}
        <div class="idea-mood-add">${mood ? add(B.MOOD) : ''}<button class="idea-add" type="button" data-add-picture>${icon('image')}Add a picture</button></div></section>
      <div class="idea-cols" tabindex="0" role="group" aria-label="Parts of the story">${B.partsFor(idea).filter(part => part.id !== 'mood').map(part => {
        const cards = slips(part.id)
        return `<section class="idea-col" data-drop="${part.id}"><h2>${esc(part.label)}${part.id === 'relationship' && !cards ? '<button class="btn ghost sm" type="button" data-hide-relationship title="Hide this column on this idea">Hide</button>' : ''}</h2>
          ${cards ? `<div class="idea-stack">${cards}</div>${add(part)}` : ask(part)}</section>`
      }).join('')}</div>`
    const next = $('idea-board').querySelector('.idea-cols')
    next.scrollLeft = left
    const strip = $('idea-board').querySelector('.idea-strip')
    if (strip) strip.scrollLeft = stripLeft
    loadPictures($('idea-board'))
  }

  function addCard(section) {
    const part = B.PARTS.find(p => p.id === section)
    saveIfUnsaved()
    const card = { id: newId(), type: part.add, section, body: '', created: new Date().toISOString(), ...(section === 'people' ? { name: '' } : {}) }
    _currentIdea.fragments.push(card)   // saved with its first words; forgotten if it gets none
    renderBoard()
    const el = cardEl(card.id)
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    startEditing(el.querySelector('[data-field]'))
  }

  function hideRelationship() {
    const idea = _currentIdea
    if (B.cardsIn(idea, 'relationship').length) return
    syncFields()
    idea.hideRelationship = true
    persist(idea)
    renderBoard()
    toast('Relationship is hidden for this idea', () => { if (idea === _currentIdea) syncFields(); delete idea.hideRelationship; persist(idea); redraw(idea) })
  }

  function renderTags() {
    const idea = _currentIdea
    const wrap = $('idea-tags-wrap')
    wrap.innerHTML = (idea.tags || []).map((tag, i) => `<span class="idea-tag-pill">${esc(tag)}<button type="button" class="idea-tag-remove" data-i="${i}" title="Remove tag" aria-label="Remove tag ${esc(tag)}">×</button></span>`).join('')
      + `<input id="idea-tag-input" class="idea-tag-input" list="idea-tag-list" placeholder="Add a tag" aria-label="Add a tag" autocapitalize="off">
        <datalist id="idea-tag-list">${[...new Set(_ideas.flatMap(other => other.tags || []))].filter(tag => !idea.tags?.includes(tag)).map(tag => `<option value="${esc(tag)}">`).join('')}</datalist>`
    const change = tags => { syncFields(); const was = idea.tags; idea.tags = tags; persist(idea); renderTags(); return was }
    wrap.querySelectorAll('.idea-tag-remove').forEach(button => button.addEventListener('click', () => {
      const was = change(idea.tags.filter((_, i) => i !== Number(button.dataset.i)))
      toast('Tag removed', () => { if (idea === _currentIdea) change(was); else { idea.tags = was; persist(idea) } })
    }))
    const input = $('idea-tag-input')
    const addTag = refocus => {
      const tag = input.value.trim().replace(/,+$/, '')
      if (!tag) return
      if (idea.tags?.includes(tag)) { input.value = ''; return }
      change([...(idea.tags || []), tag])
      if (refocus) $('idea-tag-input').focus()
    }
    input.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(true) } })
    input.addEventListener('change', () => { if (input.isConnected && idea === _currentIdea) addTag(false) })
  }

  // ── filing from the notes ───────────────────────────────────
  function hidePill() { document.getElementById('idea-file-pill')?.remove() }
  function showPill() {
    hidePill()
    const idea = _currentIdea, selection = getSelection()
    if (!idea || isListShowing() || !view().classList.contains('active') || !selection.rangeCount || selection.isCollapsed) return
    const notes = $('idea-scratchpad'), range = selection.getRangeAt(0)
    const text = selection.toString().trim()
    if (!text || !notes.contains(range.commonAncestorContainer)) return
    const pill = document.createElement('div')
    pill.id = 'idea-file-pill'
    pill.innerHTML = `<span>File a copy under</span>${B.partsFor(idea).map(part => `<button type="button" data-part="${part.id}">${part.label}</button>`).join('')}`
    pill.addEventListener('pointerdown', e => e.preventDefault())   // keeps the selection
    pill.addEventListener('click', e => { const part = e.target.closest('[data-part]')?.dataset.part; if (part) { hidePill(); fileText(text, part) } })
    document.body.appendChild(pill)
    const box = range.getBoundingClientRect()
    pill.style.left = Math.max(8, Math.min(box.left, innerWidth - pill.offsetWidth - 8)) + 'px'
    pill.style.top = Math.max(8, Math.min(box.bottom + 8, innerHeight - pill.offsetHeight - 8)) + 'px'
  }
  function fileText(text, section) {
    const idea = _currentIdea
    syncFields()
    const type = section === 'scenes' && B.guessKind(text) === 'dialogue' ? 'dialogue' : B.PARTS.find(part => part.id === section).add
    const card = { id: newId(), type, section, body: esc(text).replace(/\n/g, '<br>'), created: new Date().toISOString() }
    idea.fragments.push(card)
    persist(idea)
    renderBoard()
    toast(`Filed under ${B.partLabel(section)}. Your notes are unchanged.`, () => removeCard(card, idea, { quiet: true }))
  }

  // ── dragging ────────────────────────────────────────────────
  function initDrag() {
    const el = view()
    const clear = () => el.querySelectorAll('.idea-over, .dnd-before, .dnd-after').forEach(x => x.classList.remove('idea-over', 'dnd-before', 'dnd-after'))
    const spot = e => e.target.closest?.('[data-drop], .idea-book[data-id], #idea-bits')
    /** The card the drop lands in front of, by where the pointer is in its column. */
    const nextCard = (zone, e) => {
      const across = Boolean(zone.querySelector('[data-strip]'))
      return [...zone.querySelectorAll('.idea-slip')].find(card => {
        const box = card.getBoundingClientRect()
        return across ? e.clientX < box.left + box.width / 2 : e.clientY < box.top + box.height / 2
      })
    }
    el.addEventListener('dragstart', e => {
      const card = e.target.closest?.('.idea-slip')
      const f = card && find(card)
      if (!f) return
      hidePill(); closeMenu()
      _drag = { idea: f.idea, card: f.card }
      e.dataTransfer.effectAllowed = 'move'
      e.dataTransfer.setData(MIME, String(f.card.id))
      setTimeout(() => card.classList.add('dragging'), 0)
    })
    el.addEventListener('dragend', () => { _drag = null; clear(); el.querySelectorAll('.dragging').forEach(x => x.classList.remove('dragging')) })
    el.addEventListener('dragover', e => {
      const files = !_drag && imagesIn(e.dataTransfer).length
      if (!_drag && !files) return
      const zone = spot(e)
      clear()
      if (!zone && !files) return
      e.preventDefault()
      e.dataTransfer.dropEffect = files ? 'copy' : 'move'
      if (!zone) return
      if (_drag?.idea && zone.dataset.drop !== undefined) {
        const next = nextCard(zone, e), last = [...zone.querySelectorAll('.idea-slip')].at(-1)
        const across = Boolean(zone.querySelector('[data-strip]'))
        const mark = next || last
        if (mark) { mark.classList.add(across ? 'dnd-x' : 'dnd-y', next ? 'dnd-before' : 'dnd-after') }
      }
      if (!(zone.id === 'idea-bits' && _drag)) zone.classList.add('idea-over')
    })
    el.addEventListener('dragleave', e => { if (!el.contains(e.relatedTarget)) clear() })
    el.addEventListener('drop', e => {
      const drag = _drag, zone = spot(e)
      const files = drag ? [] : [...(e.dataTransfer?.files || [])].filter(file => file.type.startsWith('image/'))
      const next = drag?.idea && zone?.dataset.drop !== undefined ? nextCard(zone, e) : null
      _drag = null
      clear()
      if (!drag && !files.length) return
      e.preventDefault()
      if (files.length) {
        const book = zone?.classList.contains('idea-book') ? ideaById(zone.dataset.id) : null
        addPictures(files, { idea: book || (isListShowing() ? null : _currentIdea), section: zone?.dataset.drop || 'mood' })
      } else if (zone?.classList.contains('idea-book')) moveAcross(drag.card, drag.idea, ideaById(zone.dataset.id))
      else if (zone?.dataset.drop !== undefined && drag.idea) {
        moveWithin(drag.card, drag.idea, zone.dataset.drop, next ? find(next)?.card : null)
      }
    })
  }

  // ── covers dialog ───────────────────────────────────────────
  let _coverIdea = null
  function initCoverDialog() {
    const dialog = $('idea-cover-dialog')
    dialog.addEventListener('click', async e => {
      if (e.target === dialog || e.target.closest('[data-close]')) return dialog.close()
      const idea = _coverIdea, art = e.target.closest('[data-art]')?.dataset.art, choice = e.target.closest('[data-cover]')?.dataset.cover
      if (!idea || (!art && !choice)) return
      if (choice === 'own') {
        try {
          const image = await pickFile(idea.id)
          if (!image) return
          dialog.close()
          setCover(idea, { image, own: true })
        } catch (error) { dialog.close(); failed(error) }
        return
      }
      dialog.close()
      setCover(idea, art ? { art } : choice === 'none' ? { none: true } : { art: idea.cover?.art || artFor(idea.id), auto: true })
    })
  }
  function showCovers(idea) {
    _coverIdea = idea
    const now = idea.cover && !idea.cover.auto ? idea.cover : {}
    $('idea-cover-list').innerHTML = QuillIdeaArt.GROUPS.map(group => `<h3>${esc(group.label)}</h3><div class="idea-cover-grid">${group.names.map(name => {
      const { label } = QuillIdeaArt.LIST.find(art => art.name === name)
      return `<button type="button" data-art="${name}" aria-pressed="${now.art === name}"><span class="idea-pic">${QuillIdeaArt.svg(name)}</span>${esc(label)}</button>`
    }).join('')}</div>`).join('')
    $('idea-cover-dialog').showModal()
    $('idea-cover-list').scrollTop = 0
  }

  // ── starting the novel ──────────────────────────────────────
  let _start = null   // { idea, name, kit, preview, busy } while the dialog is open
  function initStartDialog() {
    const dialog = $('idea-start-dialog')
    dialog.addEventListener('cancel', e => { if (_start?.busy) e.preventDefault() })
    dialog.addEventListener('close', () => { _start = null })
    $('idea-hatch-cancel').addEventListener('click', () => dialog.close())
    $('idea-start-back').addEventListener('click', () => { if (_start) { _start.preview = null; startPane('choose') } })
    $('idea-start-stop').addEventListener('click', () => dialog.close())
    $('idea-start-choose').addEventListener('submit', e => { e.preventDefault(); beginNovel() })
    $('idea-start-confirm').addEventListener('click', () => makeNovel(IdeaAI.readPreview()))
  }
  function startPane(pane) {
    for (const name of ['choose', 'loading', 'preview']) $(`idea-start-${name}`).hidden = name !== pane
    $('idea-start-dialog').classList.toggle('wide', pane === 'preview')
    startError('')
  }
  function startError(message) {
    for (const el of document.querySelectorAll('.idea-start-error')) el.textContent = message
  }
  function showStart() {
    const idea = _currentIdea
    if (!idea || idea.novel) return
    saveIfUnsaved()
    syncFields()
    persist(idea, { touch: false })
    _start = { idea }
    $('idea-start-name').value = titleOf(idea) === 'Untitled idea' ? '' : titleOf(idea)
    $('idea-start-rows').innerHTML = B.novelRows(idea).map(row => `<li><label><input type="checkbox" value="${row.id}" checked><span>${esc(row.label)}</span><small>${esc(row.to)}</small></label></li>`).join('')
      || '<li class="hint">Nothing to bring yet. You’ll start with an empty novel.</li>'
    $('idea-start-ai').checked = false
    startPane('choose')
    $('idea-start-dialog').showModal()
    $('idea-start-name').select()
  }
  async function beginNovel() {
    const start = _start, name = $('idea-start-name').value.trim()
    if (!start || start.busy) return
    if (!name) { startError('Give the novel a name first.'); $('idea-start-name').focus(); return }
    if (/[\\/]/.test(name) || name.startsWith('.')) return startError('A name can’t start with a full stop or contain a slash.')
    const picks = [...$('idea-start-rows').querySelectorAll('input:checked')].map(box => box.value)
    Object.assign(start, { name, kit: B.carry(start.idea, picks) })
    if (!$('idea-start-ai').checked) return makeNovel(null)

    if (!await QuillAI.hasKey()) return startError('Suggestions need AI. Connect it in Settings → AI, or untick the box to start without it.')
    // Only what the writer isn't bringing themselves.
    const { kit } = start
    const sections = new Set(['novel', 'beats', !kit.characters.length && 'characters', !kit.wbCards.length && 'worldbible'].filter(Boolean))
    startPane('loading')
    try {
      const preview = await IdeaAI.suggest(start.idea, sections, message => { $('idea-start-message').textContent = message })
      if (_start !== start) return   // cancelled while it was thinking
      preview.novel = { ...preview.novel, logline: kit.logline || preview.novel?.logline || '' }
      IdeaAI.renderPreview(preview)
      startPane('preview')
    } catch (error) {
      if (_start !== start) return
      startPane('choose')
      startError(error.name === 'AbortError' ? 'That took too long. Try again, or start without suggestions.' : `AI error: ${error.message}`)
    }
  }
  async function makeNovel(preview) {
    const start = _start
    if (!start?.kit || start.busy) return
    const { idea, name, kit } = start
    start.busy = true
    const buttons = $('idea-start-dialog').querySelectorAll('.btn.primary')
    buttons.forEach(button => { button.disabled = true })
    const result = await window.quill.hatchIdeaCommit({
      name, ideaId: idea.id,
      novel: { ...(preview?.novel || {}), logline: preview ? preview.novel?.logline : kit.logline },
      characters: [...kit.characters, ...(preview?.characters || [])],
      wbCards: [...kit.wbCards, ...(preview?.wbCards || [])],
      beats: preview?.beats || [], beatTemplate: preview?.beatTemplate || 'generic',
      scenes: kit.scenes, scraps: kit.scraps, pictures: kit.pictures,
    }).catch(error => ({ ok: false, error: error.message.replace(/^Error invoking remote method '[^']*': (Error: )?/, '') }))
    start.busy = false
    buttons.forEach(button => { button.disabled = false })
    if (!result.ok) return startError(result.error || 'The novel could not be started.')
    idea.novel = result.novel
    $('idea-start-dialog').close()
    await Tree.refresh()
    App.loadDashboard()
    await App.openNovelWorkspace(result.path, 'overview')
    refreshLists()
    toast(result.warning ? `${name} is ready, but the idea could not be linked to it: ${result.warning}`
      : `${name} is a novel now. The idea is still in Ideas, under Became novels.`)
  }

  function renderNovelLink() {
    const idea = _currentIdea, link = $('idea-novel-link')
    $('idea-start-btn').hidden = Boolean(idea.novel)
    link.hidden = !idea.novel
    if (!idea.novel) return
    const show = (text, button, action) => {
      link.innerHTML = `<span>${text}</span><button class="btn" type="button">${button}</button>`
      link.lastElementChild.addEventListener('click', action)
    }
    show(`This idea became <b>${esc(idea.novel.title)}</b>. The idea stays here as you left it.`, 'Open the novel', () => openNovel(idea))
    window.quill.ideaNovel(idea.novel).then(found => {
      if (idea !== _currentIdea || !idea.novel) return
      if (!found?.path) show(`This idea became <b>${esc(idea.novel.title)}</b>, which isn’t in your library now.`, 'Make it a book idea again', () => unlinkNovel(idea))
      else if (found.title !== idea.novel.title) link.querySelector('b').textContent = found.title
    }).catch(() => {})
  }
  async function openNovel(idea) {
    const found = await window.quill.ideaNovel(idea.novel).catch(() => null)
    if (!found?.path) return toast(`${idea.novel.title} isn’t in your library now.`)
    leaveIdea()
    view().classList.add('no-idea')
    await App.openNovelWorkspace(found.path, 'overview')
  }
  async function unlinkNovel(idea) {
    const was = idea.novel
    if (idea === _currentIdea) syncFields()
    delete idea.novel
    await persist(idea)
    if (idea === _currentIdea) renderNovelLink()
    refreshLists()
    toast('Back with your book ideas', async () => { idea.novel = was; await persist(idea); if (idea === _currentIdea) renderNovelLink(); refreshLists() })
  }

  return {
    init, loadIdeas, showList, openIdea, openNewIdea: createNewIdea, createFromInbox, flushPending, ideaMenu,
    setIdeaStatus, updateIdeaTitle, duplicateIdea, deleteIdeaById,
    getCurrentIdeaId: () => _currentIdea?.id || null,
    looseCount: () => _bits.length,
  }
})()

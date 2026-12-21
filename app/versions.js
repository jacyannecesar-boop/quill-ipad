/* versions.js — "Version 2" of a scene.
 *
 * A rewrite is written beside the scene instead of over it. The scene in the book stays as it is
 * (its words, revision notes and stats untouched) while the writer works on the new version in
 * its own view: the scene on the left, read-only and with its revision notes showing, the new
 * version on the right. "Use in the Book" swaps it in; what was in the book is kept as a
 * version, never sent to Trash. Compare (merge-review.js) shows every change and lets the
 * writer mix the two.
 *
 * Versions live in `.<scene>.versions/` beside the scene (main.js, "Scene versions"). The right
 * pane is its own editor (QuillVersionEditor, src/editor/version-instance.js), so the scene
 * editor's path, autosave and word deltas never see a version.
 */
const Versions = (() => {
  const $ = id => document.getElementById(id)
  const esc = text => escapeHtml(text)
  const LAYOUT_KEY = 'quill_versions_layout'
  const n = (count, one, many = `${one}s`) => `${Number(count || 0).toLocaleString()} ${count === 1 ? one : many}`

  let _rel = null          // the scene
  let _version = null      // the version open on the right
  let _live = null         // { number, label, title, body, words }
  let _open = false
  let _lastSaved = ''
  let _timer = null
  let _saving = null
  let _failed = false

  const sceneTitle = rel => _live?.title || String(rel || '').split('/').pop().replace(/\.md$/, '')

  // ── the right-hand editor ───────────────────────────────────────────────────
  function newWords() {
    const editor = window.QuillVersionEditor?.editor()
    if (!editor) return 0
    return QuillWords.countWords(editor.state.doc.textBetween(0, editor.state.doc.content.size, '\n', ''))
  }

  function setSaveState(text, error = false) {
    const node = $('versions-save-state')
    if (!node) return
    node.textContent = text
    node.classList.toggle('error', error)
  }

  function changed() {
    $('versions-new-wc').textContent = n(newWords(), 'word')
    clearTimeout(_timer)
    _timer = setTimeout(save, 700)
    setSaveState('Saving…')
  }

  async function save() {
    clearTimeout(_timer)
    _timer = null
    if (!_open || !_rel || !_version) return true
    const body = window.QuillVersionEditor.getMarkdown()
    if (body == null) return true
    if (body === _lastSaved && !_failed) { setSaveState('Saved · not in the book yet'); return true }
    const request = window.quill.saveSceneVersion({ rel: _rel, id: _version.id, body })
      .catch(error => ({ ok: false, error: error.message }))
    _saving = request
    const result = await request
    if (_saving === request) _saving = null
    if (!result?.ok) {
      _failed = true
      setSaveState(`Not saved: ${result?.error || 'unknown error'}`, true)
      return false
    }
    _failed = false
    _lastSaved = body
    setSaveState('Saved · not in the book yet')
    return true
  }

  // Called by App.flushPendingWork before anything that reads or moves files.
  async function flush() {
    if (_timer || (_open && window.QuillVersionEditor?.getMarkdown() !== _lastSaved)) return save()
    if (_saving) await _saving
    return true
  }

  // Leaving the view (App.showView). The last keystrokes are saved even if nobody awaited flush.
  function close() {
    if (!_open) return
    const body = window.QuillVersionEditor?.getMarkdown()
    clearTimeout(_timer)
    _timer = null
    if (_rel && _version && body != null && body !== _lastSaved) {
      window.quill.saveSceneVersion({ rel: _rel, id: _version.id, body }).catch(() => {})
    }
    window.QuillVersionEditor?.destroy()
    _open = false
  }

  // ── the view ────────────────────────────────────────────────────────────────
  function applyLayout(layout) {
    const value = layout === 'solo' ? 'solo' : 'split'
    $('versions-panes').dataset.layout = value
    document.querySelectorAll('#versions-header [data-layout]').forEach(button => {
      const on = button.dataset.layout === value
      button.classList.toggle('on', on)
      button.setAttribute('aria-checked', String(on))
    })
    try { localStorage.setItem(LAYOUT_KEY, value) } catch {}
  }

  function drawHeader() {
    const kept = _version.kind === 'kept'
    $('versions-title').textContent = `${sceneTitle(_rel)} — ${_version.label}`
    $('versions-sub').textContent = kept
      ? `An earlier version, kept when it was replaced. ${_live.label} is in the book.`
      : `${_version.from === 'blank' ? 'Started blank' : 'Started from a copy'}. ${_live.label} stays in the book until you use this one.`
    $('versions-old-label').textContent = _live.label
    $('versions-new-label').textContent = _version.label
    $('versions-use').textContent = kept ? `Restore ${_version.label}` : 'Use in the Book'
    $('versions-discard').textContent = kept ? 'Move to Trash…' : 'Discard…'
  }

  async function open(rel, id) {
    await App.flushPendingWork?.()
    const data = await window.quill.getSceneVersion({ rel, id }).catch(error => ({ ok: false, error: error.message }))
    if (!data?.ok) { alert(data?.error || 'Quill could not open that version.'); return false }
    close()
    _rel = rel
    _version = data.version
    _live = data.live
    App.showView('versions')
    _open = true
    // Both sides in the scene's manuscript font and the writer's text size, as in the editor.
    const view = $('view-versions')
    const font = $('editor-inner')?.dataset.font
    if (font) view.dataset.font = font; else delete view.dataset.font
    const size = parseInt($('entry-body')?.style.fontSize, 10)
    if (size) view.style.setProperty('--editor-size', `${size}px`)
    drawHeader()
    applyLayout((() => { try { return localStorage.getItem(LAYOUT_KEY) } catch { return null } })())
    const old = $('versions-old')
    old.innerHTML = _live.body.trim()
      ? window.QuillMd.renderMarkdownHtml(_live.body, { showNotes: true })
      : '<p class="versions-empty">This scene has no words yet.</p>'
    $('versions-old-wc').textContent = n(_live.words, 'word')
    window.QuillVersionEditor.open($('versions-new'), data.body, {
      onUpdate: changed,
      placeholder: data.version.from === 'blank' ? `Write ${data.version.label} here. ${_live.label} is on the left.` : 'Write the new version…',
    })
    // The editor may normalise the Markdown it was given; that is not an edit.
    _lastSaved = window.QuillVersionEditor.getMarkdown() ?? data.body
    _failed = false
    $('versions-new-wc').textContent = n(newWords(), 'word')
    setSaveState(data.version.kind === 'kept' ? 'Kept version · not in the book' : 'Saved · not in the book yet')
    $('versions-old').closest('.versions-scroll').scrollTop = 0
    requestAnimationFrame(() => window.QuillVersionEditor.focus(data.body ? 'start' : 'end'))
    return true
  }

  // Back to the scene, reloaded from disk so it shows whatever is in the book now.
  async function backToScene() {
    const rel = _rel
    if (!(await flush())) return
    close()
    await Tree.refresh?.()
    if (rel) await App.openFile(rel)
  }

  async function useInBook() {
    if (!_rel || !_version) return
    const kept = _version.kind === 'kept'
    const message = kept
      ? `Put ${_version.label} back in the book? ${_live.label} is kept under Versions.`
      : `Put ${_version.label} in the book? ${_live.label} is kept under Versions, so you can always go back.\n\nToday’s word count counts the change, as if you had typed it.`
    if (!confirm(message)) return
    if (!(await flush())) return
    const rel = _rel
    const result = await window.quill.useSceneVersion({ rel, id: _version.id }).catch(error => ({ ok: false, error: error.message }))
    if (!result?.ok) { alert(result?.error || 'Nothing was changed.'); return }
    close()
    await Tree.refresh?.()
    await App.openFile(rel)
    toast(`${result.liveLabel} is in the book. ${result.kept.label} is kept under Versions.`)
  }

  async function compare() {
    if (!_rel || !_version) return
    if (!(await flush())) return
    const rel = _rel
    await MergeReview.compareVersion({
      rel, id: _version.id,
      onApplied: async () => { close(); await Tree.refresh?.(); await App.openFile(rel) },
    })
  }

  async function discard() {
    if (!_rel || !_version) return
    const what = _version.kind === 'kept' ? `${_version.label} (a kept version)` : `${_version.label}`
    if (!confirm(`Move ${what} to Trash? The scene in the book doesn’t change, and you can restore the version from Trash.`)) return
    if (!(await flush())) return
    const rel = _rel
    const result = await window.quill.trashSceneVersion({ rel, id: _version.id }).catch(error => ({ ok: false, error: error.message }))
    if (!result?.ok) { alert(result?.error || 'Nothing was changed.'); return }
    close()
    await Tree.refresh?.()
    await App.openFile(rel)
  }

  async function rename() {
    if (!_rel || !_version) return
    const label = await App.requestName({ title: 'Rename version', value: _version.label, confirmLabel: 'Rename' })
    if (!label || label === _version.label) return
    const result = await window.quill.renameSceneVersion({ rel: _rel, id: _version.id, label }).catch(error => ({ ok: false, error: error.message }))
    if (!result?.ok) { alert(result?.error || 'Could not rename the version.'); return }
    _version = result.version
    drawHeader()
    Tree.refresh?.()
  }

  // ── starting one ────────────────────────────────────────────────────────────
  function askHowToStart({ number, title }) {
    const modal = $('version-start-modal')
    const name = $('version-start-name')
    $('version-start-title').textContent = `Start Version ${number} of “${title}”`
    name.value = ''
    name.placeholder = `Name (optional): Version ${number}`
    modal.classList.add('show')
    return new Promise(resolve => {
      const finish = value => {
        modal.classList.remove('show')
        modal.onclick = null
        name.onkeydown = null
        resolve(value)
      }
      modal.onclick = event => {
        const choice = event.target.closest('.version-start-choice')
        if (choice) finish({ from: choice.dataset.from, label: name.value.trim() })
        else if (event.target === modal || event.target.id === 'version-start-cancel') finish(null)
      }
      name.onkeydown = event => {
        if (event.key === 'Escape') finish(null)
        if (event.key === 'Enter') finish({ from: 'copy', label: name.value.trim() })
      }
      requestAnimationFrame(() => modal.querySelector('.version-start-choice')?.focus())
    })
  }

  async function start(rel) {
    await App.flushPendingWork?.()
    const list = await window.quill.getSceneVersions(rel).catch(() => null)
    if (!list?.ok) { alert(list?.error || 'Quill could not read this scene.'); return false }
    const number = Math.max(list.live, ...list.versions.map(version => version.number)) + 1
    const file = await window.quill.getFile(rel).catch(() => null)
    const choice = await askHowToStart({ number, title: file?.meta?.title || rel.split('/').pop().replace(/\.md$/, '') })
    if (!choice) return false
    const result = await window.quill.startSceneVersion({ rel, from: choice.from, label: choice.label })
      .catch(error => ({ ok: false, error: error.message }))
    if (!result?.ok) { alert(result?.error || 'Quill could not start a new version.'); return false }
    await Tree.refresh?.()
    return open(rel, result.version.id)
  }

  // ── the scene editor's banner ───────────────────────────────────────────────
  // A scene with a version in progress says so above its text, so the writer never forgets
  // the rewrite waiting beside it.
  async function sceneOpened(rel) {
    const list = rel ? await window.quill.getSceneVersions(rel).catch(() => null) : null
    if (typeof Editor !== 'undefined' && Editor.currentPath?.() !== rel) return
    let banner = $('version-banner')
    const draft = list?.ok ? list.versions.find(version => version.kind === 'draft') : null
    if (!draft) { if (banner) banner.hidden = true; return }
    if (!banner) {
      banner = document.createElement('div')
      banner.id = 'version-banner'
      banner.className = 'version-banner'
      $('entry-body')?.before(banner)
    }
    banner.hidden = false
    banner.innerHTML = `<span class="version-banner-icon" aria-hidden="true">✎</span>
      <span class="version-banner-text"><strong>${esc(draft.label)}</strong> is in progress · ${esc(n(draft.words, 'word'))} · not in the book yet. This is ${esc(list.liveLabel)}.</span>
      <button type="button" class="btn sm" data-version-act="open">Open side by side</button>
      <button type="button" class="btn sm" data-version-act="compare">Compare…</button>`
    banner.querySelector('[data-version-act="open"]').onclick = () => open(rel, draft.id)
    banner.querySelector('[data-version-act="compare"]').onclick = async () => {
      await App.flushPendingWork?.()
      MergeReview.compareVersion({ rel, id: draft.id, onApplied: async () => { await Tree.refresh?.(); await App.openFile(rel) } })
    }
  }

  // ── the Snapshots window ────────────────────────────────────────────────────
  async function renderHistory(container, rel) {
    if (!container) return
    const list = rel ? await window.quill.getSceneVersions(rel).catch(() => null) : null
    if (!list?.ok) { container.innerHTML = ''; return }
    const row = version => `<div class="snapshot-version" data-version="${esc(version.id)}">
        <div class="snapshot-version-copy">
          <strong>${esc(version.label)}</strong>
          <span>${esc(version.kind === 'draft' ? 'In progress' : `Kept ${version.replaced ? new Date(version.replaced).toLocaleDateString() : ''}`)} · ${esc(n(version.words, 'word'))}</span>
        </div>
        <button type="button" class="btn sm" data-version-act="open">Open</button>
        ${version.kind === 'kept' ? '<button type="button" class="btn sm" data-version-act="restore">Restore</button>' : ''}
      </div>`
    container.innerHTML = `<div class="snapshot-versions-head">
        <strong>Versions</strong>
        <span>${esc(list.liveLabel)} is in the book.</span>
        <button type="button" class="btn sm" data-version-act="start">Start a new version…</button>
      </div>
      ${list.versions.map(row).join('') || '<div class="snapshot-versions-empty">Rewriting this scene? Start a new version: it’s written beside the scene, and the scene stays in the book until you swap.</div>'}`
    const closeModal = () => $('snapshot-modal')?.classList.remove('show')
    container.querySelector('[data-version-act="start"]').onclick = () => { closeModal(); start(rel) }
    container.querySelectorAll('[data-version]').forEach(item => {
      const id = item.dataset.version
      item.querySelector('[data-version-act="open"]').onclick = () => { closeModal(); open(rel, id) }
      const restore = item.querySelector('[data-version-act="restore"]')
      if (restore) restore.onclick = async () => { closeModal(); if (await open(rel, id)) useInBook() }
    })
  }

  // ── small things ────────────────────────────────────────────────────────────
  let _toastTimer = null
  function toast(message) {
    let node = $('rv-toast')
    if (!node) {
      node = document.createElement('div')
      node.id = 'rv-toast'
      node.setAttribute('role', 'status')
      document.body.appendChild(node)
    }
    node.innerHTML = `<span>${esc(message)}</span>`
    node.classList.add('show')
    clearTimeout(_toastTimer)
    _toastTimer = setTimeout(() => node.classList.remove('show'), 6000)
  }

  function init() {
    $('versions-back')?.addEventListener('click', backToScene)
    $('versions-use')?.addEventListener('click', useInBook)
    $('versions-compare')?.addEventListener('click', compare)
    $('versions-discard')?.addEventListener('click', discard)
    $('versions-rename')?.addEventListener('click', rename)
    document.querySelectorAll('#versions-header [data-layout]').forEach(button => {
      button.addEventListener('click', () => applyLayout(button.dataset.layout))
    })
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init)
  else init()

  return {
    start, open, close, flush, sceneOpened, renderHistory,
    isOpen: () => _open, current: () => (_open ? { rel: _rel, id: _version?.id } : null),
  }
})()

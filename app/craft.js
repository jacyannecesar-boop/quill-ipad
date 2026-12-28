/* craft.js — the Craft guides: a page (#view-craft) and a compact copy in the Reference panel.
 *
 * The words are in ../craft.js (window.QuillCraft). One renderer draws both places:
 *   Craft.open()                     the page, on the guide used last
 *   Craft.mount(el, { compact })     a guide inside any element (the panel passes compact)
 * Your passages are Style Lab's saved passages with this guide's id in their `guides` list.
 */
const Craft = (() => {
  const LAST_KEY = 'quill_craft_last'
  const { GUIDES, SOURCES, PASSAGES } = window.QuillCraft
  const esc = s => escapeHtml(String(s == null ? '' : s))
  // Classic texts mark italics with _underscores_, as Project Gutenberg does.
  const prose = text => esc(text).split(/\n\n+/).map(p => `<p>${p.replace(/_([^_]+)_/g, '<em>$1</em>')}</p>`).join('')
  let draft = { author: '', source: '', text: '' }   // a half-typed passage survives changing guides

  function lastGuide() {
    let id = ''
    try { id = localStorage.getItem(LAST_KEY) || '' } catch {}
    return window.QuillCraft.guide(id) ? id : GUIDES[0].id
  }
  function remember(id) { try { localStorage.setItem(LAST_KEY, id) } catch {} }

  const credit = id => {
    const s = SOURCES[id]
    return s ? `<span class="craft-credit">${esc(s.author)}, ${s.book ? `<em>${esc(s.title)}</em>` : `“${esc(s.title)}”`}</span>` : ''
  }

  const reminderHTML = r => `
    <details class="craft-reminder">
      <summary>${esc(r.say)}</summary>
      <p>${esc(r.more)}</p>${credit(r.source)}
    </details>`

  const classicHTML = id => {
    const p = PASSAGES[id]
    return `
      <article class="card static craft-passage">
        <div class="card-title">${esc(p.author)} · <em>${esc(p.work)}</em></div>
        <div class="card-meta">${esc(p.where)}</div>
        <blockquote>${prose(p.text)}</blockquote>
        <ul class="craft-notes">${p.notes.map(n => `<li><q>${esc(n.at)}</q> ${esc(n.note)}</li>`).join('')}</ul>
      </article>`
  }

  const ownHTML = p => `
    <article class="card static craft-passage" data-own="${esc(p.id)}">
      <div class="card-title">${esc(p.author)}${p.source ? ` · <em>${esc(p.source)}</em>` : ''}</div>
      <blockquote>${prose(p.text || '')}</blockquote>
      <div class="btn-row">
        <button type="button" class="btn sm" data-study="${esc(p.id)}">Study this passage →</button>
        <button type="button" class="btn ghost sm" data-untag="${esc(p.id)}">Take out of this guide</button>
      </div>
    </article>`

  function section(name, title, body, { compact, open }) {
    return compact
      ? `<details class="craft-fold" data-craft-section="${name}"${open ? ' open' : ''}><summary>${title}</summary>${body}</details>`
      : `<section class="section" data-craft-section="${name}"><h2 class="section-label">${title}</h2>${body}</section>`
  }

  function guideHTML(g, compact) {
    const part = (name, title, body, open = false) => section(name, title, body, { compact, open })
    return [
      part('before', 'Before you write', `<ul class="craft-list">${g.questions.map(q => `<li>${esc(q)}</li>`).join('')}</ul>`, true),
      part('reminders', 'Reminders', g.reminders.map(reminderHTML).join(''), true),
      part('sentences', 'On the sentence level', `<ul class="craft-list">${g.sentences.map(s => `<li>${esc(s)}</li>`).join('')}</ul>`),
      part('fixes', 'When it isn’t working', `<dl class="craft-fixes">${g.fixes.map(([sign, cure]) => `<div><dt>${esc(sign)}</dt><dd>${esc(cure)}</dd></div>`).join('')}</dl>`),
      part('examples', 'Examples', g.examples.map(classicHTML).join('')),
      part('own', 'Your passages', '<div data-craft-own></div>'),
      part('practise', 'Practise this', `
        <div class="craft-practise">${g.drills.map(d => `
          <div><button type="button" class="btn sm" data-drill="${esc(d.drill)}">${esc(StyleLab.kit.DRILLS[d.drill].name)}</button><span class="hint">${esc(d.why)}</span></div>`).join('')}
          <div><button type="button" class="btn sm" data-build>Build a Scene</button><span class="hint" data-build-hint>Work out who wants what, and what turns, before you draft.</span></div>
        </div>`),
    ].join('')
  }

  function mount(el, { compact = false, id = lastGuide() } = {}) {
    const g = window.QuillCraft.guide(id)
    remember(id)
    el.classList.add('craft')
    el.classList.toggle('compact', compact)
    el.dataset.guide = id
    const picker = compact
      ? `<select class="field" data-craft-pick aria-label="Craft guide">${GUIDES.map(x => `<option value="${esc(x.id)}"${x.id === id ? ' selected' : ''}>${esc(x.title)}</option>`).join('')}</select>`
      : `<div class="page-head"><h1 class="page-title">Craft</h1><p class="page-sub">What to think about before a scene, and what to try when it isn’t working. To keep a guide beside your writing, open the Reference panel (⌘R) and choose Craft.</p></div>
         <div class="chip-row" role="group" aria-label="Craft guides">${GUIDES.map(x => `<button type="button" class="chip" data-craft-guide="${esc(x.id)}" aria-pressed="${x.id === id}">${esc(x.title)}</button>`).join('')}</div>
         <p class="craft-line">${esc(g.line)}</p>`
    el.innerHTML = picker + guideHTML(g, compact)

    const go = next => {
      mount(el, { compact, id: next })
      el.querySelector(compact ? '[data-craft-pick]' : `[data-craft-guide="${next}"]`)?.focus()
    }
    el.querySelectorAll('[data-craft-guide]').forEach(b => { b.onclick = () => go(b.dataset.craftGuide) })
    const pick = el.querySelector('[data-craft-pick]')
    if (pick) pick.onchange = () => go(pick.value)
    el.querySelectorAll('[data-drill]').forEach(b => {
      b.onclick = async () => { await App.openFolder('Style Lab', 'stylelab'); StyleLab.openDrill(b.dataset.drill) }
    })
    el.querySelector('[data-build]').onclick = async () => {
      const why = await QuillHelp.run('buildScene')
      if (why) el.querySelector('[data-build-hint]').textContent = `${why}, then come back to this.`
    }
    return renderOwn(el, id, compact)
  }

  async function renderOwn(el, id, compact) {
    const box = el.querySelector('[data-craft-own]')
    const all = await window.quill.getStyleLabPassages().catch(() => [])
    if (!box.isConnected) return
    const mine = all.filter(p => (p.guides || []).includes(id))
    const others = all.filter(p => !(p.guides || []).includes(id))
    const adder = compact
      ? '<button type="button" class="btn sm" data-own-page>Add a passage</button>'
      : `<div class="craft-add">
          ${others.length ? `<div class="btn-row"><select class="field auto" data-own-pick aria-label="A passage you’ve saved"><option value="">Choose one you’ve saved…</option>${others.map(p =>
            `<option value="${esc(p.id)}">${esc([p.author, p.source].filter(Boolean).join(', '))}: ${esc(String(p.text || '').slice(0, 50))}…</option>`).join('')}</select></div>` : ''}
          <details${draft.text ? ' open' : ''}><summary>Paste a passage</summary>
            <textarea class="field" rows="5" data-own-field="text" aria-label="Passage" placeholder="A passage that does this well">${esc(draft.text)}</textarea>
            <div class="btn-row">
              <input class="field auto" data-own-field="author" aria-label="Author" placeholder="Author" value="${esc(draft.author)}">
              <input class="field auto" data-own-field="source" aria-label="Book" placeholder="Book" value="${esc(draft.source)}">
              <button type="button" class="btn primary" data-own-save>Save to this guide</button>
            </div>
          </details>
          <p class="hint" data-own-status role="status"></p>
        </div>`
    box.innerHTML = (mine.length ? mine.map(ownHTML).join('') : '<p class="hint">None yet. Add passages from books you love that do this well.</p>') + adder

    const status = text => { const s = box.querySelector('[data-own-status]'); if (s) s.textContent = text }
    const change = async action => {
      try {
        const result = await action()
        if (!result?.ok) throw new Error(result?.error || 'It could not be saved.')
        await renderOwn(el, id, compact)
        return true
      } catch (error) { status(`Not saved. ${error.message}`); return false }
    }
    box.querySelectorAll('[data-study]').forEach(b => { b.onclick = () => StyleLab.startStudyWithPassage(all.find(p => p.id === b.dataset.study)) })
    box.querySelectorAll('[data-untag]').forEach(b => { b.onclick = () => change(() => window.quill.tagStyleLabPassage({ id: b.dataset.untag, guide: id, on: false })) })
    if (compact) { box.querySelector('[data-own-page]').onclick = () => { remember(id); App.openCraft() }; return }
    const saved = box.querySelector('[data-own-pick]')
    if (saved) saved.onchange = () => saved.value && change(() => window.quill.tagStyleLabPassage({ id: saved.value, guide: id, on: true }))
    box.querySelectorAll('[data-own-field]').forEach(f => { f.oninput = () => { draft[f.dataset.ownField] = f.value } })
    box.querySelector('[data-own-save]').onclick = async () => {
      if (!draft.text.trim()) { status('Paste a passage first.'); return }
      const kept = draft
      draft = { author: '', source: '', text: '' }
      if (!await change(() => window.quill.saveStyleLabPassage({ ...kept, guides: [id] }))) draft = kept
    }
  }

  const open = () => mount(document.getElementById('craft-inner'))

  return { open, mount }
})()

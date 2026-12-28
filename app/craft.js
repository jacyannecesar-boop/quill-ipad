/* craft.js — the Craft guides: a page (#view-craft) and a compact copy in the Reference panel.
 *
 * The words are in ../craft.js (window.QuillCraft). One renderer draws both places:
 *   Craft.open()                     the page, on the guide used last
 *   Craft.mount(el, { compact })     a guide inside any element (the panel passes compact)
 * Exercises, and examples from the writer's own books, come from sets they import (../craft.js,
 * checkPack); Quill ships with none. Imported examples come first and fold the classics away.
 * Your passages are Style Lab's saved passages with this guide's id in their `guides` list.
 */
const Craft = (() => {
  const LAST_KEY = 'quill_craft_last'
  const { GUIDES, SOURCES, PASSAGES } = window.QuillCraft
  const esc = s => escapeHtml(String(s == null ? '' : s))
  // Classic texts mark italics with _underscores_, as Project Gutenberg does.
  const prose = text => esc(text).split(/\n\n+/).map(p => `<p>${p.replace(/_([^_]+)_/g, '<em>$1</em>')}</p>`).join('')
  let draft = { author: '', source: '', text: '' }   // a half-typed passage survives changing guides

  let writing = null   // { pack, exercise, part } while an exercise is open to write

  function lastGuide() {
    let id = ''
    try { id = localStorage.getItem(LAST_KEY) || '' } catch {}
    return id === 'exercises' || window.QuillCraft.guide(id) ? id : GUIDES[0].id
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

  const exampleHTML = p => `
      <article class="card static craft-passage"${p.id ? ` data-example="${esc(p.id)}"` : ''}>
        <div class="card-title">${esc(p.author)} · <em>${esc(p.work)}</em></div>
        ${p.where ? `<div class="card-meta">${esc(p.where)}</div>` : ''}
        <blockquote>${prose(p.text)}</blockquote>
        ${p.notes.length ? `<ul class="craft-notes">${p.notes.map(n => `<li><q>${esc(n.at)}</q> ${esc(n.note)}</li>`).join('')}</ul>` : ''}
      </article>`
  const classicsHTML = g => g.examples.map(id => exampleHTML(PASSAGES[id])).join('')

  const ownHTML = p => `
    <article class="card static craft-passage" data-own="${esc(p.id)}">
      <div class="card-title">${esc(p.author)}${p.source ? ` · <em>${esc(p.source)}</em>` : ''}</div>
      <blockquote>${prose(p.text || '')}</blockquote>
      <div class="btn-row">
        <button type="button" class="btn sm" data-study="${esc(p.id)}">Study this passage →</button>
        <button type="button" class="btn ghost sm" data-untag="${esc(p.id)}">Take out of this guide</button>
      </div>
    </article>`

  // ── Exercises ───────────────────────────────────────────────
  const packs = () => window.quill.craftPacks().catch(() => [])
  const draftKey = w => `quill_craft_draft:${w.pack.id}:${w.exercise.id}:${w.part}`
  const readDraft = w => { try { return localStorage.getItem(draftKey(w)) || '' } catch { return '' } }
  function keepDraft(w, text) {
    try { if (text) localStorage.setItem(draftKey(w), text); else localStorage.removeItem(draftKey(w)); return true } catch { return false }
  }
  const taskHTML = text => esc(text).split(/\n+/).map(p => `<p>${p}</p>`).join('')
  const whereHTML = (pack, ex) => `<span class="craft-credit">${pack.author ? `${esc(pack.author)}, ` : ''}<em>${esc(pack.title)}</em>${ex.chapter ? `, “${esc(ex.chapter)}”` : ''}${ex.page ? `, ${esc(ex.page)}` : ''}</span>`

  const partHTML = (part, i, ex, pack) => `
    <div class="craft-part">
      ${part.title || part.optional ? `<h4>${esc(part.title)}${part.optional ? ' <span class="hint">Optional</span>' : ''}</h4>` : ''}
      ${taskHTML(part.task)}
      ${part.words ? `<p class="hint">Length: ${esc(part.words)}</p>` : ''}
      ${part.subject ? `<p class="hint">Try: ${esc(part.subject)}</p>` : ''}
      <button type="button" class="btn sm" data-write="${esc(`${pack.id} ${ex.id} ${i}`)}">${readDraft({ pack, exercise: ex, part: i }) ? 'Keep writing' : 'Write this'}</button>
    </div>`

  const exerciseHTML = (ex, pack) => `
    <details class="craft-exercise" data-exercise="${esc(ex.id)}">
      <summary>${esc(ex.title)}</summary>
      ${ex.aim ? `<p class="craft-aim">${esc(ex.aim)}</p>` : ''}
      ${ex.parts.map((part, i) => partHTML(part, i, ex, pack)).join('')}
      ${whereHTML(pack, ex)}
    </details>`

  function wireWriting(box, all) {
    box.querySelectorAll('[data-write]').forEach(b => {
      b.onclick = () => {
        const [packId, exerciseId, part] = b.dataset.write.split(' ')
        const pack = all.find(p => p.id === packId)
        writing = { pack, exercise: pack.exercises.find(x => x.id === exerciseId), part: Number(part), from: lastGuide() }
        App.openCraft()
      }
    })
  }

  // In a scene guide: the imported exercises and examples that suit it. The Exercises section stays
  // hidden until there are some.
  async function renderMatching(el, id) {
    const all = await packs()
    const box = el.querySelector('[data-craft-exercises]')
    if (!box?.isConnected) return
    const html = all.flatMap(pack => pack.exercises.filter(ex => ex.guides.includes(id)).map(ex => exerciseHTML(ex, pack))).join('')
    box.innerHTML = html
    box.closest('[data-craft-section]').hidden = !html
    wireWriting(box, all)
    const mine = all.flatMap(pack => pack.examples.filter(p => p.guides.includes(id)))
    if (mine.length) el.querySelector('[data-craft-examples]').innerHTML = `${mine.map(exampleHTML).join('')}
      <details class="craft-reminder craft-classics"><summary>Classic examples</summary>${classicsHTML(window.QuillCraft.guide(id))}</details>`
  }

  const counted = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
  // Where a set's examples went, since they show in the guides and not here.
  function examplesHTML(pack) {
    if (!pack.examples.length) return ''
    const names = GUIDES.filter(g => pack.examples.some(p => p.guides.includes(g.id))).map(g => g.title)
    return `<p class="hint">${counted(pack.examples.length, 'example')}, in: ${names.map(esc).join(', ')}.</p>`
  }

  // The Exercises tab: every imported set, in its own order, under its chapters.
  async function renderExercises(box, compact, message = '') {
    const all = await packs()
    if (!box.isConnected) return
    const sets = all.map(pack => {
      let chapter = null
      const items = pack.exercises.map(ex => {
        const head = ex.chapter && ex.chapter !== chapter ? `<h3 class="craft-chapter">${esc(ex.chapter)}</h3>` : ''
        chapter = ex.chapter
        return head + exerciseHTML(ex, pack)
      }).join('')
      return `<section class="section" data-pack="${esc(pack.id)}">
        <h2 class="section-label">${esc(pack.title)}${compact ? '' : `<span class="section-actions"><button type="button" class="btn ghost sm" data-remove="${esc(pack.id)}">Remove…</button></span>`}</h2>${examplesHTML(pack)}${items}</section>`
    }).join('')
    box.innerHTML = `
      ${all.length ? '' : '<p class="hint craft-empty">Nothing imported yet. Import a file of exercises from a craft book you own, or of examples from novels you like. They’re kept in your library and nowhere else.</p>'}
      ${sets}
      ${compact ? '' : `<div class="btn-row craft-import"><button type="button" class="btn${all.length ? '' : ' primary'}" data-import>Import…</button><span class="hint" role="status" data-import-status>${esc(message)}</span></div>`}`
    wireWriting(box, all)
    if (compact) return
    const status = text => { box.querySelector('[data-import-status]').textContent = text }
    box.querySelector('[data-import]').onclick = async () => {
      try {
        let result = await window.quill.craftImportPack({})
        if (result.exists) {
          if (!confirm(`You already have “${result.title}”. Replace it with this file? Your writing is kept.`)) return
          result = await window.quill.craftImportPack({ filePath: result.filePath, replace: true })
        }
        if (result.canceled) return
        if (!result.ok) { status(`Not imported. ${result.error}`); return }
        renderExercises(box, compact, `Imported ${[result.exercises && counted(result.exercises, 'exercise'), result.examples && counted(result.examples, 'example')].filter(Boolean).join(' and ')}.`)
      } catch (error) { status(`Not imported. ${error.message}`) }
    }
    box.querySelectorAll('[data-remove]').forEach(b => {
      b.onclick = async () => {
        const pack = all.find(p => p.id === b.dataset.remove)
        if (!confirm(`Remove “${pack.title}” from Craft? What you’ve saved in Recent reps stays.`)) return
        try { await window.quill.craftRemovePack({ id: pack.id }); renderExercises(box, compact) } catch (error) { status(`Not removed. ${error.message}`) }
      }
    })
  }

  function renderWriting(el) {
    const w = writing
    const part = w.exercise.parts[w.part]
    const name = [w.exercise.title, part.title].filter(Boolean).join(': ')
    el.className = 'craft'
    el.dataset.guide = 'writing'
    el.innerHTML = `
      <button type="button" class="btn ghost sm page-back" data-back>‹ Craft</button>
      <div class="page-head"><h1 class="page-title it long">${esc(name)}</h1></div>
      <div class="craft-part">${taskHTML(part.task)}
        ${part.subject ? `<p class="hint">Try: ${esc(part.subject)}</p>` : ''}</div>
      <textarea class="field craft-writer" data-writer spellcheck="true" aria-label="Your writing" placeholder="Write here. It’s kept as you go."></textarea>
      <div class="btn-row">
        <button type="button" class="btn primary" data-save>Save to Recent reps</button>
        <button type="button" class="btn ghost" data-clear>Clear</button>
        <span class="hint" data-count></span><span class="hint" role="status" data-status></span>
      </div>
      ${part.ask.length ? `<section class="section"><h2 class="section-label">When you’ve finished</h2><ul class="craft-list">${part.ask.map(q => `<li>${esc(q)}</li>`).join('')}</ul></section>` : ''}
      ${whereHTML(w.pack, w.exercise)}`
    const $ = s => el.querySelector(s)
    const area = $('[data-writer]')
    const count = () => {
      const n = area.value.trim() ? area.value.trim().split(/\s+/).length : 0
      $('[data-count]').textContent = `${n} word${n === 1 ? '' : 's'}${part.words ? ` · Length: ${part.words}` : ''}`
    }
    area.value = readDraft(w)
    count()
    area.oninput = () => { count(); $('[data-status]').textContent = keepDraft(w, area.value) ? '' : 'This device is out of space for drafts. Save before you leave.' }
    $('[data-back]').onclick = () => { writing = null; mount(el, { id: w.from }) }
    $('[data-clear]').onclick = () => {
      if (!area.value || !confirm('Clear what you’ve written here?')) return
      area.value = ''; keepDraft(w, ''); count()
    }
    $('[data-save]').onclick = async () => {
      const userText = area.value.trim()
      if (!userText) { $('[data-status]').textContent = 'Write something first.'; return }
      $('[data-save]').disabled = true
      try {
        const result = await window.quill.saveStyleLabRep({ drill: name, prompt: part.task, userText, feedback: '' })
        if (!result?.ok) throw new Error(result?.error || 'It could not be saved.')
        StyleLab.kit.bumpStats()
        if (area.value.trim() === userText) { area.value = ''; keepDraft(w, ''); count() }
        $('[data-status]').innerHTML = 'Saved. <button type="button" class="btn ghost sm" data-open-rep>Open it</button>'
        $('[data-open-rep]').onclick = () => { writing = null; App.openFile(result.path) }
      } catch (error) { $('[data-status]').textContent = `Not saved. ${error.message}` }
      $('[data-save]').disabled = false
    }
    area.focus()
  }

  function section(name, title, body, { compact, open }) {
    return compact
      ? `<details class="craft-fold" data-craft-section="${name}"${name === 'exercises' ? ' hidden' : ''}${open ? ' open' : ''}><summary>${title}</summary>${body}</details>`
      : `<section class="section" data-craft-section="${name}"${name === 'exercises' ? ' hidden' : ''}><h2 class="section-label">${title}</h2>${body}</section>`
  }

  function guideHTML(g, compact) {
    const part = (name, title, body, open = false) => section(name, title, body, { compact, open })
    return [
      part('before', 'Before you write', `<ul class="craft-list">${g.questions.map(q => `<li>${esc(q)}</li>`).join('')}</ul>`, true),
      part('reminders', 'Reminders', g.reminders.map(reminderHTML).join(''), true),
      part('sentences', 'On the sentence level', `<ul class="craft-list">${g.sentences.map(s => `<li>${esc(s)}</li>`).join('')}</ul>`),
      part('fixes', 'When it isn’t working', `<dl class="craft-fixes">${g.fixes.map(([sign, cure]) => `<div><dt>${esc(sign)}</dt><dd>${esc(cure)}</dd></div>`).join('')}</dl>`),
      part('examples', 'Examples', `<div data-craft-examples>${classicsHTML(g)}</div>`),
      part('own', 'Your passages', '<div data-craft-own></div>'),
      part('exercises', 'Exercises', '<div data-craft-exercises></div>'),
      part('practise', 'Practise this', `
        <div class="craft-practise">${g.drills.map(d => `
          <div><button type="button" class="btn sm" data-drill="${esc(d.drill)}">${esc(StyleLab.kit.DRILLS[d.drill].name)}</button><span class="hint">${esc(d.why)}</span></div>`).join('')}
          <div><button type="button" class="btn sm" data-build>Build a Scene</button><span class="hint" data-build-hint>Work out who wants what, and what turns, before you draft.</span></div>
        </div>`),
    ].join('')
  }

  function mount(el, { compact = false, id = lastGuide() } = {}) {
    const g = window.QuillCraft.guide(id)
    const tabs = [...GUIDES, { id: 'exercises', title: 'Exercises and imports' }]
    remember(id)
    el.classList.add('craft')
    el.classList.toggle('compact', compact)
    el.dataset.guide = id
    const picker = compact
      ? `<select class="field" data-craft-pick aria-label="Craft guide">${tabs.map(x => `<option value="${esc(x.id)}"${x.id === id ? ' selected' : ''}>${esc(x.title)}</option>`).join('')}</select>`
      : `<div class="page-head"><h1 class="page-title">Craft</h1><p class="page-sub">What to think about before a scene, and what to try when it isn’t working. To keep a guide beside your writing, open the Reference panel (⌘R) and choose Craft.</p></div>
         <div class="chip-row" role="group" aria-label="Craft guides">${tabs.map(x => `<button type="button" class="chip" data-craft-guide="${esc(x.id)}" aria-pressed="${x.id === id}">${esc(x.title)}</button>`).join('')}</div>
         ${g ? `<p class="craft-line">${esc(g.line)}</p>` : ''}`
    el.innerHTML = picker + (g ? guideHTML(g, compact) : '<div data-craft-all></div>')

    const go = next => {
      mount(el, { compact, id: next })
      el.querySelector(compact ? '[data-craft-pick]' : `[data-craft-guide="${next}"]`)?.focus()
    }
    el.querySelectorAll('[data-craft-guide]').forEach(b => { b.onclick = () => go(b.dataset.craftGuide) })
    const pick = el.querySelector('[data-craft-pick]')
    if (pick) pick.onchange = () => go(pick.value)
    if (!g) return renderExercises(el.querySelector('[data-craft-all]'), compact)
    el.querySelectorAll('[data-drill]').forEach(b => {
      b.onclick = async () => { await App.openFolder('Style Lab', 'stylelab'); StyleLab.openDrill(b.dataset.drill) }
    })
    el.querySelector('[data-build]').onclick = async () => {
      const why = await QuillHelp.run('buildScene')
      if (why) el.querySelector('[data-build-hint]').textContent = `${why}, then come back to this.`
    }
    return Promise.all([renderOwn(el, id, compact), renderMatching(el, id)])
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

  function open() {
    const el = document.getElementById('craft-inner')
    return writing ? renderWriting(el) : mount(el)
  }

  return { open, mount }
})()

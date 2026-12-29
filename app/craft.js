/* craft.js — the Craft guides as a deck of cards: a page (#view-craft) and, narrow, the Reference panel.
 *
 * Pick what you're writing, pick a pile, and read one card at a time. Cards you keep are your hand,
 * which leads the panel beside a scene. There is no list of guides and no side navigation.
 *   Craft.open()                     the page, on the guide and pile used last
 *   Craft.mount(el, { compact })     the deck inside any element (the panel passes compact)
 * The words are in ../craft.js (window.QuillCraft). Exercises, and examples from the writer's own
 * books, come from sets they import (../craft.js, checkPack); Quill ships with none. Examples run
 * imported, then saved in Style Lab with this guide's id in their `guides` list, then classic.
 */
const Craft = (() => {
  const LAST_KEY = 'quill_craft_last', PILE_KEY = 'quill_craft_pile', PLACE_KEY = 'quill_craft_places', HAND_KEY = 'quill_craft_hand'
  const HAND_MAX = 6
  const { GUIDES, SOURCES, PASSAGES } = window.QuillCraft
  const PILES = [['ask', 'Ask yourself'], ['remember', 'Remember'], ['fix', 'Fix it'], ['examples', 'Examples'], ['practise', 'Practise']]
  // How each guide finishes “I'm writing…”.
  const WRITING = { action: 'an action scene', register: 'a scene with a strong mood', romance: 'a romantic scene', erotic: 'an erotic scene', suspense: 'a suspenseful scene', mystery: 'a mystery scene', dialogue: 'an argument', quiet: 'a quiet scene', setting: 'a vivid setting', character: 'a memorable character', pacing: 'a well-paced scene',
    compulsion: 'a scene of magical compulsion', attraction: 'a spark of attraction', disclosure: 'a confession or a reveal', opening: 'an opening or an ending', pov: 'in a close point of view', world: 'a scene that explains my world' }
  // Kinds of scene first, then the skills every scene needs.
  const choices = id => [['Kinds of scene', g => g.group !== 'skill'], ['Skills', g => g.group === 'skill']].map(([label, on]) =>
    `<optgroup label="${label}">${GUIDES.filter(on).map(g => `<option value="${esc(g.id)}"${g.id === id ? ' selected' : ''}>${esc(WRITING[g.id] || g.title)}</option>`).join('')}</optgroup>`).join('')
  const esc = s => escapeHtml(String(s == null ? '' : s))
  // Classic texts mark italics with _underscores_, as Project Gutenberg does.
  const paragraphs = html => html.split(/\n\n+/).map(p => `<p>${p.replace(/_([^_]+)_/g, '<em>$1</em>')}</p>`).join('')
  // The passage with each note's phrase marked. Marks go in as private-use characters before the
  // text is escaped, so nothing in a passage can become markup. Overlaps and misses stay unmarked.
  function prose(text, notes = []) {
    const plain = String(text || '').replace(/[\uE000\uE001]/g, '')
    const spans = notes.map(n => {
      const m = new RegExp(String(n.at).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')).exec(plain)
      return m && m[0] && !/\n\s*\n/.test(m[0]) ? [m.index, m.index + m[0].length] : null
    }).filter(Boolean).sort((a, b) => a[0] - b[0])
    let out = '', at = 0
    for (const [start, end] of spans) {
      if (start < at) continue
      out += `${plain.slice(at, start)}\uE000${plain.slice(start, end)}\uE001`
      at = end
    }
    return paragraphs(esc(out + plain.slice(at))).replace(/\uE000/g, '<mark>').replace(/\uE001/g, '</mark>')
  }

  let draft = { author: '', source: '', text: '' }   // a half-typed passage survives changing cards
  let writing = null   // { pack, exercise, part, from } while an exercise is open to write

  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback } }
  const write = (key, value) => { try { localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value)) } catch {} }
  const word = key => { try { return localStorage.getItem(key) || '' } catch { return '' } }
  const lastGuide = () => window.QuillCraft.guide(word(LAST_KEY)) ? word(LAST_KEY) : GUIDES[0].id
  const lastPile = () => PILES.some(([id]) => id === word(PILE_KEY)) ? word(PILE_KEY) : 'ask'
  // The card each pile was left on, by key.
  const places = () => { const v = read(PLACE_KEY, {}); return v && typeof v === 'object' && !Array.isArray(v) ? v : {} }
  const setPlace = (id, pile, key) => write(PLACE_KEY, { ...places(), [`${id} ${pile}`]: key })
  const forgetPlaces = () => write(PLACE_KEY, {})
  // Kept cards, as { key, id, pile }. The words are looked up again each time.
  const hand = () => { const v = read(HAND_KEY, []); return Array.isArray(v) ? v.filter(h => h && h.key && window.QuillCraft.guide(h.id) && PILES.some(([p]) => p === h.pile)).slice(0, HAND_MAX) : [] }

  const credit = id => {
    const s = SOURCES[id]
    return s ? `<span class="craft-credit">${esc(s.author)}, ${s.book ? `<em>${esc(s.title)}</em>` : `“${esc(s.title)}”`}</span>` : ''
  }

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
    <details class="craft-exercise" data-exercise="${esc(ex.id)}" name="craft-exercise">
      <summary>${esc(ex.title)}${ex.chapter ? ` <span class="hint">${esc(ex.chapter)}</span>` : ''}</summary>
      ${ex.aim ? `<p class="craft-aim">${esc(ex.aim)}</p>` : ''}
      ${ex.parts.map((part, i) => partHTML(part, i, ex, pack)).join('')}
      ${whereHTML(pack, ex)}
    </details>`

  function wireWriting(box, all, from) {
    box.querySelectorAll('[data-write]').forEach(b => {
      b.onclick = () => {
        const [packId, exerciseId, part] = b.dataset.write.split(' ')
        const pack = all.find(p => p.id === packId)
        writing = { pack, exercise: pack.exercises.find(x => x.id === exerciseId), part: Number(part), from }
        App.openCraft()
      }
    })
  }

  const counted = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
  // Where a set's examples went, since they show in the guides and not here.
  function examplesHTML(pack) {
    if (!pack.examples.length) return ''
    const names = GUIDES.filter(g => pack.examples.some(p => p.guides.includes(g.id))).map(g => g.title)
    return `<p class="hint">${counted(pack.examples.length, 'example')}, in: ${names.map(esc).join(', ')}.</p>`
  }

  // Imports: every imported set, in its own order.
  async function renderImports(box, message = '') {
    const all = await packs()
    if (!box.isConnected) return
    const sets = all.map(pack => `<section class="section" data-pack="${esc(pack.id)}">
        <h3 class="section-label">${esc(pack.title)}<span class="section-actions"><button type="button" class="btn ghost sm" data-remove="${esc(pack.id)}">Remove…</button></span></h3>${examplesHTML(pack)}${pack.exercises.map(ex => exerciseHTML(ex, pack)).join('')}</section>`).join('')
    box.innerHTML = `
      ${all.length ? '' : '<p class="hint craft-empty">Nothing imported yet. Import a file of exercises from a craft book you own, or of examples from novels you like. They’re kept in your library and nowhere else.</p>'}
      <div class="btn-row craft-import"><button type="button" class="btn${all.length ? '' : ' primary'}" data-import>Import…</button><span class="hint" role="status" data-import-status>${esc(message)}</span></div>
      ${sets}`
    wireWriting(box, all, { imports: true })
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
        forgetPlaces()   // so the piles open on what just arrived
        refreshPanel()
        renderImports(box, `Imported ${[result.exercises && counted(result.exercises, 'exercise'), result.examples && counted(result.examples, 'example')].filter(Boolean).join(' and ')}.`)
      } catch (error) { status(`Not imported. ${error.message}`) }
    }
    box.querySelectorAll('[data-remove]').forEach(b => {
      b.onclick = async () => {
        const pack = all.find(p => p.id === b.dataset.remove)
        if (!confirm(`Remove “${pack.title}” from Craft? What you’ve saved in Recent reps stays.`)) return
        try { await window.quill.craftRemovePack({ id: pack.id }); refreshPanel(); renderImports(box) } catch (error) { status(`Not removed. ${error.message}`) }
      }
    })
  }

  function openImports(el) {
    el.className = 'craft'
    el.dataset.guide = 'imports'
    el.onkeydown = null
    el.innerHTML = `<button type="button" class="btn ghost sm page-back" data-back>‹ Cards</button>
      <div class="page-head"><h1 class="page-title">Imports</h1></div><div data-craft-imported></div>`
    el.closest('.view')?.scrollTo(0, 0)
    el.querySelector('[data-back]').onclick = () => mount(el)
    return renderImports(el.querySelector('[data-craft-imported]'))
  }

  function renderWriting(el) {
    const w = writing
    const part = w.exercise.parts[w.part]
    const name = [w.exercise.title, part.title].filter(Boolean).join(': ')
    el.className = 'craft'
    el.dataset.guide = 'writing'
    el.onkeydown = null
    el.innerHTML = `
      <button type="button" class="btn ghost sm page-back" data-back>‹ Back</button>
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
    $('[data-back]').onclick = () => { writing = null; w.from.imports ? openImports(el) : mount(el, w.from) }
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

  // ── The cards ───────────────────────────────────────────────
  // Every card in a pile: { key, label, html, wide }. Keys hold the card's own words or id, so a
  // kept card is never swapped for another when a guide or a set changes; it just goes.
  function cardsFor(g, pile, data) {
    const say = (front, back = '', source = '') => ({
      key: `${pile}:${front}`, label: front,
      html: `<p class="craft-front">${esc(front)}</p>${back ? `<p class="craft-back">${esc(back)}</p>` : ''}${credit(source)}`,
    })
    if (pile === 'ask') return g.questions.map(q => say(q))
    if (pile === 'remember') return [...g.reminders.map(r => say(r.say, r.more, r.source)), ...g.sentences.map(s => say(s))]
    if (pile === 'fix') return g.fixes.map(([sign, cure]) => say(sign, cure))
    if (pile === 'examples') {
      const example = (key, p, title, extra = '') => ({
        key, p, label: `${title ? `${title}: ` : ''}“${String(p.text || '').replace(/[“”"_]/g, '').replace(/\s+/g, ' ').trim().slice(0, 45)}…”`, wide: true,
        html: `<div class="craft-source"><strong>${esc(p.author)}${title && title !== p.author ? ` · <em>${esc(title)}</em>` : ''}</strong>${p.where ? ` <span class="hint">${esc(p.where)}</span>` : ''}</div>
          <div class="craft-read"><blockquote>${prose(p.text, p.notes)}</blockquote>
          ${p.notes?.length ? `<ul class="craft-notes">${p.notes.map(n => `<li><mark>${esc(n.at)}</mark> ${esc(n.note)}</li>`).join('')}</ul>` : ''}</div>${extra}`,
      })
      return [
        ...data.packs.flatMap(pack => pack.examples.filter(p => p.guides.includes(g.id)).map(p => example(`import:${pack.id}/${p.id}`, p, p.work))),
        ...data.saved.filter(p => (p.guides || []).includes(g.id)).map(p => example(`own:${p.id}`, p, p.source || p.author, `<div class="btn-row">
          <button type="button" class="btn sm" data-study>Study this passage →</button>
          <button type="button" class="btn ghost sm" data-untag>Take out of this guide</button></div>`)),
        ...g.examples.map(id => example(`classic:${id}`, PASSAGES[id], PASSAGES[id].work)),
      ]
    }
    return [
      ...data.packs.flatMap(pack => pack.exercises.filter(ex => ex.guides.includes(g.id)).flatMap(ex => ex.parts.map((p, i) => ({
        key: `do:${pack.id}/${ex.id}/${i}`, label: [ex.title, p.title].filter(Boolean).join(': '),
        html: `<h2 class="craft-task">${esc(ex.title)}</h2>${i === 0 && ex.aim ? `<p class="craft-aim">${esc(ex.aim)}</p>` : ''}${partHTML(p, i, ex, pack)}${whereHTML(pack, ex)}`,
      })))),
      ...g.drills.map(d => ({
        key: `drill:${d.drill}`, label: StyleLab.kit.DRILLS[d.drill].name,
        html: `<p class="craft-front">${esc(d.why)}</p><button type="button" class="btn" data-drill="${esc(d.drill)}">Start ${esc(StyleLab.kit.DRILLS[d.drill].name)}</button>`,
      })),
      {
        key: 'build', label: 'Build a Scene',
        html: '<p class="craft-front">Work out who wants what, and what turns, before you draft.</p><button type="button" class="btn" data-build>Open Build a Scene</button><p class="hint" role="status" data-build-hint></p>',
      },
    ]
  }

  // The panel can sit open behind the page, so what changes here is dealt again there.
  const refreshPanel = () => {
    const panel = document.getElementById('split-pane-craft')
    if (panel?.classList.contains('craft')) mount(panel, { compact: true })
  }

  async function mount(el, { compact = false, id = lastGuide(), pile = lastPile(), focus = '' } = {}) {
    const turn = el._craftTurn = (el._craftTurn || 0) + 1
    const load = async () => { const [all, saved] = await Promise.all([packs(), window.quill.getStyleLabPassages().catch(() => [])]); return { packs: all, saved } }
    let data = await load()
    if (el._craftTurn !== turn || (writing && !compact)) return
    const g = window.QuillCraft.guide(id)
    write(LAST_KEY, id)
    el.classList.add('craft')
    el.classList.toggle('compact', compact)
    el.dataset.guide = id
    const menu = `<select class="field auto" id="${compact ? 'craft-pick-panel' : 'craft-pick'}" data-craft-pick aria-label="What you’re writing">${choices(id)}</select>`
    const handBox = '<section class="craft-hand" data-craft-hand aria-label="Cards you’ve kept"></section>'
    el.innerHTML = `
      ${compact ? handBox : '<button type="button" class="btn ghost sm craft-imports" data-craft-imports>Imports</button>'}
      <h1 class="craft-writing"><span>I’m writing</span> ${menu}</h1>
      <div class="craft-stage" data-craft-stage aria-live="polite"></div>
      <div class="craft-piles" role="group" aria-label="Piles of cards">${PILES.map(([p, name]) => `<button type="button" class="chip" data-craft-pile="${p}">${name}</button>`).join('')}</div>
      <div data-craft-extra></div>
      ${compact ? '' : handBox}`
    const $ = s => el.querySelector(s)
    let cards = [], at = 0

    function show(next, focusOn = '') {
      at = (next + cards.length) % cards.length
      const card = cards[at], kept = hand().some(h => h.key === card.key)
      setPlace(id, pile, card.key)
      const stage = $('[data-craft-stage]')
      stage.innerHTML = `<article class="craft-card${card.wide ? ' wide' : ''}" data-card="${esc(card.key)}">
          <header><span>${PILES.find(([p]) => p === pile)[1]}</span>
            <span class="craft-jump"><span data-craft-count>${at + 1} of ${cards.length}</span>
              <select data-craft-jump aria-label="Go to a card">${cards.map((c, i) => `<option value="${i}"${i === at ? ' selected' : ''}>${i + 1}. ${esc(c.label)}</option>`).join('')}</select></span></header>
          <div class="craft-face">${card.html}</div>
          <footer class="btn-row">
            <button type="button" class="btn" data-craft-step="-1">Back</button>
            <button type="button" class="btn primary" data-craft-step="1">Next card</button>
            <button type="button" class="btn ghost" data-craft-keep aria-pressed="${kept}">${kept ? 'Put it back' : 'Keep this card'}</button>
            <span class="hint" role="status" data-craft-status></span>
          </footer>
        </article>`
      stage.querySelectorAll('[data-craft-step]').forEach(b => { b.onclick = () => show(at + Number(b.dataset.craftStep), `[data-craft-step="${b.dataset.craftStep}"]`) })
      $('[data-craft-jump]').onchange = e => show(Number(e.target.value), '[data-craft-jump]')
      $('[data-craft-keep]').onclick = () => keep(card, !kept)
      const study = $('[data-study]')
      if (study) study.onclick = () => StyleLab.startStudyWithPassage(card.p)
      const untag = $('[data-untag]')
      if (untag) untag.onclick = () => change(() => window.quill.tagStyleLabPassage({ id: card.p.id, guide: id, on: false }))
      const drill = $('[data-drill]')
      if (drill) drill.onclick = async () => { await App.openFolder('Style Lab', 'stylelab'); StyleLab.openDrill(drill.dataset.drill) }
      const build = $('[data-build]')
      if (build) build.onclick = async () => {
        const why = await QuillHelp.run('buildScene')
        const hint = $('[data-build-hint]')
        if (why && hint) hint.textContent = `${why}, then come back to this.`
      }
      wireWriting(stage, data.packs, { id, pile })
      if (focusOn) $(focusOn)?.focus({ preventScroll: true })
      // After a long passage, the next card starts at its top.
      const view = compact ? el : el.closest('.view')
      if (view && stage.getBoundingClientRect().top < view.getBoundingClientRect().top) stage.scrollIntoView({ block: 'start' })
    }

    function deal(to, focusOn = '') {
      pile = to
      write(PILE_KEY, pile)
      cards = cardsFor(g, pile, data)
      el.querySelectorAll('[data-craft-pile]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.craftPile === pile)))
      const key = places()[`${id} ${pile}`]
      show(Math.max(0, cards.findIndex(c => c.key === key)))
      drawExtra()
      if (focusOn) $(focusOn)?.focus({ preventScroll: true })
    }

    function keep(card, on) {
      const mine = hand().filter(h => h.key !== card.key)
      if (on && mine.length >= HAND_MAX) { $('[data-craft-status]').textContent = `You can keep ${HAND_MAX}. Put one back first.`; return }
      write(HAND_KEY, on ? [...mine, { key: card.key, id, pile }] : mine)
      show(at, '[data-craft-keep]')
      drawHand()
      if (!compact) refreshPanel()
    }

    function drawHand() {
      const box = $('[data-craft-hand]')
      const kept = hand().map(h => ({ ...h, card: cardsFor(window.QuillCraft.guide(h.id), h.pile, data).find(c => c.key === h.key) })).filter(h => h.card)
      box.hidden = compact && !kept.length
      box.innerHTML = `<h2>${kept.length ? 'Your hand' : ''}</h2>${kept.length
        ? `<div class="craft-kept">${kept.map((h, i) => `<div class="craft-mini"><button type="button" data-hand-open="${i}">${esc(h.card.label)}</button><button type="button" class="btn ghost sm icon" data-hand-drop="${i}" aria-label="Put back: ${esc(h.card.label)}">×</button></div>`).join('')}</div>${compact ? '' : '<p class="hint">These are also beside your scene: press ⌘R and choose Craft.</p>'}`
        : '<p class="hint">Keep up to six cards. They’ll wait here, and beside your scene when you press ⌘R and choose Craft.</p>'}`
      box.querySelectorAll('[data-hand-open]').forEach(b => {
        b.onclick = () => {
          const h = kept[b.dataset.handOpen]
          setPlace(h.id, h.pile, h.key)
          if (h.id !== id) return mount(el, { compact, id: h.id, pile: h.pile, focus: '[data-craft-keep]' })
          deal(h.pile, '[data-craft-keep]')
        }
      })
      box.querySelectorAll('[data-hand-drop]').forEach(b => {
        b.onclick = () => {
          write(HAND_KEY, hand().filter(h => h.key !== kept[b.dataset.handDrop].key))
          show(at)
          drawHand()
          if (!compact) refreshPanel()
          ;($('[data-hand-drop]') || $('[data-craft-keep]')).focus({ preventScroll: true })
        }
      })
    }

    // Saves or tags a passage, then deals the examples again, on the new one if there is one.
    async function change(action) {
      const status = text => { const s = $('[data-own-status]'); if (s) s.textContent = text }
      try {
        const had = new Set(cards.map(c => c.key))
        const result = await action()
        if (!result?.ok) throw new Error(result?.error || 'It could not be saved.')
        data = await load()
        if (el._craftTurn !== turn) return true
        const added = cardsFor(g, 'examples', data).find(c => !had.has(c.key))
        if (added) setPlace(id, 'examples', added.key)
        if (pile === 'examples') deal('examples')
        drawHand()
        if (!compact) refreshPanel()
        return true
      } catch (error) { status(`Not saved. ${error.message}`); return false }
    }

    function drawExtra() {
      const box = $('[data-craft-extra]')
      if (pile !== 'examples') { box.innerHTML = ''; return }
      if (compact) {
        box.innerHTML = '<button type="button" class="btn ghost sm" data-own-page>Add a passage</button>'
        $('[data-own-page]').onclick = () => App.openCraft()
        return
      }
      const others = data.saved.filter(p => !(p.guides || []).includes(id))
      box.innerHTML = `
        <details class="craft-add"${draft.text ? ' open' : ''}><summary>Add a passage</summary>
          ${others.length ? `<select class="field auto" data-own-pick aria-label="A passage you’ve saved"><option value="">Choose one you’ve saved…</option>${others.map(p =>
            `<option value="${esc(p.id)}">${esc([p.author, p.source].filter(Boolean).join(', '))}: ${esc(String(p.text || '').slice(0, 50))}…</option>`).join('')}</select>` : ''}
          <textarea class="field" rows="5" data-own-field="text" aria-label="Passage" placeholder="Paste a passage that does this well">${esc(draft.text)}</textarea>
          <div class="btn-row">
            <input class="field auto" data-own-field="author" aria-label="Author" placeholder="Author" value="${esc(draft.author)}">
            <input class="field auto" data-own-field="source" aria-label="Book" placeholder="Book" value="${esc(draft.source)}">
            <button type="button" class="btn primary" data-own-save>Save as a card</button>
          </div>
          <p class="hint" data-own-status role="status"></p>
        </details>`
      const pick = $('[data-own-pick]')
      if (pick) pick.onchange = () => pick.value && change(() => window.quill.tagStyleLabPassage({ id: pick.value, guide: id, on: true }))
      box.querySelectorAll('[data-own-field]').forEach(f => { f.oninput = () => { draft[f.dataset.ownField] = f.value } })
      $('[data-own-save]').onclick = async () => {
        if (!draft.text.trim()) { $('[data-own-status]').textContent = 'Paste a passage first.'; return }
        const kept = draft
        draft = { author: '', source: '', text: '' }
        if (!await change(() => window.quill.saveStyleLabPassage({ ...kept, guides: [id] }))) draft = kept
      }
    }

    $('[data-craft-pick]').onchange = e => mount(el, { compact, id: e.target.value, pile, focus: '[data-craft-pick]' })
    el.querySelectorAll('[data-craft-pile]').forEach(b => { b.onclick = () => deal(b.dataset.craftPile, `[data-craft-pile="${b.dataset.craftPile}"]`) })
    const imports = $('[data-craft-imports]')
    if (imports) imports.onclick = () => openImports(el)
    // Arrow keys, only while the focus is in the deck and not in something that uses them.
    el.onkeydown = e => {
      const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
      if (!step || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.target.closest('input, textarea, select')) return
      e.preventDefault()
      show(at + step, `[data-craft-step="${step}"]`)
    }
    let from = null
    const stage = $('[data-craft-stage]')
    stage.addEventListener('touchstart', e => { from = e.touches.length === 1 && !e.target.closest('select') ? e.touches[0] : null }, { passive: true })
    stage.addEventListener('touchend', e => {
      const to = e.changedTouches[0]
      if (!from || String(window.getSelection())) return
      const dx = to.clientX - from.clientX, dy = to.clientY - from.clientY
      if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) show(at + (dx < 0 ? 1 : -1))
    }, { passive: true })
    deal(pile)
    drawHand()
    if (focus) $(focus)?.focus({ preventScroll: true })
  }

  function open() {
    const el = document.getElementById('craft-inner')
    if (writing) return renderWriting(el)
    el.closest('.view')?.scrollTo(0, 0)
    return mount(el)
  }

  return { open, mount }
})()

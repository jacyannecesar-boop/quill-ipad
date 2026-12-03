/* bridgebuilder.js — Bridge: a worksheet for the stretch between the last scene written and the
 * next scene the writer can see. Five steps: where you are (the last scenes, read back), the
 * open threads, the lighthouse, what has to be true by then, and the scenes that get there,
 * each one following from the one before. A card or the lighthouse can be sent to Unsorted as
 * a scene idea, ready to plan in Build a Scene or draft out of order.
 *
 * Opened from the Structure tab (landing.js). Lives in the Structure Builder's frame (the sb-*
 * and stb-* styles). Saved in <novel>/.bridge.json through get-bridge / save-bridge; the logic
 * that doesn't touch the page is in ../bridge.js (QuillBridge). No AI: the questions do the work. */

const BridgeBuilder = (() => {
  const STEPS = [
    { id: 'now', label: 'Where you are' },
    { id: 'threads', label: 'Open threads' },
    { id: 'lighthouse', label: 'The lighthouse' },
    { id: 'needs', label: 'What has to be true' },
    { id: 'cards', label: 'Scenes to get there' },
  ]

  let _ctx = null      // { novelPath, title, template, scenesByBeat, structure, beats, goal, pov, sendScene, planScene, onClose }
  let _b = null        // the bridge being edited (QuillBridge.clean shape)
  let _where = null    // QuillBridge.whereYouAre of the manuscript
  let _order = []      // every scene path in reading order, for sorting threads
  let _acts = []       // the manuscript (get-novel-structure), for Send to… and finding sent scenes
  let _picked = ''     // a line or thread tapped in the tray ('need:id' | 'thread:id'), to put on a card by tapping
  let _trayFilter = { topic: '', unplaced: false, q: '' }   // the tray: one topic ('need:<id>', 'thread:<id>', '~' for No topic), only lines not on a scene, words
  let _trayShut = false // on a narrow screen the list pinned under the cards can be folded down
  let _drag = null     // on the scenes step: { type: 'chip', key, from } or { type: 'card', id }
  let _busy = ''       // an AI helper is running: 'synopses' | 'threads' | 'cards'
  let _i = 0
  let _shown = ''      // the step on screen, so a repaint of it keeps the scroll position
  let _dirty = false
  let _timer = null

  const esc = s => escapeHtml(s)
  const $ = id => document.getElementById(id)
  const B = () => QuillBridge
  const newId = () => Math.random().toString(36).slice(2, 10)
  const area = (attrs, value, rows = 2, placeholder = '') =>
    `<textarea rows="${rows}" ${attrs}${placeholder ? ` placeholder="${esc(placeholder)}"` : ''}>${esc(value || '')}</textarea>`
  const filled = s => !!String(s || '').trim()
  const Threads = () => ThreadsPanel.store
  const openThreads = () => QuillThreads.sortOpen(Threads().list(), _order)

  async function open(ctx) {
    _ctx = ctx
    const [saved, acts] = await Promise.all([
      window.quill.getBridge(ctx.novelPath).catch(() => null),
      window.quill.getNovelStructure(ctx.novelPath).catch(() => []),
    ])
    _b = B().clean(saved?.ok ? saved.bridge : B().blank())
    _where = B().whereYouAre(acts)
    _acts = acts || []
    _picked = ''
    _trayFilter = { topic: '', unplaced: false, q: '' }
    _order = B().scenesInOrder(acts).map(sc => sc.path)
    await Threads().load(ctx.novelPath)
    // Bridge used to keep its own thread list; it moves into the novel's threads once.
    if (_b.threads.length) {
      const moved = _b.threads.filter(t => t.text.trim() && !QuillThreads.isDuplicate(Threads().list(), t.text))
        .map(t => ({ old: t, made: QuillThreads.make({ text: t.text }) }))
      if (moved.length) Threads().addMany(moved.map(m => m.made))
      _b.advance = [..._b.advance, ...moved.filter(m => m.old.advance).map(m => m.made.id)]
      _b.threads = []
      _dirty = true
      await Threads().flush()
    }
    _i = startStep()
    _shown = ''
    if (_dirty) await flush()
    $('brb-heading').textContent = `Bridge: ${ctx.title || 'Untitled'}`
    $('bridge-builder-modal').classList.add('show')
    render()
  }

  // Pick up where the writer left off: the first step with nothing in it.
  function startStep() {
    if (!_b.updated) return 0
    if (!_b.lighthouse.kind && !filled(_b.lighthouse.text)) return 2
    if (!_b.needs.length) return 3
    return 4
  }

  async function close() {
    if (!_ctx) return
    await flush()
    $('bridge-builder-modal').classList.remove('show')
    const ctx = _ctx
    _ctx = null
    ctx.onClose?.(_b)
  }

  // ── Saving ──────────────────────────────────────────────────
  function changed() {
    _dirty = true
    clearTimeout(_timer)
    _timer = setTimeout(flush, 600)
  }

  async function flush() {
    clearTimeout(_timer)
    _timer = null
    if (!_ctx || !_dirty) return
    _dirty = false
    const result = await window.quill.saveBridge({ novelRel: _ctx.novelPath, bridge: _b })
      .catch(error => ({ ok: false, error: error.message }))
    const status = $('brb-save-status')
    if (!result?.ok) {
      _dirty = true
      if (status) status.textContent = `Couldn’t save the bridge${result?.error ? ` (${result.error})` : ''}. Trying again…`
      if (!_timer) _timer = setTimeout(flush, 3000)
    } else {
      _b.updated = result.bridge?.updated || _b.updated
      if (status) status.textContent = ''
    }
  }

  // ── Rendering ───────────────────────────────────────────────
  function stepState(id) {
    if (id === 'now') {
      const n = B().NOW_QUESTIONS.filter(q => filled(_b.now[q.id])).length
      return n === B().NOW_QUESTIONS.length ? 'mine' : n ? 'draft' : 'empty'
    }
    if (id === 'threads') return openThreads().some(t => _b.advance.includes(t.id)) ? 'mine' : openThreads().length ? 'draft' : 'empty'
    if (id === 'lighthouse') return _b.lighthouse.kind && filled(_b.lighthouse.text) ? 'mine' : _b.lighthouse.kind || filled(_b.lighthouse.text) ? 'draft' : 'empty'
    if (id === 'needs') return _b.needs.some(n => filled(n.text)) ? 'mine' : 'empty'
    const cards = _b.cards.filter(c => filled(c.then))
    return cards.length && cards.every(c => c.sentPath) ? 'mine' : cards.length ? 'draft' : 'empty'
  }

  function render() {
    const rail = $('brb-rail')
    rail.innerHTML = STEPS.map((s, i) => `<button type="button" class="sb-rail-step${i === _i ? ' active' : ''}" data-i="${i}">
      <i class="beat-dot" data-state="${stepState(s.id)}"></i><span class="stb-rail-label">${esc(s.label)}</span></button>`).join('')
    rail.querySelectorAll('.sb-rail-step').forEach(btn => { btn.onclick = () => go(Number(btn.dataset.i)) })
    const body = $('brb-body')
    const id = STEPS[_i].id
    const keep = body.scrollTop
    $('bridge-builder-modal').querySelector('.modal').classList.toggle('brb-wide', id === 'cards')
    body.innerHTML = `<div class="stb-kicker">Step ${_i + 1} of ${STEPS.length}</div>` + ({
      now: nowStep, threads: threadsStep, lighthouse: lighthouseStep, needs: needsStep, cards: cardsStep,
    })[id]()
    // A repaint of the same step (a tick, a fold) keeps your place; a new step starts at the top.
    body.scrollTop = _shown === id ? keep : 0
    _shown = id
    bind(body, id)
    $('brb-back').disabled = _i === 0
    $('brb-next').style.display = _i === STEPS.length - 1 ? 'none' : ''
    $('brb-done').textContent = _i === STEPS.length - 1 ? 'Done' : 'Save & close'
  }
  const refreshRail = () => $('brb-rail').querySelectorAll('.beat-dot').forEach((dot, i) => { dot.dataset.state = stepState(STEPS[i].id) })

  function nowStep() {
    const { recent, total } = _where
    const pos = B().position(_ctx.template, total, _ctx.goal)
    const where = pos ? `About ${pos.pct}% of your ${Number(_ctx.goal).toLocaleString()}-word goal: ${esc(pos.act)}${pos.beat ? `, around <b>${esc(pos.beat.label)}</b>` : ''}.`
      : total ? `${total.toLocaleString()} words so far. Set a word goal on the Overview to see where that falls in your structure.` : ''
    const label = beatId => (_ctx.template.acts || []).flatMap(a => a.beats).find(b => b.id === beatId)?.label
    const scenes = recent.length ? `<div class="brb-recent"><span class="sb-label">Your last ${recent.length === 1 ? 'scene' : `${recent.length} scenes`}, read back</span>
      ${recent.map(sc => {
        const beats = (sc.beats || []).map(label).filter(Boolean)
        return `<button type="button" class="brb-recent-scene" data-path="${esc(sc.path)}">
          <span class="brb-recent-title"><b>${esc(sc.title)}</b><span>${esc(sc.chapter)} · ${Number(sc.word_count || 0).toLocaleString()} words</span></span>
          ${sc.synopsis ? `<span class="brb-recent-syn">${esc(sc.synopsis)}</span>` : '<span class="brb-recent-syn none">No synopsis. What happens here, in a line?</span>'}
          ${beats.length ? `<span class="brb-recent-beats">${beats.map(b => `<i>${esc(b)}</i>`).join('')}</span>` : ''}
        </button>`
      }).join('')}</div>` : '<p class="stb-intro">No scenes with words in them yet. Bridge works best once you’ve written up to where you’re stuck.</p>'
    const missing = recent.filter(sc => !filled(sc.synopsis))
    const fill = missing.length ? `<div class="brb-actions brb-fill"><button type="button" class="brb-add" id="brb-ai-synopses"${_busy ? ' disabled' : ''}
      title="AI reads these scenes and suggests a one-line synopsis for each. You edit and choose what's saved.">${_busy === 'synopses' ? 'Reading your scenes…' : `Draft ${missing.length === 1 ? 'the missing synopsis' : `the ${missing.length} missing synopses`} with AI`}</button></div>` : ''
    return `<h4>Where you are</h4>
      <p class="stb-intro">Before deciding what comes next, read back what’s there. A one-line summary of each scene (a reverse outline) shows what the story has already set moving.</p>
      ${where ? `<p class="brb-pos">${where}</p>` : ''}
      ${scenes}
      ${fill}
      ${B().NOW_QUESTIONS.map(q => `<label class="sb-field"><span class="stb-q">${esc(q.q)}</span>
        <span class="stb-hint">${esc(q.hint)}</span>${area(`data-now="${q.id}"`, _b.now[q.id], 2)}</label>`).join('')}`
  }

  function threadsStep() {
    const threads = openThreads()
    const seeds = QuillThreads.seedsFrom(_ctx.structure, Threads().list())
    const row = t => `<div class="brb-row dnd-y" data-thread="${esc(t.id)}">
          ${grip(_b.threadGroups.length)}
          <label class="brb-tick" title="The next stretch moves this"><input type="checkbox" data-advance${_b.advance.includes(t.id) ? ' checked' : ''}></label>
          ${area('data-thread-text', t.text, 1, 'A question the reader is holding')}
          <button type="button" class="brb-del" data-del title="Remove from the novel’s threads" aria-label="Remove">×</button></div>`
    const count = list => { const n = list.filter(t => _b.advance.includes(t.id)).length; return list.length ? `${n} to move` : 'empty' }
    return `<h4>Open threads</h4>
      <p class="stb-intro">Every question the reader is holding: who did it, will they kiss, can she get home, what’s in the box. The middle sags when nothing on this list moves. Tick the ones the next stretch has to push forward.</p>
      <p class="stb-hint">These are your novel’s threads, the same list as Open threads on the Structure tab. Answered ones are kept there. Topics are kept here in Bridge.</p>
      ${topicList('brb-threads', _b.threadGroups, B().threadSections(_b, threads).map(x => ({ group: x.group, items: x.threads })), row, count, 'Topic, e.g. The murder')}
      <div class="brb-actions">
        <button type="button" class="brb-add" id="brb-add-thread">+ Thread</button>
        <button type="button" class="brb-add" id="brb-ai-threads"${_busy ? ' disabled' : ''} title="AI reads your scenes and suggests threads. You choose which to keep.">${_busy === 'threads' ? 'Reading your draft…' : 'Find threads in my draft'}</button>
        ${seeds.length && !Threads().everSaved() ? `<button type="button" class="brb-add" id="brb-seed-threads" title="${esc(seeds.join(' · '))}">Start from my Structure answers</button>` : ''}
      </div>`
  }

  // ── Topics: free-text headings that fold, shared by Open threads and What has to be true ──
  const grip = topics => `<span class="dnd-handle brb-grip" draggable="true" data-grip title="Drag to ${topics ? 'move to another topic' : 'move'}" aria-hidden="true">⠿</span>`

  function topicList(listId, groups, sections, row, count, placeholder) {
    const topics = groups.length
    const section = ({ group: g, items }) => {
      if (!g) return `${topics ? `<div class="brb-topic brb-topic-none" data-topic=""><span class="brb-topic-label">No topic</span></div>` : ''}
        <div class="brb-topic-lines">${items.map(row).join('')}</div>`
      return `<div class="brb-topic${g.collapsed ? ' collapsed' : ''}" data-topic="${esc(g.id)}">
          <button type="button" class="brb-topic-toggle" data-toggle aria-expanded="${!g.collapsed}" title="${g.collapsed ? 'Show' : 'Hide'} this topic">${g.collapsed ? '▸' : '▾'}</button>
          <input type="text" class="brb-topic-name" data-topic-name value="${esc(g.name)}" placeholder="${esc(placeholder)}" maxlength="200">
          <span class="brb-topic-count">${count(items)}</span>
          <button type="button" class="brb-topic-add" data-topic-add title="Add a line under this topic" aria-label="Add a line under this topic">+</button>
          <button type="button" class="brb-del" data-topic-del title="Remove this topic (its lines stay)" aria-label="Remove topic">×</button>
        </div>
        ${g.collapsed ? '' : `<div class="brb-topic-lines">${items.map(row).join('')}</div>`}`
    }
    return `<div class="brb-topic-bar">
        <button type="button" class="brb-add" id="brb-add-topic" title="Group these under a heading you name, and fold it away">+ Topic</button>
        ${topics > 1 ? `<button type="button" class="brb-link" data-fold-all>${groups.every(g => g.collapsed) ? 'Expand all topics' : 'Collapse all topics'}</button>` : ''}
      </div>
      <div class="brb-list brb-topics${topics ? ' has-topics' : ''}" id="${listId}">${sections.map(section).join('')}</div>`
  }

  // Headings (fold, rename, +, ×), + Topic, and dragging a line by ⠿: onto a line (before or after
  // it, taking its topic) or onto a heading (the end of that topic, even when it's folded).
  // `move(id, { group, before })` is given before='' when a line should go at the end of its topic.
  function bindTopics(root, { list, rowKey, groups, addLine, removeTopic, move, ordered, filledIn }) {
    const find = id => groups().find(g => g.id === id)
    root.querySelectorAll('.brb-topic[data-topic]').forEach(head => {
      const g = find(head.dataset.topic)
      if (!g) return
      const name = head.querySelector('[data-topic-name]')
      head.querySelector('[data-toggle]').onclick = () => { g.collapsed = !g.collapsed; changed(); render() }
      name.addEventListener('input', () => { g.name = name.value; changed() })
      name.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); g.collapsed = false; addLine(g.id) } })
      head.querySelector('[data-topic-add]').onclick = () => { g.collapsed = false; addLine(g.id) }
      head.querySelector('[data-topic-del]').onclick = () => {
        if (filledIn(g) && !confirm(`Remove the topic “${g.name.trim() || 'Untitled'}”? What’s under it stays, under No topic.`)) return
        removeTopic(g)
        changed(); render()
      }
    })
    $('brb-add-topic').onclick = () => {
      const g = { id: newId(), name: '', collapsed: false }
      groups().unshift(g)   // first, right under + Topic
      changed(); render()
      $('brb-body').querySelector(`.brb-topic[data-topic="${g.id}"] [data-topic-name]`)?.focus()
    }
    const fold = root.querySelector('[data-fold-all]')
    if (fold) fold.onclick = () => {
      const shut = !groups().every(g => g.collapsed)
      groups().forEach(g => { g.collapsed = shut })
      changed(); render()
    }

    const MIME = `application/x-quill-bridge-${rowKey}`
    let dragging = ''
    const clear = () => list.querySelectorAll('.dnd-before, .dnd-after, .drag-over').forEach(el => el.classList.remove('dnd-before', 'dnd-after', 'drag-over'))
    const topicOfRow = row => row.closest('.brb-topic-lines')?.previousElementSibling?.dataset?.topic || ''
    const spot = e => {
      const el = e.target instanceof Element ? e.target : null
      const row = el?.closest(`[data-${rowKey}]`)
      if (row && list.contains(row)) {
        const r = row.getBoundingClientRect()
        return { el: row, row, after: e.clientY > r.top + r.height / 2 }
      }
      const head = el?.closest('.brb-topic[data-topic]')
      return head && list.contains(head) ? { el: head, head } : null
    }
    list.addEventListener('dragstart', e => {
      const g = e.target instanceof Element ? e.target.closest('[data-grip]') : null
      if (!g) return
      const row = g.closest(`[data-${rowKey}]`)
      dragging = row.dataset[rowKey]
      e.dataTransfer.effectAllowed = 'move'
      try { e.dataTransfer.setData(MIME, dragging) } catch {}
      try { e.dataTransfer.setDragImage?.(row, 16, 16) } catch {}
      setTimeout(() => row.classList.add('dnd-dragging'), 0)
    })
    list.addEventListener('dragover', e => {
      if (!dragging) return
      const at = spot(e)
      if (!at || at.row?.dataset[rowKey] === dragging) { clear(); return }
      e.preventDefault()
      e.dataTransfer.dropEffect = 'move'
      const mark = at.head ? 'drag-over' : !ordered ? 'drag-over' : at.after ? 'dnd-after' : 'dnd-before'
      if (at.el.classList.contains(mark)) return
      clear()
      at.el.classList.add(mark)
    })
    list.addEventListener('dragleave', e => { if (!list.contains(e.relatedTarget)) clear() })
    list.addEventListener('drop', e => {
      if (!dragging) return
      const at = spot(e)
      const id = dragging
      dragging = ''
      clear()
      if (!at) return
      e.preventDefault()
      if (at.head) move(id, { group: at.head.dataset.topic, before: '' })
      else {
        const target = at.row.dataset[rowKey]
        if (target === id) return
        let before = target
        if (at.after) {
          const next = at.row.nextElementSibling
          before = next?.dataset?.[rowKey] && next.dataset[rowKey] !== id ? next.dataset[rowKey] : ''
        }
        move(id, { group: topicOfRow(at.row), before })
      }
      changed(); render()
    })
    list.addEventListener('dragend', () => {
      dragging = ''
      clear()
      list.querySelectorAll('.dnd-dragging').forEach(el => el.classList.remove('dnd-dragging'))
    })
  }

  function lighthouseStep() {
    const options = B().lighthouseOptions(_ctx.template, _ctx.scenesByBeat, _ctx.structure, _ctx.beats)
    const lh = _b.lighthouse
    const chosen = o => lh.kind === o.kind && (o.kind !== 'beat' || lh.beatId === o.beatId)
    return `<h4>The lighthouse</h4>
      <p class="stb-intro">You don’t need the whole middle. You need the next scene you can see from here, even if it’s far off: the next beat, a scene you’ve been dying to write, the moment everything turns. Aim for it, and the scenes between get easier to find.</p>
      <div class="brb-options">
        ${options.slice(0, 6).map(o => `<button type="button" class="brb-option${chosen(o) ? ' on' : ''}" data-kind="${o.kind}" data-beat="${esc(o.beatId)}">
          <b>${esc(o.label)}</b>${o.act ? `<span>${esc(o.act)}</span>` : ''}
          <em>${esc(o.text || o.hint)}</em></button>`).join('')}
        <button type="button" class="brb-option${lh.kind === 'free' ? ' on' : ''}" data-kind="free" data-beat=""><b>Something else</b><em>A scene that isn’t on the outline yet.</em></button>
      </div>
      <label class="sb-field"><span class="stb-q">The lighthouse scene, as you see it now</span>
        <span class="stb-hint">Where are they, who’s there, what happens? A guess is fine.</span>
        ${area('data-lighthouse', lh.text, 4)}</label>
      <div class="brb-send-row">
        ${lighthouseSent() ? `<span class="brb-sent">In Unsorted · <button type="button" class="brb-link" data-plan="${esc(lighthouseSent())}">Plan it →</button></span>`
          : `<button type="button" class="btn sm" id="brb-send-lighthouse"${filled(lh.text) ? '' : ' disabled'} title="Make it a scene idea in Unsorted, so you can draft it now and come back to the gap">Write it first: send to Unsorted</button>`}
      </div>`
  }
  // The lighthouse is kept as a card with needId 'lighthouse' once sent, so it's counted once.
  const lighthouseSent = () => _b.cards.find(c => c.needId === 'lighthouse')?.sentPath || ''

  function needsStep() {
    const lh = _b.lighthouse
    const row = n => `<div class="brb-row dnd-y" data-need="${esc(n.id)}">
          ${grip(_b.needGroups.length)}
          <label class="brb-tick" title="Already true in the draft"><input type="checkbox" data-done${n.done ? ' checked' : ''}></label>
          ${area('data-need-text', n.text, 1, 'e.g. She knows the map is a fake')}
          <button type="button" class="brb-del" data-del title="Remove" aria-label="Remove">×</button></div>`
    const count = needs => {
      const total = needs.filter(n => filled(n.text)).length
      return total ? `${needs.filter(n => n.done && filled(n.text)).length} of ${total} true` : 'empty'
    }
    return `<h4>What has to be true</h4>
      <p class="stb-intro">When the lighthouse scene starts, what has to be true already? What they know, where they are, what they’ve lost, how far the relationship has got, what they still believe. Tick what your draft has already done. Each unticked line is a scene, or part of one.</p>
      ${filled(lh.text) ? `<div class="stb-recall"><span class="sb-label">Lighthouse</span><div>${esc(lh.text)}</div></div>` : ''}
      ${topicList('brb-needs', _b.needGroups, B().needSections(_b).map(x => ({ group: x.group, items: x.needs })), row, count, 'Topic, e.g. What Anna knows')}
      <div class="brb-actions">
        <button type="button" class="brb-add" id="brb-add-need">+ Something that has to be true</button>
      </div>
      ${_b.needs.some(n => !n.done && filled(n.text)) ? `<div class="stb-focus-foot"><span></span>
        <button type="button" class="btn sm" id="brb-make-cards" title="One scene card for each line that isn’t true yet">Make a scene card for each →</button></div>` : ''}`
  }

  // ── Scenes to get there: cards in order, with the lines and threads each one carries ──
  const parseKey = key => { const i = key.indexOf(':'); return { kind: key.slice(0, i), id: key.slice(i + 1) } }
  const needText = id => _b.needs.find(n => n.id === id)?.text || ''
  const threadText = id => Threads().get(id)?.text || ''
  const itemText = key => { const { kind, id } = parseKey(key); return kind === 'thread' ? threadText(id) : needText(id) }
  const scenes = n => `${n} scene${n === 1 ? '' : 's'}`

  function sendOptions(label) {
    return `<option value="">${esc(label)}</option><option value="unsorted">Unsorted</option>
      ${B().destinations(_acts).map(d => `<optgroup label="${esc(d.act || 'Chapters')}">
        ${d.chapters.map(ch => `<option value="ch:${esc(ch.path)}">${esc(ch.title)}</option>`).join('')}
        <option value="new:${esc(d.actPath)}">+ New chapter${d.act ? ` in ${esc(d.act)}` : ''}</option></optgroup>`).join('')}`
  }

  function trayStep() {
    const used = B().uses(_b)
    const chip = (kind, item, count) => {
      const key = B().keyOf(kind, item.id)
      return `<div class="brb-chip brb-chip-${kind}${count ? '' : ' unplaced'}${_picked === key ? ' picked' : ''}" draggable="true" data-chip="${esc(key)}" data-from=""
        title="Drag onto the scene where this happens, or tap it and then tap a scene">
        <span class="brb-chip-text">${esc(item.text)}</span><span class="brb-chip-count">${count ? scenes(count) : 'no scene yet'}</span></div>`
    }
    const topicName = g => g ? (g.name.trim() || 'Untitled topic') : 'No topic'
    const topicKey = (kind, g) => `${kind}:${g ? g.id : '~'}`
    const f = _trayFilter
    const section = (title, secs, kind, empty, all) => {
      if (f.topic && !f.topic.startsWith(kind + ':')) return ''
      const named = all.some(x => x.group)
      const shown = secs.filter(x => !f.topic || f.topic === topicKey(kind, x.group))
      const body = shown.length ? shown.map(x => `<div class="brb-tray-group">
        ${named && !f.topic ? `<div class="brb-tray-topic">${esc(topicName(x.group))}</div>` : ''}
        ${x.items.map(item => chip(kind, item, used[kind][item.id] || 0)).join('')}</div>`).join('')
        : `<p class="brb-tray-hint">${all.length ? 'Nothing here with these filters.' : empty}</p>`
      return `<div class="brb-tray-section"><h5>${title}</h5>${body}</div>`
    }
    const needsAll = B().needSections(_b).map(x => ({ group: x.group, items: x.needs.filter(n => !n.done && filled(n.text)) })).filter(x => x.items.length)
    const threadsAll = B().threadSections(_b, openThreads())
      .map(x => ({ group: x.group, items: x.threads.filter(t => _b.advance.includes(t.id) && filled(t.text)) })).filter(x => x.items.length)
    const unplacedOnly = (kind, secs) => f.unplaced ? secs.map(x => ({ ...x, items: x.items.filter(i => !used[kind][i.id]) })).filter(x => x.items.length) : secs
    const needs = unplacedOnly('need', needsAll), threads = unplacedOnly('thread', threadsAll)
    const left = needsAll.flatMap(x => x.items).filter(i => !used.need[i.id]).length + threadsAll.flatMap(x => x.items).filter(i => !used.thread[i.id]).length
    // A topic list only when there's more than one place to look.
    const topics = [...needsAll.map(x => ({ kind: 'need', g: x.group, n: x.items.length })), ...threadsAll.map(x => ({ kind: 'thread', g: x.group, n: x.items.length }))]
    // A topic that has emptied or gone shows everything again rather than an empty list.
    if (f.topic && !topics.some(t => topicKey(t.kind, t.g) === f.topic)) f.topic = ''
    const option = t => `<option value="${esc(topicKey(t.kind, t.g))}"${f.topic === topicKey(t.kind, t.g) ? ' selected' : ''}>${esc(topicName(t.g))} (${t.n})</option>`
    const picker = topics.length > 1 ? `<select class="brb-send-to brb-tray-topic-pick" data-tray-topic aria-label="Show one topic">
        <option value="">All topics</option>
        ${topics.some(t => t.kind === 'need') ? `<optgroup label="Has to be true">${topics.filter(t => t.kind === 'need').map(option).join('')}</optgroup>` : ''}
        ${topics.some(t => t.kind === 'thread') ? `<optgroup label="Threads to move">${topics.filter(t => t.kind === 'thread').map(option).join('')}</optgroup>` : ''}
      </select>` : ''
    return `<aside class="brb-tray${_trayShut ? ' shut' : ''}" id="brb-tray">
      <button type="button" class="brb-tray-toggle" data-tray-toggle aria-expanded="${!_trayShut}">${_trayShut ? '▸' : '▾'} To place${left ? ` · ${left} not in a scene yet` : ''}</button>
      <div class="brb-tray-body">
      <p class="brb-tray-hint">Drag each onto the scene where it happens. Dashed ones aren’t in a scene yet.</p>
      <div class="brb-tray-filters">
        ${picker}
        <input type="search" class="brb-tray-search" data-tray-search placeholder="Find…" value="${esc(f.q)}" aria-label="Find a line or thread">
        <label class="brb-tray-only"><input type="checkbox" data-tray-unplaced${f.unplaced ? ' checked' : ''}> Not in a scene yet${left ? ` (${left})` : ''}</label>
      </div>
      ${section('Has to be true', needs, 'need', 'Nothing left to make true. Lines you tick in What has to be true are already done.', needsAll)}
      ${section('Threads to move', threads, 'thread', 'No threads ticked to move. Tick some in Open threads.', threadsAll)}
    </div></aside>`
  }

  // Find… hides what doesn't match without repainting, so typing keeps the caret.
  function applyTraySearch() {
    const tray = $('brb-tray')
    if (!tray) return
    const words = _trayFilter.q.toLowerCase().split(/\s+/).filter(Boolean)
    tray.querySelectorAll('[data-chip]').forEach(chip => {
      const text = chip.querySelector('.brb-chip-text').textContent.toLowerCase()
      chip.hidden = !words.every(w => text.includes(w))
    })
    tray.querySelectorAll('.brb-tray-group').forEach(g => { g.hidden = ![...g.querySelectorAll('[data-chip]')].some(c => !c.hidden) })
  }

  function cardsStep() {
    const cards = B().gapCards(_b)
    const linked = Object.fromEntries(B().chain(cards).map(c => [c.id, c.linked]))
    const picked = _picked ? itemText(_picked) : ''
    const short = t => t.length > 40 ? t.slice(0, 38).trimEnd() + '…' : t
    const onCard = (card, kind, id) => {
      const text = kind === 'thread' ? threadText(id) : needText(id)
      if (!filled(text)) return ''
      return `<span class="brb-chip brb-chip-${kind} on-card" draggable="true" data-chip="${esc(B().keyOf(kind, id))}" data-from="${esc(card.id)}" title="Drag to another scene, or back to the list">
        <span class="brb-chip-text">${esc(text)}</span><button type="button" class="brb-chip-x" data-unplace title="Take off this scene" aria-label="Take off this scene">×</button></span>`
    }
    const places = card => {
      const needs = (card.needIds || []).map(id => onCard(card, 'need', id)).filter(Boolean)
      const threads = (card.threadIds || []).map(id => onCard(card, 'thread', id)).filter(Boolean)
      return `<div class="brb-card-places">
        ${needs.length ? `<div class="brb-places-row"><span class="sb-label">Makes true</span>${needs.join('')}</div>` : ''}
        ${threads.length ? `<div class="brb-places-row"><span class="sb-label">Moves</span>${threads.join('')}</div>` : ''}
        ${needs.length || threads.length ? '' : '<div class="brb-places-empty">Drag what this scene makes true, and the threads it moves, here.</div>'}
        ${picked ? `<button type="button" class="brb-put" data-put>+ Put “${esc(short(picked))}” here</button>` : ''}
      </div>`
    }
    const where = c => {
      const at = B().locate(_acts, c)
      return { path: at?.path || c.sentPath, label: at ? `In ${at.chapter}` : 'In Unsorted' }
    }
    return `<h4>Scenes to get there</h4>
      <p class="stb-intro">One card per scene, in order. Drag each thing that has to be true, and each thread, onto the scene where it happens: a scene can do several, and a thread can move in more than one. Write each scene as <b>because</b> (what the last scene caused) and <b>so</b> (what happens now). A scene that ends <i>yes, but…</i> or <i>no, and…</i> keeps the middle moving.</p>
      <div class="brb-board" id="brb-board">
      ${trayStep()}
      <div class="brb-board-cards">
      <div class="brb-cards" id="brb-cards">
        ${cards.map((c, i) => `<div class="brb-card dnd-y${linked[c.id] ? '' : ' brb-unlinked'}" data-card="${esc(c.id)}">
          <div class="brb-card-head">
            <span class="dnd-handle brb-grip brb-card-grip" draggable="true" data-card-grip title="Drag to put this scene somewhere else in the order" aria-hidden="true">⠿</span>
            <span class="brb-card-num">${i + 1}</span>
            <span class="brb-card-need"></span>
            <button type="button" class="brb-move" data-move="-1" title="Move up" aria-label="Move up"${i === 0 ? ' disabled' : ''}>↑</button>
            <button type="button" class="brb-move" data-move="1" title="Move down" aria-label="Move down"${i === cards.length - 1 ? ' disabled' : ''}>↓</button>
            <button type="button" class="brb-del" data-del title="Remove" aria-label="Remove">×</button>
          </div>
          <label class="sb-field"><span class="sb-label">Because…</span>${area('data-because', c.because, 1, i === 0 ? 'What the last scene you wrote set off' : 'What the scene before caused')}</label>
          <label class="sb-field"><span class="sb-label">So…</span>${area('data-then', c.then, 2, 'What happens in this scene')}</label>
          ${linked[c.id] ? '' : '<p class="brb-warn">No “because” yet: what makes this scene happen?</p>'}
          ${places(c)}
          <div class="sb-chips brb-outcomes">${B().OUTCOMES.map(o => `<button type="button" class="sb-chip${c.outcome === o ? ' on' : ''}" data-outcome="${esc(o)}">${esc(o)}</button>`).join('')}</div>
          <details class="brb-pressure"${c.pressure ? ' open' : ''}><summary>Stuck on this one? Add pressure</summary>
            <div class="sb-chips">${B().PRESSURES.map(p => `<button type="button" class="sb-chip${c.pressure === p.id ? ' on' : ''}" data-pressure="${p.id}">${esc(p.label)}</button>`).join('')}</div>
            ${c.pressure ? `<p class="stb-hint brb-pressure-q">${esc(B().PRESSURES.find(p => p.id === c.pressure).q)}</p>` : ''}
          </details>
          <div class="brb-send-row">${c.sentPath
            ? `<span class="brb-sent">${esc(where(c).label)} · <button type="button" class="brb-link" data-plan="${esc(where(c).path)}">Plan it →</button></span>`
            : `<select class="brb-send-to" data-send-to aria-label="Send this scene to"${filled(c.then) ? '' : ' disabled'} title="${filled(c.then) ? 'Make this a scene in Unsorted or a chapter' : 'Write what happens first'}">${sendOptions('Send to…')}</select>`}</div>
        </div>`).join('')}
      </div>
      <div class="brb-newcard-drop" id="brb-newcard-drop">Drop here for a new scene</div>
      <div class="brb-actions">
        <button type="button" class="brb-add" id="brb-add-card">+ Scene</button>
        ${picked ? `<button type="button" class="brb-add" id="brb-put-new">+ New scene with “${esc(short(picked))}”</button>` : ''}
        <button type="button" class="brb-add" id="brb-ai-cards"${_busy ? ' disabled' : ''} title="AI suggests scenes from your last scenes, threads and lighthouse. You choose which to keep.">${_busy === 'cards' ? 'Thinking…' : 'Suggest scenes with AI'}</button>
      </div>
      ${filled(_b.lighthouse.text) ? `<div class="brb-card brb-lighthouse-card"><span class="sb-label">Then the lighthouse</span><div>${esc(_b.lighthouse.text)}</div></div>` : ''}
      ${cards.filter(c => !c.sentPath && filled(c.then)).length > 1 ? `<div class="stb-focus-foot"><span></span>
        <select class="brb-send-to" id="brb-send-all" aria-label="Send all the scenes to">${sendOptions('Send all to…')}</select></div>` : ''}
      </div></div>`
  }

  function autosize(el) { el.style.height = 'auto'; el.style.height = el.scrollHeight + 2 + 'px' }

  function bind(root, id) {
    root.querySelectorAll('textarea').forEach(el => {
      setTimeout(() => autosize(el), 0)
      el.addEventListener('input', () => autosize(el))
    })
    root.querySelectorAll('[data-plan]').forEach(btn => { btn.onclick = () => plan(btn.dataset.plan) })
    if (id === 'now') {
      root.querySelectorAll('[data-now]').forEach(el => el.addEventListener('input', () => { _b.now[el.dataset.now] = el.value; changed(); refreshRail() }))
      root.querySelectorAll('.brb-recent-scene').forEach(btn => { btn.onclick = async () => { const p = btn.dataset.path; await close(); App.openFile(p) } })
      const fill = $('brb-ai-synopses')
      if (fill) fill.onclick = () => withBusy('synopses', async () => {
        const saved = await DraftAI.synopses({ novelPath: _ctx.novelPath, paths: _where.recent.filter(sc => !filled(sc.synopsis)).map(sc => sc.path), pov: _ctx.pov })
        if (!saved) return
        const acts = await window.quill.getNovelStructure(_ctx.novelPath).catch(() => null)
        if (acts) _where = B().whereYouAre(acts)
      })
    }
    if (id === 'threads') {
      bindThreads(root)
      $('brb-ai-threads').onclick = () => withBusy('threads', () => ThreadsPanel.findInDraft(_ctx.novelPath, _ctx.structure))
      const seed = $('brb-seed-threads')
      if (seed) seed.onclick = () => { Threads().addMany(QuillThreads.seedsFrom(_ctx.structure, Threads().list()).map(text => QuillThreads.make({ text }))); render() }
    }
    if (id === 'lighthouse') {
      root.querySelectorAll('.brb-option').forEach(btn => {
        btn.onclick = () => {
          const kind = btn.dataset.kind, beatId = btn.dataset.beat
          const option = B().lighthouseOptions(_ctx.template, _ctx.scenesByBeat, _ctx.structure, _ctx.beats)
            .find(o => o.kind === kind && o.beatId === beatId)
          const typed = filled(_b.lighthouse.text)
          _b.lighthouse = { kind, beatId, text: typed ? _b.lighthouse.text : (option?.text || '') }
          changed(); render()
          root.querySelector('[data-lighthouse]')?.focus()
        }
      })
      root.querySelector('[data-lighthouse]').addEventListener('input', e => {
        _b.lighthouse.text = e.target.value
        if (!_b.lighthouse.kind) _b.lighthouse.kind = 'free'
        const send = $('brb-send-lighthouse')
        if (send) send.disabled = !filled(e.target.value)
        changed(); refreshRail()
      })
      const send = $('brb-send-lighthouse')
      if (send) send.onclick = () => sendLighthouse()
    }
    if (id === 'needs') {
      bindNeeds(root)
      const make = $('brb-make-cards')
      if (make) make.onclick = () => { makeCards(); go(4) }
    }
    if (id === 'cards') {
      root.querySelectorAll('[data-card]').forEach(row => {
        const card = _b.cards.find(c => c.id === row.dataset.card)
        row.querySelector('[data-because]').addEventListener('input', e => {
          card.because = e.target.value; changed()
          row.classList.toggle('brb-unlinked', B().gapCards(_b).indexOf(card) > 0 && !filled(card.because))
        })
        row.querySelector('[data-then]').addEventListener('input', e => {
          card.then = e.target.value; changed(); refreshRail()
          const send = row.querySelector('[data-send-to]')
          if (send) send.disabled = !filled(card.then)
        })
        row.querySelectorAll('[data-outcome]').forEach(btn => { btn.onclick = () => { card.outcome = card.outcome === btn.dataset.outcome ? '' : btn.dataset.outcome; changed(); render() } })
        row.querySelectorAll('[data-pressure]').forEach(btn => { btn.onclick = () => { card.pressure = card.pressure === btn.dataset.pressure ? '' : btn.dataset.pressure; changed(); render() } })
        row.querySelectorAll('[data-move]').forEach(btn => { btn.onclick = () => moveCard(card, Number(btn.dataset.move)) })
        row.querySelector('[data-del]').onclick = () => {
          if ((filled(card.because) || filled(card.then) || card.needIds.length || card.threadIds.length) && !confirm('Remove this scene card?')) return
          _b.cards = _b.cards.filter(c => c !== card); changed(); render()
        }
        row.querySelectorAll('[data-unplace]').forEach(btn => {
          btn.onclick = () => {
            const chip = btn.closest('[data-chip]')
            _b.cards = B().unplace(_b, { ...parseKey(chip.dataset.chip), from: card.id })
            changed(); render()
          }
        })
        const put = row.querySelector('[data-put]')
        if (put) put.onclick = () => { putPicked(card.id) }
        const send = row.querySelector('[data-send-to]')
        if (send) send.onchange = () => { const to = send.value; send.value = ''; if (to) sendCards([card], to) }
      })
      // Tap a line or thread in the tray, then tap + Put here on a scene: for when dragging is awkward.
      root.querySelectorAll('#brb-tray [data-chip]').forEach(chip => {
        chip.addEventListener('click', () => { _picked = _picked === chip.dataset.chip ? '' : chip.dataset.chip; render() })
      })
      const topicPick = root.querySelector('[data-tray-topic]')
      if (topicPick) topicPick.onchange = () => { _trayFilter.topic = topicPick.value; render() }
      const only = root.querySelector('[data-tray-unplaced]')
      if (only) only.onchange = () => { _trayFilter.unplaced = only.checked; render() }
      const search = root.querySelector('[data-tray-search]')
      if (search) search.addEventListener('input', () => { _trayFilter.q = search.value; applyTraySearch() })
      applyTraySearch()
      const fold = root.querySelector('[data-tray-toggle]')
      if (fold) fold.onclick = () => { _trayShut = !_trayShut; render() }
      const putNew = $('brb-put-new')
      if (putNew) putNew.onclick = () => { const card = addCard(); putPicked(card.id) }
      bindBoard()
      $('brb-add-card').onclick = () => { addCard(); changed(); render(); focusLast('[data-then]') }
      $('brb-ai-cards').onclick = () => withBusy('cards', async () => {
        const gap = B().gapCards(_b)
        const kept = await DraftAI.bridgeCards({
          novelPath: _ctx.novelPath,
          recentPaths: _where.recent.map(sc => sc.path),
          now: _b.now,
          threads: openThreads().filter(t => _b.advance.includes(t.id)).map(t => t.text).filter(filled),
          lighthouse: _b.lighthouse.text,
          needs: B().needsInOrder(_b).filter(n => !n.done && filled(n.text)).map(n => n.text),
          cards: gap.filter(c => filled(c.then)).map(c => B().synopsis(c)),
          foundation: _ctx.structure?.foundation || {},
        })
        if (!kept.length) return
        _b.cards = [...gap, ...kept.map(c => blankCard(c)), ..._b.cards.filter(c => c.needId === 'lighthouse')]
        changed()
      })
      const all = $('brb-send-all')
      if (all) all.onchange = () => {
        const to = all.value
        all.value = ''
        if (to) sendCards(B().gapCards(_b).filter(c => !c.sentPath && filled(c.then)), to)
      }
    }
  }

  function putPicked(cardId) {
    if (!_picked) return
    _b.cards = B().place(_b, { ...parseKey(_picked), to: cardId })
    _picked = ''
    changed(); render()
  }

  // Dragging on the scenes step. A line or thread (a chip) goes from the tray onto a card (it
  // stays in the tray, counted), from card to card (it moves), back onto the tray (it comes off
  // the card), or onto "Drop here for a new scene". A card dragged by ⠿ changes the order.
  function bindBoard() {
    const board = $('brb-board')
    if (!board) return
    const MIME = 'application/x-quill-bridge-scene'
    const clear = () => board.querySelectorAll('.drag-over, .dnd-before, .dnd-after').forEach(el => el.classList.remove('drag-over', 'dnd-before', 'dnd-after'))
    const ids = () => [...board.querySelectorAll('#brb-cards > [data-card]')].map(el => el.dataset.card)
    const spot = e => {
      const el = e.target instanceof Element ? e.target : null
      if (!el || !_drag) return null
      const card = el.closest('#brb-cards > [data-card]')
      if (_drag.type === 'chip') {
        if (card) return card.dataset.card === _drag.from ? null : { el: card, mark: 'drag-over', to: card.dataset.card }
        const fresh = el.closest('#brb-newcard-drop')
        if (fresh) return { el: fresh, mark: 'drag-over', fresh: true }
        const tray = el.closest('#brb-tray')
        return tray && _drag.from ? { el: tray, mark: 'drag-over', tray: true } : null
      }
      if (!card || card.dataset.card === _drag.id) return null
      const r = card.getBoundingClientRect()
      const after = e.clientY > r.top + r.height / 2
      const list = ids()
      const before = after ? (list[list.indexOf(card.dataset.card) + 1] || '') : card.dataset.card
      return before === _drag.id ? null : { el: card, mark: after ? 'dnd-after' : 'dnd-before', before }
    }
    board.addEventListener('dragstart', e => {
      const el = e.target instanceof Element ? e.target : null
      const chip = el?.closest('[data-chip]')
      const grip = el?.closest('[data-card-grip]')
      if (!chip && !grip) return
      const source = chip || grip.closest('[data-card]')
      _drag = chip ? { type: 'chip', key: chip.dataset.chip, from: chip.dataset.from || '' } : { type: 'card', id: source.dataset.card }
      e.dataTransfer.effectAllowed = _drag.type === 'chip' && !_drag.from ? 'copy' : 'move'
      try { e.dataTransfer.setData(MIME, chip ? chip.dataset.chip : source.dataset.card) } catch {}
      try { if (grip) e.dataTransfer.setDragImage?.(source, 16, 16) } catch {}
      if (chip) board.classList.add('dragging-chip')
      setTimeout(() => source.classList.add('dnd-dragging'), 0)
    })
    board.addEventListener('dragover', e => {
      const at = spot(e)
      if (!at) { clear(); return }
      e.preventDefault()
      e.dataTransfer.dropEffect = e.dataTransfer.effectAllowed === 'copy' ? 'copy' : 'move'
      if (at.el.classList.contains(at.mark)) return
      clear()
      at.el.classList.add(at.mark)
    })
    board.addEventListener('dragleave', e => { if (!board.contains(e.relatedTarget)) clear() })
    board.addEventListener('drop', e => {
      const at = spot(e)
      const drag = _drag
      clear()
      if (!at || !drag) return
      e.preventDefault()
      if (drag.type === 'card') _b.cards = B().moveCard(_b, drag.id, at.before)
      else {
        const item = parseKey(drag.key)
        if (at.tray) _b.cards = B().unplace(_b, { ...item, from: drag.from })
        else {
          const to = at.fresh ? addCard().id : at.to
          _b.cards = B().place(_b, { ...item, to, from: drag.from })
        }
      }
      _drag = null
      changed(); render()
    })
    board.addEventListener('dragend', () => {
      _drag = null
      clear()
      board.classList.remove('dragging-chip')
      board.querySelectorAll('.dnd-dragging').forEach(el => el.classList.remove('dnd-dragging'))
    })
  }

  // "What has to be true": lines, their topics, and dragging between them.
  function bindNeeds(root) {
    const need = id => _b.needs.find(n => n.id === id)
    const addLine = group => {
      const n = { id: newId(), text: '', done: false, group }
      _b.needs = B().moveNeed({ ..._b, needs: [..._b.needs, n] }, n.id, { group })
      changed(); render()
      $('brb-body').querySelector(`[data-need="${n.id}"] textarea`)?.focus()
    }
    root.querySelectorAll('[data-need]').forEach(row => {
      const item = need(row.dataset.need)
      row.querySelector('[data-need-text]').addEventListener('input', e => { item.text = e.target.value; changed(); refreshRail() })
      row.querySelector('[data-done]').onchange = e => { item.done = e.target.checked; changed(); render() }
      row.querySelector('[data-del]').onclick = () => { _b.needs = _b.needs.filter(n => n !== item); changed(); render() }
    })
    $('brb-add-need').onclick = () => addLine('')
    bindTopics(root, {
      list: $('brb-needs'), rowKey: 'need', ordered: true,
      filledIn: g => _b.needs.some(n => n.group === g.id && filled(n.text)),
      groups: () => _b.needGroups,
      addLine,
      removeTopic: g => {
        _b.needs.forEach(n => { if (n.group === g.id) n.group = '' })
        _b.needGroups = _b.needGroups.filter(x => x !== g)
        _b.needs = B().needsInOrder(_b)
      },
      move: (id, where) => { _b.needs = B().moveNeed(_b, id, where) },
    })
  }

  // Open threads: the novel's list, with Bridge keeping which topic each sits under. Inside a topic
  // threads keep the novel's order, so a drag only changes the topic.
  function bindThreads(root) {
    const setTopic = (tid, group) => { if (group) _b.threadTopics[tid] = group; else delete _b.threadTopics[tid] }
    const addLine = group => {
      const t = Threads().add({})
      _b.advance = [..._b.advance, t.id]
      setTopic(t.id, group)
      changed(); render()
      $('brb-body').querySelector(`[data-thread="${t.id}"] textarea`)?.focus()
    }
    root.querySelectorAll('[data-thread]').forEach(row => {
      const tid = row.dataset.thread
      row.querySelector('[data-thread-text]').addEventListener('input', e => { Threads().update(tid, { text: e.target.value }); refreshRail() })
      row.querySelector('[data-advance]').onchange = e => {
        _b.advance = e.target.checked ? [..._b.advance.filter(x => x !== tid), tid] : _b.advance.filter(x => x !== tid)
        changed(); render()
      }
      row.querySelector('[data-del]').onclick = () => {
        const t = Threads().get(tid)
        if (t && (t.text.trim() || t.note.trim()) && !confirm('Remove this thread from the novel’s threads?')) return
        Threads().remove(tid)
        _b.advance = _b.advance.filter(x => x !== tid)
        setTopic(tid, '')
        changed(); render()
      }
    })
    $('brb-add-thread').onclick = () => addLine('')
    bindTopics(root, {
      list: $('brb-threads'), rowKey: 'thread', ordered: false,
      filledIn: g => openThreads().some(t => _b.threadTopics[t.id] === g.id),
      groups: () => _b.threadGroups,
      addLine,
      removeTopic: g => {
        for (const [tid, gid] of Object.entries(_b.threadTopics)) if (gid === g.id) delete _b.threadTopics[tid]
        _b.threadGroups = _b.threadGroups.filter(x => x !== g)
      },
      move: (id, { group }) => setTopic(id, group),
    })
  }

  const blankCard = (patch = {}) => ({ id: newId(), because: '', then: '', outcome: '', pressure: '', needId: '', needIds: [], threadIds: [], sentPath: '', sentId: '', ...patch })
  // A new scene card goes after the others, ahead of the lighthouse's.
  function addCard(patch) {
    const card = blankCard(patch)
    _b.cards = [...B().gapCards(_b), card, ..._b.cards.filter(c => c.needId === 'lighthouse')]
    return card
  }
  function focusLast(selector) {
    const all = $('brb-body').querySelectorAll(selector)
    all[all.length - 1]?.focus()
  }

  // One card per line that isn't true yet and isn't on a scene already. Lines can then be
  // dragged together onto one scene.
  function makeCards() {
    const placed = new Set(B().gapCards(_b).flatMap(c => c.needIds))
    for (const need of B().needsInOrder(_b)) {
      if (need.done || !filled(need.text) || placed.has(need.id)) continue
      addCard({ needIds: [need.id] })
    }
    changed()
  }

  function moveCard(card, by) {
    const cards = B().gapCards(_b)
    const i = cards.indexOf(card), j = i + by
    if (j < 0 || j >= cards.length) return
    _b.cards = B().moveCard(_b, card.id, by < 0 ? cards[j].id : (cards[j + 1]?.id || ''))
    changed(); render()
  }

  // ── Sending to Unsorted or a chapter ────────────────────────
  // `to` is 'unsorted', 'ch:<chapter path>' or 'new:<act path>' (a chapter made now, named by the
  // writer). Scenes go at the end of the chapter, in card order.
  async function sendCards(cards, to = 'unsorted') {
    if (!cards.length) return
    let chapterPath = ''
    if (to.startsWith('ch:')) chapterPath = to.slice(3)
    else if (to.startsWith('new:')) {
      chapterPath = await _ctx.newChapter?.(to.slice(4)).catch(() => '') || ''
      if (!chapterPath) { render(); return }
    }
    const ordered = B().gapCards(_b)
    for (const card of cards) {
      const n = ordered.indexOf(card) + 1
      const made = await _ctx.sendScene({ title: B().sceneTitle(card, n), synopsis: B().synopsis(card), chapterPath })
        .catch(error => ({ ok: false, error: error.message }))
      if (!made?.ok) { alert(made?.error || 'Couldn’t make the scene.'); break }
      card.sentPath = made.path
      card.sentId = made.sceneId || ''
      changed()
    }
    _acts = await window.quill.getNovelStructure(_ctx.novelPath).catch(() => _acts) || _acts
    await flush()
    render()
  }

  async function sendLighthouse() {
    const text = String(_b.lighthouse.text || '').trim()
    if (!text) return
    const beat = (_ctx.template.acts || []).flatMap(a => a.beats).find(b => b.id === _b.lighthouse.beatId)
    const card = blankCard({ needId: 'lighthouse', then: text })
    const made = await _ctx.sendScene({ title: beat?.label || B().sceneTitle(card, 0), synopsis: text, beatId: beat?.id || '' })
      .catch(error => ({ ok: false, error: error.message }))
    if (!made?.ok) { alert(made?.error || 'Couldn’t make the scene.'); return }
    card.sentPath = made.path
    _b.cards = [..._b.cards.filter(c => c.needId !== 'lighthouse'), card]
    changed()
    await flush()
    render()
  }

  // Plan a sent scene in Build a Scene; Bridge closes first, and is a click away afterwards.
  async function plan(scenePath) {
    const ctx = _ctx
    await close()
    ctx.planScene?.(scenePath)
  }

  // Runs an AI helper (it opens its own preview over Bridge) and repaints Bridge afterwards.
  async function withBusy(kind, fn) {
    if (_busy) return
    const ctx = _ctx
    _busy = kind
    render()
    try { await fn() } finally {
      _busy = ''
      if (_ctx === ctx) render()
    }
  }

  function go(i) {
    if (i < 0 || i >= STEPS.length) return
    _i = i
    render()
  }

  function init() {
    $('brb-close').onclick = () => close()
    $('brb-back').onclick = () => go(_i - 1)
    $('brb-next').onclick = () => go(_i + 1)
    $('brb-done').onclick = () => close()
    $('bridge-builder-modal').addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.stopPropagation(); close() }
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); go(_i + 1) }
    })
  }

  document.addEventListener('DOMContentLoaded', init)
  return { open, close, flush, isOpen: () => !!_ctx }
})()

/* authorhq.js — Author HQ: the business side of writing.
 *
 * Four tabs over one document (.author/author.json, cleaned by ../author.js as QuillAuthor):
 *   Home      the book on the desk (stage stepper, words a day), goal cards with a quick-add list
 *             that keeps every template, and a pipeline board with a column per stage
 *   Pen names personas with a brand colour and font, plus a brainstorm list of names
 *   Market    pinned comps, trends, keywords, categories and book ideas, and what you'll do about them
 *   Numbers   KDP royalty calculator, "what it takes", and a monthly royalty log
 * Books, goals and pen names open in a side panel that saves as you type. The dashboard shows a
 * small card (renderDashCard). On the iPhone only Home shows, read-only (web/phone.css).
 */
const AuthorHQ = (() => {
  const A = () => window.QuillAuthor
  const esc = s => window.escapeHtml(s)
  let _author = null
  let _census = { projects: [] }
  let _tab = localStorage.getItem('quill_author_tab') || 'home'
  let _pen = ''
  let _editing = null          // { type:'goal'|'pen'|'book'|'research', id }
  let _kind = ''               // Market filter: '' or a research kind
  // AI suggestions on the Market tab. Not saved: what's worth keeping gets pinned.
  let _ai = { bookId: '', busy: false, result: null, error: '', pinned: new Set() }
  let _saveTimer = null
  let _calc = { format: 'ebook', price: { ebook: 4.99, paperback: 15.99, kenp: 300 }, pages: 300 }
  let _target = null
  const coverUrls = new Map()

  // ── dates & numbers ───────────────────────────────────────
  function today() {
    const d = new Date(), p = n => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
  }
  const money = n => (n < 0 ? '−$' : '$') + Math.abs(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const whole = n => Math.round(n).toLocaleString()
  function monthLabel(iso) {
    if (!iso) return ''
    const [y, m] = iso.split('-').map(Number)
    return new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })
  }
  function goalValue(goal, n) {
    if (goal.kind === 'royalties') return '$' + whole(n)
    if (goal.kind === 'books') return Number.isInteger(n) ? String(n) : n.toFixed(1)
    return whole(n) + (goal.kind === 'words' ? '' : goal.unit ? ' ' + goal.unit : '')
  }
  const penById = id => _author.penNames.find(p => p.id === id)
  const bookById = id => _author.books.find(b => b.id === id)
  const inPen = item => !_pen || item.penNameId === _pen

  // ── load & save ───────────────────────────────────────────
  async function load() {
    const res = await window.quill.getAuthor()
    _author = res.author
    _census = res.census || { projects: [] }
    if (_pen && !penById(_pen)) _pen = ''
  }

  function save() {
    clearTimeout(_saveTimer)
    _saveTimer = setTimeout(flushPending, 400)
  }
  async function flushPending() {
    if (!_saveTimer || !_author) return
    clearTimeout(_saveTimer)
    _saveTimer = null
    try {
      const res = await window.quill.saveAuthor(_author)
      if (res?.author) _author = res.author
      const saved = root()?.querySelector('[data-saved]')
      if (saved) saved.textContent = 'Saved'
    } catch (e) { console.error('Author HQ save failed', e) }
  }

  async function open() {
    await load()
    render()
    celebrate()
  }

  // ── celebrations: each 10% of a goal, once ────────────────
  function celebrate() {
    const key = 'quill_author_milestones'
    const seen = localStorage.getItem(key)
    const had = new Set(seen ? JSON.parse(seen) : [])
    const now = []
    const fresh = []
    for (const goal of _author.goals) {
      const prog = A().goalProgress(goal, _author, _census, today())
      for (const m of A().milestones(goal, prog)) {
        now.push(m)
        if (!had.has(m)) fresh.push({ goal, pct: Number(m.split(':')[1]) })
      }
    }
    localStorage.setItem(key, JSON.stringify([...new Set([...had, ...now])]))
    // The first visit records where things stand without a party for each of them.
    if (seen == null || !fresh.length) return
    const best = fresh.sort((a, b) => b.pct - a.pct)[0]
    toast(best.pct >= 100
      ? `🎉 Goal reached: ${goalTitle(best.goal)}`
      : `✨ ${best.pct}% of the way: ${goalTitle(best.goal)}`)
  }

  function toast(text) {
    let el = document.getElementById('ahq-toast')
    if (!el) {
      el = document.createElement('div')
      el.id = 'ahq-toast'
      el.setAttribute('role', 'status')
      document.body.appendChild(el)
    }
    el.textContent = text
    el.classList.remove('show')
    void el.offsetWidth
    el.classList.add('show')
    setTimeout(() => el.classList.remove('show'), 4200)
  }

  function goalTitle(goal) {
    if (goal.title) return goal.title
    const pen = penById(goal.penNameId)
    const who = pen ? ` as ${pen.name}` : ''
    const by = goal.deadline ? ` by ${monthLabel(goal.deadline)}` : ''
    if (goal.kind === 'books') return `${whole(goal.target)} book${goal.target === 1 ? '' : 's'} published${who}${by}`
    if (goal.kind === 'royalties') return `$${whole(goal.target)} a year in royalties${who}${by}`
    if (goal.kind === 'words') return `${whole(goal.target)} words written${who}${by}`
    return 'Untitled goal'
  }

  // ── page ──────────────────────────────────────────────────
  function root() { return document.getElementById('author-root') }
  const isPhone = () => document.documentElement.classList.contains('web-phone')
  const TABS = [['home', 'Home'], ['pens', 'Pen names'], ['market', 'Market'], ['numbers', 'Numbers']]
  // The panel holds goal, pen-name and book editing; Market pins still edit in place.
  const inPanel = () => _editing && ['goal', 'pen', 'book'].includes(_editing.type)

  function render() {
    const el = root()
    if (!el || !_author) return
    // Tabs from before the redesign land on Home.
    if (!TABS.some(([id]) => id === _tab)) _tab = 'home'
    // The phone shows Home only, read-only (web/phone.css).
    if (isPhone()) { _tab = 'home'; _editing = null }
    const pens = _author.penNames
    el.innerHTML = `
      <div class="ahq-head">
        <div class="page-head">
          <div class="kicker">Author HQ</div>
          <h1 class="page-title">The business of <em>your</em> books</h1>
        </div>
        ${pens.length ? `<div class="chip-row ahq-pens" aria-label="Pen name">
          <button type="button" class="chip" data-pen="" aria-pressed="${!_pen}">All pen names</button>
          ${pens.map(p => `<button type="button" class="chip ahq-pen-chip" data-pen="${esc(p.id)}" data-color="${esc(p.color)}" aria-pressed="${_pen === p.id}"><i></i>${esc(p.name)}</button>`).join('')}
        </div>` : ''}
      </div>
      <nav class="ahq-tabs" role="tablist">${TABS.map(([id, label]) =>
        `<button type="button" role="tab" data-tab="${id}" aria-selected="${_tab === id}">${label}</button>`).join('')}</nav>
      <div class="ahq-main">${mainHTML()}</div>
      ${inPanel() ? panelHTML() : ''}`
    applyDynamicStyles(el)
    loadCovers(el)
    bindPipeline(el)
  }

  function mainHTML() {
    return _tab === 'pens' ? pensHTML() : _tab === 'market' ? marketHTML() : _tab === 'numbers' ? numbersHTML() : homeHTML()
  }

  // Redraw the page behind the panel without touching the panel (so typing keeps its focus).
  function renderMain() {
    const main = root()?.querySelector('.ahq-main')
    if (!main) return render()
    main.innerHTML = mainHTML()
    applyDynamicStyles(main)
    loadCovers(main)
    bindPipeline(main)
  }

  // Colours and widths come from data, so they're set here rather than in markup.
  function applyDynamicStyles(el) {
    el.querySelectorAll('[data-color]').forEach(n => n.style.setProperty('--pen', n.dataset.color))
    el.querySelectorAll('[data-font]').forEach(n => n.style.setProperty('--pen-font', `'${n.dataset.font}'`))
    el.querySelectorAll('[data-pct]').forEach(n => n.style.setProperty('--pct', Math.max(0, Math.min(100, Number(n.dataset.pct) || 0))))
    el.querySelectorAll('[data-h]').forEach(n => n.style.setProperty('--h', n.dataset.h))
  }

  function ring(pct, label, size = '') {
    const r = 34, c = 2 * Math.PI * r
    return `<svg class="ahq-ring ${size}" viewBox="0 0 80 80" role="img" aria-label="${esc(label)}">
      <circle cx="40" cy="40" r="${r}" class="ahq-ring-track"/>
      <circle cx="40" cy="40" r="${r}" class="ahq-ring-fill" stroke-dasharray="${(c * pct / 100).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 40 40)"/>
      <text x="40" y="46" text-anchor="middle">${pct}%</text>
    </svg>`
  }

  function bar(pct) { return `<div class="ahq-prog" data-pct="${pct}"><span></span></div>` }

  const PACE = {
    ahead: ['Ahead of pace', 'good', '↑'], 'on-pace': ['On pace', 'good', '✓'], behind: ['Behind pace', 'warn', '!'],
    done: ['Done', 'good', '★'], missed: ['Past the deadline', 'warn', '!'], open: ['In progress', '', '•'],
  }
  function paceChip(g) {
    const pace = g?.pace ? PACE[g.pace.status] : g?.done ? PACE.done : null
    return pace ? `<span class="ahq-pace ${pace[1]}"><i aria-hidden="true">${pace[2]}</i>${pace[0]}</span>` : ''
  }

  // ── Home: the book on the desk, goals, and the pipeline ──
  const progressOf = b => A().bookProgress(b, _census)

  // The book furthest along that isn't out yet: the one to work on.
  function deskBook() {
    return _author.books.filter(inPen).filter(b => b.stage !== 'published')
      .map(b => ({ b, p: progressOf(b) }))
      .sort((x, y) => y.p.stageIndex - x.p.stageIndex || (y.p.stagePct ?? 0) - (x.p.stagePct ?? 0))[0] || null
  }

  // When the next book is due by a books goal: the fallback deadline for a draft.
  function nextDue(book) {
    for (const goal of _author.goals.filter(g => g.kind === 'books' && (!g.penNameId || g.penNameId === book.penNameId))) {
      const g = A().goalProgress(goal, _author, _census, today())
      if (g.pace?.next?.due) return g.pace.next.due
    }
    return ''
  }

  function quotaLine(book) {
    const q = A().dailyQuota(book, _census, today(), nextDue(book))
    if (!q) return ''
    const by = esc(dateLabel(q.by))
    if (!q.left) return `Draft word goal reached. Time to revise.`
    if (q.late) return `<b>${whole(q.left)}</b> words to go: the draft-by date (${by}) has passed`
    return `≈ <b>${whole(q.words)}</b> words a day to finish the draft by ${by}${book.draftBy ? '' : ' <span class="subtle">(your books goal)</span>'} · ${whole(q.left)} to go`
  }

  function dateLabel(iso) {
    const [y, m, d] = iso.split('-').map(Number)
    return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
  }

  function stepperHTML(p) {
    return `<ol class="ahq-steps" aria-label="Stage ${p.stageIndex + 1} of ${A().STAGES.length}: ${esc(p.stageLabel)}">${A().STAGES.map((s, i) => {
      const state = i < p.stageIndex ? 'done' : i === p.stageIndex ? 'now' : 'todo'
      return `<li class="${state}"${state === 'now' && p.stagePct != null ? ` data-pct="${p.stagePct}"` : ''}><i></i><span>${esc(s.label)}</span></li>`
    }).join('')}</ol>`
  }

  function heroHTML() {
    const d = deskBook()
    if (!d) {
      const empty = !_author.books.filter(inPen).length
      return `<section class="ahq-hero empty">
        <div><div class="kicker">On the desk</div>
        <p class="ahq-hero-line">${empty ? 'Put your first book on the board. Link it to its Quill novel and its progress follows your word count.' : 'Everything here is published. Time for the next idea?'}</p></div>
        <button type="button" class="btn primary ahq-edit" data-act="new-book">+ Add a book</button>
      </section>`
    }
    const { b, p } = d
    const pen = penById(b.penNameId)
    const quota = quotaLine(b)
    return `<section class="ahq-hero" data-color="${esc(pen?.color || '#888888')}">
      <button type="button" class="ahq-hero-cover" data-open-book="${esc(b.id)}" aria-label="Open ${esc(b.title)}">${coverHTML(b, 'hero')}</button>
      <div class="ahq-hero-main">
        <div class="kicker">On the desk${pen ? ` · <span class="ahq-pen-name-sm">${esc(pen.name)}</span>` : ''}</div>
        <button type="button" class="ahq-hero-title" data-open-book="${esc(b.id)}">${esc(b.title)}</button>
        ${b.series ? `<div class="ahq-hero-series">${esc(b.series)}${b.seriesNo != null ? ` · Book ${b.seriesNo}` : ''}</div>` : ''}
        ${stepperHTML(p)}
        <div class="ahq-hero-line" data-progress-line>${esc(A().progressLine(p, b))}</div>
        ${p.stagePct != null ? bar(p.stagePct) : ''}
        ${quota ? `<div class="ahq-hero-quota">${quota}</div>`
          : b.stage === 'drafting' ? `<div class="ahq-hero-quota subtle">${!p.linked ? 'Link it to its Quill novel to track the draft.' : !p.goal ? 'Give the novel a word goal to see its %.' : 'Set a draft-by date to see words a day.'}</div>` : ''}
      </div>
    </section>`
  }

  function homeHTML() {
    return `${heroHTML()}
      <section class="section">
        <div class="section-label"><span>Goals</span></div>
        <div class="ahq-goals">
          ${_author.goals.filter(inPen).map(goalCardHTML).join('')}
          ${quickAddHTML()}
        </div>
      </section>
      <section class="section">
        <div class="section-label"><span>Pipeline</span>
          <span class="section-actions ahq-edit"><button type="button" class="btn sm" data-act="new-book">+ Book</button></span></div>
        ${pipelineHTML()}
      </section>`
  }

  function goalCardHTML(goal) {
    const g = A().goalProgress(goal, _author, _census, today())
    let line = ''
    if (goal.kind === 'royalties') {
      const w = A().whatItTakes(goal.target, _author.rates, _author.books.filter(b => !goal.penNameId || b.penNameId === goal.penNameId))
      line = w.perYear ? `≈ ${whole(w.perMonth)} ebook sales a month` : ''
    } else if (g.pace?.next) line = `Book ${g.pace.next.n} due ${esc(monthLabel(g.pace.next.due))}`
    else if (g.pace?.monthsLeft != null && !g.done && goal.deadline) line = `${Math.round(g.pace.monthsLeft)} months to go`
    const num = g.work != null
      ? `${goalValue(goal, g.work)} of ${goalValue(goal, g.target)} books' worth of work`
      : `${goalValue(goal, g.current)} of ${goalValue(goal, g.target)}`
    return `<button type="button" class="ahq-goal${g.done ? ' done' : ''}" data-edit-goal="${esc(goal.id)}" title="Edit this goal">
      ${ring(g.pct, `${g.pct}% of the goal`, 'sm')}
      <span class="ahq-goal-main">
        <span class="ahq-goal-title">${esc(goalTitle(goal))}</span>
        <span class="ahq-goal-num">${num}</span>
        ${paceChip(g)}
        ${line ? `<span class="ahq-goal-line">${line}</span>` : ''}
      </span>
    </button>`
  }

  // Every template stays offered: one you have shows a tick, and can still be added again.
  function quickAddHTML() {
    return `<div class="ahq-quick ahq-edit">
      <div class="ahq-quick-head">Quick add</div>
      ${A().goalTemplates(_author, _pen).map((t, i) => `<button type="button" class="ahq-quick-item${t.added ? ' added' : ''}" data-template="${i}">
        <i aria-hidden="true">${t.added ? '✓' : '+'}</i>${esc(t.label)}${t.added ? '<span class="visually-hidden"> (you have this one)</span>' : ''}</button>`).join('')}
      <button type="button" class="ahq-quick-item custom" data-act="new-goal"><i aria-hidden="true">+</i>Custom goal…</button>
    </div>`
  }

  function addTemplate(i) {
    const t = A().goalTemplates(_author, _pen)[i]
    if (!t) return
    const start = today()
    _author.goals.push({ id: A().makeId('g'), kind: t.kind, target: t.target, start, deadline: A().addMonths(start, t.years * 12),
      penNameId: _pen, title: t.id === 'books-year' ? t.label : '', current: 0, unit: '' })
    save(); render(); toast(`Goal added: ${t.label}`)
  }

  // One column per stage; drag a card to move the book along (or use ‹ ›).
  function pipelineHTML() {
    const books = _author.books.filter(inPen)
    const order = (a, b) => (a.series || '').localeCompare(b.series || '') || (a.seriesNo ?? 99) - (b.seriesNo ?? 99) || a.title.localeCompare(b.title)
    return `<div class="ahq-pipe" role="list">${A().STAGES.map(s => {
      const list = books.filter(b => b.stage === s.id).sort(order)
      return `<div class="ahq-col-stage s-${s.id}" data-stage-col="${s.id}" role="listitem">
        <div class="ahq-col-head"><span>${esc(s.label)}</span><span class="ahq-col-count">${list.length || ''}</span></div>
        <div class="ahq-col-cards">${list.map(pipeCardHTML).join('')}
          ${s.id === 'idea' ? `<button type="button" class="ahq-pipe-add ahq-edit" data-act="new-book">+ Book</button>` : ''}</div>
      </div>`
    }).join('')}</div>`
  }

  function pipeCardHTML(book) {
    const p = progressOf(book)
    const pen = penById(book.penNameId)
    const i = p.stageIndex
    return `<div class="ahq-card" data-book-card="${esc(book.id)}" data-color="${esc(pen?.color || '#888888')}">
      <button type="button" class="ahq-card-open" data-open-book="${esc(book.id)}">
        ${coverHTML(book, 'mini')}
        <span class="ahq-card-text">
          <span class="ahq-card-title">${esc(book.title)}</span>
          ${book.series ? `<span class="ahq-card-meta">${esc(book.series)}${book.seriesNo != null ? ` #${book.seriesNo}` : ''}</span>` : pen && !_pen ? `<span class="ahq-card-meta">${esc(pen.name)}</span>` : ''}
          <span class="ahq-card-line">${esc(A().progressLine(p, book))}</span>
        </span>
      </button>
      ${p.stagePct != null ? bar(p.stagePct) : ''}
      <div class="ahq-card-move ahq-edit">
        <button type="button" class="btn ghost sm" data-stage-move="${esc(book.id)}" data-dir="-1" ${i <= 0 ? 'disabled' : ''} aria-label="Back a stage" title="Back a stage">‹</button>
        <button type="button" class="btn ghost sm" data-stage-move="${esc(book.id)}" data-dir="1" ${i >= A().STAGES.length - 1 ? 'disabled' : ''} aria-label="On a stage" title="On a stage">›</button>
      </div>
    </div>`
  }

  // Native drag and drop between columns (iPadOS Safari supports it with a long press).
  const DRAG_TYPE = 'application/x-quill-ahq-book'
  function bindPipeline(el) {
    if (isPhone()) return
    el.querySelectorAll('[data-book-card]').forEach(card => {
      card.draggable = true
      card.addEventListener('dragstart', e => {
        e.dataTransfer.setData(DRAG_TYPE, card.dataset.bookCard)
        e.dataTransfer.effectAllowed = 'move'
        card.classList.add('dragging')
      })
      card.addEventListener('dragend', () => { card.classList.remove('dragging'); el.querySelectorAll('.drop-on').forEach(c => c.classList.remove('drop-on')) })
    })
    el.querySelectorAll('[data-stage-col]').forEach(col => {
      const ok = e => [...(e.dataTransfer?.types || [])].includes(DRAG_TYPE)
      col.addEventListener('dragover', e => { if (ok(e)) { e.preventDefault(); col.classList.add('drop-on') } })
      col.addEventListener('dragleave', e => { if (!col.contains(e.relatedTarget)) col.classList.remove('drop-on') })
      col.addEventListener('drop', e => {
        if (!ok(e)) return
        e.preventDefault()
        col.classList.remove('drop-on')
        setStage(bookById(e.dataTransfer.getData(DRAG_TYPE)), col.dataset.stageCol)
      })
    })
  }

  function setStage(book, stage) {
    if (!book || book.stage === stage || !A().STAGE_IDS.includes(stage)) return
    book.stage = stage
    if (stage === 'published' && !book.published) book.published = today()
    save(); render(); celebrate()
    toast(`${book.title}: ${A().progressLine(progressOf(book), book)}`)
  }

  function penOptions(selected, none = 'Any pen name') {
    return `<option value="">${esc(none)}</option>` + _author.penNames.map(p =>
      `<option value="${esc(p.id)}"${p.id === selected ? ' selected' : ''}>${esc(p.name)}</option>`).join('')
  }

  // ── Side panel: books, goals and pen names ────────────────
  function panelHTML() {
    const { type, id } = _editing
    let title, body
    if (type === 'book') { const b = bookById(id); if (!b) { _editing = null; return '' } title = b.title || 'Untitled book'; body = bookPanelHTML(b) }
    else if (type === 'goal') { const g = _author.goals.find(x => x.id === id); title = g ? goalTitle(g) : 'New goal'; body = goalFormHTML(g || null) }
    else { const p = penById(id); title = p ? p.name : 'New pen name'; body = penFormHTML(p || null) }
    return `<div class="ahq-scrim" data-act="close-panel"></div>
      <aside class="ahq-panel" role="dialog" aria-label="${esc(title)}">
        <header class="ahq-panel-head">
          <span class="ahq-panel-kicker">${type === 'book' ? 'Book' : type === 'goal' ? 'Goal' : 'Pen name'}</span>
          <span class="ahq-panel-title" data-panel-title>${esc(title)}</span>
          <span class="ahq-saved" data-saved aria-live="polite"></span>
          <button type="button" class="btn ghost sm" data-act="close-panel" aria-label="Close">✕</button>
        </header>
        <div class="ahq-panel-body">${body}</div>
      </aside>`
  }

  function goalFormHTML(goal) {
    const g = goal || { kind: 'books', target: '', start: today(), deadline: '', penNameId: _pen, title: '', current: 0, unit: '' }
    return `<form class="ahq-form${g.kind === 'custom' ? ' custom' : ''}" data-form="goal" data-id="${esc(goal?.id || 'new')}"${goal ? ' data-autosave' : ''}>
      <div class="ahq-grid">
        <label>Kind<select class="field" name="kind">${A().GOAL_KINDS.map(k =>
          `<option value="${k.id}"${k.id === g.kind ? ' selected' : ''}>${esc(k.label)}</option>`).join('')}</select></label>
        <label>Target<input class="field" name="target" type="number" min="0" step="any" required value="${esc(g.target)}" placeholder="e.g. 6"></label>
        <label>Starting<input class="field" name="start" type="date" value="${esc(g.start)}"></label>
        <label>Deadline<input class="field" name="deadline" type="date" value="${esc(g.deadline)}"></label>
        <label class="ahq-span">Pen name<select class="field" name="penNameId">${penOptions(g.penNameId)}</select></label>
        <label class="ahq-span">Name it (optional)<input class="field" name="title" value="${esc(g.title)}" placeholder="Leave blank to describe it for you"></label>
        <label class="ahq-custom">So far<input class="field" name="current" type="number" min="0" step="any" value="${esc(g.current)}"></label>
        <label class="ahq-custom">Unit<input class="field" name="unit" value="${esc(g.unit)}" placeholder="e.g. newsletter subscribers"></label>
      </div>
      <p class="hint">Books count published ones, and credit the work done on the rest. Royalties use the last 12 months of your log. Words add up your novels.</p>
      <div class="btn-row">
        ${goal ? `<button type="button" class="btn danger sm" data-delete-goal="${esc(goal.id)}">Delete goal</button>`
          : `<button type="submit" class="btn primary sm">Add goal</button><button type="button" class="btn sm" data-act="close-panel">Cancel</button>`}
      </div>
    </form>`
  }

  // ── Pen names ─────────────────────────────────────────────
  function pensHTML() {
    const pens = _author.penNames
    const previewFont = localStorage.getItem('quill_author_name_font') || 'Lora'
    return `
      <section class="section">
        <div class="section-label"><span>Pen names</span>
          <span class="section-actions ahq-edit"><button type="button" class="btn sm" data-act="new-pen">+ Pen name</button></span></div>
        ${pens.length ? `<div class="ahq-pen-grid">${pens.map(penCardHTML).join('')}</div>`
          : `<p class="hint">A pen name is a brand: who it writes for, what it promises, how its covers look. Start with the one you're writing as now.</p>`}
      </section>
      <section class="section ahq-edit">
        <div class="section-label"><span>Name brainstorm</span></div>
        <form class="ahq-inline" data-form="name-idea">
          <input class="field" name="name" placeholder="Try a name… (initials, a surname that sounds like the genre)" autocomplete="off">
          <button type="submit" class="btn sm">Add</button>
        </form>
        <div class="ahq-name-fonts seg">${A().BRAND_FONTS.map(f =>
          `<button type="button" data-name-font="${esc(f)}" aria-pressed="${f === previewFont}">${esc(f)}</button>`).join('')}</div>
        ${_author.nameIdeas.length ? `<div class="ahq-names" data-font="${esc(previewFont)}">${_author.nameIdeas.map((n, i) => `
          <div class="ahq-name">
            <span class="ahq-name-text">${esc(n)}</span>
            <button type="button" class="btn ghost sm" data-adopt-name="${i}" title="Make it a pen name">Use</button>
            <button type="button" class="btn ghost sm" data-drop-name="${i}" title="Remove" aria-label="Remove">×</button>
          </div>`).join('')}</div>`
          : `<p class="hint">Names you're trying out show here in the font you pick, the way they'd sit on a cover.</p>`}
      </section>`
  }

  function penCardHTML(p) {
    const books = _author.books.filter(b => b.penNameId === p.id)
    const pub = books.filter(b => b.stage === 'published').length
    return `<button type="button" class="ahq-pen" data-color="${esc(p.color)}" data-font="${esc(p.font)}" data-edit-pen="${esc(p.id)}">
      <span class="ahq-pen-name">${esc(p.name)}</span>
      ${p.tagline ? `<span class="ahq-pen-tag">${esc(p.tagline)}</span>` : ''}
      <span class="ahq-pen-meta">${p.genres ? `${esc(p.genres)} · ` : ''}${books.length} book${books.length === 1 ? '' : 's'} · ${pub} published</span>
      ${books.length ? `<span class="ahq-pen-spines">${books.slice(0, 8).map(b => `<i class="s-${esc(b.stage)}" title="${esc(b.title)}"></i>`).join('')}</span>` : ''}
    </button>`
  }

  function penFormHTML(p) {
    const v = p || { name: '', genres: '', tagline: '', bio: '', notes: '', color: A().PALETTE[_author.penNames.length % A().PALETTE.length], font: 'Lora' }
    return `<form class="ahq-form" data-form="pen" data-id="${esc(p?.id || 'new')}"${p ? ' data-autosave' : ''}>
      <div class="ahq-pen-preview" data-color="${esc(v.color)}" data-font="${esc(v.font)}"><span class="ahq-pen-name">${esc(v.name || 'Your pen name')}</span></div>
      <div class="ahq-grid">
        <label class="ahq-span">Name<input class="field" name="name" required value="${esc(v.name)}" placeholder="e.g. J. A. Thorn"></label>
        <label class="ahq-span">Genres<input class="field" name="genres" value="${esc(v.genres)}" placeholder="Dark fantasy, monster hunting"></label>
        <label class="ahq-span">Promise to the reader<input class="field" name="tagline" value="${esc(v.tagline)}" placeholder="Blood, oaths and the things in the dark"></label>
        <label>Brand colour<input class="field ahq-color" name="color" type="color" value="${esc(v.color)}"></label>
        <label>Cover font<select class="field" name="font">${A().BRAND_FONTS.map(f => `<option${f === v.font ? ' selected' : ''}>${esc(f)}</option>`).join('')}</select></label>
        <label class="ahq-span">Author bio<textarea class="field" name="bio" rows="4">${esc(v.bio)}</textarea></label>
        <label class="ahq-span">Notes: readers, comps, voice<textarea class="field" name="notes" rows="4">${esc(v.notes)}</textarea></label>
      </div>
      <div class="btn-row">
        ${p ? `<button type="button" class="btn danger sm" data-delete-pen="${esc(p.id)}">Delete pen name</button>`
          : `<button type="submit" class="btn primary sm">Add pen name</button><button type="button" class="btn sm" data-act="close-panel">Cancel</button>`}
      </div>
    </form>`
  }

  // ── Books ─────────────────────────────────────────────────
  function coverHTML(book, cls = '') {
    const pen = penById(book.penNameId)
    return `<div class="ahq-cover ${cls}" data-color="${esc(pen?.color || '#555555')}" data-font="${esc(pen?.font || 'Lora')}"${book.cover ? ` data-cover="${esc(book.cover)}"` : ''}>
      <span class="ahq-cover-title">${esc(book.title)}</span>
      <span class="ahq-cover-author">${esc(pen?.name || '')}</span>
    </div>`
  }

  function newBook(extra = {}) {
    const id = A().makeId('b')
    _author.books.push({ id, title: 'Untitled book', penNameId: _pen, stage: 'idea', cover: '', ...extra })
    _editing = { type: 'book', id, fresh: true }
    save(); render()
    const title = root()?.querySelector('.ahq-panel [name="title"]')
    title?.focus(); title?.select()
  }

  function bookPanelHTML(b) {
    const p = progressOf(b)
    const projects = _census.projects.slice().sort((x, y) => x.title.localeCompare(y.title))
    return `<form class="ahq-form ahq-book-form" data-form="book" data-id="${esc(b.id)}" data-autosave>
      <section class="ahq-psec">
        <div class="ahq-book-top">
          <div class="ahq-book-cover-col">
            ${coverHTML(b, 'panel')}
            <div class="btn-row">
              <label class="btn sm ahq-file">${b.cover ? 'Change cover' : 'Add cover'}<input type="file" accept="image/png,image/jpeg,image/webp" data-cover-for="${esc(b.id)}" hidden></label>
              ${b.cover ? `<button type="button" class="btn ghost sm" data-remove-cover="${esc(b.id)}">Remove</button>` : ''}
            </div>
          </div>
          <div class="ahq-book-top-main">
            <label class="ahq-title-field"><span class="visually-hidden">Title</span><input class="field ahq-big-input" name="title" required value="${esc(b.title)}" aria-label="Title"></label>
            ${stepperHTML(p)}
            <div class="ahq-hero-line" data-live="line">${esc(A().progressLine(p, b))}</div>
            <div class="ahq-hero-quota" data-live="quota">${quotaLine(b)}</div>
          </div>
        </div>
      </section>
      <section class="ahq-psec">
        <div class="section-label"><span>Basics</span></div>
        <div class="ahq-grid">
          <label>Stage<select class="field" name="stage">${A().STAGES.map(s => `<option value="${s.id}"${s.id === b.stage ? ' selected' : ''}>${esc(s.label)}</option>`).join('')}</select></label>
          <label>Pen name<select class="field" name="penNameId">${penOptions(b.penNameId, 'None yet')}</select></label>
          <label>Series<input class="field" name="series" value="${esc(b.series || '')}"></label>
          <label>Book #<input class="field" name="seriesNo" type="number" min="0" value="${esc(b.seriesNo ?? '')}"></label>
          <label class="ahq-span">Quill novel<select class="field" name="projectId">
            <option value="">Not linked</option>
            ${projects.map(x => `<option value="${esc(x.id)}"${x.id === b.projectId ? ' selected' : ''}>${esc(x.title)} · ${whole(x.totalWords)}${x.goal ? ` / ${whole(x.goal)}` : ''} words</option>`).join('')}
          </select></label>
          <label>Finish the draft by<input class="field" name="draftBy" type="date" value="${esc(b.draftBy || '')}"></label>
          <label>Published on<input class="field" name="published" type="date" value="${esc(b.published || '')}"></label>
        </div>
        <p class="hint">Linked to a novel with a word goal (set on the novel's page), the draft % follows your word count.</p>
      </section>
      <section class="ahq-psec">
        <div class="section-label"><span>Pricing &amp; print</span></div>
        <div class="ahq-grid">
          <label>Ebook price $<input class="field" name="ebookPrice" type="number" min="0" step="0.01" value="${esc(b.ebookPrice ?? '')}" placeholder="4.99"></label>
          <label>Paperback price $<input class="field" name="paperbackPrice" type="number" min="0" step="0.01" value="${esc(b.paperbackPrice ?? '')}" placeholder="15.99"></label>
          <label>Print pages<input class="field" name="pages" type="number" min="0" value="${esc(b.pages ?? '')}"></label>
        </div>
        <div class="ahq-earn" data-live="earn">${earnHTML(b)}</div>
      </section>
      <section class="ahq-psec">
        <div class="section-label"><span>Blurb &amp; keywords</span></div>
        <label class="ahq-stack">Blurb<textarea class="field" name="blurb" rows="6">${esc(b.blurb || '')}</textarea></label>
        <label class="ahq-stack">Keywords, one phrase per line<textarea class="field" name="keywords" rows="4" placeholder="monster hunter dark fantasy">${esc(b.keywords || '')}</textarea></label>
        <div data-live="kw">${kwMeterHTML(b)}</div>
      </section>
      <section class="ahq-psec">
        <details class="ahq-fold"><summary>Does the cover read small?</summary>
          <div class="ahq-thumb-row">
            ${[['search', 'Search results'], ['phone', 'Phone'], ['also', 'Also bought']].map(([k, label]) =>
              `<figure>${coverHTML(b, 'thumb-' + k)}<figcaption>${label}</figcaption></figure>`).join('')}
          </div>
        </details>
        <details class="ahq-fold"><summary>On the shelf with your comps</summary>${compsRowHTML(b)}</details>
      </section>
      <div class="btn-row ahq-panel-foot">
        <button type="button" class="btn danger sm" data-delete-book="${esc(b.id)}">Delete book</button>
        <span class="hint">Changes save as you type.</span>
      </div>
    </form>`
  }

  function earnHTML(b) {
    const rates = _author.rates
    const out = []
    if (b.ebookPrice != null) {
      const r = A().royalty(rates, 'ebook', b.ebookPrice)
      out.push(`<span><b>${money(r.each)}</b> per ebook <span class="subtle">(${Math.round(r.rate * 100)}%)</span></span>`)
    }
    if (b.paperbackPrice != null && b.pages) {
      const r = A().royalty(rates, 'paperback', b.paperbackPrice, b.pages)
      out.push(`<span><b>${money(r.each)}</b> per paperback <span class="subtle">(after ${money(r.print)} printing)</span></span>`)
    }
    return out.length ? out.join('') : `<span class="hint">Add a price to see what each sale earns.</span>`
  }

  function kwMeterHTML(b) {
    const list = A().keywordList(b.keywords)
    return `<div class="ahq-kw-book"><span class="ahq-kw-boxes">${Array.from({ length: 7 }, (_, i) => `<i class="${list[i] ? 'on' : ''}" title="${esc(list[i] || 'Empty box')}"></i>`).join('')}</span>
      <span class="hint">${Math.min(7, list.length)} of KDP's 7 keyword boxes${list.length > 7 ? ` · ${list.length - 7} extra won't fit` : ''}${list.some(k => k.length > A().KEYWORD_MAX) ? ` · one is over ${A().KEYWORD_MAX} characters` : ''}</span></div>`
  }

  // After a keystroke in the book panel: refresh what depends on it, leave the inputs alone.
  function refreshPanelLive(book) {
    const panel = root()?.querySelector('.ahq-panel')
    if (!panel || !book) return
    const p = progressOf(book)
    const set = (k, html) => { const n = panel.querySelector(`[data-live="${k}"]`); if (n) n.innerHTML = html }
    set('line', esc(A().progressLine(p, book)))
    set('quota', quotaLine(book))
    set('earn', earnHTML(book))
    set('kw', kwMeterHTML(book))
    const t = panel.querySelector('[data-panel-title]')
    if (t) t.textContent = book.title || 'Untitled book'
    panel.querySelectorAll('.ahq-cover-title').forEach(n => { n.textContent = book.title })
  }

  // Your cover in a search-results row with the comps you've pinned for its pen name (covers
  // only): the real test of whether it looks like it belongs, and still stands out.
  function compsRowHTML(book) {
    const comps = _author.research.filter(r => r.kind === 'comp' && r.cover && (!book.penNameId || !r.penNameId || r.penNameId === book.penNameId)).slice(0, 5)
    if (!comps.length) return `<p class="hint">Pin comps with covers on the Market tab to see yours among them.</p>`
    const row = comps.map(c => compCoverHTML(c, 'thumb-search'))
    row.splice(Math.min(2, row.length), 0, coverHTML(book, 'thumb-search mine'))
    return `<div class="ahq-thumbs"><div class="kicker">On the shelf with your comps</div><div class="ahq-thumb-row ahq-comp-row">${row.join('')}</div></div>`
  }

  function compCoverHTML(item, cls = '') {
    return `<div class="ahq-cover comp ${cls}" data-color="#6b6b6b" ${item.cover ? `data-cover="${esc(item.cover)}"` : ''} title="${esc(item.title)}${item.by ? ' — ' + esc(item.by) : ''}">
      <span class="ahq-cover-title">${esc(item.title)}</span><span class="ahq-cover-author">${esc(item.by)}</span>
    </div>`
  }

  // ── Market ────────────────────────────────────────────────
  function marketHTML() {
    const kinds = A().RESEARCH_KINDS
    const items = _author.research.filter(r => inPen(r) || !r.penNameId).filter(r => !_kind || r.kind === _kind)
      .slice().sort((a, b) => A().RESEARCH_STATUSES.indexOf(a.status) - A().RESEARCH_STATUSES.indexOf(b.status) === 0
        ? (b.added || '').localeCompare(a.added || '')
        : ({ acting: 0, watching: 1, done: 2 })[a.status] - ({ acting: 0, watching: 1, done: 2 })[b.status])
    const editing = _editing?.type === 'research' ? _editing : null
    const acting = _author.research.filter(r => r.status === 'acting' && (inPen(r) || !r.penNameId))
    const kindLabel = id => kinds.find(k => k.id === id)?.label || id
    return `
      <section class="section">
        <div class="section-label"><span>Acting on</span></div>
        ${acting.length ? `<ul class="ahq-actions">${acting.map(r => `<li><button type="button" class="ahq-link" data-edit-research="${esc(r.id)}">${esc(r.action || r.title)}</button>
          <span class="hint">${esc(kindLabel(r.kind))}: ${esc(r.title)}</span></li>`).join('')}</ul>`
          : `<p class="hint">When something you've pinned should change what you do (a cover style, a trope, a series), write the move on it and mark it Acting. It shows up here.</p>`}
      </section>
      ${aiPanelHTML()}
      <section class="section">
        <div class="section-label"><span>Pinned</span>
          <span class="section-actions ahq-edit"><button type="button" class="btn sm" data-act="new-research">+ Pin</button></span></div>
        <div class="chip-row ahq-kinds">
          <button type="button" class="chip" data-kind="" aria-pressed="${!_kind}">Everything</button>
          ${kinds.map(k => `<button type="button" class="chip" data-kind="${k.id}" aria-pressed="${_kind === k.id}">${esc(k.plural)}
            <span class="ahq-count">${_author.research.filter(r => r.kind === k.id && (inPen(r) || !r.penNameId)).length}</span></button>`).join('')}
        </div>
        ${editing?.id === 'new' ? researchFormHTML(null) : ''}
        ${_kind === 'keyword' ? keywordBankHTML(items) : ''}
        ${items.length ? `<div class="ahq-research">${items.map(r => editing?.id === r.id ? researchFormHTML(r) : researchCardHTML(r)).join('')}</div>`
          : editing ? '' : `<p class="hint">${esc(_kind ? kinds.find(k => k.id === _kind).hint : 'Pin what you notice while you browse Amazon: books like yours, what’s rising, the phrases readers search for. Tag it with a pen name so each brand keeps its own board.')}</p>`}
      </section>`
  }

  // ── AI: keywords & trends from the comps ──────────────────
  function aiPanelHTML() {
    const books = _author.books.filter(inPen)
    if (_ai.bookId && !books.some(b => b.id === _ai.bookId)) _ai.bookId = ''
    const comps = _author.research.filter(r => r.kind === 'comp' && (inPen(r) || !r.penNameId)).length
    const res = _ai.result
    const book = bookById(_ai.bookId)
    return `<section class="section ahq-edit ahq-ai">
      <div class="section-label"><span>Ask AI</span></div>
      <div class="ahq-ai-bar">
        <select class="field auto" data-ai-book aria-label="Book the suggestions are for">
          <option value="">Any book${_pen ? ` by ${esc(penById(_pen)?.name || '')}` : ''}</option>
          ${books.map(b => `<option value="${esc(b.id)}"${b.id === _ai.bookId ? ' selected' : ''}>${esc(b.title)}</option>`).join('')}
        </select>
        <button type="button" class="btn primary sm" data-act="ai-suggest" ${_ai.busy || !comps ? 'disabled' : ''}>${_ai.busy ? 'Reading your comps…' : res ? 'Suggest again' : 'Suggest keywords & trends'}</button>
        <span class="hint">${comps ? `Reads your ${comps} comp${comps === 1 ? '' : 's'}, trends and notes${_pen ? '' : ' (pick a pen name above to focus it)'}.` : 'Pin a comp or two first: the AI works from them.'}</span>
      </div>
      <p class="hint subtle">The AI can't see Amazon. It works from what you've pinned and what it knows of the genre, so check each phrase in Amazon's search bar before you use it.</p>
      ${_ai.error ? `<p class="ahq-ai-error" role="alert">${esc(_ai.error)}</p>` : ''}
      ${res ? `
        ${res.notes ? `<p class="ahq-ai-notes">${esc(res.notes)}</p>` : ''}
        ${res.keywords.length ? `<div class="ahq-ai-head"><span class="kicker">Keywords</span>
          <button type="button" class="btn ghost sm" data-act="ai-pin-all">Pin all</button></div>
          <div class="ahq-ai-keywords">${res.keywords.map((k, i) => {
            const done = _ai.pinned.has('k:' + k.phrase)
            return `<div class="ahq-ai-kw${done ? ' done' : ''}">
              <span class="ahq-ai-phrase">${esc(k.phrase)}</span>
              ${k.why ? `<span class="hint">${esc(k.why)}</span>` : ''}
              <span class="btn-row">
                <button type="button" class="btn ghost sm" data-ai-pin-kw="${i}" ${done ? 'disabled' : ''}>${done ? 'Pinned' : 'Pin'}</button>
                ${book ? `<button type="button" class="btn ghost sm" data-ai-kw-book="${i}">Add to ${esc(book.title)}</button>` : ''}
              </span>
            </div>`
          }).join('')}</div>` : ''}
        ${res.trends.length ? `<div class="ahq-ai-head"><span class="kicker">Trends</span></div>
          <div class="ahq-ai-trends">${res.trends.map((t, i) => {
            const done = _ai.pinned.has('t:' + t.title)
            return `<div class="card static ahq-ai-trend${done ? ' done' : ''}">
              <div class="ahq-pin-head"><span class="ahq-pin-kind">${t.heat ? esc({ rising: '↗ Rising', steady: '→ Steady', fading: '↘ Fading' }[t.heat]) : 'Trend'}</span>
                <span class="ahq-ai-basis">${t.basis === 'comps' ? 'seen in your comps' : 'general knowledge'}</span></div>
              <div class="card-title">${esc(t.title)}</div>
              ${t.why ? `<div class="card-text">${esc(t.why)}</div>` : ''}
              ${t.action ? `<div class="ahq-pin-action">→ ${esc(t.action)}</div>` : ''}
              <div class="btn-row ahq-pin-tools"><button type="button" class="btn ghost sm" data-ai-pin-trend="${i}" ${done ? 'disabled' : ''}>${done ? 'Pinned' : 'Pin it'}</button></div>
            </div>`
          }).join('')}</div>` : ''}
      ` : ''}
    </section>`
  }

  async function runSuggest() {
    if (!(await QuillAI.hasKey())) { QuillAI.askForKey(); return }
    await flushPending()
    const prompt = A().suggestionPrompt(_author, { penNameId: _pen, bookId: _ai.bookId })
    _ai.busy = true; _ai.error = ''; render()
    try {
      const resp = await QuillAI.fetch({ method: 'POST', body: JSON.stringify({
        model: QuillModels.current(), max_tokens: 1800,
        messages: [{ role: 'system', content: prompt.system }, { role: 'user', content: prompt.user }],
      }) })
      if (!resp.ok) { const d = await resp.json().catch(() => ({})); throw new Error(d.error?.message || `HTTP ${resp.status}`) }
      const data = await resp.json()
      const parsed = A().parseSuggestions(data.choices?.[0]?.message?.content || '', _author, { bookId: _ai.bookId })
      if (parsed.error) _ai.error = parsed.error
      else { _ai.result = parsed; _ai.pinned = new Set() }
    } catch (e) {
      _ai.error = 'The AI didn’t answer: ' + e.message
    }
    _ai.busy = false
    if (_tab === 'market' && !inPanel()) render()
  }

  function pinKeyword(k) {
    if (_ai.pinned.has('k:' + k.phrase)) return
    _author.research.push({ id: A().makeId('m'), kind: 'keyword', title: k.phrase, notes: k.why ? 'AI: ' + k.why : '', penNameId: _pen, status: 'watching', added: today(), source: 'ai' })
    _ai.pinned.add('k:' + k.phrase)
  }

  function researchCardHTML(r) {
    const kind = A().RESEARCH_KINDS.find(k => k.id === r.kind)
    const pen = penById(r.penNameId)
    const facts = []
    if (r.kind === 'comp') {
      if (r.price != null) facts.push(money(r.price))
      if (r.rank != null) facts.push(`#${whole(r.rank)} in Kindle Store`)
      if (r.reviews != null) facts.push(`${whole(r.reviews)} reviews${r.rating != null ? ` · ${r.rating}★` : ''}`)
    }
    if (r.kind === 'category' && r.rank != null) facts.push(`#1 sits at about #${whole(r.rank)} overall`)
    if (r.heat) facts.push({ rising: '↗ rising', steady: '→ steady', fading: '↘ fading' }[r.heat])
    return `<div class="card static ahq-pin k-${esc(r.kind)} s-${esc(r.status)}">
      ${r.kind === 'comp' ? compCoverHTML(r, 'thumb-search') : ''}
      <div class="ahq-pin-main">
        <div class="ahq-pin-head">
          <span class="ahq-pin-kind">${esc(kind.label)}</span>
          ${pen ? `<span class="ahq-pin-pen" data-color="${esc(pen.color)}">${esc(pen.name)}</span>` : ''}
          ${r.source === 'ai' ? '<span class="ahq-ai-tag" title="Suggested by AI">AI</span>' : ''}
          <span class="ahq-pin-status">${r.status === 'acting' ? 'Acting' : r.status === 'done' ? 'Done' : ''}</span>
        </div>
        <div class="card-title">${esc(r.title)}${r.by ? ` <span class="ahq-by">by ${esc(r.by)}</span>` : ''}</div>
        ${facts.length ? `<div class="card-meta">${facts.map(esc).join(' · ')}</div>` : ''}
        ${r.notes ? `<div class="card-text ahq-notes">${esc(r.notes)}</div>` : ''}
        ${r.action ? `<div class="ahq-pin-action">→ ${esc(r.action)}</div>` : ''}
        <div class="btn-row ahq-pin-tools">
          ${r.url ? `<a class="btn ghost sm" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">Open link ↗</a>` : ''}
          <span class="ahq-edit btn-row">
            ${r.kind === 'idea' && r.status !== 'done' ? `<button type="button" class="btn ghost sm" data-shelve="${esc(r.id)}">Put on the shelf</button>` : ''}
            ${r.kind === 'keyword' && _author.books.length ? `<select class="field auto sm-select" data-keyword-to="${esc(r.id)}" aria-label="Add to a book's keywords"><option value="">Add to a book…</option>${_author.books.map(b => `<option value="${esc(b.id)}">${esc(b.title)}</option>`).join('')}</select>` : ''}
            <button type="button" class="btn ghost sm" data-edit-research="${esc(r.id)}">Edit</button>
          </span>
        </div>
      </div>
    </div>`
  }

  // KDP gives each book seven keyword boxes: which of them each book has filled.
  function keywordBankHTML() {
    const books = _author.books.filter(inPen)
    if (!books.length) return ''
    return `<div class="ahq-kw-books">${books.map(b => {
      const list = A().keywordList(b.keywords)
      return `<div class="ahq-kw-book"><span class="ahq-kw-title">${esc(b.title)}</span>
        <span class="ahq-kw-boxes">${Array.from({ length: 7 }, (_, i) => `<i class="${list[i] ? 'on' : ''}" title="${esc(list[i] || 'Empty box')}"></i>`).join('')}</span>
        <span class="hint">${Math.min(7, list.length)} of 7${list.length > 7 ? ` · ${list.length - 7} extra won't fit` : ''}</span></div>`
    }).join('')}</div>`
  }

  function researchFormHTML(r) {
    const v = r || { kind: _kind || 'comp', title: '', by: '', url: '', notes: '', action: '', status: 'watching', heat: '', penNameId: _pen, price: null, rank: null, reviews: null, rating: null, cover: '' }
    const kindOpts = A().RESEARCH_KINDS.map(k => `<option value="${k.id}"${k.id === v.kind ? ' selected' : ''}>${esc(k.label)}</option>`).join('')
    return `<form class="ahq-form card static ahq-research-form k-${esc(v.kind)}" data-form="research" data-id="${esc(r?.id || 'new')}">
      <div class="ahq-grid">
        <label>Kind<select class="field" name="kind">${kindOpts}</select></label>
        <label class="ahq-span-2">${v.kind === 'keyword' ? 'Phrase' : v.kind === 'category' ? 'Category' : v.kind === 'trend' ? 'What’s moving' : 'Title'}<input class="field" name="title" required value="${esc(v.title)}"></label>
        <label class="only-comp">Author<input class="field" name="by" value="${esc(v.by)}"></label>
        <label class="only-comp">Price $<input class="field" name="price" type="number" min="0" step="0.01" value="${esc(v.price ?? '')}"></label>
        <label class="only-comp only-category">Best Sellers Rank<input class="field" name="rank" type="number" min="0" value="${esc(v.rank ?? '')}"></label>
        <label class="only-comp">Reviews<input class="field" name="reviews" type="number" min="0" value="${esc(v.reviews ?? '')}"></label>
        <label class="only-comp">Rating<input class="field" name="rating" type="number" min="0" max="5" step="0.1" value="${esc(v.rating ?? '')}"></label>
        <label class="only-trend">Heat<select class="field" name="heat">${['', ...A().HEAT].map(h => `<option value="${h}"${h === v.heat ? ' selected' : ''}>${h ? h[0].toUpperCase() + h.slice(1) : '—'}</option>`).join('')}</select></label>
        <label>Pen name<select class="field" name="penNameId">${penOptions(v.penNameId, 'Any pen name')}</select></label>
        <label class="ahq-span">Link<input class="field" name="url" type="url" value="${esc(v.url)}" placeholder="https://www.amazon.com/…"></label>
        <label class="ahq-span">Notes: what you see, what readers say<textarea class="field" name="notes" rows="3">${esc(v.notes)}</textarea></label>
        <label class="ahq-span">What I'll do about it<input class="field" name="action" value="${esc(v.action)}" placeholder="e.g. a darker, single-figure cover for book 2"></label>
        <label>Status<select class="field" name="status">${A().RESEARCH_STATUSES.map(s => `<option value="${s}"${s === v.status ? ' selected' : ''}>${s === 'watching' ? 'Watching' : s === 'acting' ? 'Acting on it' : 'Done'}</option>`).join('')}</select></label>
      </div>
      ${r && v.kind === 'comp' ? `<div class="btn-row">${compCoverHTML(v, 'thumb-search')}
        <label class="btn sm ahq-file">${v.cover ? 'Change cover' : 'Add its cover'}<input type="file" accept="image/png,image/jpeg,image/webp" data-research-cover="${esc(r.id)}" hidden></label>
        <span class="hint">A screenshot of the cover is enough: it's for comparing on your shelf.</span></div>` : ''}
      <div class="btn-row">
        <button type="submit" class="btn primary sm">Save</button>
        <button type="button" class="btn sm" data-act="cancel">Cancel</button>
        ${r ? `<button type="button" class="btn danger sm" data-delete-research="${esc(r.id)}">Delete</button>` : ''}
      </div>
    </form>`
  }

  async function addResearchCover(id, file) {
    const item = _author.research.find(r => r.id === id)
    if (!item || !file) return
    const res = await window.quill.addAuthorCover({ mime: file.type, bytes: new Uint8Array(await file.arrayBuffer()) })
    if (!res?.ok) { toast(res?.error || 'That picture could not be used.'); return }
    const old = item.cover
    item.cover = res.file
    await flushNow()
    if (old) window.quill.deleteAuthorCover(old).catch(() => {})
    render()
  }

  async function loadCovers(el) {
    for (const node of el.querySelectorAll('[data-cover]')) {
      const file = node.dataset.cover
      if (!coverUrls.has(file)) {
        const res = await window.quill.authorCoverPath(file).catch(() => null)
        coverUrls.set(file, res?.fullPath ? '../__vfs' + res.fullPath : '')
      }
      const url = coverUrls.get(file)
      if (url) {
        node.classList.add('has-image')
        node.style.backgroundImage = `url("${encodeURI(url)}")`
      }
    }
  }

  async function addCover(bookId, file) {
    const book = bookById(bookId)
    if (!book || !file) return
    const bytes = new Uint8Array(await file.arrayBuffer())
    const res = await window.quill.addAuthorCover({ mime: file.type, bytes })
    if (!res?.ok) { toast(res?.error || 'That picture could not be used.'); return }
    const old = book.cover
    book.cover = res.file
    await flushNow()
    if (old) window.quill.deleteAuthorCover(old).catch(() => {})
    render()
  }

  async function removeCover(bookId) {
    const book = bookById(bookId)
    if (!book?.cover) return
    const old = book.cover
    book.cover = ''
    await flushNow()
    window.quill.deleteAuthorCover(old).catch(() => {})
    render()
  }

  async function flushNow() { _saveTimer = _saveTimer || 1; await flushPending() }

  // ── Numbers ───────────────────────────────────────────────
  function numbersHTML() {
    const rates = _author.rates
    const price = _calc.price[_calc.format]
    const r = A().royalty(rates, _calc.format, price, _calc.pages)
    const books = _author.books.filter(inPen)
    const royaltyGoal = _author.goals.find(g => g.kind === 'royalties' && inPen(g))
    const target = _target ?? royaltyGoal?.target ?? 12000
    const w = A().whatItTakes(target, rates, books.filter(b => b.stage !== 'idea').length ? books.filter(b => b.stage !== 'idea') : books)
    const series = A().monthlySeries(_author, today(), 12, _pen)
    const max = Math.max(1, ...series.map(s => s.amount))
    const year = series.reduce((s, m) => s + m.amount, 0)
    const all = A().royaltyTotal(_author, { penNameId: _pen })
    const log = _author.royalties.filter(x => !_pen || x.penNameId === _pen || bookById(x.bookId)?.penNameId === _pen)
      .slice().sort((a, b) => b.month.localeCompare(a.month))
    let resultLine
    if (_calc.format === 'ebook') resultLine = `<b>${money(r.each)}</b> a sale · ${Math.round(r.rate * 100)}% royalty${r.delivery ? `, less ${money(r.delivery)} delivery` : ''}${r.band === 'low' ? ` <span class="hint">(70% needs a list price of ${money(rates.ebookHighMin)}–${money(rates.ebookHighMax)})</span>` : ''}`
    else if (_calc.format === 'paperback') resultLine = `<b>${money(r.each)}</b> a copy · ${Math.round(r.rate * 100)}% of list, less ${money(r.print)} printing <span class="hint">(earns nothing under about ${money(r.minPrice)})</span>`
    else resultLine = `<b>${money(r.each)}</b> for ${whole(price)} pages read · about ${money(rates.kenpRate * 300)} per 300-page read-through`
    return `
      <section class="section">
        <div class="section-label"><span>What a sale earns</span></div>
        <div class="ahq-calc">
          <div class="seg">${[['ebook', 'Ebook'], ['paperback', 'Paperback'], ['kenp', 'Kindle Unlimited']].map(([id, label]) =>
            `<button type="button" data-format="${id}" aria-pressed="${_calc.format === id}">${label}</button>`).join('')}</div>
          <label>${_calc.format === 'kenp' ? 'Pages read' : 'List price $'}<input class="field auto" data-calc="price" type="number" min="0" step="${_calc.format === 'kenp' ? 1 : 0.01}" value="${esc(price)}"></label>
          ${_calc.format === 'paperback' ? `<label>Pages<input class="field auto" data-calc="pages" type="number" min="0" value="${esc(_calc.pages)}"></label>` : ''}
        </div>
        <p class="ahq-result">${resultLine}</p>
      </section>
      <section class="section">
        <div class="section-label"><span>What it takes</span></div>
        <div class="ahq-calc"><label>To make $<input class="field auto" data-target type="number" min="0" step="100" value="${esc(target)}"> a year</label></div>
        ${w.perYear ? `<div class="ahq-takes">
          <div><b>${whole(w.perYear)}</b><span>ebook sales a year</span></div>
          <div><b>${whole(w.perMonth)}</b><span>a month</span></div>
          <div><b>${w.perDay}</b><span>a day</span></div>
          <div><b>${whole(w.perBookPerMonth)}</b><span>a month per book, with ${w.books} book${w.books === 1 ? '' : 's'}</span></div>
        </div>
        <p class="hint">At ${money(w.perSale)} a sale on average, from each book's ebook price (blank counts as $4.99). More books means fewer sales each: that's the case for a series.</p>` : ''}
      </section>
      <section class="section">
        <div class="section-label"><span>Royalties</span></div>
        <div class="ahq-money-line"><span><b>${money(year)}</b> last 12 months</span><span><b>${money(all)}</b> all time</span></div>
        <div class="ahq-chart" role="img" aria-label="Royalties by month, last 12 months">
          ${series.map(s => `<div class="ahq-col" title="${esc(monthLabel(s.month))}: ${esc(money(s.amount))}">
            <span class="ahq-col-val">${s.amount ? esc('$' + whole(s.amount)) : ''}</span>
            <span class="ahq-col-bar${s.amount ? '' : ' zero'}" data-h="${(Math.max(0, s.amount) / max).toFixed(3)}"></span>
            <span class="ahq-col-label">${esc(monthLabel(s.month).split(' ')[0])}</span>
          </div>`).join('')}
        </div>
        <form class="ahq-log-form ahq-edit" data-form="royalty">
          <input class="field auto" name="month" type="month" required value="${today().slice(0, 7)}" aria-label="Month">
          <select class="field auto" name="bookId" aria-label="Book"><option value="">All books</option>${books.map(b => `<option value="${esc(b.id)}">${esc(b.title)}</option>`).join('')}</select>
          <input class="field auto" name="amount" type="number" step="0.01" required placeholder="Royalties $" aria-label="Royalties">
          <input class="field auto" name="units" type="number" min="0" placeholder="Units" aria-label="Units sold">
          <input class="field auto" name="kenp" type="number" min="0" placeholder="KU pages" aria-label="KU pages read">
          <button type="submit" class="btn sm">Log</button>
        </form>
        ${log.length ? `<table class="ahq-log"><thead><tr><th>Month</th><th>Book</th><th>Royalties</th><th>Units</th><th>KU pages</th><th></th></tr></thead><tbody>
          ${log.map(x => `<tr><td>${esc(monthLabel(x.month))}</td><td>${esc(bookById(x.bookId)?.title || penById(x.penNameId)?.name || 'All books')}</td>
            <td>${esc(money(x.amount))}</td><td>${x.units ? whole(x.units) : ''}</td><td>${x.kenp ? whole(x.kenp) : ''}</td>
            <td class="ahq-edit"><button type="button" class="btn ghost sm" data-delete-royalty="${esc(x.id)}" aria-label="Delete">×</button></td></tr>`).join('')}
        </tbody></table>` : `<p class="hint">Log each month's KDP report here; your royalties goal reads from it.</p>`}
      </section>
      <section class="section ahq-edit">
        <details class="ahq-rates"><summary>KDP rates used here</summary>
          <p class="hint">Amazon.com defaults. KDP changes its terms, so check its royalty and printing-cost pages and correct these when they do.</p>
          <div class="ahq-grid">${[
            ['ebookHighRate', 'Ebook high royalty (0.70 = 70%)'], ['ebookLowRate', 'Ebook low royalty'],
            ['ebookHighMin', 'High royalty from $'], ['ebookHighMax', 'High royalty up to $'],
            ['deliveryPerMB', 'Delivery $ per MB'], ['ebookMB', 'Ebook file size MB'],
            ['paperbackRate', 'Paperback royalty'], ['paperbackLowRate', 'Paperback royalty under the price below'],
            ['paperbackLowBelow', 'Lower paperback royalty below $'], ['printFixed', 'Print cost: fixed $'],
            ['printPerPage', 'Print cost: $ per page'], ['printShortFlat', 'Short-book flat print cost $'],
            ['printShortMaxPages', 'Short book up to pages'], ['kenpRate', 'KU $ per page read'],
          ].map(([k, label]) => `<label>${esc(label)}<input class="field" data-rate="${k}" type="number" step="any" min="0" value="${esc(rates[k])}"></label>`).join('')}</div>
          <div class="btn-row"><button type="button" class="btn sm" data-act="reset-rates">Reset to defaults</button></div>
        </details>
      </section>`
  }

  // ── events ────────────────────────────────────────────────
  function formData(form) {
    const out = {}
    for (const el of form.elements) if (el.name) out[el.name] = el.value
    return out
  }
  const optional = v => v === '' ? null : Number(v)

  // Goal, pen-name and book fields from a form; null when a required one is empty.
  function fieldsFrom(kind, d) {
    if (kind === 'goal') {
      const goal = { kind: d.kind, target: Number(d.target) || 0, start: d.start, deadline: d.deadline, penNameId: d.penNameId, title: d.title.trim(), current: Number(d.current) || 0, unit: d.unit.trim() }
      return goal.target ? goal : null
    }
    if (kind === 'pen') {
      const pen = { name: d.name.trim(), genres: d.genres, tagline: d.tagline, color: d.color, font: d.font, bio: d.bio, notes: d.notes }
      return pen.name ? pen : null
    }
    if (kind === 'book') {
      const book = {
        title: d.title.trim(), penNameId: d.penNameId, stage: d.stage, series: d.series.trim(), seriesNo: optional(d.seriesNo),
        projectId: d.projectId, ebookPrice: optional(d.ebookPrice), paperbackPrice: optional(d.paperbackPrice), pages: optional(d.pages),
        published: d.published, draftBy: d.draftBy, blurb: d.blurb, keywords: d.keywords,
      }
      return book.title ? book : null
    }
    return null
  }

  // The panel saves as you type: apply the form to its record and redraw what's behind it.
  function autosave(form, { full = false } = {}) {
    const kind = form.dataset.form
    const id = form.dataset.id
    const target = kind === 'goal' ? _author.goals.find(g => g.id === id) : kind === 'pen' ? penById(id) : bookById(id)
    const fields = fieldsFrom(kind, formData(form))
    if (!target || !fields) return
    const wasStage = target.stage
    Object.assign(target, fields)
    if (kind === 'book' && target.stage === 'published' && wasStage !== 'published' && !target.published) target.published = today()
    const saved = root()?.querySelector('[data-saved]')
    if (saved) saved.textContent = 'Saving…'
    save()
    if (full) {
      // A stage, pen name or link changed: redraw the panel too, keeping its scroll.
      const scroll = root()?.querySelector('.ahq-panel-body')?.scrollTop || 0
      render()
      const body = root()?.querySelector('.ahq-panel-body')
      if (body) body.scrollTop = scroll
      if (kind === 'book' && wasStage !== target.stage) celebrate()
      return
    }
    renderMain()
    if (kind === 'book') refreshPanelLive(target)
    if (kind === 'pen') {
      const n = root()?.querySelector('.ahq-pen-preview .ahq-pen-name')
      if (n) n.textContent = target.name
      const t = root()?.querySelector('[data-panel-title]')
      if (t) t.textContent = target.name
    }
    if (kind === 'goal') {
      const t = root()?.querySelector('[data-panel-title]')
      if (t) t.textContent = goalTitle(target)
    }
  }

  function closePanel() {
    _editing = null
    render()
    flushPending()
  }

  function onSubmit(e) {
    const form = e.target.closest('form[data-form]')
    if (!form) return
    e.preventDefault()
    const d = formData(form)
    const id = form.dataset.id
    const kind = form.dataset.form
    if (kind === 'goal' || kind === 'pen' || kind === 'book') {
      if (form.dataset.autosave !== undefined) { autosave(form); closePanel(); return }
      const fields = fieldsFrom(kind, d)
      if (!fields) return
      if (kind === 'goal') _author.goals.push({ id: A().makeId('g'), ...fields })
      if (kind === 'pen') _author.penNames.push({ id: A().makeId('p'), ...fields })
    } else if (kind === 'name-idea') {
      const name = d.name.trim()
      if (name && !_author.nameIdeas.includes(name)) _author.nameIdeas.unshift(name)
      save(); render()
      root()?.querySelector('[data-form="name-idea"] input')?.focus()
      return
    } else if (kind === 'research') {
      const item = {
        kind: d.kind, title: d.title.trim(), by: d.by.trim(), url: d.url.trim(), notes: d.notes, action: d.action.trim(),
        status: d.status, heat: d.heat, penNameId: d.penNameId,
        price: optional(d.price), rank: optional(d.rank), reviews: optional(d.reviews), rating: optional(d.rating),
      }
      if (!item.title) return
      if (id === 'new') {
        const newId = A().makeId('m')
        _author.research.push({ id: newId, added: today(), cover: '', ...item })
        // A comp stays open so its cover can go on.
        _editing = item.kind === 'comp' ? { type: 'research', id: newId } : null
        save(); render(); return
      }
      Object.assign(_author.research.find(r => r.id === id) || {}, item)
    } else if (kind === 'royalty') {
      if (!d.month || d.amount === '') return
      const book = bookById(d.bookId)
      _author.royalties.push({ id: A().makeId('r'), month: d.month, bookId: d.bookId, penNameId: book?.penNameId || _pen, amount: Number(d.amount) || 0, units: Number(d.units) || 0, kenp: Number(d.kenp) || 0 })
      save(); render(); return
    }
    _editing = null
    save(); render(); celebrate()
  }

  function onClick(e) {
    const t = e.target.closest('button, [data-open-book], [data-act="close-panel"]')
    if (!t || !root()?.contains(t)) return
    const ds = t.dataset
    if (ds.tab) { _tab = ds.tab; _editing = null; localStorage.setItem('quill_author_tab', _tab); render(); return }
    if ('pen' in ds && t.classList.contains('chip')) { _pen = ds.pen; render(); return }
    if (ds.template != null) { addTemplate(Number(ds.template)); return }
    if (ds.act === 'close-panel' || ds.act === 'cancel') { closePanel(); return }
    if (ds.act === 'new-goal') { _editing = { type: 'goal', id: 'new' }; render(); return }
    if (ds.act === 'new-pen') { _editing = { type: 'pen', id: 'new' }; render(); root()?.querySelector('.ahq-panel [name="name"]')?.focus(); return }
    if (ds.act === 'new-book') { newBook(); return }
    if (ds.act === 'ai-suggest') { runSuggest(); return }
    if (ds.act === 'ai-pin-all') { _ai.result.keywords.forEach(pinKeyword); save(); render(); return }
    if (ds.aiPinKw) { pinKeyword(_ai.result.keywords[Number(ds.aiPinKw)]); save(); render(); return }
    if (ds.aiKwBook) {
      const k = _ai.result.keywords[Number(ds.aiKwBook)]
      const book = bookById(_ai.bookId)
      const list = A().keywordList(book.keywords)
      if (!list.includes(k.phrase)) book.keywords = [...list, k.phrase].join('\n')
      toast(list.length >= 7 ? `Added to ${book.title} — that's more than KDP's 7 boxes` : `Added to ${book.title}'s keywords (${Math.min(7, list.length + 1)} of 7)`)
      save(); render(); return
    }
    if (ds.aiPinTrend) {
      const t = _ai.result.trends[Number(ds.aiPinTrend)]
      _author.research.push({ id: A().makeId('m'), kind: 'trend', title: t.title, heat: t.heat, action: t.action,
        notes: `AI (${t.basis === 'comps' ? 'from your comps' : 'general knowledge'}): ${t.why}`, penNameId: _pen, status: 'watching', added: today(), source: 'ai' })
      _ai.pinned.add('t:' + t.title)
      save(); render(); return
    }
    if (ds.act === 'new-research') { _editing = { type: 'research', id: 'new' }; render(); return }
    if ('kind' in ds && t.classList.contains('chip')) { _kind = ds.kind; _editing = null; render(); return }
    if (ds.editResearch) { _tab = 'market'; _editing = { type: 'research', id: ds.editResearch }; render(); return }
    if (ds.deleteResearch && confirm('Delete this pin?')) {
      const item = _author.research.find(r => r.id === ds.deleteResearch)
      _author.research = _author.research.filter(r => r.id !== ds.deleteResearch)
      _editing = null
      flushNow().then(() => { if (item?.cover) window.quill.deleteAuthorCover(item.cover).catch(() => {}) })
      render(); return
    }
    if (ds.shelve) {
      const item = _author.research.find(r => r.id === ds.shelve)
      item.status = 'done'
      _tab = 'home'
      newBook({ title: item.title, penNameId: item.penNameId, blurb: [item.notes, item.action].filter(Boolean).join('\n\n') })
      return
    }
    if (ds.act === 'reset-rates') { _author.rates = { ...A().DEFAULT_RATES }; save(); render(); return }
    if (ds.editGoal && !isPhone()) { _editing = { type: 'goal', id: ds.editGoal }; render(); return }
    if (ds.editPen) { _editing = { type: 'pen', id: ds.editPen }; render(); return }
    if (ds.openBook && isPhone()) return
    if (ds.openBook) { _editing = { type: 'book', id: ds.openBook }; render(); return }
    if (ds.deleteGoal && confirm('Delete this goal?')) { _author.goals = _author.goals.filter(g => g.id !== ds.deleteGoal); _editing = null; save(); render(); return }
    if (ds.deletePen && confirm('Delete this pen name? Its books stay on the shelf without one.')) {
      _author.penNames = _author.penNames.filter(p => p.id !== ds.deletePen)
      _author.books.forEach(b => { if (b.penNameId === ds.deletePen) b.penNameId = '' })
      if (_pen === ds.deletePen) _pen = ''
      _editing = null; save(); render(); return
    }
    if (ds.deleteBook && confirm('Delete this book from the shelf? Its Quill novel is not touched.')) {
      const book = bookById(ds.deleteBook)
      _author.books = _author.books.filter(b => b.id !== ds.deleteBook)
      _editing = null
      flushNow().then(() => { if (book?.cover) window.quill.deleteAuthorCover(book.cover).catch(() => {}) })
      render(); return
    }
    if (ds.removeCover) { removeCover(ds.removeCover); return }
    if (ds.stageMove) {
      const book = bookById(ds.stageMove)
      const ids = A().STAGE_IDS
      setStage(book, ids[Math.max(0, Math.min(ids.length - 1, ids.indexOf(book.stage) + Number(ds.dir)))])
      return
    }
    if (ds.nameFont) { localStorage.setItem('quill_author_name_font', ds.nameFont); render(); return }
    if (ds.dropName) { _author.nameIdeas.splice(Number(ds.dropName), 1); save(); render(); return }
    if (ds.adoptName) {
      const name = _author.nameIdeas[Number(ds.adoptName)]
      const font = localStorage.getItem('quill_author_name_font') || 'Lora'
      _author.penNames.push({ id: A().makeId('p'), name, font: A().BRAND_FONTS.includes(font) ? font : 'Lora', color: A().PALETTE[_author.penNames.length % A().PALETTE.length] })
      _author.nameIdeas.splice(Number(ds.adoptName), 1)
      save(); render(); return
    }
    if (ds.format) {
      _calc.format = ds.format
      render(); return
    }
    if (ds.deleteRoyalty) { _author.royalties = _author.royalties.filter(r => r.id !== ds.deleteRoyalty); save(); render() }
  }

  function onInput(e) {
    const form = e.target.closest?.('form[data-autosave]')
    if (!form || !root()?.contains(form) || e.target.type === 'file') return
    // Selects, colours and dates change the look of the panel itself; text just saves.
    if (e.target.tagName === 'SELECT') return
    autosave(form)
  }

  function onChange(e) {
    const t = e.target
    if (!root()?.contains(t)) return
    if (t.dataset.coverFor && t.files?.[0]) { addCover(t.dataset.coverFor, t.files[0]); return }
    const auto = t.closest('form[data-autosave]')
    if (auto) {
      if (t.tagName === 'SELECT' || t.type === 'color') autosave(auto, { full: true })
      return
    }
    if ('aiBook' in t.dataset) { _ai.bookId = t.value; render(); return }
    if (t.dataset.researchCover && t.files?.[0]) { addResearchCover(t.dataset.researchCover, t.files[0]); return }
    if (t.dataset.keywordTo !== undefined && t.value) {
      const item = _author.research.find(r => r.id === t.dataset.keywordTo)
      const book = bookById(t.value)
      const list = A().keywordList(book.keywords)
      if (!list.includes(item.title)) book.keywords = [...list, item.title].join('\n')
      toast(list.length >= 7 ? `Added to ${book.title} — that's more than KDP's 7 boxes` : `Added to ${book.title}'s keywords`)
      save(); render(); return
    }
    if (t.name === 'kind' && t.closest('form[data-form="research"]')) {
      const form = t.closest('form')
      form.className = form.className.replace(/\bk-\w+/, 'k-' + t.value)
      return
    }
    if (t.dataset.calc === 'price') { _calc.price[_calc.format] = Number(t.value) || 0; rerenderKeepingFocus(t); return }
    if (t.dataset.calc) { _calc[t.dataset.calc] = Number(t.value) || 0; rerenderKeepingFocus(t); return }
    if ('target' in t.dataset) { _target = Number(t.value) || 0; rerenderKeepingFocus(t); return }
    if (t.dataset.rate) { _author.rates[t.dataset.rate] = Number(t.value) || 0; save(); rerenderKeepingFocus(t); return }
    // A new goal: only "Something else" asks for its own progress and unit.
    if (t.name === 'kind') t.closest('form')?.classList.toggle('custom', t.value === 'custom')
  }

  function rerenderKeepingFocus(t) {
    const sel = t.dataset.calc ? `[data-calc="${t.dataset.calc}"]` : t.dataset.rate ? `[data-rate="${t.dataset.rate}"]` : '[data-target]'
    const open = root()?.querySelector('.ahq-rates')?.open
    render()
    if (open) root()?.querySelector('.ahq-rates')?.setAttribute('open', '')
    const again = root()?.querySelector(sel)
    again?.focus()
  }

  function init() {
    const el = root()
    if (!el || el.dataset.bound) return
    el.dataset.bound = '1'
    el.addEventListener('click', onClick)
    el.addEventListener('submit', onSubmit)
    el.addEventListener('change', onChange)
    el.addEventListener('input', onInput)
    el.addEventListener('keydown', e => { if (e.key === 'Escape' && inPanel()) { e.preventDefault(); closePanel() } })
  }

  // ── dashboard card ────────────────────────────────────────
  async function renderDashCard(el) {
    if (!el) return
    try { await load() } catch { el.hidden = true; return }
    const goal = _author.goals.find(g => g.pinned) || _author.goals[0]
    const desk = _author.books.filter(b => b.stage !== 'published' && b.stage !== 'idea')
      .map(b => ({ b, p: progressOf(b) }))
      .sort((x, y) => y.p.stageIndex - x.p.stageIndex || (y.p.stagePct ?? 0) - (x.p.stagePct ?? 0))[0]
    if (!goal && !desk) { el.hidden = true; return }
    const g = goal ? A().goalProgress(goal, _author, _census, today()) : null
    const quota = desk ? quotaLine(desk.b) : ''
    el.hidden = false
    el.innerHTML = `
      <div class="section-label dash-section-header"><span class="dash-section-label">Author HQ</span>
        <span class="section-actions dash-section-links"><button class="dash-text-btn" type="button" data-open-author>Open →</button></span></div>
      <div class="ahq-dash">
        ${g ? `<div class="ahq-dash-goal">${ring(g.pct, `${g.pct}% of the goal`, 'sm')}<div>
          <div class="ahq-dash-title">${esc(goalTitle(goal))}</div>
          ${paceChip(g)}
          ${g.pace?.next ? `<div class="hint">Book ${g.pace.next.n} due ${esc(monthLabel(g.pace.next.due))}</div>` : ''}
        </div></div>` : ''}
        ${desk ? `<div class="ahq-dash-draft">
          <div class="ahq-dash-title">${esc(desk.b.title)}</div>
          ${stepperHTML(desk.p)}
          <div class="hint">${esc(A().progressLine(desk.p, desk.b))}</div>
          ${quota ? `<div class="hint">${quota}</div>` : ''}
        </div>` : ''}
      </div>`
    applyDynamicStyles(el)
    el.querySelector('[data-open-author]')?.addEventListener('click', () => App.openAuthorHQ())
  }

  return { init, open, flushPending, renderDashCard, _state: () => ({ author: _author, census: _census, editing: _editing }) }
})()

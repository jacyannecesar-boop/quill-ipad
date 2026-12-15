/* authorhq.js — Author HQ: the business side of writing.
 *
 * Four tabs over one document (.author/author.json, cleaned by ../author.js as QuillAuthor):
 *   Goals     long-range goals with pace against their deadline, and the drafts in progress
 *   Pen names personas with a brand colour and font, plus a brainstorm list of names
 *   Bookshelf every book from idea to published, linked to a Quill novel for its draft %
 *   Market    pinned comps, trends, keywords, categories and book ideas, and what you'll do about them
 *   Numbers   KDP royalty calculator, "what it takes", and a monthly royalty log
 * The dashboard shows a small card (renderDashCard). On the iPhone only Goals shows, read-only
 * (web/phone.css hides .ahq-edit and the other tabs).
 */
const AuthorHQ = (() => {
  const A = () => window.QuillAuthor
  const esc = s => window.escapeHtml(s)
  let _author = null
  let _census = { projects: [] }
  let _tab = localStorage.getItem('quill_author_tab') || 'goals'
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

  function render() {
    const el = root()
    if (!el || !_author) return
    // The phone shows Goals only (web/phone.css).
    if (isPhone()) { _tab = 'goals'; _editing = null }
    const tabs = [['goals', 'Goals'], ['pens', 'Pen names'], ['shelf', 'Bookshelf'], ['market', 'Market'], ['numbers', 'Numbers']]
    const pens = _author.penNames
    el.innerHTML = `
      <div class="page-head">
        <div class="kicker">Author HQ</div>
        <h1 class="page-title">The business of <em>your</em> books</h1>
        <p class="page-sub">Goals, pen names, your shelf and the numbers, fed by what you actually write.</p>
      </div>
      <div class="ahq-bar">
        <div class="seg ahq-tabs" role="tablist">${tabs.map(([id, label]) =>
          `<button type="button" role="tab" data-tab="${id}" aria-pressed="${_tab === id}">${label}</button>`).join('')}</div>
        ${pens.length ? `<div class="chip-row ahq-pens">
          <button type="button" class="chip" data-pen="" aria-pressed="${!_pen}">All</button>
          ${pens.map(p => `<button type="button" class="chip ahq-pen-chip" data-pen="${esc(p.id)}" data-color="${esc(p.color)}" aria-pressed="${_pen === p.id}"><i></i>${esc(p.name)}</button>`).join('')}
        </div>` : ''}
      </div>
      <div class="ahq-body" data-tab="${_tab}">${
        _tab === 'pens' ? pensHTML() : _tab === 'shelf' ? shelfHTML() : _tab === 'market' ? marketHTML() : _tab === 'numbers' ? numbersHTML() : goalsHTML()
      }</div>`
    applyDynamicStyles(el)
    if (_tab === 'shelf' || _tab === 'market') loadCovers(el)
  }

  // Colours and widths come from data, so they're set here rather than in markup.
  function applyDynamicStyles(el) {
    el.querySelectorAll('[data-color]').forEach(n => n.style.setProperty('--pen', n.dataset.color))
    el.querySelectorAll('[data-font]').forEach(n => n.style.setProperty('--pen-font', `'${n.dataset.font}'`))
    el.querySelectorAll('[data-pct]').forEach(n => n.style.setProperty('--pct', Math.max(0, Math.min(100, Number(n.dataset.pct) || 0))))
    el.querySelectorAll('[data-h]').forEach(n => n.style.setProperty('--h', n.dataset.h))
  }

  function ring(pct, label) {
    const r = 34, c = 2 * Math.PI * r
    return `<svg class="ahq-ring" viewBox="0 0 80 80" role="img" aria-label="${esc(label)}">
      <circle cx="40" cy="40" r="${r}" class="ahq-ring-track"/>
      <circle cx="40" cy="40" r="${r}" class="ahq-ring-fill" stroke-dasharray="${(c * pct / 100).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 40 40)"/>
      <text x="40" y="45" text-anchor="middle">${pct}%</text>
    </svg>`
  }

  function bar(pct) { return `<div class="ahq-prog" data-pct="${pct}"><span></span></div>` }

  const PACE = {
    ahead: ['Ahead of pace', 'good'], 'on-pace': ['On pace', 'good'], behind: ['Behind pace', 'warn'],
    done: ['Done', 'good'], missed: ['Past the deadline', 'warn'], open: ['In progress', ''],
  }

  // ── Goals ─────────────────────────────────────────────────
  function goalsHTML() {
    const goals = _author.goals.filter(inPen)
    const drafts = _author.books.filter(inPen).map(b => ({ b, p: A().bookProgress(b, _census) }))
      .filter(x => x.b.stage !== 'published' && x.b.stage !== 'idea')
    const editing = _editing?.type === 'goal' ? _editing : null
    return `
      <section class="section">
        <div class="section-label"><span>Goals</span>
          <span class="section-actions ahq-edit"><button type="button" class="btn sm" data-act="new-goal">+ Goal</button></span></div>
        ${editing?.id === 'new' ? goalFormHTML(null) : ''}
        ${goals.length ? `<div class="ahq-goals">${goals.map(g => editing?.id === g.id ? goalFormHTML(g) : goalCardHTML(g)).join('')}</div>`
          : editing ? '' : `<div class="empty-state inline"><p>Set a goal you can see from here. Pick a starting point and change the numbers:</p>
            <div class="btn-row ahq-edit">
              <button type="button" class="btn sm" data-template="books">6 novels in 8 years</button>
              <button type="button" class="btn sm" data-template="royalties">$12,000 a year from KDP</button>
              <button type="button" class="btn sm" data-template="words">500,000 words in 5 years</button>
            </div></div>`}
      </section>
      <section class="section">
        <div class="section-label"><span>On the desk</span></div>
        ${drafts.length ? `<div class="ahq-desk">${drafts.map(({ b, p }) => `
          <button type="button" class="ahq-desk-row" data-open-book="${esc(b.id)}">
            <span class="ahq-desk-title">${esc(b.title)}</span>
            <span class="ahq-desk-stage">${esc(p.stageLabel)}${p.linked && b.stage === 'drafting' && p.goal ? ` · ${whole(p.words)} / ${whole(p.goal)} words` : ''}</span>
            ${bar(b.stage === 'drafting' && p.draftPct != null ? p.draftPct : p.overall)}
            <span class="ahq-desk-pct">${b.stage === 'drafting' && p.draftPct != null ? `${p.draftPct}% drafted` : b.stage === 'drafting' && !p.linked ? 'Link a novel for its %' : b.stage === 'drafting' ? 'Set a word goal for its %' : `${p.overall}% to published`}</span>
          </button>`).join('')}</div>`
          : `<p class="hint">Books you're drafting, revising or getting ready to launch show up here. Add one on the Bookshelf tab.</p>`}
      </section>`
  }

  function goalCardHTML(goal) {
    const g = A().goalProgress(goal, _author, _census, today())
    const pace = g.pace ? PACE[g.pace.status] : null
    const lines = []
    if (g.detail) lines.push(esc(g.detail))
    if (g.pace?.next) {
      const book = _author.books.filter(b => (!goal.penNameId || b.penNameId === goal.penNameId) && b.stage !== 'published')
        .map(b => ({ b, p: A().bookProgress(b, _census) })).sort((x, y) => y.p.overall - x.p.overall)[0]
      lines.push(`On a straight line, book ${g.pace.next.n} is due <b>${esc(monthLabel(g.pace.next.due))}</b>` +
        (book ? ` — ${esc(book.b.title)} is ${book.p.overall}% of the way.` : '.'))
    }
    if (g.pace?.every && goal.kind === 'books') lines.push(`That's one book every ${Math.round(g.pace.every)} months.`)
    if (goal.kind === 'royalties') {
      const w = A().whatItTakes(goal.target, _author.rates, _author.books.filter(b => !goal.penNameId || b.penNameId === goal.penNameId))
      if (w.perYear) lines.push(`Takes about <b>${whole(w.perMonth)} ebook sales a month</b> across ${w.books} book${w.books === 1 ? '' : 's'} (${money(w.perSale)} each).`)
    }
    if (g.pace?.monthsLeft != null && !g.done && goal.deadline) lines.push(`${Math.round(g.pace.monthsLeft)} months to go.`)
    return `<div class="card static ahq-goal${g.done ? ' done' : ''}">
      ${ring(g.pct, `${g.pct}% of the goal`)}
      <div class="ahq-goal-main">
        <div class="ahq-goal-head">
          <span class="card-title">${esc(goalTitle(goal))}</span>
          ${pace && pace[0] ? `<span class="ahq-pace ${pace[1]}">${pace[1] === 'good' ? '✓' : pace[1] === 'warn' ? '!' : '•'} ${pace[0]}</span>` : ''}
        </div>
        <div class="ahq-goal-num">${g.work != null
          ? `<b>${goalValue(goal, g.work)}</b> of ${goalValue(goal, g.target)} books' worth of work done`
          : `<b>${goalValue(goal, g.current)}</b> of ${goalValue(goal, g.target)}`}</div>
        ${lines.map(l => `<div class="card-text">${l}</div>`).join('')}
      </div>
      <div class="ahq-goal-tools ahq-edit">
        <button type="button" class="btn ghost sm" data-edit-goal="${esc(goal.id)}">Edit</button>
      </div>
    </div>`
  }

  function penOptions(selected, none = 'Any pen name') {
    return `<option value="">${esc(none)}</option>` + _author.penNames.map(p =>
      `<option value="${esc(p.id)}"${p.id === selected ? ' selected' : ''}>${esc(p.name)}</option>`).join('')
  }

  function goalFormHTML(goal) {
    const g = goal || { kind: 'books', target: '', start: today(), deadline: '', penNameId: _pen, title: '', current: 0, unit: '' }
    return `<form class="ahq-form card static" data-form="goal" data-id="${esc(goal?.id || 'new')}">
      <div class="ahq-grid">
        <label>Kind<select class="field" name="kind">${A().GOAL_KINDS.map(k =>
          `<option value="${k.id}"${k.id === g.kind ? ' selected' : ''}>${esc(k.label)}</option>`).join('')}</select></label>
        <label>Target<input class="field" name="target" type="number" min="0" step="any" required value="${esc(g.target)}" placeholder="e.g. 6"></label>
        <label>Starting<input class="field" name="start" type="date" value="${esc(g.start)}"></label>
        <label>Deadline<input class="field" name="deadline" type="date" value="${esc(g.deadline)}"></label>
        <label>Pen name<select class="field" name="penNameId">${penOptions(g.penNameId)}</select></label>
        <label>Name it (optional)<input class="field" name="title" value="${esc(g.title)}" placeholder="Leave blank to describe it for you"></label>
        <label class="ahq-custom">So far<input class="field" name="current" type="number" min="0" step="any" value="${esc(g.current)}"></label>
        <label class="ahq-custom">Unit<input class="field" name="unit" value="${esc(g.unit)}" placeholder="e.g. newsletter subscribers"></label>
      </div>
      <p class="hint">Books count published ones, and credit the work done on the rest. Royalties use the last 12 months of your log. Words add up your novels.</p>
      <div class="btn-row">
        <button type="submit" class="btn primary sm">Save goal</button>
        <button type="button" class="btn sm" data-act="cancel">Cancel</button>
        ${goal ? `<button type="button" class="btn danger sm" data-delete-goal="${esc(goal.id)}">Delete</button>` : ''}
      </div>
    </form>`
  }

  function addTemplate(kind) {
    const start = today()
    const years = { books: 8, royalties: 4, words: 5 }[kind]
    const target = { books: 6, royalties: 12000, words: 500000 }[kind]
    const deadline = A().addMonths(start, years * 12)
    _author.goals.push({ id: A().makeId('g'), kind, target, start, deadline, penNameId: _pen, title: '', current: 0, unit: '' })
    save(); render()
  }

  // ── Pen names ─────────────────────────────────────────────
  function pensHTML() {
    const editing = _editing?.type === 'pen' ? _editing : null
    const pens = _author.penNames
    const previewFont = localStorage.getItem('quill_author_name_font') || 'Lora'
    return `
      <section class="section">
        <div class="section-label"><span>Pen names</span>
          <span class="section-actions ahq-edit"><button type="button" class="btn sm" data-act="new-pen">+ Pen name</button></span></div>
        ${editing?.id === 'new' ? penFormHTML(null) : ''}
        ${pens.length ? `<div class="card-grid">${pens.map(p => editing?.id === p.id ? penFormHTML(p) : penCardHTML(p)).join('')}</div>`
          : editing ? '' : `<p class="hint">A pen name is a brand: who it writes for, what it promises, how its covers look. Start with the one you're writing as now.</p>`}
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
    return `<button type="button" class="card ahq-pen" data-color="${esc(p.color)}" data-font="${esc(p.font)}" data-edit-pen="${esc(p.id)}">
      <span class="ahq-pen-name">${esc(p.name)}</span>
      ${p.tagline ? `<span class="card-text">${esc(p.tagline)}</span>` : ''}
      ${p.genres ? `<span class="card-meta">${esc(p.genres)}</span>` : ''}
      <span class="card-meta">${books.length} book${books.length === 1 ? '' : 's'} · ${pub} published</span>
    </button>`
  }

  function penFormHTML(p) {
    const v = p || { name: '', genres: '', tagline: '', bio: '', notes: '', color: A().PALETTE[_author.penNames.length % A().PALETTE.length], font: 'Lora' }
    return `<form class="ahq-form card static ahq-wide" data-form="pen" data-id="${esc(p?.id || 'new')}">
      <div class="ahq-grid">
        <label>Name<input class="field" name="name" required value="${esc(v.name)}" placeholder="e.g. J. A. Thorn"></label>
        <label>Genres<input class="field" name="genres" value="${esc(v.genres)}" placeholder="Dark fantasy, monster hunting"></label>
        <label class="ahq-span">Promise to the reader<input class="field" name="tagline" value="${esc(v.tagline)}" placeholder="Blood, oaths and the things in the dark"></label>
        <label>Brand colour<input class="field ahq-color" name="color" type="color" value="${esc(v.color)}"></label>
        <label>Cover font<select class="field" name="font">${A().BRAND_FONTS.map(f => `<option${f === v.font ? ' selected' : ''}>${esc(f)}</option>`).join('')}</select></label>
        <label class="ahq-span">Author bio<textarea class="field" name="bio" rows="3">${esc(v.bio)}</textarea></label>
        <label class="ahq-span">Notes: readers, comps, voice<textarea class="field" name="notes" rows="3">${esc(v.notes)}</textarea></label>
      </div>
      <div class="btn-row">
        <button type="submit" class="btn primary sm">Save pen name</button>
        <button type="button" class="btn sm" data-act="cancel">Cancel</button>
        ${p ? `<button type="button" class="btn danger sm" data-delete-pen="${esc(p.id)}">Delete</button>` : ''}
      </div>
    </form>`
  }

  // ── Bookshelf ─────────────────────────────────────────────
  function shelfHTML() {
    const editing = _editing?.type === 'book' ? _editing : null
    const books = _author.books.filter(inPen)
    const groups = []
    const pens = _pen ? [penById(_pen)] : [..._author.penNames, null]
    for (const pen of pens) {
      const list = books.filter(b => pen ? b.penNameId === pen.id : !penById(b.penNameId))
      if (list.length) groups.push({ pen, list })
    }
    const order = id => A().STAGES.findIndex(s => s.id === id)
    return `
      <section class="section">
        <div class="section-label"><span>Bookshelf</span>
          <span class="section-actions ahq-edit"><button type="button" class="btn sm" data-act="new-book">+ Book</button></span></div>
        ${editing?.id === 'new' ? bookFormHTML(null) : ''}
        ${editing && editing.id !== 'new' ? bookFormHTML(bookById(editing.id)) : ''}
        ${groups.length ? groups.map(({ pen, list }) => `
          <div class="ahq-shelf-group">
            ${!_pen ? `<div class="ahq-shelf-pen"${pen ? ` data-color="${esc(pen.color)}"` : ''}>${esc(pen ? pen.name : 'No pen name yet')}</div>` : ''}
            <div class="ahq-shelf">${list.sort((a, b) => (a.series || '').localeCompare(b.series || '') || (a.seriesNo ?? 99) - (b.seriesNo ?? 99) || order(b.stage) - order(a.stage))
              .map(bookCardHTML).join('')}</div>
            <div class="ahq-shelf-plank"></div>
          </div>`).join('')
          : editing ? '' : `<p class="hint">Put The Hunter's Blood here first: link it to its Quill novel and its draft % follows your word count.</p>`}
      </section>`
  }

  function coverHTML(book, cls = '') {
    const pen = penById(book.penNameId)
    return `<div class="ahq-cover ${cls}" data-color="${esc(pen?.color || '#555555')}" data-font="${esc(pen?.font || 'Lora')}"${book.cover ? ` data-cover="${esc(book.cover)}"` : ''}>
      <span class="ahq-cover-title">${esc(book.title)}</span>
      <span class="ahq-cover-author">${esc(pen?.name || '')}</span>
    </div>`
  }

  function bookCardHTML(book) {
    const p = A().bookProgress(book, _census)
    const i = A().STAGES.findIndex(s => s.id === book.stage)
    return `<div class="ahq-book">
      <button type="button" class="ahq-book-open" data-open-book="${esc(book.id)}" title="Edit ${esc(book.title)}">${coverHTML(book)}</button>
      <div class="ahq-book-title">${esc(book.title)}</div>
      ${book.series ? `<div class="ahq-book-series">${esc(book.series)}${book.seriesNo != null ? ` #${book.seriesNo}` : ''}</div>` : ''}
      <div class="ahq-book-stage">
        <button type="button" class="btn ghost sm ahq-edit" data-stage-move="${esc(book.id)}" data-dir="-1" ${i <= 0 ? 'disabled' : ''} aria-label="Back a stage">‹</button>
        <span class="ahq-stage s-${esc(book.stage)}">${esc(p.stageLabel)}</span>
        <button type="button" class="btn ghost sm ahq-edit" data-stage-move="${esc(book.id)}" data-dir="1" ${i >= A().STAGES.length - 1 ? 'disabled' : ''} aria-label="On a stage">›</button>
      </div>
      ${bar(p.overall)}
      <div class="ahq-book-pct">${book.stage === 'drafting' && p.draftPct != null ? `${p.draftPct}% drafted · ` : ''}${p.overall}% to published</div>
    </div>`
  }

  function bookFormHTML(book) {
    const b = book || { title: '', penNameId: _pen, series: '', seriesNo: null, stage: 'idea', projectId: '', ebookPrice: null, paperbackPrice: null, pages: null, published: '', blurb: '', keywords: '', cover: '' }
    const projects = _census.projects.slice().sort((x, y) => x.title.localeCompare(y.title))
    return `<form class="ahq-form card static ahq-book-form" data-form="book" data-id="${esc(book?.id || 'new')}">
      <div class="ahq-book-form-cols">
        <div class="ahq-book-form-side">
          ${book ? coverHTML(book, 'big') : ''}
          ${book ? `<div class="btn-row">
            <label class="btn sm ahq-file">${book.cover ? 'Change cover' : 'Add cover'}<input type="file" accept="image/png,image/jpeg,image/webp" data-cover-for="${esc(book.id)}" hidden></label>
            ${book.cover ? `<button type="button" class="btn ghost sm" data-remove-cover="${esc(book.id)}">Remove</button>` : ''}
          </div>
          <div class="ahq-thumbs">
            <div class="kicker">Does it read small?</div>
            <div class="ahq-thumb-row">
              ${[['search', 'Search results'], ['phone', 'Phone'], ['also', 'Also bought']].map(([k, label]) =>
                `<figure>${coverHTML(book, 'thumb-' + k)}<figcaption>${label}</figcaption></figure>`).join('')}
            </div>
          </div>
          ${compsRowHTML(book)}` : '<p class="hint">Save the book, then add its cover.</p>'}
        </div>
        <div class="ahq-grid">
          <label class="ahq-span">Title<input class="field" name="title" required value="${esc(b.title)}"></label>
          <label>Pen name<select class="field" name="penNameId">${penOptions(b.penNameId, 'None yet')}</select></label>
          <label>Stage<select class="field" name="stage">${A().STAGES.map(s => `<option value="${s.id}"${s.id === b.stage ? ' selected' : ''}>${esc(s.label)}</option>`).join('')}</select></label>
          <label>Series<input class="field" name="series" value="${esc(b.series)}"></label>
          <label>Book #<input class="field" name="seriesNo" type="number" min="0" value="${esc(b.seriesNo ?? '')}"></label>
          <label class="ahq-span">Quill novel<select class="field" name="projectId">
            <option value="">Not linked</option>
            ${projects.map(p => `<option value="${esc(p.id)}"${p.id === b.projectId ? ' selected' : ''}>${esc(p.title)} · ${whole(p.totalWords)}${p.goal ? ` / ${whole(p.goal)}` : ''} words</option>`).join('')}
          </select></label>
          <label>Ebook price<input class="field" name="ebookPrice" type="number" min="0" step="0.01" value="${esc(b.ebookPrice ?? '')}" placeholder="4.99"></label>
          <label>Paperback price<input class="field" name="paperbackPrice" type="number" min="0" step="0.01" value="${esc(b.paperbackPrice ?? '')}" placeholder="15.99"></label>
          <label>Print pages<input class="field" name="pages" type="number" min="0" value="${esc(b.pages ?? '')}"></label>
          <label>Published on<input class="field" name="published" type="date" value="${esc(b.published)}"></label>
          <label class="ahq-span">Blurb<textarea class="field" name="blurb" rows="4">${esc(b.blurb)}</textarea></label>
          <label class="ahq-span">Keywords (KDP gives you 7 boxes)<textarea class="field" name="keywords" rows="2" placeholder="one phrase per line">${esc(b.keywords)}</textarea></label>
        </div>
      </div>
      <p class="hint">Linked to a novel with a word goal (on the novel's page), a drafting book's % comes from your word count.</p>
      <div class="btn-row">
        <button type="submit" class="btn primary sm">Save book</button>
        <button type="button" class="btn sm" data-act="cancel">Close</button>
        ${book ? `<button type="button" class="btn danger sm" data-delete-book="${esc(book.id)}">Delete</button>` : ''}
      </div>
    </form>`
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
    if (_tab === 'market') render()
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

  function onSubmit(e) {
    const form = e.target.closest('form[data-form]')
    if (!form) return
    e.preventDefault()
    const d = formData(form)
    const id = form.dataset.id
    const kind = form.dataset.form
    if (kind === 'goal') {
      const goal = { kind: d.kind, target: Number(d.target) || 0, start: d.start, deadline: d.deadline, penNameId: d.penNameId, title: d.title.trim(), current: Number(d.current) || 0, unit: d.unit.trim() }
      if (!goal.target) return
      if (id === 'new') _author.goals.push({ id: A().makeId('g'), ...goal })
      else Object.assign(_author.goals.find(g => g.id === id) || {}, goal)
    } else if (kind === 'pen') {
      const pen = { name: d.name.trim(), genres: d.genres, tagline: d.tagline, color: d.color, font: d.font, bio: d.bio, notes: d.notes }
      if (!pen.name) return
      if (id === 'new') _author.penNames.push({ id: A().makeId('p'), ...pen })
      else Object.assign(penById(id) || {}, pen)
    } else if (kind === 'book') {
      const book = {
        title: d.title.trim(), penNameId: d.penNameId, stage: d.stage, series: d.series.trim(), seriesNo: optional(d.seriesNo),
        projectId: d.projectId, ebookPrice: optional(d.ebookPrice), paperbackPrice: optional(d.paperbackPrice), pages: optional(d.pages),
        published: d.published, blurb: d.blurb, keywords: d.keywords,
      }
      if (!book.title) return
      if (id === 'new') {
        const newId = A().makeId('b')
        _author.books.push({ id: newId, cover: '', ...book })
        // Stay open so a cover can go on straight away.
        _editing = { type: 'book', id: newId }
        save(); render(); return
      }
      Object.assign(bookById(id) || {}, book)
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
    const t = e.target.closest('button, [data-open-book]')
    if (!t || !root()?.contains(t)) return
    const ds = t.dataset
    if (ds.tab) { _tab = ds.tab; _editing = null; localStorage.setItem('quill_author_tab', _tab); render(); return }
    if ('pen' in ds && t.classList.contains('chip')) { _pen = ds.pen; render(); return }
    if (ds.template) { addTemplate(ds.template); return }
    if (ds.act === 'cancel') { _editing = null; render(); return }
    if (ds.act === 'new-goal') { _editing = { type: 'goal', id: 'new' }; render(); return }
    if (ds.act === 'new-pen') { _editing = { type: 'pen', id: 'new' }; render(); return }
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
      const bookId = A().makeId('b')
      _author.books.push({ id: bookId, title: item.title, penNameId: item.penNameId, stage: 'idea', blurb: [item.notes, item.action].filter(Boolean).join('\n\n'), cover: '' })
      item.status = 'done'
      save(); _tab = 'shelf'; _editing = { type: 'book', id: bookId }; render(); return
    }
    if (ds.act === 'new-book') { _editing = { type: 'book', id: 'new' }; render(); return }
    if (ds.act === 'reset-rates') { _author.rates = { ...A().DEFAULT_RATES }; save(); render(); return }
    if (ds.editGoal) { _editing = { type: 'goal', id: ds.editGoal }; render(); return }
    if (ds.editPen) { _editing = { type: 'pen', id: ds.editPen }; render(); return }
    if (ds.openBook && isPhone()) return
    if (ds.openBook) { _tab = 'shelf'; _editing = { type: 'book', id: ds.openBook }; render(); root()?.querySelector('.ahq-book-form')?.scrollIntoView({ block: 'nearest' }); return }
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
      const ids = A().STAGES.map(s => s.id)
      const i = Math.max(0, Math.min(ids.length - 1, ids.indexOf(book.stage) + Number(ds.dir)))
      book.stage = ids[i]
      if (book.stage === 'published' && !book.published) book.published = today()
      save(); render(); celebrate(); return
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

  function onChange(e) {
    const t = e.target
    if (!root()?.contains(t)) return
    if (t.dataset.coverFor && t.files?.[0]) { addCover(t.dataset.coverFor, t.files[0]); return }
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
    // Goal kind: only "Something else" asks for its own progress and unit.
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
    // Show the custom-goal fields as soon as a form appears.
    new MutationObserver(() => el.querySelectorAll('form[data-form="goal"]').forEach(f =>
      f.classList.toggle('custom', f.elements.kind?.value === 'custom'))).observe(el, { childList: true, subtree: true })
  }

  // ── dashboard card ────────────────────────────────────────
  async function renderDashCard(el) {
    if (!el) return
    try { await load() } catch { el.hidden = true; return }
    const goal = _author.goals.find(g => g.pinned) || _author.goals[0]
    const draft = _author.books.map(b => ({ b, p: A().bookProgress(b, _census) }))
      .filter(x => x.b.stage === 'drafting' || (x.b.stage !== 'idea' && x.b.stage !== 'published'))
      .sort((x, y) => y.p.overall - x.p.overall)[0]
    if (!goal && !draft) { el.hidden = true; return }
    const g = goal ? A().goalProgress(goal, _author, _census, today()) : null
    const pace = g?.pace ? PACE[g.pace.status] : null
    el.hidden = false
    el.innerHTML = `
      <div class="section-label dash-section-header"><span class="dash-section-label">Author HQ</span>
        <span class="section-actions dash-section-links"><button class="dash-text-btn" type="button" data-open-author>Open →</button></span></div>
      <div class="ahq-dash">
        ${g ? `<div class="ahq-dash-goal">${ring(g.pct, `${g.pct}% of the goal`)}<div>
          <div class="ahq-dash-title">${esc(goalTitle(goal))}</div>
          ${pace && pace[0] ? `<span class="ahq-pace ${pace[1]}">${pace[0]}</span>` : ''}
          ${g.pace?.next ? `<div class="hint">Book ${g.pace.next.n} due ${esc(monthLabel(g.pace.next.due))}</div>` : ''}
        </div></div>` : ''}
        ${draft ? `<div class="ahq-dash-draft">
          <div class="ahq-dash-title">${esc(draft.b.title)}</div>
          ${bar(draft.b.stage === 'drafting' && draft.p.draftPct != null ? draft.p.draftPct : draft.p.overall)}
          <div class="hint">${draft.b.stage === 'drafting' && draft.p.draftPct != null ? `${draft.p.draftPct}% drafted` : `${esc(draft.p.stageLabel)} · ${draft.p.overall}% to published`}</div>
        </div>` : ''}
      </div>`
    applyDynamicStyles(el)
    el.querySelector('[data-open-author]')?.addEventListener('click', () => App.openAuthorHQ())
  }

  return { init, open, flushPending, renderDashCard, _state: () => ({ author: _author, census: _census }) }
})()

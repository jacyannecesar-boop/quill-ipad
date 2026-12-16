/* author.js — Author HQ: pen names, the bookshelf, long-range goals and KDP royalty maths.
 *
 * One document per library in .author/author.json. Books can be linked to a Quill novel, and
 * then their draft progress comes from the manuscript census (words written / project word goal).
 *
 * Pure: shared by main (cleaning what's saved) and the renderer (window.QuillAuthor). */
;(function (root, factory) {
  const api = factory()
  if (typeof module !== 'undefined' && module.exports) module.exports = api
  else root.QuillAuthor = api
})(typeof self !== 'undefined' ? self : globalThis, function () {
  const VERSION = 1

  // A book's road from idea to Amazon. `at` is how far along the whole road a book is when it
  // reaches the stage; drafting fills the stretch up to revising from the manuscript.
  const STAGES = [
    { id: 'idea', label: 'Idea', at: 0 },
    { id: 'drafting', label: 'Drafting', at: 5 },
    { id: 'revising', label: 'Revising', at: 55 },
    { id: 'editing', label: 'Editing', at: 70 },
    { id: 'cover', label: 'Cover & blurb', at: 80 },
    { id: 'launch', label: 'Launch-ready', at: 90 },
    { id: 'published', label: 'Published', at: 100 },
  ]
  const STAGE_IDS = STAGES.map(s => s.id)

  const GOAL_KINDS = [
    { id: 'books', label: 'Books published', unit: 'books' },
    { id: 'royalties', label: 'Yearly royalties', unit: '$ a year' },
    { id: 'words', label: 'Words written', unit: 'words' },
    { id: 'custom', label: 'Something else', unit: '' },
  ]
  const GOAL_KIND_IDS = GOAL_KINDS.map(k => k.id)

  // Amazon.com defaults. KDP changes these; every one is editable on the Numbers tab.
  const DEFAULT_RATES = {
    ebookHighRate: 0.70, ebookLowRate: 0.35,
    ebookHighMin: 2.99, ebookHighMax: 9.99,
    deliveryPerMB: 0.15, ebookMB: 2,
    paperbackRate: 0.60, paperbackLowRate: 0.50, paperbackLowBelow: 9.99,
    printFixed: 1.00, printPerPage: 0.012, printShortFlat: 2.30, printShortMaxPages: 108,
    kenpRate: 0.0045,
  }

  // Royalties arrive in each store's currency. Approximate rates to US dollars, editable on the
  // Numbers tab, because what lands in the bank depends on the day Amazon pays.
  const DEFAULT_FX = { USD: 1, GBP: 1.27, EUR: 1.08, CAD: 0.73, AUD: 0.66, INR: 0.012, JPY: 0.0067, MXN: 0.055, BRL: 0.18 }

  // Book lengths and what they usually sell for. All editable in the planner.
  const LENGTH_PRESETS = [
    { id: 'novel', label: 'Novel', words: 90000, price: 4.99, kenpc: 450, pages: 320, paperback: 15.99 },
    { id: 'novella', label: 'Novella', words: 35000, price: 2.99, kenpc: 180, pages: 130, paperback: 9.99 },
    { id: 'short', label: 'Short', words: 10000, price: 0.99, kenpc: 60, pages: 50, paperback: 0 },
  ]
  const LENGTH_IDS = LENGTH_PRESETS.map(l => l.id)

  const COST_KINDS = [
    { id: 'ads', label: 'Ads' }, { id: 'cover', label: 'Cover' }, { id: 'editing', label: 'Editing' },
    { id: 'formatting', label: 'Formatting' }, { id: 'other', label: 'Other' },
  ]
  const COST_KIND_IDS = COST_KINDS.map(k => k.id)

  // Market research: what you pin while you watch the shelf, and what you mean to do about it.
  const RESEARCH_KINDS = [
    { id: 'comp', label: 'Comp', plural: 'Comps',  hint: 'A book like yours that sells: its cover, price, rank and what readers say.' },
    { id: 'trend', label: 'Trend', plural: 'Trends',  hint: 'Something moving: a trope, a subgenre, a cover style, a TikTok wave.' },
    { id: 'keyword', label: 'Keyword', plural: 'Keywords',  hint: 'A phrase readers type into Amazon. Your books get seven.' },
    { id: 'category', label: 'Category', plural: 'Categories',  hint: 'A browse category worth ranking in, and how hard it is.' },
    { id: 'idea', label: 'Book idea', plural: 'Book ideas',  hint: 'A book you could write for what you see. Put it on the shelf when it’s real.' },
  ]
  const RESEARCH_KIND_IDS = RESEARCH_KINDS.map(k => k.id)
  const RESEARCH_STATUSES = ['watching', 'acting', 'done']
  const HEAT = ['rising', 'steady', 'fading']

  const PALETTE = ['#8a4b5c', '#3f6e8c', '#5f7a3a', '#9a6d1f', '#6b4f8a', '#2f7f78', '#a0522d']
  const BRAND_FONTS = ['Lora', 'Poppins', 'Georgia', 'Playfair Display', 'Cinzel', 'Courier New']

  const SAFE_ID = /^[A-Za-z0-9_-]{1,64}$/
  const str = (v, max = 400) => typeof v === 'string' ? v.slice(0, max) : ''
  const num = (v, min = 0, max = 1e9) => {
    const n = Number(v)
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : 0
  }
  const optNum = (v, min = 0, max = 1e9) => v === '' || v == null || !Number.isFinite(Number(v)) ? null : num(v, min, max)
  const dateStr = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : ''
  const monthStr = v => typeof v === 'string' && /^\d{4}-\d{2}$/.test(v) ? v : ''
  const color = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : ''
  const isObj = v => v && typeof v === 'object' && !Array.isArray(v)
  const ids = new Set()

  function makeId(prefix = 'a') {
    return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
  }

  // Each list keeps fields it doesn't know (a later version's), cleans the ones it does, and
  // drops entries without a usable id or a duplicate id.
  function cleanList(list, cleanOne) {
    ids.clear()
    return (Array.isArray(list) ? list : []).filter(isObj).map(cleanOne).filter(item => {
      if (!item || !SAFE_ID.test(item.id) || ids.has(item.id)) return false
      ids.add(item.id)
      return true
    })
  }

  function cleanPenName(p, i) {
    return {
      ...p,
      id: str(p.id, 64),
      name: str(p.name, 120).trim() || 'Untitled pen name',
      genres: str(p.genres, 200),
      tagline: str(p.tagline, 200),
      bio: str(p.bio, 4000),
      notes: str(p.notes, 8000),
      color: color(p.color) || PALETTE[i % PALETTE.length],
      font: BRAND_FONTS.includes(p.font) ? p.font : 'Lora',
    }
  }

  function cleanBook(b) {
    return {
      ...b,
      id: str(b.id, 64),
      title: str(b.title, 200).trim() || 'Untitled book',
      penNameId: str(b.penNameId, 64),
      series: str(b.series, 200),
      seriesNo: optNum(b.seriesNo, 0, 999),
      stage: STAGE_IDS.includes(b.stage) ? b.stage : 'idea',
      projectId: str(b.projectId, 64),
      cover: typeof b.cover === 'string' && /^[A-Za-z0-9_-]+\.(png|jpe?g|webp|gif)$/.test(b.cover) ? b.cover : '',
      published: dateStr(b.published),
      draftBy: dateStr(b.draftBy),
      ebookPrice: optNum(b.ebookPrice, 0, 999),
      paperbackPrice: optNum(b.paperbackPrice, 0, 999),
      pages: optNum(b.pages, 0, 2000),
      blurb: str(b.blurb, 8000),
      keywords: str(b.keywords, 2000),
      length: LENGTH_IDS.includes(b.length) ? b.length : '',
      kenpc: optNum(b.kenpc, 0, 10000),
      // The ASINs and ISBNs KDP reports this book under (ebook, paperback, hardcover).
      asins: (Array.isArray(b.asins) ? b.asins : []).map(a => str(a, 20).trim().toUpperCase()).filter(a => /^[A-Z0-9-]{10,17}$/.test(a)).slice(0, 12),
    }
  }

  function cleanCost(c) {
    return {
      ...c,
      id: str(c.id, 64),
      date: dateStr(c.date),
      bookId: str(c.bookId, 64),
      penNameId: str(c.penNameId, 64),
      kind: COST_KIND_IDS.includes(c.kind) ? c.kind : 'other',
      amount: num(c.amount, 0, 1e9),
      note: str(c.note, 400),
    }
  }

  // A saved planner scenario: a name and the inputs it was saved with (plain numbers).
  function cleanScenario(s) {
    const inputs = {}
    if (isObj(s.inputs)) for (const [k, v] of Object.entries(s.inputs).slice(0, 40)) {
      if (Array.isArray(v)) inputs[k] = v.slice(0, 30).map(x => num(x, -1e9, 1e9))
      else if (typeof v === 'number' || (typeof v === 'string' && v.length < 80)) inputs[k] = v
    }
    return { ...s, id: str(s.id, 64), name: str(s.name, 120).trim() || 'Scenario', saved: dateStr(s.saved), inputs }
  }

  function cleanGoal(g) {
    return {
      ...g,
      id: str(g.id, 64),
      kind: GOAL_KIND_IDS.includes(g.kind) ? g.kind : 'custom',
      title: str(g.title, 200),
      target: num(g.target, 0, 1e12),
      current: num(g.current, 0, 1e12),
      unit: str(g.unit, 40),
      start: dateStr(g.start),
      deadline: dateStr(g.deadline),
      penNameId: str(g.penNameId, 64),
      pinned: !!g.pinned,
    }
  }

  function cleanRoyalty(r) {
    return {
      ...r,
      id: str(r.id, 64),
      month: monthStr(r.month),
      penNameId: str(r.penNameId, 64),
      bookId: str(r.bookId, 64),
      amount: num(r.amount, -1e9, 1e9),
      units: num(r.units, 0, 1e9),
      kenp: num(r.kenp, 0, 1e12),
    }
  }

  function cleanResearch(r) {
    return {
      ...r,
      id: str(r.id, 64),
      kind: RESEARCH_KIND_IDS.includes(r.kind) ? r.kind : 'comp',
      title: str(r.title, 200).trim() || 'Untitled',
      by: str(r.by, 200),
      url: typeof r.url === 'string' && /^https?:\/\//i.test(r.url.trim()) ? r.url.trim().slice(0, 2000) : '',
      notes: str(r.notes, 8000),
      action: str(r.action, 2000),
      status: RESEARCH_STATUSES.includes(r.status) ? r.status : 'watching',
      heat: HEAT.includes(r.heat) ? r.heat : '',
      penNameId: str(r.penNameId, 64),
      added: dateStr(r.added),
      price: optNum(r.price, 0, 999),
      rank: optNum(r.rank, 0, 1e8),
      reviews: optNum(r.reviews, 0, 1e8),
      rating: optNum(r.rating, 0, 5),
      cover: typeof r.cover === 'string' && /^[A-Za-z0-9_-]+\.(png|jpe?g|webp|gif)$/.test(r.cover) ? r.cover : '',
    }
  }

  function cleanRates(r) {
    const out = { ...DEFAULT_RATES }
    if (isObj(r)) for (const key of Object.keys(DEFAULT_RATES)) {
      if (r[key] !== '' && r[key] != null && Number.isFinite(Number(r[key]))) out[key] = num(r[key], 0, 10000)
    }
    out.fx = { ...DEFAULT_FX }
    if (isObj(r) && isObj(r.fx)) for (const [k, v] of Object.entries(r.fx)) {
      if (/^[A-Z]{3}$/.test(k) && Number(v) > 0) out.fx[k] = num(v, 0, 10000)
    }
    return out
  }

  function normalize(raw) {
    const d = isObj(raw) ? raw : {}
    return {
      ...d,
      version: VERSION,
      penNames: cleanList(d.penNames, cleanPenName),
      books: cleanList(d.books, cleanBook),
      goals: cleanList(d.goals, cleanGoal).filter(g => g.target > 0 || g.kind === 'custom'),
      royalties: cleanList(d.royalties, cleanRoyalty).filter(r => r.month),
      nameIdeas: (Array.isArray(d.nameIdeas) ? d.nameIdeas : []).map(n => str(n, 120).trim()).filter(Boolean).slice(0, 500),
      rates: cleanRates(d.rates),
      research: cleanList(d.research, cleanResearch),
      costs: cleanList(d.costs, cleanCost).filter(c => c.date),
      scenarios: cleanList(d.scenarios, cleanScenario),
    }
  }

  // ── progress ────────────────────────────────────────────────
  const projectFor = (book, census) => book.projectId
    ? (census?.projects || []).find(p => p.id === book.projectId) || null
    : null

  // How far a book is: the draft's own % (when there's a linked novel with a word goal) and
  // its place on the whole road to published.
  function bookProgress(book, census) {
    const project = projectFor(book, census)
    const words = project ? project.totalWords || 0 : 0
    const goal = project ? project.goal || 0 : 0
    const draftPct = goal > 0 ? Math.min(100, Math.round(words / goal * 100)) : null
    const stage = STAGES.find(s => s.id === book.stage) || STAGES[0]
    const next = STAGES[STAGE_IDS.indexOf(stage.id) + 1]
    let overall = stage.at
    if (stage.id === 'drafting' && draftPct != null && next) overall = stage.at + (next.at - stage.at) * draftPct / 100
    // Past drafting, the draft is done whatever the count says.
    const shownDraft = STAGE_IDS.indexOf(stage.id) > STAGE_IDS.indexOf('drafting') ? 100 : draftPct
    const stageIndex = STAGE_IDS.indexOf(stage.id)
    return {
      stage: stage.id, stageLabel: stage.label, stageIndex,
      nextStage: next ? next.id : '', nextLabel: next ? next.label : '',
      // Progress inside the step the book is on. Only drafting has a measure (the word count).
      stagePct: stage.id === 'drafting' ? draftPct : null,
      linked: !!project, projectTitle: project?.title || '', words, goal,
      draftPct: shownDraft,
      // The whole road to published, used only to credit work in progress toward a books goal.
      overall: Math.round(overall),
    }
  }

  // One line about where a book is, in terms of the step it's on and the one after it.
  function progressLine(p, book = {}) {
    if (p.stage === 'published') return book.published ? `Published ${monthName(book.published)}` : 'Published'
    const next = p.nextLabel ? ` · next: ${p.nextLabel}` : ''
    if (p.stage === 'drafting') {
      if (p.stagePct != null) return `${p.stagePct}% drafted${next}`
      return `Drafting${next}`
    }
    return `${p.stageLabel}${next}`
  }

  function monthName(iso) {
    const d = parseDate(iso)
    return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
  }

  // Words a day to finish the draft by a date: the book's own draft-by, else `fallbackDue`
  // (the books goal's next due date). Null without a word goal, a date, or words left.
  function dailyQuota(book, census, today, fallbackDue = '') {
    const p = bookProgress(book, census)
    if (p.stage !== 'drafting' || !p.goal) return null
    const by = book.draftBy || fallbackDue
    if (!by) return null
    const left = Math.max(0, p.goal - p.words)
    if (!left) return { words: 0, left: 0, days: 0, by, late: false }
    const days = Math.round((parseDate(by) - parseDate(today)) / 86400000)
    if (days <= 0) return { words: left, left, days: 0, by, late: true }
    return { words: Math.ceil(left / days), left, days, by, late: false }
  }

  // Quick-add goals. Every one stays offered; one that already exists is marked `added`.
  const GOAL_TEMPLATES = [
    { id: 'books', kind: 'books', target: 6, years: 8, label: '6 novels in 8 years' },
    { id: 'royalties', kind: 'royalties', target: 12000, years: 4, label: '$12,000 a year from KDP' },
    { id: 'words', kind: 'words', target: 500000, years: 5, label: '500,000 words in 5 years' },
    { id: 'books-year', kind: 'books', target: 2, years: 1, label: '2 books this year' },
  ]
  function goalTemplates(author, penNameId = '') {
    return GOAL_TEMPLATES.map(t => ({
      ...t,
      added: author.goals.some(g => g.kind === t.kind && g.target === t.target && (g.penNameId || '') === (penNameId || '')),
    }))
  }

  function parseDate(s) {
    const [y, m, d] = String(s).split('-').map(Number)
    return new Date(y, (m || 1) - 1, d || 1)
  }
  function isoDate(dt) {
    const p = n => String(n).padStart(2, '0')
    return `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())}`
  }
  function addMonths(s, months) {
    const dt = parseDate(s)
    const whole = Math.floor(months)
    const out = new Date(dt.getFullYear(), dt.getMonth() + whole, dt.getDate())
    out.setDate(out.getDate() + Math.round((months - whole) * 30.44))
    return isoDate(out)
  }
  function monthsBetween(a, b) {
    // Calendar months, so 2026-09-01 → 2034-09-01 is exactly 96.
    const x = parseDate(a), y = parseDate(b)
    return (y.getFullYear() - x.getFullYear()) * 12 + (y.getMonth() - x.getMonth()) + (y.getDate() - x.getDate()) / 30.44
  }

  // Royalties logged by hand, plus `imported` month totals from KDP reports
  // ([{ month, penNameId, amount }], from author-sales.js monthTotals). A month with imported
  // sales uses them in place of what was typed in for it.
  function royaltyTotal(author, { penNameId = '', from = '', to = '' } = {}, imported = null) {
    const bookPen = new Map(author.books.map(b => [b.id, b.penNameId]))
    const inPen = r => !penNameId || r.penNameId === penNameId || bookPen.get(r.bookId) === penNameId
    const inRange = r => (!from || r.month >= from) && (!to || r.month <= to)
    const imp = (imported || []).filter(inRange).filter(r => !penNameId || r.penNameId === penNameId)
    const covered = new Set((imported || []).map(r => r.month))
    return author.royalties.filter(inPen).filter(inRange).filter(r => !covered.has(r.month)).reduce((sum, r) => sum + r.amount, 0)
      + imp.reduce((sum, r) => sum + r.amount, 0)
  }

  // Where a goal stands: current against target, and against the straight line from its start
  // to its deadline (pace). `today` is an ISO date, so the result doesn't depend on the clock.
  function goalProgress(goal, author, census, today) {
    const books = author.books.filter(b => !goal.penNameId || b.penNameId === goal.penNameId)
    let current = 0, work = null, detail = ''
    if (goal.kind === 'books') {
      current = books.filter(b => b.stage === 'published').length
      // Credit for the books on the way: a half-drafted novel is half a book's worth of work
      // toward "the next one", and that's what keeps the bar moving between launches.
      work = books.reduce((sum, b) => sum + bookProgress(b, census).overall / 100, 0)
      detail = `${current} published so far`
    } else if (goal.kind === 'royalties') {
      const end = today.slice(0, 7)
      const from = addMonths(today, -11).slice(0, 7)
      current = royaltyTotal(author, { penNameId: goal.penNameId, from, to: end }, census?.salesMonths)
      detail = 'last 12 months'
    } else if (goal.kind === 'words') {
      const linked = new Set(books.map(b => b.projectId).filter(Boolean))
      const projects = (census?.projects || []).filter(p => goal.penNameId ? linked.has(p.id) : true)
      current = projects.reduce((sum, p) => sum + (p.totalWords || 0), 0)
      detail = goal.penNameId ? 'in linked novels' : 'across all novels'
    } else {
      current = goal.current
    }
    const target = goal.target
    const measured = work != null ? Math.min(work, target) : current
    const pct = target > 0 ? Math.min(100, Math.round(measured / target * 100)) : 0
    const done = target > 0 && current >= target

    let pace = null
    if (goal.start && goal.deadline && goal.deadline > goal.start && target > 0 && goal.kind !== 'royalties') {
      const span = monthsBetween(goal.start, goal.deadline)
      const gone = Math.max(0, Math.min(span, monthsBetween(goal.start, today)))
      const expected = target * gone / span
      const slack = Math.max(target * 0.05, goal.kind === 'books' ? 0.25 : 0)
      const status = done ? 'done'
        : today > goal.deadline ? 'missed'
        : measured >= expected + slack ? 'ahead'
        : measured >= expected - slack ? 'on-pace'
        : 'behind'
      const every = span / target
      const pace_ = { status, expected, monthsLeft: Math.max(0, span - gone), every }
      if (goal.kind === 'books' && !done) {
        // The next book's due date on the straight line, and the date it should be fully drafted by.
        const nth = current + 1
        pace_.next = { n: nth, due: addMonths(goal.start, every * nth) }
      }
      pace = pace_
    } else if (goal.kind === 'royalties' && goal.deadline) {
      pace = { status: done ? 'done' : today > goal.deadline ? 'missed' : 'open', monthsLeft: Math.max(0, monthsBetween(today, goal.deadline)) }
    } else if (done) {
      pace = { status: 'done' }
    }
    return { current, target, work, pct, done, detail, pace }
  }

  // Milestones the writer has crossed for a goal: every 10%, plus done. Keys are stable so a
  // celebration only plays once.
  function milestones(goal, progress) {
    const out = []
    for (let p = 10; p <= 100; p += 10) if (progress.pct >= p) out.push(`${goal.id}:${p}`)
    return out
  }

  // ── KDP money ───────────────────────────────────────────────
  const cents = n => Math.round(n * 100) / 100

  function printCost(rates, pages) {
    const p = Math.max(0, Number(pages) || 0)
    if (!p) return 0
    return cents(p <= rates.printShortMaxPages ? rates.printShortFlat : rates.printFixed + rates.printPerPage * p)
  }

  // What one sale earns. format: 'ebook' | 'paperback' | 'kenp' (price is then pages read).
  function royalty(ratesIn, format, price, pages) {
    const rates = cleanRates(ratesIn)
    const list = Math.max(0, Number(price) || 0)
    if (format === 'ebook') {
      const high = list >= rates.ebookHighMin && list <= rates.ebookHighMax
      const delivery = high ? rates.deliveryPerMB * rates.ebookMB : 0
      const each = high ? list * rates.ebookHighRate - delivery : list * rates.ebookLowRate
      return { each: cents(Math.max(0, each)), rate: high ? rates.ebookHighRate : rates.ebookLowRate, delivery: cents(delivery), band: high ? 'high' : 'low' }
    }
    if (format === 'paperback') {
      const rate = list < rates.paperbackLowBelow ? rates.paperbackLowRate : rates.paperbackRate
      const print = printCost(rates, pages)
      const each = list * rate - print
      // The lowest list price at which a copy earns anything.
      const minPrice = cents(print / rates.paperbackRate)
      return { each: cents(each), rate, print, minPrice, band: rate === rates.paperbackRate ? 'high' : 'low' }
    }
    if (format === 'kenp') return { each: cents(list * rates.kenpRate * 1000) / 1000, rate: rates.kenpRate }
    return { each: 0, rate: 0 }
  }

  // To make `target` a year: how many sales that takes, given the planned catalogue and each
  // book's ebook price. A blank price counts as $4.99.
  function whatItTakes(target, ratesIn, books, { defaultPrice = 4.99 } = {}) {
    const catalog = (books || []).length ? books : [{ ebookPrice: defaultPrice }]
    const perSale = catalog.reduce((sum, b) => sum + royalty(ratesIn, 'ebook', b.ebookPrice ?? defaultPrice).each, 0) / catalog.length
    const t = Math.max(0, Number(target) || 0)
    if (!perSale || !t) return { perSale: cents(perSale), perYear: 0, perMonth: 0, perDay: 0, perBookPerMonth: 0, books: catalog.length }
    const perYear = Math.ceil(t / perSale)
    return {
      perSale: cents(perSale), perYear,
      perMonth: Math.ceil(perYear / 12), perDay: Math.ceil(perYear / 365 * 10) / 10,
      perBookPerMonth: Math.ceil(perYear / 12 / catalog.length), books: catalog.length,
    }
  }

  // Royalties by month for the last `n` months, oldest first, for the chart.
  function monthlySeries(author, today, n = 12, penNameId = '') {
    const out = []
    for (let i = n - 1; i >= 0; i--) {
      const month = addMonths(today.slice(0, 7) + '-01', -i).slice(0, 7)
      out.push({ month, amount: cents(royaltyTotal(author, { penNameId, from: month, to: month })) })
    }
    return out
  }

  // Every cover file the document still uses (books and comps), so none is deleted in use.
  function coversInUse(author) {
    return new Set([...author.books, ...author.research].map(x => x.cover).filter(Boolean))
  }

  // Whether `url` is a web link saved on a Market pin. Compared as parsed URLs, because the
  // browser normalises what it opens (https://a.com becomes https://a.com/).
  function isPinnedLink(author, url) {
    const href = u => { try { const p = new URL(String(u)); return /^https?:$/.test(p.protocol) ? p.href : null } catch { return null } }
    const wanted = href(url)
    return !!wanted && (author?.research || []).some(r => r.url && href(r.url) === wanted)
  }

  // ── AI: keywords and trends from the comps ────────────────
  // The model can't see Amazon. It reads what the writer pinned (comps with their numbers and
  // notes, trends, keywords, categories), the pen name and the book, and reasons from those and
  // what it knows of the genre. The UI says so, and every suggestion is the writer's to check.
  const KEYWORD_MAX = 50

  function suggestionPrompt(author, { penNameId = '', bookId = '' } = {}) {
    const pen = author.penNames.find(p => p.id === penNameId) || null
    const book = author.books.find(b => b.id === bookId) || null
    const mine = r => !penNameId || !r.penNameId || r.penNameId === penNameId
    const pins = author.research.filter(mine)
    const comps = pins.filter(r => r.kind === 'comp')
    const line = (label, v) => v == null || v === '' ? '' : `${label}: ${v}`
    const block = items => items.map(x => x.filter(Boolean).join('; ')).join('\n') || '(none)'
    const user = [
      pen ? `PEN NAME: ${pen.name}\n${[line('Genres', pen.genres), line('Promise to readers', pen.tagline), line('Notes', pen.notes)].filter(Boolean).join('\n')}` : 'PEN NAME: (not chosen)',
      book ? `BOOK: ${book.title}\n${[line('Series', book.series && `${book.series}${book.seriesNo != null ? ' #' + book.seriesNo : ''}`), line('Blurb', book.blurb), line('Current keywords', keywordList(book.keywords).join(' | '))].filter(Boolean).join('\n')}` : '',
      `COMPS (books like this one that the writer is watching):\n${block(comps.map(c => [c.title, c.by && `by ${c.by}`, c.price != null && `$${c.price}`, c.rank != null && `Best Sellers Rank #${c.rank}`, c.reviews != null && `${c.reviews} reviews`, c.rating != null && `${c.rating} stars`, c.notes && `notes: ${c.notes}`]))}`,
      `TRENDS THE WRITER HAS NOTICED:\n${block(pins.filter(r => r.kind === 'trend').map(t => [t.title, t.heat, t.notes]))}`,
      `KEYWORDS ALREADY PINNED:\n${block(pins.filter(r => r.kind === 'keyword').map(k => [k.title]))}`,
      `CATEGORIES PINNED:\n${block(pins.filter(r => r.kind === 'category').map(c => [c.title, c.rank != null && `#1 at about #${c.rank} overall`, c.notes]))}`,
    ].filter(Boolean).join('\n\n')
    const system = `You help an indie author publishing on Amazon KDP find search keywords and market trends.
You cannot see Amazon or any live data. Reason only from the comps and notes you are given and from what you know about the genre and its readers, and say so in "basis" when a point rests on general knowledge rather than the comps.

Keywords are phrases readers type into the Amazon search bar. KDP gives each book seven keyword boxes. Rules: at most ${KEYWORD_MAX} characters; lowercase; no other authors' names, series names or trademarks; no "bestseller", "free", "new", "kindle unlimited" or claims; no words already in the book's title; nothing misleading about the content. Prefer specific multi-word phrases (subgenre + trope + character type + setting + mood) over single broad words. Don't repeat keywords already pinned or on the book.

Trends are patterns you can see across the comps (tropes, cover styles, price points, series length, blurb hooks, subgenre blends) that matter for this book. Each needs a concrete action the author could take.

Reply with JSON only, no prose around it:
{"keywords":[{"phrase":"...","why":"..."}],"trends":[{"title":"...","heat":"rising|steady|fading","why":"...","action":"...","basis":"comps|general"}],"notes":"one or two sentences on what the comps have in common"}
Give 10 to 14 keywords and 3 to 5 trends.`
    return { system, user, compCount: comps.length }
  }

  // The model's reply, cleaned: JSON found even inside a code fence or with chatter around it,
  // keywords that break KDP's rules or repeat what's there dropped, every field bounded.
  function parseSuggestions(text, author, { bookId = '' } = {}) {
    const raw = String(text || '')
    let data = null
    const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/)
    for (const candidate of [fenced?.[1], raw, raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)]) {
      if (!candidate) continue
      try { data = JSON.parse(candidate); break } catch {}
    }
    if (!isObj(data)) return { keywords: [], trends: [], notes: '', error: 'The AI’s reply could not be read. Try again.' }
    const book = (author?.books || []).find(b => b.id === bookId)
    const have = new Set([
      ...(author?.research || []).filter(r => r.kind === 'keyword').map(r => r.title.toLowerCase()),
      ...keywordList(book?.keywords).map(k => k.toLowerCase()),
    ])
    const banned = /\b(best ?sell(er|ing)|free|kindle unlimited|new release|#1)\b/i
    const seen = new Set()
    const keywords = (Array.isArray(data.keywords) ? data.keywords : []).filter(isObj).map(k => ({
      phrase: str(k.phrase, 200).toLowerCase().replace(/\s+/g, ' ').trim(),
      why: str(k.why, 400).trim(),
    })).filter(k => k.phrase && k.phrase.length <= KEYWORD_MAX && !banned.test(k.phrase)
      && !have.has(k.phrase) && !seen.has(k.phrase) && seen.add(k.phrase)).slice(0, 20)
    const trends = (Array.isArray(data.trends) ? data.trends : []).filter(isObj).map(t => ({
      title: str(t.title, 200).trim(),
      heat: HEAT.includes(t.heat) ? t.heat : '',
      why: str(t.why, 600).trim(),
      action: str(t.action, 400).trim(),
      basis: t.basis === 'comps' ? 'comps' : 'general',
    })).filter(t => t.title).slice(0, 8)
    return { keywords, trends, notes: str(data.notes, 800).trim() }
  }

  // A book's keywords, one phrase per line, as KDP's seven boxes. Extra lines are flagged.
  function keywordList(text) {
    return String(text || '').split(/\n|;/).map(s => s.trim()).filter(Boolean)
  }

  return {
    VERSION, STAGES, GOAL_KINDS, RESEARCH_KINDS, RESEARCH_STATUSES, HEAT, coversInUse, keywordList, isPinnedLink, progressLine, dailyQuota, goalTemplates, STAGE_IDS, suggestionPrompt, parseSuggestions, KEYWORD_MAX, DEFAULT_RATES, PALETTE, BRAND_FONTS,
    makeId, normalize, bookProgress, goalProgress, milestones,
    royalty, printCost, whatItTakes, royaltyTotal, monthlySeries, addMonths, monthsBetween,
    DEFAULT_FX, LENGTH_PRESETS, COST_KINDS,
  }
})

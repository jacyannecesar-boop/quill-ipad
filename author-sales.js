/* author-sales.js — Author HQ numbers: KDP report import, sales by day/week/month/year, KPIs,
 * read-through, and the planners' maths (series model, goal solver, formats, ads break-even).
 *
 * Sales rows live in .author/sales.json (main.js), apart from author.json because they grow.
 * A row: { date, asin, title, marketplace, format, units, kenp, royalty, currency, bookId }
 *   format: 'ebook' | 'paperback' | 'hardcover' | 'kenp'  (kenp rows carry pages, not money)
 * KDP's report has no Kindle Unlimited money column, so KU money is an estimate: pages × kenpRate.
 *
 * Pure: shared by main and the renderer (window.QuillSales, after ../author.js). */
;(function (root, factory) {
  const Author = typeof module !== 'undefined' && module.exports ? require('./author') : root.QuillAuthor
  const api = factory(Author)
  if (typeof module !== 'undefined' && module.exports) module.exports = api
  else root.QuillSales = api
})(typeof self !== 'undefined' ? self : globalThis, function (Author) {
  const FORMATS = ['ebook', 'paperback', 'hardcover', 'kenp']
  const cents = n => Math.round(n * 100) / 100
  const isObj = v => v && typeof v === 'object' && !Array.isArray(v)
  const str = (v, max = 200) => v == null ? '' : String(v).slice(0, max)

  // ── cleaning ──────────────────────────────────────────────
  function cleanRow(r) {
    if (!isObj(r) || !/^\d{4}-\d{2}-\d{2}$/.test(r.date) || !FORMATS.includes(r.format)) return null
    const n = v => Number.isFinite(Number(v)) ? Number(v) : 0
    return {
      date: r.date, asin: str(r.asin, 20).toUpperCase(), title: str(r.title, 300), marketplace: str(r.marketplace, 40),
      format: r.format, units: n(r.units), kenp: Math.max(0, n(r.kenp)), royalty: n(r.royalty),
      currency: /^[A-Z]{3}$/.test(r.currency) ? r.currency : 'USD', bookId: str(r.bookId, 64),
    }
  }
  function cleanSales(doc) {
    const d = isObj(doc) ? doc : {}
    return {
      version: 1,
      rows: (Array.isArray(d.rows) ? d.rows : []).map(cleanRow).filter(Boolean),
      imports: (Array.isArray(d.imports) ? d.imports : []).filter(isObj).slice(-50).map(i => ({
        file: str(i.file, 200), at: str(i.at, 30), from: str(i.from, 10), to: str(i.to, 10),
        rows: Number(i.rows) || 0, unmatched: (Array.isArray(i.unmatched) ? i.unmatched : []).map(t => str(t, 300)).slice(0, 50),
      })),
    }
  }

  // ── KDP report parsing ────────────────────────────────────
  // Columns are found by their header text, not their position, so a renamed or reordered
  // column in a later report still reads. First match wins.
  const COLS = {
    date: [/^royalty date$/i, /^date$/i, /^order date$/i, /date/i],
    title: [/^title$/i, /title/i],
    asin: [/^asin$/i, /asin/i, /isbn/i],
    marketplace: [/marketplace/i, /^store$/i],
    units: [/^net units sold$/i, /net units/i, /^units sold$/i, /units/i],
    royalty: [/^royalty$/i, /^royalty amount$/i, /^royalties$/i],
    currency: [/^currency$/i, /currency/i],
    kenp: [/kenp/i, /normali[sz]ed pages/i, /pages read/i],
    type: [/^format$/i, /royalty type/i, /transaction type/i],
  }
  const MARKET_CURRENCY = { 'amazon.com': 'USD', 'amazon.co.uk': 'GBP', 'amazon.de': 'EUR', 'amazon.fr': 'EUR', 'amazon.es': 'EUR', 'amazon.it': 'EUR', 'amazon.nl': 'EUR', 'amazon.ca': 'CAD', 'amazon.com.au': 'AUD', 'amazon.in': 'INR', 'amazon.co.jp': 'JPY', 'amazon.com.mx': 'MXN', 'amazon.com.br': 'BRL' }

  function findCols(header) {
    const out = {}
    const cells = header.map(h => String(h ?? '').trim())
    for (const [key, patterns] of Object.entries(COLS)) {
      for (const re of patterns) {
        const i = cells.findIndex((c, idx) => re.test(c) && !Object.values(out).includes(idx))
        if (i >= 0) { out[key] = i; break }
      }
    }
    return out
  }

  // Excel serial days, ISO dates, US m/d/y, or "Dec 1, 2026". A month alone ("2026-11") is the 1st.
  function toDate(v) {
    if (v == null || v === '') return ''
    if (typeof v === 'number' || /^\d{5}(\.\d+)?$/.test(String(v))) {
      const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(Number(v)) * 86400000)
      return d.toISOString().slice(0, 10)
    }
    const s = String(v).trim()
    let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
    if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`
    m = s.match(/^(\d{4})-(\d{1,2})$/)
    if (m) return `${m[1]}-${m[2].padStart(2, '0')}-01`
    m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/)
    if (m) return `${m[3]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`
    const t = Date.parse(s)
    if (!Number.isNaN(t)) { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
    return ''
  }
  const toNum = v => {
    if (typeof v === 'number') return v
    const n = Number(String(v ?? '').replace(/[^0-9.\-]/g, ''))
    return Number.isFinite(n) ? n : 0
  }

  function sheetFormat(name) {
    const n = name.toLowerCase()
    if (/kenp|page/.test(n)) return 'kenp'
    if (/hardcover/.test(n)) return 'hardcover'
    if (/paperback/.test(n)) return 'paperback'
    if (/ebook|e-book|kindle/.test(n)) return 'ebook'
    if (/combined|sales|royalt/.test(n)) return 'combined'
    return ''
  }
  function rowFormat(asin, type) {
    const t = String(type || '').toLowerCase()
    if (/hardcover/.test(t)) return 'hardcover'
    if (/paperback|print/.test(t)) return 'paperback'
    // ISBNs (all digits, 10 or 13) are print; ASINs (B0…) are ebooks.
    return /^\d{9}[\dX]$|^\d{13}$/.test(String(asin).replace(/-/g, '')) ? 'paperback' : 'ebook'
  }

  /** sheets: [{ name, rows: [[cell, …], …] }] → { rows, skipped, from, to } */
  function parseKdpReport(sheets) {
    const skipped = []
    const found = []
    for (const sheet of sheets || []) {
      let kind = sheetFormat(sheet.name || '')
      const rows = sheet.rows || []
      // The header is the first row (of the first ten) with a title and a date column.
      let h = -1, cols = null
      for (let i = 0; i < Math.min(10, rows.length); i++) {
        const c = findCols(rows[i] || [])
        if (c.title != null && c.date != null) { h = i; cols = c; break }
      }
      if (h < 0) { skipped.push(`${sheet.name}: no header row with a title and a date`); continue }
      // A tab (or a CSV) with an unfamiliar name: go by its columns.
      if (!kind) kind = cols.kenp != null && cols.units == null ? 'kenp' : cols.units != null || cols.royalty != null ? 'combined' : ''
      if (!kind) { skipped.push(`${sheet.name}: not a sales or KENP tab`); continue }
      if (kind === 'kenp' ? cols.kenp == null : cols.units == null && cols.royalty == null) { skipped.push(`${sheet.name}: no ${kind === 'kenp' ? 'KENP' : 'units or royalty'} column`); continue }
      const out = []
      for (const r of rows.slice(h + 1)) {
        if (!r || !r.length) continue
        const title = String(r[cols.title] ?? '').trim()
        const date = toDate(r[cols.date])
        if (!title || !date || /^total/i.test(title)) continue
        const asin = String(r[cols.asin] ?? '').trim().toUpperCase()
        const marketplace = String(r[cols.marketplace] ?? '').trim().toLowerCase()
        const currency = String(r[cols.currency] ?? '').trim().toUpperCase() || MARKET_CURRENCY[marketplace] || 'USD'
        if (kind === 'kenp') {
          out.push({ date, title, asin, marketplace, format: 'kenp', units: 0, kenp: toNum(r[cols.kenp]), royalty: 0, currency })
        } else {
          const format = kind === 'combined' ? rowFormat(asin, r[cols.type]) : kind
          out.push({ date, title, asin, marketplace, format, units: toNum(r[cols.units]), kenp: 0, royalty: toNum(r[cols.royalty]), currency })
        }
      }
      found.push({ kind, name: sheet.name, rows: out })
    }
    // Per-format tabs repeat the Combined Sales tab: use them when they have rows, else Combined.
    const perFormat = found.filter(f => ['ebook', 'paperback', 'hardcover'].includes(f.kind) && f.rows.length)
    const use = found.filter(f => f.kind === 'kenp' || (perFormat.length ? f.kind !== 'combined' : true))
    for (const f of found) if (!use.includes(f) && f.rows.length) skipped.push(`${f.name}: same sales as the per-format tabs`)
    const rows = sumByKey(use.flatMap(f => f.rows))
    const dates = rows.map(r => r.date).sort()
    return { rows, skipped, from: dates[0] || '', to: dates.at(-1) || '' }
  }

  const keyOf = r => `${r.date}|${r.asin || r.title}|${r.marketplace}|${r.format}`
  // Several lines for the same day, book, store and format (a 70% and a 35% sale, a refund) add up.
  function sumByKey(rows) {
    const map = new Map()
    for (const r of rows) {
      const k = keyOf(r)
      const prev = map.get(k)
      if (prev) { prev.units += r.units; prev.kenp += r.kenp; prev.royalty = cents(prev.royalty + r.royalty) }
      else map.set(k, { ...r })
    }
    return [...map.values()]
  }

  /** Imported rows replace stored rows with the same day, book, store and format: re-importing is safe. */
  function mergeSales(existing, incoming) {
    const map = new Map((existing || []).map(r => [keyOf(r), r]))
    for (const r of incoming) map.set(keyOf(r), r)
    return [...map.values()].sort((a, b) => a.date.localeCompare(b.date))
  }

  /** Attach rows to books: by ASIN, else by title (case and punctuation ignored). Returns unmatched titles. */
  function matchBooks(rows, books) {
    const norm = s => String(s || '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
    const byAsin = new Map()
    for (const b of books) for (const a of b.asins || []) byAsin.set(a, b.id)
    const byTitle = new Map(books.map(b => [norm(b.title), b.id]))
    const learned = []
    const unmatched = new Set()
    for (const r of rows) {
      let id = r.asin && byAsin.get(r.asin)
      if (!id) {
        // KDP titles often carry a subtitle or series tag: "The Hunter's Blood: A Bloodsworn Novel (Bloodsworn Book 1)".
        const t = norm(r.title)
        id = byTitle.get(t) || [...byTitle.entries()].find(([bt]) => bt && (t.startsWith(bt + ' ') || t === bt))?.[1]
        if (id && r.asin) { byAsin.set(r.asin, id); learned.push({ bookId: id, asin: r.asin }) }
      }
      r.bookId = id || ''
      if (!id) unmatched.add(r.title)
    }
    return { learned, unmatched: [...unmatched] }
  }

  // ── money ─────────────────────────────────────────────────
  const toUSD = (amount, currency, fx) => amount * ((fx || {})[currency] ?? 1)
  const kuValue = (kenp, rates) => kenp * (rates?.kenpRate ?? 0.0045)

  function totals(rows, { fx, rates } = {}) {
    const t = { ebook: 0, ku: 0, print: 0, royalties: 0, units: 0, ebookUnits: 0, printUnits: 0, kenp: 0 }
    for (const r of rows) {
      if (r.format === 'kenp') { t.kenp += r.kenp; t.ku += kuValue(r.kenp, rates); continue }
      const usd = toUSD(r.royalty, r.currency, fx)
      t.units += r.units
      if (r.format === 'ebook') { t.ebook += usd; t.ebookUnits += r.units } else { t.print += usd; t.printUnits += r.units }
    }
    t.ebook = cents(t.ebook); t.ku = cents(t.ku); t.print = cents(t.print)
    t.royalties = cents(t.ebook + t.ku + t.print)
    return t
  }

  // ── dates ─────────────────────────────────────────────────
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d || 1)) }
  const iso = d => d.toISOString().slice(0, 10)
  const addDays = (s, n) => { const d = parse(s); d.setUTCDate(d.getUTCDate() + n); return iso(d) }
  const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 86400000)
  function bucketOf(date, by) {
    if (by === 'year') return date.slice(0, 4)
    if (by === 'month') return date.slice(0, 7)
    if (by === 'week') { const d = parse(date); const dow = (d.getUTCDay() + 6) % 7; return addDays(date, -dow) }
    return date
  }
  function nextBucket(b, by) {
    if (by === 'year') return String(Number(b) + 1)
    if (by === 'month') { const [y, m] = b.split('-').map(Number); return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}` }
    return addDays(b, by === 'week' ? 7 : 1)
  }

  /** The range a preset covers, ending today: 7d, 30d, 90d, 12m, ytd, all (from the first row). */
  function rangeFor(preset, today, rows = []) {
    const to = today
    if (preset === '7d') return { from: addDays(to, -6), to }
    if (preset === '30d') return { from: addDays(to, -29), to }
    if (preset === '90d') return { from: addDays(to, -89), to }
    if (preset === '12m') return { from: addDays(Author.addMonths(to, -12), 1), to }
    if (preset === 'ytd') return { from: to.slice(0, 4) + '-01-01', to }
    const first = rows.reduce((m, r) => !m || r.date < m ? r.date : m, '')
    return { from: first || addDays(to, -29), to }
  }
  /** The same number of days just before. */
  function previousRange({ from, to }) {
    const n = daysBetween(from, to) + 1
    return { from: addDays(from, -n), to: addDays(from, -1) }
  }
  const inRange = (r, { from, to }) => r.date >= from && r.date <= to

  function filterRows(rows, { from, to, bookIds = null } = {}) {
    return rows.filter(r => (!from || r.date >= from) && (!to || r.date <= to) && (!bookIds || bookIds.has(r.bookId)))
  }

  /** Buckets from `from` to `to`, oldest first, each with totals; empty periods included. */
  function salesSeries(rows, { from, to, by = 'day', bookIds = null, fx, rates } = {}) {
    const list = filterRows(rows, { from, to, bookIds })
    const groups = new Map()
    for (const r of list) {
      const b = bucketOf(r.date, by)
      if (!groups.has(b)) groups.set(b, [])
      groups.get(b).push(r)
    }
    const out = []
    let guard = 0
    for (let b = bucketOf(from, by), end = bucketOf(to, by); b <= end && guard < 2000; b = nextBucket(b, by), guard++) {
      out.push({ bucket: b, ...totals(groups.get(b) || [], { fx, rates }) })
    }
    return out
  }

  /** Imported royalties by month and pen name, for goals: [{ month, penNameId, amount }]. */
  function monthTotals(rows, books, { fx, rates } = {}) {
    const pen = new Map(books.map(b => [b.id, b.penNameId || '']))
    const map = new Map()
    for (const r of rows) {
      const k = r.date.slice(0, 7) + '|' + (pen.get(r.bookId) || '')
      const usd = r.format === 'kenp' ? kuValue(r.kenp, rates) : toUSD(r.royalty, r.currency, fx)
      map.set(k, (map.get(k) || 0) + usd)
    }
    return [...map].map(([k, amount]) => { const [month, penNameId] = k.split('|'); return { month, penNameId, amount: cents(amount) } })
  }

  const change = (now, before) => before ? (now - before) / Math.abs(before) : null

  /** Headline numbers for a range and the change against the same length just before it. */
  function kpis(rows, costs, { from, to, bookIds = null, fx, rates } = {}) {
    const days = daysBetween(from, to) + 1
    const cost = (range) => {
      const list = (costs || []).filter(c => inRange(c, range) && (!bookIds || bookIds.has(c.bookId)))
      return { ads: cents(list.filter(c => c.kind === 'ads').reduce((s, c) => s + c.amount, 0)), other: cents(list.filter(c => c.kind !== 'ads').reduce((s, c) => s + c.amount, 0)) }
    }
    const one = range => {
      const t = totals(filterRows(rows, { ...range, bookIds }), { fx, rates })
      const c = cost(range)
      return { ...t, ads: c.ads, other: c.other, profit: cents(t.royalties - c.ads - c.other), perDay: cents(t.royalties / days),
        roas: c.ads ? t.royalties / c.ads : null, costPerUnit: c.ads && t.units ? cents(c.ads / t.units) : null }
    }
    const now = one({ from, to })
    const prev = one(previousRange({ from, to }))
    const delta = {}
    for (const k of ['royalties', 'units', 'kenp', 'ku', 'perDay', 'ads', 'profit']) delta[k] = change(now[k], prev[k])
    delta.roas = now.roas != null && prev.roas != null ? change(now.roas, prev.roas) : null
    return { ...now, days, prev, delta }
  }

  /** Full reads: units sold plus KU pages over the book's KENPC. */
  const reads = (t, book) => t.units + (book.kenpc ? t.kenp / book.kenpc : 0)

  /** One row per book for the range: sales, costs (all time, for break-even), profit. */
  function bookTable(books, rows, costs, { from, to, fx, rates } = {}) {
    return books.map(book => {
      const own = rows.filter(r => r.bookId === book.id)
      const t = totals(filterRows(own, { from, to }), { fx, rates })
      const allTime = totals(own, { fx, rates })
      const spent = cents((costs || []).filter(c => c.bookId === book.id).reduce((s, c) => s + c.amount, 0))
      const inRangeCost = cents((costs || []).filter(c => c.bookId === book.id && inRange(c, { from, to })).reduce((s, c) => s + c.amount, 0))
      const each = book.ebookPrice != null ? Author.royalty(rates, 'ebook', book.ebookPrice).each : 0
      const left = Math.max(0, spent - allTime.royalties)
      return {
        book, ...t, reads: Math.round(reads(t, book)), costs: inRangeCost, profit: cents(t.royalties - inRangeCost),
        spent, earned: allTime.royalties, paidOff: spent > 0 && allTime.royalties >= spent,
        breakEvenUnits: left && each ? Math.ceil(left / each) : 0,
      }
    })
  }

  /** For each series on the shelf, in order: reads of book n+1 ÷ reads of book n over the range. */
  function readThrough(books, rows, range, opts = {}) {
    const series = new Map()
    for (const b of books) if (b.series) {
      if (!series.has(b.series)) series.set(b.series, [])
      series.get(b.series).push(b)
    }
    const out = []
    for (const [name, list] of series) {
      list.sort((a, b) => (a.seriesNo ?? 99) - (b.seriesNo ?? 99))
      if (list.length < 2) continue
      const r = list.map(b => reads(totals(filterRows(rows.filter(x => x.bookId === b.id), range), opts), b))
      out.push({ series: name, books: list, reads: r.map(Math.round),
        steps: list.slice(1).map((b, i) => ({ from: list[i], to: b, pct: r[i] ? Math.min(2, r[i + 1] / r[i]) : null })) })
    }
    return out
  }

  // ── planners ──────────────────────────────────────────────
  /** What one reader of each book earns: ebook sale, KU full read, paperback copy. */
  function bookEconomics(b, rates) {
    return {
      ebook: b.price ? Author.royalty(rates, 'ebook', b.price).each : 0,
      ku: cents((b.kenpc || 0) * (rates?.kenpRate ?? 0.0045)),
      print: b.paperback && b.pages ? Math.max(0, Author.royalty(rates, 'paperback', b.paperback, b.pages).each) : 0,
    }
  }

  /**
   * A series a month: book 1 finds `book1Monthly` readers; each next book keeps readThrough[i]
   * of the one before. Readers split into KU (kuShare), print (printShare) and ebook (the rest).
   */
  function seriesModel({ books, book1Monthly, kuShare = 0, printShare = 0, readThrough = [], rates }) {
    const ku = Math.min(1, Math.max(0, kuShare)), pr = Math.min(1 - ku, Math.max(0, printShare))
    let readers = Math.max(0, book1Monthly)
    const per = (books || []).map((b, i) => {
      if (i > 0) readers *= Math.max(0, readThrough[i - 1] ?? readThrough.at(-1) ?? 0.5)
      const e = bookEconomics(b, rates)
      const units = { ebook: readers * (1 - ku - pr), ku: readers * ku, print: readers * pr }
      const month = units.ebook * e.ebook + units.ku * e.ku + units.print * e.print
      return { readers, units, each: e, month: cents(month), year: cents(month * 12) }
    })
    const month = cents(per.reduce((s, p) => s + p.month, 0))
    return {
      books: per, month, week: cents(month * 12 / 52), year: cents(month * 12),
      // Money from one book-1 reader across the whole series.
      perReader: book1Monthly > 0 ? month / book1Monthly : 0,
    }
  }

  /** Stretch a planned series to n books: extra books copy the last one, and every missing
   *  read-through step uses laterRt (the 1 → 2 step keeps readThrough[0] when there is one). */
  function extendSeries(books, readThrough, n, laterRt = 0.75) {
    const out = [], rt = []
    for (let i = 0; i < n; i++) out.push(books[Math.min(i, books.length - 1)])
    for (let i = 0; i < n - 1; i++) rt.push(i < books.length - 1 && readThrough[i] != null ? readThrough[i] : (i === 0 && readThrough[0] != null && books.length > 1 ? readThrough[0] : laterRt))
    return { books: out, readThrough: rt }
  }

  /** For each series length: what one new reader earns across it in a year, and how many new
   *  readers a month (and a day) it takes to reach the target. */
  function goalPaths(targetYear, input, sizes, laterRt = 0.75) {
    if (!input.books?.length) return []
    return sizes.map(n => {
      const ext = extendSeries(input.books, input.readThrough || [], n, laterRt)
      const m = seriesModel({ ...input, ...ext, book1Monthly: 1 })
      const perReaderYear = m.perReader * 12
      const readersMonth = perReaderYear > 0 ? Math.ceil(targetYear / perReaderYear) : null
      return { books: n, perReader: cents(m.perReader), perReaderYear: cents(perReaderYear), readersMonth, readersDay: readersMonth == null ? null : readersMonth * 12 / 365 }
    })
  }

  /** Work a yearly target backwards: new readers a month needed with the planned books, books
   *  needed at today's readers (up to 30), and when that's out of reach, the most a long series
   *  could make and the readers it takes to bring the goal within 30 books. */
  function solveScenario(targetYear, input, laterRt = 0.75) {
    const base = seriesModel({ ...input, book1Monthly: 1 })
    const book1Needed = base.perReader ? Math.ceil(targetYear / 12 / base.perReader) : null
    const books = input.books || [], rt = input.readThrough || []
    const yearAt = n => seriesModel({ ...input, ...extendSeries(books, rt, n, laterRt) }).year
    let booksNeeded = null
    for (let n = 1; n <= 30 && books.length; n++) if (yearAt(n) >= targetYear) { booksNeeded = n; break }
    let ceiling = null, readersForReachable = null
    if (booksNeeded == null && books.length) {
      ceiling = cents(yearAt(Math.min(1, laterRt) < 1 ? 200 : 30))
      const per30 = seriesModel({ ...input, ...extendSeries(books, rt, 30, laterRt), book1Monthly: 1 }).perReader * 12
      readersForReachable = per30 > 0 ? Math.ceil(targetYear / per30) : null
    }
    return { book1Needed, booksNeeded, perReaderMonth: base.perReader, ceiling, readersForReachable }
  }

  /** Novel vs novella vs short: per sale, per KU read, per paperback, and per hour of writing. */
  function compareLengths(presets, { rates, wordsPerHour = 1000, readers = 1000, kuShare = 0.5 } = {}) {
    return presets.map(p => {
      const e = bookEconomics(p, rates)
      const perThousand = readers * ((1 - kuShare) * e.ebook + kuShare * e.ku)
      const hours = p.words / Math.max(1, wordsPerHour)
      return { ...p, each: e, perThousand: cents(perThousand), hours: Math.round(hours), perHour: cents(perThousand / Math.max(1, hours)) }
    })
  }

  /** Ads: what a click is worth through the series, and the most a click can cost to break even. */
  function adsBreakEven({ cpc, conversion, seriesValue }) {
    const value = (conversion || 0) * (seriesValue || 0)
    return { valuePerClick: cents(value), profitPerClick: cents(value - (cpc || 0)), maxCpc: cents(value), roas: cpc ? value / cpc : null }
  }

  return {
    FORMATS, cleanSales, cleanRow, parseKdpReport, toDate, mergeSales, matchBooks, totals, toUSD, kuValue,
    rangeFor, previousRange, monthTotals, bucketOf, salesSeries, kpis, bookTable, readThrough,
    bookEconomics, seriesModel, extendSeries, goalPaths, solveScenario, compareLengths, adsBreakEven, addDays, daysBetween,
  }
})

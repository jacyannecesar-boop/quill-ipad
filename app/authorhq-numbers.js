/* authorhq-numbers.js — Author HQ's Numbers tab: the business dashboard.
 *
 *   Dashboard     KPI tiles with the change from the previous period, royalties by day / week /
 *                 month / year (ebook, KU est., print), a per-book table and series read-through
 *   Planner       series read-through model, novel vs novella vs short, a goal worked backwards
 *                 (saved as scenarios), ads break-even, and the one-sale calculator
 *   Costs & data  KDP report import (renderer/xlsx-read.js → main 'import-sales'), the cost log,
 *                 the old hand-typed monthly log, KDP and exchange rates
 *
 * The maths is in ../author-sales.js (QuillSales) and ../author.js (QuillAuthor). authorhq.js
 * owns the page and hands this tab its context (ctx) and its events (handle).
 */
const AuthorNumbers = (() => {
  const A = () => window.QuillAuthor
  const S = () => window.QuillSales
  const esc = s => window.escapeHtml(s == null ? '' : String(s))
  let ctx = null                 // { author, census, pen, save, render, toast, today, isPhone }
  let _sales = { rows: [], imports: [] }
  let _loaded = false
  let _sub = localStorage.getItem('quill_numbers_sub') || 'dash'
  let _range = localStorage.getItem('quill_numbers_range') || '30d'
  let _by = ''                   // '' = follow the range
  let _book = ''                 // '' | bookId | 'series:<name>'
  let _view = 'chart'
  let _sort = { key: 'royalties', dir: -1 }
  let _costKind = ''
  let _importing = null          // { busy, result, error }
  let _calc = { format: 'ebook', price: { ebook: 4.99, paperback: 15.99, kenp: 300 }, pages: 300 }
  const PLAN_KEY = 'quill_numbers_plan'
  const defaultPlan = () => ({
    series: '', book1: 100, ku: 50, print: 5, rt: [50, 80, 85, 85, 85, 85, 85, 85, 85],
    books: ['novel', 'novel', 'novel'], prices: {}, target: 12000, wph: 1000, kuCompare: 50,
    lengths: Object.fromEntries(A().LENGTH_PRESETS.map(l => [l.id, { price: l.price, kenpc: l.kenpc, words: l.words, paperback: l.paperback, pages: l.pages }])),
    cpc: 0.6, conv: 8, scenarioName: '', laterRt: 75,
  })
  let _plan = (() => { try { return { ...defaultPlan(), ...JSON.parse(localStorage.getItem(PLAN_KEY) || '{}') } } catch { return defaultPlan() } })()
  const savePlan = () => localStorage.setItem(PLAN_KEY, JSON.stringify(_plan))

  // ── formatting ────────────────────────────────────────────
  const money = n => (n < 0 ? '−$' : '$') + Math.abs(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const big = n => Math.abs(n) >= 1000 ? (n < 0 ? '−$' : '$') + Math.round(Math.abs(n)).toLocaleString() : money(n)
  const whole = n => Math.round(n).toLocaleString()
  const pct = n => n == null ? '—' : `${Math.round(n * 100)}%`
  const fmtDate = (iso, opts) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1).toLocaleDateString(undefined, opts) }
  function bucketLabel(b, by, short = false) {
    if (by === 'year') return b
    if (by === 'month') return fmtDate(b + '-01', short ? { month: 'short' } : { month: 'short', year: 'numeric' })
    return fmtDate(b, { month: 'short', day: 'numeric' })
  }

  // ── data ──────────────────────────────────────────────────
  async function load() {
    try { _sales = await window.quill.getSales() } catch { _sales = { rows: [], imports: [] } }
    _loaded = true
    return _sales
  }
  const sales = () => _sales
  const rates = () => ctx.author.rates
  const opts = () => ({ fx: rates().fx, rates: rates() })

  // Books in view: the pen name in the header, then the book / series picker.
  function viewBooks() {
    let books = ctx.author.books.filter(b => !ctx.pen || b.penNameId === ctx.pen)
    if (_book.startsWith('series:')) books = books.filter(b => b.series === _book.slice(7))
    else if (_book) books = books.filter(b => b.id === _book)
    return books
  }
  // Rows in view. Hand-typed months count as ebook money where no report covers that month.
  function viewRows() {
    const books = viewBooks()
    const ids = new Set(books.map(b => b.id))
    const filtered = !!(ctx.pen || _book)
    const rows = _sales.rows.filter(r => !filtered || ids.has(r.bookId))
    const covered = new Set(_sales.rows.map(r => r.date.slice(0, 7)))
    const manual = ctx.author.royalties.filter(m => !covered.has(m.month))
      .filter(m => !filtered || ids.has(m.bookId) || (!_book && !m.bookId && (!ctx.pen || m.penNameId === ctx.pen)))
      .map(m => ({ date: m.month + '-01', format: 'ebook', units: m.units || 0, kenp: 0, royalty: m.amount, currency: 'USD', bookId: m.bookId, manual: true }))
    return { rows: [...rows, ...manual], ids: filtered ? ids : null, books }
  }
  const autoBy = range => ({ '7d': 'day', '30d': 'day', '90d': 'week', '12m': 'month', ytd: 'week', all: 'month' })[range] || 'day'

  // ── page ──────────────────────────────────────────────────
  function html(c) {
    ctx = c
    if (!_loaded) { load().then(() => ctx.render()); return `<p class="hint">Loading your numbers…</p>` }
    if (ctx.isPhone()) _sub = 'dash'
    const subs = [['dash', 'Dashboard'], ['plan', 'Planner'], ['data', 'Costs & data']]
    return `<div class="ahq-n">
      <div class="seg ahq-n-subs ahq-edit" role="tablist">${subs.map(([id, label]) =>
        `<button type="button" role="tab" data-nsub="${id}" aria-pressed="${_sub === id}">${label}</button>`).join('')}</div>
      ${_sub === 'plan' ? planHTML() : _sub === 'data' ? dataHTML() : dashHTML()}
    </div>`
  }

  // ── Dashboard ─────────────────────────────────────────────
  const RANGES = [['7d', '7 days'], ['30d', '30 days'], ['90d', '90 days'], ['12m', '12 months'], ['ytd', 'This year'], ['all', 'All time']]
  const RANGE_WORD = { '7d': 'previous 7 days', '30d': 'previous 30 days', '90d': 'previous 90 days', '12m': 'previous 12 months', ytd: 'same length before', all: 'same length before' }

  function filtersHTML() {
    const books = ctx.author.books.filter(b => !ctx.pen || b.penNameId === ctx.pen)
    const series = [...new Set(books.map(b => b.series).filter(Boolean))]
    const by = _by || autoBy(_range)
    return `<div class="ahq-n-filters">
      <div class="chip-row" aria-label="Range">${RANGES.map(([id, label]) => `<button type="button" class="chip" data-nrange="${id}" aria-pressed="${_range === id}">${label}</button>`).join('')}</div>
      <div class="seg" aria-label="Group by">${['day', 'week', 'month', 'year'].map(b => `<button type="button" data-nby="${b}" aria-pressed="${by === b}">${b[0].toUpperCase() + b.slice(1)}</button>`).join('')}</div>
      <select class="field auto" data-nbook aria-label="Book or series">
        <option value="">All books</option>
        ${series.length ? `<optgroup label="Series">${series.map(s => `<option value="series:${esc(s)}"${_book === 'series:' + s ? ' selected' : ''}>${esc(s)}</option>`).join('')}</optgroup>` : ''}
        <optgroup label="Books">${books.map(b => `<option value="${esc(b.id)}"${_book === b.id ? ' selected' : ''}>${esc(b.title)}</option>`).join('')}</optgroup>
      </select>
    </div>`
  }

  function deltaHTML(d, { goodUp = true, neutral = false } = {}) {
    if (d == null || !Number.isFinite(d)) return `<span class="ahq-n-delta">— no earlier data</span>`
    const up = d > 0.0005, down = d < -0.0005
    const cls = neutral || (!up && !down) ? '' : (up === goodUp ? 'good' : 'warn')
    return `<span class="ahq-n-delta ${cls}"><i aria-hidden="true">${up ? '▲' : down ? '▼' : '■'}</i>${up ? '+' : down ? '−' : ''}${Math.abs(Math.round(d * 100))}%<span class="subtle"> vs ${RANGE_WORD[_range]}</span></span>`
  }

  function spark(values) {
    if (values.length < 2) return ''
    const max = Math.max(...values, 0.0001), w = 100, h = 28
    const pts = values.map((v, i) => `${(i / (values.length - 1) * w).toFixed(1)},${(h - 2 - v / max * (h - 4)).toFixed(1)}`).join(' ')
    return `<svg class="ahq-n-spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}"/></svg>`
  }

  function dashHTML() {
    const { rows, ids, books } = viewRows()
    const hasData = _sales.rows.length || ctx.author.royalties.length
    const range = S().rangeFor(_range, ctx.today(), rows)
    const by = _by || autoBy(_range)
    const o = opts()
    const k = S().kpis(rows, ctx.author.costs, { ...range, bookIds: ids, ...o })
    const series = S().salesSeries(rows, { ...range, by, bookIds: ids, ...o })
    const daySeries = by === 'day' ? series : S().salesSeries(rows, { ...range, by: series.length > 60 ? 'week' : 'day', bookIds: ids, ...o })
    const sp = key => spark(daySeries.map(s => s[key]))
    const empty = !hasData ? `<div class="ahq-n-empty card static">
        <div class="card-title">Bring in your KDP sales</div>
        <ol class="ahq-n-steps-list">
          <li>On <b>kdpreports.amazon.com</b>, open <b>Orders</b> or <b>Royalties</b>, pick a date range, and choose <b>Download</b> (Excel).</li>
          <li>Import the file here. Quill reads ebook and print sales and Kindle Unlimited pages, day by day, for every store.</li>
          <li>Import again whenever you like: days already in Quill are replaced, never counted twice.</li>
        </ol>
        <div class="btn-row ahq-edit">${importButton('primary')}</div>
      </div>` : ''
    return `${filtersHTML()}
      <p class="ahq-n-range">${esc(fmtDate(range.from, { day: 'numeric', month: 'short', year: 'numeric' }))} – ${esc(fmtDate(range.to, { day: 'numeric', month: 'short', year: 'numeric' }))} · ${k.days} days${_sales.rows.length ? '' : ' · from your hand-typed months'}</p>
      ${empty}
      <div class="ahq-n-kpis">
        ${tile('Royalties', big(k.royalties), deltaHTML(k.delta.royalties), sp('royalties'), `${money(k.ebook)} ebook · ${money(k.ku)} KU est. · ${money(k.print)} print`, 'hero')}
        ${tile('Average a day', money(k.perDay), deltaHTML(k.delta.perDay), '', `${money(k.perDay * 30.44)} a month at this rate`)}
        ${tile('Units sold', whole(k.units), deltaHTML(k.delta.units), sp('units'), `${whole(k.ebookUnits)} ebook · ${whole(k.printUnits)} print`)}
        ${tile('KU pages read', whole(k.kenp), deltaHTML(k.delta.kenp), sp('kenp'), `≈ ${money(k.ku)} at ${'$' + rates().kenpRate}/page (est.)`)}
        ${tile('Ad spend', big(k.ads), deltaHTML(k.delta.ads, { neutral: true }), '', k.costPerUnit != null ? `${money(k.costPerUnit)} per unit sold` : 'Log ads under Costs & data')}
        ${tile('Profit', big(k.profit), deltaHTML(k.delta.profit), '', `after ${money(k.ads + k.other)} in costs`)}
        ${tile('Return on ad spend', k.roas != null ? `${k.roas.toFixed(2)}×` : '—', deltaHTML(k.delta.roas), '', k.roas != null ? (k.roas >= 1 ? 'Ads are paying for themselves' : 'Ads cost more than they bring in') : 'No ad spend in this range')}
      </div>
      ${chartHTML(series, by, k)}
      ${booksHTML(books, rows, range)}
      ${readThroughHTML(books, rows, range)}`
  }

  function tile(label, value, delta, sparkline, foot, cls = '') {
    return `<div class="ahq-n-kpi ${cls}">
      <div class="ahq-n-kpi-label">${esc(label)}</div>
      <div class="ahq-n-kpi-value">${value}</div>
      ${delta}
      ${sparkline}
      ${foot ? `<div class="ahq-n-kpi-foot">${foot}</div>` : ''}
    </div>`
  }

  function niceMax(v) {
    if (v <= 0) return 1
    const p = 10 ** Math.floor(Math.log10(v))
    for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= v) return m * p
    return 10 * p
  }

  const SEGMENTS = [['ebook', 'Ebook', 1], ['ku', 'Kindle Unlimited (est.)', 2], ['print', 'Print', 3]]

  function chartHTML(series, by, k) {
    const max = niceMax(Math.max(...series.map(s => s.royalties), 0))
    // The legend's totals are the tiles' totals (summing rounded days would drift by cents).
    const sums = { ebook: k.ebook, ku: k.ku, print: k.print }
    const every = Math.max(1, Math.ceil(series.length / 12))
    const head = `<div class="ahq-n-chart-head">
        <div class="ahq-n-legend">${SEGMENTS.map(([k, label, slot]) => `<span><i class="sw s${slot}"></i>${esc(label)} <b>${money(sums[k])}</b></span>`).join('')}</div>
        <div class="seg">${['chart', 'table'].map(v => `<button type="button" data-nview="${v}" aria-pressed="${_view === v}">${v === 'chart' ? 'Chart' : 'Table'}</button>`).join('')}</div>
      </div>`
    if (_view === 'table') {
      return `<section class="ahq-n-card">${head}
        <div class="ahq-n-scroll"><table class="ahq-n-table"><thead><tr><th>${esc(by[0].toUpperCase() + by.slice(1))}</th><th>Ebook</th><th>KU (est.)</th><th>Print</th><th>Royalties</th><th>Units</th><th>KU pages</th></tr></thead><tbody>
        ${series.slice().reverse().map(s => `<tr><td>${esc(bucketLabel(s.bucket, by))}</td><td>${money(s.ebook)}</td><td>${money(s.ku)}</td><td>${money(s.print)}</td><td><b>${money(s.royalties)}</b></td><td>${whole(s.units)}</td><td>${whole(s.kenp)}</td></tr>`).join('')}
        </tbody></table></div></section>`
    }
    const grid = [1, 0.5, 0].map(f => `<div class="ahq-n-grid" data-y="${f}"><span>${esc(big(max * f))}</span></div>`).join('')
    return `<section class="ahq-n-card">${head}
      <div class="ahq-n-chart" role="img" aria-label="Royalties by ${by}, stacked by format. The Table button shows the same numbers.">
        ${grid}
        <div class="ahq-n-bars${series.length > 45 ? ' dense' : ''}">${series.map((s, i) => `
          <div class="ahq-n-col" tabindex="0">
            <div class="ahq-n-stack">${SEGMENTS.slice().reverse().map(([key, , slot]) => s[key] > 0 ? `<span class="s${slot}" data-h="${(s[key] / max).toFixed(4)}"></span>` : '').join('')}</div>
            <span class="ahq-n-x">${i % every === 0 ? esc(bucketLabel(s.bucket, by, true)) : ''}</span>
            <div class="ahq-n-tip" role="tooltip"><b>${esc(bucketLabel(s.bucket, by))}</b>
              ${SEGMENTS.map(([key, label, slot]) => `<span><i class="sw s${slot}"></i>${esc(label)}<em>${money(s[key])}</em></span>`).join('')}
              <span class="total">Total<em>${money(s.royalties)}</em></span>
              <span class="subtle">${whole(s.units)} units · ${whole(s.kenp)} KU pages</span></div>
          </div>`).join('')}</div>
      </div></section>`
  }

  function booksHTML(books, rows, range) {
    if (!books.length) return ''
    const table = S().bookTable(books, rows, ctx.author.costs, { ...range, ...opts() })
    const rt = new Map()
    for (const s of S().readThrough(books, rows, range, opts())) for (const st of s.steps) rt.set(st.to.id, st.pct)
    const cols = [['title', 'Book'], ['units', 'Units'], ['kenp', 'KU pages'], ['reads', 'Full reads'], ['royalties', 'Royalties'], ['costs', 'Costs'], ['profit', 'Profit'], ['breakEven', 'Break-even'], ['rt', 'Read-through']]
    const val = (r, k) => k === 'title' ? r.book.title.toLowerCase() : k === 'rt' ? rt.get(r.book.id) ?? -1 : k === 'breakEven' ? (r.paidOff ? -1 : r.breakEvenUnits) : r[k]
    table.sort((a, b) => { const x = val(a, _sort.key), y = val(b, _sort.key); return (x > y ? 1 : x < y ? -1 : 0) * _sort.dir })
    return `<section class="ahq-n-card">
      <div class="ahq-n-card-head"><h3>By book</h3><span class="hint">Full reads = units + KU pages ÷ the book's KENPC (set it on the book). Break-even counts all-time costs and royalties.</span></div>
      <div class="ahq-n-scroll"><table class="ahq-n-table sortable"><thead><tr>${cols.map(([k, label]) =>
        `<th><button type="button" data-nsort="${k}" aria-sort="${_sort.key === k ? (_sort.dir > 0 ? 'ascending' : 'descending') : 'none'}">${label}${_sort.key === k ? (_sort.dir > 0 ? ' ↑' : ' ↓') : ''}</button></th>`).join('')}</tr></thead><tbody>
      ${table.map(r => `<tr>
        <td><button type="button" class="ahq-n-booklink" data-open-book="${esc(r.book.id)}">${esc(r.book.title)}</button>${r.book.series ? `<span class="subtle"> ${esc(r.book.series)}${r.book.seriesNo != null ? ' #' + r.book.seriesNo : ''}</span>` : ''}</td>
        <td>${whole(r.units)}</td><td>${whole(r.kenp)}</td><td>${r.book.kenpc ? whole(r.reads) : '<span class="subtle" title="Set the KENPC on the book">—</span>'}</td>
        <td><b>${money(r.royalties)}</b></td><td>${r.costs ? money(r.costs) : '—'}</td><td>${money(r.profit)}</td>
        <td>${r.spent ? (r.paidOff ? '<span class="ahq-n-ok">✓ Paid off</span>' : r.breakEvenUnits ? `${whole(r.breakEvenUnits)} more sales` : `${money(r.spent - r.earned)} to go`) : '—'}</td>
        <td>${rt.has(r.book.id) ? pct(rt.get(r.book.id)) : '—'}</td></tr>`).join('')}
      </tbody></table></div></section>`
  }

  function readThroughHTML(books, rows, range) {
    const list = S().readThrough(books, rows, range, opts())
    if (!list.length) return `<section class="ahq-n-card"><div class="ahq-n-card-head"><h3>Read-through</h3></div>
      <p class="hint">Give two or more books the same series name and number on the shelf, and set each book's KENPC, to see how many readers carry on to the next book.</p></section>`
    return `<section class="ahq-n-card"><div class="ahq-n-card-head"><h3>Read-through</h3><span class="hint">Readers of each book who went on to the next, in this range.</span></div>
      ${list.map(s => `<div class="ahq-n-rt"><div class="ahq-n-rt-name">${esc(s.series)}</div><div class="ahq-n-rt-row">${s.books.map((b, i) => `
        ${i ? `<span class="ahq-n-rt-step"><b>${pct(s.steps[i - 1].pct)}</b><i aria-hidden="true">→</i></span>` : ''}
        <span class="ahq-n-rt-book"><span>${esc(b.title)}</span><em>${whole(s.reads[i])} reads</em></span>`).join('')}</div></div>`).join('')}
    </section>`
  }

  // ── Planner ───────────────────────────────────────────────
  function planBooks() {
    const L = _plan.lengths
    return _plan.books.map((len, i) => {
      const l = L[len] || L.novel
      const price = _plan.prices[i] ?? l.price
      return { length: len, price, kenpc: l.kenpc, paperback: l.paperback, pages: l.pages }
    })
  }
  function modelInput() {
    return { books: planBooks(), book1Monthly: _plan.book1, kuShare: _plan.ku / 100, printShare: _plan.print / 100, readThrough: _plan.rt.map(x => x / 100), rates: rates() }
  }
  const num = (key, value, attrs = '') => `<input class="field" type="number" data-plan="${key}" value="${esc(String(value ?? ''))}" ${attrs}>`

  function planHTML() {
    const m = S().seriesModel(modelInput())
    const shelfSeries = [...new Set(ctx.author.books.filter(b => !ctx.pen || b.penNameId === ctx.pen).map(b => b.series).filter(Boolean))]
    const lengths = A().LENGTH_PRESETS
    const maxAdd = Math.max(...m.books.map(b => b.month), 0.01)
    const actual = actualReadThrough()
    const cmp = S().compareLengths(lengths.map(l => ({ ...l, ..._plan.lengths[l.id] })), { rates: rates(), wordsPerHour: _plan.wph, kuShare: _plan.kuCompare / 100 })
    const ads = S().adsBreakEven({ cpc: _plan.cpc, conversion: _plan.conv / 100, seriesValue: m.perReader })
    return `
      <section class="ahq-n-card ahq-n-plan">
        <div class="ahq-n-card-head"><h3>Series read-through</h3><span class="hint">How a series earns as readers carry from book to book.</span></div>
        <div class="ahq-n-plan-grid">
          <div class="ahq-n-inputs">
            <label>Start from<select class="field" data-plan-series><option value="">My own plan</option>${shelfSeries.map(s => `<option${_plan.series === s ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select></label>
            <label>New readers a month (start book 1)${num('book1', _plan.book1, 'min="0" step="10"')}</label>
            <div class="ahq-n-pair">
              <label>Kindle Unlimited %${num('ku', _plan.ku, 'min="0" max="100"')}</label>
              <label>Print %${num('print', _plan.print, 'min="0" max="100"')}</label>
            </div>
            <div class="ahq-n-books">
              <div class="ahq-n-bookrow head"><span></span><span>Length</span><span>Ebook price</span><span>Read-through</span></div>
              ${_plan.books.map((len, i) => `
              <div class="ahq-n-bookrow">
                <span class="ahq-n-bookno">Book ${i + 1}</span>
                <select class="field" data-plan-len="${i}" aria-label="Book ${i + 1} length">${lengths.map(l => `<option value="${l.id}"${l.id === len ? ' selected' : ''}>${l.label}</option>`).join('')}</select>
                <label class="ahq-n-mini">$<input class="field" type="number" step="0.01" min="0" data-plan-price="${i}" value="${esc(String(_plan.prices[i] ?? _plan.lengths[len].price))}" aria-label="Book ${i + 1} ebook price"></label>
                ${i ? `<label class="ahq-n-mini"><input class="field" type="number" min="0" max="200" data-plan-rt="${i - 1}" value="${esc(String(_plan.rt[i - 1] ?? 80))}" aria-label="Read-through from book ${i} to ${i + 1} (%)">%</label>` : '<span class="ahq-n-mini subtle">starts here</span>'}
              </div>`).join('')}
              <div class="btn-row">
                <button type="button" class="btn sm" data-nact="plan-add">+ Book</button>
                ${_plan.books.length > 1 ? `<button type="button" class="btn ghost sm" data-nact="plan-remove">Remove last</button>` : ''}
                ${actual.length ? `<button type="button" class="btn ghost sm" data-nact="plan-actual" title="${esc(actual.map(p => Math.round(p * 100) + '%').join(' → '))}">Use my real read-through</button>` : ''}
              </div>
            </div>
          </div>
          <div class="ahq-n-results">
            <div class="ahq-n-bignums">
              <div><b>${big(m.month)}</b><span>a month</span></div>
              <div><b>${big(m.week)}</b><span>a week</span></div>
              <div><b>${big(m.year)}</b><span>a year</span></div>
            </div>
            <p class="hint">Each new reader is worth <b>${money(m.perReader)}</b> across the series.</p>
            <div class="ahq-n-adds">${m.books.map((b, i) => `<div class="ahq-n-add">
              <span class="ahq-n-add-label">Book ${i + 1}<em>${whole(b.readers)} readers</em></span>
              <span class="ahq-n-add-bar"><span data-pct="${(b.month / maxAdd * 100).toFixed(1)}"></span></span>
              <span class="ahq-n-add-val">${big(b.month)}<em>/mo</em></span></div>`).join('')}</div>
          </div>
        </div>
      </section>

      ${goalHTML(m)}

      <section class="ahq-n-card">
        <div class="ahq-n-card-head"><h3>Novel, novella or short?</h3><span class="hint">What each length earns per reader and per hour of writing.</span></div>
        <div class="ahq-n-pair ahq-n-narrow">
          <label>Words you write an hour${num('wph', _plan.wph, 'min="100" step="100"')}</label>
          <label>KU share of readers %${num('kuCompare', _plan.kuCompare, 'min="0" max="100"')}</label>
        </div>
        <div class="ahq-n-scroll"><table class="ahq-n-table compare"><thead><tr><th></th>${cmp.map(c => `<th>${esc(c.label)}</th>`).join('')}</tr></thead><tbody>
          <tr><td>Ebook price</td>${cmp.map(c => `<td><input class="field" type="number" step="0.01" min="0" data-plan-length="${c.id}:price" value="${esc(c.price)}"></td>`).join('')}</tr>
          <tr><td>Words</td>${cmp.map(c => `<td><input class="field" type="number" step="1000" min="0" data-plan-length="${c.id}:words" value="${esc(c.words)}"></td>`).join('')}</tr>
          <tr><td>KENPC (KU pages)</td>${cmp.map(c => `<td><input class="field" type="number" min="0" data-plan-length="${c.id}:kenpc" value="${esc(c.kenpc)}"></td>`).join('')}</tr>
          <tr><td>Per ebook sale</td>${cmp.map(c => `<td>${money(c.each.ebook)}${c.price && (c.price < 2.99 || c.price > 9.99) ? ' <span class="subtle">(35%)</span>' : ''}</td>`).join('')}</tr>
          <tr><td>Per KU full read (est.)</td>${cmp.map(c => `<td>${money(c.each.ku)}</td>`).join('')}</tr>
          <tr><td>Per 1,000 readers</td>${cmp.map(c => `<td><b>${big(c.perThousand)}</b></td>`).join('')}</tr>
          <tr><td>Hours to write</td>${cmp.map(c => `<td>${whole(c.hours)}</td>`).join('')}</tr>
          <tr><td>Per hour written, at 1,000 readers</td>${cmp.map(c => `<td><b>${money(c.perHour)}</b></td>`).join('')}</tr>
        </tbody></table></div>
      </section>

      <section class="ahq-n-card ahq-n-plan">
        <div class="ahq-n-card-head"><h3>Do ads pay?</h3><span class="hint">A click is worth what a new reader earns across the series, times how often a click buys.</span></div>
        <div class="ahq-n-plan-grid">
          <div class="ahq-n-inputs">
            <div class="ahq-n-pair">
              <label>Cost per click $${num('cpc', _plan.cpc, 'min="0" step="0.05"')}</label>
              <label>Clicks that buy %${num('conv', _plan.conv, 'min="0" max="100" step="0.5"')}</label>
            </div>
          </div>
          <div class="ahq-n-results">
            <div class="ahq-n-bignums">
              <div><b>${money(ads.profitPerClick)}</b><span>${ads.profitPerClick >= 0 ? 'profit' : 'loss'} per click</span></div>
              <div><b>${money(ads.maxCpc)}</b><span>most a click can cost to break even</span></div>
              <div><b>${ads.roas != null ? ads.roas.toFixed(2) + '×' : '—'}</b><span>return on ad spend</span></div>
            </div>
          </div>
        </div>
      </section>
      ${saleCalcHTML()}`
  }

  function actualReadThrough() {
    if (!_plan.series) return []
    const books = ctx.author.books.filter(b => b.series === _plan.series)
    const range = S().rangeFor('90d', ctx.today(), _sales.rows)
    const [s] = S().readThrough(books, _sales.rows, range, opts())
    return s ? s.steps.map(st => st.pct).filter(x => x != null) : []
  }

  // ── Your income goal ──────────────────────────────────────
  // Worked backwards from "$X a year", said in plain words: where the plan above lands, how many
  // new readers each series length needs, and — when it can't be done at today's readers — why.
  const GOAL_SIZES = [1, 2, 3, 5, 8, 10]
  function feelOf(perDay) {
    if (perDay == null) return ''
    if (perDay < 1) return 'less than one a day'
    if (perDay < 5) return 'a few a day'
    if (perDay < 15) return 'steady marketing'
    if (perDay < 60) return 'ads and launches doing real work'
    return 'a big, sustained ad budget'
  }
  function homeIncomeGoal() {
    return ctx.author.goals.find(g => g.kind === 'royalties' && g.target > 0 && (!ctx.pen || !g.penNameId || g.penNameId === ctx.pen)) || null
  }
  function actualPace() {
    if (!_sales.rows.length) return null
    const { rows, ids } = viewRows()
    const range = S().rangeFor('90d', ctx.today(), rows)
    const k = S().kpis(rows, ctx.author.costs, { ...range, bookIds: ids, ...opts() })
    const days = Math.max(1, S().daysBetween(range.from, range.to) + 1)
    return k.royalties / days * 365
  }
  function goalHTML(m) {
    const target = Math.max(0, _plan.target || 0)
    const laterRt = Math.max(0, Math.min(100, _plan.laterRt ?? 75)) / 100
    const input = modelInput()
    const n = _plan.books.length
    const solve = S().solveScenario(target, input, laterRt)
    const sizes = [...new Set([...GOAL_SIZES, n])].sort((a, b) => a - b)
    const paths = S().goalPaths(target, input, sizes, laterRt)
    const home = homeIncomeGoal()
    const pace = actualPace()
    const share = v => target > 0 ? Math.min(100, v / target * 100) : 0
    const readers = whole(_plan.book1)
    let today
    if (!target) today = 'Enter a yearly amount to see what it takes.'
    else if (solve.booksNeeded === 1 || (solve.booksNeeded != null && solve.booksNeeded <= n)) today = `At <b>${readers}</b> new readers a month your plan already gets there${solve.booksNeeded < n ? ` by book <b>${solve.booksNeeded}</b>` : ''}.`
    else if (solve.booksNeeded != null) today = `At <b>${readers}</b> new readers a month you'd reach ${big(target)} a year with <b>${solve.booksNeeded} books</b> in the series.`
    else today = `At <b>${readers}</b> new readers a month, even a very long series tops out around <b>${big(solve.ceiling || 0)} a year</b>, because each book keeps only part of its readers. ` +
      (solve.readersForReachable ? `Bring in at least <b>${whole(solve.readersForReachable)} new readers a month</b> to make ${big(target)} reachable.` : '')
    return `<section class="ahq-n-card ahq-n-plan ahq-n-goal">
      <div class="ahq-n-card-head"><h3>Your income goal</h3><span class="hint">Worked backwards from the series above.</span></div>
      <div class="ahq-n-goal-line">
        <label>I want to earn <span class="ahq-n-goal-amt">$${num('target', _plan.target, 'min="0" step="1000" aria-label="Yearly royalties goal"')}</span> a year</label>
        ${home && home.target !== _plan.target ? `<button type="button" class="chip" data-nact="use-goal">Use my goal: ${big(home.target)} a year</button>` : ''}
      </div>
      <div class="ahq-n-goal-bars">
        <div class="ahq-n-goal-bar"><div><b>Your plan above</b> earns <b>${big(m.year)}</b> a year${target ? `: <b>${Math.round(share(m.year))}%</b> of ${big(target)}` : ''}.</div><div class="ahq-prog" data-pct="${share(m.year).toFixed(1)}"><span></span></div></div>
        ${pace != null ? `<div class="ahq-n-goal-bar actual"><div><b>Your actual pace</b> is about <b>${big(pace)}</b> a year (last 90 days)${target ? `: <b>${Math.round(share(pace))}%</b>` : ''}.</div><div class="ahq-prog" data-pct="${share(pace).toFixed(1)}"><span></span></div></div>` : ''}
      </div>
      <p class="ahq-n-goal-today">${today}</p>
      ${target && paths.length ? `<h4 class="ahq-n-goal-h">Ways to get there</h4>
      <p class="hint">A new reader is someone who picks up book 1. The longer the series, the more each one earns you, so you need fewer of them.</p>
      <div class="ahq-n-scroll"><table class="ahq-n-table ahq-n-paths"><thead><tr><th>Books in the series</th><th>Each new reader earns you</th><th>New readers needed a month</th><th>…a day</th><th>What that looks like</th></tr></thead><tbody>
        ${paths.map(p => `<tr${p.books === n ? ' class="mine"' : ''}><td><b>${p.books}</b>${p.books === n ? ' <span class="ahq-n-you">your plan</span>' : ''}</td><td>${money(p.perReaderYear)} a year</td><td><b>${p.readersMonth == null ? '—' : whole(p.readersMonth)}</b></td><td>${p.readersDay == null ? '—' : p.readersDay < 10 ? p.readersDay.toFixed(1) : whole(p.readersDay)}</td><td class="subtle">${esc(feelOf(p.readersDay))}</td></tr>`).join('')}
      </tbody></table></div>
      <p class="hint ahq-n-goal-assume">Books beyond your plan: same length and price as your last book, and <label class="ahq-n-inline">${num('laterRt', _plan.laterRt ?? 75, 'min="0" max="100" step="5" aria-label="Read-through for later books"')}%</label> of readers carry on to each one.</p>` : ''}
      <div class="ahq-n-goal-save">
        <input class="field" data-plan="scenarioName" value="${esc(_plan.scenarioName)}" placeholder="Name this plan, e.g. 3-book series, KU heavy" aria-label="Scenario name">
        <button type="button" class="btn primary sm" data-nact="save-scenario">Save as a scenario</button>
      </div>
      ${scenariosHTML()}
    </section>`
  }

  function scenariosHTML() {
    const list = ctx.author.scenarios
    if (!list.length) return ''
    return `<div class="ahq-n-scroll"><table class="ahq-n-table"><thead><tr><th>Scenario</th><th>Target / yr</th><th>Books</th><th>New readers/mo</th><th>KU %</th><th>Read-through</th><th>Earns / yr</th><th></th></tr></thead><tbody>
      ${list.map(s => { const i = s.inputs; return `<tr><td><b>${esc(s.name)}</b><span class="subtle"> ${esc(s.saved)}</span></td><td>${big(i.target || 0)}</td><td>${i.books || '—'}</td><td>${whole(i.book1 || 0)}</td><td>${i.ku ?? '—'}%</td><td>${esc((i.rt || []).slice(0, Math.max(0, (i.books || 1) - 1)).map(x => x + '%').join(' → ') || '—')}</td><td><b>${big(i.year || 0)}</b></td>
        <td class="ahq-edit"><button type="button" class="btn ghost sm" data-nload-scenario="${esc(s.id)}">Load</button><button type="button" class="btn ghost sm" data-ndelete-scenario="${esc(s.id)}" aria-label="Delete">×</button></td></tr>` }).join('')}
    </tbody></table></div>`
  }

  function saleCalcHTML() {
    const r = A().royalty(rates(), _calc.format, _calc.price[_calc.format], _calc.pages)
    const price = _calc.price[_calc.format]
    let line
    if (_calc.format === 'ebook') line = `<b>${money(r.each)}</b> a sale · ${Math.round(r.rate * 100)}% royalty${r.delivery ? `, less ${money(r.delivery)} delivery` : ''}${r.band === 'low' ? ` <span class="hint">(70% needs ${money(rates().ebookHighMin)}–${money(rates().ebookHighMax)})</span>` : ''}`
    else if (_calc.format === 'paperback') line = `<b>${money(r.each)}</b> a copy · ${Math.round(r.rate * 100)}% of list, less ${money(r.print)} printing <span class="hint">(earns nothing under about ${money(r.minPrice)})</span>`
    else line = `<b>${money(r.each)}</b> for ${whole(price)} pages read`
    return `<section class="ahq-n-card">
      <div class="ahq-n-card-head"><h3>One sale</h3></div>
      <div class="ahq-calc">
        <div class="seg">${[['ebook', 'Ebook'], ['paperback', 'Paperback'], ['kenp', 'Kindle Unlimited']].map(([id, label]) => `<button type="button" data-format="${id}" aria-pressed="${_calc.format === id}">${label}</button>`).join('')}</div>
        <label>${_calc.format === 'kenp' ? 'Pages read' : 'List price $'}<input class="field auto" data-calc="price" type="number" min="0" step="${_calc.format === 'kenp' ? 1 : 0.01}" value="${esc(price)}"></label>
        ${_calc.format === 'paperback' ? `<label>Pages<input class="field auto" data-calc="pages" type="number" min="0" value="${esc(_calc.pages)}"></label>` : ''}
      </div>
      <p class="ahq-result">${line}</p>
    </section>`
  }

  // ── Costs & data ──────────────────────────────────────────
  function importButton(kind = '') {
    return `<label class="btn ${kind} sm ahq-file">${_importing?.busy ? 'Importing…' : 'Import KDP report'}<input type="file" accept=".xlsx,.csv,.tsv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" data-nimport hidden></label>`
  }

  function dataHTML() {
    const books = ctx.author.books.filter(b => !ctx.pen || b.penNameId === ctx.pen)
    const unmatched = [...new Set(_sales.imports.flatMap(i => i.unmatched))]
    const costs = ctx.author.costs.filter(c => (!ctx.pen || c.penNameId === ctx.pen || books.some(b => b.id === c.bookId)) && (!_costKind || c.kind === _costKind))
      .slice().sort((a, b) => b.date.localeCompare(a.date))
    const res = _importing?.result
    const dates = _sales.rows.map(r => r.date).sort()
    const r = rates()
    return `
      <section class="ahq-n-card ahq-n-drop" data-ndrop>
        <div class="ahq-n-card-head"><h3>KDP reports</h3>
          <span class="hint">${_sales.rows.length ? `${whole(_sales.rows.length)} rows · ${esc(fmtDate(dates[0], { day: 'numeric', month: 'short', year: 'numeric' }))} – ${esc(fmtDate(dates.at(-1), { day: 'numeric', month: 'short', year: 'numeric' }))}` : 'Nothing imported yet'}</span></div>
        <p class="hint">Download a report from <b>kdpreports.amazon.com</b> (Orders or Royalties → Download) and import the Excel file as it comes${ctx.isPhone() ? '' : ', or drop it here'}. Days already imported are replaced, never doubled.</p>
        <div class="btn-row">${importButton('primary')}${_sales.rows.length ? `<button type="button" class="btn ghost sm" data-nact="clear-sales">Remove imported sales</button>` : ''}</div>
        ${_importing?.error ? `<p class="ahq-ai-error" role="alert">${esc(_importing.error)}</p>` : ''}
        ${res ? `<p class="ahq-n-imported" role="status">✓ Imported ${whole(res.rows)} rows, ${esc(res.from)} to ${esc(res.to)}.${res.skipped?.length ? ` <span class="subtle">Skipped: ${esc(res.skipped.join('; '))}</span>` : ''}</p>` : ''}
        ${unmatched.length ? `<div class="ahq-n-unmatched"><div class="kicker">Which book is this?</div>${unmatched.map(t => `
          <div class="ahq-n-match"><span>${esc(t)}</span><select class="field auto" data-nassign="${esc(t)}"><option value="">Choose a book…</option>${ctx.author.books.map(b => `<option value="${esc(b.id)}">${esc(b.title)}</option>`).join('')}</select></div>`).join('')}</div>` : ''}
        ${_sales.imports.length ? `<details class="ahq-fold"><summary>Import history</summary><div class="ahq-n-scroll"><table class="ahq-n-table"><thead><tr><th>File</th><th>Imported</th><th>Covers</th><th>Rows</th></tr></thead><tbody>
          ${_sales.imports.slice().reverse().map(i => `<tr><td>${esc(i.file)}</td><td>${esc(i.at.slice(0, 10))}</td><td>${esc(i.from)} – ${esc(i.to)}</td><td>${whole(i.rows)}</td></tr>`).join('')}</tbody></table></div></details>` : ''}
      </section>

      <section class="ahq-n-card">
        <div class="ahq-n-card-head"><h3>Costs</h3><span class="hint">Ads, covers, editing: profit and break-even read from here.</span></div>
        <form class="ahq-log-form" data-form="cost">
          <input class="field auto" name="date" type="date" required value="${ctx.today()}" aria-label="Date">
          <select class="field auto" name="kind" aria-label="Kind">${A().COST_KINDS.map(k => `<option value="${k.id}">${k.label}</option>`).join('')}</select>
          <select class="field auto" name="bookId" aria-label="Book"><option value="">No one book</option>${books.map(b => `<option value="${esc(b.id)}">${esc(b.title)}</option>`).join('')}</select>
          <input class="field auto" name="amount" type="number" step="0.01" min="0" required placeholder="Amount $" aria-label="Amount">
          <input class="field" name="note" placeholder="Note (e.g. Amazon ads, week 1)" aria-label="Note">
          <button type="submit" class="btn sm">Add cost</button>
        </form>
        <div class="chip-row">${[['', 'All'], ...A().COST_KINDS.map(k => [k.id, k.label])].map(([id, label]) => `<button type="button" class="chip" data-ncost-kind="${id}" aria-pressed="${_costKind === id}">${label}</button>`).join('')}</div>
        ${costs.length ? `<div class="ahq-n-scroll"><table class="ahq-n-table"><thead><tr><th>Date</th><th>Kind</th><th>Book</th><th>Amount</th><th>Note</th><th></th></tr></thead><tbody>
          ${costs.map(c => `<tr><td>${esc(c.date)}</td><td>${esc(A().COST_KINDS.find(k => k.id === c.kind)?.label || c.kind)}</td><td>${esc(ctx.author.books.find(b => b.id === c.bookId)?.title || '—')}</td><td>${money(c.amount)}</td><td>${esc(c.note)}</td>
            <td><button type="button" class="btn ghost sm" data-ndelete-cost="${esc(c.id)}" aria-label="Delete">×</button></td></tr>`).join('')}
          <tr class="total"><td colspan="3">Total</td><td><b>${money(costs.reduce((s, c) => s + c.amount, 0))}</b></td><td colspan="2"></td></tr>
        </tbody></table></div>` : `<p class="hint">No costs logged${_costKind ? ' of this kind' : ''} yet.</p>`}
      </section>

      <section class="ahq-n-card">
        <div class="ahq-n-card-head"><h3>Months typed in by hand</h3><span class="hint">For stores without a report. A month with imported KDP sales uses those instead.</span></div>
        <form class="ahq-log-form" data-form="royalty">
          <input class="field auto" name="month" type="month" required value="${ctx.today().slice(0, 7)}" aria-label="Month">
          <select class="field auto" name="bookId" aria-label="Book"><option value="">All books</option>${books.map(b => `<option value="${esc(b.id)}">${esc(b.title)}</option>`).join('')}</select>
          <input class="field auto" name="amount" type="number" step="0.01" required placeholder="Royalties $" aria-label="Royalties">
          <input class="field auto" name="units" type="number" min="0" placeholder="Units" aria-label="Units sold">
          <input class="field auto" name="kenp" type="number" min="0" placeholder="KU pages" aria-label="KU pages read">
          <button type="submit" class="btn sm">Log</button>
        </form>
        ${ctx.author.royalties.length ? `<div class="ahq-n-scroll"><table class="ahq-n-table"><thead><tr><th>Month</th><th>Book</th><th>Royalties</th><th>Units</th><th>KU pages</th><th></th></tr></thead><tbody>
          ${ctx.author.royalties.slice().sort((a, b) => b.month.localeCompare(a.month)).map(x => `<tr><td>${esc(x.month)}</td><td>${esc(ctx.author.books.find(b => b.id === x.bookId)?.title || 'All books')}</td>
            <td>${money(x.amount)}</td><td>${x.units ? whole(x.units) : ''}</td><td>${x.kenp ? whole(x.kenp) : ''}</td>
            <td><button type="button" class="btn ghost sm" data-delete-royalty="${esc(x.id)}" aria-label="Delete">×</button></td></tr>`).join('')}
        </tbody></table></div>` : ''}
      </section>

      <section class="ahq-n-card">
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
          ].map(([k, label]) => `<label>${esc(label)}<input class="field" data-rate="${k}" type="number" step="any" min="0" value="${esc(r[k])}"></label>`).join('')}</div>
          <div class="btn-row"><button type="button" class="btn sm" data-act="reset-rates">Reset to defaults</button></div>
        </details>
        <details class="ahq-rates"><summary>Exchange rates to US dollars</summary>
          <p class="hint">Approximate. Edit them to match what Amazon paid you, so stores outside the US add up right.</p>
          <div class="ahq-grid">${Object.entries(r.fx).filter(([c]) => c !== 'USD').map(([c, v]) => `<label>1 ${esc(c)} = $<input class="field" data-fx="${esc(c)}" type="number" step="any" min="0" value="${esc(v)}"></label>`).join('')}</div>
        </details>
      </section>`
  }

  // ── import ────────────────────────────────────────────────
  async function importFile(file) {
    if (!file) return
    _importing = { busy: true }
    ctx.render()
    try {
      const sheets = await XlsxRead.read(file)
      const res = await window.quill.importSales({ file: file.name, sheets })
      if (!res?.ok) { _importing = { error: res?.error || 'That file could not be imported.' }; ctx.render(); return }
      _sales = res.sales
      ctx.replaceAuthor(res.author)
      _importing = { result: res }
      ctx.toast(`Imported ${res.rows.toLocaleString()} rows of sales`)
    } catch (e) {
      _importing = { error: 'Quill couldn’t read that file: ' + e.message }
    }
    ctx.render()
  }

  // ── events (from authorhq.js; true when handled) ─────────
  function rerenderKeeping(t) {
    const attrs = ['data-plan', 'data-plan-price', 'data-plan-rt', 'data-plan-length', 'data-calc', 'data-rate', 'data-fx']
    const a = attrs.find(x => t.hasAttribute(x))
    const sel = a ? `[${a}="${t.getAttribute(a)}"]` : null
    const caret = t.selectionStart
    const open = [...document.querySelectorAll('#author-root details[open]')].map(d => d.querySelector('summary')?.textContent)
    ctx.render()
    for (const d of document.querySelectorAll('#author-root details')) if (open.includes(d.querySelector('summary')?.textContent)) d.open = true
    const again = sel && document.querySelector('#author-root ' + sel)
    if (again) { again.focus(); try { if (caret != null) again.setSelectionRange(caret, caret) } catch {} }
  }

  function handle(e, type) {
    const t = e.target
    const ds = t.closest?.('[data-nsub],[data-nrange],[data-nby],[data-nview],[data-nsort],[data-nact],[data-ncost-kind],[data-ndelete-cost],[data-nload-scenario],[data-ndelete-scenario],[data-format],[data-delete-royalty]')?.dataset
    if (type === 'click' && ds) {
      if (ds.nsub) { _sub = ds.nsub; localStorage.setItem('quill_numbers_sub', _sub); ctx.render(); return true }
      if (ds.nrange) { _range = ds.nrange; _by = ''; localStorage.setItem('quill_numbers_range', _range); ctx.render(); return true }
      if (ds.nby) { _by = ds.nby; ctx.render(); return true }
      if (ds.nview) { _view = ds.nview; ctx.render(); return true }
      if (ds.nsort) { _sort = _sort.key === ds.nsort ? { key: ds.nsort, dir: -_sort.dir } : { key: ds.nsort, dir: ds.nsort === 'title' ? 1 : -1 }; ctx.render(); return true }
      if ('ncostKind' in ds) { _costKind = ds.ncostKind; ctx.render(); return true }
      if (ds.ndeleteCost) { ctx.author.costs = ctx.author.costs.filter(c => c.id !== ds.ndeleteCost); ctx.save(); ctx.render(); return true }
      if (ds.format) { _calc.format = ds.format; ctx.render(); return true }
      if (ds.deleteRoyalty) { ctx.author.royalties = ctx.author.royalties.filter(r => r.id !== ds.deleteRoyalty); ctx.save(); ctx.render(); return true }
      if (ds.nloadScenario) {
        const s = ctx.author.scenarios.find(x => x.id === ds.nloadScenario)
        if (s) { const i = s.inputs; Object.assign(_plan, { target: i.target, book1: i.book1, ku: i.ku, print: i.print, rt: i.rt || _plan.rt, books: (i.lengths || '').split(',').filter(Boolean).length ? i.lengths.split(',') : _plan.books, scenarioName: s.name }); savePlan(); ctx.render() }
        return true
      }
      if (ds.ndeleteScenario) { ctx.author.scenarios = ctx.author.scenarios.filter(s => s.id !== ds.ndeleteScenario); ctx.save(); ctx.render(); return true }
      if (ds.nact === 'plan-add') { _plan.books.push(_plan.books.at(-1) || 'novel'); if (_plan.rt.length < _plan.books.length - 1) _plan.rt.push(80); savePlan(); ctx.render(); return true }
      if (ds.nact === 'plan-remove') { _plan.books.pop(); delete _plan.prices[_plan.books.length]; savePlan(); ctx.render(); return true }
      if (ds.nact === 'plan-actual') { actualReadThrough().forEach((p, i) => { _plan.rt[i] = Math.round(p * 100) }); savePlan(); ctx.render(); return true }
      if (ds.nact === 'use-goal') { const g = homeIncomeGoal(); if (g) { _plan.target = g.target; savePlan(); ctx.render() } return true }
      if (ds.nact === 'save-scenario') {
        const m = S().seriesModel(modelInput())
        ctx.author.scenarios.push({ id: A().makeId('s'), name: _plan.scenarioName.trim() || `${_plan.books.length} books · $${whole(_plan.target)}`, saved: ctx.today(),
          inputs: { target: _plan.target, book1: _plan.book1, ku: _plan.ku, print: _plan.print, rt: _plan.rt.slice(0, 29), books: _plan.books.length, lengths: _plan.books.join(','), year: m.year } })
        ctx.save(); ctx.render(); ctx.toast('Scenario saved'); return true
      }
      if (ds.nact === 'clear-sales') {
        if (confirm('Remove all imported KDP sales from Quill? Your reports on KDP are not touched, and you can import them again.')) {
          window.quill.clearSales().then(r => { _sales = r.sales; _importing = null; ctx.render() })
        }
        return true
      }
    }
    if (type === 'change') {
      if (t.dataset.nimport != null && t.files?.[0]) { importFile(t.files[0]); t.value = ''; return true }
      if (t.dataset.nbook != null) { _book = t.value; ctx.render(); return true }
      if (t.dataset.nassign != null && t.value) {
        window.quill.assignSalesTitle({ title: t.dataset.nassign, bookId: t.value }).then(r => { if (r?.ok) { _sales = r.sales; ctx.replaceAuthor(r.author); ctx.render() } })
        return true
      }
      if (t.dataset.planSeries != null) {
        _plan.series = t.value
        const list = ctx.author.books.filter(b => b.series === t.value).sort((a, b) => (a.seriesNo ?? 99) - (b.seriesNo ?? 99))
        if (list.length) {
          _plan.books = list.map(b => b.length || 'novel')
          _plan.prices = Object.fromEntries(list.map((b, i) => [i, b.ebookPrice]).filter(([, p]) => p != null))
          const actual = actualReadThrough()
          actual.forEach((p, i) => { _plan.rt[i] = Math.round(p * 100) })
        }
        savePlan(); ctx.render(); return true
      }
      if (t.dataset.planLen != null) { _plan.books[Number(t.dataset.planLen)] = t.value; delete _plan.prices[Number(t.dataset.planLen)]; savePlan(); ctx.render(); return true }
    }
    if (type === 'input' || type === 'change') {
      const v = Number(t.value)
      if (t.dataset.plan != null) {
        _plan[t.dataset.plan] = t.dataset.plan === 'scenarioName' ? t.value : (Number.isFinite(v) ? v : 0)
        savePlan(); if (t.dataset.plan !== 'scenarioName') rerenderKeeping(t); return true
      }
      if (t.dataset.planPrice != null) { _plan.prices[Number(t.dataset.planPrice)] = v || 0; savePlan(); rerenderKeeping(t); return true }
      if (t.dataset.planRt != null) { _plan.rt[Number(t.dataset.planRt)] = v || 0; savePlan(); rerenderKeeping(t); return true }
      if (t.dataset.planLength != null) { const [id, key] = t.dataset.planLength.split(':'); _plan.lengths[id][key] = v || 0; savePlan(); rerenderKeeping(t); return true }
      if (t.dataset.calc === 'price') { _calc.price[_calc.format] = v || 0; rerenderKeeping(t); return true }
      if (t.dataset.calc) { _calc[t.dataset.calc] = v || 0; rerenderKeeping(t); return true }
      if (t.dataset.rate) { ctx.author.rates[t.dataset.rate] = v || 0; ctx.save(); rerenderKeeping(t); return true }
      if (t.dataset.fx) { ctx.author.rates.fx[t.dataset.fx] = v || 0; ctx.save(); rerenderKeeping(t); return true }
    }
    return false
  }

  function onSubmit(form) {
    const d = Object.fromEntries([...form.elements].filter(el => el.name).map(el => [el.name, el.value]))
    if (form.dataset.form === 'cost') {
      if (!d.date || d.amount === '') return true
      const book = ctx.author.books.find(b => b.id === d.bookId)
      ctx.author.costs.push({ id: A().makeId('c'), date: d.date, kind: d.kind, bookId: d.bookId, penNameId: book?.penNameId || ctx.pen, amount: Number(d.amount) || 0, note: d.note.trim() })
      ctx.save(); ctx.render(); return true
    }
    if (form.dataset.form === 'royalty') {
      if (!d.month || d.amount === '') return true
      const book = ctx.author.books.find(b => b.id === d.bookId)
      ctx.author.royalties.push({ id: A().makeId('r'), month: d.month, bookId: d.bookId, penNameId: book?.penNameId || ctx.pen, amount: Number(d.amount) || 0, units: Number(d.units) || 0, kenp: Number(d.kenp) || 0 })
      ctx.save(); ctx.render(); return true
    }
    return false
  }

  // Dropping a report anywhere on the import card (Mac).
  function bindDrop(el) {
    const zone = el.querySelector('[data-ndrop]')
    if (!zone || zone.dataset.bound) return
    zone.dataset.bound = '1'
    zone.addEventListener('dragover', e => { if ([...(e.dataTransfer?.types || [])].includes('Files')) { e.preventDefault(); zone.classList.add('drop-on') } })
    zone.addEventListener('dragleave', () => zone.classList.remove('drop-on'))
    zone.addEventListener('drop', e => { e.preventDefault(); zone.classList.remove('drop-on'); importFile(e.dataTransfer.files?.[0]) })
  }

  // Imported royalties by month, for the royalties goal (author.js royaltyTotal).
  function salesMonths(author) {
    return _sales.rows.length ? S().monthTotals(_sales.rows, author.books, { fx: author.rates.fx, rates: author.rates }) : null
  }

  return { html, handle, onSubmit, bindDrop, load, sales, salesMonths, _plan: () => _plan }
})()

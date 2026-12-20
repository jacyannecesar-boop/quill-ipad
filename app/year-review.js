/* year-review.js — Year in Review: a year of writing as full-screen slides.
 *
 * Draws what `get-year-review` returns (year-review.js at the root does the counting). Each
 * slide is one big number or ranking on its own colour; slides with nothing behind them are
 * left out. Tap the right of a slide (or →) to go on, the left third (←) to go back, hold or
 * press Space to pause, Esc to close. Slides move on by themselves after a few seconds unless paused, and not at all
 * under prefers-reduced-motion, where numbers also appear without counting up.
 *
 *   YearReview.open()        this year
 *   YearReview.open(2025)    another year
 */
const YearReview = (() => {
  const SLIDE_MS = 7000
  const esc = s => escapeHtml(s)
  const fmt = n => Math.round(Number(n) || 0).toLocaleString('en-US')
  const plural = (n, one, many = one + 's') => `${fmt(n)} ${Math.round(n) === 1 ? one : many}`
  const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const dayLabel = key => new Date(key + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric' })
  const weekday = key => new Date(key + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long' })
  const hourLabel = h => h === 0 ? 'midnight' : h === 12 ? 'noon' : h < 12 ? `${h}am` : `${h - 12}pm`
  function hours(seconds) {
    const h = (Number(seconds) || 0) / 3600
    if (h >= 10) return plural(Math.round(h), 'hour')
    if (h >= 1) return `${h.toFixed(1)} hours`
    return plural(Math.round(h * 60), 'minute')
  }
  // A number that counts up when its slide appears.
  const count = (n, suffix = '') => `<span class="yr-count" data-to="${Math.round(Number(n) || 0)}" data-suffix="${esc(suffix)}">${fmt(n)}${esc(suffix)}</span>`

  // ── Slides ────────────────────────────────────────────────────────────────
  // Each returns { theme, html } or null when the year has nothing to say about it.

  function intro(r, years) {
    const picker = years.length > 1 ? `
      <div class="yr-years" role="group" aria-label="Year">
        ${years.map(y => `<button type="button" class="yr-year${y === r.year ? ' on' : ''}" data-year="${y}" aria-pressed="${y === r.year}">${y}</button>`).join('')}
      </div>` : ''
    return { theme: 'ink', html: `
      <div class="yr-kicker">Quill · Year in Review</div>
      <h2 class="yr-mega yr-rise">${r.year}</h2>
      <p class="yr-lead yr-rise">${r.hasData
        ? (r.partial ? 'Your year in words, so far.' : 'Your year in words.')
        : 'Nothing written in Quill this year yet.'}</p>
      ${r.hasData ? '<p class="yr-hint yr-rise">Tap to begin →</p>' : ''}
      ${picker}` }
  }

  function totalWords(r) {
    const t = r.totals
    if (!t.written) return null
    const parts = []
    if (t.novelWritten && t.journalWords) parts.push(`${fmt(t.novelWritten)} in your novels and ${fmt(t.journalWords)} in your journal.`)
    const book = t.books ? `That’s ${t.books.times >= 1.1 ? `${t.books.times}×` : 'as long as'} <i>${esc(t.books.title)}</i>.`
      : `That’s about ${plural(t.pages, 'page')}.`
    const vs = r.vsLastYear && r.vsLastYear.change !== null
      ? `<p class="yr-chip yr-rise">${r.vsLastYear.change >= 0 ? '▲' : '▼'} ${Math.abs(r.vsLastYear.change)}% vs ${r.year - 1}${r.vsLastYear.toDate ? ' at this point' : ''}</p>` : ''
    return { theme: 'flame', html: `
      <div class="yr-kicker">This year you wrote</div>
      <div class="yr-giant">${count(t.written)}</div>
      <div class="yr-unit">words</div>
      <p class="yr-lead yr-rise">${book}</p>
      ${parts.length ? `<p class="yr-sub yr-rise">${parts.join(' ')}</p>` : ''}
      ${vs}` }
  }

  function showedUp(r) {
    const t = r.totals
    if (!t.writingDays) return null
    const wrote = new Set(r.calendar)
    const cells = []
    const start = new Date(r.year, 0, 1)
    for (let d = new Date(start); d.getFullYear() === r.year; d.setDate(d.getDate() + 1)) {
      const key = `${r.year}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      cells.push(`<i class="${wrote.has(key) ? 'on' : key > r.to ? 'later' : ''}"></i>`)
    }
    const run = r.streak
    const streak = run
      ? `Your longest streak: <b>${plural(run.days, 'day')}</b> in a row, ${dayLabel(run.from)} to ${dayLabel(run.to)}.` : ''
    return { theme: 'mint', html: `
      <div class="yr-kicker">You showed up on</div>
      <div class="yr-giant">${count(t.writingDays)}</div>
      <div class="yr-unit">${t.writingDays === 1 ? 'day' : 'days'}</div>
      <div class="yr-dots yr-rise" aria-hidden="true">${cells.join('')}</div>
      <p class="yr-sub yr-rise">${streak}${t.goalDays ? ` You hit your daily goal ${t.goalDays === 1 ? 'once' : `on ${plural(t.goalDays, 'day')}`}.` : ''}</p>` }
  }

  function months(r) {
    if (!r.bestMonth) return null
    const peak = Math.max(...r.months.map(m => m.written), 1)
    const bars = r.months.map((m, i) => `
      <div class="yr-bar${m.key === r.bestMonth.key ? ' peak' : ''}" title="${esc(m.label)}: ${fmt(m.written)} words">
        <span class="yr-bar-fill" data-h="${Math.max(m.written ? 4 : 1, Math.round(m.written / peak * 100))}" data-i="${i}"></span>
        <span class="yr-bar-lbl">${esc(m.short.slice(0, 1))}</span>
      </div>`).join('')
    return { theme: 'violet', html: `
      <div class="yr-kicker">Your biggest month</div>
      <h2 class="yr-title yr-rise">${esc(r.bestMonth.label)}</h2>
      <p class="yr-lead yr-rise">${plural(r.bestMonth.written, 'word')} across ${plural(r.bestMonth.writingDays, 'day')}.</p>
      <div class="yr-bars">${bars}</div>` }
  }

  function bestDay(r) {
    if (!r.bestDay || r.bestDay.words < 100) return null
    const wk = r.bestWeekday
      ? `<p class="yr-sub yr-rise">Most days, ${esc(r.bestWeekday.day)} is your day: ${plural(r.bestWeekday.avg, 'word')} on average.</p>` : ''
    return { theme: 'sun', html: `
      <div class="yr-kicker">Your biggest day</div>
      <h2 class="yr-title yr-rise">${esc(dayLabel(r.bestDay.date))}</h2>
      <div class="yr-giant">${count(r.bestDay.words)}</div>
      <div class="yr-unit">words in one ${esc(weekday(r.bestDay.date))}</div>
      ${wk}` }
  }

  function clock(r) {
    const c = r.clock
    if (!c) return null
    const peak = Math.max(...c.hours, 1)
    const ticks = c.hours.map((n, h) => {
      const angle = h * 15
      return `<span class="yr-tick${h === c.peakHour ? ' peak' : ''}" data-angle="${angle}" data-len="${Math.round(n / peak * 100)}"></span>`
    }).join('')
    return { theme: 'night', html: `
      <div class="yr-kicker">${c.allTime ? 'When you write' : 'When you wrote'}</div>
      <h2 class="yr-title yr-rise">You’re ${/^[AEIOU]/.test(c.name) ? 'an' : 'a'} ${esc(c.name)}</h2>
      <div class="yr-clock yr-rise" aria-hidden="true">${ticks}<span class="yr-clock-face">${esc(hourLabel(c.peakHour))}</span></div>
      <p class="yr-lead yr-rise">${c.share}% of your writing happened ${esc(c.span)}.</p>
      <p class="yr-sub yr-rise">Your busiest hour started at ${esc(hourLabel(c.peakHour))}.${c.allTime ? ' (Quill started keeping hours by day recently, so this is all-time.)' : ''}</p>` }
  }

  function rankList(items) {
    return `<ol class="yr-rank">${items.map((item, i) => `
      <li class="yr-rank-row" data-i="${i}">
        <span class="yr-rank-n">${i + 1}</span>
        <span class="yr-rank-name">${item.name}</span>
        <span class="yr-rank-val">${item.value}</span>
      </li>`).join('')}</ol>`
  }

  function novels(r) {
    if (!r.novels.length) return null
    const items = r.novels.map(n => ({
      name: esc(n.title),
      value: n.focusSeconds >= 60 ? esc(hours(n.focusSeconds)) : esc(plural(n.scenesTouched, 'scene')),
    }))
    const top = r.novels[0]
    const extra = [
      top.scenesTouched ? `you worked on ${plural(top.scenesTouched, 'scene')}` : '',
      top.editDays ? `across ${plural(top.editDays, 'day')}` : '',
    ].filter(Boolean).join(' ')
    return { theme: 'rose', html: `
      <div class="yr-kicker">${r.novels.length > 1 ? 'Your top novels' : 'Your novel of the year'}</div>
      <h2 class="yr-title yr-rise">${esc(top.title)}</h2>
      ${extra ? `<p class="yr-sub yr-rise">In it, ${extra}.</p>` : ''}
      ${r.novels.length > 1 ? rankList(items) : (top.focusSeconds >= 60 ? `<p class="yr-lead yr-rise">${esc(hours(top.focusSeconds))} of focused time together.</p>` : '')}` }
  }

  function onRepeat(r) {
    const s = r.topScene
    if (!s) return null
    // Scenes are labelled "Chapter 4 › The Letter"; the chapter goes under the title.
    const parts = String(s.title).split(' › ')
    const title = parts.pop()
    const where = [parts.join(' › '), s.novel ? `<i>${esc(s.novel)}</i>` : ''].filter(Boolean)
    return { theme: 'teal', path: s.path, html: `
      <div class="yr-kicker">The scene on repeat</div>
      <h2 class="yr-title yr-rise">“${esc(title)}”</h2>
      ${where.length ? `<p class="yr-sub yr-rise">${where.map((w, i) => i === 0 && parts.length ? esc(w) : w).join(' · ')}</p>` : ''}
      <p class="yr-lead yr-rise">You came back to it on ${count(s.days)} different days.</p>
      <p class="yr-sub yr-rise">Some scenes make you earn them.</p>
      <button type="button" class="yr-link yr-rise" data-open="${esc(s.path)}">Open the scene →</button>` }
  }

  function characters(r) {
    if (!r.topCharacters.length) return null
    const items = r.topCharacters.map(c => ({ name: esc(c.name), value: esc(plural(c.count, 'mention')) }))
    return { theme: 'berry', html: `
      <div class="yr-kicker">Your top characters</div>
      <h2 class="yr-title yr-rise">${esc(r.topCharacters[0].name)}</h2>
      <p class="yr-sub yr-rise">Named ${plural(r.topCharacters[0].count, 'time')} in this year’s pages.</p>
      ${r.topCharacters.length > 1 ? rankList(items) : ''}` }
  }

  function topWords(r) {
    if (r.topWords.length < 3) return null
    const items = r.topWords.map(w => ({ name: `“${esc(w.word)}”`, value: esc(fmt(w.count)) }))
    return { theme: 'ocean', html: `
      <div class="yr-kicker">Words you couldn’t put down</div>
      <h2 class="yr-title yr-rise">“${esc(r.topWords[0].word)}”</h2>
      ${rankList(items)}
      ${r.dialogueShare !== null ? `<p class="yr-sub yr-rise">${r.dialogueShare}% of it was dialogue.</p>` : ''}` }
  }

  function cuts(r) {
    const t = r.totals
    if (t.cut < 200) return null
    return { theme: 'steel', html: `
      <div class="yr-kicker">Kill your darlings</div>
      <div class="yr-giant">${count(t.cut)}</div>
      <div class="yr-unit">words cut</div>
      <p class="yr-lead yr-rise">${t.cutShare}% of your novel writing this year was taking things out.</p>
      <p class="yr-sub yr-rise">The book is better for every one of them.</p>` }
  }

  function time(r) {
    const t = r.totals
    if (t.focusSeconds < 3600) return null
    return { theme: 'amber', html: `
      <div class="yr-kicker">Time at the desk</div>
      <div class="yr-giant">${count(Math.round(t.focusSeconds / 3600))}</div>
      <div class="yr-unit">hours of focused writing</div>
      ${t.wordsPerHour ? `<p class="yr-lead yr-rise">About ${plural(t.wordsPerHour, 'word')} an hour.</p>` : ''}` }
  }

  function journal(r) {
    const j = r.journal
    if (!j) return null
    const mood = j.moods[0]
    const tags = j.tags.slice(0, 5).map(t => `<span class="yr-tag">#${esc(t.tag)}</span>`).join('')
    return { theme: 'peach', html: `
      <div class="yr-kicker">Dear diary</div>
      <div class="yr-giant">${count(j.entries)}</div>
      <div class="yr-unit">journal ${j.entries === 1 ? 'entry' : 'entries'} · ${esc(plural(j.words, 'word'))}</div>
      ${mood ? `<p class="yr-lead yr-rise">Your most-felt mood: <b>${esc(mood.mood)}</b> (${plural(mood.count, 'entry', 'entries')}).</p>` : ''}
      ${tags ? `<div class="yr-tags yr-rise">${tags}</div>` : ''}
      ${j.longestStreak && j.longestStreak.days >= 2 ? `<p class="yr-sub yr-rise">Longest run: ${plural(j.longestStreak.days, 'day')} in a row.</p>` : ''}` }
  }

  function badges(r) {
    if (!r.achievements.length) return null
    const shown = r.achievements.slice(-8).reverse()
    return { theme: 'gold', html: `
      <div class="yr-kicker">Badges earned</div>
      <div class="yr-giant">${count(r.achievements.length)}</div>
      <div class="yr-badges">${shown.map((b, i) => `
        <div class="yr-badge" data-i="${i}" title="${esc(b.desc || '')}">
          <span class="yr-badge-icon" aria-hidden="true">${esc(b.icon)}</span>
          <span class="yr-badge-name">${esc(b.name)}</span>
        </div>`).join('')}</div>` }
  }

  function persona(r) {
    const p = r.persona
    if (!p) return null
    return { theme: 'aurora', html: `
      <div class="yr-kicker">Your writer type for ${r.year}</div>
      <div class="yr-emoji yr-pop" aria-hidden="true">${esc(p.icon)}</div>
      <h2 class="yr-title yr-rise">${esc(p.title)}</h2>
      <p class="yr-lead yr-rise">${esc(p.blurb)}</p>` }
  }

  function summary(r) {
    if (!r.hasData) return null
    const t = r.totals
    const cells = [
      ['Words', fmt(t.written)],
      ['Writing days', fmt(t.writingDays)],
      r.streak ? ['Longest streak', plural(r.streak.days, 'day')] : null,
      r.bestMonth ? ['Top month', r.bestMonth.label] : null,
      r.novels[0] ? ['Top novel', r.novels[0].title] : null,
      r.topWords[0] ? ['Top word', `“${r.topWords[0].word}”`] : null,
      r.topCharacters[0] ? ['Top character', r.topCharacters[0].name] : null,
      t.focusSeconds >= 3600 ? ['Focused time', hours(t.focusSeconds)] : null,
      r.journal ? ['Journal entries', fmt(r.journal.entries)] : null,
    ].filter(Boolean).slice(0, 8)
    return { theme: 'ink', summary: true, html: `
      <div class="yr-kicker">Quill · ${r.year}${r.partial ? ' so far' : ''}</div>
      ${r.persona ? `<h2 class="yr-title yr-rise">${esc(r.persona.icon)} ${esc(r.persona.title)}</h2>` : ''}
      <dl class="yr-grid">${cells.map(([k, v], i) => `
        <div class="yr-cell" data-i="${i}"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      <div class="yr-actions">
        <button type="button" class="yr-btn" data-act="copy">Copy summary</button>
        <button type="button" class="yr-btn" data-act="replay">↺ Watch again</button>
      </div>` }
  }

  function summaryText(r) {
    const t = r.totals
    return [
      `My ${r.year} in Quill${r.partial ? ' (so far)' : ''}`,
      r.persona ? `${r.persona.icon} ${r.persona.title}` : '',
      `✍️ ${fmt(t.written)} words${t.books ? ` (${t.books.times >= 1.1 ? `${t.books.times}× ` : ''}${t.books.title})` : ''}`,
      `📅 ${plural(t.writingDays, 'writing day')}${r.streak ? `, longest streak ${plural(r.streak.days, 'day')}` : ''}`,
      r.bestMonth ? `🏆 Best month: ${r.bestMonth.label}` : '',
      r.bestDay ? `🔥 Biggest day: ${plural(r.bestDay.words, 'word')}` : '',
      r.topWords[0] ? `🔁 Top word: “${r.topWords[0].word}”` : '',
      t.cut >= 200 ? `🔪 ${fmt(t.cut)} words cut` : '',
    ].filter(Boolean).join('\n')
  }

  function buildSlides(r, years) {
    const first = intro(r, years)
    if (!r.hasData) return [first]
    return [first, totalWords(r), showedUp(r), months(r), bestDay(r), clock(r), time(r), novels(r),
      onRepeat(r), characters(r), topWords(r), cuts(r), journal(r), badges(r), persona(r), summary(r)].filter(Boolean)
  }

  // ── The player ────────────────────────────────────────────────────────────

  let overlay = null
  let state = null

  async function open(year) {
    const result = await window.quill.getYearReview?.(year).catch(() => null)
    if (!result?.ok || !result.review) return false
    close()
    const r = result.review
    const slides = buildSlides(r, result.years || [r.year])
    overlay = document.createElement('div')
    overlay.className = 'yr-overlay'
    overlay.setAttribute('role', 'dialog')
    overlay.setAttribute('aria-modal', 'true')
    overlay.setAttribute('aria-label', `${r.year} Year in Review`)
    overlay.innerHTML = `
      <div class="yr-stage" tabindex="0" aria-roledescription="slideshow">
        <div class="yr-progress" aria-hidden="true">${slides.map(() => '<span><i></i></span>').join('')}</div>
        <div class="yr-top">
          <button type="button" class="yr-icon" data-act="pause" aria-label="Pause">❚❚</button>
          <button type="button" class="yr-icon" data-act="close" aria-label="Close">✕</button>
        </div>
        <div class="yr-slides">${slides.map((s, i) => `
          <section class="yr-slide yr-theme-${s.theme}" data-i="${i}" aria-hidden="true">
            <div class="yr-blob a"></div><div class="yr-blob b"></div>
            <div class="yr-body">${s.html}</div>
          </section>`).join('')}</div>
        <div class="yr-live" aria-live="polite"></div>
      </div>`
    document.body.appendChild(overlay)
    state = { r, slides, index: -1, paused: reducedMotion(), timer: null, started: 0, elapsed: 0 }
    wire()
    // Reduced motion starts paused: say so on the button.
    if (state.paused) setPaused(true)
    go(0)
    overlay.querySelector('.yr-stage').focus({ preventScroll: true })
    return true
  }

  function close() {
    if (state?.timer) clearTimeout(state.timer)
    if (state?.raf) cancelAnimationFrame(state.raf)
    document.removeEventListener('keydown', onKey, true)
    overlay?.remove()
    overlay = null
    state = null
  }

  function onKey(e) {
    if (!overlay) return
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close() }
    else if (e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); go(state.index + 1) }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); go(state.index - 1) }
    else if (e.key === ' ' && !e.target.closest?.('button')) { e.preventDefault(); e.stopPropagation(); setPaused(!state.paused) }
  }

  function wire() {
    document.addEventListener('keydown', onKey, true)
    const stage = overlay.querySelector('.yr-stage')
    const control = target => target.closest('button, a, input, [data-act], [data-year], [data-open]')
    stage.addEventListener('click', e => {
      const hit = control(e.target)
      if (!hit) {
        // A tap that ended a hold doesn't also turn the page.
        if (state.heldLong) { state.heldLong = false; return }
        const box = stage.getBoundingClientRect()
        go(state.index + (e.clientX - box.left < box.width / 3 ? -1 : 1))
        return
      }
      const act = hit.dataset.act
      if (act === 'close') close()
      else if (act === 'pause') setPaused(!state.paused)
      else if (act === 'replay') go(1)
      else if (act === 'copy') copy(hit)
      else if (hit.dataset.year && Number(hit.dataset.year) !== state.r.year) open(Number(hit.dataset.year))
      else if (hit.dataset.open) { const rel = hit.dataset.open; close(); App.openFile?.(rel) }
    })
    overlay.addEventListener('click', e => { if (e.target === overlay) close() })
    // Holding the card pauses it, the way a story player does.
    let holdTimer = null, held = false
    stage.addEventListener('pointerdown', e => {
      if (control(e.target) || state.paused) return
      held = true
      hold(true)
      holdTimer = setTimeout(() => { if (state) state.heldLong = true }, 350)
    })
    const release = () => {
      clearTimeout(holdTimer)
      if (held) { held = false; hold(false) }
    }
    stage.addEventListener('pointerup', release)
    stage.addEventListener('pointercancel', release)
    stage.addEventListener('pointerleave', release)
  }

  async function copy(btn) {
    try {
      await navigator.clipboard.writeText(summaryText(state.r))
      btn.textContent = 'Copied ✓'
    } catch { btn.textContent = 'Couldn’t copy' }
    setTimeout(() => { if (btn.isConnected) btn.textContent = 'Copy summary' }, 1800)
  }

  function setPaused(paused) {
    if (!state) return
    state.paused = paused
    const btn = overlay.querySelector('[data-act="pause"]')
    btn.textContent = paused ? '▶' : '❚❚'
    btn.setAttribute('aria-label', paused ? 'Play' : 'Pause')
    overlay.classList.toggle('paused', paused)
    hold(paused)
  }

  // Stop or restart the clock on the current slide without losing its place.
  function hold(stop) {
    if (!state) return
    const bar = overlay.querySelectorAll('.yr-progress i')[state.index]
    if (stop) {
      if (state.timer) { clearTimeout(state.timer); state.timer = null; state.elapsed += performance.now() - state.started }
      if (bar) { bar.style.setProperty('--done', `${Math.min(1, state.elapsed / SLIDE_MS)}`); bar.classList.remove('run') }
    } else if (!state.paused) schedule()
  }

  function schedule() {
    if (state.timer) clearTimeout(state.timer)
    state.timer = null
    if (state.paused || state.index >= state.slides.length - 1 || !state.r.hasData) return
    const left = Math.max(0, SLIDE_MS - state.elapsed)
    const bar = overlay.querySelectorAll('.yr-progress i')[state.index]
    if (bar) {
      bar.style.setProperty('--done', `${state.elapsed / SLIDE_MS}`)
      bar.style.setProperty('--left', `${left}ms`)
      bar.classList.remove('run')
      void bar.offsetWidth
      bar.classList.add('run')
    }
    state.started = performance.now()
    state.timer = setTimeout(() => go(state.index + 1), left)
  }

  function go(index) {
    if (!state) return
    if (index < 0) index = 0
    if (index >= state.slides.length) { close(); return }
    const sections = overlay.querySelectorAll('.yr-slide')
    const bars = overlay.querySelectorAll('.yr-progress i')
    state.index = index
    state.elapsed = 0
    sections.forEach((section, i) => {
      section.classList.toggle('on', i === index)
      section.classList.toggle('past', i < index)
      section.setAttribute('aria-hidden', String(i !== index))
    })
    bars.forEach((bar, i) => {
      bar.classList.remove('run')
      bar.style.setProperty('--done', i < index ? '1' : '0')
    })
    overlay.className = `yr-overlay yr-at-${state.slides[index].theme}${state.paused ? ' paused' : ''}`
    const live = overlay.querySelector('.yr-live')
    if (live) live.textContent = sections[index].querySelector('.yr-body').innerText.replace(/\s+/g, ' ').trim()
    animate(sections[index])
    schedule()
  }

  // Count numbers up and grow bars, clock ticks and ranks into place on the slide just shown.
  function animate(section) {
    const still = reducedMotion()
    section.querySelectorAll('.yr-bar-fill').forEach(el => {
      el.style.setProperty('--h', still ? `${el.dataset.h}%` : '0%')
      el.style.setProperty('--delay', `${Number(el.dataset.i) * 45}ms`)
    })
    section.querySelectorAll('.yr-tick').forEach(el => {
      el.style.setProperty('--angle', `${el.dataset.angle}deg`)
      el.style.setProperty('--len', still ? `${el.dataset.len}%` : '0%')
    })
    section.querySelectorAll('[data-i]').forEach(el => el.style.setProperty('--i', el.dataset.i))
    if (still) return
    requestAnimationFrame(() => requestAnimationFrame(() => {
      section.querySelectorAll('.yr-bar-fill').forEach(el => el.style.setProperty('--h', `${el.dataset.h}%`))
      section.querySelectorAll('.yr-tick').forEach(el => el.style.setProperty('--len', `${el.dataset.len}%`))
    }))
    const counters = [...section.querySelectorAll('.yr-count')]
    if (!counters.length) return
    const begin = performance.now()
    const DURATION = 1400
    const ease = x => 1 - Math.pow(1 - x, 3)
    const step = now => {
      if (!state || !section.classList.contains('on')) return
      const p = Math.min(1, (now - begin) / DURATION)
      for (const el of counters) el.textContent = fmt(Number(el.dataset.to) * ease(p)) + (el.dataset.suffix || '')
      if (p < 1) state.raf = requestAnimationFrame(step)
    }
    state.raf = requestAnimationFrame(step)
  }

  return { open, close, summaryText, buildSlides }
})()

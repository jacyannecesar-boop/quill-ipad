/* words.js — one definition of what counts as a word, shared by main and renderer.
 *
 * Stubs are bracketed placeholders the writer parks in the draft — `[they look at the
 * footage]` — so they must never inflate a word count, a sprint delta or a scene goal.
 * They are ordinary text in the file: `[` and `]` are neither escapable in parse.mjs nor
 * escaped by serialize.mjs, so a stub round-trips byte-for-byte with no sidecar to lose.
 *
 * Loaded as a plain script in the renderer (window.QuillWords) and required by main.js.
 */
;(function (root, factory) {
  const api = factory()
  if (typeof module !== 'undefined' && module.exports) module.exports = api
  else root.QuillWords = api
})(typeof self !== 'undefined' ? self : globalThis, function () {
  // No `[` or newline inside: an unclosed bracket must not swallow the rest of the scene,
  // and `[a [b]` is one stub — `[b]` — not a stub that starts at the abandoned `[a`.
  const STUB_PATTERN = '\\[[^\\[\\]\\n]*\\]'

  function stubRegExp() { return new RegExp(STUB_PATTERN, 'g') }

  function stripStubs(text) { return String(text || '').replace(stubRegExp(), ' ') }

  // Stubs out of Markdown meant for a reader (exports): unlike stripStubs, which only has to
  // keep words apart for counting, this leaves the prose as if the stub had never been typed.
  // The space before a stub goes when punctuation or the line's end follows it, and a line
  // left with nothing but its Markdown marker (`> `, `- `, `1. `) goes entirely.
  function removeStubs(md) {
    const stub = new RegExp(`([ \\t]*)${STUB_PATTERN}([ \\t]*)`, 'g')
    const lines = String(md || '').split('\n').map(line => {
      if (!stubRegExp().test(line)) return line
      const out = line.replace(stub, (m, before, after, off, str) => {
        const rest = str.slice(off + m.length)
        if (!str.slice(0, off).trim()) return ''
        if (!rest || /^[.,;:!?…)\]”’"'—–-]/.test(rest)) return ''
        return before || after ? ' ' : ''
      }).replace(/[ \t]+$/, '')
      return /^\s*(?:>\s*)*(?:[-*+]|\d+[.)])?\s*$/.test(out) ? null : out
    })
    return lines.filter(line => line !== null).join('\n').replace(/\n{3,}/g, '\n\n')
  }

  // Splits on whitespace and em dashes, so `anything—an` is two words whichever dash style
  // the writer uses, and drops tokens with no letter or digit, so a spaced ` — ` or a lone
  // `…` is not a word.
  const WORD_BREAK = /[\s\u2014\u2E3A\u2E3B]+/

  function countWords(text) {
    return String(text || '').split(WORD_BREAK)
      .filter(token => /[\p{L}\p{N}]/u.test(token)).length
  }

  // The words countWords counts, lowercased and without punctuation, so comparing two drafts
  // does not see `said.` → `said,` as a cut.
  function wordTokens(text) {
    return String(text || '').split(WORD_BREAK)
      .filter(token => /[\p{L}\p{N}]/u.test(token))
      .map(token => token.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''))
  }

  // Myers' edit distance between two token lists, or null once it passes `limit`.
  function editDistance(a, b, limit) {
    const n = a.length, m = b.length, max = Math.min(n + m, limit)
    const offset = max + 1
    const v = new Int32Array(2 * max + 3)
    for (let d = 0; d <= max; d++) {
      for (let k = -d; k <= d; k += 2) {
        let x = k === -d || (k !== d && v[offset + k - 1] < v[offset + k + 1])
          ? v[offset + k + 1] : v[offset + k - 1] + 1
        let y = x - k
        while (x < n && y < m && a[x] === b[y]) { x++; y++ }
        v[offset + k] = x
        if (x >= n && y >= m) return d
      }
    }
    return null
  }

  // Words removed from and added to a draft, by a word-level diff. Deleting a word and typing
  // it back is neither; `written - cut` always equals the change in countWords. A rewrite too
  // large to diff within `limit` edits counts its changed middle by word frequency instead,
  // which can only understate a cut.
  function diffWords(before, after, limit = 1000) {
    const a = wordTokens(before), b = wordTokens(after)
    let start = 0
    while (start < a.length && start < b.length && a[start] === b[start]) start++
    let endA = a.length, endB = b.length
    while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) { endA--; endB-- }
    const midA = a.slice(start, endA), midB = b.slice(start, endB)
    const edits = editDistance(midA, midB, limit)
    let kept
    if (edits !== null) kept = (midA.length + midB.length - edits) / 2
    else {
      const counts = new Map()
      for (const word of midA) counts.set(word, (counts.get(word) || 0) + 1)
      kept = 0
      for (const word of midB) if (counts.get(word) > 0) { counts.set(word, counts.get(word) - 1); kept++ }
    }
    return { cut:midA.length - kept, written:midB.length - kept }
  }

  // ── Moved text ──────────────────────────────────────────────────────────────
  // A passage of at least MOVE_MIN_WORDS that leaves one place and turns up in another was
  // moved, not cut and written again. Anything shorter can match by coincidence.
  const MOVE_MIN_WORDS = 6
  const runKey = (tokens, at) => tokens.slice(at, at + MOVE_MIN_WORDS).join(' ')

  // Pairs up the runs `a` and `b` share, longest first at each point in `a`, using each word of
  // `b` once (`used`, which callers may carry over). A null token never matches: it is a gap.
  function sharedRuns(a, b, used = new Uint8Array(b.length)) {
    const starts = new Map()
    for (let j = 0; j + MOVE_MIN_WORDS <= b.length; j++) {
      const key = runKey(b, j)
      if (starts.has(key)) starts.get(key).push(j); else starts.set(key, [j])
    }
    const runs = []
    for (let i = 0; i + MOVE_MIN_WORDS <= a.length;) {
      let best = null
      for (const j of starts.get(runKey(a, i)) || []) {
        let size = 0
        while (i + size < a.length && j + size < b.length && a[i + size] !== null
          && a[i + size] === b[j + size] && !used[j + size]) size++
        if (size >= MOVE_MIN_WORDS && (!best || size > best.size)) best = { a:i, b:j, size }
      }
      if (!best) { i++; continue }
      used.fill(1, best.b, best.b + best.size)
      runs.push(best)
      i += best.size
    }
    return runs
  }

  // How many of the words cut from these drafts were only moved, within a scene or from one to
  // another. Each draft is { before, after, cut }, `cut` being what diffWords found.
  function movedWords(drafts) {
    let moved = 0
    const gained = []
    const sources = []
    for (const { before, after, cut } of drafts) {
      const a = wordTokens(before), b = wordTokens(after)
      let start = 0
      while (start < a.length && start < b.length && a[start] === b[start]) start++
      let endA = a.length, endB = b.length
      while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) { endA--; endB-- }
      const midA = a.slice(start, endA), midB = b.slice(start, endB)
      const runs = sharedRuns(midA, midB)
      // The heaviest set of runs still in their old order stayed put; the rest changed places.
      let stayed = 0
      const upTo = []
      runs.forEach((run, i) => {
        let before = 0
        for (let j = 0; j < i; j++) if (runs[j].b < run.b && upTo[j] > before) before = upTo[j]
        upTo[i] = before + run.size
        stayed = Math.max(stayed, upTo[i])
      })
      const within = Math.min(cut, runs.reduce((sum, run) => sum + run.size, 0) - stayed)
      moved += within
      for (const run of runs) { midA.fill(null, run.a, run.a + run.size); midB.fill(null, run.b, run.b + run.size) }
      if (cut > within) sources.push({ lost:midA, room:cut - within })
      for (const word of midB) gained.push(word)
      gained.push(null)
    }
    const used = new Uint8Array(gained.length)
    for (const { lost, room } of sources) {
      moved += Math.min(room, sharedRuns(lost, gained, used).reduce((sum, run) => sum + run.size, 0))
    }
    return moved
  }

  // Counts prose in plain text — an innerText read, or a Markdown body already stripped of
  // its delimiters. Stubs are removed first.
  function countPlain(text) {
    return countWords(stripStubs(stripRevisionNotes(stripInsetFences(text))))
  }

  // ── Revision notes ──────────────────────────────────────────────────────────
  // A revision note is a writer's reminder parked in the scene, rendered as a callout in the
  // editor and never part of the prose. On disk it is one line (FORMAT.md, "Revision notes"):
  //   <!-- quill:revise rv_7f3a2c | Kit should be more mischievous here -->
  // The note's text is plain. `\` and `<` are backslash-escaped, `-->` is written `--\>` so
  // it cannot close the comment early, and a newline is written `<br>` so a note never spans
  // two lines. Scope and the archive live in the novel's .revisions.json, keyed by id.
  const NOTE_LINE = /^[ \t]*<!--\s*quill:revise\s+(rv_[A-Za-z0-9]+)\s*\|\s?(.*?)\s*-->[ \t\r]*$/
  const NOTE_LINES = new RegExp(NOTE_LINE.source, 'gm')

  function encodeNoteText(text) {
    return String(text || '')
      .replace(/\r\n?/g, '\n')
      .replace(/\\/g, '\\\\')
      .replace(/</g, '\\<')
      .replace(/-->/g, '--\\>')
      .replace(/\n/g, '<br>')
      .trim()
  }

  function decodeNoteText(raw) {
    let out = ''
    const s = String(raw || '')
    for (let i = 0; i < s.length;) {
      if (s[i] === '\\' && i + 1 < s.length) { out += s[i + 1]; i += 2; continue }
      if (s.startsWith('<br>', i)) { out += '\n'; i += 4; continue }
      out += s[i++]
    }
    return out
  }

  function noteLine(id, text) {
    return '<!-- quill:revise ' + id + ' | ' + encodeNoteText(text) + ' -->'
  }

  function parseNoteLine(line) {
    const m = NOTE_LINE.exec(String(line || ''))
    return m ? { id: m[1], text: decodeNoteText(m[2]) } : null
  }

  // Every note in a Markdown body, in order, with the 0-based line it sits on.
  function findNotes(body) {
    const notes = []
    String(body || '').split(/\r?\n/).forEach((line, index) => {
      const note = parseNoteLine(line)
      if (note) notes.push({ ...note, line: index })
    })
    return notes
  }

  function stripRevisionNotes(text) { return String(text || '').replace(NOTE_LINES, '') }

  // ── Insets ──────────────────────────────────────────────────────────────────
  // An inset sets a stretch of paragraphs apart as a document inside the story — a news
  // article, a letter (`document`) — or a run of text messages (`message`). On disk the
  // paragraphs are ordinary lines between two fence lines (FORMAT.md, "Insets"):
  //   <!-- quill:inset document -->
  //   …paragraphs…
  //   <!-- quill:/inset -->
  // The fences are structure, not prose, so they never count as words.
  const INSET_KINDS = ['document', 'message']
  const INSET_OPEN = /^[ \t]*<!--\s*quill:inset\s+([a-z]+)\s*-->[ \t\r]*$/
  const INSET_CLOSE = /^[ \t]*<!--\s*quill:\/inset\s*-->[ \t\r]*$/
  const INSET_FENCES = /^[ \t]*<!--\s*quill:(?:inset\s+[a-z]+|\/inset)\s*-->[ \t\r]*$/gm

  function insetKind(kind) { return INSET_KINDS.includes(kind) ? kind : 'document' }
  function insetOpenLine(kind) { return '<!-- quill:inset ' + insetKind(kind) + ' -->' }
  function insetCloseLine() { return '<!-- quill:/inset -->' }
  // 'open' with the kind, 'close', or null for any other line.
  function parseInsetFence(line) {
    const s = String(line || '')
    const m = INSET_OPEN.exec(s)
    if (m) return { fence: 'open', kind: insetKind(m[1]) }
    return INSET_CLOSE.test(s) ? { fence: 'close' } : null
  }
  function stripInsetFences(text) { return String(text || '').replace(INSET_FENCES, '') }

  function mintNoteId() {
    let hex = ''
    const c = typeof crypto !== 'undefined' && crypto.getRandomValues ? crypto : null
    if (c) for (const b of c.getRandomValues(new Uint8Array(4))) hex += b.toString(16).padStart(2, '0')
    else for (let i = 0; i < 8; i++) hex += Math.floor(Math.random() * 16).toString(16)
    return 'rv_' + hex
  }

  return {
    STUB_PATTERN, stubRegExp, stripStubs, removeStubs, countWords, countPlain, wordTokens, diffWords, movedWords,
    NOTE_LINE, encodeNoteText, decodeNoteText, noteLine, parseNoteLine, findNotes,
    stripRevisionNotes, mintNoteId,
    INSET_KINDS, insetOpenLine, insetCloseLine, parseInsetFence, stripInsetFences,
  }
})

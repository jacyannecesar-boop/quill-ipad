/* idea-board.js — how the Ideas section sorts an idea: which column a card belongs in, what the
 * idea is still missing, what a caught line probably is, and what a novel started from it takes along.
 *
 * A card is a fragment on the idea: { id, type, body (HTML), name?, image?, color?, section? }.
 * `section` is set once the writer has placed it; without one the card's type decides, so ideas
 * from before the Board open sorted. '' means "To sort". A loose bit is the same record, kept in
 * .ideas/bits.json until it goes to a book.
 *
 * Pure: shared by the renderer (window.QuillIdeaBoard) and the tests.
 */
;(function (root, factory) {
  const api = factory()
  if (typeof module !== 'undefined' && module.exports) module.exports = api
  else root.QuillIdeaBoard = api
})(typeof self !== 'undefined' ? self : globalThis, function () {
  // Section ids are saved on cards: never rename one.
  const COLUMNS = [
    { id: 'people', label: 'People', ask: 'Who won’t leave you alone?', add: 'character' },
    { id: 'relationship', label: 'Relationship', ask: 'What pulls them together, and what keeps them apart?', add: 'note' },
    { id: 'conflict', label: 'Conflict', ask: 'What does someone here stand to lose?', add: 'conflict' },
    { id: 'world', label: 'World', ask: 'Where are we, and what’s strange about it?', add: 'location' },
    { id: 'scenes', label: 'Scenes & lines', ask: 'Which moment can you already see?', add: 'scene' },
    { id: 'ending', label: 'Ending', ask: 'What will be different on the last page?', add: 'note' },
  ]
  const MOOD = { id: 'mood', label: 'Mood', ask: 'What does it feel like? Add a picture, a song or a smell.', add: 'vibe' }
  const PARTS = [...COLUMNS, MOOD]
  const PREMISE_ASK = 'What’s the story, in a sentence or two?'

  // Card types are saved too. `tone ref`, `theme` and `symbol` are from the first Ideas page.
  const KINDS = {
    dialogue: { label: 'Line', color: 'sand', section: 'scenes' },
    character: { label: 'Character', color: 'blue', section: 'people' },
    location: { label: 'Place', color: 'aqua', section: 'world' },
    scene: { label: 'Scene', color: 'peach', section: 'scenes' },
    conflict: { label: 'Conflict', color: 'coral', section: 'conflict' },
    'what if': { label: 'What if', color: 'lavender', section: '' },
    title: { label: 'Title', color: 'pink', section: '' },
    vibe: { label: 'Mood', color: 'lavender', section: 'mood' },
    worldbuilding: { label: 'World', color: 'aqua', section: 'world' },
    theme: { label: 'Theme', color: 'pink', section: 'mood' },
    symbol: { label: 'Symbol', color: 'yellow', section: 'mood' },
    'tone ref': { label: 'Tone', color: 'blue', section: 'mood' },
    image: { label: 'Picture', color: 'sand', section: 'mood' },
    note: { label: 'Note', color: 'yellow', section: '' },
  }
  // What the catch box offers, in its order.
  const CATCH_KINDS = ['dialogue', 'character', 'location', 'scene', 'conflict', 'what if', 'title', 'vibe', 'note']

  const kindOf = card => KINDS[card?.type] || KINDS.note
  const isPart = id => PARTS.some(part => part.id === id)
  const partLabel = id => PARTS.find(part => part.id === id)?.label || 'To sort'

  function sectionOf(card) {
    if (card?.section === '' || isPart(card?.section)) return card.section
    return kindOf(card).section
  }

  const cardsOf = idea => (Array.isArray(idea?.fragments) ? idea.fragments : []).filter(card => card && typeof card === 'object')
  const cardsIn = (idea, section) => cardsOf(idea).filter(card => sectionOf(card) === section)

  /** The parts this idea uses: Relationship can be hidden, unless something is in it. */
  function partsFor(idea) {
    const hidden = idea?.hideRelationship && !cardsIn(idea, 'relationship').length
    return PARTS.filter(part => !(hidden && part.id === 'relationship'))
  }

  /** The card's checklist: premise first, then each part, with whether anything is there. */
  function checklist(idea) {
    return [{ id: 'premise', label: 'Premise', done: Boolean(String(idea?.premise || '').trim()) },
      ...partsFor(idea).map(({ id, label }) => ({ id, label, done: cardsIn(idea, id).length > 0 }))]
  }
  const progress = idea => checklist(idea).filter(part => part.done).length

  /** One question, about the first part that's empty. '' once every part has something. */
  function nextQuestion(idea) {
    const missing = checklist(idea).find(part => !part.done)
    if (!missing) return ''
    return missing.id === 'premise' ? PREMISE_ASK : PARTS.find(part => part.id === missing.id).ask
  }

  /** Where an idea is listed. The stored statuses predate the redesign and stay as they were. */
  const groupOf = idea => (idea?.novel ? 'novel' : idea?.status === 'shelved' ? 'resting' : 'active')

  const SMALL_WORDS = new Set('a an and as at but by for from in into of on or the to with who'.split(' '))
  /** What a caught line most likely is. Only guesses it can make from the words themselves. */
  function guessKind(value) {
    const text = String(value || '').trim()
    if (/^[“"„«]/.test(text) || /^[‘'].+[’'][.!?]?$/.test(text)) return 'dialogue'
    if (/^what if\b/i.test(text)) return 'what if'
    const words = text.split(/\s+/)
    const capitals = words.filter(word => /^\p{Lu}/u.test(word)).length
    if (words.length <= 7 && capitals >= 2 && /^\p{Lu}/u.test(text) && !/[.?!,:;]$/.test(text)
      && words.every(word => /^\p{Lu}|^\d/u.test(word) || SMALL_WORDS.has(word))) return 'title'
    return 'note'
  }

  const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '\'', nbsp: ' ' }
  /** Card and notes HTML as plain text, keeping its line breaks. */
  function plainText(html) {
    return String(html || '')
      .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '')
      .replace(/<br\s*\/?>\s*(?=<\/(?:p|div|li|h\d|blockquote)>)/gi, '')
      .replace(/<br\s*\/?>|<\/(?:p|div|li|h\d|blockquote)>/gi, '\n')
      .replace(/([^\n>])<(?:div|p|ul|ol|h\d|blockquote)\b[^>]*>/gi, '$1\n')
      .replace(/<\/?[a-z][^>]*>/gi, '')
      .replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (whole, dec, hex, name) => {
        const code = dec ? Number(dec) : hex ? parseInt(hex, 16) : 0
        if (code) return code <= 0x10ffff ? String.fromCodePoint(code) : whole
        return ENTITIES[String(name || '').toLowerCase()] ?? whole
      })
      .replace(/\u00a0/g, ' ').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
  }

  /** A short name taken from the start of some text, for a card or idea that has none. */
  function nameFrom(text, fallback = 'Untitled') {
    const first = String(text || '').trim().split('\n')[0].trim()
    if (!first) return fallback
    const lead = first.split(/\s*[:—–]\s+|\s+-\s+|,\s|[.?!](?:\s|$)/)[0].trim()
    if (lead && lead.split(/\s+/).length <= 5 && lead.length <= 48) return lead.replace(/^[“"‘']+|[”"’']+$/g, '') || fallback
    const words = first.split(/\s+/)
    return words.length > 6 ? `${words.slice(0, 6).join(' ').slice(0, 60)}…` : first.slice(0, 60)
  }

  const isEmpty = card => !card.image && !String(card.name || '').trim() && !plainText(card.body)

  // ── Starting the novel ──────────────────────────────────────
  // Scraps hold 20,000 characters each, so long notes become more than one.
  const SCRAP_MAX = 19000
  function pieces(text) {
    const out = []
    let rest = text
    while (rest.length > SCRAP_MAX) {
      const at = Math.max(rest.lastIndexOf('\n', SCRAP_MAX), rest.lastIndexOf(' ', SCRAP_MAX))
      const cut = at > 0 ? at : SCRAP_MAX
      out.push(rest.slice(0, cut).trim())
      rest = rest.slice(cut).trim()
    }
    if (rest) out.push(rest)
    return out
  }

  const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

  /** What can come along, as rows to tick. Only rows with something in them. */
  function novelRows(idea) {
    const cards = cardsOf(idea).filter(card => !isEmpty(card))
    const words = section => cards.filter(card => !card.image && sectionOf(card) === section)
    const lines = words('scenes').filter(card => card.type !== 'scene').length
    const scenes = words('scenes').length - lines
    const about = ['relationship', 'conflict', 'ending'].filter(id => words(id).length)
    const pictures = cards.filter(card => card.image).length
    const loose = words('').length, mood = words('mood').length, notes = Boolean(plainText(idea?.scratchpad))
    const left = [notes ? 'notes' : '', mood ? 'mood' : '', loose ? `${loose} to sort` : ''].filter(Boolean)
    const list = items => { const text = items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${items.at(-1)}` : items[0]; return text.replace(/^./, c => c.toUpperCase()) }
    return [
      String(idea?.premise || '').trim() && { id: 'premise', label: 'Premise', to: 'Logline on the Overview' },
      words('people').length && { id: 'people', label: count(words('people').length, 'character'), to: 'Characters' },
      words('world').length && { id: 'world', label: `World (${words('world').length})`, to: 'World Bible' },
      scenes && { id: 'scenes', label: count(scenes, 'scene'), to: 'Unsorted, as scene ideas' },
      lines && { id: 'lines', label: count(lines, 'line'), to: 'Scraps' },
      about.length && { id: 'about', label: list(about), to: 'Scraps, pinned' },
      pictures && { id: 'pictures', label: count(pictures, 'picture'), to: 'Concept Art' },
      left.length && { id: 'notes', label: list(left), to: 'Scraps, pinned' },
    ].filter(Boolean)
  }

  /** What the novel is made from, for hatch-idea-commit. `picks` is the ticked row ids. */
  function carry(idea, picks) {
    const take = new Set(picks)
    const out = { logline: '', characters: [], wbCards: [], scenes: [], scraps: [], pictures: [] }
    const scrap = (text, note, extra = {}) => pieces(text).forEach(part => out.scraps.push({ text: part, note, color: 'yellow', kept: true, ...extra }))
    const named = (card, text) => [String(card.name || '').trim(), text].filter(Boolean).join('\n')

    if (take.has('premise')) out.logline = String(idea?.premise || '').trim()
    if (take.has('notes') && plainText(idea?.scratchpad)) scrap(plainText(idea.scratchpad), 'Notes from the idea')
    for (const card of cardsOf(idea)) {
      if (isEmpty(card)) continue
      const text = plainText(card.body), section = sectionOf(card), kind = kindOf(card)
      if (card.image) {
        if (take.has('pictures')) out.pictures.push({ file: card.image, caption: text })
      } else if (section === 'people') {
        if (take.has('people')) out.characters.push({ name: String(card.name || '').trim() || nameFrom(text), desc: text })
      } else if (section === 'world') {
        if (take.has('world')) out.wbCards.push({ section: card.type === 'worldbuilding' ? 'History & Lore' : 'Locations',
          name: String(card.name || '').trim() || nameFrom(text), body: text })
      } else if (section === 'scenes' && card.type === 'scene') {
        if (take.has('scenes')) out.scenes.push({ title: String(card.name || '').trim() || nameFrom(text), text: named(card, text) })
      } else if (section === 'scenes') {
        if (take.has('lines')) scrap(named(card, text), '', { color: 'sand', kept: false })
      } else if (section === 'mood' || section === '') {
        if (take.has('notes')) scrap(named(card, text), section ? 'Mood, from the idea' : `${kind.label}, from the idea`, { color: kind.color })
      } else if (take.has('about')) {
        scrap(named(card, text), `${partLabel(section)}, from the idea`, { color: { relationship: 'pink', conflict: 'coral', ending: 'lavender' }[section] })
      }
    }
    return out
  }

  return { COLUMNS, MOOD, PARTS, KINDS, CATCH_KINDS, PREMISE_ASK, kindOf, partLabel, sectionOf, cardsOf, cardsIn, partsFor, checklist,
    progress, nextQuestion, groupOf, guessKind, plainText, nameFrom, isEmpty, novelRows, carry }
})

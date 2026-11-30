/* agendas.js — cast agendas: what each character wants, chapter by chapter and act by act.
 *
 * Plotting through motivation: write down what everyone wants right now, including the people
 * who aren't on the page, and the next scene is wherever those wants collide.
 *
 * An agenda lives with its folder, in a chapter's or act's .quill_meta as `cast_agendas`, so it
 * moves, renames and backs up with the chapter. An act entry is the character's aim across the
 * act; a chapter entry is what they want right now. `offstage` marks someone who isn't on the
 * page in that chapter (meanwhile, Auguste…).
 *
 * The chapter page, the act page and the character sheet all read a novel's agendas as
 * `folders`: its acts and chapters in reading order, { level, path, title, actPath, agendas }.
 *
 * Pure: required by main.js (cleaning what's saved) and loaded in the renderer as
 * window.QuillAgendas.
 */
;(function (root, factory) {
  const api = factory()
  if (typeof module !== 'undefined' && module.exports) module.exports = api
  else root.QuillAgendas = api
})(typeof self !== 'undefined' ? self : globalThis, function () {
  const MAX_ENTRIES = 100
  const newId = () => Math.random().toString(36).slice(2, 10)
  const text = (value, max) => typeof value === 'string' ? value.slice(0, max) : ''
  const safeId = value => typeof value === 'string' && /^[\w-]{1,64}$/.test(value) ? value : newId()

  // The third field means "what they'll do next" for a chapter and "where they mean to be" for
  // an act, so the label changes with the level.
  const FIELDS = {
    chapter: [
      { key: 'want', label: 'Wants', placeholder: 'What do they want right now?' },
      { key: 'inTheWay', label: 'In the way', placeholder: 'Who or what is stopping them?' },
      { key: 'next', label: 'Next move', placeholder: 'What will they do about it, on the page or off it?' },
    ],
    act: [
      { key: 'want', label: 'Wants', placeholder: 'What are they after across this act?' },
      { key: 'inTheWay', label: 'In the way', placeholder: 'What stands against them?' },
      { key: 'next', label: 'By the end of the act', placeholder: 'Where do they mean to be, or end up?' },
    ],
  }

  function cleanOne(entry) {
    const e = entry && typeof entry === 'object' ? entry : {}
    return {
      id: safeId(e.id),
      characterId: typeof e.characterId === 'string' ? e.characterId.slice(0, 64) : '',
      characterName: text(e.characterName, 200).trim(),
      want: text(e.want, 2000),
      inTheWay: text(e.inTheWay, 2000),
      next: text(e.next, 2000),
      offstage: e.offstage === true,
      updated: text(e.updated, 40),
    }
  }

  // One entry per character in a folder; the first wins.
  function clean(list) {
    const out = []
    const seen = new Set()
    for (const raw of Array.isArray(list) ? list.slice(0, MAX_ENTRIES * 2) : []) {
      const entry = cleanOne(raw)
      if (!entry.characterId && !entry.characterName) continue
      const key = entry.characterId || `name:${entry.characterName.toLocaleLowerCase()}`
      if (seen.has(key)) continue
      seen.add(key)
      out.push(entry)
      if (out.length >= MAX_ENTRIES) break
    }
    return out
  }

  const isEmpty = entry => !String(entry.want || '').trim() && !String(entry.inTheWay || '').trim() && !String(entry.next || '').trim()

  // Does this entry belong to the character? By id when both have one, else by name.
  function matches(entry, character) {
    if (entry.characterId && character.id) return entry.characterId === character.id
    const a = String(entry.characterName || '').trim().toLocaleLowerCase()
    return Boolean(a) && a === String(character.name || '').trim().toLocaleLowerCase()
  }

  // The folders in reading order, as main builds them from the novel's structure. An act comes
  // right before its own chapters.
  function folderList(acts) {
    const out = []
    for (const act of Array.isArray(acts) ? acts : []) {
      const isAct = Boolean(act.folderTitle) || Boolean(act.name)
      if (isAct) out.push({ level: 'act', path: act.path, title: act.folderTitle || act.name, actPath: act.path, agendas: clean(act.agendas) })
      for (const chapter of act.chapters || []) {
        out.push({ level: 'chapter', path: chapter.path, title: chapter.folderTitle || chapter.name, actPath: isAct ? act.path : '', agendas: clean(chapter.agendas) })
      }
    }
    return out
  }

  // A character's entries through the book, in reading order, with where each one sits.
  function timeline(character, folders) {
    const out = []
    let chapterNo = 0
    for (const folder of Array.isArray(folders) ? folders : []) {
      if (folder.level === 'chapter') chapterNo++
      const entry = (folder.agendas || []).find(e => matches(e, character))
      if (!entry || isEmpty(entry)) continue
      out.push({ ...entry, level: folder.level, path: folder.path, title: folder.title, actPath: folder.actPath, chapterNo: folder.level === 'chapter' ? chapterNo : 0 })
    }
    return out
  }

  // What each character brings into a chapter: their latest entry anywhere before it. The
  // chapter's own act counts as before it, and a chapter entry after the act's wins because it
  // comes later. Characters with an entry in this chapter are left out; the page shows those.
  function carriedInto(folders, chapterPath) {
    const list = Array.isArray(folders) ? folders : []
    const index = list.findIndex(f => f.level === 'chapter' && f.path === chapterPath)
    if (index < 0) return []
    const here = list[index].agendas || []
    const latest = new Map()
    for (const folder of list.slice(0, index)) {
      for (const entry of folder.agendas || []) {
        if (isEmpty(entry)) continue
        const key = entry.characterId || `name:${entry.characterName.toLocaleLowerCase()}`
        latest.set(key, { ...entry, level: folder.level, path: folder.path, title: folder.title })
      }
    }
    return [...latest.values()].filter(entry => !here.some(h => matches(h, { id: entry.characterId, name: entry.characterName })))
  }

  // How many chapters have gone by since the character's last entry, counting to the end of the
  // book, or null with no entry at all. An act entry counts as its act's first chapter.
  function quiet(character, folders) {
    const list = Array.isArray(folders) ? folders : []
    let chapterNo = 0, last = null, total = 0
    for (const folder of list) {
      if (folder.level === 'chapter') { chapterNo++; total = chapterNo }
      const entry = (folder.agendas || []).find(e => matches(e, character))
      if (entry && !isEmpty(entry)) last = folder.level === 'chapter' ? chapterNo : chapterNo + 1
    }
    if (last === null) return null
    return { since: Math.min(last, total), chaptersSince: Math.max(0, total - Math.min(last, total)) }
  }

  // An entry to start from: blank, or copied from what was carried over.
  function entryFor(character, from) {
    return cleanOne({
      id: newId(),
      characterId: character.id || '',
      characterName: character.name || '',
      want: from?.want || '', inTheWay: from?.inTheWay || '', next: from?.next || '',
      offstage: false,
      updated: new Date().toISOString(),
    })
  }

  return { FIELDS, MAX_ENTRIES, clean, cleanOne, isEmpty, matches, folderList, timeline, carriedInto, quiet, entryFor }
})

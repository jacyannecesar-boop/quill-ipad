/* agendas-card.js — cast agendas on the chapter and act pages, and each character's agendas
 * through the book on their character sheet (agendas.js has the logic).
 *
 *   AgendasCard.mount(el, { novelPath, folderPath, level, addScene })
 *     The "Cast agendas" card: what each character wants here, what's in the way and their next
 *     move (for an act: where they mean to be by its end), with an offstage tick for anyone not
 *     on the page. A chapter also lists what everyone else carried in from earlier chapters, to
 *     update for this one. Collide puts two or three agendas side by side and turns where they
 *     meet into a scene through `addScene({ title, synopsis })`.
 *   AgendasCard.showTimeline(el, { novelPath, character })
 *     Read-only, grouped by act, each entry opening its chapter or act page.
 *   AgendasCard.flush()
 *     Saves any edit still waiting; the landing page calls it before leaving.
 *
 * Saved per folder through save-cast-agendas, into that folder's .quill_meta.
 */
const AgendasCard = (() => {
  const A = () => window.QuillAgendas
  const SAVE_MS = 600
  let _state = null   // { el, novelPath, folderPath, level, addScene, folders, characters, agendas, picked }
  let _timer = null

  const html = s => escapeHtml(String(s ?? ''))
  const nameOf = entry => entry.characterName || 'Unnamed'
  const keyOf = entry => entry.characterId || `name:${String(entry.characterName || '').toLocaleLowerCase()}`
  const charFor = entry => ({ id: entry.characterId, name: entry.characterName })

  async function load(novelPath) {
    const result = await window.quill.getCastAgendas(novelPath).catch(() => null)
    return result?.ok ? result : { folders: [], characters: [] }
  }

  // ── Saving ──────────────────────────────────────────────────
  function scheduleSave() {
    clearTimeout(_timer)
    _timer = setTimeout(() => { _timer = null; save() }, SAVE_MS)
  }

  async function save() {
    if (!_state) return
    const { folderPath, agendas } = _state
    const result = await window.quill.saveCastAgendas({ rel: folderPath, agendas }).catch(error => ({ ok: false, error: error.message }))
    if (!result?.ok) console.warn('Could not save cast agendas:', result?.error)
  }

  async function flush() {
    if (!_timer) return
    clearTimeout(_timer)
    _timer = null
    await save()
  }

  // ── The card ────────────────────────────────────────────────
  async function mount(el, { novelPath, folderPath, level = 'chapter', addScene } = {}) {
    await flush()
    if (!el) { _state = null; return }
    const { folders, characters } = await load(novelPath)
    const folder = folders.find(f => f.path === folderPath)
    _state = {
      el, novelPath, folderPath, level, addScene,
      folders, characters,
      agendas: (folder?.agendas || []).map(e => ({ ...e })),
      picked: new Set(),
    }
    render()
  }

  function render() {
    const s = _state
    if (!s?.el?.isConnected) return
    const fields = A().FIELDS[s.level] || A().FIELDS.chapter
    const carried = s.level === 'chapter' ? A().carriedInto(s.folders, s.folderPath) : []
    const taken = new Set(s.agendas.map(keyOf))
    const addable = s.characters.filter(c => !s.agendas.some(e => A().matches(e, c)))
    const where = s.level === 'act' ? 'across this act' : 'in this chapter'

    const entries = s.agendas.map((entry, i) => `
      <div class="ag-entry" data-i="${i}">
        <div class="ag-entry-head">
          <label class="ag-pick" title="Pick for Collide"><input type="checkbox" data-pick="${i}" ${s.picked.has(entry.id) ? 'checked' : ''}>
            <span class="ag-name">${html(nameOf(entry))}</span></label>
          ${s.level === 'chapter' ? `<label class="ag-offstage" title="Not on the page in this chapter"><input type="checkbox" data-off="${i}" ${entry.offstage ? 'checked' : ''}> offstage</label>` : ''}
          <button class="ag-remove" type="button" data-remove="${i}" aria-label="Remove ${html(nameOf(entry))}" title="Remove">×</button>
        </div>
        <div class="ag-fields">
          ${fields.map(f => `
            <label class="ag-lbl" for="ag-${i}-${f.key}">${html(f.label)}</label>
            <textarea class="l-field l-auto ag-field" id="ag-${i}-${f.key}" data-i="${i}" data-field="${f.key}" rows="1"
              placeholder="${html(f.placeholder)}">${html(entry[f.key])}</textarea>`).join('')}
        </div>
      </div>`).join('')

    const carriedHTML = carried.filter(e => !taken.has(keyOf(e))).map((entry, i) => `
      <li class="ag-carried-item">
        <span class="ag-carried-text"><b>${html(nameOf(entry))}</b> · ${html(entry.title)}${entry.offstage ? ' (offstage)' : ''}: ${html(entry.want || entry.next || entry.inTheWay)}</span>
        <button class="dash-text-btn" type="button" data-carry="${i}">Update here</button>
      </li>`).join('')

    s.el.innerHTML = `
      <div class="ag-head">
        <span class="l-lbl">Cast agendas</span>
        <span class="ag-actions">
          ${s.agendas.length >= 2 ? `<button class="btn sm" type="button" id="ag-collide" ${s.picked.size >= 2 ? '' : 'disabled'}
            title="Tick two or three characters, then see where their wants meet">Collide${s.picked.size ? ` (${s.picked.size})` : ''}</button>` : ''}
          ${addable.length ? `<select class="ag-add" id="ag-add" aria-label="Add a character">
            <option value="">+ Character</option>
            ${addable.map(c => `<option value="${html(c.id || `name:${c.name}`)}">${html(c.name)}</option>`).join('')}
          </select>` : ''}
        </span>
      </div>
      ${s.agendas.length ? '' : `<p class="ag-empty">What does everyone want ${where}? Add anyone who matters, on the page or off it.${s.characters.length ? '' : ' Characters come from the novel’s Characters tab.'}</p>`}
      ${entries}
      ${carriedHTML ? `<div class="ag-carried"><div class="ag-carried-head">Carried in from earlier</div><ul>${carriedHTML}</ul></div>` : ''}`

    wire(carried.filter(e => !taken.has(keyOf(e))))
  }

  function wire(carried) {
    const s = _state
    const el = s.el
    el.querySelectorAll('.ag-field').forEach(area => {
      autosize(area)
      area.addEventListener('input', () => {
        const entry = s.agendas[Number(area.dataset.i)]
        if (!entry) return
        entry[area.dataset.field] = area.value
        entry.updated = new Date().toISOString()
        autosize(area)
        scheduleSave()
      })
    })
    el.querySelectorAll('[data-off]').forEach(box => {
      box.onchange = () => { s.agendas[Number(box.dataset.off)].offstage = box.checked; scheduleSave() }
    })
    el.querySelectorAll('[data-pick]').forEach(box => {
      box.onchange = () => {
        const id = s.agendas[Number(box.dataset.pick)].id
        if (box.checked) { if (s.picked.size >= 3) { box.checked = false; return } s.picked.add(id) } else s.picked.delete(id)
        render()
      }
    })
    el.querySelectorAll('[data-remove]').forEach(btn => {
      btn.onclick = () => {
        const entry = s.agendas[Number(btn.dataset.remove)]
        if (!A().isEmpty(entry) && !confirm(`Remove ${nameOf(entry)}’s agenda here?`)) return
        s.agendas.splice(Number(btn.dataset.remove), 1)
        s.picked.delete(entry.id)
        scheduleSave()
        render()
      }
    })
    el.querySelectorAll('[data-carry]').forEach(btn => {
      btn.onclick = () => add(charFor(carried[Number(btn.dataset.carry)]), carried[Number(btn.dataset.carry)])
    })
    const select = el.querySelector('#ag-add')
    if (select) select.onchange = () => {
      const value = select.value
      const character = s.characters.find(c => (c.id || `name:${c.name}`) === value)
      if (character) add(character)
    }
    const collide = el.querySelector('#ag-collide')
    if (collide) collide.onclick = openCollide
  }

  function add(character, from) {
    const s = _state
    s.agendas.push(A().entryFor(character, from))
    scheduleSave()
    render()
    const last = s.el.querySelector(`.ag-entry[data-i="${s.agendas.length - 1}"] .ag-field`)
    last?.focus()
  }

  function autosize(area) {
    area.style.height = 'auto'
    area.style.height = `${area.scrollHeight}px`
  }

  // ── Collide ─────────────────────────────────────────────────
  function openCollide() {
    const s = _state
    const picked = s.agendas.filter(e => s.picked.has(e.id))
    if (picked.length < 2) return
    const fields = A().FIELDS[s.level] || A().FIELDS.chapter
    const overlay = document.createElement('div')
    overlay.className = 'overlay show'
    overlay.innerHTML = `
      <div class="modal ag-collide" role="dialog" aria-labelledby="ag-collide-title">
        <h3 id="ag-collide-title">${picked.map(e => html(nameOf(e))).join(' × ')}</h3>
        <div class="ag-collide-cols" style="--cols:${picked.length}">
          ${picked.map(e => `<div class="ag-collide-col">
            <div class="ag-name">${html(nameOf(e))}${e.offstage ? ' <span class="ag-muted">offstage</span>' : ''}</div>
            ${fields.filter(f => String(e[f.key] || '').trim()).map(f => `<div class="ag-collide-row"><span class="ag-lbl">${html(f.label)}</span> ${html(e[f.key])}</div>`).join('') || '<div class="ag-muted">Nothing written yet.</div>'}
          </div>`).join('')}
        </div>
        <label class="ag-lbl" for="ag-collide-meet">Where do these meet? What does each of them lose?</label>
        <textarea class="l-field ag-collide-meet" id="ag-collide-meet" rows="4"
          placeholder="Kit needs Anna gone before Auguste’s audit; Moreno needs Anna there at dawn…"></textarea>
        <label class="ag-lbl" for="ag-collide-title-input">Scene title</label>
        <input class="l-field" id="ag-collide-title-input" value="${html(picked.map(nameOf).join(' and '))}">
        <p class="ag-collide-status" id="ag-collide-status" aria-live="polite"></p>
        <div class="modal-btns">
          <button class="btn" type="button" id="ag-collide-cancel">Close</button>
          ${s.addScene ? `<button class="btn primary" type="button" id="ag-collide-add">${s.level === 'act' ? 'Add as a scene idea in Unsorted' : 'Add as a scene in this chapter'}</button>` : ''}
        </div>
      </div>`
    document.body.appendChild(overlay)
    // Escape closes it wherever focus is (the Add button goes away once the scene is made).
    const onKey = e => { if (e.key === 'Escape') close() }
    const close = () => { overlay.remove(); document.removeEventListener('keydown', onKey) }
    overlay.querySelector('#ag-collide-cancel').onclick = close
    overlay.onclick = e => { if (e.target === overlay) close() }
    document.addEventListener('keydown', onKey)
    overlay.querySelector('#ag-collide-meet').focus()
    const addBtn = overlay.querySelector('#ag-collide-add')
    if (addBtn) addBtn.onclick = async () => {
      const title = overlay.querySelector('#ag-collide-title-input').value.trim() || 'Untitled scene'
      const synopsis = overlay.querySelector('#ag-collide-meet').value.trim()
      const status = overlay.querySelector('#ag-collide-status')
      addBtn.disabled = true
      const result = await s.addScene({ title, synopsis }).catch(error => ({ ok: false, error: error.message }))
      if (!result?.ok) {
        status.textContent = result?.error || 'Could not add the scene.'
        addBtn.disabled = false
        return
      }
      status.innerHTML = `Added “${html(title)}”. `
      const open = document.createElement('button')
      open.className = 'dash-text-btn'
      open.type = 'button'
      open.textContent = 'Open it →'
      open.onclick = () => { close(); App.openFile(result.path) }
      status.appendChild(open)
      addBtn.remove()
    }
  }

  // ── Character sheet: their agendas through the book ─────────
  async function showTimeline(el, { novelPath, character } = {}) {
    if (!el || !character) return
    const { folders } = await load(novelPath)
    if (!el.isConnected) return
    const entries = A().timeline(character, folders)
    if (!entries.length) {
      el.innerHTML = `<p class="ag-empty">No agendas yet. Add one on any chapter or act page, under Cast agendas, to follow what ${html(character.name || 'this character')} wants through the book.</p>`
      return
    }
    const acts = new Map(folders.filter(f => f.level === 'act').map(f => [f.path, f.title]))
    let currentAct = null
    const rows = entries.map(entry => {
      const head = entry.actPath && entry.actPath !== currentAct ? `<li class="ag-tl-act">${html(acts.get(entry.actPath) || '')}</li>` : ''
      currentAct = entry.actPath
      const fields = A().FIELDS[entry.level] || A().FIELDS.chapter
      const detail = fields.filter(f => f.key !== 'want' && String(entry[f.key] || '').trim())
        .map(f => `<span class="ag-lbl">${html(f.label)}</span> ${html(entry[f.key])}`).join(' · ')
      return `${head}<li class="ag-tl-item${entry.level === 'act' ? ' is-act' : ''}">
        <button class="ag-tl-where dash-text-btn" type="button" data-path="${html(entry.path)}" data-level="${entry.level}">${html(entry.level === 'act' ? 'Across the act' : entry.title)}${entry.offstage ? ' · offstage' : ''}</button>
        <div class="ag-tl-want">${html(entry.want) || '<span class="ag-muted">No want written</span>'}</div>
        ${detail ? `<div class="ag-tl-detail">${detail}</div>` : ''}
      </li>`
    }).join('')
    const quiet = A().quiet(character, folders)
    const chapters = folders.filter(f => f.level === 'chapter')
    const quietNote = quiet && quiet.chaptersSince >= 2
      ? `<p class="ag-muted ag-tl-quiet">Nothing since ${html(chapters[quiet.since - 1]?.title || `chapter ${quiet.since}`)}: ${quiet.chaptersSince} chapters. What are they doing meanwhile?</p>` : ''
    el.innerHTML = `<ul class="ag-timeline">${rows}</ul>${quietNote}`
    el.querySelectorAll('.ag-tl-where').forEach(btn => {
      btn.onclick = () => App.openFolder(btn.dataset.path, btn.dataset.level === 'act' ? 'act' : 'novel')
    })
  }

  return { mount, flush, showTimeline }
})()

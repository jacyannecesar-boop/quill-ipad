/* help.js — the Help menu's two sheets: Keyboard Shortcuts (⌘/) and What's What in Quill.
 * Shortcut keys come from QuillShortcuts (toolbar.js), the same list the tooltips use. */
window.QuillHelp = (() => {
  const GROUPS = [
    ['Writing',   ['undo', 'redo', 'bold', 'italic', 'underline', 'strike', 'quote', 'bullets', 'numbers', 'sceneBreak', 'revisionNote', 'stub', 'synonyms']],
    ['Finding',   ['find', 'searchAll']],
    ['Panels',    ['sidebar', 'rail', 'inspector', 'beats', 'reference', 'focus']],
    ['App',       ['newFile', 'save', 'settings', 'nextLook', 'zoomIn', 'zoomOut', 'zoomReset', 'shortcuts']],
  ]

  // One line per tool: what it's for, so a writer can tell similar-sounding things apart.
  const GUIDE = [
    ['Stuck?', [
      ['What’s new', 'The latest changes, newest first, in the ⋯ menu and the Help menu. A dot on ⋯ means there’s something you haven’t seen.'],
      ['I’m stuck…', 'In the ⋯ menu and the Help menu. Pick what’s blocking you (don’t know what happens next, the middle sags, can’t face the page…) and it opens the tool that helps, with a tab that shows where each kind of note belongs.'],
    ]],
    ['Writing', [
      ['Scenes and chapters', 'Scenes are the files you write in. Chapters and acts are folders that hold them, in the sidebar under Manuscript.'],
      ['Edit whole chapter', 'Opens every scene in a chapter as one long page. Find it on the chapter page.'],
      ['Scene break', 'The * * * button marks a break inside a scene.'],
      ['Move to new scene', 'For restructuring. Select a passage and choose this from the right-click menu or the ⋯ menu: it leaves this scene and becomes a new one right after it, with its comments and revision notes. With nothing selected, Split scene here moves everything after the cursor.'],
      ['Stubs', 'Type [anything in brackets] (or ⌘[) to leave a placeholder. Stubs are listed in the Inspector and left out of word counts.'],
      ['Craft', 'Guides for action, emotional register, romance, erotic scenes, suspense, dialogue and quiet scenes: questions, reminders, and examples from classic novels. You can import exercises there too, and examples from your own books. The open book in the strip at the left, or the Craft tab in the Reference panel (⌘R) to keep one beside your scene.'],
      ['Focus mode', 'Hides everything except the page. Press Esc to come back.'],
    ]],
    ['Notes and revision', [
      ['Comments', 'Select text and pick Revisit, Rewrite, Research, Cut or Note. Comments stay attached to those exact words.'],
      ['Revision notes 💡', 'A reminder parked in the page (⌘⇧R) that can apply to several scenes. Format it with paragraphs, bold, italic, underline and strike, and pick its font and size from the bar above it or in Settings → Appearance. ▾ minimizes a note to one line; click the line to open it again. Never exported or counted.'],
      ['Scene notes', 'Free notes about one scene, in the Inspector.'],
      ['Synopsis', 'One paragraph on what happens in a scene. The same text shows in Scenes, as a list or as cards.'],
      ['Scraps', 'Loose lines and ideas for this novel. Drag one into a scene, or press Insert.'],
      ['Ideas', 'Books you haven’t started yet, and loose bits that might belong to one. Type a line, a name or a what if and press Enter to catch it, then drag it onto a book. The lightbulb in the strip at the left opens Ideas; on iPhone they’re in the list.'],
      ['An idea’s Board', 'A column for each part of the story: People, Relationship, Conflict, World, Scenes & lines and Ending, with Mood across the top and your notes below. Drag cards between them, or press ⋯ on a card. Select words in the notes to file a copy.'],
      ['Start this novel', 'Turns an idea into a novel. You tick what comes along; AI suggestions are optional. The idea stays in Ideas, linked to the novel.'],
    ]],
    ['Planning', [
      ['Scenes: Cards', 'A card for every scene in the novel, one column per chapter. Drag cards to reorder or move scenes, and drag the bar under an act to reach its other chapters. The Board button opens it.'],
      ['Scenes: List', 'The same scenes as a list, with synopsis and status.'],
      ['Unsorted', 'Scenes without a chapter yet, in the sidebar. + Scene starts a blank one there; drag it into a chapter when you know where it goes.'],
      ['Scene beats', 'The step-by-step plan for one scene, shown beside the page (⌘O).'],
      ['Story beats', 'The novel-wide structure (Structure tab): which scenes serve which turning point.'],
      ['Open threads', 'The questions your reader is holding, on the Structure tab: where each is raised and answered. Find threads in my draft has AI suggest them; you choose which to keep.'],
      ['Draft synopses with AI', 'In Scenes, under •••: choose chapters (Unsorted too), and AI suggests one line, and a mood for its card, for each written scene with no synopsis (or redoes them all). The Unsorted group has its own button for just its scenes. Nothing is saved until you accept.'],
      ['Find events with AI', 'On the Timeline: choose chapters, and AI suggests an event for each scene with none yet (when, time, how long, where, who). Real dates go on the calendar, “the next morning” into the trays.'],
      ['Bridge', 'For when you’re stuck in the middle (Structure tab → Stuck?). Read back your last scenes, pick the next scene you can see, list what has to be true by then, and chain scene cards to get there. Cards go to Unsorted as scene ideas. Suggest scenes with AI offers options to keep or rewrite.'],
      ['Timeline', 'Events on a story calendar (month, week, day), with Before, After and Undated trays.'],
      ['Reference panel', 'Characters, World Bible entries and Craft guides beside your page (⌘R).'],
      ['Collections', '⌘-click scenes in the sidebar, or save a search, to group scenes. Collections appear under the manuscript once you have one.'],
    ]],
    ['Keeping work safe', [
      ['Snapshots', 'The camera button saves this scene as it is now; restore an older version from the same place.'],
      ['Recovery', 'Backups of your whole library: the clock in the strip at the left, or the foot of the list on iPhone.'],
      ['Copy scene', 'Copies the whole scene to paste elsewhere: the two-pages button at the right of the toolbar, or the ⋯ menu. Revision notes are left out. On iPhone, Copy manuscript above a novel’s chapters copies the whole book.'],
      ['Read draft', 'Your chapter or novel as manuscript pages, ready to export to PDF or Word.'],
    ]],
  ]

  function sheet(id, title, body) {
    document.getElementById('help-overlay')?.remove()
    const overlay = document.createElement('div')
    overlay.id = 'help-overlay'
    overlay.className = 'overlay show'
    overlay.innerHTML = `
      <div class="modal help-modal" role="dialog" aria-modal="true" aria-labelledby="help-title" data-help="${id}">
        <div class="help-head">
          <h3 id="help-title">${escapeHtml(title)}</h3>
          <button class="tb-btn" id="help-close" data-tip="Close">✕</button>
        </div>
        <div class="help-body">${body}</div>
      </div>`
    document.body.appendChild(overlay)
    QuillShortcuts.labelAll(overlay)
    const previous = document.activeElement
    const close = () => { overlay.remove(); previous?.focus?.() }
    overlay.addEventListener('click', e => { if (e.target === overlay) close() })
    overlay.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close() } })
    overlay.querySelector('#help-close').onclick = close
    overlay.querySelector('#help-close').focus()
  }

  function shortcuts() {
    const { SHORTCUTS } = QuillShortcuts
    const body = GROUPS.map(([name, keys]) => `
      <section class="help-group">
        <h4>${name}</h4>
        <dl>${keys.map(k => `<div><dt>${escapeHtml(SHORTCUTS[k].label)}</dt><dd><kbd>${escapeHtml(SHORTCUTS[k].keys)}</kbd></dd></div>`).join('')}</dl>
      </section>`).join('')
    sheet('shortcuts', 'Keyboard shortcuts', `<div class="help-columns">${body}</div>
      <p class="help-foot">Select text for more formatting, comments and Ask AI. Hover any toolbar button to see what it does.</p>`)
  }

  function guide() {
    const body = GUIDE.map(([name, rows]) => `
      <section class="help-group">
        <h4>${name}</h4>
        <dl class="help-guide">${rows.map(([term, text]) => `<div><dt>${escapeHtml(term)}</dt><dd>${escapeHtml(text)}</dd></div>`).join('')}</dl>
      </section>`).join('')
    sheet('guide', 'What’s what in Quill', body)
  }

  // ── I'm stuck… ───────────────────────────────────────────────
  // Starts from the problem, not the feature (unstuck.js has the words), and opens the tool on
  // the novel, chapter or scene the writer is in.

  const meta = rel => window.quill.getFolderMeta(rel).catch(() => ({}))

  // The novel, the chapter to work on and the open scene, from what's open now. With no scene
  // open, the chapter is the last one with any writing in it.
  async function stuckContext() {
    const file = App.getCurrentFile?.() || ''
    const folder = App.getCurrentFolder?.() || ''
    const base = file || folder
    const novel = base ? base.split('/')[0] : ''
    if (!novel || (await meta(novel)).folder_type !== 'novel') return { novel: '', chapter: '', scene: '' }
    const scene = file.endsWith('.md') && file.startsWith(`${novel}/`) ? file : ''
    // Quill types chapters 'novel' (like the novel root); 'chapter' is accepted too.
    const isChapter = async rel => rel && rel !== novel && rel.includes('/') && ['novel', 'chapter'].includes((await meta(rel)).folder_type)
    let chapter = ''
    if (scene && await isChapter(scene.split('/').slice(0, -1).join('/'))) chapter = scene.split('/').slice(0, -1).join('/')
    else if (!scene && await isChapter(folder)) chapter = folder
    if (!chapter) {
      const acts = await window.quill.getNovelStructure(novel).catch(() => [])
      const chapters = (acts || []).flatMap(act => act.chapters || [])
      const written = chapters.filter(ch => (ch.scenes || []).some(sc => (sc.word_count || 0) > 0))
      chapter = (written[written.length - 1] || chapters[chapters.length - 1])?.path || ''
    }
    return { novel, chapter, scene }
  }

  const waitFor = async (selector, tries = 40) => {
    for (let i = 0; i < tries; i++) {
      const el = document.querySelector(selector)
      if (el) return el
      await new Promise(resolve => setTimeout(resolve, 50))
    }
    return null
  }

  async function openSceneInspector(scene, tab, section) {
    if (App.getCurrentFile?.() !== scene) await App.openFile(scene)
    Editor.toggleInspector?.(true)
    document.querySelector(`[data-inspector-tab="${tab}"]`)?.click()
    if (!section) return
    const el = await waitFor(section)
    el?.classList.remove('collapsed')
    el?.scrollIntoView({ block: 'start' })
    el?.querySelector('textarea, [contenteditable="true"]')?.focus()
  }

  // One handler per QuillUnstuck action (test/unstuck.test.js checks the names).
  const ACTION_HANDLERS = {
    castAgendas: async ({ chapter }) => {
      await App.openFolder(chapter, 'novel')
      const card = await waitFor('#ch-agendas .ag-head')
      card?.parentElement.scrollIntoView({ block: 'start', behavior: 'smooth' })
      ;(card?.parentElement.querySelector('.ag-field') || card?.querySelector('#ag-add'))?.focus()
    },
    bridge: async ({ novel }) => { await App.openNovelWorkspace(novel, 'outline'); await Landing.openBridge?.() },
    buildScene: async ({ novel, scene }) => { await App.openNovelWorkspace(novel, 'outliner'); await Landing.openScenePlan(scene) },
    newUnsorted: async ({ novel }) => { await App.openNovelWorkspace(novel, 'outliner'); await Landing.buildUnsortedScene(novel) },
    caseTruth: async ({ novel }) => App.openNovelWorkspace(novel, 'case'),
    threads: async ({ novel }) => {
      await App.openNovelWorkspace(novel, 'outline')
      if (await waitFor('#structure-threads-box')) Landing.showOutlineView('threads')
    },
    outliner: async ({ novel }) => App.openNovelWorkspace(novel, 'outliner'),
    freewrite: async ({ novel }) => App.openNovelWorkspace(novel, 'freewrite'),
    brainstorm: async ({ novel }) => App.openNovelWorkspace(novel, 'brainstorm'),
    sprint: async ({ scene }) => openSceneInspector(scene, 'sprint'),
    sceneNotes: async ({ scene }) => openSceneInspector(scene, 'scene', '#insp-notes-section'),
    characters: async ({ novel }) => App.openNovelWorkspace(novel, 'characters'),
    timeline: async ({ novel }) => App.openNovelWorkspace(novel, 'timeline'),
    guide: async () => guide(),
    craft: async () => App.openCraft(),
  }

  // Why a step can't run here, or '' when it can.
  function blocked(action, ctx) {
    const needs = QuillUnstuck.ACTIONS[action]?.needs || ''
    if (!needs) return ''
    if (!ctx.novel) return 'Open a novel first'
    if (needs === 'scene' && !ctx.scene) return 'Open a scene first'
    if (needs === 'chapter' && !ctx.chapter) return 'Add a chapter first'
    return ''
  }

  // Runs one action from elsewhere in the app. Returns why it couldn't, or ''.
  async function run(action) {
    const ctx = await stuckContext()
    const why = blocked(action, ctx)
    if (!why) await ACTION_HANDLERS[action](ctx)
    return why
  }

  function stepButton(step, ctx, primary) {
    const why = blocked(step.action, ctx)
    return `<div class="stuck-step${primary ? ' is-first' : ''}">
      <button type="button" class="btn ${primary ? 'primary' : 'sm'}" data-action="${escapeHtml(step.action)}" ${why ? 'disabled' : ''}>${escapeHtml(step.label)}${primary ? ' →' : ''}</button>
      <span class="stuck-why">${escapeHtml(why || step.why)}</span>
    </div>`
  }

  async function stuck() {
    const ctx = await stuckContext()
    const { STUCK, HOMES, NAMES } = QuillUnstuck
    const chapterName = ctx.chapter ? ctx.chapter.split('/').pop() : ''
    const where = ctx.novel
      ? `For ${escapeHtml(ctx.novel)}${chapterName ? `, ${escapeHtml(chapterName)}` : ''}.`
      : 'Open a novel and the buttons take you straight to the right place.'
    const list = STUCK.map(s => `
      <li class="stuck-item">
        <button type="button" class="stuck-kind" data-stuck="${escapeHtml(s.id)}" aria-expanded="false">${escapeHtml(s.label)}</button>
        <div class="stuck-detail" hidden>
          <p class="stuck-nudge">${escapeHtml(s.nudge)}</p>
          ${stepButton(s.first, ctx, true)}
          ${s.more.length ? `<div class="stuck-or">Or</div>${s.more.map(step => stepButton(step, ctx, false)).join('')}` : ''}
        </div>
      </li>`).join('')
    const homes = HOMES.map(h => {
      const why = blocked(h.action, ctx)
      return `<div class="stuck-home">
        <div class="stuck-home-job">${escapeHtml(h.job)}</div>
        <div class="stuck-home-where"><button type="button" class="dash-text-btn" data-action="${escapeHtml(h.action)}" ${why ? `disabled title="${escapeHtml(why)}"` : ''}>${escapeHtml(h.home)} →</button>
          <span class="stuck-why">${escapeHtml(h.note)}</span></div>
      </div>`
    }).join('')
    const names = NAMES.map(([term, text]) => `<div><dt>${escapeHtml(term)}</dt><dd>${escapeHtml(text)}</dd></div>`).join('')
    sheet('stuck', 'I’m stuck…', `
      <div class="seg stuck-tabs" role="tablist">
        <button type="button" role="tab" class="active" aria-selected="true" data-stuck-tab="what">What’s going on?</button>
        <button type="button" role="tab" aria-selected="false" data-stuck-tab="where">Where does it go?</button>
      </div>
      <p class="stuck-context">${where}</p>
      <div data-stuck-pane="what"><ul class="stuck-list">${list}</ul></div>
      <div data-stuck-pane="where" hidden>
        <div class="stuck-homes">${homes}</div>
        <section class="help-group stuck-names"><h4>Words that mean two things</h4><dl class="help-guide">${names}</dl></section>
      </div>`)

    const overlay = document.getElementById('help-overlay')
    overlay.querySelectorAll('[data-stuck-tab]').forEach(tab => {
      tab.onclick = () => {
        overlay.querySelectorAll('[data-stuck-tab]').forEach(t => {
          t.classList.toggle('active', t === tab)
          t.setAttribute('aria-selected', String(t === tab))
        })
        overlay.querySelectorAll('[data-stuck-pane]').forEach(p => { p.hidden = p.dataset.stuckPane !== tab.dataset.stuckTab })
      }
    })
    overlay.querySelectorAll('.stuck-kind').forEach(btn => {
      btn.onclick = () => {
        const open = btn.getAttribute('aria-expanded') !== 'true'
        overlay.querySelectorAll('.stuck-kind').forEach(other => {
          other.setAttribute('aria-expanded', String(other === btn && open))
          other.nextElementSibling.hidden = !(other === btn && open)
        })
        if (open) btn.nextElementSibling.querySelector('.btn:not([disabled])')?.focus()
      }
    })
    overlay.querySelectorAll('[data-action]').forEach(btn => {
      btn.onclick = async () => {
        const handler = ACTION_HANDLERS[btn.dataset.action]
        if (!handler) return
        overlay.remove()
        try { await handler(ctx) } catch (error) { console.warn('I’m stuck: could not open', btn.dataset.action, error) }
      }
    })
  }

  // ── What's new ──────────────────────────────────────────────
  // release-notes.js, newest first. The ⋯ button and the menu item carry a dot until the newest
  // entry has been opened here; the date seen is kept per device.
  const NEWS_SEEN_KEY = 'quill_news_seen'
  const newsSeen = () => { try { return localStorage.getItem(NEWS_SEEN_KEY) || '' } catch { return '' } }

  function refreshNewsDot() {
    const unseen = typeof QuillReleaseNotes !== 'undefined' && QuillReleaseNotes.hasUnseen(newsSeen())
    document.getElementById('more-btn')?.classList.toggle('has-news', unseen)
    document.getElementById('more-news')?.classList.toggle('has-news', unseen)
  }

  function news() {
    if (typeof QuillReleaseNotes === 'undefined') return
    const seen = newsSeen()
    const day = date => new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
    const body = QuillReleaseNotes.NOTES.map(note => `
      <section class="news-entry${seen && note.date > seen ? ' is-new' : ''}">
        <div class="news-head"><h4>${escapeHtml(note.title)}</h4><time datetime="${escapeHtml(note.date)}">${escapeHtml(day(note.date))}</time></div>
        <ul>${note.items.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>
      </section>`).join('')
    sheet('news', 'What’s new', `<div class="news-list">${body}</div>`)
    try { localStorage.setItem(NEWS_SEEN_KEY, QuillReleaseNotes.latest()) } catch {}
    refreshNewsDot()
  }

  function open(which) {
    if (which === 'guide') guide()
    else if (which === 'stuck') stuck()
    else if (which === 'news') news()
    else shortcuts()
  }

  return { open, run, refreshNewsDot }
})()

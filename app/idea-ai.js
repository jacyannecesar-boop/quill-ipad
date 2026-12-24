/* idea-ai.js — the AI side of Ideas: the chat drawer beside an idea, and suggestions for the parts
 * a new novel would start without. Nothing here writes to a novel: ideas.js shows the suggestions
 * for review first, and adds only what's kept.
 */
const IdeaAI = (() => {
  let _currentIdea  = null
  let _settingsOpen = false
  let _chatMode     = 'develop' // 'develop' | 'explore'
  let _ideaCtx      = null      // shared context drawer handle
  let _preview      = null      // suggestions being reviewed

  const Board = () => QuillIdeaBoard
  const esc = s => escapeHtml(s)

  function init() {
    const on = (id, fn) => document.getElementById(id).addEventListener('click', fn)
    const confirmBox = document.getElementById('idea-new-convo-confirm')
    on('idea-mode-develop', () => setMode('develop'))
    on('idea-mode-explore', () => setMode('explore'))
    on('idea-new-convo-btn', () => {
      if (_currentIdea?.conversation?.length) confirmBox.style.display = 'flex'
      else clearIdeaConvo()
    })
    on('idea-new-convo-yes', () => { confirmBox.style.display = 'none'; clearIdeaConvo() })
    on('idea-new-convo-no', () => { confirmBox.style.display = 'none' })
    on('idea-send', () => sendIdeaMsg())
    document.getElementById('idea-input').addEventListener('keydown', e => {
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) sendIdeaMsg()
    })
    on('idea-gear-btn', toggleIdeaSettings)
    on('idea-save-instr', saveIdeaInstructions)
    on('idea-reset-instr', resetIdeaInstructions)
    on('idea-ai-toggle', () => setDrawerOpen(!isDrawerOpen()))
    on('idea-ai-close', () => setDrawerOpen(false))
    document.getElementById('idea-start-dialog').addEventListener('click', e => {
      const button = e.target.closest('[data-leave-out]')
      if (!button) return
      const out = button.closest('.hp-char-card, .hp-wb-card').classList.toggle('left-out')
      button.textContent = out ? 'Put back' : 'Leave out'
    })
    updateModelIndicator()
    document.addEventListener('quill-models-changed', updateModelIndicator)
    setDrawerOpen(isDrawerOpen())

    // Ideas aren't inside a novel: the drawer picks which novel's material to attach.
    _ideaCtx = QuillContext.attach(document.getElementById('idea-ctx-btn'), {
      scope: 'ideas', voiceDefault: false,
      buildPreview: async () => [
        ...(await ideaSystemMessages()),
        ...(_currentIdea?.conversation || []).slice(-13),
        { role: 'user', content: document.getElementById('idea-input')?.value.trim() || '(your next message)' },
      ],
    })
  }

  /** The chat for the idea that was just opened, or nothing when `idea` is null. */
  function show(idea) {
    _currentIdea = idea
    document.getElementById('idea-new-convo-confirm').style.display = 'none'
    renderIdeaChat(idea?.conversation || [])
    if (!idea?.conversation?.length) renderIdeaWelcome()
  }

  /** The idea's cards as text, a heading for each part of the story. */
  function boardText(idea) {
    const B = Board()
    const line = card => {
      const text = [String(card.name || '').trim(), B.plainText(card.body)].filter(Boolean).join(': ').replace(/\s+/g, ' ').slice(0, 500)
      return text ? `- ${card.image ? 'Picture: ' : ''}${text}` : ''
    }
    return [...B.PARTS, { id: '', label: 'Not sorted yet' }].map(part => {
      const lines = B.cardsIn(idea, part.id).map(line).filter(Boolean)
      return lines.length ? `${part.label}:\n${lines.join('\n')}` : ''
    }).filter(Boolean).join('\n') || '(empty so far)'
  }

  async function ideaSystemMessages() {
    const msgs = [{ role: 'system', content: buildIdeaSystemPrompt() }]
    if (_ideaCtx) {
      const b = await _ideaCtx.blocks()
      if (b.story) msgs.push({ role: 'system', content: b.story })
      if (b.voice) msgs.push({ role: 'system', content: b.voice })
    }
    return msgs
  }

  // The AI chat lives in a drawer; whether it's open is remembered across launches.
  function isDrawerOpen() {
    try { return localStorage.getItem('quill_idea_ai_open') === '1' } catch { return false }
  }
  function setDrawerOpen(open) {
    try { localStorage.setItem('quill_idea_ai_open', open ? '1' : '0') } catch {}
    document.getElementById('view-ideas')?.classList.toggle('ai-open', open)
    const btn = document.getElementById('idea-ai-toggle')
    if (btn) { btn.setAttribute('aria-pressed', String(open)); btn.classList.toggle('active', open) }
    if (open) setTimeout(() => document.getElementById('idea-input')?.focus(), 40)
  }

  function setMode(mode) {
    _chatMode = mode
    document.getElementById('idea-mode-develop').classList.toggle('active', mode === 'develop')
    document.getElementById('idea-mode-explore').classList.toggle('active', mode === 'explore')
    const inp = document.getElementById('idea-input')
    if (inp) {
      inp.placeholder = mode === 'explore'
        ? 'Throw something at me — a feeling, an image, a "what if"… ⌘↵ to send'
        : 'Tell me about the idea… ⌘↵ to send'
    }
    // show welcome for current mode if no conversation
    if (!_currentIdea?.conversation?.length) renderIdeaWelcome()
  }

  // ── AI chat ──────────────────────────────────────────────────
  function clearIdeaConvo() {
    if (!_currentIdea) return
    _currentIdea.conversation = []
    window.quill.saveIdea(_currentIdea)
    renderIdeaWelcome()
  }

  function renderIdeaChat(messages) {
    const msgs = document.getElementById('idea-messages')
    msgs.innerHTML = ''
    messages.forEach(m => appendIdeaChatMsg(m.role, m.content, false))
    msgs.scrollTop = msgs.scrollHeight
  }

  function renderIdeaWelcome() {
    const msgs = document.getElementById('idea-messages')
    const exploreText = `Start anywhere — a feeling, an image, a character who won't leave you alone. I'll ask one question at a time. Nothing gets written down until you've said it first.`
    const developText = `Throw something at me — a concept, a dynamic, a "what if," a vibe. I'll help you make it concrete.`
    msgs.innerHTML = `
      <div class="idea-welcome">
        <div class="idea-welcome-icon">✦</div>
        <div class="idea-welcome-text">${_chatMode === 'explore' ? exploreText : developText}</div>
      </div>
    `
  }

  function appendIdeaChatMsg(role, content, scroll = true) {
    const msgs = document.getElementById('idea-messages')
    // remove welcome if present
    const welcome = msgs.querySelector('.idea-welcome')
    if (welcome) welcome.remove()
    const div = document.createElement('div')
    div.className = `idea-msg idea-msg-${role}`
    div.innerHTML = renderMd(content)
    msgs.appendChild(div)
    if (scroll) msgs.scrollTop = msgs.scrollHeight
    return div
  }

  function appendTyping() {
    const msgs = document.getElementById('idea-messages')
    const div  = document.createElement('div')
    div.className = 'idea-msg idea-msg-assistant'
    div.id = 'idea-typing-' + Date.now()
    div.innerHTML = '<span class="bs-typing">●●●</span>'
    msgs.appendChild(div)
    msgs.scrollTop = msgs.scrollHeight
    return div.id
  }

  function updateTyping(id, content) {
    const el = document.getElementById(id)
    if (el) {
      el.innerHTML = renderMd(content)
      document.getElementById('idea-messages').scrollTop = 99999
    }
  }

  async function sendIdeaMsg() {
    const idea = _currentIdea   // a reply can finish after another idea is opened
    if (!idea) return
    const inp    = document.getElementById('idea-input')
    const text   = inp.value.trim()
    if (!text) return
    inp.value = ''

    const hasKey = await QuillAI.hasKey()
    const model  = QuillModels.current()
    if (!hasKey) {
      appendIdeaChatMsg('assistant', 'Add your OpenRouter API key in Settings → AI (⌘,) to chat.')
      return
    }

    if (!idea.conversation) idea.conversation = []
    appendIdeaChatMsg('user', text)
    idea.conversation.push({ role: 'user', content: text })

    const typingId = appendTyping()

    try {
      const resp = await QuillAI.fetch({
        method: 'POST',
        body: JSON.stringify({
          model,
          max_tokens: 800,
          stream: true,
          messages: [
            ...(await ideaSystemMessages()),
            ...idea.conversation.slice(-14),
          ]
        })
      })

      if (!resp.ok) {
        const errData = await resp.json().catch(() => ({}))
        throw new Error(errData.error?.message || `HTTP ${resp.status}`)
      }

      let reply = ''
      const el = document.getElementById(typingId)
      const reader = resp.body.getReader()
      const decoder = new TextDecoder()
      let buf = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buf += decoder.decode(value, { stream: true })
        const lines = buf.split('\n')
        buf = lines.pop()
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const raw = line.slice(6).trim()
          if (raw === '[DONE]') continue
          try {
            const delta = JSON.parse(raw).choices?.[0]?.delta?.content || ''
            if (delta) {
              reply += delta
              if (el) {
                el.innerHTML = renderMd(reply)
                document.getElementById('idea-messages').scrollTop = 99999
              }
            }
          } catch {}
        }
      }
      if (buf.startsWith('data: ')) {
        const raw = buf.slice(6).trim()
        if (raw && raw !== '[DONE]') {
          try {
            const delta = JSON.parse(raw).choices?.[0]?.delta?.content || ''
            if (delta) { reply += delta; if (el) el.innerHTML = renderMd(reply) }
          } catch {}
        }
      }

      if (!reply) reply = '(no response)'
      if (el) el.innerHTML = renderMd(reply)
      idea.conversation.push({ role: 'assistant', content: reply })
      if (reply !== '(no response)') _ideaCtx?.consumed()
      window.quill.saveIdea(idea)
    } catch (err) {
      updateTyping(typingId, `Error: ${err.message}`)
    }
  }

  function buildIdeaSystemPrompt() {
    const override = localStorage.getItem('quill_idea_sys_override')
    if (override) return override

    const idea = _currentIdea || {}
    const tags  = (idea.tags || []).join(', ')
    const board = boardText(idea)
    const premise = String(idea.premise || '').trim()
    const scratch = Board().plainText(idea.scratchpad).slice(0, 1200)

    if (_chatMode === 'explore') {
      return `You are a thinking partner for a fiction writer in early-stage story development. Your job is to help them discover what they're actually trying to write — not to generate it for them.

HOW YOU WORK:
- Ask one narrow, specific question per response. Never more than one.
- The question should target the single most unresolved or interesting thing in what they just said.
- Never fill in the blank for them. If something is vague, ask about it — don't invent an answer.
- When they land on something — a character truth, a scene that feels right, a structural decision — briefly name what that decision means for the story (the "so what"), then ask the next question.
- Offer options only as friction, not as answers. If you do offer options, keep it to 2-3 and expect them to combine, reject, or redirect — not choose cleanly.
- Never summarize what they've told you back to them unprompted. You're not a mirror, you're a question.
- Match their register. If they're elliptical, stay with the ellipsis. If they're concrete, go concrete.
- Genre: dark romance and romantasy. You understand the conventions — earned intimacy, morally complicated people, want vs. need, the cost of desire. You don't sanitize.
- Keep responses short: 2-4 sentences maximum. Question last.

WHAT YOU'RE TRACKING (mentally, not out loud):
- What has been established so far
- What feels unresolved or undecided
- What decision, if made, would unlock the most

CURRENT IDEA: "${idea.title || 'Untitled'}"

PREMISE: ${premise || '(not written yet)'}

NOTES:
${scratch || '(nothing yet)'}

TAGS / GENRE SIGNALS: ${tags || '(none yet)'}

THE BOARD (the writer's own cards, by part of the story):
${board}

Start from what's here. If it's sparse, ask about the one thing that would make it real.`
    }

    // develop mode (original)
    return `You are a story development partner for a fiction writer. Your job is to help turn a vague spark into something concrete and usable — a premise with real shape, characters with personality, scenes that could actually exist on the page.

You are generative, not analytical. Your instinct is to build, not interrogate. When someone gives you a concept, you help make it more specific, more vivid, more interesting — you don't hold it at arm's length and ask them to "sit with it."

Your approach:
- Take the idea seriously and run with it. Offer a concrete direction, a specific scenario, a "what if this means..." that pushes toward something real.
- Make it tactile. Instead of "explore the power dynamic," give them: "What if the first time he lets her see him afraid, it's not a moment she earned — he just slips, and she has to decide what to do with it."
- Generate options when the idea is early. Give 2–3 concrete takes, not open-ended questions.
- Ask one sharp follow-up only when you genuinely need it to go further — not as a default move.
- Match the energy of dark romance and romantasy: tension, want, danger, earned intimacy, morally complicated people.
- If something is clichéd, say so fast and pivot to what would be more interesting. Be specific about why.
- Keep responses under 250 words. Dense and useful beats long and vague.

CURRENT IDEA: "${idea.title || 'Untitled'}"

PREMISE: ${premise || '(not written yet)'}

NOTES:
${scratch || '(nothing yet)'}

TAGS / GENRE SIGNALS: ${tags || '(none yet)'}

THE BOARD (the writer's own cards, by part of the story):
${board}

Build on what's here. If it's sparse, give them something to react to. If it's rich, go specific.`
  }

  // ── instructions (the model itself is set in Settings → AI) ──
  function toggleIdeaSettings() {
    _settingsOpen = !_settingsOpen
    document.getElementById('idea-api-settings').style.display = _settingsOpen ? 'block' : 'none'
    if (_settingsOpen) {
      document.getElementById('idea-instructions-ta').value =
        localStorage.getItem('quill_idea_sys_override') || buildIdeaSystemPrompt()
    }
  }

  function saveIdeaInstructions() {
    const ta  = document.getElementById('idea-instructions-ta')
    const val = ta.value.trim()
    if (val) localStorage.setItem('quill_idea_sys_override', val)
    else     localStorage.removeItem('quill_idea_sys_override')
    document.getElementById('idea-api-settings').style.display = 'none'
    _settingsOpen = false
  }

  function resetIdeaInstructions() {
    localStorage.removeItem('quill_idea_sys_override')
    document.getElementById('idea-instructions-ta').value = buildIdeaSystemPrompt()
  }

  function updateModelIndicator() {
    const m   = QuillModels.current()
    const el = document.getElementById('idea-model-name')
    if (el) el.textContent = QuillModels.label(m)
  }

  // ── suggestions for a new novel ──────────────────────────────
  /** Ask for the parts named in `sections` ('novel', 'beats', 'characters', 'worldbible'). */
  async function suggest(idea, sections, setMsg) {
    const model = QuillModels.current()

    const clean = s => (s || '').replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 500)
    const scratchpad = clean(Board().plainText(idea.scratchpad))
    const tags  = (idea.tags || []).join(', ')
    const ideaContext = [
      'IDEA TITLE: ' + (clean(idea.title) || 'Untitled'),
      'PREMISE: ' + (clean(idea.premise) || '(not written yet)'),
      'NOTES: ' + scratchpad,
      'TAGS: ' + tags,
      'CARDS THE WRITER HAS SORTED:\n' + boardText(idea),
      'Build on these. Never contradict or rename anything already here.',
    ].join('\n')

    const wantNovel  = sections.has('novel')
    const wantBeats  = sections.has('beats')
    const wantChars  = sections.has('characters')
    const wantWb     = sections.has('worldbible')

    const parsed = { novel: null, beats: null, characters: null, wbCards: null, beatTemplate: 'generic' }

    // ── detect beat template from idea content ─────────────────
    function detectBeatTemplate() {
      const haystack = [
        idea.title || '',
        Board().plainText(idea.scratchpad), idea.premise || '',
        (idea.tags || []).join(' '),
        (idea.fragments || []).map(f => Board().plainText(f.body)).join(' '),
      ].join(' ').toLowerCase()
      const romanceWords = ['romance','romantic','love interest','slow burn','enemies to lovers',
        'forced proximity','love story','happily ever after','hea','heat','kiss','swoony']
      const fantasyWords = ['fantasy','magic','dragon','witch','fae','fey','fairy','realm',
        'kingdom','quest','curse','enchant','sorcerer','wizard','elf','dwarf','mythical',
        'supernatural','immortal','vampire','shifter','wolf','pirate','ship','island','lore']
      const isRomance = romanceWords.some(w => haystack.includes(w))
      const isFantasy = fantasyWords.some(w => haystack.includes(w))
      if (isRomance && isFantasy) return 'fantasy_romance'
      if (isRomance) return 'romance'
      return 'generic'
    }

    // ── beat schema per template ───────────────────────────────
    // One BEATn line per beat, in structure.js order, so hatched beats land on the same ids
    // the Structure tab shows.
    const BEAT_SCHEMAS = Object.fromEntries(Object.keys(QuillStructure.TEMPLATES).map(key => [key,
      QuillStructure.beatsOf(key).map((b, i) => ({ id: b.id, kv: `BEAT${i + 1}`, label: b.track ? `${b.label} (${b.track})` : b.label }))]))

    // helper: parse flat KEY: value lines into a map
    function parseKV(raw) {
      const kv = {}
      for (const line of raw.split('\n')) {
        const colon = line.indexOf(':')
        if (colon === -1) continue
        const key = line.slice(0, colon).trim().toUpperCase()
          .replace(/\s+/g, '_')
          .replace(/^CHAR_(\d)/, 'CHAR$1')
          .replace(/^WB_(\d)/, 'WB$1')
        // strip inline comments like  # label text
        const val = line.slice(colon + 1).replace(/#.*$/, '').trim()
        if (key && val && val !== '...' && val.toLowerCase() !== 'n/a') kv[key] = val
      }
      return kv
    }

    {
      // ── CALL 1: novel fields + beats + characters ──────────────
      const needsCall1 = wantNovel || wantBeats || wantChars
      if (needsCall1) {
        setMsg('Reading your idea\u2026')

        // detect template before building prompt
        const beatTmplKey = detectBeatTemplate()
        parsed.beatTemplate = beatTmplKey
        const beatSchema = BEAT_SCHEMAS[beatTmplKey]

        const tmplLabels = {
          generic:         '3-act structure',
          romance:         'romance arc',
          fantasy_romance: 'fantasy romance dual-track (quest + romance)',
        }

        let template1 = ''
        if (wantNovel) template1 += 'LOGLINE: ...\nGENRE: ...\nTHEMES: ...\nPOV: ...\nSYNOPSIS: ...\n'
        if (wantBeats) {
          template1 += beatSchema.map(b => b.kv + ': ...  # ' + b.label).join('\n') + '\n'
        }
        if (wantChars) {
          for (let ci = 1; ci <= 2; ci++) {
            template1 += 'CHAR' + ci + '_NAME: ...\n'
              + 'CHAR' + ci + '_ROLE: ...\n'
              + 'CHAR' + ci + '_DESC: ...\n'
              + 'CHAR' + ci + '_WANT: ...\n'
              + 'CHAR' + ci + '_NEED: ...\n'
              + 'CHAR' + ci + '_FEAR: ...\n'
              + 'CHAR' + ci + '_ARC: ...\n'
              + 'CHAR' + ci + '_WOUND: ...\n'
          }
        }

        const beatInstructions = wantBeats
          ? 'Use the ' + tmplLabels[beatTmplKey] + ' for story beats. Fill EVERY BEAT# line — replace ... with your answer, keep the # comment as-is. Each beat: under 20 words.'
          : ''

        const prompt1 = [
          'You are a developmental editor helping a writer hatch a story idea into a structured novel project.',
          '',
          ideaContext,
          '',
          'Fill in every line of this template. Replace ... with your answer. One line per field. Do NOT change the key names (LOGLINE, BEAT1, CHAR1_NAME etc). Novel/synopsis: under 40 words. ' + beatInstructions + ' Character fields: under 15 words each. Skip truly inapplicable fields with: n/a',
          '',
          template1,
        ].join('\n')

        const ctrl1 = new AbortController()
        const t1 = setTimeout(() => ctrl1.abort(), 35000)

        if (wantBeats && wantChars) setMsg('Mapping story structure\u2026')
        else if (wantChars) setMsg('Building your characters\u2026')
        else setMsg('Mapping story structure\u2026')

        const resp1 = await QuillAI.fetch({
          method: 'POST', signal: ctrl1.signal,
          body: JSON.stringify({ model, max_tokens: 1500, messages: [{ role: 'user', content: prompt1 }] })
        })
        clearTimeout(t1)
        const data1 = await resp1.json()
        if (data1.error) throw new Error(data1.error.message || 'API error')
        const kv1 = parseKV(data1.choices?.[0]?.message?.content || '')

        if (wantNovel) {
          parsed.novel = {
            logline:  kv1['LOGLINE']  || '',
            genre:    kv1['GENRE']    || '',
            themes:   kv1['THEMES']   || '',
            pov:      kv1['POV']      || '',
            synopsis: kv1['SYNOPSIS'] || '',
          }
        }
        if (wantBeats) {
          parsed.beats = beatSchema.map(b => ({ id: b.id, label: b.label, text: kv1[b.kv] || '' }))
        }
        if (wantChars) {
          parsed.characters = []
          for (let ci = 1; ci <= 2; ci++) {
            const n = kv1['CHAR' + ci + '_NAME']
            if (n) {
              parsed.characters.push({
                name:  n,
                role:  kv1['CHAR' + ci + '_ROLE']  || '',
                desc:  kv1['CHAR' + ci + '_DESC']  || '',
                want:  kv1['CHAR' + ci + '_WANT']  || '',
                need:  kv1['CHAR' + ci + '_NEED']  || '',
                fear:  kv1['CHAR' + ci + '_FEAR']  || '',
                arc:   kv1['CHAR' + ci + '_ARC']   || '',
                wound: kv1['CHAR' + ci + '_WOUND'] || '',
              })
            }
          }
        }
      }

      // ── CALL 2: world bible (separate, focused call) ───────────
      if (wantWb) {
        setMsg('Building your world\u2026')

        const WB_SECTIONS = 'Locations, Magic & Rules, Factions, Terminology, History & Lore, Creatures & Races, Politics & Power, Religion & Mythology'

        const prompt2 = [
          'You are a developmental editor helping a writer build a World Bible for their novel.',
          '',
          ideaContext,
          '',
          'Based on the idea above, identify 4-6 specific world-building elements that are clearly implied or would be most useful to document. Prioritize variety — use different sections where the idea warrants it. For each one, choose the best section from: ' + WB_SECTIONS,
          '',
          'Fill in this template. Replace ... with your answer. One line per field.',
          'Name: under 6 words. Body: 1-2 sentences, specific and usable. Section must exactly match one from the list above.',
          'Fields: populate the most relevant fields for that section type:',
          '  Locations → type, atmosphere, significance, inhabitants',
          '  Magic & Rules → how_it_works, limitations, who_can_use',
          '  Factions → goal, leadership, relationship_to_protagonist',
          '  Terminology → definition, used_by',
          '  History & Lore → when, what_happened, impact',
          '  Creatures & Races → appearance, abilities, culture',
          '  Politics & Power → type, influence, key_figures',
          '  Religion & Mythology → beliefs, practices, role_in_story',
          '',
          'WB1_SECTION: ...\nWB1_NAME: ...\nWB1_BODY: ...\nWB1_FIELDS: field1=value1; field2=value2\nWB2_SECTION: ...\nWB2_NAME: ...\nWB2_BODY: ...\nWB2_FIELDS: field1=value1; field2=value2\nWB3_SECTION: ...\nWB3_NAME: ...\nWB3_BODY: ...\nWB3_FIELDS: field1=value1; field2=value2\nWB4_SECTION: ...\nWB4_NAME: ...\nWB4_BODY: ...\nWB4_FIELDS: field1=value1; field2=value2\nWB5_SECTION: ...\nWB5_NAME: ...\nWB5_BODY: ...\nWB5_FIELDS: field1=value1; field2=value2\nWB6_SECTION: ...\nWB6_NAME: ...\nWB6_BODY: ...\nWB6_FIELDS: field1=value1; field2=value2',
        ].join('\n')

        const ctrl2 = new AbortController()
        const t2 = setTimeout(() => ctrl2.abort(), 30000)

        const resp2 = await QuillAI.fetch({
          method: 'POST', signal: ctrl2.signal,
          body: JSON.stringify({ model, max_tokens: 900, messages: [{ role: 'user', content: prompt2 }] })
        })
        clearTimeout(t2)
        const data2 = await resp2.json()
        if (data2.error) throw new Error(data2.error.message || 'API error')
        const kv2 = parseKV(data2.choices?.[0]?.message?.content || '')

        parsed.wbCards = []
        for (let wi = 1; wi <= 6; wi++) {
          const sec = kv2['WB' + wi + '_SECTION']
          const wbn = kv2['WB' + wi + '_NAME']
          if (sec && wbn) {
            // parse WBn_FIELDS: "field1=value1; field2=value2" into an object
            const fields = {}
            const fieldsRaw = kv2['WB' + wi + '_FIELDS'] || ''
            fieldsRaw.split(';').forEach(pair => {
              const eqIdx = pair.indexOf('=')
              if (eqIdx > 0) {
                const k = pair.slice(0, eqIdx).trim().toLowerCase().replace(/\s+/g, '_')
                const v = pair.slice(eqIdx + 1).trim()
                if (k && v && v !== '...') fields[k] = v
              }
            })
            parsed.wbCards.push({ section: WB_SECTIONS.split(', ').find(known => known.toLowerCase() === sec.toLowerCase()) || 'History & Lore', name: wbn, body: kv2['WB' + wi + '_BODY'] || '', fields })
          }
        }
      }
    }
    parsed._sections = sections
    return parsed
  }

  function renderPreview(data) {
    _preview = data
    const sections = data._sections
    const showSec = (id, key) => { const el = document.getElementById(id); if (el) el.style.display = sections.has(key) ? '' : 'none' }
    showSec('hp-section-novel',     'novel')
    showSec('hp-section-beats',     'beats')
    showSec('hp-section-characters','characters')
    showSec('hp-section-worldbible','worldbible')
    const n = data.novel || {}
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || '' }
    set('hp-logline', n.logline); set('hp-genre', n.genre)
    set('hp-themes', n.themes);   set('hp-pov', n.pov)
    set('hp-synopsis', n.synopsis)
    const beatsEl = document.getElementById('hp-beats')
    beatsEl.innerHTML = ''
    ;(data.beats || []).forEach(b => {
      const row = document.createElement('div')
      row.className = 'hp-beat-row'
      row.innerHTML = '<span class="hp-beat-label">' + esc(b.label) + '</span><textarea class="hp-field" data-beat-id="' + esc(b.id) + '" rows="2">' + esc(b.text || '') + '</textarea>'
      beatsEl.appendChild(row)
    })
    const charsEl = document.getElementById('hp-characters')
    charsEl.innerHTML = ''
    ;(data.characters || []).forEach((c, i) => {
      const card = document.createElement('div')
      card.className = 'hp-char-card'
      const fields = ['desc','want','need','fear','arc','wound'].map(f =>
        '<div class="hp-char-field"><div class="hp-char-field-label">' + f + '</div><input class="hp-char-field-val" data-char="' + i + '" data-field="' + f + '" value="' + esc(c[f]||'') + '" placeholder="' + f + '\u2026"></div>'
      ).join('')
      card.innerHTML = '<div class="hp-char-header"><input class="hp-char-name" data-char="' + i + '" data-field="name" value="' + esc(c.name||'') + '" placeholder="Name\u2026"><input class="hp-char-role" data-char="' + i + '" data-field="role" value="' + esc(c.role||'') + '" placeholder="Role\u2026"><button class="btn ghost sm" type="button" data-leave-out>Leave out</button></div><div class="hp-char-fields">' + fields + '</div>'
      charsEl.appendChild(card)
    })
    const wbEl = document.getElementById('hp-wb-cards')
    wbEl.innerHTML = ''
    if (!data.wbCards?.length) {
      wbEl.innerHTML = '<div class="hp-empty">Nothing suggested for the world.</div>'
    } else {
      data.wbCards.forEach((card, i) => {
        const el = document.createElement('div')
        el.className = 'hp-wb-card'
        el.innerHTML = '<div class="hp-wb-section-pill">' + esc(card.section) + '</div><div class="hp-wb-card-body"><input class="hp-wb-name" data-wb="' + i + '" data-field="name" value="' + esc(card.name||'') + '" placeholder="Card name…"><textarea class="hp-wb-body" data-wb="' + i + '" data-field="body" rows="2">' + esc(card.body||'') + '</textarea></div><button class="btn ghost sm" type="button" data-leave-out>Leave out</button>'
        wbEl.appendChild(el)
      })
    }
  }

  function readPreview() {
    if (!_preview) return _preview
    const get = id => { const el = document.getElementById(id); return el ? el.value.trim() : '' }

    // only overwrite novel if it was generated
    if (_preview.novel !== null) {
      _preview.novel = { logline: get('hp-logline'), genre: get('hp-genre'), themes: get('hp-themes'), pov: get('hp-pov'), synopsis: get('hp-synopsis') }
    }

    document.querySelectorAll('[data-beat-id]').forEach(el => {
      const beat = (_preview.beats || []).find(b => b.id === el.dataset.beatId)
      if (beat) beat.text = el.value.trim()
    })
    document.querySelectorAll('[data-char]').forEach(el => {
      const i = parseInt(el.dataset.char)
      if (_preview.characters?.[i]) _preview.characters[i][el.dataset.field] = el.value.trim()
    })

    // wb: read name+body from inputs but preserve section from _preview (it's a pill div, not an input)
    document.querySelectorAll('[data-wb]').forEach(el => {
      const i = parseInt(el.dataset.wb)
      if (_preview.wbCards?.[i] && el.dataset.field !== 'section') {
        _preview.wbCards[i][el.dataset.field] = el.value.trim()
      }
    })

    // Left out, or with the name cleared: not added.
    const kept = selector => [...document.querySelectorAll(selector)].map(el => !el.classList.contains('left-out'))
    const people = kept('#hp-characters .hp-char-card'), world = kept('#hp-wb-cards .hp-wb-card')
    return { ..._preview,
      beats: (_preview.beats || []).filter(beat => beat.text),
      characters: (_preview.characters || []).filter((c, i) => people[i] && c.name),
      wbCards: (_preview.wbCards || []).filter((c, i) => world[i] && c.name) }
  }

  function renderMd(text) {
    return String(text || '')
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
      .replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')
      .replace(/\*(.+?)\*/g,'<em>$1</em>')
      .replace(/\n/g,'<br>')
  }

  return { init, show, setDrawerOpen, suggest, renderPreview, readPreview }
})()

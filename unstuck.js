/* unstuck.js — "I'm stuck…": what to try for each kind of stuck, and where each job lives in
 * Quill. Quill has several tools that sound alike; this starts from the problem instead of the
 * feature and points to one place to start, with an alternative or two.
 *
 * Data only. renderer/help.js shows it (QuillHelp.open('stuck')) and turns each `action` into
 * opening that tool on the current novel, chapter or scene. test/unstuck.test.js checks that
 * every action is one the sheet knows how to run.
 *
 * Loaded as a plain script in the renderer (window.QuillUnstuck) and required by tests.
 */
;(function (root, factory) {
  const api = factory()
  if (typeof module !== 'undefined' && module.exports) module.exports = api
  else root.QuillUnstuck = api
})(typeof self !== 'undefined' ? self : globalThis, function () {
  // What each action needs: a novel, a chapter of it, or an open scene.
  const ACTIONS = {
    castAgendas: { needs: 'chapter', label: 'Cast agendas' },
    bridge:      { needs: 'novel',   label: 'Bridge' },
    buildScene:  { needs: 'scene',   label: 'Build a Scene' },
    newUnsorted: { needs: 'novel',   label: 'A scene in Unsorted' },
    caseTruth:   { needs: 'novel',   label: 'Case Builder' },
    threads:     { needs: 'novel',   label: 'Threads' },
    outliner:    { needs: 'novel',   label: 'Scenes' },
    freewrite:   { needs: 'novel',   label: 'Free write' },
    brainstorm:  { needs: 'novel',   label: 'Brainstorm' },
    sprint:      { needs: 'scene',   label: 'Sprint' },
    sceneNotes:  { needs: 'scene',   label: 'Scene notes' },
    characters:  { needs: 'novel',   label: 'Characters' },
    timeline:    { needs: 'novel',   label: 'Timeline' },
    craft:       { needs: '',        label: 'Craft' },
    guide:       { needs: '',        label: 'What’s what in Quill' },
  }

  const STUCK = [
    {
      id: 'next',
      label: 'I don’t know what happens next',
      nudge: 'Stop looking for the best next scene and list three possible ones. Start from what each character wants right now, and the scene is wherever two of those wants collide.',
      first: { action: 'castAgendas', label: 'Write down everyone’s agenda for this chapter', why: 'Then tick two characters and press Collide.' },
      more: [
        { action: 'bridge', label: 'Bridge from your last scene', why: 'Reads back where you are and chains scene cards toward the next scene you can see.' },
        { action: 'brainstorm', label: 'Ask Brainstorm for five rough options', why: 'Ask for possibilities, not answers, and keep the ones that spark.' },
      ],
    },
    {
      id: 'between',
      label: 'I know where I’m going, but not how to get there',
      nudge: 'Name the next scene you can see clearly. Then list what has to be true by the time you get there. The scenes in between are the ones that make those things true.',
      first: { action: 'bridge', label: 'Open Bridge', why: 'Lighthouse, what has to be true, then scene cards that follow from each other.' },
      more: [
        { action: 'newUnsorted', label: 'Draft the far scene first, in Unsorted', why: 'Writing the destination often shows you the road.' },
      ],
    },
    {
      id: 'scene',
      label: 'This scene isn’t working, or I don’t know what it’s for',
      nudge: 'Every scene changes something. Ask what’s different at the end, who wants what in the room, and what turns.',
      first: { action: 'buildScene', label: 'Think it through in Build a Scene', why: 'A free-write first, then who’s here, what each wants and what turns.' },
      more: [
        { action: 'brainstorm', label: 'Talk this scene over in Brainstorm', why: 'Paste the problem and ask questions back, not fixes.' },
        { action: 'sceneNotes', label: 'Jot what’s bothering you in Scene notes', why: 'Name the problem now and come back to it fresh.' },
      ],
    },
    {
      id: 'feel',
      label: 'I know what happens, but it falls flat on the page',
      nudge: 'Name the feeling the reader should leave with, and what your character would notice because of it. Then check that each moment causes the next one.',
      first: { action: 'craft', label: 'Open the Craft guides', why: 'Questions, reminders and examples for action, romance, suspense, arguments and quiet scenes.' },
      more: [
        { action: 'buildScene', label: 'Check what turns in Build a Scene', why: 'A flat scene often has nothing changing in it.' },
      ],
    },
    {
      id: 'middle',
      label: 'The middle is sagging',
      nudge: 'A middle wakes up when something turns: a reversal, an ally with a reason to lie, a clock that tightens, two threads that crash into each other.',
      first: { action: 'bridge', label: 'Pick a pressure in Bridge', why: 'Ten middle-wakers, each a question about your book rather than a trope.' },
      more: [
        { action: 'threads', label: 'Check your open threads', why: 'What is the reader worried about right now? If nothing, the next scene should give them something.' },
        { action: 'castAgendas', label: 'Look at who has gone quiet', why: 'An offstage character with an agenda is a turn waiting to happen.' },
      ],
    },
    {
      id: 'offstage',
      label: 'I don’t know what the other side is doing',
      nudge: 'Decide what really happened, and what the antagonists are doing now, without worrying how your hero finds out. Then they can act instead of waiting to be discovered.',
      first: { action: 'caseTruth', label: 'Write what really happened in the Case Builder', why: 'From the culprit’s side, step by step. The clues come from it later.' },
      more: [
        { action: 'castAgendas', label: 'Give the offstage characters agendas', why: 'Tick offstage: what are they doing meanwhile?' },
        { action: 'timeline', label: 'Put their moves on the Timeline', why: 'See their plan run alongside your hero’s week.' },
      ],
    },
    {
      id: 'mess',
      label: 'My head is full and it’s a mess',
      nudge: 'Get it out of your head before you sort it. Nothing has to be in order or any good yet.',
      first: { action: 'freewrite', label: 'Empty it into Free write', why: 'A card per topic. Sort later, or never.' },
      more: [
        { action: 'newUnsorted', label: 'Park a scene idea in Unsorted', why: 'A title and a line; drag it into a chapter when you know where it goes.' },
        { action: 'outliner', label: 'See the shape in Scenes', why: 'Every scene with its synopsis, so you can see what’s there and what isn’t.' },
      ],
    },
    {
      id: 'blank',
      label: 'I can’t face the blank page',
      nudge: 'Lower the bar. Write badly for fifteen minutes, leave a [stub] where you don’t know something, or write a scene you’re excited about, out of order.',
      first: { action: 'sprint', label: 'Start a short sprint', why: 'Fifteen minutes, then stop. Momentum beats quality today.' },
      more: [
        { action: 'newUnsorted', label: 'Write a scene you’re excited about, out of order', why: 'It goes in Unsorted until you know where it belongs.' },
      ],
    },
    {
      id: 'talk',
      label: 'I want to talk it through',
      nudge: 'Take one question or one character at a time, and ask for possibilities rather than a plan.',
      first: { action: 'brainstorm', label: 'Open Brainstorm for this novel', why: 'It has your novel as context; you choose what it sees.' },
      more: [],
    },
  ]

  // One home per job, so similar-sounding tools have a clear place.
  const HOMES = [
    { job: 'Raw thoughts, questions, rambling', home: 'Free write', action: 'freewrite', note: 'Scraps is for lines you’ll paste into scenes; Ideas is for books you haven’t started.' },
    { job: 'A scene you want but can’t place yet', home: 'Unsorted', action: 'newUnsorted', note: 'Drag it into a chapter in Scenes later.' },
    { job: 'What’s planned, in order', home: 'Scenes', action: 'outliner', note: 'Empty scenes with a synopsis are a plan. Switch to Cards to see them laid out by chapter.' },
    { job: 'What a scene is for', home: 'Build a Scene', action: 'buildScene', note: 'Who’s here, what each wants, what turns, then the scene’s beats.' },
    { job: 'What a character wants', home: 'Characters', action: 'characters', note: 'The sheet is the whole book; Cast agendas on chapter and act pages are right now; Build a Scene is this scene.' },
    { job: 'Questions the reader is holding', home: 'Threads', action: 'threads', note: 'On the Structure tab, beside the outline.' },
    { job: 'What really happened (the mystery)', home: 'Case Builder', action: 'caseTruth', note: 'The truth from the culprit’s side, then clues and the investigation.' },
    { job: 'When things happen in the story', home: 'Timeline', action: 'timeline', note: 'Events on a story calendar, with tracks.' },
    { job: 'Getting unstuck in the middle', home: 'Bridge', action: 'bridge', note: 'From your last scene to the next one you can see.' },
    { job: 'Talking it through', home: 'Brainstorm', action: 'brainstorm', note: 'One conversation per question works best.' },
  ]

  // Words that mean two things in Quill.
  const NAMES = [
    ['Story beats vs scene beats', 'Story beats are the novel’s turning points, on the Structure tab. Scene beats are the steps inside one scene, in the strip above the page (⌘O).'],
    ['Scenes, as a list or cards', 'The same scenes and synopses either way. Cards used to be the Board, and the list was the Outliner.'],
    ['Synopsis vs Summary', 'A scene’s synopsis is one line on what happens. A chapter’s Summary is a recap once it’s written. The novel’s Synopsis is the whole book.'],
  ]

  return { ACTIONS, STUCK, HOMES, NAMES }
})

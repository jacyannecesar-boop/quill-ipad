/* release-notes.js — What's new in Quill, newest first, in plain words. Shown from the ⋯ menu
 * and the Help menu (renderer/help.js, QuillHelp.open('news')); the ⋯ button shows a dot until
 * the newest entry has been seen.
 *
 * Add an entry with each change worth knowing about: what you can now do and where to find
 * it, not how it was built. test/release-notes.test.js keeps the list in order.
 *
 * Loaded as a plain script in the renderer (window.QuillReleaseNotes) and required by tests.
 */
;(function (root, factory) {
  const api = factory()
  if (typeof module !== 'undefined' && module.exports) module.exports = api
  else root.QuillReleaseNotes = api
})(typeof self !== 'undefined' ? self : globalThis, function () {
  const NOTES = [
    { date: '2026-12-22', title: 'Three looks for Quill', items: [
      'Choose how Quill looks in Settings → Appearance. Commonplace gives every project its own colour and shows novels as book covers. Night desk puts dark green tools around a bright page. Classic is the look you know. ⌘⇧L moves to the next one, and the moon button still switches light and dark.',
      'Scenes in Commonplace open with a large first letter in the project’s colour. It’s only decoration, so your text, copies and exports are unchanged. Turn it off in Settings → Appearance; each device has its own setting.',
      'In Commonplace and Night desk the dashboard opens with the last sentence you wrote, then all your projects and your last two weeks. The six-month map is one click below.',
      'The journal page lists your latest entries, with the day, the mood and how each one begins.',
      'Mood is now one button that opens the choices. Tab from a title goes straight to the page, and Shift+Tab goes back through tags and mood.',
      'Wider Board columns, one matching set of icons, and titles no longer cut off the tails of letters like y and g.',
    ] },
    { date: '2026-12-05', title: 'This week, new fun facts, and the selection colour', items: [
      'The dashboard compares the last 7 days with the 7 before. This month against last month is still in View History.',
      'New fun facts in View History: when your novel reaches its goal at your recent pace, how long it would be as a paperback, your hardest-won and fastest scenes, how your prose has changed from the first third to the last, which characters share the most scenes and who’s been gone a while, and the senses on the page.',
      'Fun facts about your planning: whether planned scenes come faster, plans still waiting for prose, open threads, structure beats with no scene, and synopses still to write.',
      'Quill now notes the days you actually change a scene’s words (not just open it), and fun facts name the scene you’ve reworked on the most days. This starts counting today.',
      'Selected text is highlighted in your theme colour, matching the iPad’s own highlight.',
    ] },
    { date: '2026-11-30', title: 'Fixes for the iPad, and this page', items: [
      'I’m stuck… and Cast agendas now work on the iPad. They did nothing there before.',
      'What’s new: this list, in the ⋯ menu and the Help menu. A dot on ⋯ means there’s something you haven’t seen.',
    ] },
    { date: '2026-11-29', title: 'Getting unstuck, and month by month', items: [
      'I’m stuck… (⋯ menu, Help menu, Structure tab): pick what’s blocking you and it opens the tool that helps. A second tab shows where each kind of note belongs.',
      'Cast agendas on chapter and act pages: what each character wants, what’s in the way and their next move, including anyone offstage. Collide turns two clashing wants into a scene.',
      'Character sheets show each character’s agendas through the book.',
      'View History compares this month with last month up to the same day, and steps back through every month you’ve written. The dashboard shows the change too.',
      'Restore from Recovery puts back every file it can if a restore fails partway, and names any it couldn’t.',
    ] },
    { date: '2026-11-26', title: 'Streaks', items: [
      'Your longest streak no longer breaks in two when the clocks change.',
    ] },
    { date: '2026-11-25', title: 'Faster typing', items: [
      'Typing in long scenes is faster, and selecting text on the iPad is smoother.',
      'iPad: no more blank space below the text when the page is zoomed.',
    ] },
    { date: '2026-11-22', title: 'Grammar on the iPad', items: [
      'iPad: tap a grammar underline to see the suggestion. The word count of a selection shows at the top.',
    ] },
    { date: '2026-11-21', title: 'Bridge, Threads and Unsorted', items: [
      'Bridge (Structure tab): a worksheet for getting from your last scene to the next one you can see.',
      'Open threads: the questions your reader is holding, where each is raised and answered. AI can find them in your draft; you choose what to keep.',
      'AI can draft scene synopses and find timeline events for the chapters you choose.',
      '+ Scene in Unsorted, for scenes that don’t have a chapter yet.',
      'iPad: drag with a mouse or trackpad.',
    ] },
    { date: '2026-11-18', title: 'In-story documents', items: [
      'Insets set apart letters, notes and text messages inside a scene.',
      'Bold shows properly in the Lora font.',
    ] },
    { date: '2026-11-17', title: 'Free write', items: [
      'Free write: topic cards for your thinking about a novel, on their own tab and beside the Structure outline.',
      'The Structure tab reads as an outline.',
    ] },
    { date: '2026-11-16', title: 'Backups and exports', items: [
      'Bring In Changes follows renamed and moved scenes, and lets you pick between two versions side by side.',
      '[Stubs] are left out of Read Draft and manuscript exports.',
      'iPad: the export sheet closes after Save to Files, and Read Draft fits its pages.',
    ] },
    { date: '2026-11-13', title: 'Bringing in changes from the other device', items: [
      'Bring In Changes also brings the other device’s words today, time in each novel, and achievements, then backs up.',
    ] },
    { date: '2026-11-11', title: 'Quill on the iPhone', items: [
      'A phone layout for the web app. It opens on the dashboard.',
    ] },
    { date: '2026-11-10', title: 'Journals and reopening', items: [
      'Journal statistics on the journal page and each folder in it.',
      'Scenes reopen where you left off.',
      'iPad: synonyms load reliably, and from the selection toolbar.',
    ] },
  ]

  const latest = () => NOTES[0]?.date || ''
  // Whether anything is newer than the date last seen.
  const hasUnseen = seen => Boolean(latest()) && latest() > String(seen || '')

  return { NOTES, latest, hasUnseen }
})

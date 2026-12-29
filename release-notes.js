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
    { date: '2026-12-29', title: 'A simpler project list', items: [
      'Novels, Journals and Scratch are now the headings in the sidebar, and each still opens and closes. The Projects heading above them is gone.',
      'To start a project, use the folder button at the top of the sidebar.',
      'The painted tiles now always stay at the foot of the sidebar.',
    ] },
    { date: '2026-12-29', title: 'Square tiles on the book pipeline', items: [
      'In Author HQ, each book on the pipeline is now a square tile with a bigger cover and its title underneath. Drag a tile to another stage, or use the arrows beside its cover.',
    ] },
    { date: '2026-12-29', title: 'Pirate and sea-fantasy covers for your ideas', items: [
      'Ten new drawings: a siren on the rocks, his false reflection, a merman with a pearl, a sea dragon, a kraken, a drowned god, a sunken temple, a ghost galleon, a black flag and a sea map. On an idea’s ⋯ menu, choose Change cover… and look under Pirates and the deep.',
    ] },
    { date: '2026-12-29', title: 'Craft guides for attraction and disclosures', items: [
      'Choose “a spark of attraction” in Craft for noticing, wanting and hiding it, before anything happens between them.',
      'Choose “a confession or a reveal” for secrets: why now, how it comes out, how much they hold back, and how the other person takes it.',
    ] },
    { date: '2026-12-29', title: 'Craft guides for magical compulsion, openings, point of view and your world', items: [
      'Choose “a scene of magical compulsion” in Craft for cards on vampire blood, glamour, commands and bonds: the rules, how it feels from inside, resisting, desire you can’t trust, and what happens afterwards.',
      'The Skills group has three more: an opening or an ending, writing in a close point of view, and a scene that explains your world.',
    ] },
    { date: '2026-12-29', title: 'Craft guides for setting, character and pacing', items: [
      'The “I’m writing” menu in Craft has a new Skills group: a vivid setting, a memorable character and a well-paced scene. Each has its own questions, reminders, fixes, examples and practice.',
    ] },
    { date: '2026-12-28', title: 'A Craft guide for mystery scenes', items: [
      'Choose “a mystery scene” in Craft for cards on planting clues, false leads, interviews, talking through a theory, and playing fair. Its examples are from The Moonstone and Sherlock Holmes.',
    ] },
    { date: '2026-12-28', title: 'Craft is a deck of cards', items: [
      'Say what you’re writing, pick a pile (Ask yourself, Remember, Fix it, Examples or Practise) and read one card at a time. Move with the buttons, the arrow keys or a swipe.',
      'Example cards highlight the phrases their notes talk about.',
      'Keep up to six cards in your hand. They also show in the Craft tab of the Reference panel (⌘R), beside your scene.',
      'Importing exercises and examples is under Imports, at the top right.',
    ] },
    { date: '2026-12-28', title: 'Download a book from Style Study', items: [
      'Each book on your shelf has a Download EPUB button. You get the original file if Quill can still find it. If not, Quill rebuilds one from the text it kept, with chapters and italics but no cover or pictures.',
    ] },
    { date: '2026-12-28', title: 'A Craft guide for erotic scenes', items: [
      'Craft has a seventh guide, Erotic scenes: building the wait, power and consent, choosing your words, and what happens afterwards.',
    ] },
    { date: '2026-12-28', title: 'Examples from your own books in Craft', items: [
      'Craft can import examples as well as exercises: passages from novels you like, with notes on how they work. Open Craft → Exercises and imports, and press Import….',
      'Imported examples come first in the guides they suit. The classic ones are folded away beneath them.',
    ] },
    { date: '2026-12-28', title: 'Import exercises into Craft', items: [
      'Craft has an Exercises tab. Press Import exercises… to add a file of exercises, such as ones from a craft book you own. They stay in your library.',
      'Exercises that suit a kind of scene also show in that guide, and in the Reference panel.',
      'Write this opens a page with the task above it. What you write is kept as you go, and Save puts it in Style Lab’s Recent reps.',
    ] },
    { date: '2026-12-28', title: 'Turn a passage into its own scene', items: [
      'Select a passage and choose Move to new scene from the right-click menu or the ⋯ menu. It leaves the scene you’re in and becomes a new one right after it, with its formatting, comments and revision notes.',
      'With nothing selected, Split scene here moves everything after the cursor.',
      'You stay where you are, so you can move several passages in a row. Open and Undo appear at the foot of the page, and a snapshot of the scene is kept.',
    ] },
    { date: '2026-12-28', title: 'Moving text isn’t writing', items: [
      'Fixed: moving a passage from one scene to another, or to another place in the same scene, counted it as words written in the dashboard, your daily goal and View history. Only new words and real cuts count now.',
    ] },
    { date: '2026-12-28', title: 'Undo and Redo buttons', items: [
      'Undo and Redo are on the toolbar, left of Bold, when you’re in a scene, a journal entry or a whole chapter. On the iPhone they’re at the top of the ⋯ menu.',
      'They dim when there’s nothing to take back, and they work with the iPad’s keyboard put away.',
    ] },
    { date: '2026-12-28', title: 'Smoother typewriter scrolling', items: [
      'Fixed: with typewriter scrolling on, adding to the middle of a scene made the page crawl while you typed and lurch when you paused. The line you’re on now glides to its place and stays there.',
      'Fixed: at some window widths, the page hopped down a row and back each time Quill saved.',
    ] },
    { date: '2026-12-28', title: 'Craft guides for the scene you’re writing', items: [
      'Craft has six guides: action and fights, emotional register, romance and intimacy, suspense and dread, dialogue and arguments, and quiet and grief scenes. Open it from the open book in the strip at the left.',
      'Each has questions to ask before you write, reminders, what to try when it isn’t working, and short passages from classic novels with notes on how they work.',
      'To keep a guide beside your scene, open the Reference panel (⌘R) and choose Craft.',
      'Add passages from books you love to any guide, on the guide itself or from Style Lab’s Saved passages.',
    ] },
    { date: '2026-12-28', title: 'Word counts after a restore', items: [
      'Fixed: restoring one novel from a ZIP counted the words it brought back as written that day.',
      'Dashboard → View history → Fix a day’s count lets you correct any of the last 30 days. Your streak and daily goal follow.',
    ] },
    { date: '2026-12-27', title: 'Saving on the iPad is safer', items: [
      'Fixed: after a while in the background, the iPad could cut Quill off from its storage. Backups failed with a “database connection is closing” message, and new writing wasn’t being saved. Quill now reconnects by itself.',
      'If saving ever does stop working, Quill tells you and offers a backup. Back Up Now works even then, and Quill won’t reload for an update while anything is unsaved.',
      'Fixed: Restore ZIP… in the Recovery Center opened its window behind the Recovery Center.',
    ] },
    { date: '2026-12-27', title: 'Daily word counts on every dashboard', items: [
      'Commonplace and Night desk: point at any bar in the last two weeks, or tap it on the iPad, to see that day’s word count. It works for the last six months too, as it does in Classic.',
    ] },
    { date: '2026-12-27', title: 'Clearer planning pages', items: [
      'Structure shows your whole story at once: the acts side by side, with every beat in view. Tap a beat to write in it. 3-act, Romance arc and Fantasy romance are at the top, and Fantasy romance runs the quest and the romance across all four acts.',
      'Revision notes has its own page, where Manuscript Audit was. Your notes are on the left, and the one you pick opens in full with the passage it belongs to. Mark it done and the next one opens. The automatic checks are under Checks.',
      'Scenes replaces the Outliner and the Board: the same scenes, as a List or as Cards.',
      'Characters shows which chapters each person is in. Tap a card to open it. Delete is now at the bottom of the character’s own page.',
      'Overview opens with your logline and a Keep writing button that takes you back to your last scene.',
      'On all of these, things you use now and then, like exporting, are under •••.',
      'Fixed: “Revising” is readable in dark themes, and Scene Beats closes when you open a journal entry.',
    ] },
    { date: '2026-12-27', title: 'Painted-tile themes', items: [
      'Five new pairs of themes, each with its own hand-drawn tiles along the top of the dashboard and the foot of the sidebar. They are in Settings → Appearance → Theme, and work in Classic, Commonplace and Night desk.',
      'Sicilian: lemons, blue and terracotta. Santa Barbara: bougainvillea and mission arches over the ocean. Rosewater: roses, bats and a staked heart. Jacaranda: purple blossoms and moons. Hunter: a tabby, a lemon tree that is trying and the wharf dolphin.',
      'Each has a night version: Sicilian night, After sunset, Vampire, Jacaranda dusk and Crimson, which has a crimson door, a vial of antivenom, and a knife and stake. The moon button switches between the two.',
      'In Commonplace, these themes use their own color instead of each novel’s. Your novels’ colors still mark their cards.',
    ] },
    { date: '2026-12-27', title: 'Steadier typing on the iPad', items: [
      'iPad: a fix for the screen flashing with every letter after you switch windows and come back.',
      'iPad: the line you’re typing stays above the on-screen keyboard, even at the end of a scene.',
    ] },
    { date: '2026-12-24', title: 'Ideas, reorganized', items: [
      'Catch an idea in seconds: type it at the top of Ideas and press Enter. It waits in Loose bits until you drag it onto a book, or press ⋯ to choose one. Pictures can be pasted or dropped in too.',
      'Each book idea opens as a Board, with columns for People, Relationship, Conflict, World, Scenes & lines and Ending, and Mood across the top. Your notes, fragments, tags and pictures are all there; fragments Quill can’t place wait in To sort.',
      'Book ideas have covers. Choose from 31 drawings, including romantasy and urban fantasy sets, or use your own picture: ⋯, then Change cover.',
      'Start this novel replaces Hatch and no longer needs AI. Tick what comes along, and the idea stays in Ideas, linked to its novel.',
      'Shelved ideas are now under Resting, at the bottom of the page. Moving or deleting something in Ideas offers Undo.',
      'Small icon buttons in Style Lab, such as the ✕ that removes a highlight, respond to clicks again.',
    ] },
    { date: '2026-12-24', title: 'Copy a scene, or the whole manuscript on iPhone', items: [
      'Copy scene puts the whole scene on the clipboard: the two-pages button at the right of the toolbar, or Copy scene in the ⋯ menu (on iPhone, only the menu). Italics and bold come along; revision notes stay behind.',
      'iPhone: open a novel and tap Copy manuscript, above its chapters, to copy every written scene with its chapter headings.',
      'Read Draft and the manuscript exports now include chapters that aren’t in an act. In a novel with acts, they used to be left out.',
    ] },
    { date: '2026-12-22', title: 'Hide either side of the sidebar', items: [
      'The icon strip and the project list now hide separately. Two buttons at the left of the toolbar do it: the first for the strip (⌘⇧\\), the second for the project list (⌘\\). Quill remembers how you left them.',
      'Leaving focus mode brings the sidebar back the way it was.',
    ] },
    { date: '2026-12-22', title: 'Reach every chapter, crop your art, moods from AI', items: [
      'On the Board, each act has a scroll bar you can drag to reach all its chapters. It stays at the bottom of the screen while you’re in that act.',
      'Crop concept art: open an image and press Crop image. The original is kept, so you can change the crop or go back to the whole image.',
      'Draft synopses with AI now suggests a mood for each scene too, and it colours the scene’s card on the Board. Change it before you save. A mood you already set is kept.',
    ] },
    { date: '2026-12-22', title: 'One sidebar for every look', items: [
      'Every look now has the strip of icons down the left: Home, Search, Ideas, Style Lab and Author HQ at the top; light or dark, Recovery, Trash and Settings at the bottom. The rest of the sidebar is just your projects.',
      'Inside a novel, Write, Plan and Studio are tabs in every look.',
      'Ideas has its own page: a card for each idea, grouped Hot, Developing and Shelved. Drag a card to another group, or press ⋯ to rename, duplicate or delete it.',
      'Recent reps, Saved lines and Saved passages are buttons at the top of Style Lab.',
      'In Commonplace and Night desk the dashboard has its big greeting back, then the card for the one novel you’re on, with a line from your draft below it. The dots on the card switch novels.',
      'The two-week chart now draws every day in proportion. Strong days used to look as tall as your best.',
    ] },
    { date: '2026-12-22', title: 'Three looks for Quill', items: [
      'Choose how Quill looks in Settings → Appearance. Commonplace gives every project its own colour and runs it through the sidebar and pages. Night desk puts dark green tools around a bright page. Classic is the look you know. ⌘⇧L moves to the next one, and the moon button still switches light and dark.',
      'Scenes in Commonplace open with a large first letter in the project’s colour. It’s only decoration, so your text, copies and exports are unchanged. Turn it off in Settings → Appearance; each device has its own setting.',
      'In Commonplace and Night desk the dashboard shows your last two weeks as bars. The six-month map is one click below.',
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

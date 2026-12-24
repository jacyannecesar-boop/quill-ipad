/* copy-text.js — Copy scene (the toolbar and the ⋯ menu) and, on the iPhone, Copy manuscript
 * (tree.js), which stands in for Read Draft there.
 *
 * Both put two forms on the clipboard: HTML, so italics and headings survive a paste into
 * Notes, Docs or Word, and plain text without Markdown for everything else.
 */
const CopyText = (() => {
  const say = message => Dnd.undoToast(message, null, 3000)

  // `source` is Markdown, or a promise of it. Safari only allows a clipboard write that starts
  // inside the tap, so the write begins at once and is handed a promise for text still being
  // gathered: awaiting the text first would be refused on the iPhone and iPad.
  async function copy(source, name) {
    const built = Promise.resolve(source).then(md => {
      const plain = window.QuillMd.renderMarkdownText(md || '')
      if (!plain) throw Object.assign(new Error('Nothing written yet.'), { empty: true })
      return { md, plain, html: window.QuillMd.renderMarkdownHtml(md) }
    })
    built.catch(() => {})   // reported below; the clipboard may never look at it
    try {
      try {
        const as = (type, key) => built.then(result => new Blob([result[key]], { type }))
        await navigator.clipboard.write([new ClipboardItem({
          'text/plain': as('text/plain', 'plain'),
          'text/html': as('text/html', 'html'),
        })])
      } catch {
        await navigator.clipboard.writeText((await built).plain)
      }
      const words = QuillWords.countPlain((await built).md)
      say(`${name} copied (${words.toLocaleString()} word${words === 1 ? '' : 's'}).`)
      return true
    } catch (error) {
      if (error?.stay) return false   // the writer chose to stay with an unsaved scene
      say(error?.empty ? 'Nothing to copy yet.' : `Couldn’t copy the ${name.toLowerCase()}.`)
      return false
    }
  }

  // The open scene as it stands in the editor, saved or not. [Stubs] stay: this is the whole
  // scene, not an export. Revision notes are left out.
  function scene() {
    return copy(window.QuillEditor.getMarkdown(), 'Scene')
  }

  // Title, part and chapter headings, and every written scene, as Copy prose on Read Draft.
  function manuscript(novelPath) {
    return copy((async () => {
      await App.flushPendingWork()
      const meta = await window.quill.getFolderMeta(novelPath).catch(() => ({}))
      return (await Landing.buildProseMd(novelPath, meta.folder_title || ''))?.md
    })(), 'Manuscript')
  }

  document.getElementById('copy-scene-btn').addEventListener('click', scene)
  document.getElementById('more-copy-scene').addEventListener('click', scene)

  return { scene, manuscript }
})()

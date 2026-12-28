/* passage-move.js — "Move to new scene": the selected passage becomes a scene of its own right
 * after this one; with nothing selected, "Split scene here" moves everything after the cursor.
 *
 * The new scene is written first (main.js, scene-from-passage) and only then does the passage
 * leave this one, so a failure can leave it in both scenes but never in neither.
 */
const PassageMove = (() => {
  let _busy = false
  const say = message => Dnd.undoToast(message, null, 5000)
  const REASONS = {
    nothing: 'Select a passage, or put the cursor where the new scene should begin.',
    everything: 'That’s the whole scene. Leave something behind, or rename the scene instead.',
  }

  const label = () => window.QuillEditor.editor()?.state.selection.empty === false ? 'Move to new scene…' : 'Split scene here…'

  function available() {
    return Editor.inNovelScene() && document.getElementById('toolbar')?.dataset.view === 'editor'
  }

  // For the right-click menu: '' unless the pointer is over the scene's own text.
  function contextLabel(x, y) {
    const over = document.elementFromPoint(x, y)
    return available() && over?.closest('#entry-body') && !over.closest('.rv-note-body') ? label() : ''
  }

  function labelMenu() {
    const text = document.getElementById('more-move-passage-label')
    if (text) text.textContent = label()
  }

  // A title to start from: the passage's opening words.
  function suggestTitle(text) {
    const first = text.replace(/\[[^\]\n]*\]/g, ' ').split('\n').map(line => line.trim()).find(line => /[\p{L}\p{N}]/u.test(line)) || ''
    const words = first.split(/\s+/)
    return words.slice(0, 6).join(' ').replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')
  }

  async function start() {
    if (_busy) return
    if (!available()) { say('Open a scene in a novel first.'); return }
    _busy = true
    let frozen = false
    try {
      const rel = Editor.currentPath()
      const plan = window.QuillEditor.planPassageMove(Comments.all())
      if (!plan.ok) { say(REASONS[plan.reason]); return }
      const words = QuillWords.countPlain(plan.text)
      const title = await App.requestName({
        title: plan.split ? 'Split scene here' : 'Move to new scene',
        message: `${words.toLocaleString()} word${words === 1 ? '' : 's'} will move to a new scene right after this one. What should it be called?`,
        value: suggestTitle(plan.text),
        confirmLabel: plan.split ? 'Split' : 'Move',
      })
      if (title === null) return
      Editor.freeze(); frozen = true
      await App.flushPendingWork()
      if (Editor.currentPath() !== rel) return
      const leaving = Comments.all().filter(comment => plan.commentIds.includes(comment.id))
      const made = await window.quill.sceneFromPassage({ rel, title, body: plan.markdown, comments: plan.comments })
        .catch(error => ({ ok: false, error: error.message }))
      if (!made?.ok) { alert(`The passage was not moved. ${made?.error || ''}`.trim()); return }
      if (Editor.currentPath() !== rel || !plan.apply()) {
        await Tree.refresh()
        say(`“${made.title}” was made, but this scene changed meanwhile and still has the passage.`)
        return
      }
      Comments.drop(plan.commentIds)
      const saved = await Editor.save()
      await Comments.flush()
      await Tree.refresh()
      if (!saved) { say(`Moved to “${made.title}”. This scene isn’t saved yet; Quill keeps trying.`); return }
      Dnd.undoToast(`Moved to “${made.title}”.`, () => undo({ rel, plan, made, leaving }), 12000, () => App.openFile(made.path))
    } catch (error) {
      if (!error?.stay) alert(`The passage could not be moved. ${error.message}`)
    } finally {
      if (frozen) { Editor.unfreeze(); backToText() }
      _busy = false
    }
  }

  // The caret returns to where the passage was, ready for the next one. On a touch screen that
  // would raise the keyboard, so there only the "words selected" count is brought up to date.
  function backToText() {
    if (!available()) return
    const touch = navigator.maxTouchPoints > 0 && window.matchMedia?.('(pointer: coarse)').matches
    if (!touch) window.QuillEditor.focus()
    document.dispatchEvent(new Event('selectionchange'))
  }

  // Puts the passage back, then trashes the new scene. Neither may have been edited since.
  async function undo({ rel, plan, made, leaving }) {
    if (_busy) return
    _busy = true
    try {
      if (Editor.currentPath() !== rel || !available()) await App.openFile(rel)
      else await App.flushPendingWork()
      const there = await window.quill.getFile(made.path).catch(() => null)
      const same = there && there.body.trim() === plan.markdown.trim()
      if (!same || Editor.currentPath() !== rel || !plan.restore()) {
        say('One of the two scenes has changed since, so nothing was undone.')
        return
      }
      Comments.putBack(leaving)
      if (!(await Editor.save())) { say('The passage is back, but this scene isn’t saved yet. The new scene was kept.'); return }
      await Comments.flush()
      await window.quill.delete(made.path)
      await Tree.refresh()
      say('The passage is back where it was.')
    } catch (error) {
      if (!error?.stay) alert(`That could not be undone. ${error.message}`)
    } finally { _busy = false }
  }

  document.getElementById('more-move-passage').addEventListener('click', start)

  return { start, contextLabel, labelMenu }
})()

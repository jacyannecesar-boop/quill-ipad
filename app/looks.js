/* looks.js — colour maths for the looks (renderer/looks.css).
 *
 * Commonplace takes its colours from the open project. The writer can pick any project colour,
 * so the shades used for text and behind text are worked out here to stay readable.
 * Plain script in the renderer (window.QuillLooks) and required by tests.
 */
;(function (root, factory) {
  const api = factory()
  if (typeof module !== 'undefined' && module.exports) module.exports = api
  else root.QuillLooks = api
})(typeof self !== 'undefined' ? self : globalThis, function () {
  const LOOKS = {
    classic: { label: 'Classic' },
    common: { label: 'Commonplace' },
    night: { label: 'Night desk' },
  }
  // Projects without a colour of their own; '' is no project (dashboard, Style Lab, Ideas).
  const DEFAULT_COLORS = { journal: '#8b3a5a', '': '#2d6a4f' }

  const HEX = /^#[0-9a-f]{6}$/i
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
  const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')
  const mix = (a, b, t) => hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t))
  function luminance(color) {
    const [r, g, b] = rgb(color).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  function contrast(a, b) {
    const x = luminance(a), y = luminance(b)
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
  }
  // The nearest shade of `color`, moving toward `toward`, that passes `ok`.
  function shift(color, toward, ok) {
    for (let t = 0; t < 1; t += 0.04) { const c = mix(color, toward, t); if (ok(c)) return c }
    return toward
  }

  /** White or near-black, whichever reads better on `color`. */
  function textOn(color) {
    return contrast('#ffffff', color) >= contrast('#141216', color) ? '#ffffff' : '#141216'
  }

  function projectColor(project) {
    if (HEX.test(project?.project_color || '')) return project.project_color
    return DEFAULT_COLORS[project?.folder_type] || DEFAULT_COLORS['']
  }

  /** Shades of a project colour on a page background:
   *  ink   text and icons, readable on the page, the tint and the stronger tint
   *  on    text on top of ink
   *  deep  the project header, readable under white text
   *  tint  the sidebar and cards; tint2 its hover */
  function shades(color, bg, dark) {
    if (!HEX.test(color)) color = DEFAULT_COLORS['']
    if (!HEX.test(bg)) bg = dark ? '#19181b' : '#ffffff'
    const deep = shift(color, '#000000', c => contrast(c, '#ffffff') >= (dark ? 7 : 5))
    // Tint from the deep shade, so a pale or near-white project colour still tints the page.
    const tint = mix(bg, deep, dark ? 0.22 : 0.11)
    const tint2 = mix(bg, deep, dark ? 0.36 : 0.18)
    const ink = shift(color, dark ? '#ffffff' : '#000000', c => [bg, tint, tint2].every(b => contrast(c, b) >= 5))
    return { ink, on: textOn(ink), deep, tint, tint2 }
  }

  return { LOOKS, DEFAULT_COLORS, projectColor, shades, contrast, textOn }
})

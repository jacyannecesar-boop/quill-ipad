/* xlsx-read.js — read a spreadsheet into sheets of cell values, for the KDP report import.
 *
 * An .xlsx is a ZIP of XML files. The ZIP is read from its central directory and each entry is
 * inflated with the browser's DecompressionStream('deflate-raw') (Electron's Chromium and iPad
 * Safari both have it), so there's no library to ship. A .csv is read as one sheet.
 *
 *   XlsxRead.read(file) → Promise<[{ name, rows: [[value, …], …] }]>
 * Numbers come back as numbers; dates stay Excel serials (author-sales.js converts them).
 */
const XlsxRead = (() => {
  const td = new TextDecoder()

  function unzipIndex(buf) {
    const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength)
    // End of central directory: the last 22+ bytes, signature 0x06054b50.
    let eocd = -1
    for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (v.getUint32(i, true) === 0x06054b50) { eocd = i; break }
    if (eocd < 0) throw new Error('Not an Excel (.xlsx) file.')
    const count = v.getUint16(eocd + 10, true)
    let p = v.getUint32(eocd + 16, true)
    const entries = new Map()
    for (let n = 0; n < count; n++) {
      if (v.getUint32(p, true) !== 0x02014b50) break
      const method = v.getUint16(p + 10, true)
      const size = v.getUint32(p + 20, true)
      const nameLen = v.getUint16(p + 28, true), extraLen = v.getUint16(p + 30, true), commentLen = v.getUint16(p + 32, true)
      const local = v.getUint32(p + 42, true)
      const name = td.decode(buf.subarray(p + 46, p + 46 + nameLen))
      entries.set(name, { method, size, local })
      p += 46 + nameLen + extraLen + commentLen
    }
    return entries
  }

  async function entryText(buf, e) {
    const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength)
    const start = e.local + 30 + v.getUint16(e.local + 26, true) + v.getUint16(e.local + 28, true)
    const data = buf.subarray(start, start + e.size)
    if (e.method === 0) return td.decode(data)
    if (e.method !== 8) throw new Error('This spreadsheet uses a compression Quill can’t read.')
    const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
    return await new Response(stream).text()
  }

  const xml = text => new DOMParser().parseFromString(text, 'application/xml')
  const kids = (node, tag) => [...node.getElementsByTagName(tag)]

  // "C12" → column 2 (0-based).
  function colIndex(ref) {
    const letters = String(ref || '').match(/^[A-Z]+/)?.[0] || 'A'
    let n = 0
    for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64)
    return n - 1
  }

  async function readXlsx(buf) {
    const entries = unzipIndex(buf)
    const get = async name => entries.has(name) ? entryText(buf, entries.get(name)) : null
    const shared = []
    const ss = await get('xl/sharedStrings.xml')
    if (ss) for (const si of kids(xml(ss), 'si')) shared.push(kids(si, 't').map(t => t.textContent).join(''))
    const wb = xml(await get('xl/workbook.xml') || '<workbook/>')
    const rels = xml(await get('xl/_rels/workbook.xml.rels') || '<Relationships/>')
    const target = new Map(kids(rels, 'Relationship').map(r => [r.getAttribute('Id'), r.getAttribute('Target')]))
    const sheets = []
    for (const s of kids(wb, 'sheet')) {
      const rid = s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id')
      let file = target.get(rid) || ''
      file = file.startsWith('/') ? file.slice(1) : 'xl/' + file.replace(/^\.\//, '')
      const text = await get(file)
      if (!text) continue
      const rows = []
      for (const row of kids(xml(text), 'row')) {
        const out = []
        for (const c of kids(row, 'c')) {
          const t = c.getAttribute('t')
          const raw = c.getElementsByTagName('v')[0]?.textContent ?? ''
          let val
          if (t === 's') val = shared[Number(raw)] ?? ''
          else if (t === 'inlineStr') val = kids(c, 't').map(x => x.textContent).join('')
          else if (t === 'str' || t === 'b' || t === 'e') val = raw
          else val = raw === '' ? '' : Number(raw)
          out[colIndex(c.getAttribute('r'))] = val
        }
        rows[Number(row.getAttribute('r')) - 1 || rows.length] = out
      }
      sheets.push({ name: s.getAttribute('name') || 'Sheet', rows: rows.filter(Boolean).map(r => Array.from(r, x => x ?? '')) })
    }
    return sheets
  }

  // RFC 4180-ish: quoted fields, doubled quotes, commas or tabs.
  function readCsv(text, name) {
    const sep = (text.split('\n')[0].match(/\t/g) || []).length > (text.split('\n')[0].match(/,/g) || []).length ? '\t' : ','
    const rows = []
    let row = [], cell = '', q = false
    for (let i = 0; i < text.length; i++) {
      const ch = text[i]
      if (q) {
        if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++ } else if (ch === '"') q = false; else cell += ch
      } else if (ch === '"') q = true
      else if (ch === sep) { row.push(cell); cell = '' }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = '' }
      else cell += ch
    }
    if (cell || row.length) { row.push(cell); rows.push(row) }
    return [{ name: name.replace(/\.[^.]+$/, ''), rows }]
  }

  async function read(file) {
    const buf = new Uint8Array(await file.arrayBuffer())
    if (/\.(csv|tsv|txt)$/i.test(file.name)) return readCsv(td.decode(buf), file.name)
    return readXlsx(buf)
  }

  return { read, readXlsx, readCsv }
})()

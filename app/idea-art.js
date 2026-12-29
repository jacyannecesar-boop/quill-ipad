/* idea-art.js — cover drawings for ideas that have no picture of their own.
 *
 * QuillIdeaArt.svg('castle') is one drawing; LIST is every one, in the order the picker shows.
 * Drawn on 320×200. A card shows the middle of it (about y 48 to 152), the picker shows it all,
 * so the subject sits in the middle band. Names are saved on ideas (idea.cover): never rename one.
 *
 * To add one, draw it here and put its name in GROUPS (test/idea-art.test.js checks both). New
 * groups go last: ORIGINAL is the start of LIST, and ideas from before covers pick from it.
 */
const QuillIdeaArt = (() => {
  // Shapes shared by several drawings.
  const both = shapes => `${shapes}<g transform="matrix(-1 0 0 1 320 0)">${shapes}</g>`   // the same on both sides of the middle
  const STARS = '<g fill="#fff" opacity=".8"><circle cx="24" cy="60" r="1.6"/><circle cx="58" cy="34" r="1.3"/><circle cx="78" cy="74" r="1.7"/><circle cx="108" cy="52" r="1.2"/><circle cx="214" cy="40" r="1.4"/><circle cx="246" cy="66" r="1.7"/><circle cx="282" cy="50" r="1.3"/><circle cx="300" cy="82" r="1.5"/><circle cx="140" cy="28" r="1.3"/><circle cx="40" cy="96" r="1.2"/></g>'

  // A tail or tentacle through these points, `from` wide at the first and `to` wide at the last.
  function limb(points, from, to) {
    const at = i => points[Math.max(0, Math.min(points.length - 1, i))]
    const line = []
    for (let i = 0; i < points.length - 1; i++) {
      for (let step = 0; step < 8; step++) {
        const t = step / 8
        line.push([0, 1].map(k => { const [a, b, c, d] = [at(i - 1)[k], at(i)[k], at(i + 1)[k], at(i + 2)[k]]
          return (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t) / 2 }))
      }
    }
    line.push(at(points.length - 1))
    const edge = side => line.map(([x, y], i) => {
      const [px, py] = line[Math.max(0, i - 1)], [nx, ny] = line[Math.min(line.length - 1, i + 1)]
      const wide = side * (from + (to - from) * i / (line.length - 1)) / 2 / (Math.hypot(nx - px, ny - py) || 1)
      return `${(x - (ny - py) * wide).toFixed(1)} ${(y + (nx - px) * wide).toFixed(1)}`
    })
    return `M${edge(1).join('L')}L${edge(-1).reverse().join('L')}z`
  }

  // The siren, against the light with no drawn features (they look wrong this flat). His figure is
  // four heads (26 each) from crown to hips, middle at x 130, crown at y 30, hips at y 122.
  const SIREN_TORSO = '<path d="M123 48C124 57 121 60 115 62 108 64 104 66 104 71 105 77 107 81 108 86 110 95 114 101 115 107 115 114 114 118 116 125H144C146 118 145 114 145 107 146 101 150 95 152 86 153 81 155 77 156 71 156 66 152 64 145 62 139 60 136 57 136 48z"/>'
  // In profile, looking right, with his neck.
  const SIREN_PROFILE = `<g transform="translate(130 56) scale(.52) translate(-148 -86)"><g fill="#4a1c3a"><path d="M150 32q-8-8-22-6 6 4 8 8-12-4-22 2 10 2 13 7-10 2-14 12 8-4 13-2-6 7-4 17 5-6 11-6-2 8 3 14 4-3 8-3z"/></g>
    <path d="M164 44c2 4 4 8 4 12 0 2-1 3 0 5l6 7c1 2-1 3-4 3l1 3c0 1-1 1-2 1.500 2 .5 2.500 2 1 3.500-1 1-1 2 0 4 0 4-3 5-7 4-3 1-5 2-6 5v20h-21c3-10 2-18-1-26-8-8-10-20-6-32 6-12 26-16 35-10z" fill="#17132e"/>
    <path d="M151 60 136 42q-2 8 0 13l-12-4q0 8 7 13l-8 3q8 9 22 5z" fill="#2fa79b"/><path d="m148 63-11-15M146 66l-17-9M145 69l-16-1" stroke="#126266" stroke-width="1.500"/>
    <path d="M166 50q3-5 0-10 1-9-14-10-14-2-22 8-5 8-2 16 6-3 9-8 0 5-1 8 7-3 11-9 1 4 0 8 7-3 9-9 2 4 1 7 5-3 6-7 2 2 3 6z" fill="#6b2a50"/><path d="M134 40q8-7 18-6M143 44q6-6 13-5" stroke="#a3547c" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M148 74v5" stroke="#d6a243"/><circle cx="148" cy="81" r="2.300" fill="#fff6e4"/></g>`
  // From the front: middle at 160, chin at 91.
  const SIREN_FRONT = `<path d="M160 15q-24 0-26 24-1 12 3 24l5 8h36l5-8q4-12 3-24-2-24-26-24z" fill="#2a1226"/>
    ${both('<path d="M140 55 118 41q1 9 6 13l-11 1q4 8 11 9l-6 6q12 4 23-3z" fill="#2fa79b"/><path d="m139 58-16-11M139 61l-20-4M139 64l-16 3" stroke="#126266" stroke-width="1.300" fill="none"/>')}
    <path d="M148 74h24v24h-24z" fill="#17132e"/><path d="M138 40c-1 9-1 16 1 23 1 6 2 10 4 14l10 11c4 4 10 4 14 0l10-11c2-4 3-8 4-14 2-7 2-14 1-23z" fill="#2b2147"/><path d="M160 40v51q-4 0-7-3l-10-11c-2-4-3-8-4-14-2-7-2-14-1-23z" fill="#231b3d"/>
    <path d="M165 15q-8-5-17 0-13 4-15 18-2 8 1 15-1 9 4 16 3-7 3-14 5-4 7-10 1 6-1 11 8-5 11-13 2 6 0 11 8-4 11-12 3 7 8 11 1 8 4 16 5-7 4-16 3-8 1-16-3-14-21-17z" fill="#4a1c3a"/><path d="M151 18q-11 6-12 21M159 19q-9 8-9 20M168 19q-2 9 3 18M175 23q7 6 6 15" stroke="#8f3f62" stroke-width="1.800" fill="none" stroke-linecap="round"/>
    <path d="M139 69v5" stroke="#d6a243"/><circle cx="139" cy="76" r="2.200" fill="#fff6e4"/>`

  // name: [label, background from top to bottom, shapes]
  const ART = {
    lighthouse: ['Lighthouse', ['#22355a', '#6d6086', '#e3936a'], `
      <path d="M223 82 0 26v84z" fill="#ffe9a8" opacity=".45"/>
      <path d="M0 160q70-14 150-6t170-8v54H0z" fill="#27405a"/><path d="M0 178q90-10 170 0t150-6v28H0z" fill="#182b41"/>
      <path d="M150 200q12-44 66-48t104 24v24z" fill="#171c28"/>
      <path d="m212 92-7 64h36l-7-64z" fill="#efe6da"/><path d="m224 92 1 64h16l-7-64z" fill="#b9a9a8"/>
      <path d="m210 112-2 20h30l-2-20z" fill="#a43c37"/><path d="m224 112 .5 20H238l-2-20z" fill="#7c2a2d"/>
      <path d="M212 72h22v20h-22z" fill="#ffe7a0"/><path d="M207 91h32v5h-32zM209 72l14-13 14 13zM222 72h2v20h-2z" fill="#2a2430"/>`],
    castle: ['Moonlit castle', ['#141a3c', '#39366b', '#8a6a94'], `
      <circle cx="92" cy="80" r="26" fill="#f3ecd2"/><circle cx="84" cy="74" r="5" fill="#dcd2b4"/><circle cx="99" cy="89" r="4" fill="#dcd2b4"/>
      <path d="M0 150 60 116l56 32 60-40 80 42 64-30v80H0z" fill="#4a4274"/>
      <path d="M150 200q8-52 60-54t88 54z" fill="#17162e"/>
      <path d="M180 100h16v54h-16zM204 78h20v76h-20zM232 92h16v62h-16zM190 118h50v36h-50z" fill="#25234a"/>
      <path d="M176 101 188 74l12 27zM200 79l14-33 14 33zM228 93l12-28 12 28z" fill="#5b2c4e"/>
      <path d="M216 78h8v76h-8zM242 92h6v62h-6zM190 100h6v54h-6z" fill="#191835"/>
      <path d="M210 96h6v10h-6zM185 112h5v9h-5zM237 106h5v9h-5zM212 134q6-9 12 0v20h-12z" fill="#ffcf73"/>
      <path d="M0 176q90-22 160 2t160-6v28H0z" fill="#0f0f22"/>`],
    forest: ['Lantern in the forest', ['#0f2a2c', '#2c5a50', '#9fb377'], `
      <g fill="#3d6d5b"><path d="M40 0h14v170H40zM118 0h10v160h-10zM196 0h11v160h-11zM268 0h13v170h-13z"/></g>
      <path d="M0 150q160-22 320 0v50H0z" fill="#1d4238"/>
      <path d="M150 146q-34 26-74 54h150q-40-28-60-54z" fill="#c2a56c"/><path d="M160 146q4 30 30 54h36q-40-28-60-54z" fill="#957a4d"/>
      <circle cx="160" cy="112" r="46" fill="#ffd98a" opacity=".2"/><circle cx="160" cy="116" r="24" fill="#ffd98a" opacity=".35"/>
      <path d="M145 104q8-16 16 0l7 46h-28z" fill="#1a2024"/><circle cx="153" cy="94" r="7" fill="#1a2024"/>
      <path d="M162 112h12v2h-12z" fill="#1a2024"/><path d="M170 114h9v13h-9z" fill="#ffe19a"/><path d="M169 112h11v3h-11zM169 126h11v3h-11z" fill="#3a2b1b"/>
      <g fill="#0b1f1f"><path d="M-6 0h34l-6 200H-10zM78 0h24l-5 200H74zM222 0h26l8 200h-28zM294 0h34v200h-24z"/><path d="M20 60 62 36l2 4-42 34zM96 74l28-22 2 3-29 30zM226 66l-34-20-2 4 37 28z"/></g>
      <path d="M0 178q40-16 78 6t90 10 80-10 72-2v22H0z" fill="#0a1a19"/>`],
    ship: ['Ship in a storm', ['#1b2430', '#43566a', '#8fa3a8'], `
      <path d="M0 40q60-26 120-6t120-12 80 14V0H0z" fill="#131a24"/><path d="m262 34-20 40 14-3-18 40 40-50-15 3 14-30z" fill="#f7eebd"/>
      <path d="M0 146q50-26 104-6t110-6 106 4v62H0z" fill="#3a6070"/>
      <g transform="rotate(-9 150 130)"><path d="M92 122h112q-8 32-28 34h-56q-20-2-28-34z" fill="#5c3527"/><path d="M92 122h112l-3 9H94z" fill="#83503a"/>
        <path d="M122 52h3v70h-3zM156 42h4v80h-4z" fill="#2c1c17"/><path d="M124 58q28 20 0 54h-24q18-26 24-54z" fill="#e8ddc6"/><path d="M160 48q40 26 2 64h-28q30-28 26-64z" fill="#f4ecd9"/><path d="M160 48q40 26 2 64h-7q28-34 5-64z" fill="#c9bba0"/><path d="m160 42 20 6-20 6z" fill="#a83a35"/></g>
      <path d="M0 164q36-30 78-8t82-2 84 4 76-10v52H0z" fill="#234654"/><path d="M52 150q20-6 32 10M212 152q22-8 36 8" stroke="#dfe9e6" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M0 186q60-20 130-2t190-8v24H0z" fill="#142d38"/>`],
    crown: ['Crown of wasps', ['#2e1d3d', '#6b2f52'], `
      <circle cx="160" cy="104" r="68" fill="#e8b04a" opacity=".18"/>
      <path d="m106 130-7-46 30 23 31-41 31 41 30-23-7 46z" fill="#e2a93f"/><path d="m160 66 31 41 30-23-7 46h-54z" fill="#b97a2b"/>
      <path d="M104 133h112v13H104z" fill="#8a541f"/><g fill="#a2334d"><circle cx="124" cy="139" r="4"/><circle cx="160" cy="139" r="5"/><circle cx="196" cy="139" r="4"/></g>
      ${[[98, 78, 20], [160, 58, 0], [222, 78, -20], [60, 112, 35], [262, 106, -35], [250, 60, -10]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><g fill="#fff" opacity=".65"><ellipse cx="-4" cy="-8" rx="4" ry="9" transform="rotate(-25)"/><ellipse cx="4" cy="-8" rx="4" ry="9" transform="rotate(25)"/></g><ellipse rx="10" ry="5.5" fill="#241527"/><path d="M-3-5h3V5h-3zM4-4.5h2.5v9H4z" fill="#f0bd4d"/></g>`).join('')}`],
    dragon: ['Dragon over mountains', ['#5a1e2e', '#c4533b', '#f3b562'], `
      <circle cx="226" cy="112" r="34" fill="#ffe2a0"/>
      <path d="m0 158 52-46 40 34 50-52 56 56 40-30 82 44v36H0z" fill="#8a3438"/><path d="m142 94 56 56-32-10z" fill="#6c2730"/>
      <path d="m0 176 70-34 60 32 74-26 116 38v14H0z" fill="#2b1420"/>
      <path d="M168 104 214 46q-2 12 4 18 10-2 18 6-10 2-10 12-12-2-16 8-12 0-24 18z" fill="#4a1a26"/>
      <g fill="#24101b"><path d="M46 126q30 14 58-4 26-18 54-20 26 0 40-14 6-14 20-18l-4-12 12 9 5-9 3 12q12 4 20 14l-9 2 5 5-16-1q-8-2-12 4-6 20-28 30-20 10-46 6-28-2-52 12-28 10-50-16z"/><path d="m46 126-12-16 22 6z"/>
        <path d="M172 106Q160 62 108 42q8 12 6 24-14 0-20 12 14 0 18 12-10 4-10 14 14-4 22 6 22-8 48-4z"/><path d="m150 120-6 18 8-4 4 6 6-22zM186 114l0 16 7-5 6 4 0-20z"/><path d="m120 112 5-9 6 6 6-9 6 6"/></g>
      <path d="M170 104Q150 72 110 46M166 102Q140 82 98 78M164 104q-26-10-58 0" stroke="#5e2230" stroke-width="1.8" fill="none"/>
      <circle cx="234" cy="73" r="2" fill="#ffd772"/>`],
    stage: ['Empty stage', ['#160f18', '#2c1522'], `
      <path d="M160 0 82 158h156z" fill="#f6dfb0" opacity=".28"/><path d="M0 150h320v50H0z" fill="#3a2119"/><ellipse cx="160" cy="154" rx="80" ry="12" fill="#f6dfb0" opacity=".6"/>
      <path d="M0 0h74q-4 70 6 110t-16 90H0zM320 0h-74q4 70-6 110t16 90h64z" fill="#8c1f2f"/>
      <path d="M22 0q-6 100 4 200M50 0q-4 90 8 200M298 0q6 100-4 200M270 0q4 90-8 200" stroke="#5e1221" stroke-width="8" fill="none"/>
      <circle cx="160" cy="84" r="9" fill="#1a1016"/><path d="M160 92q14 2 16 26l10 38h-52l10-38q2-24 16-26z" fill="#1a1016"/>`],
    mask: ['Masquerade', ['#1d1433', '#4b2358', '#8c3a63'], `
      <g fill="#f4c768" opacity=".5"><circle cx="40" cy="60" r="7"/><circle cx="78" cy="128" r="5"/><circle cx="284" cy="70" r="8"/><circle cx="250" cy="136" r="5"/><circle cx="60" cy="96" r="3"/><circle cx="296" cy="112" r="4"/></g>
      <path d="M232 104q34-34 26-70-18 22-34 26 2-20-8-36-14 26-18 60z" fill="#2f8a84"/><path d="M234 100q20-30 22-58M212 84q6-24 2-48" stroke="#9fd8c4" stroke-width="2" fill="none"/>
      <path d="M80 92q40-24 80-4 40-20 80 4-2 48-40 48-26 0-40-24-14 24-40 24-38 0-40-48z" fill="#e2b04e"/><path d="M160 88q40-20 80 4-2 48-40 48-26 0-40-24z" fill="#b17d2f"/>
      <path d="M100 106q22-16 42 4-18 16-42-4zM220 106q-22-16-42 4 18 16 42-4z" fill="#1c1029"/>
      <path d="M90 94q34-16 66 0M230 94q-34-16-66 0" stroke="#fff0c0" stroke-width="2" fill="none"/><path d="m160 92 6 8-6 9-6-9z" fill="#b3324b"/>
      <path d="M82 104q-34 20-28 60M238 104q34 20 24 60" stroke="#b3324b" stroke-width="4" fill="none"/>`],
    dagger: ['Dagger and roses', ['#2a0f1a', '#6a1f33'], `
      <g transform="rotate(-76 160 100) translate(0 14) scale(1.12) translate(-17 -14)"><path d="m160 14 9 96h-18z" fill="#e7e9ec"/><path d="m160 14 9 96h-9z" fill="#a4abb6"/><path d="M134 108h52v8h-52z" fill="#d6a243"/><path d="M154 116h12v38h-12z" fill="#3c2016"/><path d="M154 122h12v3h-12zM154 132h12v3h-12zM154 142h12v3h-12z" fill="#d6a243"/><circle cx="160" cy="159" r="7" fill="#d6a243"/></g>
      <path d="M112 134q70 10 120-34M152 140q50 4 86-22M84 116q40 34 90 22" stroke="#3f6a45" stroke-width="4" fill="none"/>
      <g fill="#4f8253"><path d="M176 134q4-20 24-20-4 20-24 20zM196 130q18-2 22 14-18 2-22-14zM124 108q-2-18 14-24 6 18-14 24zM66 136q-2-14 14-16 0 14-14 16z"/></g>
      ${[[112, 132, 1], [152, 140, .78], [84, 116, .7]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})"><circle r="20" fill="#8e1830"/><path d="M-20 0a20 20 0 0 1 34-14q-8 22-34 14z" fill="#d63a52"/><path d="M-12 14Q8 16 18-6 22 14 2 20z" fill="#b3233f"/><path d="M-9-2q4-11 14-7 6 8-2 13-9 3-12-6z" fill="#e8596c"/><path d="M-3-1q4-5 7 0-1 5-6 3z" fill="#8e1830"/></g>`).join('')}`],
    books: ['Logbook by candlelight', ['#3a2a22', '#6b4a31'], `
      <circle cx="252" cy="70" r="82" fill="#f2b45c" opacity=".26"/><path d="M0 138h320v62H0z" fill="#2a1c16"/>
      <path d="m52 74 98-9 7 76-98 11z" fill="#efe2c6"/><path d="m150 65 7 76-14 2-6-77z" fill="#d3bf98"/><g stroke="#8b7658" stroke-width="2"><path d="m66 92 66-6M67 103l66-6M68 114l52-5M69 125l64-6M70 136l38-4"/></g>
      <path d="m170 82 78 6-7 66-77-9z" fill="#8a332e"/><path d="m170 82-6 63 8 1 6-63z" fill="#5f211f"/><path d="m186 92 53 4-6 48-52-6z" fill="none" stroke="#d8a15a" stroke-width="2"/>
      <path d="M262 82h13v52h-13z" fill="#f4ead2"/><path d="M270 82h5v52h-5z" fill="#cdbb97"/><path d="M268 54q12 15 0 25-12-10 0-25z" fill="#ffd772"/><path d="M268 65q5 8 0 13-5-5 0-13z" fill="#fff5cf"/><ellipse cx="268" cy="137" rx="24" ry="6" fill="#b98a48"/>`],
    street: ['City in the rain', ['#1a2140', '#4a3b6b', '#c0627a'], `
      <g fill="#2b2a52"><path d="M118 70h30v90h-30zM170 60h34v100h-34z"/></g>
      <path d="M0 20h72v150H0zM76 48h44v112H76zM202 44h42v116h-42zM248 14h72v156h-72z" fill="#171a35"/>
      <g fill="#ffcf73"><path d="M14 52h12v16H14zM40 52h12v16H40zM14 84h12v16H14zM88 74h9v12h-9zM104 98h9v12h-9zM212 70h9v12h-9zM228 94h9v12h-9zM264 58h12v16h-12zM290 88h12v16h-12zM264 118h12v16h-12z"/></g><path d="M40 84h12v16H40zM88 98h9v12h-9zM290 58h12v16h-12z" fill="#4d4f80"/>
      <path d="M0 158h320v42H0z" fill="#10132a"/><path d="M130 158h60l70 42H60z" fill="#2c2f57"/><path d="M150 164h18l8 36h-34z" fill="#e88a7c" opacity=".35"/>
      <path d="M134 98q26-30 52 0z" fill="#c8324a"/><path d="M160 83q18 0 26 15h-26z" fill="#8f2137"/><path d="M159 98h2v24h-2z" fill="#0b0d1e"/><circle cx="154" cy="107" r="6" fill="#0b0d1e"/><path d="M147 114h14l7 40h-26z" fill="#0b0d1e"/><path d="M148 154h4v9h-4zM157 154h4v9h-4z" fill="#0b0d1e"/>
      <g stroke="#cfd6f2" stroke-width="1.5" opacity=".45"><path d="m30 20-6 22M96 14l-6 22M136 52l-5 20M206 20l-6 22M236 118l-5 20M290 34l-6 22M66 116l-5 20M110 130l-5 20M196 126l-5 20M306 130l-5 20M254 74l-5 20M58 52l-5 20"/></g>`],
    greenhouse: ['Greenhouse in frost', ['#a9c3d6', '#dbe6ea', '#f3dfd6'], `
      <path d="m0 130 50-34 44 26 60-40 70 44 46-22 50 24v72H0z" fill="#b5cad4"/><path d="M0 146q160-16 320 0v54H0z" fill="#f7fafa"/>
      <path d="M92 98h136v56H92z" fill="#fbe7b4"/><path d="M92 98q68-66 136 0z" fill="#d7ece4"/><path d="M160 65q42 0 68 33h-68z" fill="#b4d5cc"/>
      <g fill="#3f7a55"><path d="M100 154q-2-30 12-42 12 14 8 42zM124 154q0-22 10-30 10 10 8 30zM186 154q-2-28 12-38 12 12 8 38zM208 154q0-20 8-28 9 10 7 28z"/></g><g fill="#c23b55"><circle cx="110" cy="122" r="4"/><circle cx="198" cy="126" r="4"/><circle cx="134" cy="134" r="3"/><circle cx="215" cy="136" r="3"/></g>
      <path d="M150 116h20v38h-20z" fill="#8fbcae"/><g fill="none" stroke="#39535c" stroke-width="3"><path d="M92 98h136v56H92zM92 98q68-66 136 0M126 74v80M194 74v80M160 65v33M150 154v-38h20v38"/></g>
      <path d="M0 170q80-20 150-8t170-4v42H0z" fill="#e2ecef"/><g fill="#fff"><circle cx="40" cy="70" r="3"/><circle cx="72" cy="104" r="2.5"/><circle cx="264" cy="66" r="3"/><circle cx="290" cy="110" r="2.5"/><circle cx="248" cy="124" r="2"/><circle cx="24" cy="116" r="2"/><circle cx="60" cy="50" r="2"/></g>`],
    letter: ['Two rings and a letter', ['#c9a98f', '#a87d6b'], `
      <path d="M0 0h320v200H0z" fill="#7c4a45" opacity=".55"/><path d="m64 70 130-20 16 84-130 22z" fill="#3b1f22" opacity=".35"/>
      <path d="m60 64 130-20 16 84-130 22z" fill="#f5ead6"/><path d="m60 64 80 38 50-58z" fill="#e3d2b4"/><path d="m60 64 80 38 50-58" fill="none" stroke="#b99f7a" stroke-width="2"/>
      <circle cx="140" cy="103" r="12" fill="#a3263a"/><circle cx="138" cy="101" r="7" fill="#c74354" stroke="#e07a83" stroke-width="1.5"/>
      <ellipse cx="238" cy="126" rx="26" ry="20" fill="none" stroke="#4a2529" stroke-width="8" opacity=".45"/><ellipse cx="234" cy="120" rx="26" ry="20" fill="none" stroke="#c99232" stroke-width="8"/><path d="M210 114a26 20 0 0 1 32-13" fill="none" stroke="#ffe39b" stroke-width="4" stroke-linecap="round"/>
      <ellipse cx="262" cy="104" rx="20" ry="16" fill="none" stroke="#d8dbe2" stroke-width="6"/><path d="M244 100a20 16 0 0 1 24-11" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="m262 72 11 8-11 13-11-13z" fill="#8fd4e0"/><path d="m262 72 11 8-11 13z" fill="#4d9fb4"/>`],
    house: ['One lit window', ['#2b3a4f', '#5f6b7d', '#a99a94'], `
      <path d="M0 130q80-34 160-12t160-10v92H0z" fill="#3e4a58"/>
      <path d="M116 92h92v66h-92z" fill="#232935"/><path d="M178 92h30v66h-30z" fill="#181d28"/><path d="m106 94 32-38h54l28 38z" fill="#141822"/><path d="M186 46h12v26h-12z" fill="#232935"/><path d="M142 74 154 58l12 16v18h-24z" fill="#2d3543"/>
      <path d="M149 74h10v12h-10z" fill="#ffd06b"/><path d="M153.5 74h1.2v12h-1.2z" fill="#232935"/><circle cx="154" cy="80" r="20" fill="#ffd06b" opacity=".18"/>
      <g fill="#0f131c"><path d="M126 104h12v16h-12zM164 104h12v16h-12zM188 104h11v16h-11zM126 130h12v14h-12zM148 128h13v30h-13zM188 130h11v14h-11z"/></g>
      <path d="M0 160q90-16 170-4t150-8v52H0z" fill="#161b24"/><path d="M152 158h12l34 42h-60z" fill="#5b5f66"/>
      <g stroke="#10141c" fill="none" stroke-linecap="round"><path d="M262 172q-6-44 2-78" stroke-width="8"/><path d="M262 124q-22-8-30-30M264 104q18-8 24-30M264 96q-10-16-6-32M280 88q12 0 18-10M242 112q-12 2-18-4" stroke-width="4"/><path d="M56 176q4-34-2-58" stroke-width="6"/><path d="M55 136q16-8 20-22M54 122q-14-6-18-22" stroke-width="3"/></g>`],
    salt: ['Salt flats', ['#c5dbe2', '#f4ddcf', '#e8b9a4'], `
      <circle cx="82" cy="78" r="18" fill="#fff3d9"/><path d="M0 116h320v84H0z" fill="#b2cbce"/>
      <g fill="#eef3f1"><path d="M12 130h84l-12 18H-8zM112 130h84l4 18H100zM212 130h90l22 18H216zM-14 156h96l-14 30H-40zM98 156h104l6 30H86zM218 156h110l20 30H224z"/></g>
      <path d="m26 128 22-38 22 38zM224 130l28-50 28 50z" fill="#fff"/><path d="m48 90 22 38H54zM252 80l28 50h-20z" fill="#d3bdb4"/>
      <g fill="#40323d"><circle cx="146" cy="82" r="6"/><path d="M139 90h14l10 48h-34z"/><circle cx="176" cy="88" r="6"/><path d="M169 96h14l9 44h-32z"/></g><path d="M139 90h14l3 14h-20z" fill="#a23f4a"/><path d="M169 96h14l3 13h-19z" fill="#3e6f86"/><path d="m129 138-20 5h50l4-5zM160 140l-20 5h48l4-5z" fill="#93adb1"/>`],
    // Romantasy
    wings: ['Winged stranger', ['#1b1440', '#573a78', '#c97f94'], `
      ${STARS}<circle cx="160" cy="96" r="50" fill="#f6e3c5"/><circle cx="160" cy="96" r="62" fill="#f6e3c5" opacity=".16"/>
      ${both('<path d="M163 100q18-10 30-34 24-20 66-20-4 18-20 24 4 14-16 18 2 14-18 16 0 12-18 12-12 8-24 6z" fill="#1d1230"/><path d="M168 104q24-8 36-32M176 110q26-6 44-28M182 116q24-2 40-14" fill="none" stroke="#4d3568" stroke-width="2.5" stroke-linecap="round"/>')}
      <circle cx="160" cy="84" r="7" fill="#120a1f"/><path d="M151 93h18l3 28 12 45h-48l12-45z" fill="#120a1f"/><path d="m160 118 14 48h-10z" fill="#7a2140"/>
      <path d="M0 184q60-10 96-14l30-10h68l30 12q50 6 96 10v18H0z" fill="#150e25"/>`],
    throne: ['Throne of thorns', ['#0c1d20', '#1f3a38', '#4a4f3c'], `
      <path d="M130 0h60l54 170H76z" fill="#ffe2a0" opacity=".14"/><path d="M70 172h180l22 28H48z" fill="#0c1716"/><path d="M92 158h136l14 14H78z" fill="#16282a"/>
      <path d="M130 134V80l9-20 8 14 13-28 13 28 8-14 9 20v54z" fill="#c4933e"/><path d="M160 46l13 28 8-14 9 20v54h-30z" fill="#97692a"/>
      <path d="M140 128V88q20-20 40 0v40z" fill="#7d1b34"/><path d="M160 78q12 0 20 10v40h-20z" fill="#5d1127"/>
      <path d="M122 126h76v14h-76z" fill="#a12543"/><path d="M118 106h12v52h-12zM190 106h12v52h-12z" fill="#b5822f"/><path d="M126 140h68v18h-68z" fill="#7a5220"/><circle cx="124" cy="104" r="7" fill="#dcae55"/><circle cx="196" cy="104" r="7" fill="#dcae55"/>
      <g fill="none" stroke="#28452c" stroke-width="5" stroke-linecap="round"><path d="M88 166q28-10 26-44t18-62M232 166q-28-10-24-48t-20-56M96 162q40 4 62-6M224 162q-30 4-50-4"/></g>
      <path d="m112 132-10-4 9-4zM116 104l-10-5 11-2zM126 76l-9-7 11 1zM208 128l10-4-9-4zM206 100l10-5-11-2zM196 76l9-7-11 1z" fill="#28452c"/>
      ${[[112, 146, 9], [120, 90, 7], [210, 142, 9], [202, 88, 7], [140, 160, 8], [184, 160, 7]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#c02f4b"/><circle cx="${x - 1}" cy="${y - 1}" r="${r * .45}" fill="#ec6f7f"/>`).join('')}`],
    sword: ['Sword in the stone', ['#10233f', '#2f5a78', '#a9c4b4'], `
      ${STARS}<path d="M0 142 52 96l44 38 40-26 50 34 46-46 88 50v52H0z" fill="#274a5f"/><path d="M124 0h72l34 170H90z" fill="#e4f6ff" opacity=".2"/>
      <path d="M0 164q80-20 160-8t160-4v48H0z" fill="#173127"/>
      <path d="M154 78h6v62h-6z" fill="#dcebf2"/><path d="M160 78h6v62h-6z" fill="#93b2c4"/><path d="M134 72h52v8h-52z" fill="#dba844"/><circle cx="134" cy="76" r="5" fill="#f0c968"/><circle cx="186" cy="76" r="5" fill="#f0c968"/><path d="M156 54h8v18h-8z" fill="#5a2a45"/><circle cx="160" cy="51" r="6" fill="#dba844"/><circle cx="160" cy="51" r="2.6" fill="#59d2c8"/>
      <path d="m106 170 16-34 26-10 32 4 24 14 14 26z" fill="#5f6f78"/><path d="m148 126 32 4 24 14 14 26h-56z" fill="#45525c"/><path d="M151 126h18l-9 8z" fill="#1d272e"/>
      <g fill="none" stroke="#315b3b" stroke-width="4" stroke-linecap="round"><path d="M100 172q14-28 44-30M222 172q-14-22-34-24"/></g>
      ${[[118, 150], [134, 143], [206, 154], [104, 164], [218, 168]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#f1e7ef"/><circle cx="${x}" cy="${y}" r="2.4" fill="#e0a24a"/>`).join('')}`],
    stag: ['White stag', ['#122a35', '#2c5862', '#8fb0a0'], `
      <circle cx="160" cy="88" r="48" fill="#eef3dc" opacity=".28"/><circle cx="160" cy="88" r="62" fill="#eef3dc" opacity=".12"/>
      <g fill="#0d2029"><path d="M22 0h18v200H18zM74 0h11l3 200H70zM240 0h12l3 200h-18zM286 0h17l4 200h-24z"/></g>
      <g fill="none" stroke="#f3ead2" stroke-width="5" stroke-linecap="round">${both('<path d="M167 100q4-20 24-26 20-8 18-32M190 75q18 0 28-14M178 82q-4-14 4-26M207 60q10-4 12-16"/>')}</g>
      <path d="M144 136q-6 26-34 64h100q-28-38-34-64z" fill="#d9dfd2"/><path d="M160 136h16q6 26 34 64h-50z" fill="#b3c0b8"/>
      ${both('<path d="M172 108q16-10 26-4-6 14-24 14z" fill="#d9dfd2"/><path d="M177 110q9-6 15-3-5 7-14 7z" fill="#b98f8c"/>')}
      <path d="M144 104q16-12 32 0 2 20-8 44-8 8-16 0-10-24-8-44z" fill="#f7f7ee"/><path d="M160 98q8 0 16 6 2 20-8 44-4 4-8 4z" fill="#d5ddd2"/>
      <circle cx="150" cy="117" r="3" fill="#1a2a30"/><circle cx="170" cy="117" r="3" fill="#1a2a30"/><path d="M154 142h12l-6 7z" fill="#33424a"/><path d="m160 100 3 6-3 6-3-6z" fill="#e8b64c"/>
      <g fill="#fff4b8"><circle cx="102" cy="128" r="2.5"/><circle cx="224" cy="118" r="2.5"/><circle cx="92" cy="86" r="2"/><circle cx="234" cy="146" r="2"/><circle cx="118" cy="154" r="2"/></g>`],
    portal: ['Door to the fae', ['#14202e', '#26463f', '#3d5f3e'], `
      <g fill="#0f1a20"><path d="M10 0h22v200H4zM66 0h13l3 200H62zM244 0h13l3 200h-20zM290 0h22l4 200h-32z"/></g>
      <circle cx="160" cy="104" r="78" fill="#ffc9a8" opacity=".16"/><path d="M126 164V92a34 34 0 0 1 68 0v72z" fill="#f3a48f"/><path d="M126 112V92a34 34 0 0 1 68 0v20z" fill="#7b5fa6"/><path d="M126 112h68v14h-68z" fill="#c67fa3"/>
      <circle cx="172" cy="86" r="8" fill="#fff0cc"/><circle cx="145" cy="78" r="1.6" fill="#fff"/><circle cx="153" cy="92" r="1.4" fill="#fff"/><path d="m126 134 18-20 14 14 14-22 22 26v32h-68z" fill="#5b4a86"/><path d="M151 164q2-20 10-30 0 14 14 30z" fill="#ffe3b0"/>
      <path d="M108 168V92a52 52 0 0 1 104 0v76h-18V92a34 34 0 0 0-68 0v76z" fill="#8d978f"/><path d="M160 40a52 52 0 0 1 52 52v76h-18V92a34 34 0 0 0-34-34z" fill="#66726f"/>
      <g stroke="#4c5857" stroke-width="2"><path d="M108 112h18M108 136h18M194 112h18M194 136h18M121 58l12 13M199 58l-12 13M160 40v18"/></g>
      <path d="M0 172q90-14 160-6t160-2v36H0z" fill="#1b3324"/><path d="M136 200q8-20 16-34h18q10 16 20 34z" fill="#cba873"/>
      <path d="M110 166q-10-40 4-74 8-28 32-42" fill="none" stroke="#35603a" stroke-width="5" stroke-linecap="round"/>
      ${[[108, 156, '#f2b7c6'], [106, 134, '#fff0e0'], [109, 112, '#e98aa6'], [113, 90, '#fff0e0'], [122, 70, '#f2b7c6'], [138, 55, '#e98aa6'], [154, 47, '#fff0e0'], [213, 160, '#e98aa6'], [220, 170, '#fff0e0']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="7" fill="${c}"/><circle cx="${x}" cy="${y}" r="2.5" fill="#d9943f"/>`).join('')}`],
    starcourt: ['Court of stars', ['#0d1238', '#2b2f72', '#7c5fa3'], `
      ${STARS}<path d="M160 46a27 27 0 1 0 22 42 24 24 0 0 1-22-42z" fill="#fbe9b7"/>
      <path d="M0 150 44 92l34 34 34-58 30 44h40l36-52 34 44 26-28 42 60v64H0z" fill="#33306f"/><path d="M0 172 50 122l40 34 50-30h50l44 32 40-34 46 42v34H0z" fill="#1c1b4b"/>
      <g fill="#d8cdee"><path d="M136 116h12v46h-12zM154 102h14v60h-14zM174 112h12v50h-12zM118 130h12v32h-12zM192 128h12v34h-12z"/></g><g fill="#a99bd0"><path d="M142 116h6v46h-6zM161 102h7v60h-7zM180 112h6v50h-6zM124 130h6v32h-6zM198 128h6v34h-6z"/></g>
      <path d="m134 116 8-18 8 18zM152 102l9-24 9 24zM172 112l8-18 8 18zM116 130l8-15 8 15zM190 128l8-15 8 15z" fill="#5a3f92"/>
      <path d="M139 128h4v7h-4zM158 114h4v8h-4zM177 124h4v7h-4zM121 140h4v7h-4zM195 138h4v7h-4zM158 146q3-6 6 0v16h-6z" fill="#ffd67c"/>
      <path d="M108 162h106l12 38H96z" fill="#121238"/><path d="M146 162h8l-4 38h-10zM172 162h7l8 38h-10z" fill="#9fd0ef" opacity=".75"/>`],
    rose: ['Rose under glass', ['#1c1530', '#4b2446', '#8a4458'], `
      <circle cx="160" cy="98" r="70" fill="#ff9f9f" opacity=".17"/><path d="M0 158h320v42H0z" fill="#231320"/>
      <path d="M160 100q-6 26 0 48" fill="none" stroke="#3f7a4b" stroke-width="4"/><path d="M158 120q-18-8-22 6 14 6 22-6zM159 132q16-10 22 2-12 8-22-2z" fill="#4f9159"/>
      <path d="M136 86q0-20 24-22 24 2 24 22 0 22-24 24-24-2-24-24z" fill="#b51f3e"/><path d="M140 80q8 16 20 16t20-16q6 24-20 30-26-6-20-30z" fill="#dc3d59"/><path d="M148 76q12-12 24 0-2 14-12 14t-12-14z" fill="#8d1230"/><path d="M154 77q6-6 12 0-2 7-6 7t-6-7z" fill="#e8647a"/>
      <path d="M117 150V96a43 45 0 0 1 86 0v54z" fill="#dff3ff" opacity=".14"/><path d="M117 150V96a43 45 0 0 1 86 0v54" fill="none" stroke="#dff3ff" stroke-width="3" opacity=".8"/><path d="M126 132V98q2-20 16-28" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6"/><circle cx="160" cy="48" r="5" fill="#d9ad5c"/>
      <path d="M108 150h104v9H108zM116 159h88l8 9H108z" fill="#b98438"/><path d="M160 150h52v9h-52zM160 159h44l8 9h-52z" fill="#8f6227"/>
      <path d="M134 144q8-7 14 0-6 6-14 0zM174 146q7-6 13 0-6 5-13 0z" fill="#dc3d59"/>
      <g fill="#ffe2a8"><circle cx="132" cy="112" r="2"/><circle cx="188" cy="106" r="2"/><circle cx="178" cy="68" r="1.8"/><circle cx="192" cy="126" r="1.6"/><circle cx="98" cy="84" r="2"/><circle cx="228" cy="96" r="2"/></g>`],
    firebird: ['Firebird', ['#1a1030', '#4d1c3f', '#a33b31'], `
      ${STARS}<circle cx="160" cy="104" r="84" fill="#ff9d3c" opacity=".16"/>
      ${both('<path d="M160 122q26-6 34-34 6-22 2-44 14 8 20 24 8-10 26-14-4 16-10 24 12-2 26 6-14 6-24 14 8 4 12 14-16-2-28 6 0 6 4 12-22 0-40 10z" fill="#e8582c"/><path d="M162 122q22-8 32-32 6 8 16 6-2 8-10 12 6 2 10 8-24 0-46 16z" fill="#ffb03d"/>')}
      <path d="M160 128q-22 22-18 62 8-16 12-22-4 20 6 32 10-12 6-32 4 6 12 22 4-40-18-62z" fill="#e8582c"/><path d="M160 130q-8 20-6 40 4-6 6-10 2 4 6 10 2-20-6-40z" fill="#ffd45c"/>
      <path d="M160 82q14 10 12 32-2 18-12 24-10-6-12-24-2-22 12-32z" fill="#ffc64d"/><circle cx="160" cy="84" r="9" fill="#ffd873"/><path d="m166 80 14 3-13 6z" fill="#6b1f2c"/><circle cx="162" cy="82" r="1.8" fill="#3a1020"/><path d="M156 77q-8-6-8-16 6 4 9 8-1-8 3-14 3 8 2 20z" fill="#e8582c"/>
      <g fill="#ffb03d"><circle cx="96" cy="140" r="2.5"/><circle cx="222" cy="148" r="2.5"/><circle cx="110" cy="164" r="2"/><circle cx="206" cy="172" r="2"/></g>`],

    // Urban fantasy
    wolf: ['Wolf on the rooftops', ['#101a3a', '#3b3b78', '#b0688a'], `
      ${STARS}<circle cx="184" cy="88" r="42" fill="#f8e6c1"/><circle cx="184" cy="88" r="54" fill="#f8e6c1" opacity=".15"/>
      <path d="M0 104h30v-18h26v30h22V92h30v36h34v72H0zM232 200V98h26V82h24v34h16V96h22v104z" fill="#262a5c"/>
      <g fill="#ffcf73"><path d="M8 116h6v8H8zM20 130h6v8h-6zM36 98h6v8h-6zM46 114h6v8h-6zM86 104h6v8h-6zM98 122h6v8h-6zM240 110h6v8h-6zM266 94h6v8h-6zM262 124h6v8h-6zM302 108h6v8h-6z"/></g>
      <path d="M96 154h152v46H96z" fill="#12132f"/><path d="M88 148h168v9H88z" fill="#1d1f47"/><path d="M112 126h16v24h-16zM109 121h22v7h-22z" fill="#1d1f47"/>
      <path d="M150 148q-14 2-18-10-2-10 6-16-1 12 8 13 0-18 14-28 10-8 14-18l-3-13 11 6q4-8 12-15l10-12 4 5-3 9-12 16q-2 10 0 22 2 20-3 41h-13l1-20q-6 10-5 20z" fill="#0b0c20"/>
      <path d="M112 170h12v16h-12zM140 170h12v16h-12zM196 170h12v16h-12zM224 170h12v16h-12z" fill="#ffcf73" opacity=".85"/>`],
    cat: ['Cat with witch’s eyes', ['#1d1436', '#3d2454', '#5e2f56'], `
      <g fill="none" stroke="#2a1a40" stroke-width="2"><path d="M0 40h320M0 64h320M0 88h320M0 112h320M0 136h320M40 40v24M120 40v24M200 40v24M280 40v24M80 64v24M160 64v24M240 64v24M40 88v24M120 88v24M200 88v24M280 88v24M80 112v24M240 112v24"/></g>
      <path d="M28 56h58v78H28z" fill="#150d24"/><path d="M33 61h22v32H33zM59 61h22v32H59zM33 97h22v32H33zM59 97h22v32H59z" fill="#ffbf66"/><path d="M59 97h22v32H59z" fill="#e58d4b"/>
      <circle cx="252" cy="88" r="34" fill="#59f0d2" opacity=".13"/><path d="M260 62a28 28 0 1 0 10 42 24 24 0 0 1-10-42z" fill="none" stroke="#59f0d2" stroke-width="4" stroke-linejoin="round"/><path d="m268 78 2.500 6 6 2-6 2-2.500 6-2.500-6-6-2 6-2z" fill="#ff7cc8"/>
      <path d="M96 156h140v8H96z" fill="#0d0817"/><g stroke="#0d0817" stroke-width="4"><path d="M104 160v40M136 160v40M168 160v40M200 160v40M230 160v40"/></g>
      <path d="M176 154q34 4 34-18 0-14-12-16" fill="none" stroke="#0a0612" stroke-width="9" stroke-linecap="round"/>
      <path d="M134 156q-4-34 10-48h32q14 14 10 48z" fill="#0a0612"/><path d="M136 88 134 56l18 14h16l18-14-2 32q0 24-24 24t-24-24z" fill="#0a0612"/><path d="m139 68 8 7-7 5zM181 68l-8 7 7 5z" fill="#4a2450"/>
      <circle cx="150" cy="89" r="9" fill="#9dff70" opacity=".25"/><circle cx="170" cy="89" r="9" fill="#9dff70" opacity=".25"/><path d="M143 90q7-9 14 0-7 6-14 0zM163 90q7-9 14 0-7 6-14 0z" fill="#b6ff7a"/><path d="M149 85h2v9h-2zM169 85h2v9h-2z" fill="#0a0612"/><path d="M157 99h6l-3 3z" fill="#7a4a72"/>`],
    subway: ['The last stop', ['#10192c', '#26334e', '#4a3f66'], `
      <path d="M0 62h44v138H0zM52 84h34v116H52zM238 74h30v126h-30zM276 52h44v148h-44z" fill="#182139"/>
      <g fill="#ffcf73" opacity=".8"><path d="M10 76h7v9h-7zM26 96h7v9h-7zM10 116h7v9h-7zM62 98h6v8h-6zM74 118h6v8h-6zM246 90h6v8h-6zM258 112h6v8h-6zM288 68h7v9h-7zM304 92h7v9h-7zM288 112h7v9h-7z"/></g>
      <path d="M0 160h320v40H0z" fill="#0c1220"/><path d="M112 98h96l22 90H90z" fill="#a45cff" opacity=".22"/>
      <path d="M118 104h84v64h-84z" fill="#1a0f2e"/><path d="M130 104h60v20h-60z" fill="#d9a6ff"/><path d="M127 124h66v10h-66z" fill="#a969e8"/><path d="M124 134h72v11h-72z" fill="#7a45b8"/><path d="M121 145h78v11h-78z" fill="#54308a"/><path d="M118 156h84v12h-84z" fill="#38205f"/>
      <path d="M155 108a5 5 0 0 1 10 0v5l4 24h-18l4-24z" fill="#160b25"/>
      <path d="M104 66h112v26H104z" fill="#1f6b57"/><path d="M108 70h104v18H108z" fill="none" stroke="#d8f5df" stroke-width="2"/><path d="M160 72a7 7 0 1 1-.01 0z" fill="#d8f5df"/><path d="M137 72.500a7 7 0 1 0 5 12 6 6 0 0 1-5-12zM183 72.500a7 7 0 1 1-5 12 6 6 0 0 0 5-12z" fill="#d8f5df"/>
      <path d="M104 92h9v78h-9zM207 92h9v78h-9z" fill="#164c40"/><path d="M106 54h5v14h-5zM209 54h5v14h-5z" fill="#164c40"/><circle cx="108.500" cy="50" r="20" fill="#9dffb8" opacity=".18"/><circle cx="211.500" cy="50" r="20" fill="#9dffb8" opacity=".18"/><circle cx="108.500" cy="50" r="9" fill="#c9ffd6"/><circle cx="211.500" cy="50" r="9" fill="#c9ffd6"/>`],
    gargoyle: ['Gargoyle on watch', ['#1b2440', '#54507f', '#d98a72'], `
      <path d="M0 118h22v-22h22v30h20v-14h28v88H0zM228 200V108h24V88h20v32h22v-20h26v100z" fill="#343761"/><path d="M36 86h3v12h-3zM261 72h3v18h-3z" fill="#343761"/>
      <g fill="#ffd27e"><path d="M8 128h5v7H8zM30 108h5v7h-5zM50 136h5v7h-5zM74 126h5v7h-5zM238 118h5v7h-5zM258 102h5v7h-5zM280 132h5v7h-5zM302 114h5v7h-5z"/></g>
      ${both('<path d="M174 112q10-34 34-58 4 14 20 16-6 12 2 24-12 2-14 16-12-2-20 12z" fill="#2b2b3d"/><path d="M178 112q10-28 30-52M184 114q16-16 38-30M188 118q12-8 24-10" fill="none" stroke="#54546b" stroke-width="2.500"/>')}
      <path d="M132 156q-6-32 14-48h28q20 16 14 48z" fill="#4b4c5e"/><path d="M160 108h14q20 16 14 48h-28z" fill="#3a3a4d"/>
      ${both('<path d="M176 122q16 6 14 32h-14q2-14-6-22z" fill="#5c5d70"/><path d="M172 152h20v7h-20z" fill="#6d6e82"/>')}
      <path d="M142 92 136 66q12 4 16 12h16q4-8 16-12l-6 26q0 20-18 24-18-4-18-24z" fill="#64667a"/><path d="M160 78h8q4-8 16-12l-6 26q0 20-18 24z" fill="#4b4c5e"/>
      <path d="m146 88 11 5-9 3zM174 88l-11 5 9 3z" fill="#ff9d3c"/><path d="M151 104h18l-3 4h-12z" fill="#232331"/><path d="M153 104h3l-1.500 4zM164 104h3l-1.500 4z" fill="#eee"/>
      <path d="M104 158h112v14H104z" fill="#80829a"/><path d="M114 172h92v28h-92z" fill="#565870"/><path d="M160 158h56v14h-56zM160 172h46v28h-46z" fill="#42445a"/>`],
    potions: ['Potion shop, open late', ['#171430', '#322a52', '#4a3556'], `
      <path d="M60 30h200v136H60z" fill="#4c2436"/><path d="M0 166h320v34H0z" fill="#14101f"/><path d="M76 90h112v62H76z" fill="#1b1020"/><path d="M80 94h104v54H80z" fill="#ffcf87"/><path d="M80 122h104v3H80zM80 145h104v3H80z" fill="#6b3a26"/>
      <path d="M94 106h6v6l5 10H89l5-10zM116 102h8v20h-8zM142 106h6v5q7 3 7 11h-20q0-8 7-11zM166 104h7v6l4 12h-15l4-12z" fill="#7a3fc0"/><path d="M116 108h8v14h-8z" fill="#2fae9a"/><path d="M137 117h16l2 5h-20z" fill="#e0457a"/>
      <path d="M88 131h12v14H88zM112 128h6v5l6 12h-18l6-12zM134 133h16v12h-16zM162 128h6v6q7 3 7 11h-20q0-8 7-11z" fill="#2fae9a"/><path d="M134 133h16v12h-16z" fill="#e0457a"/><path d="M88 131h12v14H88z" fill="#d98d2b"/>
      <path d="M202 88h42v78h-42z" fill="#2a5a56"/><path d="M208 94h30v36h-30z" fill="#ffcf87"/><circle cx="237" cy="142" r="3" fill="#e8c46a"/><path d="m223 102 3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#7a3fc0"/>
      ${Array.from({ length: 8 }, (_, i) => `<path d="M${64 + i * 24} 64h24l${i < 4 ? -2 : 2} 20q-12 10-24 0z" fill="${i % 2 ? '#f3e3d0' : '#8b46b8'}"/>`).join('')}<path d="M62 58h196v8H62z" fill="#2a1622"/>
      <circle cx="276" cy="88" r="28" fill="#ff7cc8" opacity=".16"/><path d="M258 74h26v3h-26z" fill="#1b1020"/><path d="M282 78a13 13 0 1 0 6 20 11 11 0 0 1-6-20z" fill="#ff8fd0"/>
      <path d="M76 166h112l18 34H56z" fill="#ffcf87" opacity=".2"/>`],
    motorcycle: ['Midnight rider', ['#121a30', '#2f3d5e', '#c06a58'], `
      <path d="M0 88h36v-20h26v40h30V86h26v64H0zM206 150V78h30v22h22V66h30v34h32v50z" fill="#1c2643"/><g fill="#ffcf73" opacity=".8"><path d="M10 98h6v8h-6zM44 80h6v8h-6zM100 98h6v8h-6zM74 118h6v8h-6zM214 92h6v8h-6zM268 80h6v8h-6zM298 112h6v8h-6zM244 112h6v8h-6z"/></g>
      <path d="M0 150h320v50H0z" fill="#0e1220"/><path d="M0 170h60v4H0zM100 170h70v4h-70zM210 170h70v4h-70z" fill="#d9a860" opacity=".6"/>
      <path d="M212 98 320 76v70z" fill="#ffe7a8" opacity=".5"/>
      <g fill="none" stroke="#07090f" stroke-width="9"><circle cx="112" cy="134" r="22"/><circle cx="208" cy="134" r="22"/></g><g fill="none" stroke="#8b94a8" stroke-width="2.500"><circle cx="112" cy="134" r="16"/><circle cx="208" cy="134" r="16"/></g><circle cx="112" cy="134" r="5" fill="#8b94a8"/><circle cx="208" cy="134" r="5" fill="#8b94a8"/>
      <path d="m208 134-18-46" stroke="#aab3c4" stroke-width="6" stroke-linecap="round"/><path d="M112 134h48l24-30" fill="none" stroke="#5e6880" stroke-width="6"/><path d="M134 118h40l-4 24h-30z" fill="#39425a"/><path d="M142 122h20v4h-20zM142 130h20v4h-20z" fill="#8b94a8"/><path d="M92 146h58v6H92z" fill="#aab3c4"/>
      <path d="M144 104q22-20 46-10l-4 14q-14 12-38 12z" fill="#a3213c"/><path d="M160 97q14-6 28-2l-2 8q-14-4-26-6z" fill="#dc4a5e"/><path d="M84 104q8-8 24-2l42 4-6 12h-34q-14-6-26-14z" fill="#0b0d16"/>
      <path d="M188 92 172 74l-12 2" fill="none" stroke="#aab3c4" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="202" cy="96" r="9" fill="#39425a"/><path d="M204 87a9 9 0 0 1 0 18z" fill="#fff3c4"/>
      <g fill="none" stroke="#0a0d18" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M66 60q8-9 14 0 7-9 15-1M120 46q7-8 12 0 6-8 13-1M104 74q5-6 9 0 5-6 10-1"/></g>`],
    fangs: ['Neon bite', ['#150a1c', '#2b0f2c', '#3a1230'], `
      <g fill="none" stroke="#1a0a20" stroke-width="2.500"><path d="M0 28h320M0 52h320M0 76h320M0 100h320M0 124h320M0 148h320M0 172h320M40 28v24M120 28v24M200 28v24M280 28v24M80 52v24M160 52v24M240 52v24M40 76v24M120 76v24M200 76v24M280 76v24M80 100v24M160 100v24M240 100v24M40 124v24M120 124v24M200 124v24M280 124v24M80 148v24M160 148v24M240 148v24"/></g>
      <ellipse cx="160" cy="102" rx="112" ry="70" fill="#ff2f7d" opacity=".13"/><ellipse cx="160" cy="102" rx="84" ry="48" fill="#ff2f7d" opacity=".15"/>
      <path d="M92 98q26-10 42-30 14-12 26 2 12-14 26-2 16 20 42 30-30 46-68 46T92 98z" fill="#4a0f35"/><path d="M106 98q28-6 54-6t54 6q-24 26-54 26t-54-26z" fill="#12060f"/>
      <g fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="M92 98q26-10 42-30 14-12 26 2 12-14 26-2 16 20 42 30-30 46-68 46T92 98z" stroke="#ff4f94" stroke-width="6"/><path d="M92 98q26-10 42-30 14-12 26 2 12-14 26-2 16 20 42 30-30 46-68 46T92 98z" stroke="#ffd0e2" stroke-width="2"/><path d="M106 98q28-6 54-6t54 6q-24 26-54 26t-54-26z" stroke="#ff4f94" stroke-width="4"/></g>
      <path d="m132 94 14-1-6 25zM174 93l14 1-8 24z" fill="#f4fbff" stroke="#a8e9ff" stroke-width="2" stroke-linejoin="round"/>
      <path d="M180 122q5 9 5 13a5 5 0 0 1-10 0q0-4 5-13z" fill="#ff3347"/><path d="M160 24v26M100 24v60M220 24v60" stroke="#0c0510" stroke-width="2"/>`],
    sigil: ['Magic in the alley', ['#0d1326', '#1f2a4a', '#2c3c5c'], `
      <path d="M0 0h96l18 140L0 200zM320 0h-96l-18 140 114 60z" fill="#131a30"/><path d="M96 0h10l14 138-6 2zM224 0h-10l-14 138 6 2z" fill="#1d2744"/>
      <g fill="#ffcf73"><path d="m22 52 16 2v22l-16-2zM58 58l14 2v20l-14-2zM24 104l15-1v20l-15 3z"/><path d="m298 52-16 2v22l16-2zM250 60l-12 2v18l12-2z" opacity=".55"/></g>
      <path d="M114 140h92l114 60H0z" fill="#101728"/><ellipse cx="160" cy="154" rx="96" ry="28" fill="#4ff0e0" opacity=".14"/>
      <g fill="none" stroke="#6ff7e8"><ellipse cx="160" cy="154" rx="82" ry="21" stroke-width="3.500"/><ellipse cx="160" cy="154" rx="66" ry="16" stroke-width="2"/><path d="m160 138 57 24H103zM160 170l57-24H103z" stroke-width="2"/></g>
      <path d="M118 150 132 60h56l14 90z" fill="#4ff0e0" opacity=".12"/>
      <path d="M144 88q0-22 16-28 16 6 16 28 12 8 14 28l-8 2 6 40h-56l6-40-8-2q2-20 14-28z" fill="#080b16"/><path d="M150 84q0-14 10-18 10 4 10 18-4 8-10 8t-10-8z" fill="#1c2440"/><circle cx="156" cy="82" r="1.800" fill="#8ffcf0"/><circle cx="164" cy="82" r="1.800" fill="#8ffcf0"/><path d="M160 96v62" stroke="#1c2440" stroke-width="2"/>
      <circle cx="126" cy="116" r="13" fill="#4ff0e0" opacity=".28"/><circle cx="194" cy="116" r="13" fill="#4ff0e0" opacity=".28"/><circle cx="126" cy="116" r="6" fill="#c9fff8"/><circle cx="194" cy="116" r="6" fill="#c9fff8"/>
      <g fill="#a9fff4"><circle cx="112" cy="88" r="2"/><circle cx="208" cy="82" r="2"/><circle cx="104" cy="126" r="1.800"/><circle cx="220" cy="128" r="1.800"/><circle cx="138" cy="64" r="1.600"/><circle cx="186" cy="56" r="1.600"/></g>`],
    siren: ['Siren on the rocks', ['#0e1838', '#2b3f78', '#7f7bb0'], `
      ${STARS}<circle cx="164" cy="88" r="62" fill="#f8ecc8" opacity=".14"/><circle cx="164" cy="88" r="48" fill="#f8ecc8"/>
      <path d="M0 132h320v68H0z" fill="#1c3a63"/>
      <g fill="#0d1730"><path d="M34 124h42q-3 12-12 13H46q-9-1-12-13z"/><path d="M44 94h2v31h-2zM58 88h2v37h-2z"/></g><path d="M46 97q14 10 0 24zM60 92q18 14 0 29z" fill="#c9c6dc"/><path d="M72 120h4v4h-4z" fill="#ffcf73"/>
      <path d="M92 172q14-26 38-28 12-10 34-6 26-4 44 10 24 6 34 24l14 28H78z" fill="#0b1226"/><path d="M130 144q12-10 34-6l-16 12zM208 148q24 6 34 24l-24-8z" fill="#22305a"/>
      <path d="${limb([[159, 132], [167, 139], [186, 143], [212, 136], [226, 116], [230, 102]], 25, 6)}" fill="#1f8f8c"/>
      <path d="M230 106q-22-6-26-28 16 2 26 14 6-16 24-20 2 24-24 34z" fill="#37b8a8"/><path d="M230 102q-12-6-18-16M231 102q8-8 14-20" stroke="#126266" stroke-width="1.5" fill="none"/>
      <g transform="translate(155 125) rotate(8) scale(.64) translate(-130 -122)"><g fill="#17132e">${SIREN_TORSO}
        <path d="M114 62.500C102 63 95 67 90 72 84 74 80 76 76 77 68 75 60 71 52 67 46 64 40 62 35 60 32 60 32 62 35 63L41 66 33 67C31 68 32 70 35 70L42 71C45 73 48 74 51 75 58 82 67 88 76 89 88 90 100 88 109 82z"/></g><g transform="matrix(-1 0 0 1 260 0)">${SIREN_PROFILE}</g></g>
      <path d="M144 121q11 8 25 4 1 8 8 13l-14 7q-18-5-19-24z" fill="#1f8f8c"/><path d="${limb([[164, 132], [172, 141], [188, 146], [212, 140], [227, 120]], 7, 2)}" fill="#126266"/>
      <g transform="translate(155 125) rotate(8) scale(.64) translate(-130 -122)" fill="#17132e"><path d="M146 62.500C160 63 166 71 165 79 168 88 171 97 171 105 174 115 174 127 172 137 176 140 182 143 184 146 180 149 170 149 165 146 163 142 163 139 164 136 160 126 158 116 158 107 155 99 151 90 149 82z"/></g>
      <g fill="none" stroke="#fff1c4" stroke-width="2" stroke-linecap="round" opacity=".8"><path d="M128 68q-5 5 0 11M119 63q-9 9-1 18M110 58q-12 11-4 24"/></g>
      <path d="M0 180q40-12 90 0t110-2 120 4v18H0z" fill="#0a1128"/>`],
    reflection: ['The siren’s reflection', ['#e9a98a', '#b7657c', '#50375f'], `
      <circle cx="160" cy="62" r="70" fill="#ffe3b0" opacity=".3"/><circle cx="160" cy="62" r="54" fill="#ffe9bd"/>
      <path d="M0 104h320v96H0z" fill="#0c2233"/><ellipse cx="160" cy="146" rx="96" ry="50" fill="#1f7a78" opacity=".3"/>
      <path d="M148 86q0 7-12 9-26 2-34 10h116q-8-8-34-10-12-2-12-9z" fill="#17132e"/><path d="M176 94l8 1q26 2 34 10h-9q-12-7-33-11z" fill="#3d2c55"/>
      ${SIREN_FRONT}
      <path d="M97 104h126q-14 9-46 11h-34q-32-2-46-11z" fill="#0f4a50"/><path d="M134 126q-13 14-9 28l-7 8 11 1-3 12 13-4 2 12 10-6 9 10 9-10 10 6 2-12 13 4-3-12 11-1-7-8q4-14-9-28z" fill="#0a3a42"/>
      ${both('<path d="m139 146-28 12 10 2-9 8 12-1-4 9q13-4 20-16z" fill="#2c7a72"/>')}
      <path d="M150 104h20v18h-20z" fill="#5d8f88"/><path d="M150 108h20M150 113h20" stroke="#1b4a4f" stroke-width="2"/>
      <path d="M147 118h26l3 14q9 6 7 20-3 18-23 18t-23-18q-2-14 7-20z" fill="#a9cdbb"/><path d="M160 118h13l3 14q9 6 7 20-3 18-23 18z" fill="#7dada1"/>
      <path d="M142 150q7-10 15-2-4 10-15 2zM178 150q-7-10-15-2 4 10 15 2z" fill="#06141c"/><circle cx="150" cy="149" r="2.500" fill="#d8ff8a"/><circle cx="170" cy="149" r="2.500" fill="#d8ff8a"/><path d="m160 136 3 6h-6z" fill="#06141c"/>
      <path d="M145 121h30l-2 11h-26z" fill="#06141c"/><path d="m147 121 3 8 3-8 3 8 4-8 4 8 3-8 3 8 3-8zM148 132l3-6 3 6 3-6 3 6 3-6 3 6 3-6 3 6z" fill="#eef6e4"/>
      <path d="M0 102h320v3H0z" fill="#ffd9ae" opacity=".7"/><g stroke="#8fd0c4" stroke-width="2" stroke-linecap="round" opacity=".55"><path d="M60 114h40M224 112h46M30 128h34M250 132h40M88 144h18M216 150h26"/></g>`],
    merman: ['Merman with a pearl', ['#3b6fa0', '#27406f', '#1a1f48'], `
      <g fill="#d8f4ff" opacity=".12"><path d="M96 0h34L70 200H6zM156 0h26l12 200h-60zM214 0h30l72 200h-54z"/></g><circle cx="146" cy="82" r="76" fill="#bff0ff" opacity=".2"/><circle cx="146" cy="82" r="58" fill="#c9f2f4" opacity=".75"/>
      <path d="M0 172q60-18 120-4t110-2 90 0v34H0z" fill="#11153a"/>
      <g transform="translate(24 26) scale(.82)"><g transform="translate(-14 2)">
      <g opacity=".85"><path d="M246 116q-16-40 6-78 6 22 16 28 4-20 26-32-4 22 0 34 8-6 22-6-20 18-24 38-18 20-46 16z" fill="#3fb8b4"/><path d="M246 118q22-6 38 4 12-6 30 0-14 6-20 18-16 10-34-2-10-8-14-20z" fill="#8a5fc0"/><path d="M190 146q14 18 40 18-6 6-4 16-30 0-48-28z" fill="#8a5fc0"/></g>
      <path d="M249 112q-6-30 4-58M254 110q8-32 32-56M256 112q22-8 42-34M256 120q22 0 40 6" stroke="#bff2ea" stroke-width="1.500" fill="none" opacity=".6"/></g>
      <path d="${limb([[130, 122], [134, 138], [150, 152], [182, 154], [212, 141], [236, 116]], 37, 7)}" fill="#1f8f8c"/>
      <circle cx="203" cy="58" r="17" fill="#fff6e4" opacity=".3"/>
      <g fill="#17132e">${SIREN_TORSO}<path d="M114 62.500C101 63 95 70 95 78 94 86 90 93 88 101 84 108 79 118 76 129 73 133 69 138 68 143 67 147 69 147 71 144L70 151C71 153 73 151 74 147L75 152C77 153 78 150 78 146L80 150C82 150 82 145 82 141 84 138 83 134 83 131 88 121 96 112 98 104 101 97 106 90 110 82z"/>
        <path d="M146 62.500C159 63 167 69 167 76 169 82 173 86 175 90 180 86 186 81 190 74 188 70 189 66 191 62 193 59 195 61 194 65 195 68 198 68 200 68 206 69 210 65 212 60 214 57 216 59 215 63 213 70 206 76 198 80 195 93 188 105 179 108 171 108 163 99 157 91 153 87 150 84 150 80z"/></g>
      <path d="M111 117q19 16 38 0 0 9 3 15l-18 17q-22-8-23-32z" fill="#1f8f8c"/><path d="${limb([[138, 128], [144, 141], [158, 149], [184, 149], [212, 136], [234, 114]], 10, 2)}" fill="#4fd0bf"/><g fill="#4fd0bf"><circle cx="116" cy="115" r="1.500"/><circle cx="120" cy="118" r="1.500"/><circle cx="144" cy="115" r="1.500"/><circle cx="140" cy="118" r="1.500"/></g>
      <g fill="none" stroke="#126266" stroke-width="1.500"><path d="M118 134q5 4 9 0 5 4 9 0M124 144q5 4 9 0 5 4 9-1M136 153q5 4 9-1 5 4 9-1"/></g>
      ${SIREN_PROFILE}
      <path d="M119 63q11 14 22 0" stroke="#fff6e4" stroke-width="2.200" stroke-dasharray=".1 3.500" stroke-linecap="round" fill="none"/>
      <circle cx="203" cy="58" r="7.500" fill="#fff6e4"/><path d="M203 50.500a7.500 7.500 0 0 1 0 15q5-7.500 0-15z" fill="#d8c4e8"/></g>
      <g fill="none" stroke="#d8f4ff" stroke-width="1.500" opacity=".7"><circle cx="84" cy="66" r="5"/><circle cx="74" cy="48" r="3"/><circle cx="90" cy="38" r="2.500"/><circle cx="222" cy="44" r="3"/></g>
      <g fill="#ffb45e"><path d="M36 96q10-8 20 0l6-4v10l-6-5q-10 8-20 0zM54 118q8-6 16 0l5-3v8l-5-4q-8 6-16 0z"/></g>`],
    seadragon: ['Sea dragon', ['#10333f', '#2c7a78', '#e8c98a'], `
      <circle cx="96" cy="112" r="32" fill="#fff0c0" opacity=".9"/><path d="M0 128q80-10 160 0t160-2v74H0z" fill="#1f5d68"/>
      <g fill="#123039"><path d="M66 126h46q-4 13-13 14H79q-9-1-13-14z"/><path d="M78 92h2v35h-2zM94 84h2v43h-2z"/></g><path d="M80 95q16 12 0 28zM96 88q22 16 0 35z" fill="#f4ecd9"/><path d="M80 95q16 12 0 28h-5q12-14 5-28zM96 88q22 16 0 35h-6q15-17 6-35z" fill="#c9bba0"/>
      <g fill="#c8563f"><path d="m128 128 4-24 10 8 6-16 10 10 10-10 6 16 10-8 4 24zM270 134l4-18 8 6 6-10 8 8 8-2 2 16z"/></g>
      <path d="${limb([[132, 158], [138, 128], [158, 114], [178, 128], [184, 158]], 17, 21)}" fill="#0f4046"/><path d="${limb([[268, 158], [276, 134], [290, 126], [302, 138], [306, 158]], 13, 9)}" fill="#0f4046"/>
      <path d="m250 146 14-10-6-10 12-6-10-12 10-8-14-10 4-14-16-2-6-18-12 6z" fill="#c8563f"/>
      <path d="${limb([[222, 164], [240, 138], [250, 108], [238, 78], [214, 64], [194, 68]], 32, 20)}" fill="#14545a"/><path d="${limb([[212, 160], [229, 134], [238, 108], [228, 86], [210, 75]], 11, 6)}" fill="#e3c37e"/>
      <path d="M216 52q-14-10-28-4-10 8-26 12-10 2-10 9 2 4 10 3l18-1-16 7q-4 5 2 7 16 2 28-5 14-2 22-12z" fill="#14545a"/><path d="m164 72 3 6 3-7 3 6 3-7z" fill="#fff7dc"/><path d="M204 50q10-20 34-22-14 10-14 26zM196 48q4-12 16-18-6 10-4 20z" fill="#e3c37e"/>
      <path d="M212 74q4 14 18 18-2-12-6-20z" fill="#c8563f"/><path d="M182 57q6-5 12 0-6 5-12 0z" fill="#ffe27a"/><path d="M187 54h2v6h-2z" fill="#0b2529"/><circle cx="159" cy="65" r="1.500" fill="#0b2529"/><path d="M160 72q-12 4-14 18M168 84q-6 6-4 16" stroke="#c8563f" stroke-width="2" fill="none" stroke-linecap="round"/>
      <path d="M0 156q30-16 70-6t76 0 70-2 60 2 44-4v54H0z" fill="#174a55"/><g stroke="#e4f2e4" stroke-width="4" fill="none" stroke-linecap="round"><path d="M120 150q14-8 28 0M170 151q14-8 28-1M206 153q18-10 40-1M262 151q10-6 18 0M292 150q10-6 20 0"/></g><path d="M0 180q60-18 130-2t190-8v30H0z" fill="#0d2e38"/>`],
    kraken: ['Kraken', ['#1a1430', '#4a2f55', '#b0606a'], `
      <path d="M0 34q60-24 130-6t190-10V0H0z" fill="#120d24"/><path d="M0 134q80-14 160-2t160-4v72H0z" fill="#2d2a52"/>
      <path d="${limb([[60, 170], [44, 126], [58, 82], [92, 66], [106, 84], [92, 94]], 26, 4)}" fill="#8f2f4a"/><path d="${limb([[262, 170], [282, 130], [272, 82], [240, 56], [218, 66], [226, 82]], 28, 4)}" fill="#8f2f4a"/>
      <g fill="#e9a0a0"><circle cx="54" cy="136" r="4"/><circle cx="54" cy="120" r="3.500"/><circle cx="58" cy="105" r="3"/><circle cx="65" cy="92" r="2.500"/><circle cx="76" cy="81" r="2"/><circle cx="270" cy="134" r="4"/><circle cx="271" cy="118" r="3.500"/><circle cx="268" cy="103" r="3"/><circle cx="261" cy="89" r="2.500"/><circle cx="250" cy="77" r="2"/></g>
      <g transform="rotate(7 160 120)"><path d="M108 116h100l8-12h8q-2 34-24 46h-66q-22-10-30-34z" fill="#241624"/><path d="M108 116h100l8-12h8l-2 16-6 6H112z" fill="#4c2c34"/><path d="M130 56h4v62h-4zM160 40h4v78h-4zM190 60h4v58h-4z" fill="#1a1020"/>
        <path d="M118 64h28q6 18 0 34h-28q6-16 0-34zM146 48h32q7 26 0 52h-32q7-26 0-52zM180 68h24q5 16 0 30h-24q5-14 0-30z" fill="#e6d9c4"/><path d="M134 64h12q6 18 0 34h-12zM164 48h14q7 26 0 52h-14zM194 68h10q5 16 0 30h-10z" fill="#bfae9e"/><path d="M160 30h20l-5 5 5 5h-20z" fill="#14101c"/><g fill="#ffcf73"><path d="M126 130h6v6h-6zM144 130h6v6h-6zM162 130h6v6h-6zM180 130h6v6h-6z"/></g></g>
      <path d="${limb([[110, 180], [102, 148], [124, 118], [160, 112], [186, 96], [182, 78], [170, 82]], 24, 4)}" fill="#b8405a"/><path d="${limb([[214, 182], [228, 154], [214, 128], [196, 122], [192, 134]], 20, 4)}" fill="#b8405a"/>
      <g fill="#f3b6ae"><circle cx="106" cy="152" r="3.500"/><circle cx="111" cy="138" r="3"/><circle cx="122" cy="126" r="3"/><circle cx="137" cy="119" r="2.500"/><circle cx="153" cy="115" r="2.300"/><circle cx="168" cy="109" r="2"/><circle cx="223" cy="158" r="3"/><circle cx="224" cy="145" r="2.500"/><circle cx="216" cy="134" r="2"/></g>
      <path d="M0 160q40-16 84-4t90-2 84 4 62-8v50H0z" fill="#1d1c3f"/><g stroke="#e6d9e4" stroke-width="3.500" fill="none" stroke-linecap="round" opacity=".85"><path d="M36 154q18-8 40 0M92 158q18-8 34 0M196 158q18-8 36 0M246 157q18-9 38-2"/></g><path d="M0 182q70-14 150-2t170-6v26H0z" fill="#100f26"/>`],
    drowned: ['The drowned god', ['#e2a878', '#8c5f78', '#3a3a62'], `
      <path d="M0 58q40-6 80 0t80 0 80 0 80 0v142H0z" fill="#125062"/><path d="M0 98q80-10 160 0t160 0v102H0z" fill="#0d3a50"/><path d="M0 150q80-10 160 0t160 0v50H0z" fill="#08263a"/>
      <g fill="#1e1626"><path d="M144 48h32q-3 11-10 12h-13q-7-1-9-12z"/><path d="M152 26h1.500v23H152zM163 20h1.500v29H163z"/></g><path d="M153 28q12 8 0 18zM164 23q14 10 0 23z" fill="#f7ead2"/>
      <ellipse cx="160" cy="124" rx="92" ry="66" fill="#5ff0d0" opacity=".1"/>
      <path d="m104 104-8-24 14 10 4-20 14 18 10-24 10 22 12-26 12 26 10-22 10 24 14-18 4 20 14-10-8 24z" fill="#c56a58"/><path d="m160 60 12 26 10-22 10 24 14-18 4 20 14-10-8 24h-56z" fill="#98484c"/>
      <path d="M106 100q54-20 108 0 4 34-12 60l-20 40h-44l-20-40q-16-26-12-60z" fill="#5f8f8c"/><path d="M160 90q28 0 54 10 4 34-12 60l-20 40h-22z" fill="#42706f"/>
      <path d="m112 108 40 9-3 7q-20-10-36-8zM208 108l-40 9 3 7q20-10 36-8z" fill="#244b50"/><path d="M118 121q14-7 28 5-16 8-28-5zM202 121q-14-7-28 5 16 8 28-5z" fill="#0a2030"/><ellipse cx="133" cy="123" rx="13" ry="8" fill="#6ff7dc" opacity=".35"/><ellipse cx="187" cy="123" rx="13" ry="8" fill="#6ff7dc" opacity=".35"/><circle cx="133" cy="123" r="4" fill="#d6fff2"/><circle cx="187" cy="123" r="4" fill="#d6fff2"/>
      <path d="m154 118-6 26q12 7 24 0l-6-26z" fill="#79aaa2"/><path d="M160 118h6l6 26q-6 3-12 3z" fill="#335d5f"/><path d="m108 128 12 8-4 10 10 12M206 104l-8 10" stroke="#244b50" stroke-width="2" fill="none"/>
      ${both(`<path d="${limb([[156, 152], [140, 156], [128, 172], [130, 204]], 13, 9)}" fill="#1d4a52"/><path d="${limb([[142, 154], [122, 158], [108, 172], [92, 168], [88, 154]], 13, 3)}" fill="#2c6468"/><path d="${limb([[158, 156], [150, 172], [152, 204]], 11, 9)}" fill="#2c6468"/>`)}
      <g fill="#0a3044"><path d="M34 112q12-8 24 0l7-5v10l-7-5q-12 8-24 0zM56 130q9-6 18 0l5-4v8l-5-4q-9 6-18 0zM286 106q-12-8-24 0l-7-5v10l7-5q12 8 24 0z"/></g><path d="M0 57q40-6 80 0t80 0 80 0 80 0v3q-40 6-80 0t-80 0-80 0-80 0z" fill="#ffe0b0" opacity=".75"/>`],
    temple: ['Sunken temple', ['#3f9ea6', '#17586f', '#0a2440'], `
      <g fill="#e6fff0" opacity=".13"><path d="M110 0h40L92 200H20zM168 0h30l34 200h-70zM236 0h24l70 170v30h-36z"/></g>
      <path d="m0 134 40-30 40 24 44-20 60 18 54-26 82 36v64H0z" fill="#12465e"/><ellipse cx="160" cy="116" rx="64" ry="52" fill="#ffe6a0" opacity=".16"/>
      <path d="M96 76h128v76H96z" fill="#0a2036"/><path d="M134 86h52v66h-52z" fill="#ffe6a0" opacity=".3"/><path d="M144 94h32v58h-32z" fill="#ffe6a0" opacity=".55"/>
      <path d="M160 98q7 0 7 8l6 8 3 38h-32l3-38 6-8q0-8 7-8z" fill="#0c2a3e"/><path d="m151 100-3-9 6 4 6-7 6 7 6-4-3 9z" fill="#0c2a3e"/><path d="M176 92h2.500v60H176zM171 90h2v8h9v-8h2v10h-13z" fill="#0c2a3e"/>
      <path d="m84 70 76-34 40 18-6 7 10 1 32 8z" fill="#9cc4b6"/><path d="m160 36 40 18-6 7 10 1 32 8h-76z" fill="#6f9f98"/><path d="M84 70h152v9H84z" fill="#bcdccb"/><path d="m114 65 46-20 20 9-8 11z" fill="#4e7f80"/>
      <g fill="#a9cfc0"><path d="M94 79h20v6H94zM97 85h14v61H97zM94 146h20v6H94zM122 79h20v6h-20zM125 85h14v61h-14zM122 146h20v6h-20zM206 79h20v6h-20zM209 85h14v61h-14zM206 146h20v6h-20z"/><path d="M178 146h20v6h-20zM181 122l6 5 8-7v26h-14z"/></g><g fill="#6f9f98"><path d="M105 85h6v61h-6zM133 85h6v61h-6zM217 85h6v61h-6zM190 124l5-4v26h-5z"/></g>
      <path d="M80 152h160v8H80zM70 160h180v10H70z" fill="#8db8ac"/><path d="M160 152h80v8h-80zM160 160h90v10h-90z" fill="#5f8f8c"/><path d="M0 172q80-12 160-2t160-4v34H0z" fill="#081c34"/>
      <g transform="rotate(-14 270 164)"><path d="M246 156h46v14h-46z" fill="#7faea4"/><path d="M246 164h46v6h-46z" fill="#4e7f80"/></g>
      <g stroke-linecap="round" fill="none" stroke-width="5"><path d="M50 178q-10-20 2-36t-4-34M64 180q10-16 0-30t6-26" stroke="#2f8a6a"/><path d="M288 180q10-20-2-38t6-30" stroke="#2f8a6a"/><path d="M26 182v-24M26 170l-10-10v-8M26 164l10-8v-8M306 184v-20M306 176l-9-9v-7" stroke="#d8685c"/></g>
      <g fill="#ffb45e"><path d="M54 76q9-7 18 0l6-4v9l-6-5q-9 7-18 0zM72 92q7-5 14 0l5-3v7l-5-4q-7 5-14 0zM268 92q-9-7-18 0l-6-4v9l6-5q9 7 18 0z"/></g>`],
    galleon: ['Ghost galleon', ['#0a1a24', '#1c4a4c', '#6fae92'], `
      ${STARS}<circle cx="224" cy="70" r="30" fill="#e6f7d8"/><circle cx="224" cy="70" r="44" fill="#e6f7d8" opacity=".15"/><ellipse cx="156" cy="104" rx="104" ry="62" fill="#9affd0" opacity=".12"/>
      <path d="M0 138q80-10 160 0t160-2v64H0z" fill="#143a40"/>
      <path d="M86 118h122l4-10h22l-2-14h10q2 38-22 58h-104q-22-10-28-32l-34-16 1-3z" fill="#0b161c"/><path d="M88 122h122l4-10h24l-1 8h-20l-4 8H94z" fill="#24504c"/>
      <path d="M108 48h4v72h-4zM146 28h5v92h-5zM188 44h4v70h-4z" fill="#0b161c"/>
      <path d="M92 54h38q8 14 0 26H92q8-12 0-26zM88 84h44q8 14 0 28l-8-6-6 8-8-6-8 6-6-7-8 5q8-14 0-28zM126 36h46q9 16 0 30h-46q9-14 0-30zM122 70h54q9 20 0 40l-9-7-8 9-9-8-9 7-9-8-10 7q9-20 0-40zM176 50h32q7 12 0 24h-32q7-12 0-24zM174 78h36q7 12 0 24l-8-5-8 7-10-6-10 4q7-12 0-24z" fill="#183034"/>
      <path d="M112 54h18q8 14 0 26h-18zM112 84h20q8 14 0 28l-8-6-6 8-6-4zM151 36h21q9 16 0 30h-21zM151 70h25q9 20 0 40l-9-7-8 9-8-7zM192 50h16q7 12 0 24h-16zM192 78h18q7 12 0 24l-8-5-8 7-2-1z" fill="#2c5450"/>
      <path d="M142 80q7-7 14 0 3 8-3 11v5h-8v-5q-6-3-3-11z" fill="#c9ffe0"/><circle cx="146" cy="85" r="1.800" fill="#183034"/><circle cx="152" cy="85" r="1.800" fill="#183034"/>
      <path d="m84 104-12 0 36-52M58 104l50-50" stroke="#0b161c" stroke-width="1.500" fill="none"/><path d="M151 22q12-6 24 0-8 5 0 10-12-6-24 0z" fill="#0b161c"/>
      <g fill="#a8ffd6"><path d="M112 132h7v7h-7zM130 132h7v7h-7zM148 132h7v7h-7zM166 132h7v7h-7zM184 132h7v7h-7zM222 104h6v8h-6z"/><circle cx="244" cy="88" r="4"/></g><circle cx="244" cy="88" r="10" fill="#a8ffd6" opacity=".3"/>
      <path d="M0 156q50-16 100-4t110-2 110 0v50H0z" fill="#0e2c34"/><g stroke="#a8ffd6" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"><path d="M92 152q16-8 32 0M150 153q18-8 36 0M206 150q16-8 34 0"/></g><path d="M0 180q70-14 150-4t170-4v28H0z" fill="#081a22"/>
      <g fill="#cfeede" opacity=".16"><ellipse cx="54" cy="142" rx="70" ry="7"/><ellipse cx="260" cy="148" rx="80" ry="7"/></g>`],
    jollyroger: ['The black flag', ['#3a1420', '#a8433a', '#f0a65c'], `
      <circle cx="232" cy="124" r="40" fill="#ffe0a0" opacity=".75"/><path d="M0 60q40-12 90-2t100-6 130 2v12q-70-8-130 2T80 70 0 74z" fill="#5e1f2c" opacity=".5"/><path d="M0 158q80-12 160-2t160-2v46H0z" fill="#3b1522"/>
      <path d="M70 26h7v174h-7z" fill="#24101a"/><circle cx="73.500" cy="24" r="6" fill="#d6a243"/>
      <path d="M77 40q42-14 84 2t88-4l-10 18 12 12-12 18 10 16-12 12 6 20q-42 14-84-2t-82 4z" fill="#17121c"/><path d="M77 40q42-14 84 2v90q-42-16-84 4z" fill="#241c2a"/><path d="M118 36q-8 44 2 92M204 44q-8 46 2 92" stroke="#0d0910" stroke-width="5" fill="none" opacity=".6"/>
      <g transform="translate(162 0)"><g fill="none" stroke-linecap="round"><path d="M-42 58q20 40 70 56M42 58q-20 40-70 56" stroke="#cfd4dc" stroke-width="6"/><path d="m16 118 14-16M-16 118l-14-16" stroke="#d6a243" stroke-width="5"/><path d="m27 113 13 8M-27 113l-13 8" stroke="#8a541f" stroke-width="7"/></g>
        <path d="M-24 74q0-24 24-24t24 24q0 12-8 17v12h-32V91q-8-5-8-17z" fill="#f4ead6"/><path d="M0 50q24 0 24 24 0 12-8 17v12H0z" fill="#d6c6ac"/><path d="M-17 76q7-9 14 0-2 9-9 8-6-1-5-8zM17 76q-7-9-14 0 2 9 9 8 6-1 5-8zM0 84l4 7h-8z" fill="#17121c"/><path d="M-9 95v8M-3 95v8M3 95v8M9 95v8" stroke="#17121c" stroke-width="2"/>
        <path d="M-26 68Q-24 44 0 44t26 24Q0 56-26 68z" fill="#b3324b"/><path d="m24 66 16-4-4 8 6 8-18-6z" fill="#8f2137"/><g fill="#f4ead6"><circle cx="-12" cy="56" r="2"/><circle cx="0" cy="51" r="2"/><circle cx="12" cy="56" r="2"/></g></g>
      <path d="M0 178q80-12 160-2t160-2v26H0z" fill="#220c16"/><path d="M194 162h70M208 170h44" stroke="#ffe0a0" stroke-width="3" stroke-linecap="round" opacity=".6"/><path d="M276 52q6-7 12 0 6-7 12 0M284 78q5-6 10 0 5-6 10 0" stroke="#3a1420" stroke-width="2.500" fill="none"/>`],
    seamap: ['Map to drowned waters', ['#2a1a18', '#4c3023'], `
      <circle cx="160" cy="100" r="110" fill="#f2b45c" opacity=".14"/><path d="m50 40 222-8 8 134-226 8z" fill="#140c0c" opacity=".5"/>
      <path d="m46 34 40 2 60-4 66 3 58-5 2 34-4 30 4 34-2 34-62-2-60 5-60-4-42 3 3-40-5-30z" fill="#e8d3a2"/><path d="m210 35 60-5 2 34-4 30 4 34-2 34-62-2z" fill="#d4b980"/><path d="m106 35-3 127M210 35l-2 125" stroke="#b99a62" stroke-width="1.500"/>
      <path d="M46 50q20-6 30 6t26 6 4 22-22 14-10 16-26 8l-4-30 3-22z" fill="#8f9a5c"/><path d="M270 92q-18-2-22 12t-16 16 2 20 34 8l4-20z" fill="#8f9a5c"/><path d="M132 54q10-8 22 0 6 10-6 14-20 4-16-14z" fill="#8f9a5c"/>
      <path d="m58 74 7-12 7 12zM70 82l6-11 7 11zM252 126l6-11 6 11z" fill="#5c6238"/>
      <path d="M96 122q22 22 44 4t26-30 38-14 24 4" stroke="#a3263a" stroke-width="3.500" stroke-dasharray="8 6" fill="none"/><path d="m226 78 14 14M240 78l-14 14" stroke="#a3263a" stroke-width="5" stroke-linecap="round"/>
      <g fill="none" stroke="#2c6468" stroke-linecap="round"><path d="M160 146q0-18 11-18t11 18M184 146q0-14 9-14t9 14M205 146q1-9 6-11" stroke-width="6"/><path d="M152 148h54" stroke-width="2.500"/></g><path d="M157 147q2-22-8-29-12-4-14 6l12 1q4 8 3 22z" fill="#2c6468"/><circle cx="144" cy="121" r="1.300" fill="#e8d3a2"/>
      <g transform="translate(190 58)"><circle r="17" fill="none" stroke="#6b4a31" stroke-width="1.500"/><path d="m0-23 5 18 18 5-18 5-5 18-5-18-18-5 18-5z" fill="#6b4a31"/><path d="M0-23 0 0l5-5zM23 0H0l5 5zM0 23V0l-5 5zM-23 0H0l-5-5z" fill="#d6a243"/></g>
      <g stroke="#7ba39a" stroke-width="2" fill="none" stroke-linecap="round"><path d="M112 88q4-4 8 0t8 0M112 146q4-4 8 0t8 0M222 54q4-4 8 0t8 0M176 114q4-4 8 0t8 0"/></g>
      <g transform="rotate(24 270 60)"><path d="M264 26h12v52h-12z" fill="#cfd4dc"/><path d="m264 78 6 26 6-26z" fill="#e7e9ec"/><path d="M270 26h6v52l-6 26z" fill="#9aa1ad"/><path d="M252 22h36v6h-36z" fill="#d6a243"/><path d="M265 0h10v22h-10z" fill="#5c2230"/></g>`]
  }

  let count = 0
  function svg(name) {
    if (!Object.hasOwn(ART, name)) return ''
    const [, stops, shapes] = ART[name]
    const id = `idea-art-${++count}` // each copy on the page needs its own gradient
    return `<svg class="idea-art" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${id}" x2="0" y2="1">${stops.map((c, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient></defs><rect width="320" height="200" fill="url(#${id})"/>${shapes}</svg>`
  }

  // How the cover picker groups them. Every drawing is in exactly one group.
  const GROUPS = [
    { label: 'Romantasy', names: ['wings', 'throne', 'dragon', 'castle', 'portal', 'stag', 'starcourt', 'sword', 'rose', 'crown', 'firebird', 'dagger', 'forest'] },
    { label: 'Urban fantasy', names: ['wolf', 'sigil', 'fangs', 'cat', 'subway', 'gargoyle', 'potions', 'motorcycle', 'street'] },
    { label: 'Gothic, mystery and more', names: ['lighthouse', 'house', 'greenhouse', 'mask', 'stage', 'books', 'letter', 'ship', 'salt'] },
    { label: 'Pirates and the deep', names: ['siren', 'reflection', 'merman', 'seadragon', 'kraken', 'drowned', 'temple', 'galleon', 'jollyroger', 'seamap'] },
  ]
  const LIST = GROUPS.flatMap(group => group.names.map(name => ({ name, label: ART[name][0], group: group.label })))
  // Older ideas with no saved cover get one of these by a hash of their id (ideas.js, artFor), so
  // this must stay the same drawings in the same order or their covers would change.
  const ORIGINAL = LIST.slice(0, 31).map(art => art.name)
  return { LIST, GROUPS, ORIGINAL, svg, has: name => Object.hasOwn(ART, name) }
})()

if (typeof module !== 'undefined' && module.exports) module.exports = QuillIdeaArt

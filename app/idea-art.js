/* idea-art.js — cover drawings for ideas that have no picture of their own.
 *
 * QuillIdeaArt.svg('castle') is one drawing; LIST is every one, in the order the picker shows.
 * Drawn on 320×200. A card shows the middle of it (about y 48 to 152), the picker shows it all,
 * so the subject sits in the middle band. Names are saved on ideas (idea.cover): never rename one.
 *
 * To add one, draw it here and put its name in GROUPS (test/idea-art.test.js checks both).
 */
const QuillIdeaArt = (() => {
  // Shapes shared by several drawings.
  const both = shapes => `${shapes}<g transform="matrix(-1 0 0 1 320 0)">${shapes}</g>`   // the same on both sides of the middle
  const STARS = '<g fill="#fff" opacity=".8"><circle cx="24" cy="60" r="1.6"/><circle cx="58" cy="34" r="1.3"/><circle cx="78" cy="74" r="1.7"/><circle cx="108" cy="52" r="1.2"/><circle cx="214" cy="40" r="1.4"/><circle cx="246" cy="66" r="1.7"/><circle cx="282" cy="50" r="1.3"/><circle cx="300" cy="82" r="1.5"/><circle cx="140" cy="28" r="1.3"/><circle cx="40" cy="96" r="1.2"/></g>'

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
      <g fill="#a9fff4"><circle cx="112" cy="88" r="2"/><circle cx="208" cy="82" r="2"/><circle cx="104" cy="126" r="1.800"/><circle cx="220" cy="128" r="1.800"/><circle cx="138" cy="64" r="1.600"/><circle cx="186" cy="56" r="1.600"/></g>`]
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
  ]
  const LIST = GROUPS.flatMap(group => group.names.map(name => ({ name, label: ART[name][0], group: group.label })))
  return { LIST, GROUPS, svg, has: name => Object.hasOwn(ART, name) }
})()

if (typeof module !== 'undefined' && module.exports) module.exports = QuillIdeaArt

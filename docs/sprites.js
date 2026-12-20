// Hand-drawn sprite tiles. '.' is transparent, colours 1–5 follow each skill's palette.
const ink = "#090923",
  sets = [
    ["18306c", "1778bc", "32c4ec", "8dfbff", "e2ffff"],
    ["31226b", "6144b2", "9364ef", "cba0ff", "f6dcff"],
    ["641a50", "ac3367", "ec5091", "ff9ebe", "fff0ed"],
    ["6c2629", "b24429", "fa7438", "ffb952", "ffe59e"],
    ["663621", "b46926", "e6962c", "ffdc55", "fffdc6"],
    ["123d53", "13786d", "2db889", "8ff78c", "edffc7"],
  ];
const rows = {
  qscope: [
    "..4.....4..",
    ".454...454.",
    "..345.543..",
    "...35553...",
    "..3355533..",
    ".4555W5554.",
    "..3355533..",
    "...35553...",
    "..345.543..",
    ".454...454.",
    "..4.....4..",
  ],
  spectroscopy: [
    ".....5.....",
    "....454....",
    "....454....",
    "...44334...",
    "...43434...",
    "..4434334..",
    "..4343334..",
    ".443433234.",
    ".434433234.",
    "45544444334",
    "32222222221",
  ],
  radar: [
    "........GGG",
    ".......GWWg",
    ".....GG33sg",
    "....G5532g.",
    "..GG332gg..",
    ".G5532g....",
    "G332gg.....",
    ".gggGg.....",
    "...GgGg....",
    "..Gg.gGg...",
    ".GG...GGg..",
  ],
  zebrafish: [
    ".......3...",
    ".....333...",
    "...344433..",
    "4.44435433.",
    "34355333k33",
    ".3444433332",
    "3333222222.",
    "3...22332..",
    "......32...",
  ],
  helix: [
    "..4.....3..",
    "..3444443..",
    "..2344342..",
    "...32223...",
    "....434....",
    ".....5.....",
    "....434....",
    "...32223...",
    "..2344342..",
    "..3444443..",
    "..3.....4..",
  ],
  atlasfs: [
    "....444....",
    "..4454444..",
    ".455444434.",
    "34444433332",
    "33344333222",
    "33323222222",
    "33333222222",
    "23333222221",
    "..2322221..",
    "....321....",
  ],
  relayipc: [
    "..44.......",
    ".4444444444",
    "44555555553",
    ".3433333322",
    "..32....3..",
    "........34.",
    "44444444444",
    "35555555543",
    "222222223..",
    ".......3...",
  ],
  makerspace: [
    "..G.G.G.G..",
    ".444444444.",
    "G433333332G",
    ".43GGGGG32.",
    "G43G555G32G",
    ".43G545G32.",
    "G43G555G32G",
    ".43GGGGG32.",
    "G433333332G",
    ".322222222.",
    "..g.g.g.g..",
  ],
  ibm: [
    "...33333...",
    "..4344433..",
    ".433333322.",
    "43331111332",
    "43315445132",
    "33111551113",
    "32122222112",
    ".233333332.",
    "..3GGGGG3..",
    "..ggggggg..",
  ],
  emory: [
    "....4GG....",
    "...G5Wg....",
    "..GGWg..W..",
    "..G5g...sW.",
    "..lg....sW.",
    "....gg..ss.",
    ".ssssssls..",
    "....Glll...",
    "...gGGg....",
    ".Wsssssssl.",
    ".llllllllc.",
  ],
  rahnev: [
    ".3...4...3.",
    ".3..444..3.",
    ".334555433.",
    "..3455543..",
    ".3455W5543.",
    "..3355533..",
    "..4.333.4..",
    ".3..23...3.",
    "3....32...3",
    "......3....",
    ".....3.....",
  ],
  soundings: [
    ".....5.....",
    ".....4...3.",
    "..4..4...4.",
    "..4.343.34.",
    "3.433433343",
    "34433433343",
    "..4.343.34.",
    "..4..4...3.",
    ".....4.....",
    ".....3.....",
  ],
  relay: [
    "......55444",
    ".....55443.",
    "....55433..",
    "...55433...",
    "..45555544.",
    ".44444543..",
    "....4543...",
    "...4543....",
    "..454......",
    ".343.......",
    "..3........",
  ],
  lens: [
    "..GGGGG....",
    ".G55444G...",
    "G5WW4333G..",
    "G5W43322G..",
    "G5433322G..",
    "G4333222G..",
    ".G33222Gg..",
    "..GGGGGgGg.",
    "........gGg",
    ".........gg",
  ],
  pilot: [
    ".GGGGGGGGG.",
    "G333333332g",
    "G322222212g",
    "G325222212g",
    "G322522212g",
    "G325222212g",
    "G322255212g",
    "ggggggggggg",
    "....GgG....",
    "..ggggggg..",
  ],
  capture: [
    "..44.44....",
    ".4543454...",
    ".3434324...",
    "..33.33....",
    "GGGGGGG..4g",
    "G333332g44g",
    "G344332g43g",
    "G333332g32g",
    "G222222g.2g",
    "ggggggg....",
  ],
  companion: [
    ".........5.",
    "...4....55.",
    "..45..544..",
    "..54.554...",
    ".454544....",
    "..5554.....",
    "..554......",
    ".454.......",
    ".54........",
    "4544444444.",
  ],
  "physics-ta": [
    "GGGGGGGGGGG",
    "G4443.3444G",
    "G.332.233.G",
    "G..22.22..G",
    "G...2.2...G",
    "G....5....G",
    "G...4.3...G",
    "G..44433..G",
    "G.5444433.G",
    "GGGGGGGGGGG",
  ],
  club: [
    ".G.........",
    "G5G........",
    ".G4444443..",
    ".G455444433",
    ".G44554443.",
    ".G4444443..",
    ".G33333333.",
    ".G.........",
    ".G.........",
    ".G.........",
    ".g.........",
  ],
  dobi: [
    "..444.444..",
    ".455444553.",
    "45454444543",
    "54444444443",
    "44444444432",
    ".433343332.",
    "..4333332..",
    "...43332...",
    "....432....",
    ".....3.....",
  ],
  folding: [
    "......4433.",
    ".....454332",
    ".....343232",
    "...4.33221.",
    "..334432...",
    ".343322....",
    "544321.....",
    "43322......",
    "3321.......",
    "22.........",
  ],
  sandia: [
    ".444444444.",
    "45444444432",
    "44k44444k32",
    "44444444432",
    "44444444432",
    "44444k44432",
    "44444444432",
    "44444444432",
    "34k44444k32",
    "33333333322",
    ".222222222.",
  ],
  shadowboxing: [
    "....444....",
    "....454....",
    ".444454444.",
    "45444443332",
    "44344443332",
    "44.34433332",
    "44.343..332",
    "444443..332",
    "44444333332",
    ".22222..22.",
  ],
  bloomberg: [
    ".....G.....",
    "..GGGyGGG..",
    "GGgggGgggGG",
    ".G...G...G.",
    "G.G..G..G.G",
    "G.G..G..G.G",
    "444..G..444",
    "33...G...33",
    "....gGg....",
    "...GGGGG...",
    "..ggggggg..",
  ],
};
const cache = new Map();
export function sprite(id, index = 0) {
  const key = [id, index].join(".");
  if (cache.has(key)) return cache.get(key);
  const art = rows[id];
  const n = Math.max(art.length, ...art.map((s) => s.length)) + 2;
  const cv = document.createElement("canvas");
  cv.width = n;
  cv.height = n;
  const ctx = cv.getContext("2d"),
    colors = {
      k: "#110f25",
      w: "#fffdf0",
      W: "#fffcda",
      c: "#35374f",
      l: "#737492",
      s: "#b8cbea",
      g: "#8e4836",
      G: "#de8d39",
      y: "#ffe073",
      r: "#bc412d",
    };
  sets[index].forEach((hex, i) => (colors[i + 1] = "#" + hex));
  const rect = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  };

  const paint = (art, x, y, outline = true) => {
    for (const edge of outline ? [true, false] : [false])
      art.forEach((row, j) =>
        [...row].forEach((c, i) => {
          if (c !== ".")
            rect(
              x + i - (edge ? 1 : 0),
              y + j - (edge ? 1 : 0),
              edge ? 3 : 1,
              edge ? 3 : 1,
              edge ? ink : colors[c],
            );
        }),
      );
  };
  paint(
    art,
    Math.floor((n - art[0].length) / 2),
    Math.floor((n - art.length) / 2),
  );
  const url = cv.toDataURL();
  cache.set(key, url);
  return url;
}

// Inked chapter symbols, each on its own transparent artboard.
const symbols = {
  atom: '<g transform="rotate(-18 40 40)" fill="none" stroke-width="4"><ellipse cx="40" cy="40" rx="37" ry="13"/><ellipse cx="40" cy="40" rx="37" ry="13" transform="rotate(60 40 40)"/><ellipse cx="40" cy="40" rx="37" ry="13" transform="rotate(120 40 40)"/><circle cx="40" cy="40" r="9" fill="#ff904d"/><circle cx="65" cy="14" r="5" fill="#c2f13a"/><circle cx="12" cy="47" r="5" fill="#c2f13a"/></g>',
  flask:
    '<g transform="rotate(12 40 40)"><path d="M28 17Q27 12 33 12H47Q54 12 52 18L48 21V34L68 62Q73 73 59 73H21Q6 72 13 61L32 33V21Z" fill="#c5f3e0"/><path d="M21 50Q28 45 39 51T58 49L68 63Q72 73 58 73H21Q6 72 13 61Z" fill="#c2f237"/><circle cx="39" cy="2" r="6" fill="#c2f237"/></g>',
  physics:
    '<g transform="rotate(-15 40 40)"><path d="M33 10h16v45H33z" fill="#ffe37e"/><path d="M8 64h64v9H8zM17 52h46v6H17z" fill="#ffd674"/><path d="M53 21C81 27 66 65 43 65H30v-9h12c18 0 19-19 7-23" fill="#82aff8"/><path d="M31 9h20v10H31zM31 39h19v10H31z" fill="#fff5cf"/><path d="M33 19h16v20H33z" fill="#9abaff"/><path d="M18 25l-7-4m7 15H9m9 9-7 4" fill="none"/></g>',
  systems:
    '<g transform="rotate(7 40 40)"><path d="M11 14Q11 9 17 9H64Q70 9 70 16V52Q70 57 63 57H17Q10 57 10 51Z" fill="#c3a0ff"/><path d="M19 18H61V46H19Z" fill="#fff7d0"/><path d="M33 58l-4 9h-7v5h36v-5h-7l-4-9Z" fill="#b898ff"/><path d="M31 28v3m17-3v3m-13 5q5 6 10 0" fill="none" stroke-width="3.6"/></g>',
  learning:
    '<g transform="rotate(-9 40 40)"><path d="M38 12Q23 6 17 22Q3 26 9 41Q2 58 20 62Q30 78 41 66Q55 76 62 60Q79 57 71 40Q78 24 62 20Q59 7 46 12L42 16Z" fill="#ff9cc0"/><path d="M42 16L41 66M17 22Q11 32 22 34M21 62Q14 54 25 48M9 41L15 40M31 26Q40 26 40 38M62 20Q63 32 55 32M71 40L65 41M62 60Q65 50 53 50M41 54Q41 47 47 46" fill="none" stroke-width="4"/></g>',
  tools:
    '<path d="M59 7Q40 3 39 23L11 53Q1 64 12 71Q18 76 27 67L57 37Q77 35 73 16L61 27 51 24 49 16Z" fill="#9ebedf"/><circle cx="18" cy="61" r="3" fill="#fff8d2"/><path d="M8 13 14 7 25 13 28 21 50 43 43 50 20 27 13 24Z" fill="#ffde78"/><path d="M36 50 50 36 71 57Q78 65 69 72Q63 77 56 70Z" fill="#ff9458"/><path d="M50 51 62 63" stroke-width="4"/>',
  teaching:
    '<g transform="rotate(-8 40 40)"><path d="M6 19v45q19-5 34 4 14-9 34-4V19Z" fill="#f8ac40"/><path d="M40 19Q30 10 11 11v46q20-2 29 6 12-9 29-6V11Q51 10 40 19Z" fill="#fff6ce"/><path d="M40 20v43m-21-39 12 3M19 34l12 3m-12 7 9 2m20-19 13-3m-13 13 13-3m-13 13 9-3" fill="none" stroke-width="3"/></g>',
  math: '<g transform="rotate(13 40 40)"><rect x="15" y="6" width="51" height="68" rx="7" fill="#baf052"/><path d="M23 15h35v16H23Z" fill="#fff5ce"/><path d="M26 42h2m11 0h2m11 0h2M26 53h2m11 0h2m11 0h2M26 64h2m11 0h2m11 0h2" stroke-width="6"/><path d="M39 24h1m7 0h1" stroke-width="3"/></g>',
};
export function picture(id, index = 0) {
  if (id === "hero")
    return '<img class="dob" src="assets/dobromir.png" alt="" draggable="false">';
  if (symbols[id])
    return (
      '<svg class="doodle" aria-hidden="true" viewBox="0 0 80 80" stroke="#180f09" fill="none" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">' +
      symbols[id] +
      "</svg>"
    );
  return (
    '<img class="tile" alt="" draggable="false" src="' +
    sprite(id, index) +
    '">'
  );
}

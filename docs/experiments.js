// Small, deterministic models of the mechanisms explained in fieldnotes.py.
// Coordinates are in world units, with Z up. Build a scene only on input.
// The renderer can then orbit the same geometry without rerunning the model.
const teal = "#4be6da",
  blue = "#539fff",
  gold = "#ffcf60",
  red = "#ff7d8c",
  dim = "#456289",
  white = "#eaf6ff",
  violet = "#b5a4ff";
const seq = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
const total = (a) => a.reduce((x, y) => x + y, 0);
const range = (title, label, max, start, draw, min = 0) => ({
  title,
  label,
  max,
  start,
  draw,
  min,
});
const pick = (title, options, draw, start = 0) => ({
  title,
  options,
  draw,
  start,
});
const tau = Math.PI * 2;
export function diagram(example, value) {
  const objects = [];
  const add = (type, p, c, extra) => objects.push({ type, p, c, ...extra });
  const box = (p, size, c) => add("box", p, c, { size });
  const dot = (p, r, c) => add("ball", p, c, { r });
  const link = (p, q, c = dim, w = 3, dash = false) =>
    add("line", p, c, { q, w, dash });
  const label = (p, text, c = white, offset = -20) =>
    add("text", p, c, { text, offset });
  const face = (p, c, opacity = 1) => add("face", p, c, { opacity });
  const route = (pts, c, width = 3) =>
    pts.slice(1).forEach((p, i) => link(pts[i], p, c, width));
  const bar = (x, y, h, c, width = 0.36, z = -1.45) =>
    box([x, y, z + h / 2], [width, width, Math.max(0.035, h)], c);
  const graph = { objects, yaw: 0.29, pitch: 0.37, span: 9.8 };
  const [result, note] = example.draw(
    { box, dot, link, label, face, route, bar, graph },
    value,
  );
  return { ...graph, result, note };
}

// Recorded public run. Each entry contains the observable, evolution time,
// posterior probability of ZZ_23 and estimated change in that coupling.
// github.com/dobromiriiliev/qscope/blob/92922b21e55acf921de0c2ea0298be26703a5d3e/assets/results/qscope_results.json
const trace = [
  ["X0", 0.8, 0.47919702498087374, 0.0000037546062610846476],
  ["X3", 0.8, 0.9997632975910616, -0.30069877344779666],
  ["X3", 1.2, 0.9999999970597443, -0.35576118795578304],
  ["X3", 1.5, 0.9999999978529166, -0.3862105953393249],
  ["X3", 1.5, 0.9999999959725221, -0.3571925494032868],
  ["X3", 1.5, 0.9999999956416479, -0.3539998699603722],
  ["X3", 1.5, 0.999999995726464, -0.3496956189245735],
];
const replicas = ["A", "C", "D"];
const readings = [
  2, 4, 1, 8, 3, 6, 2, 1, 5, 4, 9, 1, 2, 7, 3, 1, 4, 8, 2, 3, 6, 1, 2, 5,
];

export const examples = {
  "repo-1505314524": pick(
    "Span and basis",
    ["u + v", "w", "2u"],
    ({ graph, dot, link, label, face }, choice) => {
      // The first two columns are e1 and e2. The signed volume is the
      // z component of the last column, including zero for both distractors.
      const c = [[1,1,0], [0,0,1], [2,0,0]][choice];
      const P = (x,y,z=0) => [(x-.60)*1.68,(y-.47)*1.68,(z-.34)*1.9];
      graph.yaw = -.57;
      graph.pitch = .61;
      graph.span = 7.4;
      const base = [P(0,0),P(1,0),P(1,1),P(0,1)];
      face(base,teal,.23);
      for(let n=-3;n<=8;n++){
        const k=n/4;
        link(P(-.75,k),P(2,k),n===0?blue:dim,n===0?2.5:1);
        link(P(k,-.75),P(k,2),n===0?blue:dim,n===0?2.5:1);
      }
      if (c[2]) {
        const top = base.map(([x,y,z])=>[x,y,z+1.9]);
        face(top,gold,.22);
        top.forEach((tip,j)=>{
          const next=(j+1)%4;
          face([tip,top[next],base[next],base[j]],j%2?blue:teal,.14);
          link(tip,base[j],gold,2,true);
          link(tip,top[next],gold,2.8);
        });
      }
      const origin=P(0,0,0);
      const arrow=(xyz,name,color,offset=-30)=>{
        const tip=P(...xyz);
        const [x,y,z] = xyz.map(v => v / Math.hypot(...xyz));
        const wing = z ? [1,0,0] : [-y,x,0];
        const edge = sign => P(...xyz.map((v,i) =>
          v - .19 * [x,y,z][i] + sign * .09 * wing[i]
        ));
        link(origin,tip,color,7);
        face([edge(-1),tip,edge(1)],color,1);
        label(tip,name,color,offset);
      };
      arrow(c,["u + v","w","2u"][choice],gold);
      arrow([1,0,0],"u",teal,30);
      arrow([0,1,0],"v",violet,30);
      dot(origin,.075,white);
      return [
        c[2] ? "Rank 3 · Basis" : "Rank 2 · Same plane",
        ["Adding u and v stays in their plane. Try a direction outside it.",
         "The vertical vector w adds a third independent direction. Together they span all of 3D space.",
         "Doubling u changes its length. The direction is still the same."][choice]
      ];
    },
  ),

  qscope: range(
    "Which coupling changed?",
    "Experiment",
    7,
    1,
    ({ graph, dot, bar, label, link }, step) => {
      graph.yaw = -0.17;
      graph.pitch = 0.28;
      const [probe, time, confidence, delta] = trace[step - 1];
      const measured = Number(probe[1]);
      const points = seq(4, (i) => [(i - 1.5) * 2.12, 0.65, 0.71]);
      points.forEach((p, i) => {
        dot(p, 0.36, i === measured ? teal : blue);
        label(p, "q" + i, i === measured ? teal : white, -34);
        if (i < 3)
          link(p, points[i + 1], i === 2 ? gold : dim, i === 2 ? 10 : 5);
      });
      label([2.12, 0.65, 0.71], "ZZ₂₃", gold, 26);
      if (step <= 2) {
        for (let i = 0; i < 2; i++) {
          const x = (i - 0.5) * 2.9;
          const h = 1.26 * trace[i][2];
          bar(
            x,
            -0.7,
            i < step ? h : 0.04,
            i === step - 1 ? gold : i < step ? teal : dim,
            0.52,
          );
          label(
            [x, -0.7, -1.45],
            i < step ? (trace[i][2] * 100).toFixed(2) + "%" : "Next probe",
            i === step - 1 ? gold : white,
            36,
          );
        }
        link(
          [-2.6, -0.7, -1.45 + 1.26 * 0.9],
          [2.6, -0.7, -1.45 + 1.26 * 0.9],
          teal,
          2,
          true,
        );
        label([2.78, -0.7, -1.45 + 1.26 * 0.9], "90%", teal, -15);
      } else {
        // Zoom into the calibration estimates once localization is complete.
        const z = (d) => (d + 0.35) * 11 - 0.81;
        const pt = (i) => [(i - 3.5) * 1.08, -0.6, z(trace[i][3])];
        link([-3.32, -0.6, z(-0.35)], [3.32, -0.6, z(-0.35)], teal, 3, true);
        label([-3.32, -0.6, z(-0.35)], "−0.350", teal, 29);
        for (let i = 1; i < step; i++) {
          if (i > 1) link(pt(i - 1), pt(i), gold, 3);
          dot(pt(i), 0.114, i === step - 1 ? gold : white);
        }
        label(pt(step - 1), delta.toFixed(4), gold, 29);
      }
      const confidenceText =
        confidence > 0.9999 ? ">99.99%" : (confidence * 100).toFixed(2) + "%";
      return [
        step + " of 7   ·   " + confidenceText + " on ZZ₂₃",
        "Saved run, " +
          128 * step +
          " shots. " +
          probe +
          " at t = " +
          time.toFixed(1) +
          (step === 1
            ? " leaves the gold link below 50%. Advance one round to see what I learn by probing the other end."
            : step === 2
              ? " brings ZZ₂₃ above my 90% cutoff. Now I can estimate how much it changed."
              : " gives an estimated change of " +
                delta.toFixed(4) +
                ". The dashed line marks the change I put in, −0.350."),
      ];
    },
    1,
  ),

  atlasfs: {
    title: "Read chunk 12",
    toggles: replicas,
    start: 7,
    draw: ({ graph, box, dot, link, label }, mask) => {
      graph.yaw = 0.15;
      graph.pitch = 0.42;
      const active = replicas.findIndex((_, i) => mask & (1 << i));
      const client = [-2.9, -0.5, 0.8],
        directory = [-0.6, 1.2, 1.18];
      box(client, [1.15, 0.82, 0.55], teal);
      label(client, "Client", white, -35);
      box(directory, [1.4, 1, 0.58], violet);
      label(directory, "Coordinator", white, -37);
      link(client, directory, violet, 4);
      replicas.forEach((name, i) => {
        const p = [(i - 1) * 2.56 + 0.57, -0.5, -0.87],
          online = mask & (1 << i),
          color = online ? (active === i ? gold : blue) : dim;
        for (let j = -1; j <= 1; j++)
          box([p[0], p[1], p[2] + 0.3 * j], [1.38, 1, 0.25], color);
        dot([p[0] - 0.36, p[1] - 0.52, p[2] + 0.3], 0.065, online ? teal : red);
        link(directory, p, online ? dim : red, 2, true);
        if (active === i) {
          link(client, p, gold, 6);
          dot(
            client.map((x, j) => 0.5 * (x + p[j])),
            0.12,
            gold,
          );
        }
        label(p, name + (online ? "" : " off"), online ? white : red, 59);
      });
      return [
        active < 0 ? "Read unavailable" : "Reading from " + replicas[active],
        active < 0
          ? "Every copy of chunk 12 is offline. Bring one node back to resume the read."
          : active === 0
            ? "The coordinator tracks three copies. Take A offline to simulate a missed heartbeat and follow the gold line."
            : "I can retry the same chunk on " +
              replicas[active] +
              ". The gold line shows which copy serves the request.",
      ];
    },
  },

  zebrafish: range(
    "From events to motor speed",
    "Detection threshold",
    9,
    5,
    ({ graph, bar, label, face, link, dot }, v) => {
      graph.yaw = -0.22;
      graph.pitch = 0.31;
      const count = readings.filter((x) => x >= v).length;
      readings.forEach((x, i) =>
        bar(
          (i - 11.5) * 0.276,
          -0.75,
          x * 0.13,
          x >= v ? gold : dim,
          0.16,
          -1.49,
        ),
      );
      link(
        [-3.4, -0.78, v * 0.13 - 1.49],
        [3.4, -0.78, v * 0.13 - 1.49],
        white,
        1.7,
      );
      // A schematic sectioned hull and helical wake, dimensionless.
      const hull = (i, j) => {
        const r = 0.64 * Math.sin((i * Math.PI) / 18) ** 0.65;
        return [
          1.13 + 1.73 * Math.cos((i * Math.PI) / 18),
          0.42 + r * Math.cos((j * tau) / 24),
          0.73 + r * Math.sin((j * tau) / 24),
        ];
      };
      for (let i = 0; i < 18; i++)
        for (let j = 0; j < 24; j++)
          face(
            [hull(i, j), hull(i + 1, j), hull(i + 1, j + 1), hull(i, j + 1)],
            i === 7 ? teal : blue,
          );
      link([-0.3, 0.42, 0.73], [-1, 0.42, 0.73], white, 5);
      for (let j = 0; j < 3; j++) {
        const a = (j * tau) / 3 + 0.28 * count;
        link(
          [-0.97, 0.42, 0.73],
          [-0.97, 0.42 + 0.62 * Math.cos(a), 0.73 + 0.62 * Math.sin(a)],
          gold,
          10,
        );
      }
      for (let i = 0; i < count * 5; i++) {
        const a = i * 0.4;
        dot(
          [
            -1.06 - i * 0.027,
            0.42 + 0.48 * Math.cos(a),
            0.73 + 0.48 * Math.sin(a),
          ],
          0.045,
          teal,
        );
      }
      label([1.1, 0.42, 0.73], "Motor input", white, -62);
      label([0, -0.75, -1.49], "Sample signal", white, 22);
      const bins = seq(
        3,
        (i) => readings.slice(i * 8, i * 8 + 8).filter((n) => n >= v).length,
      );
      return [
        count +
          (count === 1 ? " event" : " events") +
          "   ·   " +
          bins.join(" / ") +
          " by interval",
        "Gold peaks meet the threshold. We used counts in each time window to vary motor speed through ROS. The trail shows relative input for this sample signal, in arbitrary units.",
      ];
    },
    1,
  ),

  helix: pick(
    "Fold 2 + 3 × 4",
    ["Parse", "Multiply", "Add"],
    ({ graph, dot, link, label }, v) => {
      graph.yaw = 0.36;
      graph.pitch = 0.25;
      const pos = [
        [0, 0, 1.43],
        [-2.32, -0.52, 0],
        [1.18, 0.6, 0],
        [0.2, -1, -1.25],
        [2.66, 0.3, -1.25],
      ];
      const nodes = [["+", 2, "×", 3, 4], ["+", 2, 12], [14]][v];
      if (v === 2) pos[0] = [0, 0, 0];
      nodes.forEach((n, i) => {
        if (i) link(pos[i < 3 ? 0 : 2], pos[i], i > 2 ? gold : blue, 5);
        dot(
          pos[i],
          v === 2 ? 0.86 : 0.44,
          i === (v === 2 ? 0 : 2) ? gold : teal,
        );
        label(pos[i], n, "#07152a", 0);
      });
      return [
        ["2 + (3 × 4)", "2 + 12", "14"][v],
        [
          "The parser puts multiplication below addition. Both operands of × are constants, so I can evaluate that branch first.",
          "Replacing the subtree with 12 leaves two constant inputs to the addition.",
          "The root is now a single literal. The generated program can use 14 directly.",
        ][v],
      ];
    },
  ),

  companion: range(
    "Replace row 1 with R₁ + tR₂",
    "Multiplier t",
    100,
    40,
    ({ graph, link, label, dot, face }, v) => {
      graph.pitch = 0.57;
      graph.yaw = -0.24;
      const t = v / 100;
      for (const [a, b, c] of [
        [1, 1, teal],
        [1 - t, -1 - t, gold],
      ]) {
        const point = (u, z) => [
          (u * a * 3) / Math.hypot(a, b),
          (u * b * 3) / Math.hypot(a, b),
          z,
        ];
        face(
          [point(-1, -1.25), point(1, -1.25), point(1, 1.25), point(-1, 1.25)],
          c,
          0.22,
        );
        for (let j = -4; j <= 4; j++)
          link(point(j / 4, -1.25), point(j / 4, 1.25), c, 1);
        for (let j = -2; j <= 2; j++)
          link(point(-1, j * 0.625), point(1, j * 0.625), c, j ? 1 : 5);
        label(point(0.88, 0.7), c === gold ? "R₁ + tR₂" : "R₂", c, -16);
      }
      dot([0, 0, 0], 0.16, white);
      label([0, 0, 0], "(2, 1)", white, 28);
      return [
        "t = " + t.toFixed(2),
        "The gold line is " +
          (1 + t).toFixed(2) +
          "x + " +
          (1 - t).toFixed(2) +
          "y = " +
          (3 + t).toFixed(2) +
          ". I extended both lines vertically so you can see the same intersection through every slice.",
      ];
    },
  ),

  folding: range(
    "Which residues make contact?",
    "Fold",
    3,
    2,
    ({ graph, dot, link, label }, v) => {
      graph.pitch = 0.45;
      graph.yaw = 0.75;
      const path = [
        [
          [0, 0, 0],
          [1, 0, 0],
          [2, 0, 0],
          [3, 0, 0],
          [4, 0, 0],
          [5, 0, 0],
          [6, 0, 0],
          [7, 0, 0],
        ],
        [
          [0, 0, 0],
          [1, 0, 0],
          [2, 0, 0],
          [3, 0, 0],
          [3, 1, 0],
          [2, 1, 0],
          [1, 1, 0],
          [0, 1, 0],
        ],
        [
          [0, 0, 0],
          [1, 0, 0],
          [2, 0, 0],
          [2, 0, 1],
          [2, 1, 1],
          [2, 1, 0],
          [1, 1, 0],
          [0, 1, 0],
        ],
        [
          [0, 0, 0],
          [1, 0, 0],
          [1, 0, 1],
          [0, 0, 1],
          [0, 1, 1],
          [1, 1, 1],
          [1, 1, 0],
          [0, 1, 0],
        ],
      ][v];
      const scale = [1, 1.72, 2, 2.12][v];
      const pts = path.map((p) =>
        p.map(
          (x, j) =>
            (x -
              ([7, 3, 2, 1][v] * (j === 0) +
                Number(j === 1 && v > 0) +
                Number(j === 2 && v > 1)) *
                0.5) *
            scale,
        ),
      );
      let contacts = 0;
      pts.forEach((p, i) => {
        dot(p, 0.29, i % 2 ? teal : blue);
        for (let j = 0; j < i; j++) {
          if (j === i - 1) link(p, pts[j], white, 5);
          else if (
            Math.abs(Math.hypot(...p.map((x, k) => x - pts[j][k])) - scale) <
            0.01
          ) {
            link(p, pts[j], gold, 5, true);
            contacts++;
          }
        }
      });
      label(pts[0], "1", white, -29);
      label(pts[7], "8", white, -29);
      return [
        contacts + " nonbonded contacts",
        "White bonds keep the eight residues in order. I count a gold contact when two residues share a lattice edge but aren’t consecutive in the chain. Compare the compact and extended configurations.",
      ];
    },
  ),

  spectroscopy: range(
    "Can I tell the spectra apart?",
    "Peak shift",
    20,
    9,
    ({ graph, route, label, link }, v) => {
      graph.yaw = 0.23;
      graph.pitch = 0.42;
      for (let j = 0; j < 2; j++) {
        const y = j ? -0.97 : 0.97,
          c = j ? gold : teal;
        const pts = seq(161, (i) => {
          const x = (i - 80) * 0.04;
          return [
            x,
            y,
            -1 +
              1.72 * Math.exp(-((x + 1.7) ** 2) / 0.11) +
              2.29 * Math.exp(-((x - 0.46 - j * v * 0.09) ** 2) / 0.17),
          ];
        });
        route(pts, c, 4);
        for (let i = 0; i < pts.length; i += 3)
          link([pts[i][0], y, -1], pts[i], c, 1.1);
        label([0.46 + j * v * 0.09, y, 1.29], j ? "B" : "A", c, -22);
      }
      return [
        "Δ = " + (v * 0.09).toFixed(2),
        "Two illustrative spectra share their left peak. Shift only the second peak of B. A measurement where the curves separate gives more evidence about the compound.",
      ];
    },
  ),

  relayipc: pick(
    "When can the reader stop?",
    ["Write bytes", "Close one end", "Close both"],
    ({ box, label, dot, link }, v) => {
      const read = [2.9, 0, 0],
        pipe = [0, 0, 0];
      box(read, [1.3, 1, 0.86], teal);
      label(read, "Reader", white, 47);
      box(pipe, [2.2, 1, 0.7], dim);
      label(pipe, "Pipe", white, 48);
      link(pipe, read, v === 2 ? teal : blue, 5);
      for (let i = 0; i < 2; i++) {
        const p = [-2.95, i ? 0.6 : -0.6, i ? 0.92 : -0.92],
          open = v <= i;
        box(p, [1.32, 0.93, 0.76], open ? gold : dim);
        label(p, i ? "Child" : "Parent", white, i ? -40 : 40);
        link(p, pipe, open ? gold : dim, 4, !open);
      }
      if (!v)
        for (let j = 0; j < 4; j++)
          dot([j * 0.42 - 0.64, -0.52, 0], 0.106, gold);
      return [
        ["4 bytes in the pipe", "Waiting for bytes", "End of file"][v],
        [
          "The child inherits a write descriptor. Either process can keep the pipe open.",
          "The reader drains the pipe. The child still has a write end, so an empty pipe can block.",
          "Once the last writer closes and the buffer is empty, the next read returns zero.",
        ][v],
      ];
    },
  ),

  makerspace: pick(
    "Match a job to a node",
    ["CPU job", "Reserve GPU too", "GPU workload"],
    ({ box, label, link, bar }, v) => {
      const job = [-2.8, 0, 0];
      box(job, [1.28, 0.96, 1], violet);
      label(job, "Job", white, 46);
      for (let j = 0; j < 2; j++) {
        const p = [1.12, j ? -0.85 : 0.85, j ? -0.77 : 0.77],
          c = j ? [dim, gold, teal][v] : teal;
        box(p, [3.14, 1.15, 0.22], dim);
        seq(6, (i) =>
          bar(p[0] + (i - 2.5) * 0.48, p[1], 0.43, c, 0.34, p[2] + 0.11),
        );
        link(job, p, c, 4, !!j && v === 0);
        label([2.96, p[1], p[2]], j ? "GPU" : "CPU", c === dim ? white : c, 0);
      }
      return [
        ["CPU only", "GPU reserved, idle", "GPU in use"][v],
        [
          "In this example I submit a CPU program with a matching Slurm resource request.",
          "Adding a GPU request reserves a device. The same CPU code still leaves it idle.",
          "A GPU workload needs both the resource request and commands that use the device.",
        ][v],
      ];
    },
  ),

  ibm: pick(
    "Retrieve the right table cell",
    ["Split rows", "Keep headings"],
    ({ box, label, link }, v) => {
      const cells = [
        ["Year", "Q1", "Q2"],
        ["2025", "17", "32"],
      ];
      cells.forEach((row, j) =>
        row.forEach((t, i) => {
          const p = [(i - 1) * 2, j ? -0.38 : 0.38, j ? -0.25 : 1.02],
            c = j ? (i === 2 && v ? gold : blue) : v ? teal : dim;
          box(p, [1.87, 0.68, 0.65], c);
          label(p, t, white, 0);
          if (v && j) link(p, [p[0], 0.38, 1.02], teal, 3);
        }),
      );
      label([0, -1, -1.35], v ? "Q2 → 32" : "17 or 32?", gold, 0);
      return [
        v ? "Q2 in 2025 = 32" : "Q2 in 2025 = ?",
        "In this example " +
          (v
            ? "the heading travels with each value. Search can return a chunk that answers the question."
            : "the retrieved row has lost its headings. Changing the vector index won’t put those labels back."),
      ];
    },
  ),

  radar: range(
    "Test a numerical change",
    "Shift",
    4,
    1,
    ({ bar, label, graph }, v) => {
      graph.pitch = 0.32;
      for (let j = 0; j < 2; j++) {
        const y = j ? -1.08 : 1.08;
        seq(9, (i) =>
          bar(
            (i - 4) * 0.72,
            y,
            [0.04, 0.45, 1.6, 0.98, 0.27][i - j * v] || 0.04,
            j ? gold : teal,
            0.49,
            -0.87,
          ),
        );
        label(
          [(j * v - 2) * 0.72, y, 0.73],
          j ? "Revision" : "Baseline",
          j ? gold : teal,
          -26,
        );
      }
      return [
        "Offset +" + v,
        "These example histograms show the spread across repeated runs. Shift the revision to see whether the difference between groups is large compared with the variation inside each group.",
      ];
    },
  ),

  sandia: pick(
    "Compare the entire sequence",
    ["Same seed", "Shift by one", "Change one"],
    ({ bar, label, link }, v) => {
      const a = [2, 4, 1, 5, 3, 7, 2, 6],
        b =
          v === 1
            ? [...a.slice(1), a[0]]
            : a.map((x, i) => x + (i === 5 ? v : 0));
      let mismatches = 0;
      a.forEach((x, i) => {
        const pos = (i - 3.5) * 0.74,
          bad = b[i] !== x;
        if (bad) mismatches++;
        bar(pos, 0.85, x * 0.25, blue, 0.45, -1.1);
        bar(pos, -0.85, b[i] * 0.25, bad ? gold : teal, 0.45, -1.1);
        link(
          [pos, 0.85, x * 0.25 - 1.1],
          [pos, -0.85, b[i] * 0.25 - 1.1],
          bad ? gold : dim,
          2,
          true,
        );
      });
      label([-3.38, 0.85, 0], "CPU", white, 0);
      label([-3.38, -0.85, 0], "GPU", white, 0);
      return [
        8 - mismatches + " of 8 match",
        "In these sample streams the means are " +
          (total(a) / 8).toFixed(2) +
          " and " +
          (total(b) / 8).toFixed(2) +
          ". " +
          [
            "Every pair agrees.",
            "The same values in a different order pass a mean check. Comparing positions catches the shift.",
            "A single changed value breaks exact reproducibility.",
          ][v],
      ];
    },
  ),

  emory: range(
    "What reaches the classifier?",
    "Mask width",
    6,
    4,
    ({ bar, label, graph }, v) => {
      graph.pitch = 0.78;
      graph.yaw = 0.31;
      let count = 0,
        other = 0;
      seq(9, (i) =>
        seq(5, (j) => {
          const inside = i >= 2 && i < 2 + v && j >= 1 && j <= 3,
            neighbor = i >= 6;
          if (inside) {
            count++;
            if (neighbor) other++;
          }
          bar(
            (i - 4) * 0.68,
            (j - 2) * 0.72,
            inside ? 1.14 : 0.16,
            inside ? (neighbor ? gold : teal) : neighbor ? "#885479" : dim,
            0.62,
            -0.7,
          );
        }),
      );
      return [
        count + " cells selected   ·   " + other + " from next region",
        "I use a synthetic grid to separate segmentation from classification. Widen the mask past four columns. The gold cells change the input before the classifier runs.",
      ];
    },
    1,
  ),

  rahnev: range(
    "Match locations across scans",
    "Slice",
    4,
    2,
    ({ bar, label, graph }, v) => {
      graph.pitch = 0.55;
      graph.yaw = 0.25;
      const signal = (i, j, k) =>
        Math.exp(-((i - 2) ** 2 + (j - 1) ** 2 + (k - 2) ** 2) / 2);
      seq(5, (k) =>
        seq(5, (i) =>
          seq(4, (j) => {
            const c = signal(i, j, k);
            if (k === v)
              bar(
                (i - 2) * 1.07,
                (j - 1.5) * 0.88,
                0.39 + 0.32 * c,
                c > 0.55 ? gold : c > 0.18 ? teal : blue,
                0.71,
                k * 0.64 - 1.48,
              );
            else
              bar(
                (i - 2) * 1.07,
                (j - 1.5) * 0.88,
                0.11,
                dim,
                0.11,
                k * 0.64 - 1.48,
              );
          }),
        ),
      );
      return [
        "Slice " + (v + 1) + " of 5",
        "In this synthetic volume the brightest voxel at the same x and y reads " +
          signal(2, 1, v).toFixed(2) +
          ". Moving one slice changes the input even before I compare scans.",
      ];
    },
  ),

  soundings: pick(
    "Follow a study question",
    ["Solutions", "Column span", "Pivots"],
    ({ dot, link, label }, v) => {
      const nodes = [
        [-2.5, -0.6, 0],
        [0, 1.4, 0.98],
        [2.5, -0.65, -0.48],
        [0, -1.46, -0.84],
      ];
      nodes.forEach((p, i) => {
        if (i < 3) link(p, nodes[(i + 1) % 3], i === v ? gold : dim, 4);
        else link(p, nodes[2], v === 2 ? teal : dim, 4);
        dot(p, v === i ? 0.48 : 0.29, v === i ? gold : i === 3 ? violet : teal);
        label(
          p,
          ["Ax = b", "Span", "Pivots", "Free variables"][i],
          white,
          i < 2 ? -33 : 33,
        );
      });
      return [
        [
          "Does Ax = b have a solution?",
          "Is b in the span of A’s columns?",
          "Is there a pivot in the added column?",
        ][v],
        [
          "I link this question to the column span question even though their keywords differ.",
          "If the columns can combine to give b, their coefficients are a solution of Ax = b.",
          "A pivot in the augmented column signals inconsistency. Otherwise I can use the free variables to describe the solutions.",
        ][v],
      ];
    },
  ),

  relay: pick(
    "Test a patch before applying it",
    ["Propose", "Test", "Apply"],
    ({ box, label, link }, v) => {
      const base = [-2.22, -0.6, -0.12],
        draft = [0.2, 1, 0.6],
        tests = [2.53, -0.76, -0.2];
      [base, draft, tests].forEach((p, i) => {
        for (let j = 0; j < 4; j++)
          box(
            [p[0], p[1], p[2] + j * 0.2],
            [1.62, 1, 0.15],
            i === 2
              ? v
                ? teal
                : dim
              : j === 1 && (v === 2 || i)
                ? gold
                : blue,
          );
        label(p, ["Source", "Patch", v ? "Passed" : "Test"][i], white, 34);
      });
      link(base, draft, v === 2 ? gold : blue, 4);
      link(draft, tests, v ? teal : dim, 4, !v);
      return [
        ["Draft only", "Test passes", "Source updated"][v],
        [
          "The proposed change replaces a single line in a working copy. The original file is unchanged.",
          "The example test accepts the patch. I can still review the diff before applying it.",
          "Only the reviewed line, in gold, changes in the source. The blocks show a sample four-line file.",
        ][v],
      ];
    },
  ),

  lens: range(
    "Extract a log with context",
    "Lines on either side",
    6,
    2,
    ({ box, label, link }, v) => {
      const lines = [
        "open",
        "load",
        "parse",
        "check",
        "read",
        "build()",
        "error",
        "retry",
        "exit",
        "close",
        "report",
        "save",
        "done",
      ];
      lines.forEach((line, i) => {
        const z = (6 - i) * 0.25,
          selected = Math.abs(i - 6) <= v,
          c = i === 6 ? gold : selected ? teal : dim;
        box([-1.94, 0, z], [1.32 + line.length * 0.12, 0.74, 0.17], c);
        if (selected) {
          box([1.67, 0, z], [1.8, 0.74, 0.17], c);
          link([-1, 0, z], [0.77, 0, z], c, 1);
        }
      });
      label([-2, 0, 1.46], "Log", white, -31);
      label([1.7, 0, 0.08], "107 · error", gold, 0);
      return [
        2 * v + 1 + " of 13 lines",
        "Lines " +
          (107 - v) +
          "–" +
          (107 + v) +
          " keep their source numbers. " +
          (v
            ? "I can now see build() on line 106, immediately before the error."
            : "The match alone leaves out the function that failed."),
      ];
    },
  ),

  pilot: pick(
    "Refresh the action list",
    ["Open menu", "Select item", "New page"],
    ({ box, label, link }, v) => {
      const controls = [
        ["1 · Menu", "2 · Home"],
        ["1 · Close", "2 · Docs", "3 · About"],
        ["1 · Back", "2 · Search"],
      ][v];
      box([-0.42, 0.64, 0], [5.05, 0.23, 2.88], dim);
      controls.forEach((t, i) => {
        const p = [i === 0 ? -1.96 : 1.02, -0.42, 1 - i * 0.88];
        box(p, [2.56, 0.43, 0.68], i === 1 ? gold : blue);
        label(p, t, white, 0);
        link([p[0], 0.6, p[2]], p, white, 3);
      });
      return [
        ["2 opens Home", "2 opens Docs", "2 opens Search"][v],
        "In this sample browser, action 2 changes with the page. I refresh the numbered controls after each interaction so an old number can’t silently stand for a new action.",
      ];
    },
  ),

  capture: range(
    "Line up two recordings",
    "Trim start",
    6,
    2,
    ({ box, label, link, graph }, v) => {
      graph.yaw = 0.18;
      for (let j = 0; j < 2; j++) {
        const start = j ? v : 0,
          p = [start * 0.34, j ? -0.58 : 0.58, j ? -0.5 : 0.5];
        box(p, [(10 - start) * 0.68, 1, 0.53], j ? gold : teal);
        for (let i = start; i < 10; i++)
          link(
            [(i - 5) * 0.68, p[1] - 0.51, p[2] - 0.22],
            [(i - 5) * 0.68, p[1] - 0.51, p[2] + 0.22],
            dim,
            1.5,
          );
        label(p, j ? "Camera" : "Screen", white, j ? 40 : -40);
      }
      return [
        10 - v + " s together",
        "This ten-second example keeps the screen recording in place. Moving the camera clip’s in-point changes its visible duration while the timeline still references both original files.",
      ];
    },
  ),

  central: pick(
    "Search the launcher",
    ["All", "Soundings", "Capture"],
    ({ box, label, link }, v) => {
      const titles = ["Soundings Math", "Soundings Graph", "Dual Capture"];
      const root = [0, 1, 1.01];
      box(root, [2, 1, 0.73], blue);
      label(root, "Search", white, 0);
      const hits = titles.filter(
        (t) => !v || t.includes(v === 1 ? "Soundings" : "Capture"),
      );
      hits.forEach((t, i) => {
        const p = [(i - (hits.length - 1) * 0.5) * 2.84, -0.67, -0.64];
        box(p, [2.25, 0.99, 0.58], teal);
        link(root, p, teal, 3);
        label(p, t, white, i % 2 ? -40 : 41);
      });
      return [
        hits.length + " " + (hits.length === 1 ? "match" : "matches"),
        "I can search by part of a tool’s name. This small index uses three of my public project titles. Each matching entry points back to one tool.",
      ];
    },
  ),

  "physics-ta": range(
    "Predict the landing point",
    "Launch speed",
    16,
    11,
    ({ route, label, dot, link, graph }, v) => {
      graph.pitch = 0.31;
      graph.yaw = 0.15;
      const path = (s) =>
        seq(41, (i) => {
          const t = ((i / 40) * s * Math.SQRT2) / 9.81;
          return [-3.64, 0, -1.15].map(
            (x, j) =>
              x +
              [
                s * Math.SQRT1_2 * t * 0.27,
                0,
                (s * Math.SQRT1_2 * t - 4.905 * t * t) * 0.36,
              ][j],
          );
        });
      const ref = path(13),
        pred = path(v);
      route(ref, teal, 3);
      route(pred, gold, 5);
      dot(pred[40], 0.13, gold);
      link([-3.8, 0, -1.15], [3.9, 0, -1.15], white, 2);
      label(ref[20], "13 m/s", teal, -25);
      return [
        ((v * v) / 9.81).toFixed(2) + " m at " + v + " m/s",
        "At 45° with no drag, range grows with the square of launch speed. I compare the gold path to a 13 m/s reference. Height is exaggerated for clarity.",
      ];
    },
    6,
  ),

  dobi: range(
    "Find the moment viewers leave",
    "Second",
    11,
    5,
    ({ bar, dot, link, label }, v) => {
      const series = [100, 96, 94, 93, 91, 72, 70, 66, 68, 64, 62, 61];
      series.forEach((x, i) =>
        bar(
          (i - 5.5) * 0.58,
          0.3,
          x * 0.029,
          i === v ? gold : blue,
          0.48,
          -1.16,
        ),
      );
      const point = [(v - 5.5) * 0.58, 0.3, series[v] * 0.029 - 1.16];
      dot(point, 0.11, gold);
      label(point, series[v] + "%", gold, -23);

      link([-3.4, -1, -1.3], [3.4, -1, -1.3], dim, 7);
      dot([point[0], -1, -1.3], 0.145, gold);
      const diff = series[v] - series[v - 1];
      return [
        v + " s   ·   " + (diff > 0 ? "+" : "") + diff + " percentage points",
        "This sample retention curve drops most sharply at 5 seconds. I can go back to that moment on the timeline and check what changed in the edit.",
      ];
    },
    1,
  ),

  shadowboxing: range(
    "Prune a partial placement",
    "First cell",
    5,
    3,
    ({ bar, label, graph }, v) => {
      graph.pitch = 0.5;
      const choices = seq(5, (i) => i + 1).filter(
        (n) => n + v === 6 && n !== v,
      );
      seq(5, (i) => {
        const valid = choices.includes(i + 1),
          x = (i - 2) * 1.22;
        bar(x, 0.2, v * 0.36, blue, 0.81);
        bar(x, -0.8, (i + 1) * 0.36, valid ? gold : dim, 0.8);
        label([x, -0.8, -1.26], String(i + 1), valid ? gold : white, 35);
      });
      return [
        choices.length
          ? "Keep " + v + " + " + choices[0]
          : "No legal completion",
        "A miniature constraint example. Pair the blue value with each candidate from 1 to 5. The two numbers must differ and sum to six. Only legal matches turn gold.",
      ];
    },
    1,
  ),

  bloomberg: pick(
    "Compare contracts at one expiry",
    ["30 days", "60 days", "90 days"],
    ({ bar, graph, label }, v) => {
      graph.pitch = 0.84;
      graph.yaw = -0.1;
      const rows = [
        [9, 6, 3, 2, 1],
        [10, 7, 5, 3, 2],
        [11, 8, 6, 4, 3],
      ];
      rows.forEach((row, j) =>
        row.forEach((x, i) =>
          bar(
            (i - 2) * 1.15,
            (1 - j) * 1.12,
            x * 0.23,
            j === v ? gold : dim,
            0.75,
            -1.24,
          ),
        ),
      );
      label([-2.32, -1.12, -1.24], "90", white, 35);
      label([2.32, -1.12, -1.24], "110", white, 35);
      return [
        "Strike 100   ·   Premium " + rows[v][2],
        "This sample option chain has strikes from 90 to 110. Each bar is a call premium. Switch expiration dates to compare the middle strike across rows.",
      ];
    },
  ),
};

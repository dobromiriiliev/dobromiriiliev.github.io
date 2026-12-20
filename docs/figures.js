// Small worked examples for the project notebooks. The inputs below are
// illustrative. No lab measurements or private project data are loaded.
import { Vector3, Matrix4 } from "./assets/three.core.min.js";
const ink = "#dcecff",
  blue = "#71dafa",
  gold = "#ffdb7c",
  pink = "#ff95b8",
  dim = "#395477";
const line = (x, y, a, b, c = dim, w = 1) =>
  '<path d="M' +
  x +
  " " +
  y +
  "L" +
  a +
  " " +
  b +
  '" stroke="' +
  c +
  '" stroke-width="' +
  w +
  '" fill="none"/>';
const point = (x, y, r, c) =>
  '<circle cx="' +
  x +
  '" cy="' +
  y +
  '" r="' +
  r +
  '" fill="' +
  c +
  '" stroke="#071229" stroke-width="1.4"/>';
const label = (x, y, t, c = ink, anchor = "middle") =>
  '<text x="' +
  x +
  '" y="' +
  y +
  '" text-anchor="' +
  anchor +
  '" fill="' +
  c +
  '">' +
  t +
  "</text>";
const series = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
const rect = (x, y, w, h, c) =>
  '<rect x="' +
  x +
  '" y="' +
  y +
  '" width="' +
  w +
  '" height="' +
  h +
  '" fill="' +
  c +
  '"/>';
function axes(cx, cy, d) {
  return (
    series(
      13,
      (j) =>
        line(cx + (j - 6) * d, 0, cx + (j - 6) * d, 264, "#16314f") +
        line(0, cy + (j - 6) * d, 520, cy + (j - 6) * d, "#16314f"),
    ) +
    line(0, cy, 520, cy, "#527494") +
    line(cx, 0, cx, 264, "#527494")
  );
}
const plots = {
  companion: [
    "Add a multiple of row 2 to row 1",
    0,
    100,
    35,
    (v) => {
      const t = v / 100,
        x = 266,
        y = 132;
      const a = 45 * (1 - t),
        b = 45 * (1 + t);
      const plot =
        axes(x - 90, y + 45, 45) +
        line(x - 160, y + 160, x + 160, y - 160, blue, 3) +
        line(x - 5 * a, y - 5 * b, x + 5 * a, y + 5 * b, gold, 3) +
        point(x, y, 7, ink) +
        label(x + 23, y + 4, "(2, 1)", ink, "start") +
        label(14, 25, "x − y = 1", blue, "start") +
        label(505, 244, "R₁ + tR₂", gold, "end");
      return [
        plot,
        "t = " + t.toFixed(2),
        "The first row gives " +
          (1 + t).toFixed(2) +
          "x + " +
          (1 - t).toFixed(2) +
          "y = " +
          (3 + t).toFixed(2) +
          ". Both lines still contain (2, 1).",
      ];
    },
  ],
  soundings: [
    "Change the second coordinate of b",
    -20,
    20,
    10,
    (v) => {
      const y = v / 10;
      return [
        axes(190, 137, 48) +
          line(0, 137, 520, 137, blue, 5) +
          line(190, 137, 238, 137 - y * 48, gold, 3) +
          point(238, 137 - y * 48, 7, gold) +
          label(250, 127 - y * 48, "b = (1, " + y + ")", gold, "start") +
          label(504, 162, "column space", blue, "end"),
        "y = " + y,
        y === 0
          ? "The point is on the axis. One solution is s = 1 and t = 0."
          : "Every combination of the two columns has a second coordinate of zero. Move the point onto the blue line to find a solution.",
      ];
    },
  ],
  qscope: [
    "Choose one of the 60 candidate changes",
    1,
    60,
    44,
    (v) => {
      const r = Math.floor((v - 1) / 20),
        j = (v - 1) % 20;
      const drift = (i) => (i < 10 ? i - 10 : i - 9) * 0.05;
      const pairs = ["01", "12", "23"];
      const mat = new Matrix4()
        .makeRotationX(-0.49)
        .multiply(new Matrix4().makeRotationY(-0.18));
      const pos = (i, k) => {
        const p = new Vector3(drift(i) * 373, 0, (k - 1) * 129).applyMatrix4(
          mat,
        );
        return [278 + p.x, 128 + p.y];
      };
      const plot =
        series(
          3,
          (k) =>
            line(...pos(0, k), ...pos(19, k)) +
            label(
              pos(0, k)[0] - 18,
              pos(0, k)[1] + 5,
              "J" + pairs[k],
              k === r ? gold : ink,
              "end",
            ) +
            series(20, (i) =>
              point(
                ...pos(i, k),
                k === r && j === i ? 9 : 5,
                k === r && j === i ? gold : k === r ? blue : "#7192ba",
              ),
            ),
        ) +
        label(14, 24, "Candidate couplings", ink, "start") +
        label(66, 249, "−0.50", blue) +
        label(442, 249, "+0.50", blue);
      return [
        plot,
        "J" + pairs[r] + " = " + (1 + drift(j)).toFixed(2),
        "I change coupling " +
          pairs[r] +
          " by " +
          (drift(j) > 0 ? "+" : "") +
          drift(j).toFixed(2) +
          ". The other two stay at 1. Each dot is a hypothesis I can evaluate for all 98 experiments.",
      ];
    },
  ],
  atlasfs: [
    "Number of reachable replicas",
    0,
    3,
    2,
    (v) => {
      const plot =
        label(260, 30, "Chunk 12", ink) +
        line(260, 46, 260, 80, blue, 2) +
        point(260, 81, 15, blue) +
        series(3, (i) => {
          const x = 90 + i * 170,
            c = i < v ? (i === v - 1 ? gold : blue) : dim;
          return (
            line(260, 82, x, 172, c, 3) +
            rect(x - 41, 169, 82, 38, c) +
            label(x, 194, ["A", "C", "D"][i], "#061024") +
            label(
              x,
              236,
              i >= v ? "offline" : i === v - 1 ? "read here" : "available",
              i >= v ? "#95abc6" : c,
            )
          );
        });
      return [
        plot,
        v + " of 3",
        v
          ? "Here I’ve added D as a third copy. In this example I try D, then C, then A. The first reachable copy is on " +
            ["A", "C", "D"][v - 1] +
            "."
          : "No copy is reachable. Trying a machine that holds a different chunk cannot satisfy this read.",
      ];
    },
  ],
  helix: [
    "Constant folding step",
    0,
    2,
    0,
    (v) => {
      function dot(x, y, t, c = blue) {
        return point(x, y, 20, c) + label(x, y + 6, t, "#081832");
      }
      const plot =
        v === 2
          ? dot(260, 122, "14", gold)
          : line(260, 46, 163, 135, dim, 3) +
            line(260, 46, 349, 135, dim, 3) +
            dot(260, 46, "+") +
            dot(163, 135, "2") +
            (v === 1
              ? dot(349, 135, "12", gold)
              : line(349, 135, 277, 219, dim, 3) +
                line(349, 135, 420, 219, dim, 3) +
                dot(349, 135, "×", gold) +
                dot(277, 219, "3") +
                dot(420, 219, "4"));
      return [
        plot,
        ["2 + 3 × 4", "2 + 12", "14"][v],
        [
          "Both inputs to the multiplication are constants.",
          "I can now evaluate the addition at the root.",
          "The expression has become one literal. I can use it in the next statement.",
        ][v],
      ];
    },
  ],
  zebrafish: [
    "Detection threshold",
    1,
    9,
    5,
    (v) => {
      const signals = [
        2, 4, 1, 8, 3, 6, 2, 1, 5, 4, 9, 1, 2, 7, 3, 1, 4, 8, 2, 3, 6, 1, 2, 5,
      ];
      const counts = [0, 0, 0];
      const plot =
        series(signals.length, (i) => {
          const value = signals[i],
            hit = value >= v;
          if (hit) counts[Math.floor(i / 8)]++;
          return rect(
            22 + i * 20,
            207 - value * 18,
            12,
            value * 18,
            hit ? blue : dim,
          );
        }) +
        line(12, 207 - v * 18, 508, 207 - v * 18, gold, 2) +
        line(178, 20, 178, 218) +
        line(338, 20, 338, 218) +
        series(3, (i) =>
          label(98 + i * 160, 242, counts[i] + " detected", blue),
        );
      return [
        plot,
        "Threshold " + v,
        "These are illustrative peak heights in three equal intervals. Raising the threshold can reduce the count sent to the controller even though the signal is unchanged.",
      ];
    },
  ],
  radar: [
    "Shift the second set of runs",
    0,
    4,
    1,
    (v) => {
      const x = (i) => 45 + (i - 98) * 53;
      return [
        series(
          9,
          (i) =>
            line(x(i + 98), 35, x(i + 98), 221) + label(x(i + 98), 247, i + 98),
        ) +
          label(18, 24, "Reference", blue, "start") +
          label(18, 137, "Revision", gold, "start") +
          series(
            3,
            (i) =>
              point(x(99 + i), 73, 10, blue) +
              point(x(99 + i + v), 177, 10, gold),
          ),
        "Δ mean = " + v,
        "Illustrative runs only. The two means are 100 and " +
          (100 + v) +
          ". The range within each set stays at two units as I move the second set.",
      ];
    },
  ],
  folding: [
    "Move along both paths",
    0,
    2,
    1,
    (v) => {
      const ps = [
        [82, 132],
        [257, 48],
        [257, 216],
        [438, 132],
      ];
      return [
        series(
          2,
          (i) =>
            line(...ps[0], ...ps[1 + i], v >= 1 ? blue : dim, 4) +
            line(...ps[1 + i], ...ps[3], v >= 2 ? blue : dim, 4),
        ) +
          series(
            4,
            (i) =>
              point(...ps[i], 24, [0, 1, 1, 2][i] === v ? gold : ink) +
              label(ps[i][0], ps[i][1] + 6, "ABCD"[i], "#112343"),
          ),
        "Step " + v,
        [
          "The two routes start in the same configuration A.",
          "The intermediate configurations B and C are distinct.",
          "Both routes end in D. There are two paths and one final configuration.",
        ][v],
      ];
    },
  ],
};
export function mountFigure(page) {
  const figure = page.querySelector(".experiment");
  if (!figure || figure.firstElementChild) return;
  const [title, min, max, value, draw] = plots[figure.dataset.figure];
  figure.innerHTML =
    '<div class="figurebar">' +
    title +
    '<output></output></div><svg role="img" viewBox="0 0 520 264"></svg><input type="range" aria-label="' +
    title +
    '" min="' +
    min +
    '" max="' +
    max +
    '" value="' +
    value +
    '"><figcaption></figcaption>';
  const input = figure.querySelector("input"),
    svg = figure.querySelector("svg");
  input.oninput = () => {
    const [plot, out, caption] = draw(+input.value);
    svg.innerHTML = plot;
    svg.setAttribute("aria-label", title + ". " + out + ". " + caption);
    figure.querySelector("output").textContent = out;
    figure.querySelector("figcaption").textContent = caption;
  };
  input.oninput();
}

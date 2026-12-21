import { Matrix4, Vector3 } from "./assets/three.core.min.js";

import { diagram, examples } from "./experiments.js?v=atlas22";

// The home page uses native Soundings Math renders. Sample the same
// parametric surfaces here so a visitor can turn them without a GPU.
const { sin, cos, exp, hypot, sqrt, PI } = Math,
  tau = 2 * PI;
const amber = [255, 210, 78],
  coral = [255, 73, 117],
  mint = [108, 255, 231],
  white = [240, 250, 255];
const clamp = (x, a, b) => Math.max(a, Math.min(x, b));
function geometry(id, value) {
  const u = value / 100;
  const vertices = [],
    faces = [],
    dots = [];
  let yaw = 0.56,
    pitch = 0.53,
    origin = 0;
  function vertex(x, y, z, h = 0.5) {
    vertices.push({
      point: new Vector3(x, y, z),
      h: clamp(h, 0, 1),
      v: new Vector3(),
    });
    return vertices.length - 1;
  }
  function sheet(fn, m = 80, n = 80) {
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= m; i++) {
        const a = vertex(...fn(i / m, j / n));
        if (i && j)
          faces.push(a - m - 2, a - 1, a - m - 1, a - 1, a, a - m - 1);
      }
  }
  function mark(pt, color, size) {
    dots.push([vertex(...pt), color, size]);
  }
  function line(fn, color, size = 1.8, n = 530) {
    for (let i = 0; i <= n; i++) mark(fn(i / n), color, size);
  }
  function plot(width, fn, scale = 0.38) {
    sheet((u, v) => {
      const x = width * (u - 0.5),
        y = width * (v - 0.5),
        z = fn(x, y);
      return [x, y, z, 0.5 + scale * z];
    });
  }
  const strip = (a, b) => [
    (2.03 + b * cos(a / 2)) * cos(a),
    (2.03 + b * cos(a / 2)) * sin(a),
    b * sin(a / 2),
  ];
  switch (id) {
    case "mobius":
      yaw = -0.75;
      pitch = 0.57;
      sheet(
        (u, v) => [
          ...strip(tau * u, 0.78 * (2 * v - 1)),
          0.52 + 0.34 * cos(PI * u) * (2 * v - 1),
        ],
        155,
        35,
      );
      line((t) => strip(2 * u * tau * t, 0.78), amber, 2.5, 1400);
      mark(strip(2 * u * tau, 0.78), amber, 7);
      break;
    case "saddle":
      yaw = 0.63;
      pitch = 0.38;
      plot(4.4, (x, y) => (x * x - y * y) / 3, 1 / 3.23);
      // Display z at one third scale to keep the two parabolas in view.
      for (const angle of [(u * PI) / 2, ((u + 1) * PI) / 2]) {
        const cross = (t) => {
          const d = 4.4 * (t - 0.5),
            x = d * cos(angle),
            y = d * sin(angle);
          return [x, y, (x * x - y * y) / 3];
        };
        const color = angle === (u * PI) / 2 ? amber : coral;
        line(cross, color, 2.55);
        for (const t of [0, 1]) mark(cross(t), color, 5);
      }
      mark([0, 0, 0], white, 6);
      break;
    case "waves":
      pitch = 0.54;
      plot(
        5.3,
        (x, y) =>
          (sin(4 * hypot(x - 1.18, y) - tau * u) +
            sin(4 * hypot(x + 1.18, y) - tau * u)) /
          2,
        0.5,
      );
      for (const x of [-1.18, 1.18]) mark([x, 0, 1.22], amber, 6);
      break;
    case "descent": {
      yaw = -0.38;
      pitch = 1.01;
      origin = 0.95;
      sheet(
        (u, r) => [
          3.12 * r * cos(tau * u),
          1.973261 * r * sin(tau * u),
          1.557504 * r * r,
          r * r,
        ],
        112,
        48,
      );
      let x = -1.66,
        y = 1.54;
      for (let i = 0; i < value; i++) {
        const p = (t) => {
          const a = x * (1 - 0.32 * 2.12 * t),
            b = y * (1 - 0.8 * 2.12 * t);
          return [a, b, 0.16 * a * a + 0.4 * b * b + 0.015];
        };
        mark(p(0), amber, 4);
        line(p, amber, 2, 240);
        [x, y] = p(1);
      }
      mark([0, 0, 0.02], white, 5);
      break;
    }
    case "gaussian": {
      yaw = 0.64;
      pitch = 0.62;
      origin = 0.85;
      const a = u,
        k = 1 - a * a,
        peak = 1.55 / sqrt(k);
      sheet((u, v) => {
        const x = 5.4 * (u - 0.5),
          y = 5.4 * (v - 0.5),
          h = exp(-(x * x + y * y - 2 * a * x * y) / (2 * k));
        return [x, y, h * peak, h];
      });
      line(
        (t) => [
          1.3 * cos(t * tau),
          1.3 * (a * cos(t * tau) + sqrt(k) * sin(t * tau)),
          peak * exp((-1.3 * 1.3) / 2),
        ],
        coral,
        2.3,
      );
      mark([0, 0, peak], amber, 6);
      break;
    }
    case "sweep": {
      yaw = 0.59;
      pitch = 0.48;
      const arc = u * tau;
      const body = (r, t) => [r * r - 2, r * cos(t), r * sin(t)];
      sheet((u, v) => [...body(2 * u, v * arc), 0.13 + 0.78 * u]);
      sheet((u, v) => [
        2,
        2 * u * cos(arc * v),
        2 * u * sin(arc * v),
        0.15 + 0.5 * u,
      ]);
      for (const t of [0, arc]) {
        sheet(
          (u, v) => [
            4 * u * u - 2,
            2 * u * v * cos(t),
            2 * u * v * sin(t),
            0.15 + 0.6 * v,
          ],
          64,
          20,
        );
        line((u) => body(2 * u, t), t ? amber : mint, 2);
      }
      line((t) => [t * 5.1 - 2.5, 0, 0], white, 1);
      break;
    }
    case "fourier": {
      yaw = -0.68;
      pitch = 0.31;
      const angle = tau * 0.85;
      let cy = 0,
        cz = 0;
      line((t) => [6.05 * t - 2.3, 0, 0], white, 0.75);
      for (let k = 1; k <= value * 2 - 1; k += 2) {
        const r = 4 / (PI * k),
          y = r * cos(k * angle),
          z = r * sin(k * angle);
        line(
          (t) => [-2.11, cy + r * cos(t * tau), cz + r * sin(t * tau)],
          [87, 190, 255],
          1,
        );
        line((t) => [-2.11, cy + y * t, cz + z * t], amber, 1.5, 220);
        mark([-2.11, cy, cz], white, 3);
        cy += y;
        cz += z;
      }
      line((t) => [-2.11 + 1.63 * t, cy * (1 - t), cz], white, 1);
      line(
        (t) => {
          let z = 0;
          for (let k = 1; k <= value * 2 - 1; k += 2)
            z += (4 / (PI * k)) * sin(k * (angle - tau * t));
          return [-0.48 + 4.28 * t, 0, z];
        },
        coral,
        2,
        1300,
      );
      break;
    }
    case "standing":
      plot(5.2, (x, y) => (sin(2 * x + tau * u) * cos(2 * y)) / 2);
      break;
    case "rings":
      plot(5.2, (x, y) => cos(3 * hypot(x, y) - tau * u));
      break;
    case "vortex":
      plot(5.2, (x, y) => sin(x * y * u));
      break;
    case "ridges":
      plot(5.2, (x, y) => cos(2 * x + tau * u) + sin(2 * y));
      break;
    case "ripple":
      plot(
        5.2,
        (x, y) => (sin(2 * x) * cos(2 * y)) / (1 + u * (x * x + y * y)),
      );
      break;
  }
  let radius = 0;
  for (const { point } of vertices) {
    point.z -= origin;
    radius = Math.max(radius, point.length());
  }
  return { vertices, faces, dots, radius, yaw, pitch };
}

// Use a depth buffer so the far edge of the band disappears behind its
// near side, including when it turns edge-on. No draw-order shortcuts.
function renderer(canvas) {
  const w = canvas.width,
    h = canvas.height,
    ctx = canvas.getContext("2d");
  const frame = ctx.createImageData(w, h),
    rgba = frame.data,
    zbuf = new Float32Array(w * h);
  const palette = [
    [54, 30, 159],
    [48, 77, 227],
    [7, 156, 245],
    [0, 211, 223],
    [96, 236, 145],
    [210, 250, 142],
  ];
  function pixel(i, z, c, shade = 1) {
    if (z < zbuf[i]) return;
    zbuf[i] = z;
    const k = 4 * i;
    rgba[k] = c[0] * shade;
    rgba[k + 1] = c[1] * shade;
    rgba[k + 2] = c[2] * shade;
    rgba[k + 3] = 255;
  }
  const colors = Array.from({ length: 31 }, (_, i) => {
    const t = i / 6,
      j = Math.min(4, Math.floor(t));
    return palette[j].map((v, k) => v + (palette[j + 1][k] - v) * (t - j));
  });
  function triangle(A, B, C) {
    const a = A.v,
      b = B.v,
      c = C.v,
      dx = b.x - a.x,
      dy = b.y - a.y,
      ex = c.x - a.x,
      ey = c.y - a.y,
      det = dx * ey - dy * ex;
    if (Math.abs(det) < 0.001) return;
    const x0 = Math.max(0, Math.ceil(Math.min(a.x, b.x, c.x))),
      x1 = Math.min(w - 1, Math.floor(Math.max(a.x, b.x, c.x)));
    const y0 = Math.max(0, Math.ceil(Math.min(a.y, b.y, c.y))),
      y1 = Math.min(h - 1, Math.floor(Math.max(a.y, b.y, c.y)));
    const dz = b.z - a.z,
      ez = c.z - a.z;
    const shade =
      0.62 +
      (0.38 * Math.abs(det)) / hypot(det, dy * ez - dz * ey, dz * ex - dx * ez);
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const u = ((x - a.x) * ey - (y - a.y) * ex) / det,
          v = ((y - a.y) * dx - (x - a.x) * dy) / det;
        if (u < -1e-6 || v < -1e-6 || u + v > 1.000001) continue;
        const level = 30 * (A.h + u * (B.h - A.h) + v * (C.h - A.h));
        pixel(
          y * w + x,
          a.z + u * dz + v * ez,
          colors[Math.round(level)],
          shade,
        );
      }
  }
  return ({ vertices, faces, dots, radius }, yaw, pitch, branch) => {
    rgba.fill(0);
    zbuf.fill(-Infinity);
    const scale = (0.47 * h) / radius;
    const matrix = new Matrix4()
      .makeRotationX(pitch - PI / 2)
      .multiply(new Matrix4().makeRotationZ(-yaw));
    if (branch) matrix.premultiply(branch.rotation);
    for (const { v, point } of vertices) {
      v.copy(point).applyMatrix4(matrix);
      if (branch) v.multiplyScalar(branch.project(v, 83 / radius));
      v.multiplyScalar(scale);
      v.x += w / 2;
      v.y = h / 2 - v.y;
    }
    for (let i = 0; i < faces.length; i += 3)
      triangle(
        vertices[faces[i]],
        vertices[faces[i + 1]],
        vertices[faces[i + 2]],
      );
    for (const [idx, color, size] of dots) {
      const { x, y, z } = vertices[idx].v,
        r = size * 1.55;
      for (
        let j = Math.max(0, Math.ceil(y - r));
        j <= Math.min(h - 1, y + r);
        j++
      ) {
        for (
          let i = Math.max(0, Math.ceil(x - r));
          i <= Math.min(w - 1, x + r);
          i++
        ) {
          if ((x - i) ** 2 + (y - j) ** 2 <= r * r)
            pixel(j * w + i, z + 4, color);
        }
      }
    }
    ctx.putImageData(frame, 0, 0);
  };
}

// Parameters expose one operation in each of the original editor scenes.
const surfaces = {
  saddle: [
    "Saddle point",
    "Slice angle",
    0,
    90,
    0,
    (v) =>
      v === 45
        ? "At 45° both slices lie flat. Along y = ±x the squared terms cancel."
        : "I turn both slices through z = x² − y². The yellow section " +
          (v < 45 ? "opens up" : "opens down") +
          " and the red one bends the other way. Try 45°.",
  ],
  mobius: [
    "Möbius strip",
    "Edge trace",
    0,
    100,
    63,
    (v) =>
      v === 100
        ? "Two laps bring the marker back to the start. The strip has just one edge."
        : "Trace the gold edge. At 50% the marker has gone around once and reached the opposite side of the starting cross section.",
  ],
  waves: [
    "Interference",
    "Wave phase",
    0,
    100,
    42,
    () =>
      "I add the height of the two waves at every point. Advance the phase to see crests reinforce each other on the center line.",
  ],
  descent: [
    "Gradient descent",
    "Steps",
    1,
    12,
    6,
    () =>
      "Each gold segment points downhill. The steep direction makes me overshoot the center, so the path zigzags as the steps get shorter.",
  ],
  gaussian: [
    "Gaussian contours",
    "Correlation",
    -80,
    80,
    65,
    () =>
      "View the red contour from above. At zero correlation it’s round. Changing the sign changes the direction in which it stretches.",
  ],
  fourier: [
    "Fourier series",
    "Odd harmonics",
    1,
    9,
    6,
    () =>
      "I sum the heights of the rotating vectors. Adding higher odd harmonics makes the red curve approach a square wave, with an overshoot near each jump.",
  ],
  sweep: [
    "Solid of revolution",
    "Sweep",
    1,
    100,
    65,
    () =>
      "I rotate y = √x around the horizontal axis. At a full turn each cross section has area πx. The gold edge shows how far I’ve swept.",
  ],
  standing: [
    "Wave grid",
    "Horizontal phase",
    0,
    100,
    54,
    () =>
      "I multiply a sine wave by a cosine. Shifting the sine wave leaves every row where the cosine vanishes at zero.",
  ],
  rings: [
    "Circular waves",
    "Wave phase",
    0,
    100,
    0,
    () =>
      "The height depends on distance from the center. Advancing the phase moves the crests outward and preserves the circular symmetry.",
  ],
  vortex: [
    "Product waves",
    "Frequency",
    20,
    200,
    100,
    () =>
      "The height is sin(kxy). Increase k to pack more waves into the same area. Both axes stay at zero.",
  ],
  ridges: [
    "Crossing ridges",
    "Horizontal phase",
    0,
    100,
    0,
    () =>
      "I add two perpendicular waves. Shifting one changes where the peaks meet, while the second wave stays in place.",
  ],
  ripple: [
    "Damped waves",
    "Damping",
    0,
    300,
    100,
    () =>
      "I divide the wave grid by 1 + k(x² + y²). Raise k and the waves near the edges flatten first.",
  ],
};
function surfaceSpec(id) {
  const [title, label, min, max, start, note] = surfaces[id];
  return { title, label, min, max, start, note };
}
function surfaceScene(id, value, spec) {
  const unit =
    id === "saddle"
      ? value + "°"
      : id === "gaussian" || id === "vortex" || id === "ripple"
        ? (value / 100).toFixed(2)
        : id === "descent" || id === "fourier"
          ? String(value)
          : value + "%";
  return {
    ...geometry(id, id === "saddle" ? (value / 90) * 100 : value),
    result: unit,
    note: spec.note(value),
  };
}

// Project the solids and paths with the same Three.js camera as the surfaces.
// Put annotations in screen space after projection to keep text upright.
function paint(canvas, scene, yaw, pitch, branch) {
  const ctx = canvas.getContext("2d"),
    w = canvas.width,
    h = canvas.height;
  const matrix = new Matrix4()
    .makeRotationX(pitch - PI / 2)
    .multiply(new Matrix4().makeRotationZ(-yaw));
  if (branch) matrix.premultiply(branch.rotation);
  const position = (p) => {
    const v = new Vector3(...p).applyMatrix4(matrix);
    const factor = branch ? branch.project(v, 37) : 19 / (19 - v.z);
    return { v, factor };
  };
  // Keep the full model in frame when a long horizontal axis turns vertical.
  let k = w / scene.span;
  const fit = (p, r = 0) => {
    const { v, factor: zoom } = position(p);
    const factor = 1 / zoom;
    k = Math.min(
      k,
      ((h / 2 - 22) * factor) / (Math.abs(v.y) + r),
      ((w / 2 - 20) * factor) / (Math.abs(v.x) + r),
    );
  };
  for (const obj of scene.objects) {
    if (obj.type === "face") obj.p.forEach((p) => fit(p));
    else if (obj.type === "box") {
      for (let i = 0; i < 8; i++)
        fit(obj.p.map((x, j) => x + obj.size[j] * (i & (1 << j) ? 0.5 : -0.5)));
    } else {
      fit(obj.p, obj.r);
      if (obj.q) fit(obj.q);
    }
  }
  const project = (p) => {
    const { v, factor } = position(p);
    return [w / 2 + k * v.x * factor, h / 2 - k * v.y * factor, v.z, factor];
  };
  const strokes = [],
    labels = [];
  const tint = (hex, n) =>
    "rgb(" +
    [1, 3, 5]
      .map((i) =>
        Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * n)),
      )
      .join(",") +
    ")";
  function line(p, q, c, size, dash) {
    ctx.beginPath();
    ctx.moveTo(p[0], p[1]);
    ctx.lineTo(q[0], q[1]);
    ctx.strokeStyle = c;
    ctx.lineWidth = size;
    if (dash) ctx.setLineDash([10, 9]);
    ctx.stroke();
    if (dash) ctx.setLineDash([]);
  }
  ctx.clearRect(0, 0, w, h);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  if (!branch)
    for (let i = -5; i <= 5; i++) {
      line(project([i, -3, -1.64]), project([i, 3, -1.64]), "#599adc30", 1.5);
      if (Math.abs(i) <= 3)
        line(project([-5, i, -1.64]), project([5, i, -1.64]), "#599adc30", 1.5);
    }
  function polygon(pts, c, opacity = 1) {
    const a = pts.map(project);
    const [p, q, r] = a;
    const u = new Vector3(...q.slice(0, 3)).sub(new Vector3(...p.slice(0, 3)));
    const v = new Vector3(...r.slice(0, 3)).sub(new Vector3(...p.slice(0, 3)));
    u.z *= k;
    v.z *= k;
    const normal = u.cross(v).normalize();
    if (normal.z < 0) normal.negate();
    const shade = 0.69 - 0.39 * normal.y - 0.15 * normal.x + 0.15 * normal.z;
    strokes.push([
      a.reduce((acc, v) => acc + v[2], 0) / a.length,
      () => {
        ctx.beginPath();
        a.forEach(([x, y]) => ctx.lineTo(x, y));
        ctx.closePath();
        ctx.globalAlpha = opacity;
        ctx.fillStyle = tint(c, shade);
        ctx.fill();
        ctx.strokeStyle = tint(c, shade * 1.2);
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.globalAlpha = 1;
      },
    ]);
  }
  for (const obj of scene.objects) {
    const { type, p, c } = obj;
    if (type === "face") {
      polygon(p, c, obj.opacity);
      continue;
    }
    const at = project(p);
    const [x, y, z, factor] = at;
    if (type === "text") labels.push({ ...obj, at });
    if (type === "line") {
      const other = project(obj.q);
      // Divide long connectors so a single deep endpoint can't hide the whole path.
      const n = 1 + Math.floor(Math.abs(other[2] - z) * 4);
      const point = (i) => at.map((x, j) => x + ((other[j] - x) * i) / n);
      for (let i = 0; i < n; i++) {
        const a = point(i),
          b = point(i + 1);
        strokes.push([
          (a[2] + b[2]) / 2,
          () => line(a, b, c, obj.w * 1.7, obj.dash),
        ]);
      }
    }
    if (type === "ball") {
      const r = k * obj.r * factor;
      strokes.push([
        z + obj.r * 0.65,
        () => {
          const g = ctx.createRadialGradient(
            x - 0.31 * r,
            y - 0.42 * r,
            0,
            x,
            y,
            r,
          );
          g.addColorStop(0, "#fff");
          g.addColorStop(0.23, tint(c, 1.25));
          g.addColorStop(0.67, c);
          g.addColorStop(1, tint(c, 0.54));
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, tau);
          ctx.fill();
        },
      ]);
    }
    if (type === "box") {
      const pts = Array.from({ length: 8 }, (_, i) =>
        p.map((x, j) => x + obj.size[j] * (i & (1 << j) ? 0.5 : -0.5)),
      );
      for (const f of [
        [0, 1, 3, 2],
        [4, 5, 7, 6],
        [0, 1, 5, 4],
        [2, 3, 7, 6],
        [0, 2, 6, 4],
        [1, 3, 7, 5],
      ])
        polygon(
          f.map((i) => pts[i]),
          c,
        );
    }
  }
  strokes.sort((a, b) => a[0] - b[0]).forEach(([, draw]) => draw());
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = branch
    ? "bold 42px Arial, sans-serif"
    : "bold 38px Arial, sans-serif";
  const placed = [];
  for (const {
    text,
    c,
    at: [x, y],
    offset,
  } of labels) {
    if (scene.flow) {
      ctx.font = "bold 36px Arial, sans-serif";
      const size = Math.max(
        26,
        Math.min(36, Math.floor((36 * 306) / ctx.measureText(text).width)),
      );
      ctx.font = "bold " + size + "px Arial, sans-serif";
    }
    const hw = ctx.measureText(text).width / 2 + 10;
    const left = clamp(x, hw + 3, w - hw - 3);
    const base = y + offset * (branch ? 1.8 : 1.65);
    let top = clamp(base, 25, h - 25);
    for (
      let d = 1;
      d < 23 &&
      placed.some(
        ([a, b, r]) => Math.abs(a - left) < r + hw && Math.abs(b - top) < 45,
      );
      d++
    ) {
      top = clamp(base + Math.ceil(d / 2) * 47 * (d % 2 ? 1 : -1), 25, h - 25);
    }
    placed.push([left, top, hw]);
    if (Math.abs(top - y) > 78) line([left, top], [x, y], "#a9cce891", 2);
    ctx.lineWidth = 7;
    ctx.strokeStyle = c === "#07152a" ? "#ffffff82" : "#07152a";
    ctx.strokeText(text, left, top);
    ctx.fillStyle = c;
    ctx.fillText(text, left, top);
  }
}

import { feature, walkthrough } from "./walkthrough.js?v=atlas22";

const saved = new Map();
const originalDemo = (id) =>
  id === "soundings-math" || Object.hasOwn(examples, id);
export const hasDemo = (id) => originalDemo(id) || !!feature(id);
// The settings belong to the project. Each open branch owns a separate
// canvas, and the standalone page retains local orbit controls.
let standalone;
export function mountDemo(host, id, branch = false) {
  if (!host || !hasDemo(id)) return;
  if (!branch) standalone?.remove();
  const root = document.createElement("section");
  if (!branch) standalone = root;
  root.className = "liveDemo";
  root.dataset.demoId = id;
  host.replaceChildren(root);
  const math = id === "soundings-math";
  const guide = feature(id);
  const portable = guide && walkthrough(id);
  // The featured lesson has its own question and controls. A new repository
  // walkthrough remains available on the project page without replacing it.
  const lesson = host.classList.contains("atlasInstrument") ||
    (branch && id === "repo-1505314524" &&
      new URLSearchParams(location.hash.split("?")[1]).get("topic") === "math1554-2");
  let latest = !!guide && !lesson;
  function settings() {
    const key = latest ? id + "@" + guide.svg : id;
    if (!saved.has(key)) saved.set(key, { model: "saddle" });
    return saved.get(key);
  }
  let state = settings();
  root.innerHTML =
    '<div class="liveTitle"><strong></strong><button type="button" class="resetDemo">Reset</button></div><div class="livePlot"><canvas tabindex="0" width="1080" height="560"></canvas><span>Drag to rotate</span></div><div class="liveTools"></div><div class="liveReading" aria-live="polite" aria-atomic="true"><b></b><span></span></div>';
  const get = (sel) => root.querySelector(sel);
  const canvas = get("canvas"),
    controls = get(".liveTools");
  let spec, scene, drag, frame, view;
  if (branch) {
    get(".livePlot span").remove();
    const title = get(".liveTitle");
    root.prepend(get(".livePlot"));
    host.orientModel = (next) => {
      view = next;
      draw();
    };
    for (const control of [title, controls]) {
      control.onpointerdown = (e) => e.stopPropagation();
      control.onkeydown = (e) => e.stopPropagation();
    }
  }
  const render = math ? renderer(canvas) : paint.bind(null, canvas);
  function draw() {
    frame = 0;
    render(scene, state.yaw, state.pitch, view);
  }
  function resetView() {
    state.yaw = scene.yaw;
    state.pitch = scene.pitch;
    draw();
  }
  function update(value, reset = false) {
    state.value = value;
    scene = math
      ? surfaceScene(state.model, value, spec)
      : diagram(spec, value);
    const range = get("input");
    if (range) {
      range.value = value;
      get("output").textContent = math
        ? scene.result
        : id === "companion" && !latest
          ? (value / 100).toFixed(2)
          : value;
      range.setAttribute("aria-valuetext", get("output").textContent);
    }
    for (const [i, button] of [
      ...controls.querySelectorAll("button"),
    ].entries()) {
      const on = spec.toggles ? !!(value & (1 << i)) : value === i;
      button.setAttribute("aria-pressed", on);
      if (spec.toggles)
        button.textContent = spec.toggles[i] + (on ? " online" : " offline");
    }
    get(".liveReading b").textContent = math ? "" : scene.result;
    get(".liveReading span").textContent = latest && !branch ? "" : scene.note;
    if (branch) {
      host.dataset.hint = scene.note;
      host.dataset.result = scene.result;
      host.dispatchEvent(new CustomEvent("explain", { bubbles: true }));
    }
    canvas.setAttribute(
      "aria-label",
      (latest ? guide.alt : spec.title) +
        ". " +
        scene.result +
        (branch
          ? ". Drag or press Shift with arrow keys to turn the tree."
          : ". Drag or use arrow keys to rotate. Home resets the view."),
    );
    if (reset || state.yaw == null) resetView();
    else draw();
  }
  function configure(reset = false) {
    spec = latest ? portable : math ? surfaceSpec(state.model) : examples[id];
    root.dataset.mode = latest ? "walkthrough" : "demo";
    if (mode) {
      mode.textContent = latest ? "Original demo" : "Walkthrough";
      mode.setAttribute(
        "aria-label",
        latest
          ? "Show the original interactive demo"
          : "Show the current GitHub walkthrough",
      );
    }
    root.setAttribute("aria-label", "Interactive 3D example. " + spec.title);
    get(".liveTitle strong").textContent = math ? "Soundings Math" : spec.title;
    controls.replaceChildren();
    if (math) {
      const select = document.createElement("select");
      select.setAttribute("aria-label", "Soundings Math scene");
      for (const [key, [title]] of Object.entries(surfaces))
        select.add(new Option(title, key));
      select.value = state.model;
      select.onchange = () => {
        state.model = select.value;
        configure(true);
        get("select").focus({ preventScroll: true });
      };
      controls.append(select);
    }
    if (spec.options || spec.toggles) {
      for (const [i, text] of (spec.options || spec.toggles).entries()) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = text;
        button.onclick = () =>
          update(spec.toggles ? state.value ^ (1 << i) : i);
        controls.append(button);
      }
    } else {
      const lab = document.createElement("label");
      lab.textContent = spec.label;
      const input = document.createElement("input");
      input.type = "range";
      input.min = spec.min;
      input.max = spec.max;
      input.setAttribute("aria-label", spec.label);
      input.oninput = () => update(input.valueAsNumber);
      lab.append(input, document.createElement("output"));
      controls.append(lab);
    }
    update(reset ? spec.start : (state.value ?? spec.start), reset);
  }
  let mode;
  if (guide && originalDemo(id) && !lesson) {
    mode = document.createElement("button");
    mode.type = "button";
    mode.className = "switchDemo";
    mode.onclick = () => {
      latest = !latest;
      state = settings();
      configure();
    };
    get(".resetDemo").before(mode);
  }
  get(".resetDemo").onclick = () => update(spec.start, true);
  if (branch) {
    configure();
    return;
  }
  function turn(dx, dy) {
    state.yaw -= dx;
    state.pitch = clamp(state.pitch + dy, -PI / 2, PI / 2);
    if (!frame) frame = requestAnimationFrame(draw);
  }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0 || drag) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  canvas.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return;
    turn((e.clientX - drag.x) * 0.012, (e.clientY - drag.y) * 0.012);
    drag.x = e.clientX;
    drag.y = e.clientY;
  };
  canvas.onlostpointercapture = () => {
    drag = null;
  };
  canvas.onkeydown = (e) => {
    if (e.key === "Home") resetView();
    else if (e.key.startsWith("Arrow"))
      turn(
        ({ ArrowRight: 1, ArrowLeft: -1 }[e.key] || 0) * 0.16,
        ({ ArrowDown: 1, ArrowUp: -1 }[e.key] || 0) * 0.16,
      );
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  configure();
}

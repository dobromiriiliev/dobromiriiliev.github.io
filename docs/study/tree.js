import { Vector3, Matrix4 } from "../assets/three.core.min.js";
import { $, el, btn, link } from "./controls.js";
const host = $("plane"),
  nodes = $("nodes"),
  paths = $("paths"),
  clamp = (x, a, b) => Math.min(b, Math.max(a, x));
let objects = [],
  yaw = 0,
  pitch = 0,
  scale = 1,
  x = 0,
  y = 0,
  pan = false,
  blocked = false,
  focus = 0,
  course;
const pointers = new Map();
let pinching = false;
function line(tag, attrs) {
  const e = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  paths.append(e);
  return e;
}
function fit() {
  yaw = pitch = x = y = 0;
  scale = 1;
  paint();
}
function paint() {
  const w = host.clientWidth,
    h = host.clientHeight;
  if (!w || !objects.length) return;
  const compact = w < 510,
    mid = w / 2;
  const m = new Matrix4()
    .makeRotationX(pitch)
    .multiply(new Matrix4().makeRotationY(yaw));
  for (const n of objects) {
    const width =
      n.kind === "root"
        ? compact
          ? 100
          : 136
        : compact
          ? 112
          : Math.min(164, Math.floor(w * 0.23));
    n.width = width;
    n.el.style.setProperty("--size", width + "px");
  }
  const projected = objects.map((n, i) => {
    const z = n.p.z * Math.min(w, h) * 0.25;
    const v = new Vector3(
      n.p.x * (mid - (compact ? 68 : 92)),
      n.p.y * (h / 2 - 62),
      z,
    );
    const q = v.clone().applyMatrix4(m);
    const k = 920 / (920 - clamp(q.z, -450, 450));
    return {
      ...n,
      i,
      x: q.x * k,
      y: q.y * k,
      z: q.z,
      height: n.el.offsetHeight,
    };
  });
  // Displace only the screen labels. World positions never drift between drags.
  const pivot = { ...(projected[focus] || projected[0]) };
  for (const n of projected) {
    n.x =
      mid +
      x +
      scale * (n.x - pivot.x) +
      pivot.p.x * (mid - (compact ? 68 : 92));
    n.y = h / 2 + y + scale * (n.y - pivot.y) + pivot.p.y * (h / 2 - 62);
  }
  const placed = [];
  let crowded = false;
  for (const n of [...projected].sort((a, b) =>
    a.i === focus ? -1 : b.i === focus ? 1 : a.i - b.i,
  )) {
    const left = n.x,
      top = n.y;
    const inset = n.width / 2 + 7,
      space = n.height / 2 + 8;
    let best = Infinity,
      site;
    const locked = scale === 1 && x === 0 && y === 0;
    for (let radius = 0; radius < 1000 && radius <= best + 24; radius += 14) {
      const steps = radius ? 24 : 1;
      for (let j = 0; j < steps; j++) {
        let a = left + radius * Math.cos((2 * Math.PI * j) / steps),
          b = top + radius * Math.sin((2 * Math.PI * j) / steps);
        if (locked) {
          a = clamp(a, inset, w - inset);
          b = clamp(b, space, h - space);
        }
        if (
          placed.some(
            (t) =>
              Math.abs(a - t.x) < (n.width + t.width) / 2 + 12 &&
              Math.abs(b - t.y) < (n.height + t.height) / 2 + 14,
          )
        )
          continue;
        const d = Math.hypot(left - a, top - b);
        if (d < best) {
          best = d;
          site = [a, b];
        }
      }
    }
    if (site) [n.x, n.y] = site;
    else crowded = true;
    placed.push(n);
    n.el.style.left = n.x + "px";
    n.el.style.top = n.y + "px";
    n.el.style.zIndex = String(Math.round(n.z) + 550);
  }
  // If a long title fills the last gap, reserve equal-height bands for
  // this projection. Keep depth order and restore free projection when it fits.
  if (crowded) {
    const pairs = Math.ceil(projected.length / 2);
    const ordered = [...projected].sort((a, b) => a.y - b.y);
    for (let j = 0; j < pairs; j++) {
      const pair = ordered.slice(2 * j, 2 * j + 2).sort((a, b) => a.x - b.x);
      pair.forEach((n, i) => {
        n.x = w * (pair.length === 1 ? 0.5 : i ? 0.76 : 0.24);
        n.y = (h * (j + 0.5)) / pairs;
        n.el.style.left = n.x + "px";
        n.el.style.top = n.y + "px";
      });
    }
  }
  paths.replaceChildren();
  const root = projected[0];
  // Ground plane and a shallow orbit give the same pivot a depth reference.
  for (const r of [0.55, 0.96]) {
    const ring = [];
    for (let k = 0; k <= 64; k++) {
      const t = (Math.PI * k) / 32;
      const a = new Vector3(
        Math.cos(t) * r * (w / 2 - 72),
        Math.sin(t) * r * (h / 2 - 58),
        Math.sin(2 * t) * 72 * r,
      ).applyMatrix4(m);
      const f = (scale * 920) / (920 - a.z);
      ring.push(root.x + a.x * f + "," + (root.y + a.y * f));
    }
    line("polyline", {
      points: ring.join(" "),
      fill: "none",
      stroke: "var(--orbit)",
      "stroke-dasharray": "3 6",
    });
  }
  for (const n of projected.slice(1)) {
    const start = projected[n.parent || 0] || root,
      dx = n.x - start.x,
      dy = n.y - start.y;
    const c =
      n.i === focus
        ? "var(--focus)"
        : n.kind === "leaf"
          ? "var(--link)"
          : n.done
            ? "var(--growth)"
            : "var(--curve)";
    const d =
      "M" +
      start.x +
      "," +
      start.y +
      " C" +
      (start.x + dx * 0.65) +
      "," +
      start.y +
      " " +
      (n.x - dx * 0.48) +
      "," +
      n.y +
      " " +
      n.x +
      "," +
      n.y;
    line("path", {
      d,
      stroke: "var(--space)",
      "stroke-width": 6,
      fill: "none",
    });
    const path = line("path", {
      d,
      fill: "none",
      stroke: c,
      "stroke-width": n.i === focus ? 3 : clamp(2 + n.z / 220, 1.1, 3.5),
      "stroke-dasharray": n.kind === "leaf" ? "5 4" : "none",
    });
    const pt = path.getPointAtLength(path.getTotalLength() * 0.5);
    line("circle", {
      cx: pt.x,
      cy: pt.y,
      r: n.i === focus ? 4 : 2.5,
      fill: c,
      stroke: "var(--space)",
      "stroke-width": 1,
    });
  }
  $("scale").textContent = Math.round(scale * 100) + "%";
}
function add(e, kind, p, parent, done = false) {
  e.classList.add(kind);
  nodes.append(e);
  objects.push({ el: e, p, kind, parent, done });
}
export function showTree(c, topic, isDone, select, outline, resources) {
  const reset = course !== c.id;
  course = c.id;
  nodes.replaceChildren();
  objects = [];
  focus = 0;
  const i = c.topics.indexOf(topic);
  const per = 6,
    first = Math.floor(i / per) * per,
    group = c.topics.slice(first, first + per);
  const root = btn("", outline, "core");
  root.append(
    el("small", "micro", c.code.slice(0, 18)),
    el(
      "span",
      "",
      group.length < c.topics.length
        ? first + 1 + "–" + (first + group.length) + " of " + c.topics.length
        : "Course outline",
    ),
  );
  add(root, "root", new Vector3());
  group.forEach((t, j) => {
    const selected = t === topic,
      done = isDone(t),
      e = btn(
        "",
        () => select(t),
        selected ? "current" : done ? "learned" : "",
      );
    if (selected) focus = j + 1;
    const a = -Math.PI / 2 + (2 * Math.PI * j) / group.length;
    const p = new Vector3(
      Math.cos(a),
      Math.sin(a),
      Math.sin(a * 2 + 0.56) * 0.75,
    );
    e.append(
      el(
        "small",
        "micro",
        (selected ? "› " : "") +
          String(first + j + 1).padStart(2, "0") +
          (done ? " ✓" : ""),
      ),
      el(
        "span",
        "",
        t.title.length > 45 ? t.title.slice(0, 42) + "…" : t.title,
      ),
    );
    e.title = t.title;
    e.setAttribute("aria-label", t.title);
    e.setAttribute("aria-current", String(selected));
    add(e, "branch", p, 0, done);
  });
  const child = topic.projects?.[0],
    src = topic.materials?.[0];
  if (child || src) {
    const e = child
      ? link(child.title + " ↗", "../#project-" + child.id)
      : btn("Source ↓", resources);
    const p = objects[focus].p;
    const offset = p.x > 0.01 ? -1 : 1;
    add(
      e,
      "leaf",
      new Vector3(p.x * 0.71 + offset * 0.64, p.y * 0.78, p.z + 0.55),
      focus,
    );
  }
  if (reset) fit();
  else paint();
}
function zoom(factor) {
  scale = clamp(scale * factor, 0.55, 2.8);
  paint();
}
function turn(dx, dy) {
  yaw += dx * 0.009;
  pitch = clamp(pitch - dy * 0.009, -1.45, 1.45);
  paint();
}
host.onpointerdown = (e) => {
  if (e.button !== 0 || e.target.closest("a")) return;
  if (!pointers.size) blocked = false;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 2) pinching = true;
};
const dist = () => {
  const [a, b] = [...pointers.values()];
  return Math.hypot(a.x - b.x, a.y - b.y);
};
host.onpointermove = (e) => {
  const p = pointers.get(e.pointerId);
  if (!p) return;
  const dx = e.clientX - p.x,
    dy = e.clientY - p.y;
  if (!blocked && Math.hypot(dx, dy) < 4) return;
  blocked = true;
  host.setPointerCapture(e.pointerId);
  host.classList.add("drag");
  const prev = pointers.size === 2 && dist();
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (prev) {
    zoom(dist() / prev);
    return;
  }
  if (pinching) return;
  if (pan || e.shiftKey) {
    x += dx;
    y += dy;
    paint();
  } else turn(dx, dy);
};
function end(e) {
  pointers.delete(e.pointerId);
  if (!pointers.size) {
    pinching = false;
    host.classList.remove("drag");
  }
}
window.addEventListener("pointerup", end);
window.addEventListener("pointercancel", end);
host.addEventListener(
  "click",
  (e) => {
    if (blocked && e.detail) {
      e.stopPropagation();
      e.preventDefault();
    }
  },
  true,
);
host.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    zoom(Math.exp(-e.deltaY * 0.0012));
  },
  { passive: false },
);
host.onkeydown = (e) => {
  const d = {
    ArrowRight: [18, 0],
    ArrowLeft: [-18, 0],
    ArrowUp: [0, -18],
    ArrowDown: [0, 18],
  }[e.key];
  if (d) {
    if (e.shiftKey) {
      x += d[0];
      y += d[1];
      paint();
    } else turn(...d);
  } else if (e.key === "Home") fit();
  else if (["+", "=", "-"].includes(e.key)) zoom(e.key === "-" ? 0.87 : 1.15);
  else return;
  e.preventDefault();
};
$("fit").onclick = fit;
$("in").onclick = () => zoom(1.15);
$("out").onclick = () => zoom(1 / 1.15);
$("dragMode").onclick = () => {
  pan = !pan;
  $("dragMode").setAttribute("aria-pressed", pan);
};
new ResizeObserver(() => paint()).observe(host);

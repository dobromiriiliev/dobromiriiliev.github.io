import { Vector3, Matrix4 } from "./assets/three.core.min.js";
// Node positions and edges live in one world. The viewport only changes
// its transform, so dragging or zooming never asks the layout to run again.
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const tau = 2 * Math.PI;
const parentsOf = (el) => el.dataset.from.split(" ").filter(Boolean);
const bounds = (nodes) => ({
  left: Math.min(...nodes.map((n) => n.x - n.half)),
  top: Math.min(...nodes.map((n) => n.y - n.up)),
  right: Math.max(...nodes.map((n) => n.x + n.half)),
  bottom: Math.max(...nodes.map((n) => n.y + n.down)),
});

// Reserve room for both the medal and the caption. Sample concentric
// ellipses outward from the actual parent, leaving existing nodes anchored.
function sprout(node, parent, placed, siblings, joined = false) {
  const { x, y } = parent;
  const preferred = Math.atan2(y, x);
  let best = Infinity,
    spot;
  const avoid = Array.from(placed.values());
  const count = 40;
  for (let radius = joined ? 1 : 95; radius < best; radius += 22) {
    for (let k = 0; k < count; k++) {
      const angle = preferred + (tau * k) / count;
      const dx = Math.round(Math.cos(angle) * radius * 1.34);
      const dy = Math.round(Math.sin(angle) * radius);
      const nextX = x + dx,
        nextY = y + dy;
      if (
        avoid.some(
          (n) =>
            Math.abs(n.x - nextX) < n.half + node.half + 12 &&
            nextY - node.up < n.y + n.down + 12 &&
            nextY + node.down > n.y - n.up - 12,
        )
      )
        continue;
      // Prefer a fan of separate rays to a line of nodes on the same ray.
      let cost = radius + (joined ? 0 : 45 * (1 - Math.cos(angle - preferred)));
      for (const other of siblings) {
        const delta = Math.abs(
          Math.atan2(Math.sin(other - angle), Math.cos(other - angle)),
        );
        cost += Math.max(0, 1.13 - delta) * 110;
      }
      if (cost >= best) continue;
      for (const n of avoid) {
        if (n === parent) continue;
        const t = ((n.x - x) * dx + (n.y - y) * dy) / (dx * dx + dy * dy);
        if (t <= 0 || t >= 1) continue;
        const ox = Math.abs(x + dx * t - n.x),
          oy = y + dy * t - n.y;
        if (ox < n.half + 5 && oy > -n.up - 6 && oy < n.down + 6) cost += 110;
        if (cost >= best) break;
      }
      if (cost < best) {
        best = cost;
        spot = { x: nextX, y: nextY, angle };
      }
    }
  }
  siblings.push(spot.angle);
  return spot;
}
// Keep a straight connection whenever possible. Where a line would cut
// through a label, try gentle curves to either side of the obstacle.
function branchPath(p, n, nodes) {
  const dx = n.x - p.x,
    dy = n.y - p.y,
    length = Math.hypot(dx, dy);
  const start = "M" + p.x + " " + p.y;
  const line = start + " L" + n.x + " " + n.y;
  if (n.base || length < 75) return line;
  const obstacles = nodes.filter(
    (o) =>
      o !== n &&
      o !== p &&
      o.x + o.half >= Math.min(n.x, p.x) - 95 &&
      o.x - o.half <= Math.max(n.x, p.x) + 95 &&
      o.y + o.down >= Math.min(n.y, p.y) - 95 &&
      o.y - o.up <= Math.max(n.y, p.y) + 95,
  );
  let best = Infinity,
    path = line;
  const steps = Math.ceil(length / 10);
  for (const bend of [0, 27, -27, 54, -54, 86, -86]) {
    if (Math.abs(bend) >= best) break;
    const bx = (-bend * dy) / length,
      by = (bend * dx) / length;
    let score = Math.abs(bend);
    for (let j = 1; j < steps && score < best; j++) {
      const t = j / steps,
        u = 4 * t * (1 - t),
        x = p.x + t * dx + bx * u,
        y = p.y + t * dy + by * u;
      for (const o of obstacles) {
        const gapX = Math.abs(x - o.x),
          gapY = y - o.y;
        if (gapX > o.half + 4 || gapY < -o.up || gapY > o.down) continue;
        if (gapY >= o.up - 6) score += 32;
        else if (gapX < o.up) score += 85;
      }
    }
    if (score < best) {
      best = score;
      path = bend
        ? start +
          " Q" +
          ((p.x + n.x) / 2 + 2 * bx) +
          " " +
          ((p.y + n.y) / 2 + 2 * by) +
          " " +
          n.x +
          " " +
          n.y
        : line;
    }
  }
  return path;
}
function drawEdges(layer, placed) {
  const nodes = [...placed.values()];
  const output = [];
  for (const [id, n] of placed) {
    for (const from of parentsOf(n.el)) {
      const p = placed.get(from);
      if (!p) continue;
      const hot =
        n.el.matches(".joint,.tech.chosen") ||
        p.el.matches(".joint,.term.chosen");
      const shade = hot
        ? "#ffe475"
        : n.el.matches(".example,.tech")
          ? p.color
          : n.color;
      const lit =
        n.el.matches(".chosen,.joint") || p.el.matches(".term.chosen");
      const midX = (p.x + n.x) / 2,
        midY = (p.y + n.y) / 2;
      const gap = Math.hypot(n.x - p.x, n.y - p.y);
      const path = branchPath(p, n, nodes);
      const gem =
        n.base && gap > 96
          ? '<rect x="-3" y="-3" width="6" height="6" transform="translate(' +
            midX +
            " " +
            midY +
            ') rotate(45)"/>'
          : "";
      const cls =
        (lit ? "glow " : "") +
        (n.base ? "trunk" : "twig") +
        (n.el.matches(".guest") ? " extra" : "");
      output.push(
        '<g style="color:' +
          shade +
          '" data-start="' +
          from +
          '" data-end="' +
          id +
          '" class="' +
          cls +
          '"><path d="' +
          path +
          '"/>' +
          gem +
          "</g>",
      );
    }
  }
  layer.innerHTML = output.join("");
}

// Project the same anchored tree into an orthographic Three.js scene.
// Store the 2D anchors separately, so flattening is exact even after
// expanding a project in the tilted view.
const stages = ["root", "arm", "course", "term", "example", "tech"];
const elevations = [-240, -120, 0, 130, 260, 390];
function project(world, yaw, pitch) {
  const matrix = new Matrix4()
    .makeRotationX(pitch)
    .multiply(new Matrix4().makeRotationY(yaw));
  const placed = new Map(),
    used = [];
  for (const entry of world.values()) {
    const q = new Vector3(
      entry.x,
      entry.y,
      elevations[entry.level],
    ).applyMatrix4(matrix);
    const n = { ...entry, x: q.x, y: q.y };
    // Labels stay parallel to the screen. Test their full rectangles at
    // projection time, moving the overlay to the closest free position.
    const collides = (x, y) =>
      used.some(
        (other) =>
          Math.abs(x - other.x) < n.half + other.half + 6 &&
          y + n.down > other.y - other.up - 6 &&
          y - n.up < other.y + other.down + 6,
      );
    if (collides(n.x, n.y)) {
      search: for (let radius = 10; ; radius += 10) {
        for (let j = 0; j < 20; j++) {
          const angle = (tau * j) / 20;
          const x = q.x + Math.cos(angle) * radius,
            y = q.y + Math.sin(angle) * radius;
          if (!collides(x, y)) {
            n.x = x;
            n.y = y;
            break search;
          }
        }
      }
    }
    n.el.style.left = n.x + "px";
    n.el.style.top = n.y + "px";
    used.push(n);
    placed.set(n.id, n);
  }
  return placed;
}

export function grow(canvas, previous) {
  const placed = new Map(),
    fresh = [];
  for (const el of canvas.querySelectorAll(".bead")) {
    const id = el.dataset.point;
    const label = el.querySelector(".beadName");
    const r = el.offsetWidth / 2;
    const n = {
      el,
      id,
      half: Math.max(r + 5, label.offsetWidth / 2),
      up: r + 6,
      down: label.offsetTop + label.offsetHeight - r + 4,
      color: getComputedStyle(el).getPropertyValue("--tone").trim(),
      level: stages.findIndex((cls) => el.classList.contains(cls)),
      base: el.matches(".root,.arm,.course"),
    };
    el.dataset.level = n.level;
    const old = previous.get(id);
    if (n.base) {
      n.x = Number(el.dataset.x);
      n.y = Number(el.dataset.y);
    } else if (old) {
      n.x = old.x;
      n.y = old.y;
    } else {
      fresh.push(n);
      continue;
    }
    placed.set(id, n);
  }
  const retained = new Map(placed);
  placed.clear();
  for (const id of previous.keys())
    if (retained.has(id)) placed.set(id, retained.get(id));
  for (const [id, n] of retained) if (!placed.has(id)) placed.set(id, n);
  const fans = new Map();
  // Place each generation after its parents, including the projects that
  // appear at the end of a shared skill's extra links.
  for (const n of fresh) {
    const parents = parentsOf(n.el)
      .map((key) => placed.get(key))
      .filter(Boolean);
    const [parent] = parents;
    if (!parent) throw new Error("Unattached tree node " + n.id);
    if (!fans.has(parent)) fans.set(parent, []);
    // New shared nodes start near the mean of all their parents.
    // A node that gains a second parent later stays at its original anchor.
    const joined = parents.length > 1;
    const center = joined
      ? parents.reduce(
          (a, p) => ({
            x: a.x + p.x / parents.length,
            y: a.y + p.y / parents.length,
          }),
          { x: 0, y: 0 },
        )
      : parent;
    Object.assign(n, sprout(n, center, placed, fans.get(parent), joined));
    n.source = parent;
    placed.set(n.id, n);
  }
  for (const n of placed.values()) {
    n.el.style.left = n.x + "px";
    n.el.style.top = n.y + "px";
  }
  return placed;
}

// A hand-adjusted view stays exactly where the visitor left it. Fit is
// explicit, and follows the growing tree until the next manual movement.
export function camera(canvas, controls, reduced) {
  const view = canvas.parentElement;
  const { minus, plus, fit, percent, branch, depth, angles, yaw, pitch } =
    controls;
  let world = new Map(),
    spatial = false;
  const wires = canvas.querySelector(".wires");
  depth.setAttribute("aria-pressed", "false");
  angles.hidden = true;
  yaw.value = 21;
  pitch.value = 24;
  function orient() {
    const key = target?.id;
    if (spatial) {
      points = project(
        world,
        (Number(yaw.value) * Math.PI) / 180,
        (Number(pitch.value) * Math.PI) / 180,
      );
    } else {
      points = world;
      for (const n of points.values()) {
        n.el.style.left = n.x + "px";
        n.el.style.top = n.y + "px";
      }
    }
    target = points.get(key);
    drawEdges(wires, points);
  }
  function turn() {
    const prior = target;
    orient();
    if (mode === "fit") fitAll(false);
    else if (mode === "start") home(false);
    else if (prior && target) {
      x += (prior.x - target.x) * scale;
      y += (prior.y - target.y) * scale;
      paint();
    }
  }
  depth.onclick = () => {
    spatial = !spatial;
    depth.setAttribute("aria-pressed", spatial);
    angles.hidden = !spatial;
    turn();
  };
  yaw.oninput = pitch.oninput = turn;
  let x = 0,
    y = 0,
    scale = 1,
    width = 0,
    height = 0,
    mode = "start",
    points = new Map(),
    target;
  const fingers = new Map();
  let moved = false,
    origin;
  const paint = (smooth = false) => {
    canvas.style.transition =
      smooth && !reduced.matches ? "transform 260ms ease-out" : "none";
    canvas.style.transform =
      "translate(" + x + "px," + y + "px) scale(" + scale + ")";
    percent.textContent = Math.round(100 * scale) + "%";
    fit.setAttribute("aria-pressed", mode === "fit");
    minus.disabled = scale <= 0.08;
    plus.disabled = scale >= 3.5;
  };
  const freeze = () => {
    const matrix = new DOMMatrixReadOnly(getComputedStyle(canvas).transform);
    x = matrix.e;
    y = matrix.f;
    scale = matrix.a;
    mode = "manual";
    paint();
  };
  function frame(nodes, smooth, max = 2, min = 0.08) {
    if (!nodes.length) return;
    const b = bounds(nodes);
    scale = clamp(
      Math.min(
        (width - 32) / (b.right - b.left),
        (height - 32) / (b.bottom - b.top),
      ),
      min,
      max,
    );
    x = (width - (b.left + b.right) * scale) / 2;
    y = (height - (b.top + b.bottom) * scale) / 2;
    paint(smooth);
  }
  function fitAll(smooth) {
    mode = "fit";
    frame([...points.values()], smooth);
  }
  function closeUp(smooth) {
    if (!target) return fitAll(smooth);
    mode = "manual";
    const keys = new Set([target.id]);
    const nodes = [target];
    // A project first revealed through a skill can acquire another parent
    // later. Follow the edges regardless of the order the nodes appeared.
    for (const parent of keys) {
      for (const n of points.values()) {
        if (n.base || keys.has(n.id) || !parentsOf(n.el).includes(parent))
          continue;
        keys.add(n.id);
        nodes.push(n);
      }
    }
    if (nodes.length === 1) {
      for (const key of parentsOf(target.el))
        if (points.has(key)) nodes.push(points.get(key));
    }
    frame(nodes, smooth, 1.55);
  }
  function resize() {
    const w = view.clientWidth,
      h = view.clientHeight;
    if (!w || !h || !points.size || (w === width && h === height)) return;
    x += (w - width) / 2;
    y += (h - height) / 2;
    width = w;
    height = h;
    if (mode === "manual") paint();
    else if (mode === "fit") fitAll(false);
    else home(false);
  }
  function home(smooth) {
    mode = "start";
    frame(
      [...points.values()].filter((n) => n.base),
      smooth,
      1.5,
      width < 780 ? 0.8 : 0.08,
    );
  }
  function update(nodes, focus, reset, closingLast) {
    const first = !points.size;
    world = nodes;
    target = nodes.get(focus);
    orient();
    if (!first && !reduced.matches)
      for (const n of points.values()) {
        if (!n.source) continue;
        const parent = points.get(n.source.id);
        n.el.animate(
          [
            {
              translate: parent.x - n.x + "px " + (parent.y - n.y) + "px",
              opacity: 0,
            },
            { translate: "0 0", opacity: 1 },
          ],
          { duration: 265, easing: "cubic-bezier(.18,.7,.25,1)" },
        );
      }
    branch.hidden = !target;
    resize();
    if (reset) {
      if (!closingLast || mode !== "manual") home(!first);
      return;
    }
    if (first) {
      if (width < 780) closeUp(false);
      else fitAll(false);
    } else if (mode === "fit") fitAll(true);
    else if (mode === "start") {
      if (width >= 780) fitAll(true);
      else closeUp(true);
    }
  }
  const zoom = (factor, ax = width / 2, ay = height / 2, bx = ax, by = ay) => {
    const s = clamp(scale * factor, 0.08, 3.5);
    x = bx - ((ax - x) * s) / scale;
    y = by - ((ay - y) * s) / scale;
    scale = s;
    mode = "manual";
    paint();
  };
  const local = (e) => {
    const r = view.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  view.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const cursor = local(e);
      const delta =
        e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? height : 1);
      freeze();
      zoom(
        Math.exp(-clamp(delta * (e.ctrlKey ? 0.009 : 0.00165), -0.55, 0.55)),
        cursor.x,
        cursor.y,
      );
    },
    { passive: false },
  );
  view.ondragstart = () => false;
  function gesture() {
    const [a, b = a] = fingers.values();
    return {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
    };
  }
  view.onpointerdown = (e) => {
    if (e.button !== 0) return;
    if (!fingers.size) {
      moved = false;
      origin = local(e);
    }
    fingers.set(e.pointerId, local(e));
    e.target.setPointerCapture(e.pointerId);
    if (fingers.size > 1) {
      moved = true;
      freeze();
    }
  };
  view.onpointermove = (e) => {
    if (!fingers.has(e.pointerId)) return;
    const pt = local(e);
    if (!moved) {
      if (Math.hypot(pt.x - origin.x, pt.y - origin.y) < 5) return;
      moved = true;
      freeze();
    }
    view.classList.add("dragging");
    const before = gesture();
    fingers.set(e.pointerId, pt);
    const after = gesture();
    zoom(after.d / before.d, before.x, before.y, after.x, after.y);
  };
  view.onlostpointercapture =
    view.onpointerup =
    view.onpointercancel =
      (e) => {
        fingers.delete(e.pointerId);
        if (!fingers.size) view.classList.remove("dragging");
      };
  view.addEventListener(
    "click",
    (e) => {
      if (moved && e.detail) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true,
  );
  view.onkeydown = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const action = {
      "+": () => zoom(1.25),
      "=": () => zoom(1.25),
      "-": () => zoom(0.8),
      0: () => fitAll(true),
      ArrowLeft: () => zoom(1, 0, 0, 72, 0),
      ArrowRight: () => zoom(1, 0, 0, -72, 0),
      ArrowUp: () => zoom(1, 0, 0, 0, 72),
      ArrowDown: () => zoom(1, 0, 0, 0, -72),
    }[e.key];
    if (typeof action === "function") {
      e.preventDefault();
      action();
    }
  };
  view.addEventListener("focusin", (e) => {
    const n = points.get(e.target.dataset.point);
    if (!n || !e.target.matches(":focus-visible")) return;
    const px = n.x * scale + x,
      py = n.y * scale + y;
    if (
      px - n.half * scale < 0 ||
      px + n.half * scale > width ||
      py - n.up * scale < 0 ||
      py + n.down * scale > height
    ) {
      mode = "manual";
      x = width / 2 - n.x * scale;
      y = height / 2 - n.y * scale;
      paint();
    }
  });
  minus.onclick = () => zoom(0.8);
  plus.onclick = () => zoom(1.25);
  fit.onclick = () => fitAll(true);
  branch.onclick = () => closeUp(true);
  return { resize, update };
}

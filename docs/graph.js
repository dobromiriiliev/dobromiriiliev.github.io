import { Vector3, Matrix4 } from "./assets/three.core.min.js";

export const skillID = (name) =>
  "skill-" +
  name
    .toLowerCase()
    .replaceAll("+", "-plus")
    .replaceAll("#", "-sharp")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-$/, "");
export function buildNetwork(branches) {
  const nodes = new Map(),
    edges = [],
    skills = new Map(),
    related = new Map();
  const pairs = new Set();
  const add = (id, kind, name, color) => {
    const node = { id, name, kind, color, neighbors: new Set() };
    nodes.set(id, node);
    return node;
  };
  const join = (a, b, kind) => {
    const key = [a, b].sort().join("|");
    if (pairs.has(key)) return;
    pairs.add(key);
    nodes.get(a).neighbors.add(b);
    nodes.get(b).neighbors.add(a);
    edges.push({ a, b, kind });
  };
  for (const f of branches) {
    add(f.id, "field", f.title, f.color);
    for (const i of f.items) {
      let n = add(i.id, "project", i.short, f.color);
      n.field = f.id;
      related.set(i.id, [...i.related]);
      join(f.id, i.id, "field");
      for (const name of i.skills) {
        const id = skillID(name);
        if (!skills.has(id)) {
          let skill = add(id, "skill", name, f.color);
          skill.projects = [];
          skills.set(id, skill);
        }
        const s = skills.get(id);
        if (s.name !== name) throw new Error("Ambiguous skill ID " + id);
        s.projects.push(i.id);
        if (s.projects.length > 1) s.color = "#ffdc48";
        join(i.id, id, "skill");
      }
    }
  }
  for (const f of branches)
    for (const i of f.items)
      for (const other of i.related) {
        join(i.id, other, "related");
        if (!related.get(other).includes(i.id)) related.get(other).push(i.id);
      }
  return { nodes, edges, skills, related };
}

// Starting positions for the six folders and their contents in the wide view.
// The same map is transposed on narrow screens. Only catalog data creates edges.
const anchors = {
  systems: [154, 134],
  helix: [64, 62],
  relayipc: [75, 219],
  atlasfs: [237, 63],
  makerspace: [285, 146],
  math: [475, 113],
  sandia: [392, 56],
  bloomberg: [540, 40],
  shadowboxing: [364, 197],
  folding: [584, 145],
  physics: [811, 123],
  radar: [687, 69],
  zebrafish: [879, 44],
  spectroscopy: [937, 153],
  qscope: [788, 219],
  tools: [151, 355],
  "repo-1505314524": [44, 254],
  portfolio: [280, 300],
  "prep-kit": [828, 470],
  central: [61, 428],
  relay: [190, 253],
  pilot: [262, 355],
  lens: [41, 362],
  capture: [190, 434],
  teaching: [455, 354],
  companion: [590, 325],
  dobi: [327, 432],
  club: [565, 450],
  "physics-ta": [668, 388],
  "soundings-math": [443, 457],
  learning: [820, 348],
  ibm: [686, 290],
  emory: [791, 445],
  rahnev: [927, 399],
  soundings: [920, 261],
};
const $ = (s) => document.querySelector(s);
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const tau = 2 * Math.PI;
const seed = (s) =>
  Array.from(s).reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 65521, 1) / 65521;
const length = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const shared = (n) => n.kind === "skill" && n.projects.length > 1;
const average = (ns) => ({
  x: ns.reduce((s, n) => s + n.x, 0) / ns.length,
  y: ns.reduce((s, n) => s + n.y, 0) / ns.length,
});

// Choose a free position close to a skill's projects. Single-use skills sit just
// outside their project, while reused skills pull toward all their neighbors.
function arrangeSkills(list, lookup, occupied, w, h, density) {
  const single = clamp(density * 35, 19, 48);
  for (const n of list) {
    const owners = n.projects
      .map((id) => lookup.get(id))
      .filter((p) => p?.active);
    const center = average(owners);
    let best = Infinity,
      chosen;
    for (let j = 0; j < 74; j++) {
      const radius =
        owners.length === 1
          ? single * (0.85 + (j % 5) * 0.12)
          : Math.sqrt(j) * single * 0.41;
      const a = j * 2.4 + seed(n.id) * tau;
      const x = center.x + Math.cos(a) * radius,
        y = center.y + Math.sin(a) * radius;
      const t = { x, y };
      let cost = Math.max(0, 13 - x, x - w + 13, 12 - y, y - h + 13) ** 2 * 100;
      cost +=
        owners.length === 1 ? Math.abs(radius - single) * 1.8 : radius * 0.86;
      for (const p of occupied) {
        const d = length(t, p);
        const gap = n.r + p.r + (owners.length === 1 ? 7 : 22);
        cost += Math.max(0, gap - d) ** 2 * 6;
        if (p.kind !== "skill" || shared(p)) {
          const dx = Math.abs(p.x - x),
            dy = y - p.y;
          if (
            dx < p.labelWidth / 2 + n.r + 2 &&
            dy > p.r - 4 &&
            dy < p.r + 19 + n.r
          )
            cost += 300;
        }
        cost +=
          Math.max(0, (owners.length === 1 ? single : single * 1.75) - d) * 0.6;
      }
      if (cost < best) {
        chosen = t;
        best = cost;
      }
    }
    Object.assign(n, chosen);
    occupied.push(n);
  }
}
function ring(list, center, w, h, rx, ry, start = -Math.PI / 2) {
  list.forEach((n, i) => {
    const a = start + (tau * i) / list.length;
    n.x = center.x + rx * Math.cos(a);
    n.y = center.y + ry * Math.sin(a);
    n.x = clamp(n.x, 25, w - 25);
    n.y = clamp(n.y, 24, h - 29);
  });
}
const measure = document.createElement("canvas").getContext("2d");
export function makeGraph(network, { status }) {
  const { nodes, edges } = network;
  const viewport = $("#plot"),
    layer = $("#nodes"),
    svg = $("#connections");
  const skillSwitch = $("#skills"),
    relatedSwitch = $("#related");
  let w = 0,
    h = 0,
    focus = null,
    center = null,
    visible = [],
    lines = [],
    hover = null,
    orbit = true;
  const camera = () => ({
    zoom: 1,
    x: 0,
    y: 0,
    yaw: orbit ? 0.24 : 0,
    pitch: orbit ? -0.2 : 0,
    moved: new Map(),
  });
  let home = camera(),
    cam = home;
  const rot = new Matrix4(),
    tilt = new Matrix4();
  const all = [...nodes.values()];
  let scheduled = 0,
    lockedLabel = null;
  const redraw = () => {
    if (!scheduled)
      scheduled = requestAnimationFrame(() => {
        scheduled = 0;
        draw();
      });
  };
  for (const e of edges) {
    e.line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    e.line.dataset.from = e.a;
    e.line.dataset.to = e.b;
    e.line.classList.add(e.kind);
    e.line.style.setProperty("--ink", nodes.get(e.a).color);
    svg.append(e.line);
  }
  for (const n of all) {
    const a = (n.el = document.createElement("a"));
    a.href = "#" + n.id;
    a.className = "node " + n.kind + (shared(n) ? " shared" : "");
    a.dataset.key = n.id;
    a.setAttribute("aria-label", n.name + " · " + n.kind);
    a.style.setProperty("--color", n.color);
    a.innerHTML = '<i class="gem" aria-hidden="true"></i>';
    n.label = document.createElement("span");
    n.label.className = "caption";
    n.label.textContent = n.name;
    a.append(n.label);
    layer.append(a);
    a.onpointerenter = (e) => {
      if (e.pointerType !== "touch" && !pointers.size) light(n);
    };
    a.onpointerleave = () => {
      if (!pointers.size && hover === n) light(null);
    };
    a.onfocus = () => {
      if (!a.matches(":focus-visible")) return;
      if (n.sx < 25 || n.sx > w - 25 || n.sy < 24 || n.sy > h - 24) {
        cam.x += w / 2 - n.sx;
        cam.y += h / 2 - n.sy;
      }
      light(n);
    };
    a.onblur = () => {
      if (hover === n) light(null);
    };
    a.ondragstart = () => false;
  }
  const pointers = new Map();
  function light(n) {
    lockedLabel = n && !n.label.hidden ? n.labelPosition : null;
    hover = n;
    status(n);
    viewport.classList.toggle("tracing", !!n);
    for (const p of visible) {
      p.el.classList.toggle("lit", p === n || !!n?.adj.has(p));
      p.el.classList.toggle("hot", p === n);
    }
    for (const e of lines)
      e.line.classList.toggle("lit", !!n && (e.a === n.id || e.b === n.id));
    redraw();
  }
  function layout() {
    w = viewport.clientWidth;
    h = viewport.clientHeight;
    if (!w || !h) return;
    viewport.classList.toggle("overview", !focus);
    const keys = new Set();
    center = focus;
    if (focus?.kind === "skill" && focus.projects.length === 1)
      center = nodes.get(focus.projects[0]);
    if (center) {
      keys.add(center.id);
      for (const id of center.neighbors) {
        const n = nodes.get(id);
        if (
          n.kind === "project" &&
          center.kind === "project" &&
          !relatedSwitch.checked
        )
          continue;
        keys.add(id);
        if (center.kind === "field")
          for (const child of n.neighbors)
            if (nodes.get(child).kind === "skill") keys.add(child);
      }
    }
    const portrait = w < h;
    const scale = center
      ? clamp(Math.min(w, h) / 445, 0.7, 1.2)
      : clamp(Math.min(Math.max(w, h) / 980, Math.min(w, h) / 484), 0.53, 1.4);
    visible = [];
    for (const n of all) {
      n.active =
        (!center || keys.has(n.id)) &&
        (n.kind !== "skill" || skillSwitch.checked);
      n.el.hidden = !n.active;
      if (!n.active) continue;
      n.adj = new Set();
      visible.push(n);
      const important = n === center || n === focus;
      n.el.classList.toggle("selected", n === focus);
      if (n === focus) n.el.setAttribute("aria-current", "page");
      else n.el.removeAttribute("aria-current");
      const base =
        n.kind === "field"
          ? 29
          : n.kind === "project"
            ? 19
            : n.projects.length > 6
              ? 16
              : shared(n)
                ? 12
                : 8;
      const size = important
        ? Math.max(base + 7, 22)
        : Math.max(n.kind === "skill" ? 7 : 14, Math.round(base * scale));
      n.r = size * 0.5 + (n.kind === "field" ? 4 : 2);
      n.el.style.setProperty("--diameter", size + "px");
      const font = important
        ? 15
        : n.kind === "field"
          ? clamp(15 * scale, 12, 18)
          : n.kind === "project"
            ? clamp(12.5 * scale, 11, 15)
            : clamp(12 * scale, 11, 14);
      n.font = Math.round(font);
      n.el.style.setProperty("--font", n.font + "px");
      measure.font =
        (n.kind === "field" || important || shared(n) ? "bold " : "") +
        n.font +
        "px DM,Arial,sans-serif";
      n.labelWidth = Math.ceil(measure.measureText(n.name).width) + 16;
    }
    lines = [];
    for (const e of edges) {
      let a = nodes.get(e.a),
        b = nodes.get(e.b);
      let draw =
        a.active && b.active && (e.kind !== "related" || relatedSwitch.checked);
      e.line.style.display = draw ? "" : "none";
      if (draw) {
        a.adj.add(b);
        b.adj.add(a);
        lines.push(e);
      }
    }
    let placed = [];
    if (!center) {
      for (const n of visible.filter(
        (n) => n.kind !== "skill" && anchors[n.id],
      )) {
        const [u, v] = anchors[n.id] ?? anchors[n.field];
        const margin = 8;
        n.x = margin + (w - 2 * margin) * (portrait ? v / 500 : u / 1000);
        n.y = 6 + (h - 20) * (portrait ? u / 1000 : v / 500);
        placed.push(n);
      }
      // Fit newly discovered projects near their folder without stacking them.
      for (const n of visible.filter(
        (x) => x.kind === "project" && !anchors[x.id],
      )) {
        const origin = nodes.get(n.field);
        let best = -Infinity,
          choice;
        for (let j = 0; j < 190; j++) {
          const theta = seed(n.id) * tau + j * 2.4,
            radius = (0.09 + 0.037 * Math.sqrt(j)) * Math.min(w, h);
          const x = clamp(origin.x + Math.cos(theta) * radius, 25, w - 25);
          const y = clamp(origin.y + Math.sin(theta) * radius, 25, h - 30);
          const gap = Math.min(
            ...placed.map((p) => Math.hypot(x - p.x, y - p.y)),
            Math.hypot(x - w * 0.516, y - h * 0.49),
          );
          const weight = gap - radius * 0.16;
          if (weight > best) {
            best = weight;
            choice = { x, y };
          }
        }
        Object.assign(n, choice);
        placed.push(n);
      }
    } else {
      center.x = w / 2;
      center.y = h / 2 - 9;
      const direct = [...center.adj];
      const factor = center.kind === "field" ? 0.31 : 0.39;
      ring(
        direct,
        center,
        w,
        h,
        Math.min(w * factor, w / 2 - 42),
        Math.min(h * factor, h / 2 - 40),
        direct.length === 2 ? 0 : -Math.PI / 2,
      );
      placed = [center, ...direct];
    }
    if (!center) {
      const hub = nodes.get("skill-python");
      if (hub?.active) {
        hub.x = w * (portrait ? 0.49 : 0.516);
        hub.y = h * (portrait ? 0.516 : 0.49);
        placed.push(hub);
      }
    }
    const satellites = visible
      .filter((n) => !placed.includes(n))
      .sort((a, b) => b.projects.length - a.projects.length);
    arrangeSkills(satellites, nodes, placed, w, h, scale);
    for (const n of visible) {
      // Distinct planes make depth meaningful. Reused skills sit one
      // plane beyond the projects they connect. Local skills sit further out.
      const depth =
        n.kind === "field"
          ? -0.8
          : n.kind === "project"
            ? -0.23
            : shared(n)
              ? 0.35
              : 0.84;
      n.pos = new Vector3(
        n.x - w / 2,
        n.y - h / 2,
        depth * Math.min(w, h) * 0.49,
      );
    }
    $("#hint").textContent = orbit
      ? "Turn by dragging · Zoom for skill names"
      : focus
        ? "Select a connection to follow it"
        : "Hover to trace links  ·  Drag to move  ·  Scroll to zoom";
    light(null);
  }
  function draw() {
    if (!w || !h) return;
    const { yaw, pitch, zoom } = cam;
    rot.makeRotationX(pitch).multiply(tilt.makeRotationY(yaw));
    for (const n of visible) {
      const delta = cam.moved.get(n.id) || { x: 0, y: 0 };
      const point = n.pos.clone();
      point.x += delta.x;
      point.y += delta.y;
      point.applyMatrix4(rot);
      const perspective = orbit
        ? 1 / (1 - (point.z / Math.max(w, h)) * 0.47)
        : 1;
      n.sx = w / 2 + cam.x + point.x * zoom * perspective;
      n.sy = h / 2 + cam.y + point.y * zoom * perspective;
    }
    if (orbit) {
      // Fit the rotated volume before applying the visitor's pan and zoom.
      let factor = 1;
      for (const n of visible) {
        const dx = Math.abs(n.sx - w / 2 - cam.x),
          dy = Math.abs(n.sy - h / 2 - cam.y);
        if (dx)
          factor = Math.min(factor, (Math.max(1, w / 2 - n.r - 8) * zoom) / dx);
        if (dy)
          factor = Math.min(factor, (Math.max(1, h / 2 - n.r - 8) * zoom) / dy);
      }
      const occupied = [];
      for (const n of visible) {
        const midX = w / 2 + cam.x,
          midY = h / 2 + cam.y;
        const x = midX + (n.sx - midX) * factor,
          y = midY + (n.sy - midY) * factor;
        n.sx = x;
        n.sy = y;
        // A rotating stack can place two independent icons at the same
        // screen coordinate. Keep both hit targets accessible.
        for (let k = 0; k < 1600; k++) {
          const r = 2.25 * Math.sqrt(k),
            angle = k * 2.4;
          const xx = x + r * Math.cos(angle),
            yy = y + r * Math.sin(angle);
          if (
            x > 0 &&
            x < w &&
            y > 0 &&
            y < h &&
            (xx < n.r + 2 ||
              xx > w - n.r - 2 ||
              yy < n.r + 2 ||
              yy > h - n.r - 2)
          )
            continue;
          if (
            occupied.every(
              (p) => Math.hypot(p.sx - xx, p.sy - yy) > n.r + p.r + 2,
            )
          ) {
            n.sx = xx;
            n.sy = yy;
            break;
          }
        }
        occupied.push(n);
      }
    }
    for (const n of visible) {
      n.el.style.transform =
        "translate(" +
        Math.round(n.sx) +
        "px," +
        Math.round(n.sy) +
        "px) translate(-50%,-50%)";
      n.el.style.zIndex =
        n === hover
          ? 500
          : n === focus
            ? 400
            : hover?.adj.has(n)
              ? 300
              : n.kind === "field"
                ? 120
                : n.kind === "project"
                  ? 110
                  : shared(n)
                    ? 100
                    : 1;
    }
    for (const e of lines) {
      const a = nodes.get(e.a),
        b = nodes.get(e.b);
      e.line.setAttribute("x1", a.sx);
      e.line.setAttribute("y1", a.sy);
      e.line.setAttribute("x2", b.sx);
      e.line.setAttribute("y2", b.sy);
    }
    labels();
  }
  // Place captions in priority order. Smaller skills acquire labels on hover,
  // when selected, or when zooming far enough to read the whole neighborhood.
  function labels() {
    const reserved = [];
    const candidates = [];
    for (const n of visible) {
      n.label.hidden = true;
      const { sx: x, sy: y, r } = n;
      if (x < 0 || x > w || y < 0 || y > h) continue;
      const near = hover?.adj.has(n);
      reserved.push([x - r - 2, y - r - 2, x + r + 2, y + r + 2]);
      let rank =
        n === hover
          ? 10
          : near
            ? 9
            : n === focus
              ? 8
              : n === center
                ? 7
                : n.kind === "field"
                  ? 6
                  : n.kind === "project"
                    ? 5
                    : shared(n)
                      ? 4
                      : 1;
      if (hover && rank < 8) continue;
      // Reveal names of secondary techniques on focus or closer inspection.
      if (!center && rank < 5 && cam.zoom < 1.12) continue;
      if (!center && rank === 1 && cam.zoom < 1.45) continue;
      if (
        !center &&
        Math.min(w, h) < 405 &&
        cam.zoom < 1.22 &&
        rank < 5 &&
        n.projects.length < 7
      )
        continue;
      candidates.push({ n, rank });
    }
    candidates.sort((a, b) => b.rank - a.rank ||
      Number(b.n.id === "repo-1505314524") - Number(a.n.id === "repo-1505314524"));
    for (const { n, rank } of candidates) {
      const x = n.sx,
        y = n.sy,
        d = n.r + 4,
        cw = n.labelWidth,
        ch = n.font + 5;
      const spots = [
        [0, d + ch / 2],
        [0, -d - ch / 2],
        [d + cw / 2, 0],
        [-d - cw / 2, 0],
        [d + cw / 2, d + ch / 2],
        [-d - cw / 2, d + ch / 2],
        [d + cw / 2, -d - ch / 2],
        [-d - cw / 2, -d - ch / 2],
      ];
      for (const step of [-1, 1]) {
        for (const side of [1, -1])
          spots.push([cw * 0.27 * step, side * (d + ch / 2)]);
      }
      if (n === hover && lockedLabel)
        spots.unshift([lockedLabel[0] + cw / 2, lockedLabel[1] + ch / 2]);
      let pick = null,
        least = Infinity;
      for (const [dx, dy] of spots) {
        const left = clamp(x + dx - cw / 2, 2, w - cw - 2),
          top = clamp(y + dy - ch / 2, 2, h - ch - 2);
        const box = [left, top, left + cw, top + ch];
        let cost = 0;
        for (const [l, t, r, b] of reserved) {
          const a = Math.min(r, box[2]) - Math.max(l, box[0]),
            v = Math.min(b, box[3]) - Math.max(t, box[1]);
          if (a > 0 && v > 0) cost += a * v;
        }
        if (n === hover && lockedLabel) {
          pick = box;
          least = 0;
          break;
        }
        if (cost < least) {
          least = cost;
          pick = box;
        }
        if (!cost) break;
      }
      if (least > 0 && n !== hover && (n !== focus || hover)) continue;
      n.labelPosition = [pick[0] - x, pick[1] - y];
      reserved.push(pick);
      n.label.style.transform =
        "translate(" +
        Math.round(pick[0] - x) +
        "px," +
        Math.round(pick[1] - y) +
        "px)";
      n.label.hidden = false;
    }
  }
  function zoom(factor, x = w / 2, y = h / 2) {
    const next = clamp(cam.zoom * factor, 0.55, 5);
    const mult = next / cam.zoom;
    cam.x = (x - w / 2) * (1 - mult) + cam.x * mult;
    cam.y = (y - h / 2) * (1 - mult) + cam.y * mult;
    cam.zoom = next;
    redraw();
  }
  function setOrbit(on) {
    orbit = on;
    $("#orbit").setAttribute("aria-pressed", String(orbit));
    viewport.classList.toggle("orbit", orbit);
    cam.yaw = on ? 0.24 : 0;
    cam.pitch = on ? -0.2 : 0;
    $("#hint").textContent = on
      ? "Turn by dragging · Zoom for skill names"
      : focus
        ? "Select a connection to follow it"
        : "Hover to trace links  ·  Drag to move  ·  Scroll to zoom";
    redraw();
  }
  function reset() {
    cam = camera();
    if (!focus) home = cam;
    setOrbit(orbit);
    layout();
  }
  function show(id, view) {
    focus = nodes.get(id) ?? null;
    if (focus?.kind === "skill") skillSwitch.checked = true;
    skillSwitch.disabled = focus?.kind === "skill";
    cam = focus ? camera() : home;
    const spatial = view === "3d" || (view !== "2d" && orbit);
    if (spatial !== orbit || spatial !== !!(cam.yaw || cam.pitch))
      setOrbit(spatial);
    else {
      $("#orbit").setAttribute("aria-pressed", String(orbit));
      viewport.classList.toggle("orbit", orbit);
    }
    layout();
  }
  let dragging = null,
    suppress = false;
  const span = () => {
    const [a, b] = pointers.values();
    return length(a, b);
  };
  viewport.onpointerdown = (e) => {
    if (e.button !== 0) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const key = e.target.closest(".node")?.dataset.key;
    dragging = {
      node: key ? nodes.get(key) : null,
      x: e.clientX,
      y: e.clientY,
    };
    suppress = false;
  };
  viewport.onpointermove = (e) => {
    const old = pointers.get(e.pointerId);
    if (!old || !dragging) return;
    const p = { x: e.clientX, y: e.clientY };
    const dist = pointers.size === 2 ? span() : 0;
    if (!suppress && pointers.size === 1 && length(p, dragging) < 5) return;
    if (!suppress) light(null);
    suppress = true;
    viewport.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, p);
    const dx = p.x - old.x,
      dy = p.y - old.y;
    if (dist) {
      const r = viewport.getBoundingClientRect();
      const mid = average([...pointers.values()]);
      zoom(span() / dist, mid.x - r.left, mid.y - r.top);
    } else if (orbit) {
      cam.yaw += dx * 0.009;
      cam.pitch += dy * 0.009;
    } else if (dragging.node) {
      const id = dragging.node.id;
      const prior = cam.moved.get(id) || { x: 0, y: 0 };
      cam.moved.set(id, {
        x: prior.x + dx / cam.zoom,
        y: prior.y + dy / cam.zoom,
      });
    } else {
      cam.x += dx;
      cam.y += dy;
    }
    redraw();
  };
  function end(e) {
    if (!pointers.delete(e.pointerId)) return;
    if (!pointers.size) dragging = null;
  }
  window.addEventListener("pointerup", end);
  window.addEventListener("pointercancel", end);
  viewport.addEventListener(
    "click",
    (e) => {
      if (suppress && e.detail) {
        e.preventDefault();
        e.stopPropagation();
        suppress = false;
      }
    },
    true,
  );
  viewport.addEventListener(
    "wheel",
    (e) => {
      if (e.metaKey) return;
      e.preventDefault();
      const r = viewport.getBoundingClientRect();
      zoom(
        Math.exp(-clamp(e.deltaY, -100, 100) * 0.0028),
        e.clientX - r.left,
        e.clientY - r.top,
      );
    },
    { passive: false },
  );
  viewport.onkeydown = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const shift = (x, y) => {
      if (orbit) {
        cam.yaw += x * 0.14;
        cam.pitch += y * 0.14;
      } else {
        cam.x += x * 32;
        cam.y += y * 32;
      }
      redraw();
    };
    const actions = {
      ArrowLeft: () => shift(-1, 0),
      ArrowRight: () => shift(1, 0),
      ArrowUp: () => shift(0, -1),
      ArrowDown: () => shift(0, 1),
      "+": () => zoom(1.25),
      "=": () => zoom(1.25),
      "-": () => zoom(0.8),
      0: reset,
    };
    if (actions[e.key]) {
      e.preventDefault();
      actions[e.key]();
    }
  };
  $("#shrink").onclick = () => zoom(0.8);
  $("#grow").onclick = () => zoom(1.25);
  $("#reset").onclick = reset;
  $("#orbit").onclick = () => setOrbit(!orbit);
  skillSwitch.onchange = relatedSwitch.onchange = layout;
  new ResizeObserver(layout).observe(viewport);
  return { show, resize: layout, reset };
}

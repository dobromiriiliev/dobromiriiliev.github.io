import { router } from "./routes.js?v=sprout13";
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
            Math.abs(n.x - nextX) < n.half + node.half + 24 &&
            nextY - node.up < n.y + n.down + 24 &&
            nextY + node.down > n.y - n.up - 24,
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
// Camera space has positive Z towards the reader. The same lens projects
// both the medals and the curved paths that grow towards them.
const stages = ["root", "arm", "course", "term", "example", "tech"];
const elevations = [-260, -140, 0, 184, 364, 540];
// Splay the six paths through space. The alternating forks stay distinct
// when viewed edge-on instead of collapsing into a single sheet.
const lanes = [-160, 144, -72, 132, -144, 76];
const perspective = (z) => 1 / (1 - clamp(z, -1700, 1350) / 2280);
const defaultPose = () =>
  new Matrix4().makeRotationX(0.21).multiply(new Matrix4().makeRotationY(0.24));
function project(world, matrix, flying, focus) {
  const placed = new Map(),
    used = [];
  for (const entry of world.values()) {
    const q = new Vector3(entry.x, entry.y, entry.z).applyMatrix4(matrix);
    const factor = perspective(q.z);
    const x = q.x * factor,
      y = q.y * factor;
    const n = { ...entry, x, y, depth: q.z };
    if (entry.model) {
      // Move with the parent even when a collision shifted the parent.
      const parent = placed.get(entry.anchor);
      if (parent) {
        n.x += parent.x - parent.rawX;
        n.y += parent.y - parent.rawY;
      }
    }
    n.rawX = x;
    n.rawY = y;
    if (flying) {
      placed.set(n.id, n);
      continue;
    }
    // Keep the whole caption clear, with room to route a connection
    // between two neighboring labels. Resolve in insertion order so that
    // expanding another course never moves a previously placed node.
    const gap = n.base ? 23 : 33;
    const collides = (px, py) =>
      used.some(
        (other) =>
          Math.abs(px - other.x) < n.half + other.half + gap &&
          py + n.down > other.y - other.up - gap &&
          py - n.up < other.y + other.down + gap,
      );
    if (collides(n.x, n.y)) {
      const source = placed.get(entry.anchor);
      const preferred = Math.atan2(y - (source?.y || 0), x - (source?.x || 0));
      search: for (let r = 8; ; r += 8) {
        for (let j = 0; j < 24; j++) {
          const angle =
            preferred + (Math.ceil(j / 2) * (j % 2 ? 1 : -1) * tau) / 24;
          const px = n.x + r * Math.cos(angle),
            py = n.y + r * Math.sin(angle);
          if (!collides(px, py)) {
            n.x = px;
            n.y = py;
            break search;
          }
        }
      }
    }
    // For an upward sprout, put the caption on the far side of the
    // medal. Exchange their places inside the already reserved rectangle.
    const parent = placed.get(entry.anchor);
    if (parent && (n.level === 3 || n.level === 5) && n.y + n.down < parent.y) {
      n.above = true;
      n.y += n.down - n.up;
      [n.up, n.down] = [n.down, n.up];
      n.labelTop = 4 - n.up;
      n.labelBottom = -entry.labelTop;
    }
    used.push(n);
    placed.set(n.id, n);
  }
  if (flying) {
    // Keep the actual 3D positions in motion. Give priority to the
    // selected caption, then the labels nearest the viewer.
    for (const n of [...placed.values()].sort(
      (a, b) => (b.id === focus) - (a.id === focus) || b.depth - a.depth,
    )) {
      n.occluded = used.some(
        (p) =>
          Math.abs(p.x - n.x) < n.half + p.half + 8 &&
          n.y + n.down > p.y - p.up - 5 &&
          n.y - n.up < p.y + p.down + 5,
      );
      if (!n.occluded) used.push(n);
    }
  }
  return placed;
}

// Lift the on-screen anchors back to their camera planes after resolving
// collisions. Bend towards the viewer, then settle on the child's plane.
function branchArc(a, b, spatial) {
  const start = new Vector3(a.x, a.y, 0).divideScalar(perspective(a.depth));
  const end = new Vector3(b.x, b.y, 0).divideScalar(perspective(b.depth));
  start.z = a.depth;
  end.z = b.depth;
  const dx = b.x - a.x,
    dy = b.y - a.y,
    gap = Math.hypot(dx, dy);
  const lift = spatial ? Math.min(115, gap * 0.48) : 0;
  const mid = start.clone().lerp(end, 0.5);
  mid.z += lift;
  return (bend) => {
    const c = mid.clone();
    c.x -= (2 * bend * dy) / gap;
    c.y += (2 * bend * dx) / gap;
    const path = [a],
      steps = 16;
    for (let k = 1; k < steps; k++) {
      const t = k / steps;
      const q = start.clone().lerp(c, t).lerp(c.clone().lerp(end, t), t);
      const s = perspective(q.z);
      path.push({ x: q.x * s, y: q.y * s, depth: q.z });
    }
    path.push(b);
    return path;
  };
}

function drawEdges(layer, placed, spatial) {
  const nodes = [...placed.values()];
  const route = router(nodes, bounds(nodes));
  const links = [];
  for (const n of nodes)
    for (const key of parentsOf(n.el)) {
      const p = placed.get(key);
      if (!p) continue;
      const hot =
        n.model ||
        n.el.matches(".joint,.tech.chosen") ||
        p.el.matches(".joint,.term.chosen");
      const color = hot
        ? "#ffe475"
        : n.el.matches(".example,.tech")
          ? p.color
          : n.color;
      const lit =
        n.model ||
        n.el.matches(".chosen,.joint") ||
        p.el.matches(".term.chosen");
      const cls =
        (lit ? "glow " : "") +
        (n.model ? "modelStem" : n.base ? "trunk" : "twig") +
        (n.el.matches(".guest") ? " extra" : "");
      const path = route(p, n, branchArc(p, n, spatial));
      const d = path
        .map(
          ({ x, y }, i) => (i ? "L" : "M") + x.toFixed(2) + " " + y.toFixed(2),
        )
        .join("");
      const z = (p.depth + n.depth) / 2;
      links.push({ p, n, lit, color, cls, path, d, z, key: p.id + "|" + n.id });
    }
  // A dark under-stroke makes a bridge at a crossing. Bring the closer
  // strand to the front, and give a selected connection precedence.
  links.sort((a, b) => a.lit - b.lit || a.z - b.z);
  layer.innerHTML = links
    .map(
      ({ p, n, color, cls, d }, i) =>
        '<g data-order="' +
        i +
        '" style="color:' +
        color +
        '" data-start="' +
        p.id +
        '" data-end="' +
        n.id +
        '" class="' +
        cls +
        '"><path class="bridge" d="' +
        d +
        '"/><path class="strand" d="' +
        d +
        '"/></g>',
    )
    .join("");
  return links;
}

// Walk the route by distance in three dimensions. A detour is lifted
// from the routing plane into the same volume as the free arcs. The
// projected distance drives the visible stroke, including foreshortening.
function trajectory(path, spatial) {
  let projected = 0,
    length = 0;
  const first = path[0],
    last = path.at(-1);
  const stops = path.map(({ x, y, depth }, i) => {
    if (i) projected += Math.hypot(x - path[i - 1].x, y - path[i - 1].y);
    return { x, y, depth, offset: projected };
  });
  for (const [i, s] of stops.entries()) {
    const t = s.offset / projected;
    const z =
      s.depth ??
      first.depth +
        (last.depth - first.depth) * t +
        (spatial ? Math.min(72, projected * 0.25) * 4 * t * (1 - t) : 0);
    const k = perspective(z);
    s.pos = new Vector3(s.x / k, s.y / k, z);
    if (i) length += s.pos.distanceTo(stops[i - 1].pos);
    s.distance = length;
  }
  let i = 1;
  return (t) => {
    const travel = length * t;
    while (i + 1 < stops.length && stops[i].distance < travel) i++;
    const a = stops[i - 1],
      b = stops[i];
    const u = (travel - a.distance) / (b.distance - a.distance || 1);
    const q = a.pos.clone().lerp(b.pos, u);
    const scale = perspective(q.z);
    const x = q.x * scale,
      y = q.y * scale;
    const offset = a.offset + Math.hypot(x - a.x, y - a.y);
    return { x, y, scale, progress: clamp(offset / projected, 0, 1) };
  };
}

// Animate only new connections, including a new route to an existing shared
// project. A single clock drives each line and its tip, so a zoom or pan
// cannot separate them. Stop the old clock before replacing any geometry.
function growBranches(layer, links, oldKeys, focus, spatial) {
  const arrival = new Map(),
    tips = new Map(),
    moving = [];
  let frame;
  const jobs = links
    .map((link, i) => ({ ...link, el: layer.children[i] }))
    .filter((link) => !oldKeys.has(link.key));
  for (const job of jobs) {
    if (!job.n.source) continue;
    const current = tips.get(job.n.id);
    if (
      !current ||
      job.p.id === focus ||
      (current.p.id !== focus && job.p.id === job.n.source)
    )
      tips.set(job.n.id, job);
  }
  const siblings = new Map();
  function schedule(job) {
    if (job.delay !== undefined) return;
    const parent = tips.get(job.p.id);
    if (parent) schedule(parent);
    const count = siblings.get(job.p.id) || 0;
    siblings.set(job.p.id, count + 1);
    job.delay = (arrival.get(job.p.id) || 0) + Math.min(6, count) * 32;
    job.owns = tips.get(job.n.id) === job;
    job.duration = job.n.model ? 575 : job.owns ? 440 : 380;
    if (job.owns) arrival.set(job.n.id, job.delay + job.duration * 0.86);
    job.at = trajectory(job.path, spatial);
    job.length = job.el.lastElementChild.getTotalLength();
    job.el.style.strokeDasharray = job.length + " " + (job.length + 2);
    if (job.owns) {
      const el = job.n.el;
      el.classList.add("sprouting");
      moving.push(el);
    }
  }
  for (const job of jobs) schedule(job);
  function stop() {
    cancelAnimationFrame(frame);
    for (const job of jobs) {
      job.el.style.strokeDasharray = "";
      job.el.style.strokeDashoffset = "";
      job.el.style.visibility = "";
    }
    for (const el of moving) {
      el.classList.remove("sprouting");
      el.style.removeProperty("--bud");
      el.style.removeProperty("--caption");
      el.style.translate = "";
    }
  }
  let start;
  function tick(now) {
    start ??= now;
    let running = false;
    for (const job of jobs) {
      const { el, n, delay, duration, length, owns } = job;
      const t = clamp((now - start - delay) / duration, 0, 1);
      if (t < 1) running = true;
      const u = t * t * (3 - 2 * t);
      const tip = job.at(u);
      el.style.visibility = t === 0 ? "hidden" : "";
      el.style.strokeDashoffset = (1 - tip.progress) * length;
      if (!owns) continue;
      const size = tip.scale / perspective(n.depth);
      n.el.style.translate = tip.x - n.x + "px " + (tip.y - n.y) + "px";
      n.el.style.setProperty("--bud", Math.min(1, u * 1.18) * size);
      n.el.style.setProperty(
        "--caption",
        clamp(1 - (length * (1 - tip.progress)) / 9, 0, 1),
      );
    }
    if (running) frame = requestAnimationFrame(tick);
    else stop();
  }
  if (jobs.length) tick(performance.now());
  return stop;
}

// Choose a free site once, then unproject it. The model keeps these world
// coordinates for every subsequent drag. A portrait screen favors a short
// vertical stem so the diagram and its parent both fit at a readable size.
function plantModel(n, placed, compact) {
  const matrix = defaultPose();
  const projected = project(placed, matrix, false);
  const parent = projected.get(n.anchor);
  const spots = [...projected.values()];
  let best = Infinity,
    pos;
  const slack = compact ? 48 : 26;
  for (let r = 176; r < best; r += 16) {
    for (let i = 0; i < 32; i++) {
      const angle = (tau * i) / 32;
      const dx = r * Math.cos(angle),
        dy = r * Math.sin(angle);
      if (compact && Math.abs(dx) > 118) continue;
      const x = parent.x + dx,
        y = parent.y + dy;
      const score =
        r +
        (compact ? Math.abs(dx) * 0.55 : Math.abs(dy) * 0.38) +
        (dy < 0 ? 20 : 0);
      if (score >= best) continue;
      if (
        spots.some(
          (p) =>
            Math.abs(x - p.x) < n.half + p.half + slack &&
            y + n.down > p.y - p.up - slack &&
            y - n.up < p.y + p.down + slack,
        )
      )
        continue;
      const z = parent.depth + 115;
      const k = perspective(z);
      pos = new Vector3((parent.rawX + dx) / k, (parent.rawY + dy) / k, z);
      best = score;
    }
  }
  const q = pos.applyMatrix4(matrix.invert());
  Object.assign(n, { x: q.x, y: q.y, z: q.z, source: n.anchor });
}

// Flat mode uses the original map plane. Leave every course and skill
// fixed and reserve new footprints for the models on this plane.
function flatMap(world) {
  const placed = new Map([...world].filter(([, n]) => !n.model));
  for (const n of world.values()) {
    if (!n.model) continue;
    const p = placed.get(n.anchor);
    placed.set(n.id, { ...n, ...sprout(n, p, placed, []), depth: 0 });
  }
  return placed;
}

export function grow(canvas, previous) {
  const placed = new Map(),
    fresh = [];
  for (const el of canvas.querySelectorAll(".bead,.modelBranch")) {
    const id = el.dataset.point;
    if (el.classList.contains("modelBranch")) {
      const anchor = el.dataset.from,
        old = previous.get(id);
      const n = {
        el,
        id,
        anchor,
        model: true,
        base: false,
        level: 6,
        half: el.offsetWidth / 2 + 6,
        up: 106,
        down: el.offsetHeight - 94,
        depth: 0,
        z: 513,
        color: "#ffe475",
      };
      if (old) {
        Object.assign(n, { x: old.x, y: old.y, z: old.z });
        placed.set(id, n);
      } else fresh.push(n);
      continue;
    }
    const label = el.querySelector(".beadName");
    const r = el.offsetWidth / 2;
    const n = {
      el,
      id,
      half: Math.max(r + 5, label.offsetWidth / 2),
      up: r + 8,
      radius: r + 8,
      labelTop: label.offsetTop - r,
      labelBottom: label.offsetTop - r + label.offsetHeight,
      depth: 0,
      down: label.offsetTop + label.offsetHeight - r + 4,
      color: getComputedStyle(el).getPropertyValue("--tone").trim(),
      level: stages.findIndex((cls) => el.classList.contains(cls)),
      base: el.matches(".root,.arm,.course"),
    };
    el.dataset.level = n.level;
    n.z = elevations[n.level];
    if (n.base && n.level > 0) {
      const lane = lanes[Number(el.closest(".track").dataset.lane)] || 0;
      const fork = Number(el.dataset.fork || 0);
      n.z += lane * (n.level === 1 ? 0.55 : 1) + fork;
    }
    const old = previous.get(id);
    if (n.base) {
      n.x = Number(el.dataset.x);
      n.y = Number(el.dataset.y);
    } else if (old) {
      n.x = old.x;
      n.y = old.y;
      n.z = old.z;
      n.anchor = old.anchor;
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
  for (const n of fresh.sort((a, b) => Number(!!a.model) - Number(!!b.model))) {
    const parents = parentsOf(n.el)
      .map((key) => placed.get(key))
      .filter(Boolean);
    const [parent] = parents;
    if (!parent) throw new Error("Unattached tree node " + n.id);
    if (n.model) {
      plantModel(n, placed, canvas.parentElement.clientWidth < 690);
      placed.set(n.id, n);
      continue;
    }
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
    n.source = n.anchor = parent.id;
    // Siblings fan out on both sides of the generation's depth plane.
    n.z +=
      0.7 * (parent.z - elevations[parent.level]) +
      68 * Math.sin(n.angle * 2 + fans.get(parent).length);

    placed.set(n.id, n);
  }
  for (const n of placed.values()) {
    n.el.style.left = n.x + "px";
    n.el.style.top = n.y + "px";
  }
  return placed;
}

// The depth field shares the camera with the branches. The distant
// points move behind near ones as the visitor orbits a selection.
function depthField(view) {
  const sheet = document.createElement("canvas");
  sheet.className = "depthField";
  sheet.setAttribute("aria-hidden", "true");
  view.prepend(sheet);
  const ctx = sheet.getContext("2d");
  if (!ctx) return () => {};
  // Place the reference grid behind the six course paths. The
  // reference points turn with the camera, including through edge-on views.
  const points = [];
  for (let i=-16; i<=16; i++)
    for (let j=-12; j<=12; j++)
      points.push([new Vector3(i*72,j*72,-460), !(i%4 || j%4)]);
  const q = new Vector3();
  return (pose, w, h, x, y, scale) => {
    if (!w || !h) return;
    if (sheet.width !== w || sheet.height !== h) {
      sheet.width = w;
      sheet.height = h;
    }
    ctx.clearRect(0,0,w,h);
    ctx.fillStyle = "#80bfda";
    for (const [point, major] of points) {
      q.copy(point).applyMatrix4(pose);
      const k = perspective(q.z);
      const sx = Math.round(x + q.x*k*scale), sy = Math.round(y + q.y*k*scale);
      if (sx < 0 || sx >= w || sy < 0 || sy >= h) continue;
      ctx.globalAlpha = clamp(.26*k, .12, .42);
      if (major) {
        ctx.fillRect(sx-3,sy,7,1);
        ctx.fillRect(sx,sy-3,1,7);
      } else ctx.fillRect(sx,sy,1.5,1.5);
    }
    // Axis key uses the same matrix as the course nodes.
    if (w<680 || h<360) return;
    ctx.globalAlpha=.88;
    for (const [axis, color] of [[0,"#79dedc"],[1,"#ffce72"],[2,"#b4a4ed"]]) {
      q.set(0,0,0).setComponent(axis,24).applyMatrix4(pose);
      ctx.strokeStyle = ctx.fillStyle = color;
      ctx.lineWidth=1.5;
      const a=w-40,b=h-40;
      ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(a+q.x,b+q.y);ctx.stroke();
      ctx.fillRect(a+q.x-2,b+q.y-2,4,4);
    }
  };
}
// A hand-adjusted view stays exactly where the visitor left it. Fit is
// explicit, and follows the growing tree until the next manual movement.
export function camera(canvas, controls, reduced) {
  const view = canvas.parentElement;
  const drawSpace = depthField(view);
  const { minus, plus, fit, percent, branch, depth, pan, resetView, hint } =
    controls;
  let world = new Map(),
    spatial = true,
    stopMotion = () => {},
    edgeKeys = new Set(),
    explicitFit = false,
    panning = false,
    pose = defaultPose(),
    orbit,
    repaint;
  const wires = canvas.querySelector(".wires");
  // The studio uses Y up, the map uses Y down. Convert the same tree
  // rotation to model coordinates without applying the orbit pivot twice.
  const flip = new Matrix4().makeScale(1, -1, 1),
    initialInverse = defaultPose().invert();
  function modelView(n, rotation) {
    const center = perspective(n.depth);
    // After a long pan the branch can be thousands of units from the root.
    // Bound the off-axis tilt of its local lens so a plane still has depth
    // when the user follows a project link to the far end of a branch.
    const offset = Math.min(1, 240 / Math.max(1, Math.hypot(n.x, n.y)));
    return {
      rotation,
      project(v, unit) {
        if (!spatial) return 1;
        const scale = perspective(n.depth + v.z * unit);
        const shift = ((1 / center - 1 / scale) * offset) / unit;
        v.x += n.x * shift;
        v.y -= n.y * shift;
        return scale;
      },
    };
  }
  function describe() {
    depth.setAttribute("aria-pressed", spatial);
    pan.setAttribute("aria-pressed", panning || !spatial);
    pan.disabled = !spatial;
    view.classList.toggle("spatial", spatial);
    view.classList.toggle("panMode", panning || !spatial);
    hint.textContent =
      spatial && !panning
        ? "Drag to rotate · Shift-drag to pan · Scroll to zoom"
        : "Drag to pan · Scroll or pinch to zoom";
  }
  // A point on the selected node is fixed in camera space. Changes to
  // its label clearance must not move that point on screen either.
  function anchor() {
    const n = target || points.get("root");
    return { id: n.id, left: x + n.x * scale, top: y + n.y * scale };
  }
  function pin(at) {
    const n = points.get(at.id);
    x = at.left - n.x * scale;
    y = at.top - n.y * scale;
    paint();
  }
  function orient(animate = false, flying = false) {
    stopMotion();
    stopMotion = () => {};
    const key = target?.id;
    points = spatial ? project(world, pose, flying, key) : flatMap(world);
    const rotation = spatial
      ? flip
          .clone()
          .multiply(pose)
          .multiply(initialInverse)
          .multiply(flip)
          .setPosition(0, 0, 0)
      : new Matrix4();
    for (const n of points.values()) {
      if (n.model) n.el.orientModel(modelView(n, rotation));
      n.el.classList.toggle("above", !!n.above);
      n.el.classList.toggle("axisNode", spatial && n.id === key);
      n.el.classList.toggle("occluded", !!n.occluded);
      n.el.style.left = n.x + "px";
      n.el.style.top = n.y + "px";
      n.el.style.setProperty(
        "--proximity",
        clamp(perspective(n.depth), 0.66, 1.24),
      );
      n.el.style.setProperty("--light", clamp(1 + n.depth / 2200, 0.62, 1.12));
      n.el.style.zIndex =
        n.id === key ? 6000 : clamp(2500 + Math.round(n.depth), 1, 5000);
    }
    target = points.get(key);
    if (flying) {
      // Update the existing paths once per paint. The full obstacle search
      // runs only when the camera comes to rest, even on a very large tree.
      for (const g of wires.children) {
        const a = points.get(g.dataset.start),
          b = points.get(g.dataset.end);
        const d = "M" + a.x + " " + a.y + "L" + b.x + " " + b.y;
        for (const path of g.children) path.setAttribute("d", d);
      }
      return;
    }
    const links = drawEdges(wires, points, spatial);
    if (!reduced.matches) {
      const old = animate
        ? edgeKeys
        : new Set(links.filter((l) => !l.n.model).map((l) => l.key));
      stopMotion = growBranches(wires, links, old, key, spatial);
    }
    edgeKeys = new Set(links.map((e) => e.key));
    // Highlighting changes SVG paint order. Bind each animation to its path first.
    controls.onLayout?.();
  }
  function startOrbit() {
    const at = anchor(),
      p = world.get(at.id);
    // Rotate the whole model about the chosen 3D position, including
    // its depth, rather than spinning around the viewport center.
    const pivot = new Vector3(p.x, p.y, p.z).applyMatrix4(pose);
    orbit = { at, pivot, initial: pose.clone(), dx: 0, dy: 0 };
    view.classList.add("turning");
    canvas.classList.remove("following");
    for (const el of canvas.querySelectorAll(".glowHover,.adjacent"))
      el.classList.remove("glowHover", "adjacent");
  }
  function rotate(dx, dy) {
    const { pivot: v, initial } = orbit;
    orbit.dx += dx;
    orbit.dy += dy;
    pose
      .makeTranslation(v.x, v.y, v.z)
      .multiply(new Matrix4().makeRotationX(-orbit.dy))
      .multiply(new Matrix4().makeRotationY(orbit.dx))
      .multiply(new Matrix4().makeTranslation(-v.x, -v.y, -v.z))
      .multiply(initial);
    if (!repaint)
      repaint = requestAnimationFrame(() => {
        repaint = 0;
        orient(false, true);
        pin(orbit.at);
      });
  }
  function finishOrbit() {
    if (!orbit) return;
    cancelAnimationFrame(repaint);
    repaint = 0;
    view.classList.remove("turning");
    orient();
    pin(orbit.at);
    orbit = null;
  }
  describe();
  pan.onclick = () => {
    panning = !panning;
    describe();
  };
  depth.onclick = () => {
    finishOrbit();
    const at = anchor();
    spatial = !spatial;
    panning = false;
    describe();
    orient();
    if (mode === "fit") fitAll(false);
    else if (mode === "model") seeModel(false);
    else if (mode === "start") home(false);
    else pin(at);
  };
  resetView.onclick = () => {
    finishOrbit();
    pose = defaultPose();
    panning = false;
    describe();
    orient();
    if (target) fitAll(true);
    else home(true);
  };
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
    if (spatial) drawSpace(pose, width, height, x, y, scale);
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
  function modelGroup() {
    const model = [...points.values()].find(
      (n) => n.model && n.el.classList.contains("current"),
    );
    if (!model) return;
    const parent = points.get(model.anchor);
    if (!parent) return;
    const nearby = [model, parent];
    if (target && !nearby.includes(target) && width > 680) nearby.push(target);
    return nearby;
  }
  function seeModel(smooth, compare = true) {
    const nearby = modelGroup();
    if (!nearby) return false;
    mode = "model";
    const [, parent] = nearby;
    if (compare && width > 700) {
      const others = [...points.values()].filter(
        (n) => n.model && !nearby.includes(n),
      );
      for (const model of others) {
        const pair = [model, points.get(model.anchor)];
        const b = bounds([...nearby, ...pair]);
        if (
          b.right - b.left < (width - 32) / 0.52 &&
          b.bottom - b.top < (height - 32) / 0.52
        )
          nearby.push(...pair);
      }
    }
    // Frame the explanatory concept before secondary skills. This also
    // preserves the join to the parent when the demo spans many branches.
    const extras = [...points.values()].filter(
      (n) =>
        (n.level === 5 && parentsOf(n.el).includes(parent.id)) ||
        parentsOf(parent.el).includes(n.id),
    );
    extras.sort((a,b) => a.level - b.level);
    for (const n of extras) {
      const b = bounds([...nearby, n]);
      if (b.right - b.left < width / 0.84 && b.bottom - b.top < height / 0.84)
        nearby.push(n);
    }
    frame(nearby, smooth, 1.38);
    return true;
  }
  function closeUp(smooth) {
    if (seeModel(smooth, false)) return;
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
    else if (mode === "model" && seeModel(false)) return;
    else if (mode === "fit") fitAll(false);
    else home(false);
  }
  function home(smooth) {
    mode = "start";
    // A phone starts with the six main paths and their captions in
    // view. Fit still includes every course, even on the smallest screen.
    const compact = width < 780;
    frame(
      [...points.values()].filter((n) => (compact ? n.level < 2 : n.base)),
      smooth,
      compact ? 0.9 : 1.5,
    );
  }
  function update(nodes, focus, reset, closingLast) {
    if (orbit) {
      cancelAnimationFrame(repaint);
      repaint = 0;
      orbit = null;
      view.classList.remove("turning");
    }
    const first = !points.size;
    const newModel = [...nodes.values()].some(
      (n) => n.model && n.el.classList.contains("current") && !world.has(n.id),
    );
    world = nodes;
    target = nodes.get(focus);
    orient(!first);
    branch.hidden = !target;
    resize();
    if (reset) {
      explicitFit = false;
      if (!closingLast || mode !== "manual") home(!first);
      return;
    }
    if (
      (first || (newModel && !(mode === "fit" && explicitFit))) &&
      seeModel(!first)
    )
      return;
    if (mode === "model") {
      if (!modelGroup()) mode = "manual";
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
      if (orbit) return;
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
  let dragPan, pressed;
  view.oncontextmenu = (e) => {
    if (!e.target.closest("a") || moved) e.preventDefault();
  };
  view.onpointerdown = (e) => {
    if (e.target.closest("button,select,input,.liveTools,.modelLink")) return;
    if (e.button < 0 || e.button > 2) return;
    if (e.button === 1) e.preventDefault();
    if (!fingers.size) {
      moved = false;
      origin = local(e);
      dragPan = !spatial || panning || e.shiftKey || e.button !== 0;
      pressed = e.target.closest(".bead")?.dataset.point;
    }
    fingers.set(e.pointerId, local(e));
    e.target.setPointerCapture(e.pointerId);
    if (fingers.size > 1) {
      finishOrbit();
      dragPan = true;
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
      if (!dragPan) {
        if (!target && pressed) {
          target = points.get(pressed);
          branch.hidden = false;
        }
        startOrbit();
      }
    }
    view.classList.add("dragging");
    const before = gesture();
    fingers.set(e.pointerId, pt);
    const after = gesture();
    if (orbit) {
      const speed = Math.PI / Math.max(320, Math.min(width, height) * 0.86);
      rotate((after.x - before.x) * speed, (after.y - before.y) * speed);
    } else zoom(after.d / before.d, before.x, before.y, after.x, after.y);
  };
  view.onlostpointercapture =
    view.onpointerup =
    view.onpointercancel =
      (e) => {
        if (!fingers.delete(e.pointerId)) return;
        if (!fingers.size) {
          view.classList.remove("dragging");
          finishOrbit();
        }
      };
  view.addEventListener(
    "click",
    (e) => {
      if (e.target.closest("button,select,input,.liveTools,.modelLink")) return;
      if (moved && e.detail) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true,
  );
  view.onkeydown = (e) => {
    if (e.target.closest("button,select,input,.liveTools,.modelLink")) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (spatial && e.shiftKey && e.key.startsWith("Arrow") && !fingers.size) {
      e.preventDefault();
      freeze();
      startOrbit();
      rotate(
        { ArrowLeft: -0.18, ArrowRight: 0.18 }[e.key] || 0,
        { ArrowUp: -0.18, ArrowDown: 0.18 }[e.key] || 0,
      );
      finishOrbit();
      return;
    }
    const action = {
      "+": () => zoom(1.25),
      "=": () => zoom(1.25),
      "-": () => zoom(0.8),
      0: () => fitAll(true),
      Home: () => resetView.click(),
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
  fit.onclick = () => {
    explicitFit = true;
    fitAll(true);
  };
  branch.onclick = () => closeUp(true);
  // A path link inspects an ancestor without collapsing the branch.
  function center(id) {
    const n = points.get(id);
    if (!n) return;
    target = n;
    for (const point of points.values())
      point.el.classList.toggle("axisNode", spatial && point === n);
    mode = "manual";
    scale = Math.max(scale, 0.94);
    x = width / 2 - n.x * scale;
    y = height / 2 - n.y * scale;
    paint(true);
  }
  function framePath(path = []) {
    // On a narrow screen keep the actual path legible, even if the
    // selected skill also connects to distant projects.
    const narrow = width < 540 && path.length;
    const chain = narrow
      ? path
          .slice(-3)
          .map((id) => points.get(id))
          .filter(Boolean)
      : [...points.values()].filter(
          (n) => n.el.matches(".adjacent") && n.level >= 2,
        );
    if (chain.length) {
      mode = "manual";
      frame(chain, false, 1.3);
    }
  }
  return { resize, update, center, framePath };
}

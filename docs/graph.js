import { picture } from "./sprites.js";
import { Vector3, Quaternion, Euler } from "./assets/three.core.min.js";
const clamp = (n, l, h) => Math.max(l, Math.min(h, n));
const $ = (q) => document.querySelector(q);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Layout is in world coordinates. Each successive group consists of an area and its work.
const desktop = [
  [
    [349, 207, 56],
    [161, 126, -48],
    [252, 65, 62],
    [367, 52, 10],
    [455, 115, 65],
  ],
  [
    [650, 194, -30],
    [556, 74, 95],
    [679, 52, -15],
    [796, 81, 90],
    [882, 146, -76],
  ],
  [
    [775, 342, 76],
    [902, 226, 30],
    [933, 306, -16],
    [937, 396, 23],
    [887, 470, -52],
  ],
  [
    [649, 490, -42],
    [848, 566, 28],
    [752, 630, 38],
    [655, 613, -57],
    [550, 645, 15],
  ],
  [
    [358, 494, 83],
    [442, 604, 4],
    [320, 641, 30],
    [207, 607, 14],
    [128, 542, 38],
  ],
  [
    [228, 338, -67],
    [102, 461, -42],
    [60, 375, 31],
    [74, 277, 8],
    [141, 212, 32],
  ],
];
const narrow = [
  [
    [259, 124, 56],
    [132, 99, -60],
    [275, 38, 65],
    [458, 27, 12],
    [422, 90, 120],
  ],
  [
    [741, 124, -30],
    [601, 43, 95],
    [780, 41, -15],
    [917, 120, 60],
    [784, 79, -76],
  ],
  [
    [813, 338, 18],
    [893, 193, 30],
    [918, 273, -16],
    [930, 410, 23],
    [867, 482, -52],
  ],
  [
    [747, 554, -42],
    [885, 564, 28],
    [828, 626, 38],
    [646, 651, -57],
    [566, 582, 77],
  ],
  [
    [256, 554, 20],
    [419, 642, -70],
    [272, 643, 30],
    [132, 603, -62],
    [151, 548, 38],
  ],
  [
    [173, 338, -4],
    [98, 454, -42],
    [58, 386, 31],
    [100, 269, 8],
    [168, 199, 32],
  ],
];
const rootColor = "#a4edff";
function canvasSize(canvas, w, h, dpr) {
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = w + "px";
  canvas.style.height = h + "px";
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}
function random(seed) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export function createGraph(branches, icon, seen) {
  const stage = $("#stage"),
    canvas = $("#paths"),
    nodes = $("#nodes");
  let ctx,
    w,
    h,
    cx,
    cy,
    sx,
    sy,
    u,
    dpr,
    r,
    tiny,
    mobile,
    labels = true;
  let active = null,
    over = null,
    mask = null,
    ready = false,
    isShown = true;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let paused = reduce.matches,
    zoom = 1,
    panX = 0,
    panY = 0,
    dragging = false,
    blockClick = false;
  const q = new Quaternion(),
    pr = new Vector3();
  let rotX = 0,
    rotY = 0;
  const points = [],
    all = new Map();
  function add(item, b, idx, kind) {
    const el = document.createElement("a"),
      color = b?.color || rootColor;
    el.className = "node " + kind;
    el.href = "#" + item.id;
    el.style.setProperty("--t", color);
    el.setAttribute("aria-label", item.title);
    const name = item.short || item.title;
    el.innerHTML =
      "<i>" +
      picture(b ? item.id : "hero", b ? branches.indexOf(b) : 0) +
      "</i>" +
      (b ? "<b>" + name + "</b>" : "");
    if (kind === "leaf") el.title = name;
    const p = {
      b,
      idx,
      kind,
      el,
      id: item.id,
      item,
      color,
      label: el.querySelector("b"),
      pos: new Vector3(),
      x: 0,
      y: 0,
      z: 0,
    };
    el.onpointerenter = (e) => {
      if (!dragging && e.pointerType === "mouse") hover(p.id);
    };
    el.onpointerleave = () => {
      if (over === p.id) hover(null);
    };
    el.onfocus = () => {
      if (el.matches(":focus-visible")) hover(p.id);
    };
    el.onblur = () => {
      if (over === p.id) hover(null);
    };
    nodes.appendChild(el);
    points.push(p);
    all.set(item.id, p);
    return p;
  }
  const root = add(
    { id: "about", title: "About Dobromir Iliev" },
    null,
    0,
    "root",
  );
  const hubs = branches.map((b, i) => {
    const hub = add(b, b, i, "branch");
    hub.children = b.items.map((item, j) => add(item, b, j + 1, "leaf"));
    return hub;
  });
  function resize() {
    if (!isShown) return;
    w = stage.clientWidth;
    h = stage.clientHeight;
    if (!w || !h) return;
    mobile = w <= 900;
    tiny = w < 600;
    const expanded = document.body.classList.contains("expanded");
    const left =
      mobile || expanded
        ? 0
        : parseFloat(
            getComputedStyle($("#content .intro,.detail") || stage).width,
          ) +
          parseFloat(getComputedStyle($("header")).paddingLeft) +
          10;
    const top = mobile && !expanded ? (tiny ? 111 : 75) : 0,
      bottom = mobile ? 68 : 70;
    let aw = w - left,
      ah = Math.max(200, h - top - bottom);
    cx = left + aw * 0.49;
    cy = top + ah * 0.503;
    sx = Math.min(aw / (tiny ? 980 : 1050), (ah * 2.05) / 1000);
    sy = Math.min(ah / 710, (aw * (mobile ? 1.48 : 1.02)) / 700);
    u = Math.min(sx, sy);
    labels = !tiny;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    ctx = canvasSize(canvas, w, h, dpr);
    const coords = tiny ? narrow : desktop;
    for (const [i, hub] of hubs.entries()) {
      [hub, ...hub.children].forEach((p, j) => {
        const [x, y, z] = coords[i][j];
        p.pos.set((x - 500) * sx, (y - 350) * sy, z * u);
      });
    }
    const sz = clamp(81 * u, 60, 104);
    for (const p of points) {
      const big = p.kind === "branch";
      p.el.style.setProperty("--size", sz + "px");
      p.el.style.setProperty(
        "--fs",
        (big ? clamp(16.5 * u, tiny ? 13 : 14, 19) : clamp(14.5 * u, 12, 16)) +
          "px",
      );
      p.el.style.setProperty("--tile", clamp(44 * u, 34, 53) + "px");
    }
    ready = true;
    sizeGem();
    redraw();
  }
  function sizeGem() {
    r = clamp(90 * u * Math.pow(zoom, 0.45), tiny ? 51 : 55, 151);
    root.el.style.setProperty("--size", Math.round(r * 1.96) + "px");
  }
  function project(p) {
    pr.copy(p.pos).applyQuaternion(q);
    let persp = 1450 / (1450 - pr.z);
    p.x = cx + panX + pr.x * persp * zoom;
    p.y = cy + panY + pr.y * persp * zoom;
    p.z = pr.z;
    p.el.style.left = p.x + "px";
    p.el.style.top = p.y + "px";
    p.el.style.zIndex = String(1100 + Math.round(pr.z));
    const margin = p.kind === "branch" ? 25 : 11;
    p.el.hidden =
      (tiny && p.kind === "leaf" && zoom < 1.24) ||
      p.x < margin ||
      p.x > w - margin ||
      p.y < margin ||
      p.y > h - margin;
  }
  function edge(a, b, weight, hi, opacity, index) {
    const dx = b.x - a.x,
      dy = b.y - a.y,
      L = Math.hypot(dx, dy) || 1;
    const curve = (index % 2 ? 1 : -1) * Math.min(37, L * 0.22);
    const nx = (-dy * curve) / L,
      ny = (dx * curve) / L;
    const x0 = a.x + dx * 0.35 + nx,
      y0 = a.y + dy * 0.35 + ny,
      x1 = b.x - dx * 0.29 - nx * 0.4,
      y1 = b.y - dy * 0.29 - ny * 0.4;
    ctx.globalAlpha = opacity;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.bezierCurveTo(x0, y0, x1, y1, b.x, b.y);
    ctx.strokeStyle = "#18110c";
    ctx.lineWidth = hi ? 5 : weight ? 3.7 : 2.25;
    ctx.stroke();
    if (hi || seen.has(b.id)) {
      ctx.lineWidth = hi ? 2.3 : 1.5;
      ctx.strokeStyle = hi ? "#fff7ca" : "#b9f832";
      ctx.stroke();
    }
    if (weight) {
      const t = index % 2 ? 0.55 : 0.53,
        k = 1 - t;
      const x =
        k * k * k * a.x +
        3 * k * k * t * x0 +
        3 * k * t * t * x1 +
        t * t * t * b.x;
      const y =
        k * k * k * a.y +
        3 * k * k * t * y0 +
        3 * k * t * t * y1 +
        t * t * t * b.y;
      ctx.beginPath();
      ctx.arc(x, y, tiny ? 4.5 : 6.5, 0, Math.PI * 2);
      ctx.lineWidth = tiny ? 2 : 3;
      ctx.strokeStyle = "#18110c";
      ctx.fillStyle = b.color;
      ctx.fill();
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  function labelsLayout(selected) {
    // Reserve space for the nearest labels first, then try alternate sides.
    const boxes = [];
    const ordered = points
      .filter((p) => p.label && !p.el.hidden)
      .sort((a, b) => rank(b) - rank(a));
    function rank(p) {
      return (
        (p.id === over || p.id === active?.id ? 1e5 : 0) +
        (p.kind === "branch" ? 1e4 : 0) +
        (selected.has(p.id) ? 2e3 : 0) +
        p.z
      );
    }
    for (const p of ordered) {
      const big = p.kind === "branch",
        forced = over === p.id || active?.id === p.id;
      const show = big || labels || forced || selected.has(p.id) || zoom > 1.2;
      if (!show) {
        p.label.hidden = true;
        continue;
      }
      p.label.hidden = false;
      const tw = p.label.offsetWidth,
        th = p.label.offsetHeight;
      const d = big
        ? parseFloat(p.el.style.getPropertyValue("--size")) * 0.5 + 5
        : parseFloat(p.el.style.getPropertyValue("--tile")) / 2 + 4;
      let pos = null;
      for (const [ox, oy] of [
        [-tw / 2, d],
        [-tw / 2, -d - th],
        [d, -th / 2],
        [-d - tw, -th / 2],
      ]) {
        const left = clamp(p.x + ox, 7, w - tw - 7),
          top = p.y + oy;
        if (top < 8 || top + th > h - 5) continue;
        if (
          boxes.some(
            ([x, y, x2, y2]) =>
              left < x2 + 5 &&
              left + tw > x - 5 &&
              top < y2 + 3 &&
              top + th > y - 3,
          )
        )
          continue;
        if (
          points.some((a) => {
            if (p === a || a.el.hidden || (big && !dragging)) return false;
            const pad = a === root ? r * 0.85 : a.kind === "branch" ? 32 : 17;
            return (
              a.x + pad > left &&
              a.x - pad < left + tw &&
              a.y + pad > top &&
              a.y - pad < top + th
            );
          })
        )
          continue;
        pos = [left, top];
        break;
      }
      if (!pos && !forced && !big) {
        p.label.hidden = true;
        continue;
      }
      const [tx, ty] = pos || [clamp(p.x - tw / 2, 7, w - tw - 7), p.y + d];
      p.label.style.left = 20 + tx - p.x + "px";
      p.label.style.top = 20 + ty - p.y + "px";
      boxes.push([tx, ty, tx + tw, ty + th]);
    }
  }
  function redraw() {
    if (!ready || !isShown) return;
    points.forEach(project);
    ctx.clearRect(0, 0, w, h);

    const f = all.get(over) || all.get(active?.id),
      focus = f !== root ? f : null,
      selected = new Set();
    if (mask)
      for (const id of mask) {
        selected.add(id);
        selected.add(all.get(id).b.id);
      }
    if (focus) {
      selected.add(focus.id);
      selected.add(focus.b.id);
      if (focus.children) focus.children.forEach((p) => selected.add(p.id));
      else focus.item.related.forEach((id) => selected.add(id));
    }
    const filtering = focus || mask;
    for (const p of points) {
      const dim = filtering && p !== root && !selected.has(p.id);
      p.el.classList.toggle("faint", !!dim);
      p.el.classList.toggle("active", focus === p);
      p.el.classList.toggle("found", seen.has(p.id));
    }
    for (const hub of hubs) {
      const lit = selected.has(hub.id);
      edge(root, hub, true, lit, filtering && !lit ? 0.15 : 1, hub.idx);
      for (const p of hub.children)
        if (!p.el.hidden) {
          const secondary = focus && p.b !== focus.b;
          edge(
            hub,
            p,
            false,
            selected.has(p.id) && !secondary,
            filtering && (!selected.has(p.id) || secondary) ? 0.13 : 1,
            p.idx + hub.idx,
          );
        }
    }
    // Cross-links are sourced from the project catalog.
    ctx.setLineDash([3, 6]);
    ctx.lineWidth = 1;
    const pairs = new Set();
    for (const p of points.filter((p) => p.item.related)) {
      for (const target of p.item.related) {
        const a = all.get(target),
          key = [p.id, target].sort().join("/");
        if (pairs.has(key)) continue;
        const lit =
          focus === p || (focus === a && a.item.related.includes(p.id));
        if (!lit || a.el.hidden || p.el.hidden) continue;
        pairs.add(key);
        ctx.strokeStyle = "#473b31";
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.75;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.quadraticCurveTo(
          (p.x + a.x + root.x) * 0.333,
          (p.y + a.y + root.y) * 0.333,
          a.x,
          a.y,
        );
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    labelsLayout(selected);
  }
  function hover(id) {
    if (over === id) return;
    over = id;
    document
      .querySelectorAll(".branchlist a")
      .forEach((a) =>
        a.classList.toggle("hot", a.dataset.ref === all.get(id)?.b?.id),
      );
    redraw();
  }
  function reset() {
    zoom = 1;
    panX = panY = 0;
    q.identity();
    rotX = rotY = 0;
    over = null;
    resize();
  }
  function scale(f, x = cx, y = cy) {
    const z = clamp(zoom * f, 0.55, 3.8),
      k = z / zoom;
    panX = clamp((x - cx) * (1 - k) + panX * k, -w * 0.62, w * 0.62);
    panY = clamp((y - cy) * (1 - k) + panY * k, -h * 0.67, h * 0.67);
    zoom = z;
    sizeGem();
    redraw();
  }
  function rotateBy(dx, dy) {
    rotX = clamp(rotX + dy * 0.005, -0.8, 0.8);
    rotY = clamp(rotY - dx * 0.005, -0.89, 0.89);
    q.setFromEuler(new Euler(rotX, rotY, rotY * 0.19));
    redraw();
  }
  const touches = new Map();
  let origin = null;
  stage.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    origin = { x: e.clientX, y: e.clientY };
    blockClick = false;
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  stage.addEventListener("pointermove", (e) => {
    if (!touches.has(e.pointerId)) return;
    const now = { x: e.clientX, y: e.clientY },
      prev = touches.get(e.pointerId);
    if (!dragging && distance(now, origin) < 5) return;
    if (!dragging) {
      dragging = true;
      blockClick = true;
      stage.classList.add("grabbing");
      hover(null);
    }
    if (!stage.hasPointerCapture(e.pointerId))
      stage.setPointerCapture(e.pointerId);
    if (touches.size === 2) {
      const other = [...touches.values()].find((v) => v !== prev);
      scale(
        distance(now, other) / (distance(prev, other) || 1),
        (now.x + other.x) / 2,
        (now.y + other.y) / 2 - stage.offsetTop,
      );
    } else if (e.shiftKey) {
      panX += now.x - prev.x;
      panY += now.y - prev.y;
      sizeGem();
      redraw();
    } else rotateBy(now.x - prev.x, now.y - prev.y);
    touches.set(e.pointerId, now);
  });
  function up(e) {
    touches.delete(e.pointerId);
    if (!touches.size) {
      dragging = false;
      stage.classList.remove("grabbing");
    }
  }
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
  stage.addEventListener("click", (e) => {
    if (blockClick && e.detail) {
      e.preventDefault();
      blockClick = false;
      return;
    }
    if (e.target.closest("a")) {
      if (document.body.classList.contains("expanded")) expand(false);
    } else if (active) location.hash = "tree";
  });
  stage.addEventListener(
    "wheel",
    (e) => {
      if (e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      scale(
        Math.exp(-clamp(e.deltaY, -130, 130) * 0.0016),
        e.clientX,
        e.clientY - stage.offsetTop,
      );
    },
    { passive: false },
  );
  function btn(name) {
    return document.querySelector('[data-action="' + name + '"]');
  }
  function motionBtn() {
    stage.classList.toggle("paused", paused);
    const b = btn("motion");
    b.innerHTML = icon(paused ? "play" : "pause");
    b.title = paused ? "Play motion" : "Pause motion";
    b.setAttribute("aria-label", b.title);
  }
  function expand(value) {
    document.body.classList.toggle("expanded", value);
    const b = btn("expand");
    b.title = value ? "Restore layout" : "Expand map";
    b.innerHTML = icon(value ? "collapse" : "expand");
    b.setAttribute("aria-label", b.title);
    resize();
  }
  function control(name) {
    if (name === "motion") {
      paused = !paused;
      motionBtn();
    }
    if (name === "plus" || name === "minus")
      scale(name === "plus" ? 1.23 : 1 / 1.23);
    if (name === "reset") reset();
    if (name === "expand")
      expand(!document.body.classList.contains("expanded"));
  }
  document
    .querySelectorAll(".controls button")
    .forEach((el) => (el.onclick = () => control(el.dataset.action)));
  reduce.addEventListener("change", () => {
    paused = reduce.matches;
    motionBtn();
  });
  new ResizeObserver(resize).observe(stage);
  document.fonts.ready.then(resize);
  document.fonts.addEventListener("loadingdone", resize);
  motionBtn();
  return {
    hover,
    control,
    expand,
    select(p, show) {
      active = p;
      isShown = show;
      mask = null;
      over = null;
      if (show) {
        if (!p) reset();
        else resize();
      }
    },
    search(ids) {
      mask = ids;
      redraw();
    },
    rotate(key) {
      rotateBy(
        { Left: -24, Right: 24 }[key] || 0,
        { Up: -24, Down: 24 }[key] || 0,
      );
    },
  };
}

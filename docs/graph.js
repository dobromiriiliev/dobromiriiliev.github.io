import { Vector3, Matrix4 } from "./assets/three.core.min.js";

const { sin, cos, PI, hypot } = Math,
  tau = 2 * PI;
// Parameter pairs run from -1 to 1. Each plot has its own camera and two marked curves.
const surfaces = [
  {
    name: "Saddle point",
    yaw: -0.55,
    pitch: 0.63,
    point: (u, v) => [u, v, 0.72 * (u * u - v * v)],
  },
  {
    name: "Torus",
    yaw: 0.45,
    pitch: 0.61,
    cols: 44,
    rows: 22,
    point: (u, v) => {
      let r = 0.89 + 0.36 * cos(PI * v);
      return [r * cos(PI * u), r * sin(PI * u), 0.36 * sin(PI * v)];
    },
  },
  {
    name: "Gaussian hills",
    yaw: -0.58,
    pitch: 0.56,
    cols: 36,
    rows: 36,
    point: (u, v) => {
      let peak = (x, y) => Math.exp(-10 * ((u - x) ** 2 + (v - y) ** 2));
      return [
        u,
        v,
        1.21 * (peak(-0.44, 0.21) + 0.81 * peak(0.42, -0.34)) - 0.32,
      ];
    },
  },
  {
    name: "Möbius strip",
    yaw: -0.54,
    pitch: 0.38,
    cols: 56,
    rows: 12,
    point: (u, v) => {
      let t = PI * (u + 1),
        r = 0.95 + 0.43 * v * cos(t / 2);
      return [
        r * cos(t),
        r * sin(t),
        0.43 * v * sin(t / 2) + 0.14 * sin(2 * t),
      ];
    },
  },
  {
    name: "Standing wave",
    yaw: 0.52,
    pitch: 0.5,
    cols: 36,
    rows: 36,
    point: (u, v) => [u, v, 0.5 * cos(PI * u) * sin(PI * v)],
  },
  {
    name: "Paraboloid",
    yaw: -0.53,
    pitch: 0.55,
    cols: 40,
    rows: 20,
    point: (u, v) => {
      let r = (v + 1) * 0.6;
      return [r * cos(PI * u), r * sin(PI * u), 0.81 * r * r - 0.58];
    },
  },
];
const ramp = [
  [69, 30, 204],
  [36, 53, 224],
  [0, 131, 225],
  [0, 190, 201],
  [53, 200, 134],
  [188, 222, 67],
  [255, 215, 12],
];
function shade(f) {
  let t = Math.min(0.999, Math.max(0, f)) * (ramp.length - 1),
    n = Math.floor(t);
  return (
    "rgb(" +
    ramp[n]
      .map((c, j) => Math.round(c + (ramp[n + 1][j] - c) * (t - n)))
      .join(",") +
    ")"
  );
}
const clamp = (n, l, h) => Math.min(Math.max(n, l), h);
const $ = (s) => document.querySelector(s);
export function makePlot(colors) {
  const region = $("#plot"),
    canvas = region.querySelector("canvas"),
    ctx = canvas.getContext("2d"),
    svg = $("#wires"),
    spin = $("#spin"),
    shape = $("#shape");
  shape.replaceChildren(...surfaces.map((s, i) => new Option(s.name, i)));
  let points = [],
    cells = [],
    paths = [],
    floor = [],
    width,
    height,
    scale,
    ox,
    oy,
    yaw,
    pitch,
    zoom,
    dirty = false,
    last = 0,
    model,
    anchors = [],
    links = [];
  const transform = new Matrix4(),
    rotation = new Matrix4();
  const pt = (x, y, z) => ({ v: new Vector3(x, y, z), p: new Vector3() });
  function build() {
    model = surfaces[shape.selectedIndex];
    const { cols = 26, rows = 26 } = model;
    let zmin = Infinity,
      zmax = -Infinity;
    points = [];
    cells = [];
    paths = [];
    floor = [];
    const grid = Array.from({ length: rows + 1 }, (_, r) =>
      Array.from({ length: cols + 1 }, (_, c) => {
        let v = pt(...model.point((2 * c) / cols - 1, (2 * r) / rows - 1));
        zmin = Math.min(zmin, v.v.z);
        zmax = Math.max(zmax, v.v.z);
        points.push(v);
        return v;
      }),
    );
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        let q = [
          grid[r][c],
          grid[r][c + 1],
          grid[r + 1][c + 1],
          grid[r + 1][c],
        ];
        let z = q.reduce((s, k) => s + k.v.z / 4, 0);
        cells.push({
          q,
          fill: shade(((z - zmin) / (zmax - zmin)) * 0.98),
          depth: 0,
        });
      }
    paths = [grid[rows / 2], grid.map((r) => r[cols / 2])];
    for (let n = -10; n <= 10; n++)
      for (const cross of [true, false]) {
        const pair = [-1.8, 1.8].map((t) =>
          pt(...(cross ? [t, n * 0.18] : [n * 0.18, t]), zmin - 0.09),
        );
        floor.push(pair);
      }
    reset();
  }
  function reset() {
    yaw = model.yaw;
    pitch = model.pitch;
    zoom = 1;
    spin.checked = false;
    request();
  }
  function resize() {
    width = region.clientWidth;
    height = region.clientHeight;
    let dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    anchors = [];
    if (svg.clientWidth && svg.clientHeight && width > 0) {
      const r = svg.getBoundingClientRect();
      document.querySelectorAll(".branch .category").forEach((label, i) => {
        let a = label.getBoundingClientRect();
        anchors.push([
          i < 3 ? a.right - r.left + 10 : a.left - r.left - 11,
          a.top - r.top + a.height * 0.5,
        ]);
      });
    }
    request();
  }
  function project(v) {
    let p = v.p.copy(v.v).applyMatrix4(transform);
    let s = scale / (1 - p.z * 0.065);
    p.x = ox + p.x * s;
    p.y = oy - p.y * s;
  }
  function line(q, close = false) {
    ctx.beginPath();
    for (const v of q) ctx.lineTo(v.p.x, v.p.y);
    if (close) ctx.closePath();
  }
  function square(p, size, color) {
    ctx.fillStyle = "#071433";
    ctx.fillRect(p.x - size / 2 - 1, p.y - size / 2 - 1, size + 2, size + 2);
    ctx.fillStyle = color;
    ctx.fillRect(p.x - size / 2, p.y - size / 2, size, size);
  }
  function draw() {
    if (!width || !height) return;
    let full = !anchors.length;
    const usable = full
      ? width * 0.87
      : width -
        2 * (Math.max(...anchors.map(([x]) => Math.min(x, width - x))) + 18);
    scale =
      Math.min(Math.max(usable, width * 0.35) / 2.91, height / 2.86) * zoom;
    ox = width / 2;
    oy = height * 0.475;
    transform
      .makeRotationX(pitch - PI / 2)
      .multiply(rotation.makeRotationZ(yaw));
    points.forEach(project);
    for (const cell of cells) {
      cell.depth = cell.q.reduce((s, v) => s + v.p.z, 0);
    }
    cells.sort((a, b) => a.depth - b.depth);
    ctx.clearRect(0, 0, width, height);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.save();
    const fade = ctx.createRadialGradient(
      ox,
      oy + scale * 0.83,
      0,
      ox,
      oy + scale * 0.83,
      scale * 2.2,
    );
    fade.addColorStop(0, "#36548e");
    fade.addColorStop(0.57, "#233b76");
    fade.addColorStop(1, "#17265100");
    ctx.strokeStyle = fade;
    ctx.lineWidth = 1;
    for (let q of floor) {
      q.forEach(project);
      line(q);
      ctx.stroke();
    }
    ctx.restore();
    ctx.lineWidth = clamp(scale * 0.0072, 1, 2.2);
    ctx.strokeStyle = "#06143a";
    for (const cell of cells) {
      line(cell.q, true);
      ctx.fillStyle = cell.fill;
      ctx.fill();
      ctx.stroke();
    }
    // Mark the two parameter curves. Hide segments behind the nearer faces of the surface.
    function visible(p) {
      for (let i = cells.length - 1; i >= 0; i--) {
        let cell = cells[i];
        if (cell.depth / 4 < p.z + 0.11) return true;
        let q = cell.q,
          inside = false;
        for (let a = 0, b = 3; a < 4; b = a++) {
          const m = q[a].p,
            n = q[b].p;
          if (
            m.y > p.y != n.y > p.y &&
            p.x < ((n.x - m.x) * (p.y - m.y)) / (n.y - m.y) + m.x
          )
            inside = !inside;
        }
        if (inside) return false;
      }
      return true;
    }
    const thick = clamp(scale * 0.024, 2.4, 6);
    paths.forEach((path, j) => {
      const color = j ? "#ff3078" : "#ffd70b";
      const parts = path.map((v) => visible(v.p));
      for (const outer of [true, false]) {
        ctx.beginPath();
        path.forEach(({ p }, i) => {
          if (i && parts[i] && parts[i - 1]) ctx.lineTo(p.x, p.y);
          else ctx.moveTo(p.x, p.y);
        });
        ctx.strokeStyle = outer ? "#081330" : color;
        ctx.lineWidth = thick + (outer ? 2 : 0);
        ctx.stroke();
      }
      for (const i of [0, path.length - 1])
        if (parts[i]) square(path[i].p, thick * 1.9, color);
    });
    const center = paths[0][(paths[0].length - 1) / 2].p;
    if (visible(center)) square(center, thick * 2.2, "#fff");
    // Attach each lead to a visible vertex near the silhouette, ordered by folder row.
    anchors.forEach(([x, y], i) => {
      const side = i < 3 ? -1 : 1,
        row = (i % 3) - 1,
        angle = row * 0.87;
      let best = -Infinity,
        end;
      for (const { p } of points) {
        const value =
          (p.x - ox) * side * cos(angle) +
          (p.y - oy) * sin(angle) +
          p.z * scale * 0.08;
        if (value > best) {
          end = p;
          best = value;
        }
      }
      let tx = end.x,
        ty = end.y;
      const k = x + (tx - x) * 0.43;
      const lead = links[i];
      for (const elem of [lead.line, lead.hit])
        elem.setAttribute("points", [x, y, k, y, tx, ty].join(" "));
      lead.a.setAttribute("transform", "translate(" + x + "," + y + ")");
      lead.b.setAttribute("transform", "translate(" + tx + "," + ty + ")");
    });
  }
  function request() {
    if (!dirty) {
      dirty = true;
      requestAnimationFrame(tick);
    }
  }
  function tick(t) {
    dirty = false;
    if (spin.checked && !document.hidden && width && height) {
      yaw += Math.min(65, Math.max(0, t - last)) * 0.00038;
      request();
    }
    last = t;
    draw();
  }
  svg.innerHTML = colors
    .map(
      (c) =>
        '<g stroke="' +
        c +
        '" fill="' +
        c +
        '"><polyline stroke-width="1.6" fill="none"/><polyline class="target" stroke="transparent" stroke-width="12" fill="none"/><rect x="-4" y="-4" width="8" height="8" stroke="#05091d"/><rect x="-4" y="-4" width="8" height="8" stroke="#05091d"/></g>',
    )
    .join("");
  links = [...svg.children].map((g) => ({
    line: g.children[0],
    hit: g.children[1],
    a: g.children[2],
    b: g.children[3],
  }));
  function magnify(n) {
    zoom = clamp(zoom * n, 0.52, 1.85);
    request();
  }
  function rotate(dx, dy) {
    spin.checked = false;
    yaw += dx;
    pitch = clamp(pitch + dy, -1.45, 1.45);
    request();
  }
  const pointers = new Map();
  function pinch() {
    const [a, b] = [...pointers.values()];
    return hypot(a.x - b.x, a.y - b.y);
  }
  region.onpointerdown = (e) => {
    if (e.button !== 0) return;
    region.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, e);
  };
  region.onlostpointercapture = (e) => pointers.delete(e.pointerId);
  region.onpointermove = (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dist = pointers.size === 2 ? pinch() : 0;
    pointers.set(e.pointerId, e);
    if (dist > 0) magnify(pinch() / dist);
    else rotate((e.x - p.x) * 0.009, (e.y - p.y) * 0.008);
  };
  region.onwheel = (e) => {
    const viewport = region.closest("main");
    if (
      e.ctrlKey ||
      e.metaKey ||
      viewport.scrollHeight > viewport.clientHeight + 1
    )
      return;
    e.preventDefault();
    magnify(Math.exp(-clamp(e.deltaY, -80, 80) * 0.002));
  };
  region.onkeydown = (e) => {
    const keys = {
      ArrowUp: () => rotate(0, 0.12),
      ArrowDown: () => rotate(0, -0.12),
      ArrowLeft: () => rotate(-0.15, 0),
      ArrowRight: () => rotate(0.15, 0),
      "+": () => magnify(1.12),
      "=": () => magnify(1.12),
      "-": () => magnify(0.89),
      0: reset,
    };
    if (keys[e.key]) {
      e.preventDefault();
      keys[e.key]();
    }
  };
  shape.onchange = build;
  spin.onchange = request;
  $("#shrink").onclick = () => magnify(1 / 1.14);
  $("#grow").onclick = () => magnify(1.14);
  $("#reset").onclick = reset;
  new ResizeObserver(resize).observe(region);
  document.addEventListener("visibilitychange", request);
  build();
  resize();
  return {
    reset,
    resize,
    show(index) {
      if (index !== shape.selectedIndex) {
        shape.selectedIndex = index;
        build();
      }
      resize();
    },
  };
}

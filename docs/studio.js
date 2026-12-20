import { Matrix4, Vector3 } from "./assets/three.core.min.js";

// The thumbnails are native Soundings Math renders. Sample the same
// parametric surfaces here so a visitor can turn them without a GPU.
const { sin, cos, exp, hypot, sqrt, PI } = Math,
  tau = 2 * PI;
const amber = [255, 210, 78],
  coral = [255, 73, 117],
  mint = [108, 255, 231],
  white = [240, 250, 255];
const clamp = (x, a, b) => Math.max(a, Math.min(x, b));
function geometry(id) {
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
      line((t) => strip(1.26 * tau * t, 0.78), amber, 2.5, 1400);
      mark(strip(1.26 * tau, 0.78), amber, 7);
      break;
    case "saddle":
      yaw = 0.63;
      pitch = 0.38;
      plot(4.4, (x, y) => (x * x - y * y) / 3, 1 / 3.23);
      for (const sign of [1, -1]) {
        const cross = (t) => {
          const x = 4.4 * (t - 0.5);
          return [sign > 0 ? x : 0, sign < 0 ? x : 0, (sign * x * x) / 3];
        };
        line(cross, sign > 0 ? amber : coral, 2.3);
        for (const t of [0, 1]) mark(cross(t), sign > 0 ? amber : coral, 5);
      }
      mark([0, 0, 0], white, 6);
      break;
    case "waves":
      pitch = 0.54;
      plot(
        5.3,
        (x, y) =>
          (sin(4 * hypot(x - 1.18, y) - tau * 0.42) +
            sin(4 * hypot(x + 1.18, y) - tau * 0.42)) /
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
      for (let i = 0; i < 9; i++) {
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
      const a = 0.65,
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
      const arc = 0.648 * tau;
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
      for (let k = 1; k <= 11; k += 2) {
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
          for (let k = 1; k <= 11; k += 2)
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
      plot(5.2, (x, y) => (sin(2 * x + tau * 0.54) * cos(2 * y)) / 2);
      break;
    case "rings":
      plot(5.2, (x, y) => cos(3 * hypot(x, y)));
      break;
    case "vortex":
      plot(5.2, (x, y) => sin(x * y));
      break;
    case "ridges":
      plot(5.2, (x, y) => cos(2 * x) + sin(2 * y));
      break;
    case "ripple":
      plot(5.2, (x, y) => (sin(2 * x) * cos(2 * y)) / (1 + x * x + y * y));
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
  return ({ vertices, faces, dots, radius }, yaw, pitch) => {
    rgba.fill(0);
    zbuf.fill(-Infinity);
    const scale = (0.47 * h) / radius;
    const matrix = new Matrix4()
      .makeRotationX(pitch - PI / 2)
      .multiply(new Matrix4().makeRotationZ(-yaw));
    for (const { v, point } of vertices) {
      v.copy(point).applyMatrix4(matrix).multiplyScalar(scale);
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

export function mountStudio(page) {
  const canvas = page.querySelector("#surfaceView");
  if (!canvas || canvas.dataset.ready) return;
  canvas.dataset.ready = "true";
  const render = renderer(canvas);
  const buttons = [...page.querySelectorAll("[data-model]")];
  let scene, yaw, pitch, drag, frame;
  const draw = () => {
    frame = 0;
    render(scene, yaw, pitch);
  };
  function reset() {
    yaw = scene.yaw;
    pitch = scene.pitch;
    draw();
  }
  function choose(btn) {
    for (const b of buttons) b.setAttribute("aria-pressed", b === btn);
    page.querySelector("#sceneName").textContent = btn.innerText;
    page.querySelector("#sceneNote").textContent = btn.dataset.description;
    scene = geometry(btn.dataset.model);
    reset();
  }
  for (const btn of buttons)
    btn.onclick = () => {
      choose(btn);
      if (canvas.getBoundingClientRect().top < 32)
        page.querySelector(".modelViewer").scrollIntoView({ block: "center" });
    };
  page.querySelector("#restoreAngle").onclick = reset;
  function turn(dx, dy) {
    yaw -= dx;
    pitch = clamp(pitch + dy, -PI / 2, PI / 2);
    if (!frame) frame = requestAnimationFrame(draw);
  }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0 || drag) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  canvas.onpointermove = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    turn((e.clientX - drag.x) * 0.012, (e.clientY - drag.y) * 0.012);
    drag.x = e.clientX;
    drag.y = e.clientY;
  };
  canvas.onlostpointercapture = () => {
    drag = null;
  };
  canvas.onkeydown = (e) => {
    if (e.key === "Home") reset();
    else if (e.key.startsWith("Arrow"))
      turn(
        ({ ArrowRight: 1, ArrowLeft: -1 }[e.key] || 0) * 0.16,
        ({ ArrowDown: 1, ArrowUp: -1 }[e.key] || 0) * 0.16,
      );
    else return;
    e.preventDefault();
  };
  choose(buttons[0]);
}

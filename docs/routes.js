// Build the routing field once per projection. Edges may leave their own
// medals, but no edge may pass through a caption, even its own caption.
const cell = 7;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function mix(a, b, t) {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

// Each cell can be in the queue more than once. Ignore stale entries on pop.
function push(heap, key, cost) {
  let i = heap.length;
  while (i) {
    const j = (i - 1) >> 1;
    if (heap[j].cost <= cost) break;
    heap[i] = heap[j];
    i = j;
  }
  heap[i] = { key, cost };
}
function pop(heap) {
  const first = heap[0],
    last = heap.pop();
  if (heap.length) {
    let i = 0;
    while (2 * i + 1 < heap.length) {
      let j = 2 * i + 1;
      if (j + 1 < heap.length && heap[j + 1].cost < heap[j].cost) j++;
      if (heap[j].cost >= last.cost) break;
      heap[i] = heap[j];
      i = j;
    }
    heap[i] = last;
  }
  return first.key;
}

export function router(nodes, bounds) {
  const left = bounds.left - 50,
    top = bounds.top - 50;
  const w = Math.ceil((bounds.right - left + 50) / cell),
    h = Math.ceil((bounds.bottom - top + 50) / cell);
  const slot = (x, y) =>
    Math.round((y - top) / cell) * w + Math.round((x - left) / cell);
  const xy = (i) => ({
    x: left + (i % w) * cell,
    y: top + Math.floor(i / w) * cell,
  });
  const wall = new Int32Array(w * h);
  const traffic = new Uint16Array(w * h);
  function block(x0, y0, x1, y1, key) {
    for (let y = Math.ceil((y0 - top) / cell); y <= (y1 - top) / cell; y++)
      for (let x = Math.ceil((x0 - left) / cell); x <= (x1 - left) / cell; x++)
        wall[y * w + x] = key;
  }
  nodes.forEach(
    ({ x, y, radius, half, labelTop, labelBottom, model, up, down }, i) => {
      if (model) {
        block(x - half - 5, y - up - 5, x + half + 5, y + down + 5, i + 1);
        // A stem can meet its model, but can never cut through the controls.
        block(x - half - 6, y + 90, x + half + 6, y + down + 6, -1);
        return;
      }
      block(x - radius, y - radius, x + radius, y + radius, i + 1);
      block(
        x - half - 8,
        y + labelTop - 7,
        x + half + 8,
        y + labelBottom + 8,
        -1,
      );
    },
  );
  block(left, top, left + (w - 1) * cell, top, -1);
  block(
    left,
    top + (h - 1) * cell,
    left + (w - 1) * cell,
    top + (h - 1) * cell,
    -1,
  );
  block(left, top, left, top + (h - 1) * cell, -1);
  block(
    left + (w - 1) * cell,
    top,
    left + (w - 1) * cell,
    top + (h - 1) * cell,
    -1,
  );
  const dirs = [-1, 1, -w, w, -w - 1, -w + 1, w - 1, w + 1];
  const scores = new Float64Array(w * h),
    previous = new Int32Array(w * h),
    visited = new Uint8Array(w * h);
  let origin, end;
  const blocked = (i) => wall[i] !== 0 && wall[i] !== origin && wall[i] !== end;

  // Leave a narrow gap next to occupied tracks. A single crossing is
  // cheaper than travelling on top of another connection.
  function penalty(a, b, limit) {
    const steps = Math.ceil(distance(a, b) / 3);
    let cost = 0,
      last;
    for (let j = 1; j <= steps; j++) {
      const i = slot(
        a.x + ((b.x - a.x) * j) / steps,
        a.y + ((b.y - a.y) * j) / steps,
      );
      if (i === last) continue;
      if (blocked(i)) return Infinity;
      if (!wall[i]) cost += traffic[i];
      if (cost > limit) return cost;
      last = i;
    }
    return cost;
  }

  // Eight-way A* is only needed if a natural 3D arc is obstructed.
  function detour(a, b) {
    const start = slot(a.x, a.y),
      finish = slot(b.x, b.y);
    const gx = finish % w,
      gy = Math.floor(finish / w);
    const queue = [];
    scores.fill(Infinity);
    visited.fill(0);
    scores[start] = 0;
    previous[start] = start;
    push(queue, start, 0);
    while (queue.length) {
      const i = pop(queue);
      if (i === finish) break;
      if (visited[i]) continue;
      visited[i] = 1;
      for (let k = 0; k < 8; k++) {
        const j = i + dirs[k];
        if (visited[j] || blocked(j)) continue;
        if (
          k >= 4 &&
          (blocked(i + Math.sign((j % w) - (i % w))) ||
            blocked(i + (j > i ? w : -w)))
        )
          continue;
        const turn = i !== start && i - previous[i] !== dirs[k] ? 0.7 : 0;
        const score =
          scores[i] +
          (k < 4 ? 1 : Math.SQRT2) +
          turn +
          (wall[j] ? 0 : Math.min(5, traffic[j] * 0.55));
        if (score >= scores[j]) continue;
        scores[j] = score;
        previous[j] = i;
        const dx = Math.abs(gx - (j % w)),
          dy = Math.abs(gy - Math.floor(j / w));
        push(
          queue,
          j,
          score + 1.65 * (Math.max(dx, dy) + 0.4142 * Math.min(dx, dy)),
        );
      }
    }
    if (!isFinite(scores[finish]))
      throw new Error("No free route " + a.id + " to " + b.id);
    const path = [b];
    for (let i = previous[finish]; i !== start; i = previous[i])
      path.push(xy(i));
    path.push(a);
    path.reverse();
    const corners = [a];
    // Remove the stair steps while respecting the occupied channels.
    for (let i = 0; i < path.length - 1; ) {
      let j = path.length - 1;
      while (j > i + 1 && penalty(path[i], path[j], 6) > 6) j--;
      corners.push(path[j]);
      i = j;
    }
    const rounded = [a];
    for (let i = 1; i < corners.length - 1; i++) {
      const p = corners[i],
        prev = corners[i - 1],
        next = corners[i + 1];
      const l = mix(p, prev, Math.min(0.47, 42 / distance(p, prev)));
      const r = mix(p, next, Math.min(0.47, 42 / distance(p, next)));
      const arc = [];
      let clear = true;
      for (let k = 0; k <= 5; k++) {
        const t = k / 5;
        const q = mix(mix(l, p, t), mix(p, r, t), t);
        if (k && penalty(arc[k - 1], q, Infinity) === Infinity) clear = false;
        arc.push(q);
      }
      if (clear) rounded.push(...arc);
      else rounded.push(p);
    }
    return [...rounded, b];
  }
  return function route(a, b, curve) {
    origin = nodes.indexOf(a) + 1;
    end = nodes.indexOf(b) + 1;
    let best = Infinity,
      path;
    for (const bend of [0, 26, -26, 54, -54, 88, -88]) {
      const trial = curve(bend);
      let cost = Math.abs(bend) / 14;
      for (let i = 1; i < trial.length && cost < best; i++)
        cost += penalty(trial[i - 1], trial[i], best - cost);
      if (cost < best) {
        best = cost;
        path = trial;
      }
      if (best <= 2) break;
    }
    if (!path || best > 13) path = detour(a, b);
    let last;
    for (let i = 1; i < path.length; i++) {
      const p = path[i - 1],
        q = path[i],
        steps = Math.ceil(distance(p, q) / 3);
      for (let k = 0; k <= steps; k++) {
        const t = steps ? k / steps : 0,
          j = slot(p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t);
        if (last === j || wall[j]) continue;
        traffic[j] += 4;
        for (const d of dirs) traffic[j + d]++;
        last = j;
      }
    }
    return path;
  };
}

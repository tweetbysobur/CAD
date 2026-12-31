// Draws a scene of solid things with real light and shadow, printed in a few colours.
// node scene.mjs scene.json out.webp [preview.jpg] [--draft]
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { cpus } from "node:os";
import { fileURLToPath } from "node:url";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";

// Things that are hard to get right from boxes, already in true proportions, in metres. Colours: colour, trim, dark, glass, wood, accent.
const box = (size, at, colour, more) => ({ shape: "box", size, at, ...(colour && { colour }), ...more }), rod = (r, h, at, colour, more) => ({ shape: "cylinder", r, h, at, ...(colour && { colour }), ...more });
const READY = {
  shop(t) {
    const [w, h, d] = t.size ?? [7, 4.6, 5], f = d / 2, door = w * 0.5 - 1.25, win = w - 3.3, x = -w / 2 + 0.5 + win / 2, wall = t.wall ?? "bricks";
    return [
      box([w, h, d], [0, 0, 0], t.colour, wall === "plain" ? {} : { pattern: { type: wall, size: wall === "bricks" ? 0.22 : 0.3, colour: t.line ?? t.dark } }),
      box([w + 0.16, 0.35, d + 0.16], [0, 0, 0], t.dark), box([w + 0.5, 0.28, d + 0.5], [0, h, 0], t.trim), box([w + 0.24, 0.3, d + 0.24], [0, h + 0.28, 0], t.trim),
      box([win + 0.3, 2.3, 0.16], [x, 0.7, f], t.trim), box([win, 2, 0.2], [x, 0.85, f + 0.01], t.glass), box([win + 0.5, 0.14, 0.45], [x, 0.6, f + 0.1], t.trim),
      ...[1, 2].map((n) => box([0.09, 2, 0.26], [x - win / 2 + (win * n) / 3, 0.85, f + 0.02], t.trim)),
      box([1.5, 2.75, 0.18], [door, 0.1, f], t.trim), box([1.16, 2.5, 0.24], [door, 0.12, f + 0.01], t.accent === t.colour ? t.dark : t.accent), box([0.8, 1.3, 0.28], [door, 1.05, f + 0.02], t.glass), { shape: "ball", r: 0.07, at: [door - 0.44, 1.2, f + 0.22], colour: t.trim },
      box([1.9, 0.16, 0.8], [door, 0, f + 0.4], t.trim),
      { shape: "wedge", size: [w - 0.2, 0.75, 1.5], at: [0, 3.05, f + 0.75], colour: t.trim, pattern: { type: "stripes", size: 0.7, colour: t.stripe ?? t.colour } },
      box([w - 0.2, 0.26, 0.07], [0, 2.8, f + 1.47], t.trim, { pattern: { type: "stripes", size: 0.7, colour: t.stripe ?? t.colour } }),
      box([w * 0.62, 0.5, 0.12], [0, h - 0.6, f + 0.06], t.trim), box([w * 0.62 - 0.14, 0.36, 0.16], [0, h - 0.53, f + 0.06], t.accent === t.colour ? t.dark : t.accent), ...[-1, 0, 1].map((k) => ({ shape: "ball", r: 0.09, at: [k * w * 0.16, h - 0.44, f + 0.14], colour: t.trim })),
    ];
  },
  house(t) {
    const [w, h, d] = t.size ?? [5, 6, 5], f = d / 2, floors = Math.max(1, Math.round(h / 2.8)), cols = Math.max(2, Math.round(w / 1.8)), out = [box([w, h, d], [0, 0, 0], t.colour), box([w + 0.3, 0.2, d + 0.3], [0, h, 0], t.trim), { shape: "roof", size: [w + 0.5, w * 0.36, d + 0.5], at: [0, h + 0.2, 0], colour: t.roof ?? t.dark }, box([0.6, 1.5, 0.6], [w * 0.28, h + 0.5, -d * 0.2], t.colour)];
    for (let y = 0; y < floors; y++) for (let c = 0; c < cols; c++) {
      const at = [-w / 2 + (w * (c + 0.5)) / cols, 0.9 + y * 2.8, f];
      if (y === 0 && c === 0) out.push(box([1.15, 2.3, 0.16], [at[0], 0, f], t.trim), box([0.9, 2.1, 0.22], [at[0], 0, f], t.dark));
      else out.push(box([1.05, 1.45, 0.14], at, t.trim), box([0.84, 1.24, 0.2], [at[0], at[1] + 0.1, f], t.glass, { glow: Boolean(t.lit) }), box([0.06, 1.24, 0.26], [at[0], at[1] + 0.1, f], t.trim), box([1.25, 0.1, 0.35], [at[0], at[1] - 0.08, f + 0.08], t.trim));
    }
    return out;
  },
  barberchair: (t) => [
    rod(0.4, 0.07, [0, 0, 0], t.dark), rod(0.3, 0.07, [0, 0.07, 0], t.trim), rod(0.085, 0.42, [0, 0.12, 0], t.trim), rod(0.15, 0.08, [0, 0.46, 0], t.dark),
    box([0.62, 0.08, 0.6], [0, 0.52, 0.02], t.dark), { shape: "ball", size: [0.68, 0.2, 0.68], at: [0, 0.56, 0.03] }, box([0.6, 0.12, 0.6], [0, 0.6, 0.02]),
    { at: [0, 0.68, -0.27], tilt: -14, parts: [{ shape: "poly", depth: 0.13, points: [[-0.27, 0], [0.27, 0], [0.31, 0.3], [0.29, 0.62], [0.2, 0.7], [-0.2, 0.7], [-0.29, 0.62], [-0.31, 0.3]] }, ...[0.18, 0.36, 0.54].map((y) => box([0.54, 0.018, 0.145], [0, y, 0], t.dark)), rod(0.02, 0.2, [-0.07, 0.66, 0], t.trim), rod(0.02, 0.2, [0.07, 0.66, 0], t.trim), { shape: "ball", size: [0.36, 0.19, 0.17], at: [0, 0.8, 0.01] }] },
    ...[-1, 1].flatMap((k) => [{ shape: "tube", r: 0.028, colour: t.trim, points: [[k * 0.35, 0.62, 0.22], [k * 0.38, 0.88, 0.24], [k * 0.38, 0.9, -0.2], [k * 0.34, 0.7, -0.26]] }, box([0.11, 0.07, 0.42], [k * 0.38, 0.9, 0.04], t.dark)]),
    { shape: "tube", r: 0.026, colour: t.trim, points: [[-0.17, 0.55, 0.3], [-0.17, 0.26, 0.56], [0.17, 0.26, 0.56], [0.17, 0.55, 0.3]] }, { at: [0, 0.2, 0.62], tilt: 18, parts: [box([0.46, 0.04, 0.24], [0, 0, 0], t.trim), box([0.4, 0.05, 0.03], [0, 0.01, 0], t.dark)] },
    { shape: "tube", r: 0.018, colour: t.trim, points: [[0.1, 0.4, 0], [0.42, 0.44, 0.1], [0.5, 0.52, 0.12]] }, { shape: "ball", r: 0.04, at: [0.5, 0.49, 0.12], colour: t.dark },
  ],
  barberpole: (t) => [rod(0.24, 0.12, [0, 0, 0], t.dark), rod(0.055, 0.75, [0, 0.12, 0], t.dark), rod(0.21, 0.1, [0, 0.85, 0], t.dark), rod(0.24, 0.07, [0, 0.95, 0], t.trim), rod(0.165, 1.15, [0, 1.02, 0], t.trim, { pattern: { type: "stripes", twist: 0.8, count: 1, size: 0.44, colour: t.colour } }), rod(0.24, 0.07, [0, 2.17, 0], t.trim), rod(0.21, 0.1, [0, 2.24, 0], t.dark), { shape: "ball", r: 0.19, at: [0, 2.32, 0], colour: t.trim }],
  bench(t) { const w = t.size?.[0] ?? 1.7; return [...[0, 1, 2].map((i) => box([w, 0.05, 0.13], [0, 0.43, -0.16 + i * 0.16], t.wood)), ...[0, 1].map((i) => box([w, 0.13, 0.05], [0, 0.6 + i * 0.18, -0.27 - i * 0.03], t.wood)), ...[-1, 1].flatMap((k) => [{ shape: "tube", r: 0.03, colour: t.dark, points: [[k * w * 0.38, 0, 0.18], [k * w * 0.38, 0.42, 0.16], [k * w * 0.38, 0.42, -0.24], [k * w * 0.38, 0.95, -0.33]] }, { shape: "tube", r: 0.03, colour: t.dark, points: [[k * w * 0.38, 0.42, -0.22], [k * w * 0.38, 0, -0.3]] }])]; },
  lamp(t) { const h = t.h ?? 3.8; return [rod(0.17, 0.3, [0, 0, 0], t.dark), rod(0.06, h - 0.9, [0, 0.3, 0], t.dark), rod(0.13, 0.06, [0, h - 0.62, 0], t.dark), { shape: "cylinder", r: 0.13, top: 0.21, h: 0.46, at: [0, h - 0.56, 0], colour: t.colour, glow: true }, { shape: "cone", r: 0.29, h: 0.24, at: [0, h - 0.1, 0], colour: t.dark }, { shape: "ball", r: 0.05, at: [0, h + 0.12, 0], colour: t.dark }]; },
  plant: (t) => [{ shape: "cylinder", r: 0.17, top: 0.24, h: 0.42, at: [0, 0, 0], colour: t.pot ?? t.trim }, { shape: "cylinder", r: 0.26, h: 0.07, at: [0, 0.4, 0], colour: t.pot ?? t.trim }, ...Array.from({ length: 11 }, (_, i) => { const a = i * 2.4, l = 0.24 + (i % 4) * 0.07, u = 0.72 + (i % 5) * 0.14; return { shape: "tube", r: 0.05, end: 0.008, points: [[0, 0.44, 0], [Math.cos(a) * l * 0.5, u, Math.sin(a) * l * 0.5], [Math.cos(a) * l * 1.35, u + 0.08, Math.sin(a) * l * 1.35]] }; })],
  table(t) { const [w, h, d] = t.size ?? [1.4, 0.76, 0.8]; return [box([w, 0.06, d], [0, h - 0.06, 0]), box([w * 0.88, 0.09, d * 0.82], [0, h - 0.15, 0], t.wood), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => rod(0.035, h - 0.06, [x * w * 0.42, 0, z * d * 0.38], t.dark)))]; },
  counter(t) { const [w, h, d] = t.size ?? [2.6, 1.05, 0.8]; return [box([w, h - 0.08, d], [0, 0, 0], t.colour, { pattern: { type: "planks", size: 0.24, colour: t.line ?? t.dark } }), box([w + 0.16, 0.08, d + 0.16], [0, h - 0.08, 0], t.trim), box([w + 0.04, 0.12, d + 0.04], [0, 0, 0], t.dark)]; },
  stall(t) { const w = t.size?.[0] ?? 2.8; return [...READY.counter({ ...t, size: [w, 1, 0.9], colour: t.wood }), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => rod(0.04, 2.5, [x * (w / 2 - 0.05), 0, z * 0.5], t.dark))), { shape: "roof", size: [1.7, 0.6, w + 0.5], turn: 90, at: [0, 2.45, 0], colour: t.trim, pattern: { type: "stripes", size: 0.4, colour: t.colour } }]; },
  boat: (t) => [{ shape: "poly", depth: 1.3, points: [[-2.3, 0.95], [-1.75, 0.05], [1.5, 0.05], [2.5, 1.1], [1.6, 0.85], [-1.6, 0.8]] }, box([3.1, 0.08, 1.4], [-0.1, 0.78, 0], t.wood), rod(0.06, 3.9, [0.2, 0.8, 0], t.dark), { shape: "poly", depth: 0.05, at: [0.33, 1.25, 0], points: [[0, 0], [1.75, 0.15], [0, 3.1]], colour: t.trim }, { shape: "poly", depth: 0.05, at: [0.08, 1.15, 0], points: [[0, 0], [0, 3.2], [-1.95, 0.1]], colour: t.trim }],
  sign: (t) => [rod(0.05, 2.2, [-0.55, 0, 0], t.dark), rod(0.05, 2.2, [0.55, 0, 0], t.dark), box([1.5, 0.85, 0.1], [0, 1.25, 0.02], t.trim), box([1.36, 0.71, 0.13], [0, 1.32, 0.02])],
  bike: (t) => [-0.52, 0.52].flatMap((x) => [{ shape: "ring", r: 0.34, thick: 0.028, at: [x, 0, 0], colour: t.dark }, { shape: "ball", r: 0.045, at: [x, 0.295, 0], colour: t.trim }]).concat([[[-0.52, 0.34, 0], [-0.17, 0.75, 0], [0.38, 0.77, 0], [-0.08, 0.32, 0], [-0.52, 0.34, 0]], [[-0.08, 0.32, 0], [-0.2, 0.87, 0]], [[0.52, 0.34, 0], [0.36, 0.95, 0], [0.5, 1, 0]]].map((points) => ({ shape: "tube", r: 0.026, points })), [{ shape: "ball", size: [0.28, 0.08, 0.15], at: [-0.21, 0.85, 0], colour: t.dark }]),
  shelf(t) { const [w, h] = t.size ?? [1.6, 1.9]; return [box([w, h, 0.05], [0, 0, -0.16], t.wood), ...[-1, 1].map((k) => box([0.06, h, 0.36], [(k * w) / 2, 0, 0], t.wood)), ...[0, 1, 2, 3].flatMap((n) => [box([w, 0.05, 0.36], [0, (n * (h - 0.05)) / 3, 0], t.wood), ...(n === 3 ? [] : Array.from({ length: 7 }, (_, i) => box([w * 0.09, h * (0.17 + ((i * 5 + n * 3) % 4) * 0.025), 0.22], [-w * 0.39 + i * w * 0.13, (n * (h - 0.05)) / 3 + 0.05, 0.02], [t.colour, t.trim, t.accent, t.dark][(i + n) % 4])))])]; },
};

const { min, max, abs, sqrt, sin, cos, tan, atan2, floor, hypot, PI } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const hex = (h) => { const s = h.replace("#", ""); const f = s.length === 3 ? [...s].map((c) => c + c).join("") : s; return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16)); };
const fail = (text) => { throw new Error(text); };

// Rotation about y (turn), then x (tilt), then z (lean). Rows are the local axes seen from outside.
const spin = (turn = 0, tilt = 0, lean = 0) => {
  const [a, b, c] = [turn, tilt, lean].map((d) => (d * PI) / 180);
  const Y = [[cos(a), 0, sin(a)], [0, 1, 0], [-sin(a), 0, cos(a)]], X = [[1, 0, 0], [0, cos(b), -sin(b)], [0, sin(b), cos(b)]], Z = [[cos(c), -sin(c), 0], [sin(c), cos(c), 0], [0, 0, 1]];
  const mul = (m, n) => m.map((r) => [0, 1, 2].map((j) => r[0] * n[0][j] + r[1] * n[1][j] + r[2] * n[2][j]));
  return mul(Y, mul(X, Z));
};
const mat = (m, n) => m.map((r) => [0, 1, 2].map((j) => r[0] * n[0][j] + r[1] * n[1][j] + r[2] * n[2][j]));
const out = (m, v) => m.map((r) => dot(r, v));
const into = (m, v) => [0, 1, 2].map((j) => m[0][j] * v[0] + m[1][j] * v[1] + m[2][j] * v[2]);

/* Solids. Each gives its hit in local space as [distance, nx, ny, nz], or nothing. */
const planes = (list) => (o, d) => {
  let a = -1e9, b = 1e9, n = null;
  for (const p of list) {
    const k = p[3] - (p[0] * o[0] + p[1] * o[1] + p[2] * o[2]), s = p[0] * d[0] + p[1] * d[1] + p[2] * d[2];
    if (abs(s) < 1e-9) { if (k < 0) return; continue; }
    const t = k / s;
    if (s < 0) { if (t > a) { a = t; n = p; } } else if (t < b) b = t;
    if (a > b) return;
  }
  return a > 1e-4 && n ? [a, n[0], n[1], n[2]] : undefined;
};
const frustum = (r0, r1, h) => {
  const k = (r1 - r0) / h;
  return (o, d) => {
    let best;
    const keep = (t, x, y, z) => { if (t > 1e-4 && (!best || t < best[0])) best = [t, x, y, z]; };
    const ro = r0 + k * o[1], rd = k * d[1], a = d[0] ** 2 + d[2] ** 2 - rd * rd, b = o[0] * d[0] + o[2] * d[2] - ro * rd, c = o[0] ** 2 + o[2] ** 2 - ro * ro;
    const q = b * b - a * c;
    if (abs(a) > 1e-12 && q >= 0) for (const s of [-1, 1]) {
      const t = (-b + s * sqrt(q)) / a, y = o[1] + t * d[1];
      if (y >= 0 && y <= h && r0 + k * y >= 0) { const x = o[0] + t * d[0], z = o[2] + t * d[2], l = hypot(x, z) || 1, m = sqrt(1 + k * k); keep(t, x / l / m, -k / m, z / l / m); }
    }
    if (abs(d[1]) > 1e-9) for (const [y, r, n] of [[0, r0, -1], [h, r1, 1]]) { const t = (y - o[1]) / d[1]; if (r > 0 && (o[0] + t * d[0]) ** 2 + (o[2] + t * d[2]) ** 2 <= r * r) keep(t, 0, n, 0); }
    return best;
  };
};
const ball = (a, b, c) => (o, d) => {
  const p = [o[0] / a, o[1] / b, o[2] / c], v = [d[0] / a, d[1] / b, d[2] / c], A = dot(v, v), B = dot(p, v), q = B * B - A * (dot(p, p) - 1);
  if (q < 0) return;
  let t = (-B - sqrt(q)) / A; if (t < 1e-4) t = (-B + sqrt(q)) / A; if (t < 1e-4) return;
  const n = unit([(p[0] + t * v[0]) / a, (p[1] + t * v[1]) / b, (p[2] + t * v[2]) / c]);
  return [t, ...n];
};
const cutout = (points, depth) => {
  const n = points.length, z1 = depth / 2;
  let area = 0; points.forEach((p, i) => { const q = points[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; });
  const pts = area < 0 ? [...points].reverse() : points;
  const inside = (x, y) => { let c = false; for (let i = 0, j = n - 1; i < n; j = i++) { const [a, b] = pts[i], [e, f] = pts[j]; if (b > y !== f > y && x < ((e - a) * (y - b)) / (f - b) + a) c = !c; } return c; };
  return (o, d) => {
    let best;
    const keep = (t, x, y, z) => { if (t > 1e-4 && (!best || t < best[0])) best = [t, x, y, z]; };
    if (abs(d[2]) > 1e-9) for (const s of [-1, 1]) { const t = (s * z1 - o[2]) / d[2]; if (t > 1e-4 && inside(o[0] + t * d[0], o[1] + t * d[1])) keep(t, 0, 0, s); }
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n], ex = b[0] - a[0], ey = b[1] - a[1], q = d[0] * ey - d[1] * ex;
      if (abs(q) < 1e-9) continue;
      const wx = a[0] - o[0], wy = a[1] - o[1], t = (wx * ey - wy * ex) / q, u = (wx * d[1] - wy * d[0]) / q;
      if (u >= 0 && u <= 1 && abs(o[2] + t * d[2]) <= z1) { const l = hypot(ex, ey) || 1; keep(t, ey / l, -ex / l, 0); }
    }
    return best;
  };
};
const arc = (cx, cy, r, from, to, steps) => Array.from({ length: steps + 1 }, (_, i) => { const a = from + ((to - from) * i) / steps; return [cx + r * cos(a), cy + r * sin(a)]; });

function build(scene) {
  const paper = hex(scene.colours.paper ?? "#ffffff"), ink = hex(scene.colours.ink ?? "#111111"), names = Object.keys(scene.colours);
  const colour = (name, where) => { if (!name) fail(`${where} needs a colour. Colours: ${names.join(", ")}`); return scene.colours[name] ? hex(scene.colours[name]) : /^#[0-9a-f]{3,6}$/i.test(name) ? hex(name) : fail(`${where} has the colour "${name}", which is not in colours: ${names.join(", ")}`); };
  const solids = [];
  let object = 0;
  const add = (thing, at, rot, s, where, own) => {
    const nums = (v, n, d) => (Array.isArray(v) ? v : v === undefined ? d : Array(n).fill(v)).map(Number);
    const pos = nums(thing.at, 3, [0, 0, 0]); while (pos.length < 3) pos.push(0);
    const m = mat(rot, spin(thing.turn, thing.tilt, thing.lean)), p = out(rot, pos.map((v) => v * s)).map((v, i) => v + at[i]);
    if (thing.repeat) {
      const { count = 1, step = [1, 0, 0] } = thing.repeat, { repeat: _, ...one } = thing;
      for (let i = 0; i < min(count, 60); i++) add({ ...one, at: pos.map((v, k) => v + (step[k] ?? 0) * i) }, at, rot, s, where, own);
      return;
    }
    const id = own ?? ++object;
    if (thing.parts) { const k = s * (thing.scale ?? 1); thing.parts.forEach((t, i) => add({ colour: thing.colour, ...t }, p, m, k, `${where}.parts[${i}]`, undefined)); return; }
    const put = (hit, radius, middle, more = {}) => {
      const c = colour(more.colour ?? thing.colour, where);
      const pattern = more.pattern ?? thing.pattern;
      solids.push({ hit, m, p, id: more.id ?? id, r: radius, c: out(m, middle).map((v, i) => v + p[i]), colour: c, flat: Boolean(more.glow ?? thing.glow), pattern: pattern && { ...pattern, rgb: colour(pattern.colour ?? "ink", `${where}.pattern`), size: (pattern.size ?? 0.5) * s }, s });
    };
    const size = nums(thing.size, 3, [1, 1, 1]).map((v) => v * s), [w, h, d] = [size[0], size[1] ?? size[0], size[2] ?? size[0]];
    const R = hypot(w, h, d) / 2, mid = [0, h / 2, 0];
    const r = (thing.r ?? (thing.size ? w / s / 2 : 0.5)) * s, tall = (thing.h ?? h / s) * s;
    const child = (t) => add({ ...t }, p, m, s, where, id);
    switch (thing.shape) {
      case "box": return put(planes([[1, 0, 0, w / 2], [-1, 0, 0, w / 2], [0, 1, 0, h], [0, -1, 0, 0], [0, 0, 1, d / 2], [0, 0, -1, d / 2]]), R, mid);
      case "roof": { const l = hypot(h, w / 2), a = h / l, b = w / 2 / l; return put(planes([[a, b, 0, (a * w) / 2], [-a, b, 0, (a * w) / 2], [0, -1, 0, 0], [0, 0, 1, d / 2], [0, 0, -1, d / 2]]), R, mid); }
      case "wedge": { const l = hypot(h, d), a = d / l, b = h / l; return put(planes([[1, 0, 0, w / 2], [-1, 0, 0, w / 2], [0, -1, 0, 0], [0, 0, -1, d / 2], [0, a, b, (b * d) / 2]]), R, mid); }
      case "pyramid": { const l = hypot(h, w / 2), a = h / l, b = w / 2 / l, k = hypot(h, d / 2), e = h / k, f = d / 2 / k; return put(planes([[a, b, 0, (a * w) / 2], [-a, b, 0, (a * w) / 2], [0, f, e, (e * d) / 2], [0, f, -e, (e * d) / 2], [0, -1, 0, 0]]), R, mid); }
      case "cylinder": case "cone": { const top = thing.shape === "cone" ? (thing.top ?? 0) * s : (thing.top ?? r / s) * s; return put(frustum(r, top, tall), hypot(max(r, top), tall / 2), [0, tall / 2, 0]); }
      case "ball": { const [a, b, c] = thing.size ? [w / 2, h / 2, d / 2] : [r, r, r]; const hit = ball(a, b, c); return put((o, v) => hit([o[0], o[1] - b, o[2]], v), max(a, b, c), [0, b, 0]); }
      case "arch": { const k = w / 2, up = max(0, h - k); return put(cutout([[-k, 0], [k, 0], ...arc(0, up, k, 0, PI, 14)], d), R, mid); }
      case "disc": { const hit = cutout(arc(0, r, r, 0, 2 * PI * 0.97, 32), d * (thing.size ? 1 : 0.2)); return put(hit, r * 1.5, [0, r, 0]); }
      case "poly": { if (!(thing.points?.length > 2)) fail(`${where} (poly) needs points: [[x,y],...]`); const q = thing.points.map((v) => [v[0] * s, v[1] * s]), z = (thing.depth ?? 0.2) * s, xs = q.map((v) => v[0]), ys = q.map((v) => v[1]), c = [(min(...xs) + max(...xs)) / 2, (min(...ys) + max(...ys)) / 2, 0]; return put(cutout(q, z), hypot(max(...xs) - min(...xs), max(...ys) - min(...ys), z) / 2, c); }
      case "turned": { if (!(thing.profile?.length > 1)) fail(`${where} (turned) needs profile: [[radius,height],...] from the bottom up`); thing.profile.slice(1).forEach((b, i) => { const a = thing.profile[i], len = (b[1] - a[1]) * s; if (len <= 1e-6) return; const f = frustum(a[0] * s, b[0] * s, len), y = a[1] * s; put((o, v) => f([o[0], o[1] - y, o[2]], v), hypot(max(a[0], b[0]) * s, len / 2), [0, y + len / 2, 0]); }); return; }
      case "tube": {
        if (!(thing.points?.length > 1)) fail(`${where} (tube) needs points: [[x,y,z],...]`);
        const q = thing.points.map((v) => [v[0] * s, v[1] * s, (v[2] ?? 0) * s]), n = q.length, rad = (i) => ((thing.r ?? 0.1) + ((thing.end ?? thing.r ?? 0.1) - (thing.r ?? 0.1)) * (i / (n - 1))) * s;
        q.forEach((a, i) => {
          const g = ball(rad(i), rad(i), rad(i)); put((o, v) => g(sub(o, a), v), rad(i), a);
          if (i === n - 1) return;
          const b = q[i + 1], y = unit(sub(b, a)), x = unit(cross(abs(y[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], y)), z = cross(x, y), len = hypot(...sub(b, a)), f = frustum(rad(i), rad(i + 1), len);
          put((o, v) => { const e = sub(o, a), t = f([dot(e, x), dot(e, y), dot(e, z)], [dot(v, x), dot(v, y), dot(v, z)]); return t && [t[0], x[0] * t[1] + y[0] * t[2] + z[0] * t[3], x[1] * t[1] + y[1] * t[2] + z[1] * t[3], x[2] * t[1] + y[2] * t[2] + z[2] * t[3]]; }, len / 2 + rad(i), a.map((k, j) => (k + b[j]) / 2));
        });
        return;
      }
      case "ring": { const n = 28, big = r / s, thin = thing.thick ?? big * 0.2; return child({ shape: "tube", colour: thing.colour, r: thin, points: Array.from({ length: n + 1 }, (_, i) => [big * cos((2 * PI * i) / n), big + big * sin((2 * PI * i) / n), 0]) }); }
      case "tree": {
        const H = tall / s, trunk = thing.trunk ?? "ink", kind = thing.kind ?? "round";
        child({ shape: "cylinder", colour: trunk, r: H * 0.03, h: H * 0.45 });
        if (kind === "tall") child({ shape: "ball", colour: thing.colour, at: [0, H * 0.08, 0], size: [H * 0.26, H * 0.92, H * 0.26] });
        else if (kind === "pine") [[0.24, 0.16, 0.44], [0.19, 0.4, 0.36], [0.13, 0.62, 0.38]].forEach(([a, y, l]) => child({ shape: "cone", colour: thing.colour, at: [0, H * y, 0], r: H * a, h: H * l }));
        else if (kind === "palm") for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI, L = H * 0.36; child({ shape: "tube", colour: thing.colour, r: H * 0.022, end: H * 0.004, points: [0, 0.35, 0.7, 1].map((t) => [cos(a) * L * t, H * 0.97 + H * (0.1 * t - 0.26 * t * t), sin(a) * L * t]) }); }
        else [[0, 0.36, 0, 0.5], [-0.17, 0.3, 0.05, 0.34], [0.18, 0.33, 0.04, 0.36], [0.03, 0.6, 0.02, 0.36]].forEach(([x, y, z, k]) => child({ shape: "ball", colour: thing.colour, at: [H * x, H * y, H * z], size: H * k }));
        if (kind === "palm") child({ shape: "cylinder", colour: trunk, r: H * 0.035, top: H * 0.022, h: H * 0.97 });
        return;
      }
      case "person": {
        const H = tall / s, sit = thing.pose === "sit", skin = thing.skin ?? "ink", hair = thing.hair ?? "ink", coat = thing.colour, legs = thing.legs ?? "ink", hip = H * 0.5, reach = thing.pose === "reach";
        const limb = (c, k, ...pts) => child({ shape: "tube", colour: c, r: H * k, points: pts.map((q) => q.map((v) => v * H)) });
        for (const x of [-0.055, 0.055]) { sit ? limb(legs, 0.04, [x, 0.29, 0], [x, 0.29, 0.22], [x, 0.03, 0.24]) : limb(legs, 0.04, [x, 0.5, 0], [x * 1.25, 0.03, 0]); child({ shape: "ball", colour: "ink", at: [x * 1.25 * H, 0, (sit ? 0.28 : 0.03) * H], size: [H * 0.075, H * 0.055, H * 0.15] }); }
        const y0 = sit ? 0.27 : 0.46;
        child({ shape: "turned", colour: coat, profile: [[0.1, y0], [0.115, y0 + 0.05], [0.095, y0 + 0.16], [0.12, y0 + 0.28], [0.1, y0 + 0.33], [0.035, y0 + 0.36]].map((q) => q.map((v) => v * H)) });
        limb(skin, 0.028, [0, y0 + 0.34, 0], [0, y0 + 0.4, 0]);
        child({ shape: "ball", colour: skin, at: [0, (y0 + 0.38) * H, 0.005 * H], size: [H * 0.115, H * 0.145, H * 0.125] });
        child({ shape: "ball", colour: hair, at: [0, (y0 + 0.425) * H, -0.014 * H], size: [H * 0.13, H * 0.115, H * 0.13] });
        limb(coat, 0.032, [-0.115, y0 + 0.29, 0], [-0.16, y0 + 0.15, 0.02], [-0.12, y0 + 0.05, 0.1]);
        reach ? limb(coat, 0.032, [0.115, y0 + 0.29, 0], [0.2, y0 + 0.24, 0.09], [0.3, y0 + 0.33, 0.14]) : limb(coat, 0.032, [0.115, y0 + 0.29, 0], [0.16, y0 + 0.15, 0.02], [0.12, y0 + 0.05, 0.1]);
        child({ shape: "ball", colour: skin, at: (reach ? [0.31, y0 + 0.31, 0.15] : [0.12, y0 + 0.02, 0.12]).map((v) => v * H), size: H * 0.055 });
        child({ shape: "ball", colour: skin, at: [-0.12, y0 + 0.02, 0.12].map((v) => v * H), size: H * 0.055 });
        return;
      }
      case "shop": case "house": case "barberchair": case "barberpole": case "bench": case "lamp": case "plant": case "table": case "counter": case "stall": case "boat": case "sign": case "bike": case "shelf":
        return READY[thing.shape]({ trim: "paper", dark: "ink", glass: "ink", wood: thing.colour, accent: thing.colour, ...thing }).forEach((t, i) => add({ colour: thing.colour, ...t }, p, m, s * (thing.scale ?? 1), `${where}.${thing.shape}[${i}]`));
      default: fail(`${where} has the shape "${thing.shape}". Shapes: box, roof, wedge, pyramid, cylinder, cone, ball, arch, disc, poly, turned, tube, ring, tree, person, ${Object.keys(READY).join(", ")}, or a group with parts`);
    }
  };
  const top = scene.things ?? [];
  top.forEach((t, i) => add(t, [0, 0, 0], spin(), 1, `things[${i}]${t.name ? ` ${t.name}` : ""}`));
  if (solids.length > 4000) fail(`The scene has ${solids.length} solids. Keep it under 4000.`);
  return { solids, paper, ink, colour };
}

const seeded = (x, y) => { const v = sin(x * 127.1 + y * 311.7) * 43758.5453; return v - floor(v); };
const noise = (x, y) => { const i = floor(x), j = floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (seeded(i, j) * (1 - u) + seeded(i + 1, j) * u) * (1 - v) + (seeded(i, j + 1) * (1 - u) + seeded(i + 1, j + 1) * u) * v; };
const cloud = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1, y * 2.1) * 0.28 + noise(x * 4.3, y * 4.3) * 0.17;

/** One strip of the picture, drawn at twice its size and then brought down, so edges are clean. */
function strip(scene, W, H, y0, y1) {
  const { solids, paper, ink, colour } = build(scene), S = 2, unitPx = (W / 1600) * S, w = W * S, top = y0 * S, rows = (y1 - y0) * S;
  const cam = { eye: [0, 3, 18], look: [0, 3.2, 0], lens: 40, ...scene.camera }, f = unit(sub(cam.look, cam.eye)), right = unit(cross(f, [0, 1, 0])), up = cross(right, f);
  const zoom = tan((cam.lens * PI) / 360) * 2, aspect = H / W, shift = cam.shift ?? 0;
  const light = unit(scene.light ?? [-0.6, 0.75, 0.55]), style = scene.style ?? "dots", outline = scene.outline ?? 1.6;
  const ground = scene.ground === false ? null : { colour: "paper", ...scene.ground }, gc = ground && colour(ground.colour, "ground");
  const gp = ground?.pattern && { ...ground.pattern, rgb: colour(ground.pattern.colour ?? "ink", "ground.pattern"), size: ground.pattern.size ?? 1 };
  const paths = (ground?.paths ?? []).map((q, i) => ({ ...q, rgb: colour(q.colour, `ground.paths[${i}]`), half: (q.width ?? 2) / 2 }));
  const sky = { colour: "paper", clouds: 0.5, ...scene.sky }, sc = colour(sky.colour, "sky"), cc = colour(sky.cloud ?? "paper", "sky.cloud");
  const sun = sky.sun && { size: 5, at: [20, 20], colour: "paper", ...sky.sun }, sunRgb = sun && colour(sun.colour, "sky.sun");
  const hills = (scene.hills ?? []).map((h, i) => ({ height: 5, rough: 1, ...h, rgb: colour(h.colour, `hills[${i}]`), n: i }));

  // Shadows: everything is sorted into squares as the light sees it.
  const lx = unit(cross(abs(light[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], light)), ly = cross(light, lx);
  const cells = new Map(), cell = 1.5;
  solids.forEach((q, i) => { const a = dot(q.c, lx), b = dot(q.c, ly); for (let x = floor((a - q.r) / cell); x <= floor((a + q.r) / cell); x++) for (let y = floor((b - q.r) / cell); y <= floor((b + q.r) / cell); y++) { const k = x * 100003 + y; (cells.get(k) ?? cells.set(k, []).get(k)).push(i); } });
  const test = (q, o, d, far) => {
    const e = sub(q.c, o), b = dot(e, d), c = dot(e, e) - q.r * q.r;
    if (b * b < c || (b < 0 && c > 0)) return;
    const h = q.hit(into(q.m, sub(o, q.p)), into(q.m, d));
    return h && h[0] < far ? h : undefined;
  };
  const shaded = (p, n) => { const o = p.map((v, i) => v + n[i] * 0.01), list = cells.get(floor(dot(o, lx) / cell) * 100003 + floor(dot(o, ly) / cell)); if (list) for (const i of list) if (!solids[i].flat && test(solids[i], o, light, 1e9)) return true; return false; };

  const rgb = new Float32Array(w * rows * 3), ids = new Int32Array(w * rows), depth = new Float32Array(w * rows), norm = new Float32Array(w * rows * 3);
  const project = (c) => { const e = sub(c, cam.eye), z = dot(e, f); return [((dot(e, right) / z / zoom) + 0.5) * w, (0.5 * aspect + shift - dot(e, up) / z / zoom) * w, z]; };
  const T = 24, columns = Math.ceil(w / T), tiles = Array.from({ length: columns * Math.ceil(rows / T) }, () => []);
  solids.forEach((q, i) => {
    const [x, y, z] = project(q.c); if (z < -q.r) return;
    const k = z > q.r * 1.05 ? (q.r / sqrt(z * z - q.r * q.r) / zoom) * w * 1.25 : 1e9;
    for (let ty = max(0, floor((y - k - top) / T)); ty <= min(Math.ceil(rows / T) - 1, floor((y + k - top) / T)); ty++) for (let tx = max(0, floor((x - k) / T)); tx <= min(columns - 1, floor((x + k) / T)); tx++) tiles[ty * columns + tx].push(i);
  });
  const angle = 0.5, ca = cos(angle), sa = sin(angle), pitch = (scene.dot ?? 5) * unitPx;
  // The screen that turns a shade into print. 0 to 1.
  const screen = (x, y) => {
    if (style === "dots") { const a = ((x * ca + y * sa) / pitch) * PI, b = ((-x * sa + y * ca) / pitch) * PI; return 0.5 + (cos(2 * a) + cos(2 * b)) * 0.25; }
    if (style === "lines") return 0.5 + 0.5 * cos(((x * 0.8 + y * 0.6 + noise(x / 60 / unitPx, y / 60 / unitPx) * 4 * unitPx) / pitch) * 2 * PI);
    if (style === "paint") return clamp(0.5 + (noise(x / (26 * unitPx) + y / (90 * unitPx), y / (5 * unitPx)) - 0.5) * 0.9 + (seeded(x >> 1, y >> 1) - 0.5) * 0.12);
    return 0.5;
  };
  const print = (c, v, x, y) => {
    const dark = mix(c, ink, 0.62), pale = mix(c, paper, 0.6), t = clamp(v) * 2, k = screen(x, y), sharp = style === "paint" ? 4 : 9;
    return t < 1 ? mix(dark, c, clamp((t - k) * sharp + 0.5)) : mix(c, pale, clamp((t - 1 - k) * sharp + 0.5));
  };
  const textured = (pat, c, u, v, seed) => {
    const z = pat.size;
    if (pat.type === "stripes") return ((u / z) % 1 + 1) % 1 < 0.5 ? c : pat.rgb;
    if (pat.type === "checks") return (floor(u / z) + floor(v / z)) & 1 ? pat.rgb : c;
    if (pat.type === "bricks") { const row = floor(v / z), a = (((u / z / 2 + (row & 1) * 0.5) % 1) + 1) % 1, b = (((v / z) % 1) + 1) % 1; return a < 0.05 || b < 0.1 ? mix(c, pat.rgb, 0.55) : seeded(floor(u / z / 2 + (row & 1) * 0.5), row + seed) > 0.8 ? mix(c, pat.rgb, 0.18) : c; }
    if (pat.type === "tiles" || pat.type === "planks") { const a = (((u / z) % 1) + 1) % 1, b = (((v / z) % 1) + 1) % 1; return a < 0.07 || (pat.type === "tiles" && b < 0.07) ? mix(c, pat.rgb, 0.55) : c; }
    return fail(`There is no pattern "${pat.type}". Patterns: stripes, checks, bricks, tiles, planks`);
  };
  const segment = (x, z, a, b) => { const ux = b[0] - a[0], uz = b[1] - a[1], t = clamp(((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz || 1)); return hypot(x - a[0] - t * ux, z - a[1] - t * uz); };

  for (let j = 0; j < rows; j++) for (let i = 0; i < w; i++) {
    const X = (i + 0.5) / w - 0.5, Y = 0.5 * aspect + shift - (j + top + 0.5) / w, d = unit([0, 1, 2].map((k) => f[k] + (right[k] * X + up[k] * Y) * zoom)), o = cam.eye, at = j * w + i;
    let far = 1e9, q = null, hit = null;
    for (const s of tiles[floor(j / T) * columns + floor(i / T)]) { const h = test(solids[s], o, d, far); if (h) { far = h[0]; hit = h; q = solids[s]; } }
    const tg = ground && d[1] < -1e-5 ? -o[1] / d[1] : 1e9, py = j + top;
    let c, n = [0, 0, 0], id = 0, z = 1e6;
    if (q && far < tg) {
      const p = o.map((v, k) => v + d[k] * far), nl = [hit[1], hit[2], hit[3]], l = into(q.m, sub(p, q.p));
      n = out(q.m, nl); id = q.id; z = far; c = q.colour;
      if (q.pattern) { const a = nl.map(abs), side = a[0] > a[2] ? l[2] : l[0], round = q.pattern.twist !== undefined; const [u, v] = round ? [(atan2(l[2], l[0]) / (2 * PI)) * (q.pattern.count ?? 3) * q.pattern.size + l[1] * q.pattern.twist, l[1]] : a[1] > 0.95 ? [l[0], l[2]] : [side, l[1]]; c = textured(q.pattern, c, u, v, q.id); }
      if (!q.flat) { const lit = max(0, dot(n, light)), sh = lit > 0 && shaded(p, n), v = sh ? 0.16 + 0.1 * max(0, n[1]) : 0.2 + 0.62 * lit + 0.08 * n[1]; c = print(c, v * (0.86 + 0.14 * clamp(l[1] / (1.2 * q.s))), i, py); }
    } else if (tg < 400) {
      const p = o.map((v, k) => v + d[k] * tg); n = [0, 1, 0]; id = -1; z = tg; c = gc;
      if (gp) c = textured(gp, c, p[0], p[2], 1);
      for (const [k, r] of paths.entries()) { const edge = r.half * (0.94 + 0.12 * noise(p[0] * 0.9, p[2] * 0.9)); for (let m = 0; m < r.points.length - 1; m++) if (segment(p[0], p[2], r.points[m], r.points[m + 1]) < edge) { c = r.rgb; id = -2 - k; break; } }
      const v = shaded(p, n) ? 0.2 : 0.5 + 0.22 * light[1] + (cloud(p[0] * 0.35, p[2] * 0.8) - 0.5) * 0.3;
      c = print(c, v, i, py); if (tg > 60) c = mix(c, sc, clamp((tg - 60) / 340) * 0.7);
    } else {
      const az = (atan2(dot(d, right), dot(d, f)) * 180) / PI, el = (Math.asin(clamp(d[1], -1, 1)) * 180) / PI;
      const cl = cloud(az / 13 + 7, el / 2.6), v = clamp(0.42 + el / 60);
      c = print(cl < sky.clouds ? mix(sc, cc, 0.15) : cc, cl < sky.clouds ? v + (sky.clouds - cl) * -0.5 + 0.25 : 0.95, i, py);
      if (sun && hypot(az - sun.at[0], el - sun.at[1]) < sun.size) { c = sunRgb; id = -90; }
      for (const h of hills) { const e = h.height * (0.35 + 0.65 * cloud(az / (16 / h.rough) + h.n * 9.7, h.n * 3.1)) * 1.25; if (el < e) { c = print(h.rgb, 0.5 + (cloud(az / 5 + h.n, el / 1.4) - 0.5) * 0.8 + ((e - el) / h.height) * -0.18, i, py); id = -50 - h.n; } }
    }
    rgb.set(c, at * 3); ids[at] = id; depth[at] = z; norm.set(n, at * 3);
  }
  // Ink lines where one thing ends and where a surface folds.
  if (outline > 0) {
    const line = new Uint8Array(w * rows), k = max(1, Math.round((outline * unitPx) / 2));
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < w - 1; i++) {
      const a = j * w + i;
      for (const b of [a + 1, a + w]) {
        const near = min(depth[a], depth[b]); if (near > 90) continue;
        if (ids[a] <= 0 && ids[b] <= 0) continue;
        const fold = norm[a * 3] * norm[b * 3] + norm[a * 3 + 1] * norm[b * 3 + 1] + norm[a * 3 + 2] * norm[b * 3 + 2];
        if ((ids[a] !== ids[b] && abs(depth[a] - depth[b]) > 0.004 * near) || (ids[a] !== ids[b] && fold < 0.9) || (ids[a] === ids[b] && (fold < 0.7 || abs(depth[a] - depth[b]) > 0.04 * near))) { line[a] = 1; break; }
      }
    }
    for (let j = 0; j < rows; j++) for (let i = 0; i < w; i++) if (line[j * w + i]) for (let v = 0; v < k; v++) for (let u = 0; u < k; u++) if (j + v < rows && i + u < w) rgb.set(ink, ((j + v) * w + i + u) * 3);
  }
  const depthOf = scene.cutout ? 4 : 3, done = new Uint8Array(W * (y1 - y0) * depthOf);
  if (scene.cutout) {
    // Only the things themselves, on nothing.
    for (let j = 0; j < y1 - y0; j++) for (let i = 0; i < W; i++) {
      let n = 0; const sum = [0, 0, 0];
      for (const a of [0, 1, w, w + 1]) { const b = j * S * w + i * S + a; if (ids[b] > 0) { n++; for (let k = 0; k < 3; k++) sum[k] += rgb[b * 3 + k]; } }
      const at = (j * W + i) * 4; if (n) for (let k = 0; k < 3; k++) done[at + k] = sum[k] / n; done[at + 3] = (n / 4) * 255;
    }
    return done;
  }
  for (let j = 0; j < y1 - y0; j++) for (let i = 0; i < W; i++) for (let k = 0; k < 3; k++) { const a = (j * S * w + i * S) * 3 + k; done[(j * W + i) * 3 + k] = (rgb[a] + rgb[a + 3] + rgb[a + w * 3] + rgb[a + w * 3 + 3]) / 4; }
  return done;
}

export async function draw(scene, draft = false) {
  const size = scene.size ?? [2000, 1200], k = draft ? 0.4 : 1, W = Math.round(size[0] * k), H = Math.round(size[1] * k);
  if (!(size[0] >= 200 && size[0] <= 2600 && size[1] >= 200 && size[1] <= 2600)) fail("size must be between 200 and 2600 on each side");
  if (!Array.isArray(scene.things) || !scene.colours) fail("A scene needs colours and things");
  build(scene); // Says what is wrong before the work starts.
  const jobs = Array.from({ length: Math.ceil(H / 40) }, (_, i) => [i * 40, min(H, i * 40 + 40)]), deep = scene.cutout ? 4 : 3, result = new Uint8Array(W * H * deep);
  await Promise.all(Array.from({ length: min(8, max(1, cpus().length)) }, () => new Promise((resolve, reject) => {
    const worker = new Worker(fileURLToPath(import.meta.url), { workerData: { scene, W, H } });
    const next = () => { const job = jobs.shift(); if (job) worker.postMessage(job); else { void worker.terminate(); resolve(); } };
    worker.on("message", ({ y0, part }) => { result.set(part, y0 * W * deep); next(); }); worker.on("error", reject); next();
  })));
  return { data: result, W, H, deep };
}

if (!isMainThread) parentPort.on("message", ([y0, y1]) => parentPort.postMessage({ y0, part: strip(workerData.scene, workerData.W, workerData.H, y0, y1) }));
else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const draft = process.argv.includes("--draft"), [source, target, preview] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  try {
    const { data, W, H, deep } = await draw(JSON.parse(readFileSync(source, "utf8")), draft), sharp = createRequire(import.meta.url)("sharp"), raw = { raw: { width: W, height: H, channels: deep } };
    await sharp(data, raw).webp({ quality: 82 }).toFile(target);
    if (preview) await sharp(data, raw).resize({ width: min(W, 1280) }).flatten({ background: "#ffffff" }).jpeg({ quality: 78 }).toFile(preview);
    console.log(`Drawn ${W} by ${H}`);
  } catch (error) { console.error(error.message); process.exit(1); }
}

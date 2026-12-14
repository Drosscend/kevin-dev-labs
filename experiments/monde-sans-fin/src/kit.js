// @ts-check
// Small painting helpers shared by the plane painters: a Plate of tone ids painted through a map, relief normals,
// seam-safe stamping, and the recurring growths (pines, palms, ferns, broadleaf trees) as Plate or layer painters.
import {
  crownMass,
  frameLeaves,
  hash1,
  maskSurface,
  Plate,
  rampAt,
  reliefNormals,
  shadeNormals,
  textureStep,
  treeTrunk,
} from "../engine/pixelcore.js";

/** Paint a Plate into a layer: tone id → [ramp, ramp step, sparse?], plus a texture step that repeats with the period.
 * @param {any} L @param {Plate} P @param {Record<number, any[]>} map @param {number} per @param {number} seed
 * @param {Record<string, any>} [tex] */
export function paintPlate(L, P, map, per, seed, tex = {}) {
  for (let y = 0; y < P.h; y++)
    for (let x = 0; x < P.w; x++) {
      const t = P.d[y * P.w + x];
      if (!t) continue;
      const m = map[t];
      if (!m) continue;
      const [ramp, base, sub] = m;
      if (sub && (y + Math.floor((x % per) / 9)) % 3 === 0) continue;
      L.put(
        x,
        y,
        rampAt(
          ramp,
          base + textureStep(x % per, y, seed, { small: 0, ...tex }),
        ),
      );
    }
}

/** Relief normals for the solid px of a Plate. @param {any} L @param {Plate} P @param {number[]} sun @param {Record<string, any>} [o] */
export function model(L, P, sun, o = {}) {
  const Sf = maskSurface(P.d, P.w, P.h, { edgeSolid: { bottom: true } });
  reliefNormals(L, Sf, {
    round: 12,
    bumps: [
      [0.012, 8],
      [0.05, 2],
    ],
    ...o,
  });
  if (o.reach) shadeNormals(L, Sf, { dir: sun, reach: o.reach });
}

/** run fn at x and at x + per, so a thing that crosses the seam is painted whole @param {number} x @param {number} per @param {(x: number) => void} fn */
export const both = (x, per, fn) => {
  fn(x);
  fn(x + per);
};

/** a conifer into a Plate: stacked tiers that shrink upward, a lit tone on each tier's top edge (snow when snowy)
 * @param {Plate} P @param {number} x @param {number} foot @param {number} h @param {number} w @param {{ body: number, cap: number, trunk: number }} t @param {number} seed */
export function pine(P, x, foot, h, w, t, seed) {
  const tiers = Math.max(3, Math.round(h / 9));
  P.rect(
    Math.round(x - 1),
    Math.round(foot - h * 0.25),
    3,
    Math.round(h * 0.25) + 1,
    t.trunk,
  );
  for (let k = 0; k < tiers; k++) {
    const u = k / tiers,
      ty = foot - h * 0.18 - u * h * 0.82,
      th = ((h * 0.82) / tiers) * 1.7;
    const hw = (w / 2) * (1 - u * 0.85) * (0.85 + 0.3 * hash1(k, seed));
    const lean = (hash1(k, seed + 1) - 0.5) * 2;
    for (let j = 0; j <= th; j++) {
      const v = j / th,
        half = hw * v,
        yy = Math.round(ty - th + j);
      P.hspan(
        Math.round(x - half + lean * v),
        Math.round(x + half + lean * v),
        yy,
        t.body,
      );
    }
    for (let dx = -hw; dx <= hw; dx++) {
      const v = Math.abs(dx) / hw,
        yy = Math.round(ty - th * (1 - v) + 1);
      if (hash1(Math.round(dx) + k * 31, seed + 2) < 0.75)
        P.put(Math.round(x + dx + lean), yy, t.cap);
    }
  }
  P.vspan(
    Math.round(x),
    Math.round(foot - h - 2),
    Math.round(foot - h * 0.8),
    t.body,
  );
}

/** a broadleaf tree on the layer: trunk + crowns at the limb tips (the look the user liked)
 * @param {any} L @param {{ x: number, y: number, h: number, w: number, ramp: ArrayLike<number>, bark: ArrayLike<number>, seed: number,
 *   crown?: number, flare?: number, limbs?: number, lean?: number, flat?: number, gaps?: number, knees?: number }} o */
export function broadleaf(L, o) {
  const t = treeTrunk(L, {
    x: o.x,
    y: o.y,
    h: o.h,
    w: o.w,
    lean: o.lean ?? 0,
    bend: o.h * 0.04,
    flare: o.flare ?? o.w * 0.7,
    knees: o.knees ?? 2,
    limbs: o.limbs ?? 4,
    ramp: o.bark,
    seed: o.seed,
  });
  const cr = o.crown ?? o.h * 0.22;
  for (let k = 0; k < t.tips.length; k += 2)
    crownMass(L, {
      x: t.tips[k],
      y: t.tips[k + 1],
      rx: cr * 0.75,
      ry: cr * 0.45,
      ramp: o.ramp,
      flat: o.flat ?? 0,
      gaps: o.gaps ?? 0.25,
      marks: 0,
      seed: o.seed + 11 + k,
    });
  crownMass(L, {
    x: t.top[0],
    y: t.top[1],
    rx: cr,
    ry: cr * 0.55,
    ramp: o.ramp,
    flat: o.flat ?? 0,
    gaps: o.gaps ?? 0.25,
    marks: 0,
    seed: o.seed + 7,
  });
  return t;
}

/** a palm: thin curved trunk, fronds radiating and drooping from the top
 * @param {any} L @param {{ x: number, y: number, h: number, ramp: ArrayLike<number>, bark: ArrayLike<number>, seed: number }} o */
export function palm(L, o) {
  const lean = (hash1(1, o.seed) - 0.5) * o.h * 0.5;
  const t = treeTrunk(L, {
    x: o.x,
    y: o.y,
    h: o.h,
    w: Math.max(3, o.h * 0.05),
    top: 2,
    lean,
    bend: o.h * 0.12 * Math.sign(lean || 1),
    flare: 2,
    ramp: o.bark,
    seed: o.seed,
    furrow: 0.5,
  });
  const [tx, ty] = t.top,
    n = 7;
  for (let k = 0; k < n; k++) {
    const a = Math.PI * (0.05 + 0.9 * (k / (n - 1))),
      dx = -Math.cos(a),
      dy = -Math.sin(a) * 0.6;
    frameLeaves(L, {
      x: tx,
      y: ty,
      dir: [dx, dy],
      reach: o.h * (0.32 + 0.12 * hash1(k, o.seed + 3)),
      droop: 60,
      clusters: 6,
      leaves: 4,
      leaf: [Math.max(4, o.h * 0.07), 2],
      ramp: o.ramp,
      body: 3,
      stem: 1,
      seed: o.seed + 20 + k,
    });
  }
  return t;
}

/** a fern or bush rising from the ground: fronds fanning upward
 * @param {any} L @param {number} x @param {number} y @param {number} reach @param {ArrayLike<number>} ramp @param {number} seed @param {number} [n] */
export function fern(L, x, y, reach, ramp, seed, n = 5) {
  for (let k = 0; k < n; k++) {
    const s = (k - (n - 1) / 2) / ((n - 1) / 2 || 1);
    frameLeaves(L, {
      x: x + s * 2,
      y,
      dir: [s * 0.9, -1],
      reach: reach * (0.7 + 0.4 * hash1(k, seed)),
      droop: 34,
      clusters: 5,
      leaves: 5,
      leaf: [Math.max(3, reach * 0.16), 2],
      ramp,
      body: 3,
      stem: 1,
      seed: seed + k * 5,
    });
  }
}

/** a liana hanging from y0: a vine that wavers, leaf pairs along it, a leafy tip
 * @param {any} L @param {number} x @param {number} y0 @param {number} len @param {number[]} tones @param {number} seed */
export function liana(L, x, y0, len, tones, seed) {
  const ph = hash1(1, seed) * 6.28,
    amp = 1 + 2 * hash1(2, seed);
  L.brush({ nx: 0, ny: 0 });
  for (let k = 0; k < len; k++) {
    const y = y0 + k,
      xx = Math.round(x + Math.sin(k * 0.06 + ph) * amp * (k / len));
    L.put(xx, y, tones[k < len * 0.5 ? 0 : 1]);
    if (k > 4 && k % 7 === Math.floor(hash1(3, seed) * 7)) {
      const s = (k / 7) & 1 ? 1 : -1;
      L.brush({ nx: s * 0.6, ny: -0.3 });
      L.put(xx + s, y, tones[2]);
      L.put(xx + s * 2, y + 1, tones[2]);
      L.put(xx + s, y + 1, tones[1]);
      L.brush({ nx: 0, ny: 0 });
    }
  }
  const ex = Math.round(x + Math.sin(len * 0.06 + ph) * amp);
  L.brush({ nx: -0.4, ny: -0.4 });
  L.put(ex - 1, y0 + len, tones[2]);
  L.put(ex + 1, y0 + len, tones[2]);
  L.put(ex, y0 + len + 1, tones[1]);
  L.put(ex, y0 + len, tones[2]);
  L.brush({ nx: 0, ny: 0 });
}

/** a px that matches none of its 4 neighbours in albedo and normal takes those of the neighbour most of the others
 * share; emissive px (eyes, glow) stay @param {any} L */
/** snap normals to coarse steps so neighbouring px of one mass share their light @param {any} L @param {number} step */
export function snapNormals(L, step) {
  const X = L.aux;
  for (let i = 0; i < X.length; i += 4)
    if (X[i] && !X[i + 1])
      for (const c of [2, 3])
        X[i + c] = Math.min(
          255,
          Math.round((X[i + c] - 128) / step) * step + 128,
        );
}

export function despeckle(L) {
  const { w, h } = L,
    A = L.albedo.slice(),
    X = L.aux.slice(),
    M = L.mat ? L.mat.slice() : null;
  const same = (/** @type {number} */ i, /** @type {number} */ j) =>
    A[i * 4] === A[j * 4] &&
    A[i * 4 + 1] === A[j * 4 + 1] &&
    A[i * 4 + 2] === A[j * 4 + 2] &&
    X[i * 4 + 2] === X[j * 4 + 2] &&
    X[i * 4 + 3] === X[j * 4 + 3] &&
    (!M || M[i * 2 + 1] === M[j * 2 + 1]);
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (!X[i * 4] || X[i * 4 + 1]) continue;
      const ns = [i - 1, i + 1, i - w, i + w].filter(
        (j) => X[j * 4] && !X[j * 4 + 1],
      );
      if (ns.length < 2 || ns.some((j) => same(i, j))) continue;
      let best = -1,
        score = 0;
      for (const j of ns) {
        const s = ns.filter((k) => same(j, k)).length;
        if (s > score) {
          score = s;
          best = j;
        }
      }
      if (best < 0 && ns.length === 2) best = ns[0];
      if (best < 0) continue;
      for (let c = 0; c < 4; c++) L.albedo[i * 4 + c] = A[best * 4 + c];
      L.aux[i * 4 + 2] = X[best * 4 + 2];
      L.aux[i * 4 + 3] = X[best * 4 + 3];
      if (M) {
        L.mat[i * 2] = M[best * 2];
        L.mat[i * 2 + 1] = M[best * 2 + 1];
      }
    }
}

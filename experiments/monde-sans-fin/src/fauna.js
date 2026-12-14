// @ts-check
// Everything alive drawn per frame: flocks crossing at three depths, zone animals (jaguar, monkeys, toucans, macaws,
// deer, fox, hare, rabbits, butterflies, owl, spirits), zone weather (leaves, snow, petals, fireflies), the running
// water of the falls and the sky wisps. Every position is a pure function of t with whole cycles per loop T.
import { hash1, wrapNear } from "../engine/pixelcore.js";
import {
  AMBER,
  FAUNA,
  FLOWER,
  FUR,
  GLOW,
  LEAF_A,
  LEAF_S,
  SKY,
  SNOW,
  WATER,
} from "./palette.js";
import { Z } from "./world.js";

const TAU = Math.PI * 2;

/**
 * @param {{ T: number, W: number, H: number, px: (n: number) => number, period: (name: string) => number, par: Record<string, number>,
 *   z: Record<string, number>, world: ReturnType<import('./world.js').createWorld>, falls: { plane: string, x: number, top: number, bottom: number }[],
 *   discs: { plane: string, x: number, y: number, r: number, ring?: number }[] }} o
 */
export function createFauna(o) {
  const { T, W, H, world } = o;
  const toWorld = (
    /** @type {number} */ lx,
    /** @type {number} */ p,
    /** @type {number} */ camX,
  ) => lx - Math.floor(camX * p) + Math.floor(camX);
  /** the copy of a repeating thing nearest the view, in world px @param {number} lx @param {string} plane @param {number} camX @param {number} [per] */
  const near = (lx, plane, camX, per) => {
    const p = o.par[plane];
    return toWorld(
      wrapNear(lx, Math.floor(camX * p) + W / 2, per ?? o.period(plane)),
      p,
      camX,
    );
  };
  /** phase 0..1 with k whole cycles per loop @param {number} t @param {number} k @param {number} [ph] */
  const cyc = (t, k, ph = 0) => {
    const u = (t / T) * k + ph;
    return u - Math.floor(u);
  };
  const held = (/** @type {number} */ u, /** @type {number} */ n) =>
    Math.floor(u * n) / n;
  /** 0 → 1 → 0 over a cycle */
  const tri = (/** @type {number} */ u) => 1 - Math.abs(2 * u - 1);
  const onScreen = (
    /** @type {number} */ x,
    /** @type {number} */ camX,
    m = 40,
  ) => x > camX - m && x < camX + W + m;
  const gy = (/** @type {number} */ X) => world.groundY(X);

  /** a bird seen from the side, wings in one of three poses @param {any} b @param {number} x @param {number} y @param {number} s @param {number} pose @param {number} c @param {number} [face] */
  function bird(b, x, y, s, pose, c, face = 1) {
    b.rect(x - s, y, s * 2 + 1, 1, c);
    b.rect(x + face * (s + 1), y - 1, 1, 1, c);
    const wy = pose === 0 ? -s : pose === 1 ? -1 : Math.ceil(s * 0.6);
    b.line(x - 1, y, x - s - 1, y + wy, 1, c);
    b.line(x + 1, y, x + s + 1, y + wy, 1, c);
  }

  /** far cranes and mid flocks: V formations crossing the view, flapping
   * @param {any} b @param {number} t @param {number} camX */
  function flocks(b, t, camX) {
    const span = W + 240;
    b.style({ z: 0.95, emis: 0, shade: "flat", occ: 0 });
    for (const [i, k, y0, dir] of [
      [0, 7, 0.16, 1],
      [1, 5, 0.27, -1],
      [2, 9, 0.1, 1],
    ]) {
      const u = cyc(t, k, hash1(i, 31)),
        sx = dir > 0 ? -120 + u * span : W + 120 - u * span;
      for (let q = 0; q < 7; q++) {
        const side = q === 0 ? 0 : (q & 1 ? -1 : 1) * Math.ceil(q / 2);
        const x = Math.floor(camX) + Math.round(sx - dir * Math.abs(side) * 7),
          y = Math.round(H * y0 + Math.abs(side) * 4 + side * 0.5);
        bird(
          b,
          x,
          y + Math.round(Math.sin(TAU * cyc(t, 40, q * 0.13)) * 1),
          2,
          Math.floor(cyc(t, 96, hash1(q, i)) * 3),
          SKY[1],
          dir,
        );
      }
    }
    for (const [i, k, base, y0] of [
      [0, -2, 300, 0.24],
      [1, 3, 1900, 0.18],
      [2, -3, 3300, 0.3],
    ]) {
      const per = o.period("hills"),
        lx0 = base + cyc(t, k) * per,
        dir = k > 0 ? 1 : -1;
      const y1 = Math.round(H * y0 + Math.sin(TAU * cyc(t, 8, i * 0.3)) * 8);
      b.style({ z: o.z.hills - 0.03, emis: 0, shade: "flat", occ: 0 });
      for (let q = 0; q < 11; q++) {
        const side = q === 0 ? 0 : (q & 1 ? -1 : 1) * Math.ceil(q / 2);
        const x = near(
            lx0 - dir * Math.abs(side) * 9 + (hash1(q, i + 5) - 0.5) * 3,
            "hills",
            camX,
          ),
          y = y1 + Math.abs(side) * 5;
        if (!onScreen(x, camX)) continue;
        bird(
          b,
          x,
          y,
          3,
          Math.floor(cyc(t, 80, hash1(q, i + 9)) * 3),
          FAUNA[1],
          dir,
        );
      }
    }
  }

  /** swallows swooping fast and close @param {any} b @param {number} t @param {number} camX */
  function swallows(b, t, camX) {
    b.style({ z: 0.3, emis: 0, shade: "flat", occ: 0 });
    for (let g = 0; g < 3; g++)
      for (let q = 0; q < 3; q++) {
        const per = o.period("surface"),
          lx = g * 2600 + q * 18 - cyc(t, 6, g * 0.37) * per;
        const x = near(lx, "surface", camX);
        if (!onScreen(x, camX)) continue;
        const y = Math.round(
          H * (0.35 + 0.12 * g) +
            Math.sin(TAU * cyc(t, 60, g * 0.2 + q * 0.07)) * 22 +
            q * 5,
        );
        const c = FAUNA[0],
          pose = Math.floor(cyc(t, 160, q * 0.3) * 3);
        bird(b, x, y, 4, pose, c, -1);
        b.rect(x + 5, y, 3, 1, c);
        b.rect(x + 7, y + 1, 2, 1, c);
      }
  }

  /** macaws circling over the temple: long tails, bright wings @param {any} b @param {number} t @param {number} camX */
  function macaws(b, t, camX) {
    const cols = [
      [FLOWER[5], FLOWER[0]],
      [FLOWER[3], FLOWER[0]],
      [FLOWER[1], FLOWER[3]],
    ];
    for (let i = 0; i < 3; i++) {
      const u = cyc(t, 6, i * 0.21),
        X = 1950 + Math.round(Math.sin(TAU * u) * 340) + i * 30;
      const x = near(X, "surface", camX);
      if (!onScreen(x, camX)) continue;
      const face = Math.cos(TAU * u) > 0 ? 1 : -1,
        y = Math.round(
          H * 0.24 + Math.cos(TAU * cyc(t, 12, i * 0.3)) * 18 + i * 9,
        );
      const [body, wing] = cols[i],
        pose = Math.floor(cyc(t, 120, i * 0.4) * 3);
      b.style({ z: 0.4, emis: 0, shade: "round", occ: 0 });
      b.ellipse(x, y, 4, 2, 0, body);
      b.style({ shade: "flat" });
      b.rect(x + face * 4, y - 1, 2, 2, body);
      b.rect(x + face * 6, y, 1, 1, FAUNA[0]);
      b.line(x - face * 3, y + 1, x - face * 10, y + 3, 1, body);
      b.line(x - face * 4, y + 1, x - face * 9, y + 4, 1, wing);
      const wy = pose === 0 ? -6 : pose === 1 ? -1 : 4;
      b.line(x, y - 1, x - face * 2, y + wy, 2, wing);
      b.line(x + face * 1, y - 1, x + face * 4, y + wy, 1, body);
    }
  }

  /** a four-legged animal walking or standing, side view, tilted to the slope, each foot on the ground under it
   * @param {any} b @param {number} x @param {number} X world x of the body centre @param {{ len: number, hgt: number, face: number, step: number, body: number, belly: number, dark: number,
   *   kind: 'cat' | 'deer' | 'fox' | 'boar', head?: number, spots?: boolean, eyes?: number }} a */
  function quad(b, x, X, a) {
    const { len, hgt, face } = a,
      half = Math.round(len / 2),
      d = half - 3;
    const s = Math.max(
      -0.45,
      Math.min(0.45, (gy(X + d) - gy(X - d)) / (2 * d)),
    );
    const sy = (/** @type {number} */ ox) => Math.round(s * ox);
    const foot = Math.round((gy(X + d) + gy(X - d)) / 2) + 2,
      leg = Math.round(hgt * 0.45),
      by = foot - leg - Math.round(hgt * 0.55),
      bx = x - half;
    const ph = a.step & 3,
      swing = [-2, 0, 2, 0],
      lift = [0, 1, 0, 0];
    const legs = [
      [2, 0],
      [len - 5, 0],
      [4, 2],
      [len - 3, 2],
    ];
    for (const [lxo, sh] of legs) {
      const q = (ph + sh) & 3,
        off = swing[q] * face,
        lx = bx + lxo + off,
        top = by + Math.round(hgt * 0.5) + sy(lx - x);
      const g = gy(X + (lx - x)) + 2 - lift[q];
      b.style({ z: 0.412, emis: 0, shade: "flat", occ: 0 });
      b.rect(lx, top, 2, Math.max(2, g - top), a.dark);
      b.rect(lx - (lxo < half ? 1 : 0), top - 1, 3, 3, a.body);
    }
    b.style({ z: 0.412, emis: 0, shade: "round", occ: 0 });
    b.ellipse(
      x,
      by + Math.round(hgt * 0.27),
      half,
      Math.round(hgt * 0.3),
      Math.atan(s),
      a.body,
    );
    b.style({ shade: "flat" });
    const bly = by + Math.round(hgt * 0.45);
    b.line(
      bx + 2,
      bly + sy(-half + 2),
      bx + len - 3,
      bly + sy(half - 3),
      1,
      a.belly,
    );
    const hx = face > 0 ? bx + len - 1 : bx - 4,
      hs = sy(hx + 2 - x);
    let head = { hx, hy: 0 };
    if (a.kind === "deer") {
      const hy = by - Math.round(hgt * 0.45) + (a.head ?? 0) + hs,
        nx = face > 0 ? bx + len - 3 : bx + 2;
      b.line(nx, by + 1 + sy(nx - x), hx + 2, hy + 3, 3, a.body);
      b.rect(hx, hy, 5, 3, a.body);
      b.rect(face > 0 ? hx + 4 : hx - 1, hy + 1, 2, 2, a.dark);
      b.line(hx + 2, hy, hx + 2 - face * 2, hy - 5, 1, a.dark);
      b.line(hx + 2 - face, hy - 3, hx + 2 + face * 2, hy - 6, 1, a.dark);
      const rx = face > 0 ? bx - 1 : bx + len;
      b.rect(rx, by + 1 + sy(rx - x), 2, 2, a.belly);
      head = { hx, hy };
    } else {
      const hy = by - 1 + (a.head ?? 0) + hs;
      b.style({ shade: "round" });
      b.ellipse(hx + 2, hy + 2, 3, 3, 0, a.body);
      b.style({ shade: "flat" });
      b.rect(hx + 1, hy - 2, 1, 2, a.body);
      b.rect(hx + 3, hy - 2, 1, 2, a.body);
      b.rect(face > 0 ? hx + 4 : hx - 1, hy + 3, 2, 1, a.dark);
      const tx = face > 0 ? bx - 1 : bx + len + 1,
        ty = by + sy(tx - x),
        wag = ph & 1;
      if (a.kind === "cat") {
        b.line(tx, ty + 2, tx - face * 6, ty - 2 + wag, 1, a.body);
        b.rect(tx - face * 6, ty - 4 + wag, 1, 2, a.dark);
      }
      if (a.kind === "fox") {
        b.style({ shade: "round" });
        b.ellipse(tx - face * 4, ty + 3 + wag, 5, 2, -0.3 * face, a.body);
        b.style({ shade: "flat" });
        b.rect(tx - face * 8 - (face > 0 ? 0 : 1), ty + 2 + wag, 2, 2, a.belly);
      }
      if (a.eyes !== undefined) {
        b.style({ emis: 120, noGI: true });
        b.rect(face > 0 ? hx + 3 : hx + 1, hy + 1, 1, 1, a.eyes);
        b.style({ emis: 0, noGI: false });
      }
      head = { hx, hy };
    }
    if (a.spots)
      for (let k = 0; k < 6; k++) {
        const sx = bx + 3 + k * Math.floor((len - 6) / 6);
        b.rect(sx, by + 1 + (k & 1) * 2 + sy(sx - x), 1, 1, a.dark);
      }
    return head;
  }

  /** a walker going back and forth with a rest at each end, eased in and out; the gait follows the distance walked
   * @param {number} t @param {number} X @param {number} range @param {number} k round trips per loop @param {number} ph @param {number} [rest] share of each leg spent standing */
  const pace = (t, X, range, k, ph, rest = 0.25) => {
    const u = cyc(t, k, ph),
      out = u < 0.5,
      h = out ? u * 2 : u * 2 - 1;
    const m = Math.max(0, Math.min(1, (h - rest) / (1 - rest))),
      e = (1 - Math.cos(Math.PI * m)) / 2;
    const pos = Math.round(range * (out ? e : 1 - e)),
      dist = range * (out ? e : 1 + e);
    return {
      X: X + pos,
      face: out ? 1 : -1,
      step: Math.floor(dist / 2),
      resting: m === 0 || m === 1,
      m,
    };
  };

  /** @param {any} b @param {number} t @param {number} camX */
  function animals(b, t, camX) {
    // jungle: a jaguar on the prowl, glowing eyes
    {
      const p = pace(t, 820, 160, 4, 0.1, 0.3),
        x = near(p.X, "surface", camX);
      if (onScreen(x, camX))
        quad(b, x, p.X, {
          len: 26,
          hgt: 14,
          face: p.face,
          step: p.step,
          body: AMBER[0],
          belly: AMBER[1],
          dark: FUR[0],
          kind: "cat",
          spots: true,
          eyes: GLOW[2],
        });
    }
    // jungle: monkeys swinging from lianas
    for (let i = 0; i < 3; i++) {
      const X = 380 + i * 260,
        x = near(X, "surface", camX);
      if (!onScreen(x, camX, 80)) continue;
      const len = 80 + i * 18,
        ang = 0.7 * Math.sin(TAU * held(cyc(t, 40 + i * 8, i * 0.3), 24));
      const mx = Math.round(x + Math.sin(ang) * len),
        my = Math.round(Math.cos(ang) * len);
      b.style({ z: 0.445, emis: 0, shade: "flat", occ: 0 });
      b.line(x, -2, mx, my, 1, FUR[1]);
      b.style({ z: 0.44, shade: "round" });
      b.ellipse(mx, my + 5, 3, 4, 0, FUR[2]);
      b.ellipse(mx, my + 1, 2, 2, 0, FUR[2]);
      b.style({ shade: "flat" });
      b.rect(mx - 1, my + 1, 2, 1, FUR[4]);
      b.line(mx, my + 8, mx + 3, my + 11, 1, FUR[1]);
      b.line(mx - 1, my + 8, mx - 3, my + 11, 1, FUR[1]);
      b.line(mx + 2, my + 7, mx + 7, my + 6, 1, FUR[1]);
      b.line(mx + 7, my + 6, mx + 8, my + 3, 1, FUR[1]);
    }
    // temple: toucans perched on the ruins, bobbing
    for (const [X, top] of [
      [262, gy(262) + 3 - o.px(46) - 2],
      [1742, gy(1720) + 3 - 9 * o.px(5) - 1],
    ]) {
      const x = near(X, "surface", camX);
      if (!onScreen(x, camX)) continue;
      const bob = held(cyc(t, 48, X * 0.001), 2) < 0.5 ? 0 : 1,
        face = cyc(t, 8, X * 0.002) < 0.5 ? 1 : -1,
        y = top - 7;
      b.style({ z: 0.43, emis: 0, shade: "round", occ: 0 });
      b.ellipse(x, y + 3, 3, 4, 0, FAUNA[0]);
      b.style({ shade: "flat" });
      b.rect(x - 1 + face, y + 1 + bob, 3, 2, FLOWER[0]);
      b.rect(face > 0 ? x + 2 : x - 5, y + bob, 4, 2, AMBER[0]);
      b.rect(face > 0 ? x + 5 : x - 5, y + bob + 1, 1, 1, FLOWER[1]);
      b.rect(x - face * 3, y + 6, 1, 3, FAUNA[0]);
    }
    // autumn: deer grazing and walking
    for (let i = 0; i < 4; i++) {
      const p = pace(t, 2700 + i * 190, 110 + i * 25, 3, i * 0.27, 0.4),
        x = near(p.X, "surface", camX);
      if (!onScreen(x, camX)) continue;
      const graze = p.resting && (i & 1) === 0;
      quad(b, x, p.X, {
        len: 20,
        hgt: 18,
        face: p.face,
        step: p.step,
        body: FUR[3],
        belly: FUR[4],
        dark: FUR[1],
        kind: "deer",
        head: graze ? 9 : 0,
      });
    }
    // winter: a fox trotting, a hare hopping
    {
      const p = pace(t, 4150, 220, 6, 0.4, 0.2),
        x = near(p.X, "surface", camX);
      if (onScreen(x, camX))
        quad(b, x, p.X, {
          len: 19,
          hgt: 12,
          face: p.face,
          step: p.step,
          body: FUR[3],
          belly: SNOW[4],
          dark: FUR[0],
          kind: "fox",
        });
    }
    hops(b, t, camX, 4550, 160, 2, SNOW[4], SNOW[1], 0.2);
    // spring: rabbits and butterflies
    for (let i = 0; i < 4; i++)
      hops(b, t, camX, 5200 + i * 230, 90, 3 + i, FUR[3], FUR[1], i * 0.23);
    for (let i = 0; i < 14; i++) {
      const X =
        5150 +
        Math.round(hash1(i, 71) * 1000) +
        Math.round(Math.sin(TAU * cyc(t, 8 + (i % 3), hash1(i, 72))) * 26);
      const x = near(X, "surface", camX);
      if (!onScreen(x, camX)) continue;
      const y =
          gy(X) - 8 - Math.round(12 * tri(cyc(t, 12 + (i % 4), hash1(i, 73)))),
        open = held(cyc(t, 200, hash1(i, 74)), 2) < 0.5,
        c = FLOWER[(i * 3) % FLOWER.length];
      b.style({ z: 0.41, emis: 0, shade: "flat", occ: 0 });
      b.rect(x, y, 1, 2, FAUNA[0]);
      if (open) {
        b.rect(x - 2, y - 1, 2, 2, c);
        b.rect(x + 1, y - 1, 2, 2, c);
      } else {
        b.rect(x - 1, y - 2, 1, 2, c);
        b.rect(x + 1, y - 2, 1, 2, c);
      }
    }
    // mystic: a spirit stag pacing, glowing
    {
      const p = pace(t, 6700, 260, 2, 0.6, 0.3),
        x = near(p.X, "surface", camX);
      if (onScreen(x, camX)) {
        const { hx, hy } = quad(b, x, p.X, {
          len: 22,
          hgt: 20,
          face: p.face,
          step: p.step,
          body: GLOW[0],
          belly: GLOW[1],
          dark: FAUNA[1],
          kind: "deer",
        });
        b.style({ z: 0.411, emis: 115, shade: "flat", occ: 0, noGI: true });
        b.line(hx + 2, hy - 1, hx + 2 - p.face * 4, hy - 9, 1, GLOW[2]);
        b.line(
          hx + 2 - p.face * 2,
          hy - 5,
          hx + 2 + p.face * 2,
          hy - 10,
          1,
          GLOW[2],
        );
        b.style({ emis: 0, noGI: false });
      }
    }
    // mystic: an owl on a rune stone, spirits drifting
    {
      const X = 7150,
        x = near(X, "surface", camX);
      if (onScreen(x, camX)) {
        const y = gy(X) + 3 - o.px(46) - 10,
          blink = held(cyc(t, 32, 0.4), 16) === 0;
        b.style({ z: 0.43, emis: 0, shade: "round", occ: 0 });
        b.ellipse(x, y + 4, 4, 5, 0, FAUNA[2]);
        b.style({ shade: "flat" });
        b.rect(x - 3, y - 1, 2, 2, FAUNA[2]);
        b.rect(x + 2, y - 1, 2, 2, FAUNA[2]);
        b.rect(x - 2, y + 6, 4, 2, FAUNA[3]);
        if (!blink) {
          b.style({ emis: 120, noGI: true });
          b.rect(x - 2, y + 2, 1, 1, AMBER[1]);
          b.rect(x + 2, y + 2, 1, 1, AMBER[1]);
          b.style({ emis: 0, noGI: false });
        }
      }
    }
    b.style({ z: 0.41, emis: 120, shade: "flat", occ: 0, noGI: true });
    for (let i = 0; i < 7; i++) {
      const X =
        6450 +
        Math.round(hash1(i, 81) * 1100) +
        Math.round(Math.sin(TAU * cyc(t, 4 + (i % 3), hash1(i, 82))) * 50);
      const x = near(X, "surface", camX);
      if (!onScreen(x, camX)) continue;
      const y =
        gy(X) - 20 - Math.round(30 * tri(cyc(t, 6 + (i % 2), hash1(i, 83))));
      b.rect(x, y, 2, 2, GLOW[2]);
      b.rect(x - 1, y + 1, 1, 1, GLOW[1]);
      b.rect(x + 2, y + 1, 1, 1, GLOW[1]);
      const d = Math.cos(TAU * cyc(t, 4 + (i % 3), hash1(i, 82))) > 0 ? -1 : 1;
      b.rect(x + d * 3, y + 1, 2, 1, GLOW[1]);
      b.rect(x + d * 6, y + 1 + (i & 1), 1, 1, GLOW[0]);
    }
    b.style({ emis: 0, noGI: false });
  }

  /** a small hopper: a run of hops with a pause on the ground between each, then a rest, and back
   * @param {any} b @param {number} t @param {number} camX @param {number} X0 @param {number} range
   * @param {number} k @param {number} body @param {number} dark @param {number} ph */
  function hops(b, t, camX, X0, range, k, body, dark, ph) {
    const u = cyc(t, k, ph),
      out = u < 0.5,
      h = out ? u * 2 : u * 2 - 1,
      rest = 0.3,
      n = Math.max(3, Math.round(range / 14));
    const m = Math.max(0, Math.min(1, (h - rest) / (1 - rest))),
      j = Math.min(n - 1, Math.floor(m * n)),
      fr = m * n - j;
    const air = m > 0 && m < 1 && fr < 0.5,
      a = air ? fr / 0.5 : m > 0 ? 1 : 0,
      prog = (j + (m >= 1 ? 1 : a)) / n;
    const X = X0 + Math.round(range * (out ? prog : 1 - prog)),
      f = out ? 1 : -1;
    const x = near(X, "surface", camX);
    if (!onScreen(x, camX)) return;
    const y = gy(X) + 1 - (air ? Math.round(Math.sin(Math.PI * a) * 6) : 0),
      stretch = air ? 1 : 0;
    b.style({ z: 0.412, emis: 0, shade: "round", occ: 0 });
    b.ellipse(x, y - 3, 4 + stretch, 3 - stretch, 0, body);
    b.ellipse(x + f * 3, y - 6, 2, 2, 0, body);
    b.style({ shade: "flat" });
    b.rect(x + f * 2, y - 11, 1, 4, body);
    b.rect(x + f * 3 + (f > 0 ? 1 : -1), y - 10, 1, 3, body);
    b.rect(x - f * 4, y - 4, 2, 2, SNOW[4]);
    b.rect(x + f * 4, y - 6, 1, 1, dark);
    if (air) {
      b.rect(x - f * 4, y - 1, 3, 1, dark);
      b.rect(x + f * 2, y - 2, 2, 1, dark);
    } else b.rect(x - 2, y - 1, 3, 1, dark);
  }

  /** zone weather, world-anchored on a 960 px tile of the play plane, gated by the zone under each mote
   * @param {any} b @param {number} t @param {number} camX */
  function weather(b, t, camX) {
    const TILE = 960;
    for (let i = 0; i < 260; i++) {
      const fall = cyc(t, 16 + (i % 5) * 4, hash1(i, 11));
      const lx = Math.round(
        hash1(i, 12) * TILE +
          Math.sin(TAU * cyc(t, 32, hash1(i, 13))) * 10 -
          fall * 40,
      );
      const x = near(lx, "surface", camX, TILE);
      const X = world.wrap(x),
        r = hash1(i, 14);
      const y = Math.round(-10 + fall * (H + 20));
      const zx = world.zoneAt(X, hash1(i, 15));
      if (zx === Z.autumn && r < 0.6) {
        b.style({ z: 0.33, emis: 0, shade: "flat", occ: 0 });
        const c = LEAF_A[3 + (i % 3)],
          spin = held(cyc(t, 64, r), 4);
        b.rect(x, y, spin < 0.5 ? 2 : 1, spin < 0.5 ? 1 : 2, c);
      } else if (zx === Z.winter) {
        b.style({ z: i & 1 ? 0.3 : 0.6, emis: 0, shade: "flat", occ: 0 });
        b.rect(x, y, i % 4 === 0 ? 2 : 1, i % 4 === 0 ? 2 : 1, SNOW[4]);
      } else if (zx === Z.spring && r < 0.55) {
        b.style({ z: 0.33, emis: 0, shade: "flat", occ: 0 });
        b.rect(x, y, 2, 1, LEAF_S[4 + (i % 2)]);
      } else if ((zx === Z.jungle || zx === Z.mystic) && r < 0.35) {
        const on = held(cyc(t, 24, hash1(i, 16)), 4) > 0.2,
          fy = Math.round(
            gy(X) - 10 - 60 * hash1(i, 17) + Math.sin(TAU * cyc(t, 16, r)) * 6,
          );
        if (on) {
          b.style({ z: 0.4, emis: 120, shade: "flat", occ: 0, noGI: true });
          b.rect(x, fy, 1, 1, zx === Z.mystic ? GLOW[2] : AMBER[1]);
          b.style({ emis: 0, noGI: false });
        }
      }
    }
  }

  /** streaks down each fall, spray at the foot @param {any} b @param {number} t @param {number} camX */
  function falls(b, t, camX) {
    for (const f of o.falls) {
      const x = near(f.x, f.plane, camX),
        len = f.bottom - f.top;
      if (!onScreen(x, camX)) continue;
      b.style({ z: o.z[f.plane] - 0.014, emis: 0, shade: "flat", occ: 0 });
      for (let k = 0; k < 4; k++)
        b.rect(
          x + (k % 3),
          f.top + Math.floor(cyc(t, 96, k / 4) * len),
          1,
          5,
          k & 1 ? SNOW[4] : WATER[2],
        );
      b.ellipse(x + 2, f.bottom, 5 + held(cyc(t, 64), 3) * 3, 2, 0, SNOW[4]);
    }
  }

  /** whether a sky px is covered by a planet, a moon or a ring at this camera @param {number} camX */
  function behindDiscs(camX) {
    const discs = o.discs.map((d) => ({
      x: d.plane === "sky" ? Math.floor(camX) + d.x : near(d.x, d.plane, camX),
      y: d.y,
      r: d.r + 1,
      ring: d.ring,
    }));
    return (/** @type {number} */ x, /** @type {number} */ y) =>
      discs.some((d) => {
        const dx = x - d.x,
          dy = y - d.y;
        return (
          dx * dx + dy * dy <= d.r * d.r ||
          (d.ring !== undefined &&
            Math.abs(dx) <= d.r * 2 &&
            Math.abs(dy - dx * d.ring) <= d.r * 0.4)
        );
      });
  }

  /** stars twinkling in held steps, and shooting stars crossing now and then, screen-anchored @param {any} b @param {number} t @param {number} camX */
  function stars(b, t, camX) {
    const hidden = behindDiscs(camX),
      x0 = Math.floor(camX);
    b.style({ z: 0.985, emis: 0, shade: "flat", occ: 0 });
    for (let i = 0; i < 46; i++) {
      const x = x0 + Math.round(hash1(i, 61) * W),
        y = Math.round(2 + hash1(i, 62) * H * 0.3),
        u = held(cyc(t, 48 + (i % 6) * 16, hash1(i, 63)), 12);
      if (hidden(x, y) || u > 0.34) continue;
      const peak = u > 0.08 && u < 0.17;
      b.rect(x, y, 1, 1, SKY[9]);
      if (peak) {
        b.rect(x - 1, y, 1, 1, SKY[7]);
        b.rect(x + 1, y, 1, 1, SKY[7]);
        b.rect(x, y - 1, 1, 1, SKY[7]);
        b.rect(x, y + 1, 1, 1, SKY[7]);
      }
    }
    for (let i = 0; i < 3; i++) {
      const u = cyc(t, 4 + i * 2, hash1(i, 64)),
        dur = 0.012 * (6 / (4 + i * 2));
      if (u > dur) continue;
      const f = u / dur,
        sx = x0 + Math.round(W * (0.15 + 0.7 * hash1(i, 65)) + f * 70),
        sy = Math.round(H * (0.04 + 0.14 * hash1(i, 66)) + f * 28);
      for (let k = 0; k < 10; k++) {
        const x = sx - k * 2,
          y = sy - Math.round(k * 0.8);
        if (!hidden(x, y))
          b.rect(x, y, 2, 1, k < 2 ? SKY[9] : k < 5 ? SKY[8] : SKY[6]);
      }
    }
  }

  /** wisps drifting across the sky, screen-anchored, passing behind every planet and moon @param {any} b @param {number} t @param {number} camX */
  function clouds(b, t, camX) {
    const span = W + 160;
    const hidden = behindDiscs(camX);
    const row = (
      /** @type {number} */ x,
      /** @type {number} */ y,
      /** @type {number} */ len,
      /** @type {number} */ c,
    ) => {
      let s = -1;
      for (let k = 0; k <= len; k++) {
        const ok = k < len && !hidden(x + k, y);
        if (ok && s < 0) s = k;
        if (!ok && s >= 0) {
          b.rect(x + s, y, k - s, 1, c);
          s = -1;
        }
      }
    };
    b.style({ z: 0.985, emis: 0, shade: "flat", occ: 0 });
    for (let i = 0; i < 9; i++) {
      const sx =
          ((hash1(i, 41) * span + cyc(t, 2 + (i % 3)) * span) % span) - 80,
        y = Math.round(H * (0.08 + 0.36 * hash1(i, 42)));
      const len = Math.round(30 + 60 * hash1(i, 43)),
        x = Math.floor(camX) + Math.round(sx),
        lit = SKY[8 - (i % 2)];
      row(x, y, len, lit);
      row(x + Math.round(len * 0.15), y - 1, Math.round(len * 0.5), lit);
      row(x - Math.round(len * 0.12), y + 1, Math.round(len * 0.9), SKY[6]);
      row(x + Math.round(len * 0.2), y + 2, Math.round(len * 0.55), SKY[5]);
    }
  }

  return {
    /** @param {any} b @param {number} t @param {number} camX */
    draw(b, t, camX) {
      stars(b, t, camX);
      clouds(b, t, camX);
      flocks(b, t, camX);
      falls(b, t, camX);
      macaws(b, t, camX);
      animals(b, t, camX);
      swallows(b, t, camX);
      weather(b, t, camX);
    },
  };
}

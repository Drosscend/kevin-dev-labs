// @ts-check
// The far planes: the sky (gradient, stars, aurora, the ringed planet, clouds), the peaks (ranges, giant planets
// setting behind them, floating islands with falls) and the ruins plane (one colossal work per zone over a plateau).
import {
  cloudField,
  discBody,
  fogBank,
  hash1,
  lightCurtain,
  Plate,
  puffMass,
  ridgeline,
  skyGradient,
  starField,
  tileLayer,
} from "../engine/pixelcore.js";
import { both, despeckle, model, paintPlate } from "./kit.js";
import {
  AURORA,
  GAS,
  GIANT,
  PLANET,
  ROCK,
  RUIN,
  SKY,
  SNOW,
  WATER,
  ZONE_LEAF,
} from "./palette.js";
import { Z } from "./world.js";

/** @typedef {{ W: number, H: number, px: (n: number) => number, period: (name: string) => number, PLANE: Record<string, any>,
 *   world: ReturnType<import('./world.js').createWorld>, sun: number[], FALLS: { plane: string, x: number, top: number, bottom: number }[],
 *   DISCS: { plane: string, x: number, y: number, r: number, ring?: number }[], SEED: number }} Ctx */

/** a ring of points around a disc, the back or the front half @param {any} K @param {number} cx @param {number} cy @param {number} r
 * @param {number[]} ramp @param {boolean} front @param {number} [tilt] @param {number[]} [ks] */
function ring(
  K,
  cx,
  cy,
  r,
  ramp,
  front,
  tilt = -0.22,
  ks = [1.55, 1.62, 1.7, 1.85, 1.92],
) {
  for (let a = 0; a < 900; a++) {
    const t = (a / 900) * Math.PI * 2,
      s = Math.sin(t);
    if (front ? s < 0 : s >= 0) continue;
    for (const k of ks) {
      const ex = Math.cos(t) * r * k,
        ey = s * r * k * 0.16;
      K.put(
        Math.round(cx + ex * Math.cos(tilt) - ey * Math.sin(tilt)),
        Math.round(cy + ex * Math.sin(tilt) + ey * Math.cos(tilt)),
        k > 1.8 ? ramp[ramp.length - 3] : ramp[ramp.length - 2],
      );
    }
  }
}

/** @param {Ctx} c */
export function farStages(c) {
  const { H, px, period, PLANE, world, sun, FALLS, DISCS, SEED } = c;
  const leafId = (/** @type {number} */ z) => 20 + z;
  const leafMap = Object.fromEntries(
    ZONE_LEAF.map((r, z) => [leafId(z), [r, 4]]),
  );

  const sky = {
    name: "sky",
    paint(/** @type {any} */ ctx) {
      const K = ctx.layers.sky;
      skyGradient(K, 0, 0, K.w, K.h, SKY, {
        curve: 1.25,
        warp: 8,
        seam: 0,
        glow: { x: K.w * 0.12, y: K.h * 0.62, r: 170, ry: 90, steps: 3 },
        seed: SEED,
      });
      starField(
        K,
        0,
        0,
        K.w,
        Math.round(K.h * 0.24),
        [SKY[2], SKY[4], SKY[9]],
        {
          density: 8,
          bright: 0.05,
          seed: SEED,
          mask: (x, y) => Math.hypot(x - K.w * 0.72, y - K.h * 0.2) > 40,
        },
      );
      lightCurtain(K, {
        x0: 0,
        x1: K.w,
        y: Math.round(K.h * 0.03),
        len: px(60),
        tones: AURORA.slice(0, 4),
        seed: SEED + 2,
        dir: 1,
        amp: px(14),
        gaps: 0.45,
        slant: -0.25,
        streak: 3,
      });
      const cx = Math.round(K.w * 0.72),
        cy = Math.round(K.h * 0.2),
        r = px(40);
      ring(K, cx, cy, r, PLANET, false);
      discBody(K, cx, cy, r, PLANET, {
        light: [-1, 0.25],
        spots: 6,
        seed: SEED,
      });
      ring(K, cx, cy, r, PLANET, true);
      DISCS.push(
        { plane: "sky", x: cx, y: cy, r, ring: -0.22 },
        {
          plane: "sky",
          x: Math.round(K.w * 0.9),
          y: Math.round(K.h * 0.08),
          r: px(8),
        },
        {
          plane: "sky",
          x: Math.round(K.w * 0.36),
          y: Math.round(K.h * 0.07),
          r: px(4),
        },
      );
      discBody(
        K,
        Math.round(K.w * 0.9),
        Math.round(K.h * 0.08),
        px(8),
        PLANET,
        { light: [-1, 0.25], spots: 2, seed: SEED + 1 },
      );
      discBody(
        K,
        Math.round(K.w * 0.36),
        Math.round(K.h * 0.07),
        px(4),
        PLANET,
        { light: [-1, 0.25], spots: 0, seed: SEED + 3 },
      );
      const C = new Plate(K.w, K.h);
      cloudField(C, {
        top: Math.round(K.h * 0.34),
        bottom: Math.round(K.h * 0.5),
        cover: 0.4,
        cell: [120, 16],
        light: [-1, -0.4],
        tones: { shade: 1, body: 2, lit: 3, rim: 4 },
        seed: SEED + 4,
      });
      cloudField(C, {
        top: Math.round(K.h * 0.05),
        bottom: Math.round(K.h * 0.18),
        cover: 0.22,
        cell: [170, 8],
        light: [-1, -0.4],
        tones: { shade: 1, body: 2, lit: 3, rim: 4 },
        seed: SEED + 5,
      });
      C.flush(K, [SKY[5], SKY[6], SKY[8], SKY[9]]);
    },
  };

  const peaks = {
    name: "peaks",
    paint(/** @type {any} */ ctx) {
      const L = ctx.layers.peaks,
        per = period("peaks"),
        P = new Plate(L.w, L.h),
        seed = SEED + 10;
      const at = (/** @type {number} */ X) =>
        Math.round(world.layerOf(X, "peaks")) % per;
      L.brush({ occ: 0, z: 0.975 });
      const g = at(3150),
        gr = px(78);
      both(g, per, (X) =>
        discBody(L, X, Math.round(H * 0.33), gr, GIANT, {
          light: [-1, 0.25],
          spots: 5,
          seed: SEED + 7,
        }),
      );
      const s = at(5150),
        sr = px(44);
      both(s, per, (X) => {
        ring(
          L,
          X,
          Math.round(H * 0.22),
          sr,
          GAS,
          false,
          0.3,
          [1.5, 1.58, 1.66, 1.8],
        );
        discBody(L, X, Math.round(H * 0.22), sr, GAS, {
          light: [-1, 0.1],
          spots: 3,
          seed: SEED + 8,
        });
        ring(
          L,
          X,
          Math.round(H * 0.22),
          sr,
          GAS,
          true,
          0.3,
          [1.5, 1.58, 1.66, 1.8],
        );
      });
      const m = at(800);
      DISCS.push(
        { plane: "peaks", x: g, y: Math.round(H * 0.33), r: gr },
        { plane: "peaks", x: s, y: Math.round(H * 0.22), r: sr, ring: 0.3 },
        { plane: "peaks", x: m, y: Math.round(H * 0.33), r: px(26) },
      );
      both(m, per, (X) =>
        discBody(L, X, Math.round(H * 0.33), px(26), PLANET, {
          light: [-1, 0.25],
          spots: 3,
          seed: SEED + 9,
        }),
      );
      L.brush({ occ: 0, z: PLANE.peaks.z });
      const a = ridgeline(P, {
        base: 0.36,
        amp: 0.38,
        tone: 2,
        lightX: -1,
        freq: 0.0046,
        ridge: 0.75,
        slope: 2.6,
        seed,
        period: per,
      });
      const b = ridgeline(P, {
        base: 0.45,
        amp: 0.15,
        tone: 2,
        lightX: -1,
        freq: 0.012,
        ridge: 0.5,
        slope: 2,
        seed: seed + 1,
        period: per,
      });
      for (let x = 0; x < P.w; x++) {
        const X = world.worldOf(x % per, "peaks");
        const snowline =
          H *
          (0.3 +
            0.2 * world.weight(X, Z.winter) -
            0.12 * (world.weight(X, Z.jungle) + world.weight(X, Z.temple)));
        const top = Math.min(a[x], b[x]);
        if (top > snowline) continue;
        const depth =
          (snowline - top) * 0.6 +
          3 +
          4 * hash1(Math.floor((x % per) / 3), seed);
        for (let y = top; y < top + depth; y++) {
          const v = P.get(x, y);
          if (v) P.put(x, y, v === 5 ? 6 : 3);
        }
      }
      paintPlate(
        L,
        P,
        {
          2: [ROCK, 3],
          3: [SNOW, 3],
          4: [ROCK, 5],
          5: [ROCK, 2],
          6: [SNOW, 1],
        },
        per,
        seed,
        { course: 6, run: 30 },
      );
      model(L, P, sun, {
        round: 16,
        reach: 30,
        ledges: { every: 15, lip: 1, shade: 2, gaps: 0.6, wobble: 3 },
      });
      const I = new Plate(L.w, L.h);
      [
        [6560, 0.2, 70],
        [6880, 0.34, 46],
        [7260, 0.16, 90],
        [7520, 0.3, 40],
        [5980, 0.24, 34],
      ].forEach(([wx, ty, w], i) => {
        const x = at(wx),
          top = Math.round(H * ty),
          ww = px(w);
        both(x, per, (X) => island(I, X, top, ww, ww * 0.5, seed + 30 + i));
        if (ww < px(44)) return;
        const fx = Math.round(x + ww * (0.15 - 0.3 * hash1(i, seed + 23)));
        FALLS.push({
          plane: "peaks",
          x: fx,
          top,
          bottom: Math.round(H * 0.64),
        });
        both(fx, per, (X) => {
          for (let y = top; y < H * 0.64; y++)
            for (let k = 0; k < 4; k++)
              if (!I.get(X + k, y))
                I.put(X + k, y, (k + (y >> 2)) % 4 === 0 ? 6 : 5);
        });
      });
      L.brush({ occ: 0, z: PLANE.peaks.z - 0.012 });
      paintPlate(
        L,
        I,
        {
          2: [ROCK, 3],
          3: [ZONE_LEAF[Z.mystic], 6],
          4: [ZONE_LEAF[Z.mystic], 3],
          5: [SNOW, 3],
          6: [WATER, 2],
        },
        per,
        seed + 40,
        { course: 4, run: 12 },
      );
      model(L, I, sun, { round: 6 });
      despeckle(L);
      despeckle(L);
      despeckle(L);
      tileLayer(L, per);
    },
  };

  /** a floating island: green top, rock body tapering to a point, roots hanging
   * @param {Plate} P @param {number} cx @param {number} top @param {number} w @param {number} depth @param {number} seed */
  function island(P, cx, top, w, depth, seed) {
    const half = w / 2;
    for (let dx = -half; dx <= half; dx++) {
      const u = Math.abs(dx) / half,
        x = Math.round(cx + dx);
      const lip = Math.round(2 * hash1(Math.floor((dx + 99) / 5), seed));
      const bottom =
        top +
        depth *
          (1 - u * u) ** 0.8 *
          (0.75 + 0.25 * hash1(Math.floor((dx + 99) / 3), seed + 3));
      for (let y = Math.round(top - lip); y <= bottom; y++)
        P.put(x, y, y < top + 3 ? 3 : 2);
    }
    for (let i = 0; i < 6; i++) {
      const rx = Math.round(cx + (hash1(i, seed + 9) - 0.5) * w * 0.7),
        u = Math.abs(rx - cx) / half;
      const y0 = top + depth * (1 - u * u) ** 0.8 * 0.7;
      P.vspan(rx, y0, y0 + 6 + hash1(i, seed + 11) * 14, 4);
    }
    for (let k = 0; k < 4; k++)
      puffMass(
        P,
        cx + (k - 1.5) * w * 0.22,
        top - 2,
        w * 0.14,
        w * 0.08,
        { under: 4, body: 3, cap: 3 },
        seed + 50 + k,
      );
  }

  const ruins = {
    name: "ruins",
    paint(/** @type {any} */ ctx) {
      const L = ctx.layers.ruins,
        per = period("ruins"),
        P = new Plate(L.w, L.h),
        seed = SEED + 100;
      const at = (/** @type {number} */ X) =>
        Math.round(world.layerOf(X, "ruins")) % per;
      L.brush({ occ: 0 });
      const top = ridgeline(P, {
        base: 0.46,
        amp: 0.12,
        tone: 2,
        freq: 0.0035,
        ridge: 0.15,
        slope: 3,
        seed,
        period: per,
      });
      const gy = (/** @type {number} */ x) =>
        top[Math.max(0, Math.min(P.w - 1, Math.round(x)))];
      const canopy = (
        /** @type {number} */ x0,
        /** @type {number} */ x1,
        /** @type {number} */ z,
        /** @type {number} */ s,
      ) => {
        for (let x = x0, i = 0; x < x1; i++) {
          const r = px(5 + 5 * hash1(i, s));
          puffMass(
            P,
            x,
            gy(x) - r * 0.3,
            r * 1.2,
            r * 0.8,
            { under: leafId(z), body: leafId(z), cap: leafId(z) },
            s + i,
          );
          x += r * 1.3;
        }
      };

      // jungle: tepuis, flat-topped cliffs crowned with forest, falls down their faces
      [
        [380, 120, 0.26],
        [760, 90, 0.34],
        [1080, 70, 0.4],
      ].forEach(([wx, w, t], i) => {
        const x = at(wx),
          ww = px(w),
          tp = Math.round(H * t);
        both(x, per, (X) => {
          const g = gy(X) + 4;
          for (let y = tp; y < g; y++) {
            const hw =
              (ww / 2) *
                (1 + 0.06 * (hash1(Math.floor(y / 6), seed + i) - 0.5)) +
              (y - tp) * 0.18;
            P.hspan(
              X - hw + 4 * (hash1(Math.floor(y / 9), seed + 4 + i) - 0.5),
              X + hw,
              y,
              2,
            );
          }
          for (let k = -2; k <= 2; k++)
            puffMass(
              P,
              X + k * ww * 0.2,
              tp - 1,
              ww * 0.16,
              px(5),
              {
                under: leafId(Z.jungle),
                body: leafId(Z.jungle),
                cap: leafId(Z.jungle),
              },
              seed + 10 + i * 7 + k,
            );
          const fx = Math.round(X + ww * (0.1 + 0.2 * hash1(i, seed + 2)));
          for (let y = tp + 2; y < g; y++) P.rect(fx, y, 3, 1, 9);
        });
        FALLS.push({
          plane: "ruins",
          x: Math.round(x + ww * (0.1 + 0.2 * hash1(i, seed + 2))),
          top: tp + 2,
          bottom: gy(x) + 2,
        });
      });

      // temple: a stepped pyramid with a shrine, overgrown
      [
        [1800, 170, 100],
        [2240, 90, 56],
      ].forEach(([wx, w, h], i) => {
        const x = at(wx),
          ww = px(w),
          hh = px(h),
          tiers = 6 + i;
        both(x, per, (X) => {
          const g = gy(X) + 3;
          for (let k = 0; k < tiers; k++) {
            const tw = ww * (1 - (k / tiers) * 0.72),
              y0 = g - (hh / tiers) * (k + 1);
            P.rect(
              Math.round(X - tw / 2),
              Math.round(y0),
              Math.round(tw),
              Math.ceil(hh / tiers),
              4,
            );
            P.rect(
              Math.round(X - tw / 2),
              Math.round(y0),
              Math.round(tw),
              1,
              3,
            );
            if (hash1(k, seed + 30 + i) < 0.7)
              puffMass(
                P,
                X + (hash1(k, seed + 31 + i) - 0.5) * tw,
                y0,
                px(6),
                px(3),
                {
                  under: leafId(Z.temple),
                  body: leafId(Z.temple),
                  cap: leafId(Z.temple),
                },
                seed + 40 + k,
              );
            for (let v = 0; v < 3; v++) {
              const vx = Math.round(
                X + (hash1(k * 5 + v, seed + 33 + i) - 0.5) * tw * 0.9,
              );
              if (Math.abs(vx - X) > ww * 0.07)
                P.vspan(
                  vx,
                  y0,
                  y0 + 2 + hash1(k * 5 + v, seed + 34 + i) * (hh / tiers) * 1.6,
                  leafId(Z.temple),
                );
            }
          }
          const sw = Math.round(ww * 0.12);
          for (let y = Math.round(g - hh); y < g; y++)
            P.hspan(X - sw / 2, X + sw / 2, y, y & 1 ? 3 : 4);
          const st = Math.round(ww * 0.2),
            sy = Math.round(g - hh - px(16));
          P.rect(Math.round(X - st / 2), sy, st, px(16), 4);
          P.rect(Math.round(X - st / 2 - 2), sy - 2, st + 4, 3, 3);
          P.rect(Math.round(X - 2), sy + px(6), 5, px(10), 5);
        });
      });

      // autumn: a long aqueduct
      [
        [2700, 260],
        [3400, 160],
      ].forEach(([wx, span], i) => {
        const x0 = at(wx),
          sp = px(span),
          hgt = px(64 + 20 * i),
          bay = px(26);
        both(x0, per, (X) => {
          const ground = gy(X + sp / 2),
            y0 = ground - hgt,
            colW = Math.round(bay * 0.3),
            beam = px(7),
            end = X + sp;
          P.rect(X, y0, sp, beam, 4);
          for (let cx = X; cx < end; cx += bay) {
            P.rect(cx, y0, colW, hgt + 6, 4);
            const ax = cx + colW,
              aw = bay - colW,
              r = aw / 2,
              acy = y0 + beam + r;
            if (cx + bay < end) {
              P.rect(ax, y0 + beam, aw, Math.ceil(r), 4);
              for (let yy = 0; yy <= r; yy++) {
                const hw = Math.sqrt(Math.max(0, r * r - yy * yy));
                P.hspan(ax + r - hw, ax + r + hw - 1, acy - yy, 0);
              }
            }
          }
          for (let cx = X; cx < end; cx += px(4))
            if (hash1(cx, seed + 1) > 0.45)
              P.vspan(cx, y0 - 1 - hash1(cx, seed) * 4, y0, leafId(Z.autumn));
        });
      });

      // winter: a fortress on a rocky crag, curtain walls between towers, a keep with a roof, snow on every top
      const fort = at(4350),
        fw = px(260);
      both(fort, per, (X) => {
        const base =
            Math.min(...[0, 0.25, 0.5, 0.75, 1].map((u) => gy(X + u * fw))) -
            px(26),
          m = px(70);
        for (let dx = -m; dx <= fw + m; dx++) {
          const x = X + dx,
            out = dx < 0 ? -dx / m : dx > fw ? (dx - fw) / m : 0;
          const jag =
            3 * (hash1(Math.floor((dx + 999) / 4), seed + 63) - 0.5) +
            5 * (hash1(Math.floor((dx + 999) / 13), seed + 64) - 0.5);
          const top = Math.round(
            base +
              2 +
              out * out * (gy(x) - base + 6) +
              (out > 0 ? jag : jag * 0.3),
          );
          for (let y = top; y < gy(x) + 6; y++) P.put(x, y, 2);
          if (out > 0 && out < 0.9 && hash1(dx >> 2, seed + 65) < 0.35)
            P.put(x, top - 1, 8);
        }
        for (let k = 0; k < 7; k++) {
          const sx = Math.round(X - m * 0.6 + k * px(9)),
            sy = Math.round(base + 4 + k * px(4));
          P.rect(sx, sy, px(10), 1, 3);
        }
        const wallH = px(30),
          wy = base - wallH;
        P.rect(X, wy, fw, wallH + 3, 4);
        for (let cx = X; cx < X + fw; cx += 5) P.rect(cx, wy - 3, 3, 3, 4);
        for (let cx = X + px(12); cx < X + fw - px(8); cx += px(15))
          P.rect(cx, wy + px(8), 1, px(6), 5);
        for (let cx = X + px(30); cx < X + fw; cx += px(52))
          P.rect(cx, wy + px(4), px(4), wallH - px(4), 3);
        const gx = Math.round(X + fw * 0.5),
          gw = px(14),
          gh = px(18);
        P.rect(gx - gw / 2, base - gh, gw, gh, 5);
        for (let yy = 0; yy < gw / 2; yy++) {
          const hw = Math.sqrt(Math.max(0, (gw / 2) ** 2 - yy * yy));
          P.hspan(gx - hw, gx + hw, base - gh - yy, 5);
        }
        [0, 0.22, 0.74, 0.96].forEach((u, k) => {
          const tx = Math.round(X + u * fw),
            tw = px(18 + 6 * hash1(k, seed + 60)),
            th = px(56 + 26 * hash1(k, seed + 61)),
            broken = hash1(k, seed + 62) < 0.35;
          P.rect(tx - tw / 2, base - th, tw, th + 3, 4);
          P.rect(tx - tw / 2 - 1, base - th + px(6), tw + 2, 2, 3);
          if (broken)
            for (let dx = 0; dx < tw; dx++)
              P.vspan(
                tx - tw / 2 + dx,
                base - th,
                base - th + 2 + hash1(dx, seed + k) * px(14),
                0,
              );
          else {
            for (let dx = -2; dx < tw + 2; dx += 4)
              P.rect(tx - tw / 2 + dx, base - th - 4, 2, 4, 4);
            if (k & 1) {
              const rh = px(22);
              for (let yy = 0; yy < rh; yy++) {
                const hw = (tw / 2 + 2) * (1 - yy / rh);
                P.hspan(tx - hw, tx + hw, base - th - 4 - yy, 5);
              }
            }
          }
          for (let wy2 = base - th + px(12); wy2 < base - px(10); wy2 += px(14))
            P.rect(tx - 1, wy2, 2, px(5), 5);
        });
        const kx = Math.round(X + fw * 0.5),
          kw = px(46),
          kh = px(96);
        P.rect(kx - kw / 2, base - kh, kw, kh - gh - px(4), 4);
        P.rect(kx - kw / 2 - 2, base - kh + px(10), kw + 4, 2, 3);
        for (let dx = -2; dx < kw + 2; dx += 5)
          P.rect(kx - kw / 2 + dx, base - kh - 4, 3, 4, 4);
        for (const ox of [-0.25, 0.25]) {
          const tx = Math.round(kx + ox * kw),
            rh = px(30),
            tw = px(10);
          P.rect(tx - tw / 2, base - kh - px(14), tw, px(14), 4);
          for (let yy = 0; yy < rh; yy++) {
            const hw = (tw / 2 + 2) * (1 - yy / rh);
            P.hspan(tx - hw, tx + hw, base - kh - px(14) - yy, 5);
          }
        }
        for (let r2 = 0; r2 < 3; r2++)
          for (let c2 = 0; c2 < 3; c2++)
            P.rect(
              kx - kw / 2 + px(8) + c2 * px(14),
              base - kh + px(18) + r2 * px(16),
              2,
              px(6),
              5,
            );
      });

      // spring: a great natural arch with blossom on its back
      const arch = at(5800),
        ar = px(70);
      both(arch, per, (X) => {
        const g = gy(X) + 4;
        for (let y = g - ar * 1.3; y < g; y++)
          for (let dx = -ar * 1.25; dx <= ar * 1.25; dx++) {
            const yy = (g - y) / 1.3,
              d = Math.hypot(dx, yy * 1.0);
            const thick = ar * (0.32 + 0.06 * Math.sin(dx * 0.08));
            if (d < ar * 1.12 && d > ar * 1.12 - thick) P.put(X + dx, y, 2);
            if (
              Math.abs(dx) > ar * 0.8 &&
              Math.abs(dx) < ar * 1.12 &&
              y > g - ar * 0.6
            )
              P.put(X + dx, y, 2);
          }
        canopy(X - ar, X + ar, Z.spring, seed + 70);
        for (let k = 0; k < 9; k++)
          puffMass(
            P,
            X + (k - 4) * ar * 0.24,
            g -
              ar * 1.3 * Math.sqrt(Math.max(0.05, 1 - ((k - 4) / 4.6) ** 2)) -
              2,
            px(9),
            px(5),
            {
              under: leafId(Z.spring),
              body: leafId(Z.spring),
              cap: leafId(Z.spring),
            },
            seed + 80 + k,
          );
      });

      // mystic: a standing stone ring and floating shards
      [
        [6900, 46],
        [7350, 28],
      ].forEach(([wx, rr], i) => {
        const x = at(wx),
          R = px(rr);
        both(x, per, (X) => {
          const g = gy(X) + 2,
            cy = g - R - px(10);
          for (let y = cy - R - 2; y <= cy + R + 2; y++)
            for (let dx = -R - 2; dx <= R + 2; dx++) {
              const d = Math.hypot(dx, y - cy);
              if (d <= R && d > R * 0.74) P.put(X + dx, y, 4);
            }
          P.rect(X - R * 0.5, g - px(12), R, px(12), 4);
          for (let k = 0; k < 5; k++) {
            const sx = X + (hash1(k, seed + 90 + i) - 0.5) * R * 3,
              sy = cy - R * (0.6 + 0.8 * hash1(k, seed + 91 + i)),
              ss = px(3 + 5 * hash1(k, seed + 92 + i));
            P.poly(
              [sx - ss, sy, sx, sy - ss * 0.6, sx + ss, sy, sx, sy + ss * 1.6],
              2,
            );
          }
        });
      });

      // the plateau's own forest, in each zone's colour
      for (let x = 0, i = 0; x < per; i++) {
        const z = world.zone(x, "ruins", hash1(i, seed + 5)),
          r = px(4 + 5 * hash1(i, seed + 6));
        if (hash1(i, seed + 7) < 0.7)
          both(x, per, (X) =>
            puffMass(
              P,
              X,
              gy(X) + 2,
              r * 1.4,
              r * 0.8,
              { under: leafId(z), body: leafId(z), cap: leafId(z) },
              seed + 300 + i,
            ),
          );
        x += Math.round(r * (1.6 + 1.6 * hash1(i, seed + 8)));
      }
      for (let x = 0; x < P.w; x++) {
        const X = world.worldOf(x % per, "ruins");
        if (hash1(x >> 1, seed + 3) > world.weight(X, Z.winter) * 1.2) continue;
        for (let y = 0; y < P.h; y++) {
          const v = P.get(x, y);
          if (v) {
            if (v !== 9) {
              P.put(x, y, 8);
              P.put(x, y + 1, 8);
            }
            break;
          }
        }
      }
      paintPlate(
        L,
        P,
        {
          2: [ROCK, 4],
          3: [RUIN, 5],
          4: [RUIN, 4],
          5: [RUIN, 1],
          8: [SNOW, 3],
          9: [WATER, 2],
          ...leafMap,
        },
        per,
        seed,
        { course: 7, run: 20, align: "rows" },
      );
      model(L, P, sun, {
        round: 6,
        bumps: [
          [0.02, 6],
          [0.07, 3],
        ],
        ledges: { every: 9, lip: 1, shade: 1, gaps: 0.3, wobble: 0 },
      });
      const F = new Plate(L.w, L.h);
      fogBank(F, {
        top: Math.round(H * 0.5),
        depth: px(14),
        seed: seed + 50,
        tones: { deep: 1, body: 2, lit: 3 },
      });
      both(fort, per, (X) => {
        for (let x = X - px(40); x < X + fw + px(40); x++)
          for (let y = 0; y < F.h; y++) F.put(x, y, 0);
      });
      F.flush(L.brush({ occ: 0, z: PLANE.ruins.z - 0.02 }), [
        SKY[6],
        SKY[7],
        SKY[8],
      ]);
      despeckle(L);
      despeckle(L);
      despeckle(L);
      tileLayer(L, per);
    },
  };

  return [sky, peaks, ruins];
}

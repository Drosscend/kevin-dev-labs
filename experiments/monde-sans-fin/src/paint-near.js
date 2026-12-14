// @ts-check
// The near planes: the great forested hills, the dense mid wood (the forest roof in the jungle and the mystic woods),
// the play plane (rolling ground with big hills, trees, undergrowth, ruins, flowers, lianas) and the near frame of
// bushes, trunks and hanging canopy.
import {
  bakeOcclusion,
  column,
  fogBank,
  frameLeaves,
  hash1,
  hash2,
  OCC_CAST,
  Plate,
  puffMass,
  ridgeline,
  tileLayer,
  treeTrunk,
} from "../engine/pixelcore.js";
import {
  both,
  broadleaf,
  despeckle,
  fern,
  liana,
  model,
  paintPlate,
  palm,
  pine,
  snapNormals,
} from "./kit.js";
import {
  BARK,
  BIRCH,
  FLOWER,
  GLOW,
  GRASS,
  LEAF_A,
  LEAF_J,
  LEAF_M,
  LEAF_S,
  LEAF_W,
  MOSS,
  ROCK,
  RUIN,
  SKY,
  SNOW,
  ZONE_LEAF,
} from "./palette.js";
import { Z } from "./world.js";

/** @param {import('./paint-far.js').Ctx} c */
export function nearStages(c) {
  const { H, px, period, PLANE, world, sun, SEED } = c;
  /** three leaf tones per zone: under, body, cap */
  const leaf = (/** @type {number} */ z) => ({
    under: 30 + z * 3,
    body: 31 + z * 3,
    cap: 32 + z * 3,
  });
  /** @type {Record<number, any[]>} */
  const LEAVES = {};
  ZONE_LEAF.forEach((r, z) => {
    LEAVES[30 + z * 3] = [r, 2];
    LEAVES[31 + z * 3] = [r, 3];
    LEAVES[32 + z * 3] = [r, 5];
  });
  const PINE = { body: 50, cap: 51, trunk: 52 },
    PINE_MAP = {
      50: [LEAF_W, 2],
      51: [SNOW, 2],
      52: [BARK, 1],
      53: [LEAF_W, 3],
      54: [SNOW, 2],
    };

  /** a tree of zone z on a layer, foot at (X, y), size h @param {any} L @param {number} z @param {number} X @param {number} y @param {number} h @param {number} s @param {Plate} [PP] */
  function tree(L, z, X, y, h, s, PP) {
    const r = hash1(s, 7);
    if (z === Z.winter) {
      if (r < 0.75 && PP) pine(PP, X, y, h * 0.8, h * 0.36, PINE, s);
      else
        treeTrunk(L, {
          x: X,
          y,
          h: h * 0.8,
          w: Math.max(3, h * 0.06),
          lean: (r - 0.5) * h * 0.2,
          flare: 2,
          limbs: 6,
          reach: 0.34,
          ramp: r < 0.88 ? BIRCH : BARK,
          seed: s,
        });
      return;
    }
    if ((z === Z.temple && r < 0.6) || (z === Z.jungle && r < 0.18)) {
      palm(L, { x: X, y, h, ramp: LEAF_J, bark: BARK, seed: s });
      return;
    }
    const ramp =
      z === Z.autumn
        ? r < 0.3
          ? LEAF_J.slice(1)
          : LEAF_A
        : z === Z.spring
          ? r < 0.55
            ? LEAF_S
            : LEAF_J.slice(1)
          : z === Z.mystic
            ? LEAF_M
            : LEAF_J;
    const big = z === Z.jungle || z === Z.mystic;
    return broadleaf(L, {
      x: X,
      y,
      h,
      w: Math.max(4, h * (big ? 0.085 : 0.07)),
      ramp,
      bark: z === Z.autumn && r > 0.8 ? BIRCH : BARK,
      seed: s,
      crown: h * (big ? 0.2 : 0.26),
      flare: big ? h * 0.08 : undefined,
      knees: big ? 3 : 1,
      limbs: big ? 5 : 4,
      lean: (r - 0.5) * h * 0.12,
      gaps: z === Z.spring ? 0.1 : 0.14,
    });
  }

  const hills = {
    name: "hills",
    paint(/** @type {any} */ ctx) {
      const L = ctx.layers.hills,
        per = period("hills"),
        P = new Plate(L.w, L.h),
        seed = SEED + 200;
      L.brush({ occ: 0 });
      const top = ridgeline(P, {
        base: 0.6,
        amp: 0.17,
        tone: 2,
        freq: 0.0052,
        ridge: 0.35,
        slope: 1.6,
        seed,
        period: per,
      });
      for (let x = 0; x < P.w; x++)
        for (let y = top[x]; y < H; y++)
          if (P.get(x, y) === 2) {
            const z = world.zoneWavy(x % per, y, "hills");
            P.put(x, y, z === Z.winter ? 54 : leaf(z).under);
          }
      for (let x = 0, i = 0; x < per; i++) {
        const z = world.zone(x, "hills", hash1(i, seed + 3)),
          r = px(7 + 8 * hash1(i, seed + 1));
        if (z === Z.winter) {
          const h = px(16 + 14 * hash1(i, seed + 4));
          both(x, per, (X) =>
            pine(
              P,
              X,
              top[x] + 4 + hash1(i, seed + 6) * 10,
              h,
              h * 0.42,
              PINE,
              seed + i,
            ),
          );
          x += Math.round(h * (0.25 + 0.3 * hash1(i, seed + 2)));
        } else {
          both(x, per, (X) =>
            puffMass(
              P,
              X,
              top[x] + r * 0.3 + hash1(i, seed + 6) * 8,
              r * 1.3,
              r,
              leaf(z),
              seed + i,
              { lightX: -1 },
            ),
          );
          x += Math.round(r * (0.9 + 0.6 * hash1(i, seed + 2)));
        }
      }
      paintPlate(L, P, { ...LEAVES, ...PINE_MAP }, per, seed, {
        course: 4,
        run: 10,
      });
      model(L, P, sun, {
        round: 8,
        bumps: [
          [0.03, 4],
          [0.09, 2],
        ],
      });
      for (let x = 30, i = 0; x < per; i++) {
        const z = world.zone(x, "hills", hash1(i, seed + 13));
        if (z !== Z.winter) {
          const h = px(
            70 +
              70 *
                hash1(i, seed + 6) *
                (z === Z.jungle || z === Z.mystic ? 1.4 : 0.8),
          );
          L.brush({ occ: 0, z: PLANE.hills.z - 0.015 });
          both(x, per, (X) => tree(L, z, X, top[x] + 8, h, seed + 60 + i));
        }
        x += px(120 + 200 * hash1(i, seed + 14));
      }
      const M = new Plate(L.w, L.h);
      fogBank(M, {
        top: Math.round(H * 0.7),
        depth: px(18),
        seed: seed + 9,
        tones: { deep: 1, body: 2, lit: 3 },
      });
      M.flush(L.brush({ occ: 0, z: PLANE.hills.z - 0.03 }), [
        SKY[5],
        SKY[6],
        SKY[7],
      ]);
      snapNormals(L, 24);
      despeckle(L);
      despeckle(L);
      despeckle(L);
      tileLayer(L, per);
    },
  };

  const wood = {
    name: "wood",
    paint(/** @type {any} */ ctx) {
      const L = ctx.layers.wood,
        per = period("wood"),
        P = new Plate(L.w, L.h),
        seed = SEED + 300;
      const at = (/** @type {number} */ X) =>
        Math.round(world.layerOf(X, "wood")) % per;
      L.brush({ occ: 0 });
      const top = ridgeline(P, {
        base: 0.65,
        amp: 0.1,
        tone: 2,
        freq: 0.006,
        ridge: 0.2,
        slope: 1.4,
        seed,
        period: per,
      });
      const gy = (/** @type {number} */ x) =>
        top[Math.max(0, Math.min(P.w - 1, Math.round(x)))];
      for (let x = 0; x < P.w; x++)
        for (let y = top[x]; y < H; y++) {
          const z = world.zoneWavy(x % per, y, "wood");
          P.put(x, y, z === Z.winter ? 54 : leaf(z).under);
        }
      // the temple's mid pyramid, half swallowed
      const tx = at(2150),
        tw = px(130),
        th = px(80);
      both(tx, per, (X) => {
        const g = gy(X) + 4;
        for (let k = 0; k < 5; k++) {
          const w = tw * (1 - k * 0.17),
            y0 = g - (th / 5) * (k + 1);
          P.rect(
            Math.round(X - w / 2),
            Math.round(y0),
            Math.round(w),
            Math.ceil(th / 5),
            60,
          );
          P.rect(Math.round(X - w / 2), Math.round(y0), Math.round(w), 1, 61);
        }
        for (let y = g - th; y < g; y++)
          P.hspan(X - 6, X + 6, y, y & 1 ? 61 : 60);
        P.rect(X - px(12), g - th - px(14), px(24), px(14), 60);
        P.rect(X - 3, g - th - px(9), 6, px(9), 62);
        for (let k = 0; k < 7; k++)
          puffMass(
            P,
            X + (hash1(k, seed + 40) - 0.5) * tw,
            g - th * hash1(k, seed + 41),
            px(7),
            px(4),
            leaf(Z.temple),
            seed + 50 + k,
          );
      });
      for (let x = 0, i = 0; x < per; i++) {
        const z = world.zone(x, "wood", hash1(i, seed + 3)),
          r = px(6 + 7 * hash1(i, seed + 1));
        if (z !== Z.winter)
          both(x, per, (X) =>
            puffMass(
              P,
              X,
              gy(X) + 2,
              r * 1.5,
              r * 0.8,
              leaf(z),
              seed + 100 + i,
            ),
          );
        x += Math.round(r * (1.3 + hash1(i, seed + 2)));
      }
      const PP = new Plate(L.w, L.h);
      paintPlate(
        L,
        P,
        { ...LEAVES, ...PINE_MAP, 60: [RUIN, 2], 61: [RUIN, 3], 62: [RUIN, 0] },
        per,
        seed,
        { course: 4, run: 10, align: "rows" },
      );
      model(L, P, sun, {
        round: 6,
        bumps: [
          [0.03, 5],
          [0.09, 2],
        ],
      });
      L.brush({ occ: 0, z: PLANE.wood.z - 0.004 });
      both(tx, per, (X) => {
        const g = gy(X) + 4;
        for (let k = 0; k < 9; k++) {
          const tier = Math.floor(hash1(k, seed + 45) * 4),
            w = tw * (1 - tier * 0.17),
            y0 = Math.round(g - (th / 5) * (tier + 1));
          liana(
            L,
            Math.round(X + (hash1(k, seed + 46) - 0.5) * w * 0.9),
            y0,
            Math.round(px(8) + px(18) * hash1(k, seed + 47)),
            [LEAF_J[2], LEAF_J[3], LEAF_J[4]],
            seed + 700 + k,
          );
        }
      });
      for (let x = 10, i = 0; x < per; i++) {
        const z = world.zone(x, "wood", hash1(i, seed + 13)),
          dense = z === Z.jungle || z === Z.mystic;
        const giant = dense && hash1(i, seed + 16) < 0.4;
        const h = giant
          ? px(230 + 60 * hash1(i, seed + 6))
          : px(55 + 55 * hash1(i, seed + 6));
        L.brush({
          occ: 0,
          z: PLANE.wood.z - 0.01 - 0.02 * hash1(i, seed + 15),
        });
        both(x, per, (X) => {
          tree(L, z, X, gy(X) + 6, h, seed + 400 + i, PP);
          if (dense)
            for (let k = 0; k < 4; k++)
              liana(
                L,
                X + (hash1(k, seed + i) - 0.5) * h * 0.4,
                Math.round(gy(X) - h * 0.85),
                Math.round(h * (0.2 + 0.4 * hash1(k + 4, seed + i))),
                [LEAF_J[2], LEAF_J[3], LEAF_J[4]],
                seed + i * 9 + k,
              );
        });
        x += Math.round(
          px(dense ? 26 : 40) + px(dense ? 30 : 60) * hash1(i, seed + 14),
        );
      }
      L.brush({ occ: 0, z: PLANE.wood.z - 0.012 });
      paintPlate(L, PP, PINE_MAP, per, seed + 7, { course: 3, run: 8 });
      model(L, PP, sun, { round: 4 });
      snapNormals(L, 24);
      despeckle(L);
      despeckle(L);
      despeckle(L);
      tileLayer(L, per);
    },
  };

  const COVER = {
    [Z.jungle]: [GRASS, 2],
    [Z.temple]: [GRASS, 3],
    [Z.autumn]: [LEAF_A, 3],
    [Z.winter]: [SNOW, 3],
    [Z.spring]: [GRASS, 4],
    [Z.mystic]: [MOSS, 3],
  };
  const BODY = {
    [Z.jungle]: [LEAF_J, 3],
    [Z.temple]: [GRASS, 2],
    [Z.autumn]: [LEAF_A, 2],
    [Z.winter]: [SNOW, 1],
    [Z.spring]: [GRASS, 3],
    [Z.mystic]: [MOSS, 1],
  };

  const surface = {
    name: "surface",
    paint(/** @type {any} */ ctx) {
      const L = ctx.layers.surface,
        per = period("surface"),
        seed = SEED + 400;
      const gy = (/** @type {number} */ x) => world.groundY(x);

      // trees behind the ground's crest
      const PP = new Plate(L.w, L.h),
        pods = /** @type {number[]} */ ([]);
      for (let x = 0, i = 0; x < per; i++) {
        const z = world.zone(x, "surface", hash1(i, seed + 3));
        const tall = z === Z.jungle || z === Z.mystic;
        const h = px(
          (tall ? 150 : z === Z.winter ? 80 : z === Z.temple ? 75 : 100) +
            (z === Z.temple ? 60 : 90) * hash1(i, seed + 4),
        );
        L.brush({ occ: 0, z: 0.47 + 0.02 * hash1(i, seed + 5) });
        both(x, per, (X) => {
          const tr = tree(L, z, X, gy(X) + 4, h, seed + 1000 + i, PP);
          if (z === Z.mystic && tr) pods.push(...tr.tips, tr.top[0], tr.top[1]);
        });
        x += Math.round(
          px(tall ? 50 : z === Z.temple ? 110 : 70) +
            px(tall ? 60 : z === Z.temple ? 150 : 110) * hash1(i, seed + 6),
        );
      }
      for (let k = 0; k < pods.length; k += 2)
        for (let j = 0; j < 3; j++) {
          const px0 = Math.round(
              pods[k] + (hash1(k + j, seed + 70) - 0.5) * px(36),
            ),
            py0 = Math.round(
              pods[k + 1] + px(6) + hash1(k + j, seed + 71) * px(12),
            ),
            len = 3 + Math.round(hash1(k + j, seed + 72) * 8);
          L.brush({ occ: 0, z: 0.455, emis: 0, nx: 0, ny: 0 });
          for (let d = 0; d < len; d++) L.put(px0, py0 + d, MOSS[1]);
          L.brush({ emis: 110 });
          L.put(px0, py0 + len, GLOW[1]);
          L.put(px0 + 1, py0 + len, GLOW[1]);
          L.put(px0, py0 + len + 1, GLOW[2]);
          L.put(px0 + 1, py0 + len + 1, GLOW[1]);
          L.put(px0, py0 + len + 2, GLOW[1]);
        }
      L.brush({ emis: 0 });
      L.brush({ occ: 0, z: 0.465 });
      paintPlate(L, PP, PINE_MAP, per, seed + 7, { course: 3, run: 8 });
      model(L, PP, sun, { round: 5 });

      // the ground: a cover of grass, leaves, snow or moss over soil with strata and stones
      const G = new Plate(L.w, L.h);
      for (let x = 0; x < L.w; x++) {
        const xm = x % per,
          g = gy(xm);
        const cov = 3 + Math.round(3 * hash1(xm >> 3, seed + 1));
        const blade =
          hash2(xm, 1, seed + 2) < 0.45
            ? Math.round(1 + 3 * hash2(xm >> 1, 2, seed + 2))
            : 0;
        for (let y = g - blade; y < H; y++) {
          const d = y - g,
            z = world.zoneWavy(xm, y, "surface");
          let t = d < cov ? 70 + z : 76 + z;
          if (d >= cov) {
            const n = hash2(xm >> 1, y >> 1, seed + 5),
              m = hash2((xm + (y >> 2)) >> 3, y >> 3, seed + 4);
            if (n > 0.8 && m > 0.35) t = 70 + z;
          }
          G.put(x, y, t);
        }
      }
      for (let x = 0, i = 0; x < per; i++) {
        const r = px(3 + 5 * hash1(i, seed + 11)),
          X = x;
        both(x, per, (Xs) => {
          const y = gy(X) + r + 2 + Math.round(hash1(i, seed + 12) * 30);
          G.ellipse(
            Xs,
            y,
            r * 1.4,
            r,
            world.zoneAt(X, 0.5) === Z.winter ? 83 : 82,
          );
          G.ellipse(
            Xs - r * 0.3,
            y - r * 0.7,
            r * 0.9,
            r * 0.35,
            70 + world.zoneAt(X, 0.5),
          );
        });
        x += px(30 + 90 * hash1(i, seed + 13));
      }
      L.brush({ occ: 0, z: 0.44 });
      paintPlate(
        L,
        G,
        {
          ...Object.fromEntries(
            Object.entries(COVER).map(([z, v]) => [70 + +z, v]),
          ),
          ...Object.fromEntries(
            Object.entries(BODY).map(([z, v]) => [76 + +z, v]),
          ),
          82: [RUIN, 2],
          83: [ROCK, 3],
        },
        per,
        seed + 8,
        { course: 3, run: 14 },
      );
      model(L, G, sun, {
        round: 10,
        bumps: [
          [0.02, 6],
          [0.08, 2],
        ],
      });

      // ruins on the ground
      const R = new Plate(L.w, L.h);
      const SPOTS = [
        [260, "idol"],
        [700, "fallen"],
        [1050, "stele"],
        [1500, "head"],
        [1720, "stairs"],
        [1900, "stele"],
        [2150, "head"],
        [2380, "stele"],
        [2750, "gate"],
        [3150, "fallen"],
        [3480, "columns"],
        [4000, "menhir"],
        [4250, "gate"],
        [4700, "menhir"],
        [4780, "menhir"],
        [5300, "columns"],
        [5650, "statue"],
        [6050, "columns"],
        [6600, "rune"],
        [6820, "rune"],
        [7150, "idol"],
        [7480, "rune"],
      ];
      /** @type {number[][]} */ const RUNES = [];
      for (const [wx, kind] of /** @type {[number, string][]} */ (SPOTS)) {
        const s = seed + wx;
        both(wx, per, (X) => {
          const g = gy(X) + 3;
          if (kind === "head") head(R, X, g, px(46 + 14 * hash1(1, s)), s);
          else if (kind === "stele" || kind === "rune" || kind === "menhir") {
            const w = px(kind === "menhir" ? 12 : 14),
              h = px(kind === "menhir" ? 40 : 46) * (0.8 + 0.4 * hash1(2, s)),
              lean = (hash1(3, s) - 0.5) * 6;
            for (let y = 0; y < h; y++) {
              const v = y / h,
                hw =
                  (w / 2) *
                  (kind === "menhir" ? 1 - v * v * 0.6 : 1) *
                  (y > h - 3 ? 0.8 : 1);
              R.hspan(X - hw + lean * v, X + hw + lean * v, g - y, 90);
            }
            if (kind !== "menhir")
              for (let gyy = g - h + 6; gyy < g - 6; gyy += 5)
                for (let gx = -w / 2 + 3; gx < w / 2 - 3; gx += 4)
                  if (hash2(gx, gyy, s) < 0.7) {
                    R.rect(X + gx, gyy, 2, 2, 91);
                    if (kind === "rune") RUNES.push([X + gx, gyy]);
                  }
            if (kind === "menhir")
              R.rect(X - w / 2 + 1, g - h - 1, w - 1, 2, 93);
            puffMass(
              R,
              X - w * 0.3,
              g - h * 0.95,
              w * 0.4,
              px(3),
              { under: 92, body: 92, cap: 92 },
              s + 5,
            );
          } else if (kind === "fallen") {
            const len = px(70),
              r = px(9);
            for (let dx = 0; dx < len; dx += px(14)) {
              R.rect(X + dx, g - r * 2, px(13), r * 2, 90);
              R.rect(X + dx + px(13), g - r * 2, 1, r * 2, 91);
            }
            column(R, {
              x: X + len + 6,
              w: r * 2,
              top: g - px(30),
              bottom: g,
              tone: 90,
              seam: 91,
              drum: px(9),
              base: 0,
              broken: true,
              seed: s,
            });
            puffMass(
              R,
              X + len * 0.4,
              g - r * 2,
              px(14),
              px(4),
              { under: 92, body: 92, cap: 92 },
              s + 3,
            );
          } else if (kind === "stairs") {
            for (let k = 0; k < 9; k++)
              R.rect(
                X + k * px(8),
                g - k * px(5) - px(5),
                px(26) - k * px(1),
                px(5) + k * px(5),
                k % 2 ? 90 : 93,
              );
          } else if (kind === "gate") {
            const w = px(54),
              h = px(58);
            R.rect(X - w / 2, g - h, px(9), h, 90);
            R.rect(
              X + w / 2 - px(9),
              g - h * (hash1(4, s) < 0.5 ? 0.6 : 1),
              px(9),
              h,
              90,
            );
            if (hash1(4, s) >= 0.5)
              R.rect(X - w / 2 - 4, g - h - px(8), w + 8, px(8), 93);
            else
              R.poly(
                [
                  X - w / 2 - 4,
                  g - h - px(8),
                  X + w * 0.2,
                  g - h - px(8),
                  X + w * 0.1,
                  g - h,
                  X - w / 2 - 4,
                  g - h,
                ],
                93,
              );
          } else if (kind === "columns") {
            for (let k = 0; k < 3; k++) {
              const cx = X + k * px(30),
                top = g - px(40 + 30 * hash1(k, s));
              column(R, {
                x: cx,
                w: px(12),
                top,
                bottom: g,
                tone: 90,
                seam: 91,
                drum: px(9),
                base: px(3),
                capital: hash1(k + 9, s) < 0.5 ? px(4) : 0,
                broken: hash1(k + 9, s) >= 0.5,
                seed: s + k,
              });
              puffMass(
                R,
                cx + px(6),
                top,
                px(9),
                px(4),
                { under: 92, body: 92, cap: 92 },
                s + 20 + k,
              );
            }
          } else if (kind === "statue") {
            const h = px(70);
            R.rect(X - px(14), g - px(14), px(28), px(14), 93);
            R.ellipse(X, g - px(14) - h * 0.45, px(10), h * 0.42, 90);
            R.disc(X, g - px(14) - h * 0.92, px(8), 90);
            R.rect(X - px(4), g - px(14) - h * 0.92, 3, 2, 91);
            R.rect(X + px(2), g - px(14) - h * 0.92, 3, 2, 91);
            puffMass(
              R,
              X,
              g - px(14) - h,
              px(10),
              px(4),
              { under: 92, body: 92, cap: 92 },
              s + 2,
            );
          } else if (kind === "idol") {
            R.rect(X - px(16), g - px(40), px(32), px(40), 90);
            R.rect(X - px(20), g - px(46), px(40), px(7), 93);
            R.rect(X - px(10), g - px(30), px(6), px(4), 91);
            R.rect(X + px(4), g - px(30), px(6), px(4), 91);
            R.rect(X - px(8), g - px(14), px(16), px(3), 91);
            puffMass(
              R,
              X + px(8),
              g - px(44),
              px(14),
              px(5),
              { under: 92, body: 92, cap: 92 },
              s + 2,
            );
          }
        });
      }
      L.brush({ occ: OCC_CAST, z: 0.435 });
      paintPlate(
        L,
        R,
        { 90: [RUIN, 3], 91: [RUIN, 1], 92: [LEAF_J, 3], 93: [RUIN, 4] },
        per,
        seed + 9,
        { course: 4, run: 10, align: "rows" },
      );
      model(L, R, sun, { round: 4 });
      L.brush({ occ: 0, z: 0.43, emis: 115 });
      for (const [x, y] of RUNES) {
        L.put(x, y, GLOW[1]);
        L.put(x + 1, y, GLOW[2]);
        L.put(x, y + 1, GLOW[1]);
        L.put(x + 1, y + 1, GLOW[1]);
      }
      L.brush({ emis: 0 });

      // undergrowth: bushes, ferns, flowers, glowing mushrooms
      const B = new Plate(L.w, L.h);
      for (let x = 0, i = 0; x < per; i++) {
        const z = world.zone(x, "surface", hash1(i, seed + 20)),
          r = px(5 + 8 * hash1(i, seed + 21));
        both(x, per, (X) => {
          if (z === Z.winter) {
            if (hash1(i, seed + 22) < 0.2)
              puffMass(
                B,
                X,
                gy(X) + 1,
                r * 1.2,
                r * 0.6,
                { under: 50, body: 53, cap: 51 },
                seed + 2000 + i,
              );
          } else
            puffMass(
              B,
              X,
              gy(X) + 1,
              r * 1.4,
              r * 0.75,
              leaf(z),
              seed + 2000 + i,
            );
        });
        x += Math.round(r * (1.2 + 1.4 * hash1(i, seed + 23)));
      }
      for (let x = 0, i = 0; x < per; i++) {
        const z = world.zone(x, "surface", hash1(i, seed + 25)),
          g = gy(x),
          depth = H - g - 8;
        if (depth > 12) {
          const y = Math.round(g + 8 + depth * hash1(i, seed + 26) ** 0.8),
            r =
              px(4 + 7 * hash1(i, seed + 27)) * (0.7 + (0.6 * (y - g)) / depth);
          both(x, per, (X) => {
            if (z === Z.winter) {
              if (hash1(i, seed + 28) < 0.35) {
                B.ellipse(X, y, r * 1.2, r * 0.6, 54);
                B.ellipse(X + 1, y - r * 0.4, r * 0.8, r * 0.3, 55);
              }
            } else
              puffMass(B, X, y, r * 1.5, r * 0.7, leaf(z), seed + 2500 + i);
          });
        }
        x += Math.round(px(8) + px(22) * hash1(i, seed + 29));
      }
      L.brush({ occ: 0, z: 0.425 });
      paintPlate(
        L,
        B,
        { ...LEAVES, ...PINE_MAP, 55: [SNOW, 4] },
        per,
        seed + 24,
        { course: 2, run: 6 },
      );
      model(L, B, sun, { round: 4 });
      for (let x = 0, i = 0; x < per; i++) {
        const z = world.zone(x, "surface", hash1(i, seed + 30));
        L.brush({ occ: 0, z: 0.42 });
        if (z === Z.jungle || z === Z.temple || z === Z.mystic)
          both(x, per, (X) =>
            fern(
              L,
              X,
              gy(X) +
                2 +
                Math.round(
                  Math.max(0, H - gy(X) - 24) *
                    (hash1(i, seed + 33) < 0.45 ? 0 : hash1(i, seed + 34)),
                ),
              px(20 + 22 * hash1(i, seed + 31)),
              z === Z.mystic ? MOSS : LEAF_J,
              seed + 3000 + i,
            ),
          );
        x += px(30 + 60 * hash1(i, seed + 32));
      }
      L.brush({ occ: 0, z: 0.415 });
      for (let x = 0, i = 0; x < per; i++) {
        const z = world.zone(x, "surface", hash1(i, seed + 40));
        const n =
          z === Z.spring
            ? 1
            : z === Z.temple || z === Z.autumn
              ? 0.35
              : z === Z.jungle
                ? 0.25
                : 0;
        if (hash1(i, seed + 41) < n)
          both(x, per, (X) => {
            const col =
              FLOWER[
                Math.floor(
                  hash1(i, seed + 42) * (z === Z.autumn ? 2 : FLOWER.length),
                )
              ];
            for (let k = 0; k < 5; k++) {
              const fx = Math.round(X + (hash1(k, seed + i) - 0.5) * px(16)),
                fy =
                  gy(fx) -
                  2 -
                  Math.round(hash1(k + 7, seed + i) * 5) +
                  Math.round(
                    Math.max(0, H - gy(fx) - 16) *
                      (hash1(i, seed + 44) < 0.4 ? 0 : hash1(i, seed + 45)),
                  );
              L.put(fx, fy + 1, GRASS[2]);
              L.put(fx, fy + 2, GRASS[2]);
              L.put(fx, fy, col);
              L.put(fx + 1, fy, col);
            }
          });
        x += px(6 + 14 * hash1(i, seed + 43));
      }
      for (let x = 0, i = 0; x < per; i++) {
        const z = world.zone(x, "surface", hash1(i, seed + 50));
        if (z === Z.mystic && hash1(i, seed + 51) < 0.8)
          both(x, per, (X) => {
            for (let k = 0; k < 3; k++) {
              const mx = X + k * 5 - 5,
                my = gy(mx) - 2,
                r = 1 + Math.round(hash1(k, seed + i) * 2);
              L.brush({ occ: 0, z: 0.41, emis: 0 });
              L.put(mx, my + 1, GLOW[0]);
              L.put(mx, my + 2, GLOW[0]);
              L.brush({ emis: 105 });
              for (let dx = -r; dx <= r; dx++)
                L.put(mx + dx, my - (Math.abs(dx) < r ? 1 : 0), GLOW[1]);
              L.put(mx, my - 1, GLOW[2]);
            }
            L.brush({ emis: 0 });
          });
        x += px(18 + 36 * hash1(i, seed + 52));
      }
      // lianas from the roof of the jungle and the temple woods
      L.brush({ occ: 0, z: 0.45 });
      for (let x = 0, i = 0; x < per; i++) {
        const z = world.zone(x, "surface", hash1(i, seed + 60));
        if (
          z === Z.jungle ||
          (z === Z.temple && hash1(i, seed + 61) < 0.15) ||
          (z === Z.mystic && hash1(i, seed + 61) < 0.5)
        )
          both(x, per, (X) =>
            liana(
              L,
              X,
              0,
              Math.round(px(40) + px(120) * hash1(i, seed + 62)),
              z === Z.mystic
                ? [MOSS[2], MOSS[3], MOSS[5]]
                : [LEAF_J[2], LEAF_J[3], LEAF_J[5]],
              seed + 4000 + i,
            ),
          );
        x += px(8 + 30 * hash1(i, seed + 63));
      }
      L.brush({ occ: 0 });
      bakeOcclusion(L);
      snapNormals(L, 24);
      despeckle(L);
      despeckle(L);
      despeckle(L);
      tileLayer(L, per);
    },
  };

  /** a colossal stone head sunk to the chin, moss on the crown
   * @param {Plate} P @param {number} cx @param {number} g @param {number} s @param {number} seed */
  function head(P, cx, g, s, seed) {
    const cy = g - s * 0.42,
      rx = s * 0.42,
      ry = s * 0.55;
    for (let y = Math.round(cy - ry); y <= g; y++) {
      const v = (y - cy) / ry,
        hw =
          rx *
          Math.sqrt(Math.max(0, 1 - Math.min(1, v * v) * (v < 0 ? 1 : 0.35)));
      P.hspan(cx - hw, cx + hw, y, 90);
    }
    P.rect(cx - rx - 2, cy - ry * 0.55, rx * 2 + 4, Math.round(s * 0.1), 93);
    const ey = Math.round(cy - ry * 0.05);
    P.rect(cx - rx * 0.62, ey - 2, rx * 0.5, 2, 91);
    P.rect(cx + rx * 0.12, ey - 2, rx * 0.5, 2, 91);
    P.rect(cx - rx * 0.55, ey, rx * 0.4, 2, 91);
    P.rect(cx + rx * 0.17, ey, rx * 0.4, 2, 91);
    P.rect(cx - 2, ey + 2, 4, Math.round(ry * 0.3), 93);
    P.rect(cx - 4, ey + Math.round(ry * 0.32), 8, 2, 91);
    P.rect(cx - rx * 0.4, ey + Math.round(ry * 0.5), rx * 0.8, 2, 91);
    for (let k = 0; k < 5; k++)
      puffMass(
        P,
        cx + (k - 2) * rx * 0.4,
        cy - ry * 0.85,
        rx * 0.3,
        s * 0.06,
        { under: 92, body: 92, cap: 92 },
        seed + k,
      );
    for (let k = 0; k < 6; k++)
      P.vspan(
        Math.round(cx - rx * 0.8 + k * rx * 0.32),
        cy - ry * 0.8,
        cy - ry * 0.8 + 4 + hash1(k, seed) * s * 0.4,
        92,
      );
  }

  const fore = {
    name: "fore",
    paint(/** @type {any} */ ctx) {
      const L = ctx.layers.fore,
        per = period("fore"),
        seed = SEED + 500;
      L.brush({ occ: 0 });
      // giant trunks crossing the frame where the forest closes over
      for (let x = 200, i = 0; x < per; i++) {
        const z = world.zone(x, "fore", hash1(i, seed + 2));
        if (
          z === Z.jungle ||
          z === Z.mystic ||
          (z === Z.temple && hash1(i, seed + 3) < 0.4)
        )
          both(x, per, (X) => {
            treeTrunk(L, {
              x: X,
              y: H + 14,
              h: H + 30,
              w: px(30 + 16 * hash1(i, seed + 4)),
              top: px(26),
              lean: px(10) * (hash1(i, seed + 5) - 0.5),
              flare: px(14),
              knees: 2,
              ramp: BARK,
              seed: seed + 50 + i,
            });
            for (let k = 0; k < 3; k++)
              liana(
                L,
                X + (k - 1) * px(14),
                0,
                Math.round(px(60) + px(100) * hash1(k, seed + i)),
                [LEAF_J[1], LEAF_J[2], LEAF_J[3]],
                seed + 90 + i * 3 + k,
              );
          });
        x += px(520 + 520 * hash1(i, seed + 6));
      }
      // the canopy overhead
      for (let x = 0, i = 0; x < per; i++) {
        const z = world.zone(x, "fore", hash1(i, seed + 10));
        const roof =
          z === Z.jungle || z === Z.mystic
            ? 1
            : z === Z.temple
              ? 0.25
              : z === Z.autumn || z === Z.spring
                ? 0.18
                : 0;
        if (hash1(i, seed + 11) < roof)
          both(x, per, (X) => {
            const ramp =
              z === Z.mystic
                ? LEAF_M
                : z === Z.autumn
                  ? LEAF_A
                  : z === Z.spring
                    ? LEAF_S
                    : LEAF_J;
            for (let k = 0; k < 4; k++)
              frameLeaves(L, {
                x: X + k * 9,
                y: -8,
                dir: [(k - 1.5) * 0.4, 1],
                reach: px(22 + 34 * hash1(i * 4 + k, seed + 12)),
                droop: 10,
                clusters: 6,
                leaves: 8,
                leaf: [px(14), px(5)],
                ramp: ramp.slice(0, 6),
                body: 2,
                seed: seed + 200 + i * 4 + k,
              });
          });
        x += px(40 + 60 * hash1(i, seed + 13));
      }
      // bushes along the bottom
      for (let x = 0, i = 0; x < per; i++) {
        const z = world.zone(x, "fore", hash1(i, seed + 20));
        both(x, per, (X) => {
          const ramp =
            z === Z.winter
              ? LEAF_W
              : z === Z.autumn
                ? LEAF_A
                : z === Z.spring
                  ? hash1(i, seed + 21) < 0.5
                    ? LEAF_S
                    : LEAF_J
                  : z === Z.mystic
                    ? LEAF_M
                    : LEAF_J;
          for (let k = 0; k < 7; k++)
            frameLeaves(L, {
              x: X + k * 6,
              y: H + 6,
              dir: [(k - 3) * 0.32, -1],
              reach: px(40 + 50 * hash1(i * 7 + k, seed)),
              droop: 22,
              clusters: 6,
              leaves: 9,
              leaf: [px(15), px(5)],
              ramp: ramp.slice(0, 6),
              body: 2,
              seed: seed + 400 + i * 13 + k,
            });
          if (z === Z.winter)
            for (let k = 0; k < 30; k++) {
              const sx = Math.round(X - 20 + hash1(k, seed + i) * 80),
                sy = Math.round(H - 8 - hash1(k + 40, seed + i) * px(50));
              if (L.has(sx, sy)) {
                L.put(sx, sy, SNOW[3]);
                L.put(sx + 1, sy, SNOW[4]);
              }
            }
        });
        x += px(110 + 200 * hash1(i, seed + 1));
      }
      snapNormals(L, 24);
      despeckle(L);
      despeckle(L);
      despeckle(L);
      tileLayer(L, per);
    },
  };

  return [hills, wood, surface, fore];
}

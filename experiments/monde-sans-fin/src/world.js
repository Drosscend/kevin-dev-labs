// @ts-check
// The world's layout: six zones in a ring of DX world px, the rolling ground of the play plane, and the mapping
// between a plane's layer px and world px (L = X·p + W/2·(1 − p)).
import { hash1 } from "../engine/pixelcore.js";

export const ZONES = /** @type {const} */ ([
  "jungle",
  "temple",
  "autumn",
  "winter",
  "spring",
  "mystic",
]);
export const Z = {
  jungle: 0,
  temple: 1,
  autumn: 2,
  winter: 3,
  spring: 4,
  mystic: 5,
};
export const ZW = 1280,
  TW = 300;

const TAU = Math.PI * 2;

/** @param {{ W: number, H: number, DX: number, par: Record<string, number> }} o */
export function createWorld({ W, H, DX, par }) {
  const N = ZONES.length;
  /** @param {number} X */
  const wrap = (X) => ((X % DX) + DX) % DX;
  /** world px of a layer px on a plane @param {number} lx @param {string} plane */
  const worldOf = (lx, plane) => {
    const p = par[plane];
    return wrap((lx - (W / 2) * (1 - p)) / p);
  };
  /** layer px of a world px on a plane @param {number} X @param {string} plane */
  const layerOf = (X, plane) => {
    const p = par[plane];
    return X * p + (W / 2) * (1 - p);
  };
  /** the zone at world X; inside a transition the choice is dithered by r (0..1) @param {number} X @param {number} [r] */
  const zoneAt = (X, r = 0.5) => {
    X = wrap(X);
    const k = Math.floor(X / ZW),
      u = X - k * ZW;
    if (u < TW / 2) return r < 0.5 + u / TW ? k : (k + N - 1) % N;
    if (u > ZW - TW / 2) return r < 0.5 + (ZW - u) / TW ? k : (k + 1) % N;
    return k;
  };
  /** how much of zone z is at world X, 0..1, linear over the transitions @param {number} X @param {number} z */
  const weight = (X, z) => {
    let d = wrap(X) - (z * ZW + ZW / 2);
    d -= Math.round(d / DX) * DX;
    return Math.max(0, Math.min(1, (ZW / 2 + TW / 2 - Math.abs(d)) / TW));
  };
  /** @param {number} lx @param {string} plane @param {number} [r] */
  const zone = (lx, plane, r) => zoneAt(worldOf(lx, plane), r);

  /** the zone at a layer px with a wavy boundary down the rows (tongues of one zone into the next) @param {number} lx @param {number} y @param {string} plane */
  const zoneWavy = (lx, y, plane) => {
    const X = worldOf(lx, plane);
    return zoneAt(
      X +
        (90 * Math.sin(y * 0.045 + (X * 5 * TAU) / DX) +
          30 * Math.sin(y * 0.17 + (X * 26 * TAU) / DX)) /
          Math.max(0.25, par[plane]),
      0.5,
    );
  };

  /** big hills of the play plane: [world x, height px, half width px] */
  const HILLS = Array.from({ length: 14 }, (_, i) => [
    Math.round(((i + 0.2 + 0.6 * hash1(i, 501)) * DX) / 14),
    Math.round(H * (0.12 + 0.2 * hash1(i, 502))),
    Math.round(90 + 130 * hash1(i, 503)),
  ]);
  /** the top row of the ground at world X (periodic in DX) @param {number} X */
  const groundRaw = (X) => {
    const u = (wrap(X) / DX) * TAU;
    let y =
      H * 0.8 +
      9 * Math.sin(3 * u + 1.1) +
      13 * Math.sin(7 * u + 0.4) +
      11 * Math.sin(17 * u + 2.3) +
      4 * Math.sin(41 * u + 0.7) +
      2 * Math.sin(97 * u + 1.9);
    for (const [hx, hh, hw] of HILLS) {
      let d = wrap(X) - hx;
      d -= Math.round(d / DX) * DX;
      const v = d / hw;
      if (Math.abs(v) < 3) y -= hh * Math.exp(-v * v * 1.6);
    }
    return Math.max(H * 0.36, Math.min(H - 14, y));
  };
  /** @param {number} X */
  const groundY = (X) => Math.round(groundRaw(X));

  return {
    wrap,
    worldOf,
    layerOf,
    zoneAt,
    zoneWavy,
    weight,
    zone,
    groundY,
    DX,
    ZW,
    N,
  };
}

// @ts-check
// An endless journey through a world where nature reigns: six zones in a ring, a seamless pan (loopPan) over tiled planes.
import {
  bakeScene,
  buildPalette,
  createApp,
  keyLight,
  layerStack,
  loopPan,
  mergeEnv,
  mixRamps,
  registerPalette,
  STEP,
  setFrame,
  withUrlEnv,
} from "../engine/pixelcore.js";
import { createFauna } from "./fauna.js";
import { farStages } from "./paint-far.js";
import { nearStages } from "./paint-near.js";
import {
  BARK,
  GRASS,
  LEAF_A,
  LEAF_J,
  LEAF_M,
  RAMPS,
  ROCK,
  RUIN,
  SNOW,
} from "./palette.js";
import { createWorld } from "./world.js";

const W = 480,
  H = 270;
const S = setFrame(W, H),
  px = S.px;
const T = 256,
  DX = 7680,
  SEED = 7,
  START = 52;

const STACK = layerStack({
  planes: [
    { name: "wood", z: 0.68 },
    { name: "hills", z: 0.76 },
    { name: "ruins", z: 0.84 },
    { name: "peaks", z: 0.92 },
  ],
  near: [{ name: "fore", z: 0.2, parallax: 1.125 }],
  sky: true,
  haze: { color: 0x9c9cc8, near: [0.09, 0.08, 0.12], from: 0.08, to: 0.42 },
  quiet: true,
});
/** @type {any} */ (STACK.layers.find((l) => l.name === "sky")).parallax = 0;
const PAR = Object.fromEntries(
  STACK.layers.map((l) => [l.name, /** @type {number} */ (l.parallax)]),
);
const pan = loopPan({ T, dx: DX, parallax: Object.values(PAR) });
const period = (/** @type {string} */ name) => pan.period(PAR[name]);
const PLANE = Object.fromEntries(STACK.planes.map((p) => [p.name, p]));
const world = createWorld({ W, H, DX, par: PAR });

const KEY = keyLight({
  azimuth: 150,
  elevation: 32,
  color: [1, 0.8, 0.58],
  intensity: 1.35,
});
const ENV = withUrlEnv(
  STACK.apply(
    mergeEnv(
      {
        palette: "world",
        loop: T,
        sky: { top: [0.05, 0.06, 0.2], bottom: [0.95, 0.7, 0.45] },
        ambient: { near: [0.17, 0.17, 0.24], far: [0.3, 0.3, 0.42] },
        gi: { sky: [0.12, 0.12, 0.2], skyBelow: 0.2, emissiveGain: 2 },
        rim: { plane: true, width: 2, color: [1, 0.78, 0.5], gain: 1.1 },
        bloom: {
          threshold: 0.85,
          intensity: 1.2,
          radius: S.len(8),
          halo: 0,
          quant: 0.05,
        },
        lights: { dither: 0.02 },
        grade: { dither: 0.015, ditherFar: 0 },
      },
      KEY,
    ),
  ),
);

const LIT = mixRamps(
  [
    ROCK.slice(2, 7),
    LEAF_J.slice(2, 8),
    LEAF_A.slice(2, 7),
    RUIN.slice(2, 7),
    GRASS.slice(1, 6),
    SNOW.slice(0, 4),
    LEAF_M.slice(2, 7),
    BARK.slice(2, 6),
  ],
  [ENV.sun.color.map((/** @type {number} */ c) => c * 1.35 * 1.6)],
  { fill: ENV.ambient.near, steps: 5 },
);
const lerpHex = (
  /** @type {number} */ a,
  /** @type {number} */ b,
  /** @type {number} */ t,
) =>
  [16, 8, 0].reduce(
    (c, s) =>
      c |
      (Math.round(
        ((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t,
      ) <<
        s),
    0,
  );
const HAZED = [
  RUIN.slice(2, 7),
  ROCK.slice(2, 7),
  LEAF_J.slice(2, 7),
  BARK.slice(2, 6),
].flatMap((r) => [0.35, 0.6].map((t) => r.map((c) => lerpHex(c, 0x9c9cc8, t))));
registerPalette(
  "world",
  buildPalette({ ramps: [...Object.values(RAMPS), ...LIT, ...HAZED] }),
);

const FALLS =
  /** @type {{ plane: string, x: number, top: number, bottom: number }[]} */ ([]);
const DISCS =
  /** @type {{ plane: string, x: number, y: number, r: number, ring?: number }[]} */ ([]);
const CTX = {
  W,
  H,
  px,
  period,
  PLANE,
  world,
  sun: ENV.sun.dir,
  FALLS,
  DISCS,
  SEED,
};

function bake() {
  FALLS.length = 0;
  DISCS.length = 0;
  return bakeScene({
    seed: SEED,
    view: [W, H],
    size: [W + DX, H],
    layers: STACK.layers,
    stages: [...farStages(CTX), ...nearStages(CTX)],
  });
}

const FAUNA_LIFE = createFauna({
  T,
  W,
  H,
  px,
  period,
  par: PAR,
  z: Object.fromEntries(STACK.planes.map((p) => [p.name, p.z])),
  world,
  falls: FALLS,
  discs: DISCS,
});

/** @param {any} app */
const scene = (app) => {
  const camera = {
    x: 0,
    y: 0,
    /** @param {number} alpha @param {{ x: number, y: number }} out */
    interp(alpha, out) {
      const t =
        app.timeOverride ?? (app.loop.frame + alpha) * STEP + app.timeOffset;
      pan.at(t + START, out);
      out.x = Math.floor(out.x);
    },
  };
  return {
    camera,
    enter() {
      app.renderer.setEnvironment(ENV);
      app.renderer.preloadPalette("world");
      app.setLayers(bake());
    },
    update() {},
    time() {},
    /** @param {any} r */
    render(r) {
      FAUNA_LIFE.draw(r.batch, r.time, r.camera.x);
    },
    inspect: () => ({ loop: T, pan: DX }),
    boxes: () => [],
  };
};

const app = await createApp({
  canvas: /** @type {HTMLCanvasElement} */ (document.getElementById("view")),
  width: W,
  height: H,
  seed: SEED,
  rendererOptions: { depth: STACK.depth, quality: "low" },
  scenes: { main: scene },
  initial: "main",
});
app.start();

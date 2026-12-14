// @ts-check
// Material ramps, dark to light. Pure data: main.js adds the lit mixes and registers the palette.
import { rampFrom } from "../engine/pixelcore.js";

export const SKY = [
  0x2a3c78, 0x34508e, 0x4766a2, 0x6482b5, 0x889dc4, 0xb2aec8, 0xdab6b2,
  0xf0c4a0, 0xf8d89e, 0xfdebc0,
];
export const PLANET = rampFrom([0x3a3a6e, 0x7a76a8, 0xc4b6d0, 0xf2e6ea], 7);
export const GIANT = rampFrom([0x40203e, 0x8a3e58, 0xd27a6a, 0xf6c09a], 6);
export const GAS = rampFrom([0x1e3458, 0x3d6e8a, 0x86beba, 0xdcf0e6], 6);
export const ROCK = rampFrom(
  [0x16182e, 0x2c3158, 0x4a5486, 0x7a86b2, 0xb8c0dc],
  8,
);
export const SNOW = rampFrom([0x9ea4cc, 0xd4d6ec, 0xfaf6fc], 5);
export const RUIN = rampFrom(
  [0x3a2422, 0x7a4f3e, 0xb98a68, 0xe2c39a, 0xf6e6c6],
  8,
);
export const BARK = rampFrom([0x1e1416, 0x4a3029, 0x7e5a43, 0xb08b66], 6);
export const BIRCH = rampFrom([0x4a4a5e, 0xa8a8b8, 0xeeeaf0], 4);
export const LEAF_J = rampFrom(
  [0x081a1c, 0x0f3330, 0x1b5238, 0x2f7a3e, 0x58a344, 0x9ccc58, 0xd8ea8a],
  9,
);
export const LEAF_A = rampFrom(
  [0x2a0f12, 0x5e1f18, 0x9a3a1c, 0xd0642a, 0xf09a3a, 0xffd06a],
  8,
);
export const LEAF_W = rampFrom(
  [0x0c1a24, 0x173040, 0x24485a, 0x3b6670, 0x6a9494],
  6,
);
export const LEAF_S = rampFrom(
  [0x3a1a3a, 0x7a3a6a, 0xc0648c, 0xf09ab4, 0xffd0dc, 0xfff2f4],
  8,
);
export const LEAF_M = rampFrom(
  [0x140a2a, 0x2c1658, 0x4c2a8a, 0x7a4ab4, 0xb27ad8, 0xe8c0f4],
  8,
);
export const MOSS = rampFrom(
  [0x0a1e2a, 0x12404a, 0x1f6a6a, 0x3fa090, 0x8ee0c0],
  6,
);
export const GRASS = rampFrom(
  [0x1a2a14, 0x2e4a1c, 0x4f7a26, 0x86ad3a, 0xc8dc6a],
  7,
);
export const SOIL = rampFrom(
  [0x140c0e, 0x2e1c18, 0x4e3226, 0x7a5236, 0xa07a52],
  6,
);
export const FLOWER = [
  0xffe066, 0xff7a5a, 0xc070ff, 0x70d0ff, 0xfff8f0, 0xff4f8a,
];
export const GLOW = rampFrom([0x2fb7c4, 0x8ff7ee, 0xf0fffb], 4);
export const AMBER = [0xffb347, 0xffe7a0];
export const FUR = rampFrom(
  [0x1c1210, 0x4a2c1c, 0x8a5a32, 0xc8904a, 0xf0c890],
  7,
);
export const FAUNA = rampFrom(
  [0x1a1626, 0x3d3550, 0x6e6486, 0xb3a8c8, 0xeae4f4],
  6,
);
export const AURORA = rampFrom([0x3d6aa0, 0x52a6b0, 0x7fe0c4, 0xc8ffe6], 5);
export const WATER = rampFrom([0x2a5a8a, 0x6ab0d0, 0xc8f0ff], 4);

/** each zone's canopy, in ZONES order */
export const ZONE_LEAF = [LEAF_J, LEAF_J, LEAF_A, LEAF_W, LEAF_S, LEAF_M];

export const RAMPS = {
  SKY,
  PLANET,
  GIANT,
  GAS,
  ROCK,
  SNOW,
  RUIN,
  BARK,
  BIRCH,
  LEAF_J,
  LEAF_A,
  LEAF_W,
  LEAF_S,
  LEAF_M,
  MOSS,
  GRASS,
  SOIL,
  FLOWER,
  GLOW,
  AMBER,
  FUR,
  FAUNA,
  AURORA,
  WATER,
};

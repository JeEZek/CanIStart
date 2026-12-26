import { DataTexture, LinearMipmapLinearFilter, RepeatWrapping } from 'three/webgpu';

const WIDE = 256;
const HIGH = 128;

/** One layer of noise: how many bumps it has across and along the picture, and how strong it is. */
type Layer = readonly [across: number, along: number, strength: number];

/** The three colours of the picture: broad rings, thin fibres, and the slow waves that bend both. */
const CHANNELS: readonly (readonly Layer[])[] = [
  [
    [7, 1, 0.5],
    [15, 2, 0.3],
    [33, 3, 0.2],
  ],
  [
    [52, 4, 0.6],
    [110, 9, 0.4],
  ],
  [
    [3, 3, 0.7],
    [7, 6, 0.3],
  ],
];
/** Noise is mostly near its middle. This spreads it, so that light and dark are both used. */
const SPREAD = 1.7;

/** Always the same number between 0 and 1 for the same point. */
function dice(x: number, y: number, seed: number): number {
  const wild = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return wild - Math.floor(wild);
}

const soft = (part: number) => part * part * (3 - 2 * part);

/** Smooth noise that fits to itself at all edges, so the picture can be repeated. */
function noise(u: number, v: number, [across, along]: Layer, seed: number): number {
  const x = Math.floor(u * across);
  const y = Math.floor(v * along);
  const right = soft(u * across - x);
  const up = soft(v * along - y);
  const at = (i: number, j: number) => dice((x + i) % across, (y + j) % along, seed);
  const low = at(0, 0) + (at(1, 0) - at(0, 0)) * right;
  const high = at(0, 1) + (at(1, 1) - at(0, 1)) * right;
  return low + (high - low) * up;
}

/** A small picture of wood fibres, painted once at the start. A picture gets calm from far away, a formula would flicker. */
export function paintGrain(): DataTexture {
  const pixels = new Uint8Array(WIDE * HIGH * 4);
  for (let y = 0; y < HIGH; y++)
    for (let x = 0; x < WIDE; x++)
      CHANNELS.forEach((layers, channel) => {
        const sum = layers.reduce(
          (all, layer, i) => all + layer[2] * noise(x / WIDE, y / HIGH, layer, channel * 9 + i),
          0,
        );
        const spread = Math.min(1, Math.max(0, (sum - 0.5) * SPREAD + 0.5));
        pixels[(y * WIDE + x) * 4 + channel] = Math.round(spread * 255);
      });
  const grain = new DataTexture(pixels, WIDE, HIGH);
  grain.wrapS = grain.wrapT = RepeatWrapping;
  grain.minFilter = LinearMipmapLinearFilter;
  grain.generateMipmaps = true;
  grain.anisotropy = 4;
  grain.needsUpdate = true;
  return grain;
}

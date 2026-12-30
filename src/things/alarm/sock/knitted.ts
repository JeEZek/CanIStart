import { fract, mix, select, smoothstep, uv, vec3 } from 'three/tsl';
import { Color, DoubleSide, MeshStandardNodeMaterial, type Node, Vector3 } from 'three/webgpu';
import { smooth } from '../../../core/curves.ts';
import { createTube } from '../tube.ts';

const CREAM = 0xf6eedb;
const BLUE = 0x2f68b8;
/** Only what one can take is orange, and here one takes the toe. */
const ORANGE = 0xf46a06;

/** So many stitches go around it, and so many rows along it. */
const KNIT = { around: 26, rows: 36, ribs: 20 };
/** Where the colours begin and end, from the upper edge to the toe. */
const STRIPES = [
  [0.13, 0.18],
  [0.23, 0.28],
  [0.5, 0.54],
] as const;
const HEEL = { from: 0.62, to: 0.76, wide: 0.17 };
const TOE = 0.8;
const CUFF = 0.085;
const SOFT = 0.004;

/** How fine it is. */
const FINE = { rings: 66, sides: 16 };
/** So long it is while nobody pulls. Longer it gets thinner, but only so thin. */
const REST = 2.1;
const THINNEST = 0.5;
const AHEAD = new Vector3(0, 0, 1);

const paint = (colour: number): Node<'vec3'> => vec3(...new Color(colour).toArray());

/** The stitches stay where they are on it, however long it gets. */
function createWool(): MeshStandardNodeMaterial {
  const { x: around, y: along } = uv();
  const aside = fract(around.mul(KNIT.around)).sub(0.5).abs();
  const row = fract(along.mul(KNIT.rows).add(aside.mul(1.4)));
  const high = row.mul(Math.PI).sin();
  const wide = aside.mul(Math.PI * 2).sin();
  const wool = high.mul(wide).max(0).sqrt();
  const rib = fract(around.mul(KNIT.ribs)).sub(0.5).abs().mul(2);

  const within = (from: number, to: number) =>
    smoothstep(from - SOFT, from, along).mul(smoothstep(to, to + SOFT, along).oneMinus());
  const isBehind = fract(around.add(0.25)).sub(0.5).abs();
  const isHeel = smoothstep(HEEL.wide, HEEL.wide + 0.01, isBehind).oneMinus();
  const [first, second, third] = STRIPES;
  const isBlue = within(...first)
    .max(within(...second))
    .max(within(...third))
    .max(within(HEEL.from, HEEL.to).mul(isHeel))
    .max(smoothstep(CUFF - SOFT, CUFF, along).oneMinus());
  const colour = mix(paint(CREAM), paint(BLUE), isBlue);
  const isToe = smoothstep(TOE - SOFT, TOE, along);
  const shade = select(along.lessThan(CUFF), mix(0.55, 1.08, rib), mix(0.5, 1.14, wool));
  const material = new MeshStandardNodeMaterial({ roughness: 0.95, side: DoubleSide });
  material.colorNode = mix(colour, paint(ORANGE), isToe).mul(shade);
  return material;
}

const lerp = (one: number, other: number, part: number) => one + (other - one) * part;
const between = (from: number, to: number, part: number) => smooth((part - from) / (to - from));

/** How thick it is at one point, from its upper edge to its toe. */
function thickAt(part: number, thin: number, pulled: number, loose: number): number {
  const foot = between(0.6, 0.72, part);
  const heel = Math.exp(-(((part - 0.7) / 0.055) ** 2));
  // It is as thick as the bell is wide, one cannot stuff a bell with less.
  const stuffs = 0.29 + 0.3 * Math.max(0, 1 - part / 0.5) ** 1.6;
  const leg = lerp(stuffs, thin * (0.15 + 0.34 * Math.max(0, 1 - part / 0.6) ** 4), pulled);
  const sole = lerp(0.29 + 0.09 * heel, 0.19 + 0.05 * heel, pulled);
  const free = lerp(0.205 - 0.055 * between(0.05, 0.4, part), 0.165 + 0.05 * heel, foot);
  const round = Math.sqrt(Math.max(0, 1 - Math.max(0, (part - 0.9) / 0.1) ** 2));
  return Math.max(0.001, lerp(lerp(leg, sole, foot), free, loose) * round);
}

/** A knitted sock that bends softly. */
export function createKnittedSock() {
  const tube = createTube(FINE.rings, FINE.sides, createWool());
  return {
    mesh: tube.mesh,
    /**
     * It goes through these points, from its upper edge to its toe. The `long`er it is pulled, the thinner it gets.
     * `loose` goes from 0, where it is stuck in the bell, to 1, where it flies.
     */
    draw(points: readonly Vector3[], long: number, loose: number) {
      const thin = Math.max(THINNEST, Math.min(1, Math.sqrt(REST / long)));
      const pulled = smooth((1 - thin) / 0.25) * (1 - loose);
      tube.through(points);
      tube.lay((part) => thickAt(part, thin, pulled, loose), AHEAD);
    },
  };
}

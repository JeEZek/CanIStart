import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { type BufferGeometry, CylinderGeometry, LatheGeometry, Vector2 } from 'three/webgpu';
import { coloured, type Paint, paint } from './paint.ts';

const IRON = 0x3d6355;
const GLASS = 0xffbe55;
/** From the ground to the lantern and then its roof, as pairs of how far out and how high. */
const POST = [
  [0.24, -0.15],
  [0.24, 0.1],
  [0.17, 0.14],
  [0.13, 0.32],
  [0.075, 0.4],
  [0.05, 0.5],
  [0.044, 2.02],
  [0.085, 2.06],
  [0.085, 2.11],
  [0.045, 2.15],
  [0.15, 2.27],
  [0.15, 2.31],
  [0, 2.32],
] as const;
const ROOF = [
  [0, 2.74],
  [0.3, 2.76],
  [0.3, 2.8],
  [0.11, 2.97],
  [0.045, 3],
  [0.05, 3.06],
  [0, 3.1],
] as const;
/** The lantern has six panes, and it is wider above than below. */
const LANTERN = { sides: 6, below: 0.12, above: 0.21, from: 2.31, high: 0.45, bar: 0.018 };
const ROUND = 9;

const turn = (outline: typeof POST | typeof ROOF, sides: number): BufferGeometry =>
  new LatheGeometry(
    outline.map(([out, high]) => new Vector2(out, high)),
    sides,
  );

/** The thin iron between two panes. */
function bar(angle: number): BufferGeometry {
  const { below, above, from, high, bar: thick } = LANTERN;
  const lean = Math.atan2(above - below, high);
  const out = (below + above) / 2 + thick * 0.6;
  return new CylinderGeometry(thick, thick, high / Math.cos(lean), 4)
    .rotateX(lean)
    .translate(0, from + high / 2, out)
    .rotateY(angle);
}

/** A street lamp that is already lit. The one that a broom holds up looks the same, only it leans. */
export function buildLamp(): BufferGeometry {
  const { sides, below, above, from, high } = LANTERN;
  const glass = new CylinderGeometry(above, below, high, sides).translate(0, from + high / 2, 0);
  const parts: readonly (readonly [BufferGeometry, number, Paint?])[] = [
    [turn(POST, ROUND), IRON],
    [glass, GLASS, 'light'],
    ...Array.from({ length: sides }, (_, i) => [bar((i / sides) * Math.PI * 2), IRON] as const),
    [turn(ROOF, sides), IRON],
  ];
  const shapes = parts.map(([shape, colour]) => coloured(shape, colour));
  const lamp = mergeGeometries(shapes);
  for (const one of shapes) one.dispose();
  return paint(
    lamp,
    parts.map(([shape, , name]) => [name, shape.getAttribute('position').count] as const),
  );
}

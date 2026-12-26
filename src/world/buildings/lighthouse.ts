import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  BoxGeometry,
  type BufferGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  Vector2,
} from 'three/webgpu';
import { type Paint, paint } from './paint.ts';

const SIDES = 18;
const WHITE_THREAD = 0xf3ead8;
const RED_THREAD = 0xc9321f;
const WOOD = 0xdfbf8a;
const LAMP = 0xffb03c;
const DRUM = 1.45;
const DRUMS = [
  { radius: 0.98, colour: WHITE_THREAD },
  { radius: 0.87, colour: RED_THREAD },
  { radius: 0.77, colour: WHITE_THREAD },
  { radius: 0.67, colour: RED_THREAD },
];
/** So often the thread goes around a drum. It is as thick as `out` and dark where two rounds of it touch. */
const THREAD = { rounds: 7, out: 0.09, dark: 0.32, points: 4 };
/** The hill is steep, so the foot reaches into the ground. */
const SUNK = 0.7;
const DOOR = 0x2f7f80;
const BRASS = 0xe8b840;
/** The front of the door, so far from the middle of the tower. */
const DOORSTEP = 1.06;

/** How far a round of the thread stands out, at so many points from its lower to its upper edge: 0, 1 and 0 again. */
const bulges = Array.from({ length: THREAD.points + 1 }, (_, i) =>
  Math.sin((i / THREAD.points) * Math.PI),
);

/** A drum with its thread, round for round. Its light and its shade are painted too, so one sees them from far away. */
function drum(radius: number, from: number, colour: number): BufferGeometry {
  const high = DRUM / THREAD.rounds;
  const line = Array.from({ length: THREAD.rounds }, (_, round) =>
    bulges.map(
      (out, i) =>
        new Vector2(
          radius + out * THREAD.out,
          from + (round + (1 - Math.cos((i / THREAD.points) * Math.PI)) / 2) * high,
        ),
    ),
  ).flat();
  const shape = coloured(new LatheGeometry(line, SIDES), colour);
  const paints = shape.getAttribute('color');
  for (let i = 0; i < paints.count; i++) {
    const light =
      THREAD.dark + (1 - THREAD.dark) * (bulges[(i % line.length) % bulges.length] ?? 1);
    paints.setXYZ(i, paints.getX(i) * light, paints.getY(i) * light, paints.getZ(i) * light);
  }
  return shape;
}

const disc = (radius: number, from: number, high: number, colour: number, upper = radius) =>
  coloured(
    new CylinderGeometry(upper, radius, high, SIDES).translate(0, from + high / 2, 0),
    colour,
  );

function coloured(shape: BufferGeometry, colour: number): BufferGeometry {
  const { r, g, b } = new Color(colour);
  const count = shape.getAttribute('position').count;
  const colours = Array.from({ length: count }, () => [r, g, b]).flat();
  return shape.setAttribute('color', new Float32BufferAttribute(colours, 3));
}

const board = (wide: number, high: number, x: number, y: number, out: number, colour: number) =>
  coloured(
    new BoxGeometry(wide, high, 0.3).translate(x, y + high / 2, DOORSTEP - 0.15 + out),
    colour,
  );

/** Somebody has to go up to the lamp. */
const door = (): BufferGeometry[] => [
  board(0.78, 1.28, 0, 0.1, 0, WOOD),
  ...[-0.2, 0, 0.2].map((x) => board(0.19, 1.14, x, 0.12, 0.03, DOOR)),
  board(0.24, 0.24, 0, 0.84, 0.05, WOOD),
  board(0.06, 0.06, 0.21, 0.6, 0.07, BRASS),
  board(0.9, 0.12, 0, 1.36, 0.06, WOOD),
  board(0.9, 0.5, 0, -0.32, 0.3, WOOD),
];

/** Four spools of red and white thread, one on the other, with a lamp on top. */
export function buildLighthouse(): BufferGeometry {
  const top = DRUM * DRUMS.length;
  const parts: readonly (readonly [BufferGeometry, Paint?])[] = [
    [disc(1.35, -SUNK, SUNK + 0.12, WOOD)],
    ...DRUMS.flatMap(({ radius, colour }, i) => [
      [drum(radius, i * DRUM, colour)] as const,
      [disc(radius * 1.16, (i + 1) * DRUM - 0.06, 0.12, WOOD)] as const,
    ]),
    ...door().map((part) => [part] as const),
    [disc(0.98, top + 0.06, 0.1, WOOD)],
    [disc(0.42, top + 0.16, 0.85, LAMP), 'light'],
    [disc(0.74, top + 1, 0.55, RED_THREAD, 0.08)],
  ];
  const shapes = parts.map(([shape]) => shape);
  const all = mergeGeometries(shapes);
  for (const one of shapes) one.dispose();
  return paint(
    all,
    parts.map(([shape, name]) => [name, shape.getAttribute('position').count] as const),
  );
}

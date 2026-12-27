import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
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
/** So often the thread goes around a drum. */
const THREADS = 7;
/** The hill is steep, so the foot reaches into the ground. */
const SUNK = 0.7;

function drum(radius: number, from: number): BufferGeometry {
  const steps = THREADS * 2;
  const line = Array.from({ length: steps + 1 }, (_, i) => {
    const groove = i % 2 ? 0.045 : 0;
    return new Vector2(radius + groove, from + (i / steps) * DRUM);
  });
  return new LatheGeometry(line, SIDES);
}

const disc = (radius: number, from: number, high: number, upper = radius) =>
  new CylinderGeometry(upper, radius, high, SIDES).translate(0, from + high / 2, 0);

function coloured(shape: BufferGeometry, colour: number): BufferGeometry {
  const { r, g, b } = new Color(colour);
  const count = shape.getAttribute('position').count;
  const colours = Array.from({ length: count }, () => [r, g, b]).flat();
  return shape.setAttribute('color', new Float32BufferAttribute(colours, 3));
}

/** Four spools of red and white thread, one on the other, with a lamp on top. */
export function buildLighthouse(): BufferGeometry {
  const top = DRUM * DRUMS.length;
  const parts: readonly (readonly [BufferGeometry, number, Paint?])[] = [
    [disc(1.35, -SUNK, SUNK + 0.12), WOOD],
    ...DRUMS.flatMap(({ radius, colour }, i) => [
      [drum(radius, i * DRUM), colour] as const,
      [disc(radius * 1.12, (i + 1) * DRUM - 0.06, 0.12), WOOD] as const,
    ]),
    [disc(0.98, top + 0.06, 0.1), WOOD],
    [disc(0.42, top + 0.16, 0.85), LAMP, 'light'],
    [disc(0.74, top + 1, 0.55, 0.08), RED_THREAD],
  ];
  const shapes = parts.map(([shape, colour]) => coloured(shape, colour));
  const all = mergeGeometries(shapes);
  for (const one of shapes) one.dispose();
  return paint(
    all,
    parts.map(([shape, , name]) => [name, shape.getAttribute('position').count] as const),
  );
}

import { attribute } from 'three/tsl';
import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  Mesh,
  PlaneGeometry,
} from 'three/webgpu';
import { GRASS, ROCK, SAND, TRAIL } from '../shared/colours.ts';
import { dice } from './dice.ts';
import { FLOOR, groundAt, HALF, HILL } from './map.ts';
import { TRAIL_POINTS } from './trail.ts';
import { colourNode, growing, type Wave } from './wave.ts';

/** Before the wave comes the land hides right under the white floor. */
const HIDDEN = FLOOR - 0.06;
const PIECE = 0.8;
/** Lower than this the ground is wet. */
const WET = 0.3;
const TRAIL_WIDE = 0.75;
const TRAIL_HIGH = 0.04;

function colourAt(x: number, y: number, z: number): number {
  if (y < WET) return SAND;
  const isPeak = Math.hypot(x - HILL.x, z - HILL.z) < 5.5;
  return isPeak ? ROCK : GRASS;
}

function createGround(): PlaneGeometry {
  const pieces = (HALF * 2) / PIECE;
  const shape = new PlaneGeometry(HALF * 2, HALF * 2, pieces, pieces).rotateX(-Math.PI / 2);
  const points = shape.getAttribute('position');
  const colour = new Color();
  const colours: number[] = [];
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i);
    const z = points.getZ(i);
    const y = groundAt(x, z);
    points.setY(i, y);
    colours.push(...colour.set(colourAt(x, y, z)).toArray());
  }
  return shape.setAttribute('color', new Float32BufferAttribute(colours, 3));
}

/** Between two points of the ground the trail must not sink into it. */
const highestAround = (x: number, z: number) =>
  Math.max(
    ...[-1, 0, 1].flatMap((right) =>
      [-1, 0, 1].map((near) => groundAt(x + (right * PIECE) / 2, z + (near * PIECE) / 2)),
    ),
  );

/** A ribbon that lies on the ground. Its edges are not quite straight. */
function createTrail(): BufferGeometry {
  const roll = dice(3);
  const corners: number[] = [];
  const faces: number[] = [];
  TRAIL_POINTS.forEach(({ x, z }, i) => {
    const from = TRAIL_POINTS[Math.max(0, i - 1)] ?? { x, z };
    const to = TRAIL_POINTS[i + 1] ?? { x, z };
    const long = Math.hypot(to.x - from.x, to.z - from.z) || 1;
    for (const side of [-1, 0, 1]) {
      const wide = side * TRAIL_WIDE * (0.85 + roll() * 0.3);
      const atX = x - ((to.z - from.z) / long) * wide;
      const atZ = z + ((to.x - from.x) / long) * wide;
      corners.push(atX, highestAround(atX, atZ) + TRAIL_HIGH, atZ);
    }
    if (i === 0) return;
    const now = i * 3;
    for (const a of [now, now + 1]) faces.push(a - 3, a - 2, a, a - 2, a + 1, a);
  });
  const ribbon = new BufferGeometry();
  ribbon.setAttribute('position', new Float32BufferAttribute(corners, 3)).setIndex(faces);
  ribbon.computeVertexNormals();
  return ribbon;
}

/** The square of ground with the trail on it. */
export function createLand(wave: Wave): Group {
  const ground = new Mesh(
    createGround(),
    growing(wave, attribute<'vec3'>('color', 'vec3'), HIDDEN),
  );
  const trail = new Mesh(createTrail(), growing(wave, colourNode(TRAIL), HIDDEN));
  const land = new Group().add(ground, trail);
  for (const part of [ground, trail]) part.receiveShadow = true;
  return land;
}

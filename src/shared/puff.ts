import { BufferAttribute, BufferGeometry } from 'three/webgpu';

/** How round it is: parts of the curve around a whole circle, and from the front over the edge to the back. */
const FINE = { around: 32, over: 5 };
/** The edge goes a little further than half a circle would need, so nobody looks behind it. */
const OVER = Math.PI * 0.6;

type Corner = readonly [x: number, y: number];

interface Puff {
  /** A shape without dents, against the clock. It becomes larger by `round` on every side. */
  readonly corners: readonly Corner[];
  /** The radius of its corners. */
  readonly round: number;
  /** The radius of its edge, half of how thick it looks. Not more than `round`. */
  readonly edge: number;
  /** Fewer parts are enough for a small piece. */
  readonly parts?: typeof FINE;
}

/** Around the corners in small steps: the corner itself and the direction in which the edge looks there. */
function walkAround(corners: readonly Corner[], around: number) {
  return corners.flatMap(([x, y], i) => {
    const [beforeX, beforeY] = corners.at(i - 1) ?? [0, 0];
    const [afterX, afterY] = corners[(i + 1) % corners.length] ?? [0, 0];
    const from = Math.atan2(beforeX - x, y - beforeY);
    const turn = (Math.atan2(x - afterX, afterY - y) - from + Math.PI * 4) % (Math.PI * 2);
    const steps = Math.ceil((turn / (Math.PI * 2)) * around);
    return Array.from({ length: steps + 1 }, (_, step) => {
      const angle = from + (turn * step) / steps;
      return { x, y, outX: Math.cos(angle), outY: Math.sin(angle) };
    });
  });
}

/**
 * A thick soft piece, like porcelain or a cushion. It looks along Z and its front is flat. It has no back,
 * because the camera never turns around.
 */
export function createPuff({ corners, round, edge, parts = FINE }: Puff): BufferGeometry {
  const line = walkAround(corners, parts.around);
  const places: number[] = [];
  const normals: number[] = [];
  const faces: number[] = [];
  for (let ring = 0; ring <= parts.over; ring++) {
    const bend = (ring / parts.over) * OVER;
    const out = round - edge + Math.sin(bend) * edge;
    for (const { x, y, outX, outY } of line) {
      places.push(x + outX * out, y + outY * out, Math.cos(bend) * edge);
      normals.push(outX * Math.sin(bend), outY * Math.sin(bend), Math.cos(bend));
    }
  }
  const count = line.length;
  for (let i = 2; i < count; i++) faces.push(0, i - 1, i);
  for (let i = 0; i < parts.over * count; i++) {
    const next = i - (i % count) + ((i + 1) % count);
    faces.push(i, i + count, next, next, i + count, next + count);
  }
  const puff = new BufferGeometry();
  puff.setAttribute('position', new BufferAttribute(new Float32Array(places), 3));
  puff.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
  return puff.setIndex(faces);
}

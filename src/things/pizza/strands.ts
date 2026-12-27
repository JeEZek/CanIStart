import {
  BufferAttribute,
  BufferGeometry,
  DynamicDrawUsage,
  Mesh,
  MeshStandardNodeMaterial,
  Vector3,
} from 'three/webgpu';
import { clearUp } from '../../shared/seeThrough.ts';

const GLUE = { color: 0xfffdf6, roughness: 0.14 };
/** How fine one strand is: rings along it and corners around it. */
const RINGS = 10;
const SIDES = 6;
const CORNERS = RINGS * SIDES;
const INDICES = (RINGS - 1) * SIDES * 6;
/** So far from its ends a thread gets thin, in meters, and so much farther for every meter that it is long. */
const FLARE = { near: 0.075, more: 0.1 };
/** It stands upright on the table and comes from below to what it holds: at most so far, and not more than this part of its length. */
const UPRIGHT = { most: 0.2, part: 0.4 };
const ABOVE = new Vector3(0, 1, 0);

interface Strands {
  readonly view: Mesh;
  /** Before every picture: there is no glue. */
  clear(): void;
  /**
   * Glue from the table up to something, like chewing gum: `wide` at its ends, `thin` in the middle, which hangs down by
   * `sag` and swings to the side by `sway`.
   */
  stretch(from: Vector3, to: Vector3, wide: number, thin: number, sag: number, sway?: number): void;
  /** A round piece of glue from one point to another, `wide` in its middle. */
  drop(from: Vector3, to: Vector3, wide: number): void;
}

function createShape(most: number) {
  const place = new BufferAttribute(new Float32Array(most * CORNERS * 3), 3);
  const normal = new BufferAttribute(new Float32Array(most * CORNERS * 3), 3);
  const faces: number[] = [];
  for (let first = 0; first < most * CORNERS; first += CORNERS)
    for (let i = 0; i < (RINGS - 1) * SIDES; i++) {
      const a = first + i;
      const b = first + i - (i % SIDES) + ((i + 1) % SIDES);
      faces.push(a, b, b + SIDES, a, b + SIDES, a + SIDES);
    }
  const shape = new BufferGeometry()
    .setAttribute('position', place.setUsage(DynamicDrawUsage))
    .setAttribute('normal', normal.setUsage(DynamicDrawUsage))
    .setIndex(faces);
  return { shape, place, normal };
}

/** Up to so many round strands of glue in one mesh. They are bent anew for every picture, always in the same memory. */
export function createStrands(most: number): Strands {
  const { shape, place, normal } = createShape(most);
  const view = new Mesh(shape, clearUp(new MeshStandardNodeMaterial(GLUE)));
  view.castShadow = view.receiveShadow = true;
  // It is somewhere else in every picture.
  view.frustumCulled = false;
  const way = new Vector3();
  const middle = new Vector3();
  const along = new Vector3();
  const aside = new Vector3();
  const up = new Vector3();
  const out = new Vector3();
  let count = 0;

  /** The next strand gets its corners ring by ring. */
  function begin(from: Vector3, to: Vector3): number {
    way.subVectors(to, from);
    aside.crossVectors(way, ABOVE);
    if (aside.lengthSq() < 1e-6) aside.set(1, 0, 0);
    aside.normalize();
    shape.setDrawRange(0, (count + 1) * INDICES);
    place.needsUpdate = normal.needsUpdate = true;
    view.visible = true;
    return way.length();
  }

  /** A ring around `middle`, across to `along`. `slope` says how quickly the strand gets thicker there. */
  function layRing(ring: number, radius: number, slope: number) {
    along.normalize();
    up.crossVectors(along, aside);
    let corner = count * CORNERS + ring * SIDES;
    for (let side = 0; side < SIDES; side++) {
      const angle = (side / SIDES) * Math.PI * 2;
      out.copy(aside).multiplyScalar(Math.cos(angle)).addScaledVector(up, Math.sin(angle));
      const { x, y, z } = middle;
      place.setXYZ(corner, x + out.x * radius, y + out.y * radius, z + out.z * radius);
      out.addScaledVector(along, -slope).normalize();
      normal.setXYZ(corner++, out.x, out.y, out.z);
    }
  }

  return {
    view,
    clear() {
      count = 0;
      view.visible = false;
    },
    stretch(from, to, wide, thin, sag, sway = 0) {
      if (count === most) return;
      const long = begin(from, to);
      const flares = FLARE.near + long * FLARE.more;
      const upright = Math.min(UPRIGHT.most, long * UPRIGHT.part) * 3;
      for (let ring = 0; ring < RINGS; ring++) {
        // At the ends, where it gets thick, the rings stand closer to each other.
        const part = (1 - Math.cos((ring / (RINGS - 1)) * Math.PI)) / 2;
        const rest = 1 - part;
        // A curve with four points. The two in its middle stand above the first one and below the last one.
        const soft = part * part * (3 - 2 * part);
        middle.copy(from).addScaledVector(way, soft);
        middle.y += part * rest * (upright * (rest - part) - 4 * sag);
        middle.addScaledVector(aside, part * rest * 4 * sway);
        along.copy(way).multiplyScalar(6 * part * rest);
        along.y += upright * (1 - 6 * part * rest) - 4 * sag * (rest - part);
        const flare = Math.exp((-Math.min(part, rest) * long) / flares);
        const slope = (Math.sign(part - rest) * (wide - thin) * flare) / flares;
        layRing(ring, thin + (wide - thin) * flare, slope);
      }
      count++;
    },
    drop(from, to, wide) {
      if (count === most) return;
      const long = begin(from, to);
      for (let ring = 0; ring < RINGS; ring++) {
        // From pole to pole, but not quite, because a point has no side.
        const angle = 0.05 + (ring / (RINGS - 1)) * (Math.PI - 0.1);
        middle.copy(from).addScaledVector(way, (1 - Math.cos(angle)) / 2);
        along.copy(way);
        layRing(ring, wide * Math.sin(angle), (2 * wide) / (long * Math.tan(angle)));
      }
      count++;
    },
  };
}

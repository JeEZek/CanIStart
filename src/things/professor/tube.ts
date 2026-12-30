import { attribute, mix, vec3 } from 'three/tsl';
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DynamicDrawUsage,
  Mesh,
  MeshStandardNodeMaterial,
  Vector3,
} from 'three/webgpu';

const AROUND = 15;
/** Half as thick as the rope. */
export const RADIUS = 0.056;
/** Three strands are wound around each other, once around in so many meters, with a groove between them. */
const WOUND = { strands: 3, long: 0.62, deep: 0.2 };
const ORANGE = 0xff7300;
const GROOVE = 0x9c3200;
/** It has a knot at both ends, so far from there, so wide, and so much thicker. */
const KNOTS = {
  first: { at: 0.05, wide: 0.09, more: 1.1 },
  last: { at: 0.17, wide: 0.06, more: 0.95 },
};

interface Tube {
  readonly view: Mesh;
  /** Bends it along this line, one point for every row. */
  bend(line: readonly Vector3[]): void;
}

const bump = (from: number, { wide, more }: { wide: number; more: number }): number =>
  more * Math.exp(-((from / wide) ** 2));

/** A thick rope in one mesh, with so many rows of corners. Between two of them there are `gap` meters. */
export function createTube(rows: number, gap: number): Tube {
  const whole = (rows - 1) * gap;
  const thick = Array.from({ length: rows }, (_, row) => {
    const { first, last } = KNOTS;
    return (
      RADIUS * (1 + bump(row * gap - first.at, first) + bump(row * gap - whole + last.at, last))
    );
  });
  const strands = Float32Array.from({ length: rows * AROUND }, (_, i) => {
    const turn = (i % AROUND) / AROUND - (Math.floor(i / AROUND) * gap) / WOUND.long;
    return Math.abs(Math.cos(turn * Math.PI * WOUND.strands));
  });
  const faces = Array.from({ length: (rows - 1) * AROUND }, (_, a) => {
    const b = a - (a % AROUND) + ((a + 1) % AROUND);
    return [a, b, a + AROUND, b, b + AROUND, a + AROUND];
  });
  const places = new BufferAttribute(new Float32Array(rows * AROUND * 3), 3);
  const normals = new BufferAttribute(new Float32Array(rows * AROUND * 3), 3);
  const shape = new BufferGeometry()
    .setAttribute('position', places.setUsage(DynamicDrawUsage))
    .setAttribute('normal', normals.setUsage(DynamicDrawUsage))
    .setAttribute('strand', new BufferAttribute(strands, 1))
    .setIndex(faces.flat());
  const paint = (colour: number) => vec3(...new Color(colour).toArray());
  const material = new MeshStandardNodeMaterial({ roughness: 0.85 });
  const isOnTop = attribute<'float'>('strand', 'float').smoothstep(0.1, 0.62);
  material.colorNode = mix(paint(GROOVE), paint(ORANGE), isOnTop);
  const view = new Mesh(shape, material);
  view.receiveShadow = true;

  const along = new Vector3();
  const side = new Vector3();
  const up = new Vector3();
  const out = new Vector3();
  return {
    view,
    bend(line) {
      side.set(1, 0, 0);
      line.forEach((at, row) => {
        along.subVectors(line[row + 1] ?? at, line[row - 1] ?? at).normalize();
        side.addScaledVector(along, -side.dot(along)).normalize();
        up.crossVectors(along, side);
        for (let i = 0; i < AROUND; i++) {
          const turn = (i / AROUND) * Math.PI * 2;
          const n = row * AROUND + i;
          out.copy(side).multiplyScalar(Math.cos(turn)).addScaledVector(up, Math.sin(turn));
          normals.setXYZ(n, out.x, out.y, out.z);
          const deep = WOUND.deep * (1 - (strands[n] ?? 0));
          out.multiplyScalar((thick[row] ?? RADIUS) * (1 - deep)).add(at);
          places.setXYZ(n, out.x, out.y, out.z);
        }
      });
      places.needsUpdate = normals.needsUpdate = true;
    },
  };
}

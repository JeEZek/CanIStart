import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  DynamicDrawUsage,
  type Material,
  Mesh,
  Vector3,
} from 'three/webgpu';
import { AROUND } from './show.ts';

interface Tube {
  readonly mesh: Mesh;
  /** Its middle line. Set it first, then `lay` the skin around it. */
  readonly line: readonly Vector3[];
  /** Lays the middle line softly through these points. */
  through(points: readonly Vector3[]): void;
  /** `radius` says how thick it is, `part` goes from 0 to 1 along it. Its seam begins on the side `first`. */
  lay(radius: (part: number) => number, first: Vector3): void;
}

/** What never changes: which corners belong together, and where they are on the skin. */
function createSkin(rings: number, sides: number): BufferGeometry {
  const around = sides + 1;
  const uv = new Float32Array(rings * around * 2);
  const faces: number[] = [];
  for (let i = 0; i < rings * around; i++) {
    const side = i % around;
    const ring = Math.floor(i / around);
    uv.set([side / sides, ring / (rings - 1)], i * 2);
    if (ring < rings - 1 && side < sides)
      faces.push(i, i + 1, i + around, i + 1, i + around + 1, i + around);
  }
  const skin = new BufferGeometry().setAttribute('uv', new BufferAttribute(uv, 2)).setIndex(faces);
  for (const name of ['position', 'normal']) {
    const empty = new BufferAttribute(new Float32Array(rings * around * 3), 3);
    skin.setAttribute(name, empty.setUsage(DynamicDrawUsage));
  }
  skin.boundingSphere = AROUND;
  return skin;
}

/** A tube that bends anew in every picture, always in the same memory: a sock, a hose, a jet of water. */
export function createTube(rings: number, sides: number, material: Material): Tube {
  const around = sides + 1;
  const skin = createSkin(rings, sides);
  const [place, normal] = [skin.getAttribute('position'), skin.getAttribute('normal')];
  const mesh = new Mesh(skin, material);
  mesh.castShadow = mesh.receiveShadow = true;

  const line = Array.from({ length: rings }, () => new Vector3());
  const wide = line.map(() => 0);
  const curve = new CatmullRomCurve3([], false, 'centripetal');
  curve.arcLengthDivisions = 60;
  const along = new Vector3();
  const side = new Vector3();
  const third = new Vector3();
  const out = new Vector3();
  return {
    mesh,
    line,
    through(points) {
      curve.points = [...points];
      curve.updateArcLengths();
      line.forEach((point, i) => {
        curve.getPointAt(i / (rings - 1), point);
      });
    },
    lay(radius, first) {
      side.copy(first);
      for (let r = 0; r < rings; r++) wide[r] = radius(r / (rings - 1));
      line.forEach((here, r) => {
        const before = Math.max(0, r - 1);
        const after = Math.min(rings - 1, r + 1);
        along.subVectors(line[after] ?? here, line[before] ?? here);
        const long = along.length() || 1e-5;
        along.multiplyScalar(1 / long);
        side.addScaledVector(along, -side.dot(along));
        if (side.lengthSq() < 1e-6) side.set(0, 1, 0).addScaledVector(along, -along.y);
        side.normalize();
        third.crossVectors(along, side);
        const w = wide[r] ?? 0;
        const slope = ((wide[after] ?? 0) - (wide[before] ?? 0)) / long;
        const steep = Math.max(-4, Math.min(4, slope));
        for (let s = 0; s < around; s++) {
          const turn = (s / sides) * Math.PI * 2;
          out.set(0, 0, 0).addScaledVector(side, Math.cos(turn));
          out.addScaledVector(third, Math.sin(turn));
          const i = r * around + s;
          place.setXYZ(i, here.x + out.x * w, here.y + out.y * w, here.z + out.z * w);
          out.addScaledVector(along, -steep).normalize();
          normal.setXYZ(i, out.x, out.y, out.z);
        }
      });
      place.needsUpdate = normal.needsUpdate = true;
    },
  };
}

import {
  BufferGeometry,
  type DataTexture,
  Float32BufferAttribute,
  InstancedMesh,
  Matrix4,
  type Vector3,
} from 'three/webgpu';
import { dice } from '../dice.ts';
import type { Wave } from '../wave.ts';
import { createBlades } from './blade.ts';
import { BLADES, PIECES, type Piece, TURF } from './tiles.ts';

const CORNERS = [
  [-1, 0],
  [1, 0],
  [0, 1],
] as const;

interface Grass {
  readonly view: InstancedMesh;
  /** Puts the turf where the camera sees it. */
  lay(pieces: readonly Piece[]): void;
  draw(eye: Vector3): void;
}

/** One piece of turf with many blades. Each is a single triangle, and its three points stand at its root. */
function cutTurf(): BufferGeometry {
  const roll = dice(23);
  const roots: number[] = [];
  const corners: number[] = [];
  const chances: number[] = [];
  for (let i = 0; i < BLADES; i++) {
    const root = [(roll() - 0.5) * TURF, 0, (roll() - 0.5) * TURF];
    const chance = [roll(), roll()];
    for (const corner of CORNERS) {
      roots.push(...root);
      corners.push(...corner);
      chances.push(...chance);
    }
  }
  const turf = new BufferGeometry();
  turf.setAttribute('position', new Float32BufferAttribute(roots, 3));
  turf.setAttribute('corner', new Float32BufferAttribute(corners, 2));
  turf.setAttribute('chance', new Float32BufferAttribute(chances, 2));
  return turf;
}

const place = new Matrix4();

/** Grass grows only where the camera sees it from near. It stands still while the camera goes along. */
export function createGrass(soilMap: DataTexture, wave: Wave): Grass {
  const { material, eye } = createBlades(soilMap, wave);
  const view = new InstancedMesh(cutTurf(), material, PIECES);
  view.receiveShadow = true;
  view.frustumCulled = false;
  return {
    view,
    lay(pieces) {
      view.count = Math.min(PIECES, pieces.length);
      view.visible = view.count > 0;
      for (const [i, { x, z }] of pieces.slice(0, PIECES).entries())
        view.setMatrixAt(i, place.makeTranslation(x, 0, z));
      view.instanceMatrix.needsUpdate = true;
    },
    draw(from) {
      eye.value.copy(from);
    },
  };
}

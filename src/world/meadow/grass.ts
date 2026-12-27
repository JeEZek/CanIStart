import {
  BufferGeometry,
  type DataTexture,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  type MeshStandardNodeMaterial,
  type Vector3,
} from 'three/webgpu';
import { dice } from '../dice.ts';
import type { Wave } from '../wave.ts';
import { createBlades, type Seconds } from './blade.ts';
import { FAR, NEAR, type Piece, TURF } from './tiles.ts';

const CORNERS = [
  [-1, 0],
  [1, 0],
  [0, 1],
] as const;

interface Grass {
  readonly view: Group;
  /** Puts the turf where the camera sees it. */
  lay(pieces: readonly Piece[]): void;
  draw(eye: Vector3, feet: Vector3): void;
}

/** One piece of turf with so many blades. Each is a single triangle, and its three points stand at its root. */
function cutTurf(blades: number): BufferGeometry {
  const roll = dice(23);
  const roots: number[] = [];
  const corners: number[] = [];
  const chances: number[] = [];
  for (let i = 0; i < blades; i++) {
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

/** Many equal pieces of turf. */
function createField(blades: number, most: number, material: MeshStandardNodeMaterial) {
  const view = new InstancedMesh(cutTurf(blades), material, most);
  view.receiveShadow = true;
  view.frustumCulled = false;
  return {
    view,
    lay(pieces: readonly Piece[]) {
      view.count = Math.min(most, pieces.length);
      view.visible = view.count > 0;
      for (const [i, { x, z }] of pieces.slice(0, most).entries())
        view.setMatrixAt(i, place.makeTranslation(x, 0, z));
      view.instanceMatrix.needsUpdate = true;
    },
  };
}

/** Grass grows only where the camera sees it from near. It stands still while the camera goes along. */
export function createGrass(soilMap: DataTexture, wave: Wave, seconds: Seconds): Grass {
  const { material, feet, eye } = createBlades(soilMap, wave, seconds);
  const near = createField(NEAR.blades, NEAR.pieces, material);
  const far = createField(FAR.blades, FAR.pieces, material);
  return {
    view: new Group().add(near.view, far.view),
    lay(pieces) {
      near.lay(pieces.filter(({ away }) => away < NEAR.sight));
      far.lay(pieces.filter(({ away }) => away >= NEAR.sight));
    },
    draw(from, at) {
      eye.value.copy(from);
      feet.value.copy(at);
    },
  };
}

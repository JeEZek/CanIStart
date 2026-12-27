import {
  BufferGeometry,
  type DataTexture,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  type Vector3,
} from 'three/webgpu';
import { dice } from '../dice.ts';
import type { Wave } from '../wave.ts';
import { createBlades, type Seconds } from './blade.ts';
import { BLADES, LEVELS, type Piece, TURF } from './tiles.ts';

const CORNERS = [
  [-1, 0],
  [1, 0],
  [0, 1],
] as const;
/** So many pieces of one level are never in sight, also on the widest screen. */
const MOST = 200;
/** On a slow computer only this part of the blades grows. */
const PLAIN = 0.5;

interface Grass {
  readonly view: Group;
  /** Puts the turf where the camera sees it. */
  lay(pieces: readonly Piece[]): void;
  draw(eye: Vector3, feet: Vector3): void;
  /** Fewer and wider blades for a slow computer. */
  simplify(isPlain: boolean): void;
}

/**
 * One piece of turf. Each blade is a single triangle, and its three points stand at its root. The height of
 * the root is free, so it says when the blade has to go: 0 is the last one that stays far away.
 */
function cutTurf(): BufferGeometry {
  const roll = dice(23);
  const roots: number[] = [];
  const corners: number[] = [];
  const chances: number[] = [];
  for (let i = 0; i < BLADES; i++) {
    const root = [(roll() - 0.5) * TURF, (i + 1) / BLADES, (roll() - 0.5) * TURF];
    const chance = [roll(), roll()];
    for (const corner of CORNERS) {
      roots.push(...root);
      corners.push(...corner);
      chances.push(...chance);
    }
  }
  return new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(roots, 3))
    .setAttribute('corner', new Float32BufferAttribute(corners, 2))
    .setAttribute('chance', new Float32BufferAttribute(chances, 2));
}

const place = new Matrix4();

/** Grass grows only where the camera sees it from near. It stands still while the camera goes along. */
export function createGrass(soilMap: DataTexture, wave: Wave, seconds: Seconds): Grass {
  const { material, feet, eye, share } = createBlades(soilMap, wave, seconds);
  const turf = cutTurf();
  // Far away most blades are gone. So there only the first ones of the same turf are drawn.
  const fields = LEVELS.map(({ part }) => {
    const mesh = new InstancedMesh(new BufferGeometry().copy(turf), material, MOST);
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    return { mesh, part };
  });
  const simplify = (isPlain: boolean) => {
    share.value = isPlain ? PLAIN : 1;
    for (const { mesh, part } of fields)
      mesh.geometry.setDrawRange(0, Math.ceil(BLADES * part * share.value) * CORNERS.length);
  };
  simplify(false);
  return {
    view: new Group().add(...fields.map(({ mesh }) => mesh)),
    lay(pieces) {
      for (const { mesh } of fields) mesh.count = 0;
      for (const { x, z, away } of pieces) {
        const field = fields.findLast((_, i) => away >= (LEVELS[i]?.from ?? 0));
        if (field && field.mesh.count < MOST)
          field.mesh.setMatrixAt(field.mesh.count++, place.makeTranslation(x, 0, z));
      }
      for (const { mesh } of fields) {
        mesh.visible = mesh.count > 0;
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
    draw(from, at) {
      eye.value.copy(from);
      feet.value.copy(at);
    },
    simplify,
  };
}

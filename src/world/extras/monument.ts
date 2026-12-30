import { Group, Mesh } from 'three/webgpu';
import { cutOut, roundOff } from '../../shared/cut.ts';
import { createEngraved, layLetters } from '../../shared/letters.ts';
import type { Models } from '../../shared/model.ts';
import { clearUp } from '../../shared/seeThrough.ts';
import type { Extra } from './contract.ts';
import { MONUMENT } from './texts.ts';

const PLATE = { width: 2.3, height: 0.95 };
const BRONZE = 0x35291f;
/** The dates are the largest line, everybody shall see them. */
const SIZES = [0.2, 0.25, 0.135];
const SERIF = { weight: 700, family: 'Georgia, "Times New Roman", serif' };

/** Somebody who never lived, with dates that cannot be true, on the stone he invented. */
export function createMonument({ monument }: Models): Extra {
  const lines = MONUMENT.map((text, i) => ({ text, size: SIZES[i] ?? 0, ...SERIF }));
  const plate = new Mesh(
    layLetters(cutOut(roundOff(PLATE.width, PLATE.height, 0.04), 0.05, BRONZE), PLATE),
    clearUp(createEngraved(PLATE, lines)),
  );
  plate.receiveShadow = true;
  plate.position.set(0, 0.67, 0.59);
  return {
    view: new Group().add(monument.view, plate),
    obstacles: [
      { x: 0, z: -0.1, radius: 0.25 },
      // There is room for somebody else beside him.
      ...[-0.75, 0, 0.75].map((x) => ({ x, z: 0, radius: 0.72, top: 1.3, isFlat: true })),
    ],
  };
}

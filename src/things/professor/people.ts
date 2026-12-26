import { Group } from 'three/webgpu';
import { arc, smooth } from '../../core/curves.ts';
import { createPlate } from '../../shared/board.ts';
import { LEAP } from './logic.ts';
import { buildRealProfessor, PEDESTAL_HIGH, PILE_HIGH } from './parts.ts';
import { BOOKS } from './spots.ts';
import { PLEA } from './texts.ts';

const LEAP_HIGH = 1.5;
/** On the pedestal nobody overlooks him any more. */
const GROWS = 0.5;

interface People {
  readonly view: Group;
  /** `fallen`: for how many steps the famous one has been falling. */
  draw(fallen: number, now: number): void;
}

/** The real professor with his little sign. */
export function createPeople(): People {
  const professor = new Group();
  const plea = createPlate(1.55, 0.5, PLEA);
  plea.position.set(0, 1.5, 0.05);
  professor.add(buildRealProfessor(), plea);

  function drawProfessor(fallen: number, now: number): void {
    const part = Math.min(1, Math.max(0, (fallen - LEAP.from) / LEAP.steps));
    const way = 1 - smooth(part);
    const hop = Math.abs(Math.sin(now * 5)) * (part === 0 ? 0.22 : 0.06);
    const high = PEDESTAL_HIGH + (PILE_HIGH - PEDESTAL_HIGH) * way + LEAP_HIGH * arc(part);
    professor.position.set(BOOKS.x * way, high + hop, BOOKS.z * way);
    professor.scale.setScalar(1 + GROWS * (1 - way));
    professor.rotation.set(0, Math.PI * 2 * (1 - way), Math.sin(now * 5) * 0.1 * way);
  }

  return { view: professor, draw: drawProfessor };
}

import { Group } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createNote, createSign } from '../../shared/board.ts';
import type { Models } from '../../shared/model.ts';
import { isRepaired, type Shoal } from './logic.ts';
import { createShoal } from './shoal.ts';
import { createSplashes } from './splash.ts';
import { NOTE, SIGN, SIGN_SMALL } from './texts.ts';

const NOTE_SIZE = 1.9;

interface SalmonView {
  readonly view: Group;
  draw(before: Shoal, now: Shoal, steps: number, share: number): void;
}

/** Six slices of salmon that turn into fish, the drops, the sign and the note. */
export function createSalmonView({ salmon }: Models): SalmonView {
  const shoal = createShoal(salmon);
  const splashes = createSplashes(salmon);
  const sign = createSign(SIGN, SIGN_SMALL);
  sign.position.set(1.25, -0.3, -4.7);
  const note = createNote(NOTE, NOTE_SIZE);
  note.view.position.set(-1.2, 1.7, -1.5);
  return {
    view: new Group().add(...shoal.views, splashes.view, sign, note.view),
    draw(before, now, steps, share) {
      shoal.draw(before, now, steps, share);
      splashes.draw(now, share);
      note.draw(isRepaired(now), (steps + share) * STEP_SECONDS);
    },
  };
}

import { Group, InstancedMesh, Sphere, Vector3 } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createNote, createSign } from '../../shared/board.ts';
import type { Models } from '../../shared/model.ts';
import { createColumns } from './column.ts';
import { createDrops } from './drops.ts';
import { createFoam } from './foam.ts';
import { isRepaired, type Shoal } from './logic.ts';
import { createShoal } from './shoal.ts';
import { NOTE, SIGN, SIGN_SMALL } from './texts.ts';

export const SIGN_AT = { x: 1.25, y: -0.3, z: -4.7 };
const NOTE_SIZE = 1.9;
/** Whatever swims, flies or splashes stays inside of it. Somebody who does not see the lake need not draw it. */
const AROUND = new Sphere(new Vector3(3, 1, 0), 17);

interface SalmonView {
  readonly view: Group;
  draw(before: Shoal, now: Shoal, steps: number, share: number): void;
}

/** Six slices of salmon that turn into fish, the drops, the sign and the note. */
export function createSalmonView({ salmon }: Models): SalmonView {
  const shoal = createShoal(salmon);
  const [foam, columns, drops] = [createFoam(), createColumns(), createDrops()];
  foam.view.renderOrder = 1;
  columns.view.renderOrder = 2;
  const all = [...shoal.views, foam.view, columns.view, drops.view];
  for (const one of all) {
    one.frustumCulled = true;
    if (one instanceof InstancedMesh) one.boundingSphere = AROUND;
    else one.geometry.boundingSphere = AROUND;
  }
  const sign = createSign(SIGN, SIGN_SMALL);
  sign.position.set(SIGN_AT.x, SIGN_AT.y, SIGN_AT.z);
  const note = createNote(NOTE, NOTE_SIZE);
  note.view.position.set(-1.2, 1.7, -1.5);
  return {
    view: new Group().add(...all, sign, note.view),
    draw(before, now, steps, share) {
      shoal.draw(before, now, steps, share);
      for (const water of [foam, columns, drops]) water.draw(now.splashes, share);
      note.draw(isRepaired(now), (steps + share) * STEP_SECONDS);
    },
  };
}

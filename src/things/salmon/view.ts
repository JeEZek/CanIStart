import { Group, InstancedMesh, Sphere, Vector3 } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createNote, createSign } from '../../shared/board.ts';
import type { Models } from '../../shared/model.ts';
import { createColumns } from './column.ts';
import { createDrops } from './drops.ts';
import { createFoam } from './foam.ts';
import { isRepaired } from './logic.ts';
import { SIGN_AT } from './pool.ts';
import { createShoal } from './shoal.ts';
import type { Lake } from './state.ts';
import { NOTE, SIGN, SIGN_SMALL } from './texts.ts';

/** The note opens beside the visitor, a little behind him. */
const NOTE_AT = { size: 1.8, aside: 2.4, high: 1.85, behind: -1.3 };
/** East of this place it opens on his left side. */
const EAST = 3;
/** Whatever swims, flies or splashes stays inside of it. Somebody who does not see the lake need not draw it. */
const AROUND = new Sphere(new Vector3(3, 1, 0), 17);

interface SalmonView {
  readonly view: Group;
  draw(before: Lake, now: Lake, share: number): void;
}

/** Everything that swims, the water that it throws up, the sign and the note. */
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
  sign.rotation.y = SIGN_AT.turn;
  const note = createNote(NOTE, NOTE_AT.size);
  return {
    view: new Group().add(...all, sign, note.view),
    draw(before, now, share) {
      shoal.draw(before, now, share);
      for (const water of [foam, columns, drops]) water.draw(now.bursts, share);
      const { x, z } = now.middle;
      const aside = x > EAST ? -NOTE_AT.aside : NOTE_AT.aside;
      note.view.position.set(x + aside, NOTE_AT.high, z + NOTE_AT.behind);
      note.draw(isRepaired(now), (now.steps + share) * STEP_SECONDS);
    },
  };
}

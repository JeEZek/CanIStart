import { arc, smooth } from '../../core/curves.ts';
import type { Model } from '../../shared/model.ts';
import { pop } from '../../shared/pop.ts';
import { FOLDS } from './frame.ts';
import type { Moment } from './parts.ts';

/** They jump out of the walls when the house is whole, one after the other. */
const JUMPERS = [
  { name: 'corner', waits: 0.25 },
  { name: 'window0', waits: 0.35 },
  { name: 'window1', waits: 0.5 },
  { name: 'chimney', waits: 0.7 },
] as const;
const POPS_SECONDS = 0.45;
const DOOR = { waits: 0.8, seconds: 0.4, opens: -1.9 };
/** So far the roof tilts when it trembles. */
const TILTS = 0.006;
/** He pulls at one post of the edge, so it stands askew while the front leans back. */
const ASKEW = 0.8;
/** With every fold the house shakes, with the last one it leaps and lands. */
const SHAKES = { far: 0.07, last: 0.11, haste: 28, calms: 6 };
const LEAPS = { seconds: 0.24, high: 0.17 };

/** The front, and behind it everything that he pulls out. */
export function createBody(model: Model) {
  const { front, door, shell, edge, back } = model.parts([
    'front',
    'door',
    'shell',
    'edge',
    'back',
  ]);
  const jumpers = JUMPERS.map(({ name, waits }) => ({ part: model.parts([name])[name], waits }));
  return {
    draw({ since, jumped, folds, depth, lean, trembles, raised }: Moment) {
      const isLast = folds === FOLDS;
      const landed = Math.max(0, jumped - (isLast ? LEAPS.seconds : 0));
      const shake = Math.exp(-SHAKES.calms * landed) * Math.sin(SHAKES.haste * landed);
      const wide = 1 + shake * (isLast ? SHAKES.last : SHAKES.far);
      const high = isLast ? arc(Math.min(1, jumped / LEAPS.seconds)) * LEAPS.high : 0;
      for (const half of [front, shell]) {
        half.rotation.x = -lean;
        half.position.y = high;
        half.scale.set(wide, 2 - wide, 1);
      }
      shell.rotation.z = trembles * TILTS;
      shell.position.y += raised;
      shell.updateMatrix();

      edge.position.z = back.position.z = -depth;
      edge.rotation.y = lean * ASKEW;
      edge.scale.setScalar(since > 0 ? 0 : 1);
      back.scale.setScalar(since > 0 ? 1 : 0);
      door.rotation.y = DOOR.opens * smooth((since - DOOR.waits) / DOOR.seconds);
      for (const { part, waits } of jumpers)
        part.scale.setScalar(pop((since - waits) / POPS_SECONDS));
    },
  };
}

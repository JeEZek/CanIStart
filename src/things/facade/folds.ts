import { Vector3 } from 'three/webgpu';
import type { Model } from '../../shared/model.ts';
import { BEHIND, FOLDED, FOLDS, FULL, HALF, PANEL, PANELS, SKIN, SLOPE, TOP } from './frame.ts';
import { allOf, type Moment } from './parts.ts';

const SIN = Math.sin(SLOPE);
const COS = Math.cos(SLOPE);
/** So deep the folds of the walls and of the roof go in. */
const DEEP = { wall: 0.24, roof: 0.2 };
/** A dark cloth hangs so far behind the deepest folds, so that nobody looks through between the panels. */
const LINING = 0.104;
/** So deep is one panel of a fold that is closed. */
const CLOSED = (FOLDED - BEHIND) / PANELS;

/** Four rows of panels. `at` is the line around which they turn, and a fold goes in against `out`. */
const ROWS = [
  { name: 'wallR', cloth: 'darkWall', at: [HALF + SKIN, 0], out: [1, 0], deep: DEEP.wall },
  {
    name: 'roofR',
    cloth: 'darkRoof',
    at: [SKIN * SIN, TOP + SKIN * COS],
    out: [SIN, COS],
    deep: DEEP.roof,
  },
  { name: 'wallL', cloth: null, at: [-HALF - SKIN, 0], out: [-1, 0], deep: DEEP.wall },
  {
    name: 'roofL',
    cloth: null,
    at: [-SKIN * SIN, TOP + SKIN * COS],
    out: [-SIN, COS],
    deep: DEEP.roof,
  },
] as const;

/** Walls and roof as an accordion: always two panels make one fold. The one next to the edge opens first. */
export function createFolds(model: Model) {
  const rows = ROWS.map(({ name, cloth, at: [x, y], out: [outX, outY], deep }) => ({
    panels: allOf(model, name, PANELS),
    cloth: cloth && model.parts([cloth])[cloth],
    x,
    y,
    outX,
    outY,
    deep,
    axis: new Vector3(outY, -outX, 0),
  }));
  /** Where every fold begins, how deep one of its panels is now, and how far it could go in. */
  const folds = allOf(model, 'rod', FOLDS).map((rod) => ({ rod, z: 0, step: 0, most: 0 }));
  return {
    /** Pulls everything out until it reaches the edge. */
    draw({ depth }: Moment) {
      const open = ((depth - FOLDED) / (FULL - FOLDED)) * FOLDS;
      let z = -BEHIND;
      let before = 0;
      let deepest = 0;
      folds.forEach((fold, i) => {
        const part = Math.min(1, Math.max(0, open - (FOLDS - 1 - i)));
        const step = CLOSED + (PANEL - CLOSED) * part;
        const most = Math.sqrt(Math.max(0, PANEL ** 2 - step ** 2));
        const { rod } = fold;
        // It covers the corner where a fold looks out of the wall. Between two flat ones there is none.
        rod.position.z = z;
        rod.scale.x = rod.scale.z = Math.min(1, Math.max(before, most) / DEEP.wall);
        fold.z = z;
        fold.step = step;
        fold.most = most;
        z -= step * 2;
        before = most;
        deepest = Math.max(deepest, most);
      });
      for (const { panels, cloth, x, y, outX, outY, deep, axis } of rows) {
        panels.forEach((panel, i) => {
          const fold = folds[Math.floor(i / 2)];
          if (!fold) return;
          const { step, most } = fold;
          const goesIn = Math.min(deep, most);
          const angle = Math.atan2(goesIn, step);
          const isIn = i % 2;
          panel.position.set(
            x - outX * goesIn * isIn,
            y - outY * goesIn * isIn,
            fold.z - step * isIn,
          );
          panel.quaternion.setFromAxisAngle(axis, isIn ? angle : -angle);
          panel.scale.z = Math.hypot(goesIn, step) / PANEL;
        });
        if (!cloth) continue;
        const behind = Math.min(deep, deepest) + LINING;
        cloth.position.set(x - outX * behind, y - outY * behind, -BEHIND);
        cloth.scale.z = (depth - BEHIND) / (FULL - BEHIND);
      }
    },
  };
}

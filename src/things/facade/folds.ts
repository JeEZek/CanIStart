import { Quaternion, Vector3 } from 'three/webgpu';
import type { Model } from '../../shared/model.ts';
import { BEHIND, PANEL, PANELS, SKIN, SLOPE, TOP } from './frame.ts';
import { FULL, HALF } from './logic.ts';
import { allOf } from './parts.ts';

const SIN = Math.sin(SLOPE);
const COS = Math.cos(SLOPE);
/** So deep the folds of the walls and of the roof go in. */
const DEEP = { wall: 0.24, roof: 0.2 };
/** A dark cloth hangs so far behind the deepest folds, so that nobody looks through between the panels. */
const LINING = 0.104;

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

/** Walls and roof as an accordion: always two panels make one fold. */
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
  const rods = allOf(model, 'rod', PANELS / 2 - 1);
  const turn = new Quaternion();
  return {
    /** Pulls everything out until it is so far behind the front. */
    draw(depth: number) {
      const step = (depth - BEHIND) / PANELS;
      const most = Math.sqrt(Math.max(0, PANEL ** 2 - step ** 2));
      for (const { panels, cloth, x, y, outX, outY, deep, axis } of rows) {
        const goesIn = Math.min(deep, most);
        const angle = Math.atan2(goesIn, step);
        const long = Math.hypot(goesIn, step) / PANEL;
        panels.forEach((panel, i) => {
          const isIn = i % 2;
          const z = -BEHIND - i * step;
          panel.position.set(x - outX * goesIn * isIn, y - outY * goesIn * isIn, z);
          panel.quaternion.copy(turn.setFromAxisAngle(axis, isIn ? angle : -angle));
          panel.scale.z = long;
        });
        if (!cloth) continue;
        const behind = goesIn + LINING;
        cloth.position.set(x - outX * behind, y - outY * behind, -BEHIND);
        cloth.scale.z = (depth - BEHIND) / (FULL - BEHIND);
      }
      // Where a fold looks out of the wall there is a white rod. The flat wall needs none.
      rods.forEach((rod, i) => {
        rod.position.z = -BEHIND - (i + 1) * 2 * step;
        rod.scale.x = rod.scale.z = Math.min(1, most / DEEP.wall);
      });
    },
  };
}

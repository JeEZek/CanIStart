import { Quaternion, Vector3 } from 'three/webgpu';
import type { Model } from '../../shared/model.ts';
import { BEHIND, PANEL, PANELS, SKIN, SLOPE, TOP } from './frame.ts';
import { HALF } from './logic.ts';
import { allOf } from './parts.ts';

const SIN = Math.sin(SLOPE);
const COS = Math.cos(SLOPE);
/** So deep the folds of the walls and of the roof go in. */
const DEEP = { wall: 0.24, roof: 0.2 };

/** Four rows of panels. `at` is the line around which they turn, and a fold goes in against `out`. */
const ROWS = [
  { name: 'wallR', at: [HALF + SKIN, 0], out: [1, 0], deep: DEEP.wall },
  { name: 'roofR', at: [SKIN * SIN, TOP + SKIN * COS], out: [SIN, COS], deep: DEEP.roof },
  { name: 'wallL', at: [-HALF - SKIN, 0], out: [-1, 0], deep: DEEP.wall },
  { name: 'roofL', at: [-SKIN * SIN, TOP + SKIN * COS], out: [-SIN, COS], deep: DEEP.roof },
] as const;

/** Walls and roof as an accordion: always two panels make one fold. */
export function createFolds(model: Model) {
  const rows = ROWS.map(({ name, at: [x, y], out: [outX, outY], deep }) => ({
    panels: allOf(model, name, PANELS),
    x,
    y,
    outX,
    outY,
    deep,
    axis: new Vector3(outY, -outX, 0),
  }));
  const turn = new Quaternion();
  return {
    /** Pulls everything out until it is so far behind the front. */
    draw(depth: number) {
      const step = (depth - BEHIND) / PANELS;
      const most = Math.sqrt(Math.max(0, PANEL ** 2 - step ** 2));
      for (const { panels, x, y, outX, outY, deep, axis } of rows) {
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
      }
    },
  };
}

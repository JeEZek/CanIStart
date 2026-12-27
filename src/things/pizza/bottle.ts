import { type Mesh, type Object3D, PlaneGeometry } from 'three/webgpu';
import { arc } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { paint, show } from '../../shared/board.ts';
import { WHITE } from '../../shared/colours.ts';
import { createLettered, layLetters } from '../../shared/letters.ts';
import type { Model } from '../../shared/model.ts';
import { pop } from '../../shared/pop.ts';
import { clearUp } from '../../shared/seeThrough.ts';
import { carve, NO_WOOD } from '../../shared/wood.ts';
import { TOP } from './layout.ts';
import { BOTTLE_X, FALL_STEPS } from './logic.ts';
import type { Moment } from './moment.ts';
import { LABEL } from './texts.ts';

/** The blue of its cap. */
const BLUE = 0x1f63b8;
const STANDS = TOP + 0.12;
/** The label goes around the belly of the bottle, a little in front of the plastic. */
const STICKER = {
  width: 1.14,
  height: 0.54,
  radius: 0.441,
  middle: 0.58,
  parts: 14,
  letters: 0.62,
};
/** The bottle dives into the bin head first and stays a little crooked. Then its foot is so high and so far beside the middle. */
const DIVE = { arc: 1.5, turn: -Math.PI + 0.15, foot: 1.7, aside: -0.13 };
const BIN = { x: (BOTTLE_X.from + BOTTLE_X.to) / 2, opensSeconds: 0.35 };

/** Blue paper with the word in white, bent around the bottle. */
function createLabel(): Mesh {
  const { width, height, radius, middle, parts, letters } = STICKER;
  const size = { width, height };
  const sheet = layLetters(carve(new PlaneGeometry(width, height, parts, 1), BLUE, NO_WOOD), size);
  const place = sheet.getAttribute('position');
  const normal = sheet.getAttribute('normal');
  for (let i = 0; i < place.count; i++) {
    const angle = place.getX(i) / radius;
    place.setXYZ(i, Math.sin(angle) * radius, place.getY(i), Math.cos(angle) * radius);
    normal.setXYZ(i, Math.sin(angle), 0, Math.cos(angle));
  }
  const label = show(sheet, clearUp(createLettered(size, [paint(LABEL, letters)], WHITE)));
  label.castShadow = false;
  label.position.y = middle;
  return label;
}

/** The bottle in the middle of the pizza. When the glue gives up, it dives into a bin, and whoever runs into the bin pushes it on. */
export function createBottle(model: Model, table: Object3D) {
  const { bottle, bin } = model.parts(['bottle', 'bin']);
  bottle.add(createLabel());
  return {
    /** `z` is how far the bin has rolled with the bottle. */
    draw(z: number, { since, now, pizza }: Moment) {
      bin.scale.setScalar(pop(since / BIN.opensSeconds));
      if (since === 0) {
        bottle.position.set(0, STANDS, -0.1).applyMatrix4(table.matrix);
        bottle.quaternion.copy(table.quaternion);
        bottle.rotateZ(Math.sin(now * 34) * 0.08 * pizza.jolt);
        return;
      }
      const fallen = Math.min(1, since / (FALL_STEPS * STEP_SECONDS));
      const high = STANDS + (DIVE.foot - STANDS) * fallen + arc(fallen) * DIVE.arc;
      bin.position.set(BIN.x, 0, z);
      bottle.position.set((BIN.x + DIVE.aside) * fallen, high, z * fallen);
      bottle.rotation.set(0, 0, DIVE.turn * fallen);
    },
  };
}

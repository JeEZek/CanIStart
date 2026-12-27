import { type Mesh, Object3D, PlaneGeometry } from 'three/webgpu';
import { arc } from '../../core/curves.ts';
import { paint, show } from '../../shared/board.ts';
import { WHITE } from '../../shared/colours.ts';
import { createLettered, layLetters } from '../../shared/letters.ts';
import type { Model } from '../../shared/model.ts';
import { clearUp } from '../../shared/seeThrough.ts';
import { carve, NO_WOOD } from '../../shared/wood.ts';
import { BIN, TOP } from './layout.ts';
import type { Moment } from './moment.ts';
import { LABEL } from './texts.ts';

/** The blue of its cap. */
const BLUE = 0x1f63b8;
/** On the thickest glue, a little behind the middle. */
const STANDS = { y: TOP + 0.12, z: -0.1 };
/** The label goes around the belly of the bottle, a little in front of the plastic. */
const STICKER = {
  width: 1.14,
  height: 0.54,
  radius: 0.441,
  middle: 0.58,
  parts: 14,
  letters: 0.62,
};
/** It dives into the bin head first and stays a little crooked. Then its foot is so high and so far beside the middle. */
const DIVES = {
  haste: 16,
  seconds: 0.75,
  arc: 1.7,
  turn: -Math.PI + 0.15,
  foot: 1.7,
  aside: -0.13,
};
/** The bin gets shorter when the bottle hits its bottom. */
const HITS = { seconds: 0.35, shorter: 0.2 };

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

/** The bottle in the middle of the pizza. When the glue gives up, it dives into the bin. */
export function createBottle(model: Model, table: Object3D) {
  const { bottle, bin } = model.parts(['bottle', 'bin']);
  bottle.add(createLabel());
  bin.position.set(BIN.x, 0, BIN.z);
  /** Its way through the air. */
  const dive = new Object3D();

  return {
    draw({ since, lean }: Moment) {
      bottle.position.set(0, STANDS.y, STANDS.z).applyMatrix4(table.matrix);
      bottle.quaternion.copy(table.quaternion);
      bottle.rotateX(lean.z).rotateZ(-lean.x);
      if (since === 0) return;
      const part = Math.min(1, since / DIVES.seconds);
      dive.position.set(
        (BIN.x + DIVES.aside) * part,
        STANDS.y + (DIVES.foot - STANDS.y) * part + arc(part) * DIVES.arc,
        STANDS.z + (BIN.z - STANDS.z) * part,
      );
      dive.rotation.z = DIVES.turn * part;
      // It jumps off from where it stands and how it leans.
      const jumps = 1 - Math.exp(-since * DIVES.haste);
      bottle.position.lerp(dive.position, jumps);
      bottle.quaternion.slerp(dive.quaternion, jumps);
      const hit = Math.min(1, Math.max(0, (since - DIVES.seconds) / HITS.seconds));
      const short = Math.sin(hit * Math.PI * 3) * (1 - hit) * HITS.shorter;
      bin.scale.set(1 + short / 2, 1 - short, 1 + short / 2);
    },
  };
}

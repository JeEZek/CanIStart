import { Bone, type BufferGeometry, CylinderGeometry } from 'three/webgpu';
import { arc, smooth } from '../../core/curves.ts';
import type { Model } from '../../shared/model.ts';
import { carve, glue, NO_WOOD } from '../../shared/wood.ts';
import { SLAM } from './wayDown.ts';

/** A straw hat with a red band, on the head of the man, who is so tall. */
const HAT = { high: 1.09, back: -0.03, straw: 0xe9c56c, band: 0xb3202c };
/** When the board hits the ground it flies up, turns around and lands on his head again. In steps. */
const FLIES = { high: 1.5, back: 0.35, steps: 62, turns: 3 };

const disc = (radius: number, high: number, y: number, colour: number): BufferGeometry =>
  carve(new CylinderGeometry(radius, radius, high, 28), colour, NO_WOOD).translate(0, y, 0);

export function createHat(model: Model) {
  const { fan1Waist } = model.parts(['fan1Waist']);
  const bone = new Bone();
  fan1Waist.add(bone);
  const home = HAT.high - fan1Waist.position.y;
  return {
    bone,
    shape: glue([
      disc(0.34, 0.025, 0, HAT.straw),
      disc(0.21, 0.16, 0.08, HAT.straw),
      disc(0.215, 0.05, 0.035, HAT.band),
    ]),
    draw(fallen: number) {
      const flown = Math.min(1, Math.max(0, (fallen - SLAM) / FLIES.steps));
      const high = arc(flown);
      bone.position.set(0, home + FLIES.high * high, HAT.back - FLIES.back * high);
      bone.rotation.set(-0.1 - Math.PI * 2 * smooth(flown), flown * FLIES.turns * 2, 0.06);
    },
  };
}

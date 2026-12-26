import { type BufferGeometry, Vector3 } from 'three/webgpu';
import { dice } from '../dice.ts';
import { buildCards, buildWood, type Card, join } from './cards.ts';
import { CELLS } from './picture.ts';

const TALL = 3.25;
const FOOT = 0.1;
const WIDE = 0.86;
/** The branches stand in rings, each one hangs over the next one below. */
const TURNED = 2.2;
const RINGS = 9;
const GOLDEN_ANGLE = 2.4;

/** A slender fir. Its branches hang down like the tiles of a roof. `count` is the number of its cards. */
export function buildFir(count: number): BufferGeometry {
  const roll = dice(7);
  const size = Math.sqrt(270 / count);
  const cards = Array.from({ length: count }, (_, i): Card => {
    // More branches below, where the fir is wide.
    const part = 1 - (1 - (i + 0.5) / count) ** 0.62;
    const ring = 1 - ((part * RINGS) % 1);
    const reach = WIDE * (1 - part) ** 0.85 * (0.88 + 0.12 * ring) * (0.86 + roll() * 0.2) + 0.03;
    const angle = i * GOLDEN_ANGLE + roll() * 0.5;
    const out = new Vector3(Math.sin(angle), 0, Math.cos(angle));
    const hangs = 0.75 + (roll() - 0.5) * 0.9;
    const long = Math.min(1.5, size) * (0.2 + 0.4 * (1 - part));
    const up = out
      .clone()
      .multiplyScalar(Math.cos(hangs))
      .setY(-Math.sin(hangs))
      .multiplyScalar(long);
    const tip = out.clone().multiplyScalar(reach);
    tip.y = FOOT + part * (TALL - FOOT);
    // A branch is turned around itself, so that the needles stick out to all sides.
    const right = new Vector3(Math.cos(angle), 0, -Math.sin(angle))
      .applyAxisAngle(up.clone().normalize(), (roll() - 0.5) * TURNED)
      .multiplyScalar(size * (0.12 + 0.5 * (1 - part)));
    return {
      middle: tip.clone().addScaledVector(up, -0.5),
      right,
      up,
      around: new Vector3(0, tip.y - 0.25, 0),
      cell: i % CELLS ** 2,
      light: [0.8, 1 + roll() * 0.4],
    };
  });
  const trunk = buildWood(new Vector3(0, -0.2, 0), new Vector3(0, TALL, 0), [0.08, 0.012], 4);
  return join([buildCards(cards), trunk]);
}

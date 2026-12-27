import { type BufferGeometry, ConeGeometry, Vector3 } from 'three/webgpu';
import { dice } from '../dice.ts';
import { buildCards, buildCore, buildWood, type Card, join } from './cards.ts';
import { CELLS, NEEDLES } from './picture.ts';

const TALL = 3.25;
const FOOT = 0.1;
const TOP = { wide: 0.13, high: 0.36, over: 0 };
/** The branches below it end a little lower, so that their roots do not stick out. */
const LAST = 3.1;
const WIDE = 0.86;
const CARDS = 250;
/** Nobody ever sees the back of a tree. So far around it to both sides there are branches. */
const AROUND = 2.8;
/** The inside begins above the lowest needles. It is much slimmer than the tree. */
const CORE = { foot: 0.3, wide: 0.42, light: 0.6 };
/** So far a branch may be turned around itself. */
const TURNED = 2.2;
/** The branches stand in rings, each one hangs over the next one below. */
const RINGS = 9;
const GOLDEN_RATIO = 0.618;

/** A slender fir. Its branches hang down like the tiles of a roof. */
export function buildFir(): BufferGeometry {
  const roll = dice(7);
  const cards: Card[] = Array.from({ length: CARDS }, (_, i): Card => {
    // More branches below, where the fir is wide.
    const part = 1 - (1 - (i + 0.5) / CARDS) ** 0.72;
    const ring = 1 - ((part * RINGS) % 1);
    const reach = WIDE * (1 - part) ** 0.85 * (0.88 + 0.12 * ring) * (0.86 + roll() * 0.2) + 0.03;
    const angle = (((i * GOLDEN_RATIO) % 1) * 2 - 1) * AROUND + roll() * 0.4;
    const out = new Vector3(Math.sin(angle), 0, Math.cos(angle));
    // The upper ones are short and hang close to the trunk.
    const hangs = 0.75 + 0.5 * part + (roll() - 0.5) * (0.9 - 0.6 * part);
    const long = 0.2 + 0.4 * (1 - part);
    const up = out
      .clone()
      .multiplyScalar(Math.cos(hangs))
      .setY(-Math.sin(hangs))
      .multiplyScalar(long);
    const tip = out.clone().multiplyScalar(reach);
    tip.y = FOOT + part * (LAST - FOOT);
    // A branch is turned around itself, so that the needles stick out to all sides.
    const right = new Vector3(Math.cos(angle), 0, -Math.sin(angle))
      .applyAxisAngle(up.clone().normalize(), (roll() - 0.5) * TURNED)
      .multiplyScalar(0.12 + 0.5 * (1 - part));
    return {
      middle: tip.clone().addScaledVector(up, -0.5),
      right,
      up,
      around: new Vector3(0, tip.y - 0.25, 0),
      cell: NEEDLES + (i % CELLS),
      light: [0.8, 1 + roll() * 0.4],
    };
  });
  // Two narrow twigs stand upright at the top, across each other.
  for (const right of [new Vector3(TOP.wide, 0, 0), new Vector3(0, 0, TOP.wide)])
    cards.push({
      middle: new Vector3(0, TALL - TOP.high / 2 + TOP.over, 0),
      right,
      up: new Vector3(0, TOP.high, 0),
      around: new Vector3(0, TALL - TOP.high, 0),
      cell: NEEDLES,
      light: [0.8, 1.2],
    });
  const trunk = buildWood(new Vector3(0, -0.2, 0), new Vector3(0, LAST, 0), [0.08, 0.012], 4);
  const high = LAST - FOOT - CORE.foot;
  const inside = new ConeGeometry(WIDE * CORE.wide, high, 7, 5, true);
  inside.translate(0, LAST - high / 2, 0);
  return join([buildCore(inside, NEEDLES, CORE.light), buildCards(cards), trunk]);
}

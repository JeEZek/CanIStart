import type { Walker } from '../../core/walk.ts';
import { awayFrom, type HeightAt, SIGN_AT, type Spot, stayInside } from './pool.ts';
import type { Swimmer } from './swimmer.ts';

/** A slice comes down so far beside him and so far behind him, and its fish leaps on in the same direction. */
const FALLS = { aside: 2.15, behind: 0.45, onwards: 2.7 };
/** He also looks for places farther behind him and one a little before him. */
const FARTHER = [0, 0.5, 1, 1.6, -0.6];
const DEEP = -0.14;
/** Nearer to the sign it hides the splash, and nearer to somebody else the slice would hit him. */
const ROOM = { sign: 1.7, others: 1.3 };
/** What is wrong with a place, the worst first. */
const BAD = { dry: 6, hidden: 3, otherSide: 0.7, farther: 0.4 };

/** The best water beside him: where the slice falls in, and where the fish dives in again. */
export function findWater(him: Walker, others: readonly Swimmer[], heightAt: HeightAt) {
  const isDeep = ({ x, z }: Spot) => heightAt(x, z) < DEEP;
  const first = him.x > 2 ? -1 : 1;
  const all = [first, -first].flatMap((side) =>
    FARTHER.map((back) => {
      const wide = side * Math.sqrt(1 - (back / 2.4) ** 2);
      const at = { x: him.x + wide * FALLS.aside, z: him.z - FALLS.behind - back * 0.9 };
      const wanted = { x: at.x + wide * FALLS.onwards, z: at.z - back * 0.7 };
      const to = stayInside(wanted);
      let bad = awayFrom(wanted, to) + back * BAD.farther;
      if (side !== first) bad += BAD.otherSide;
      if (!isDeep(at) || !isDeep(wanted)) bad += BAD.dry;
      if (awayFrom(at, SIGN_AT) < ROOM.sign) bad += BAD.hidden;
      for (const one of others) bad += Math.max(0, ROOM.others - awayFrom(one, at));
      return { at, to, bad };
    }),
  );
  return all.reduce((best, one) => (one.bad < best.bad ? one : best));
}

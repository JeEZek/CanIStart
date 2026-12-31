import type { Circle, Walker } from '../core/walk.ts';
import type { Models } from '../shared/model.ts';
import { createAlarm } from '../things/alarm/index.ts';
import { createCar } from '../things/car/index.ts';
import type { Thing } from '../things/contract.ts';
import { createFacade } from '../things/facade/index.ts';
import { createHand } from '../things/hand/index.ts';
import { createPizza } from '../things/pizza/index.ts';
import { createProfessor } from '../things/professor/index.ts';
import { createSalmon } from '../things/salmon/index.ts';
import { createStairs } from '../things/stairs/index.ts';
import { heightAt, LAKE, SQUARE } from '../world/map.ts';
import type { Floor } from '../world/meadow/soil.ts';
import { type Place, type Placed, putDown } from './placing.ts';
import { toWorld } from './spot.ts';

/** A road around the middle of a thing. It consists of so many pieces, so that the grass grows again inside of it. */
const ringOf = (radius: number, wide: number, pieces: number): readonly Floor[] =>
  Array.from({ length: pieces }, (_, i) => {
    const turn = (i / pieces) * Math.PI * 2;
    const long = 2 * (radius + wide / 2) * Math.tan(Math.PI / pieces);
    return { x: Math.sin(turn) * radius, z: Math.cos(turn) * radius, turn, wide: long, deep: wide };
  });

const BELL = { x: 5.4, z: -20.6 };

/**
 * Where every broken thing stands, in the order of the list on the yellow note. The first one stands beside the road
 * to the village, two of them at its square, and to every other one leads a road of its own.
 */
export const PLACES = {
  hand: { create: createHand, x: -6.8, z: 27.8, turn: 0.1, radius: 5 },
  car: {
    create: createCar,
    x: 22,
    z: 23.4,
    radius: 7,
    floors: ringOf(4.2, 2.2, 24),
  },
  pizza: { create: createPizza, x: -13, z: 5.4, radius: 6.3 },
  salmon: {
    // They swim around, so they have to know where the water ends.
    create: (models) => createSalmon(models, (x, z) => heightAt(LAKE.x + x, LAKE.z + z)),
    ...LAKE,
    radius: 9,
  },
  professor: { create: createProfessor, x: SQUARE.x, z: SQUARE.z, radius: 6.2 },
  stairs: {
    create: createStairs,
    x: -19.4,
    z: -11.4,
    radius: 6.5,
    isHard: true,
    floors: [{ x: 3.9, z: 1.05, turn: 0.24, wide: 1.4, deep: 1.1 }],
  },
  alarm: {
    // The firemen run around, so they have to know how high the ground is there, seen from the bell.
    create: (models) =>
      createAlarm(models, (x, z) => heightAt(BELL.x + x, BELL.z + z) - heightAt(BELL.x, BELL.z)),
    ...BELL,
    radius: 6.5,
    floors: [{ x: 0, z: 0.3, turn: 0, wide: 3.6, deep: 2.6 }],
  },
  facade: {
    create: createFacade,
    x: 22.4,
    z: -20.4,
    radius: 6.5,
    floors: [
      { x: 0.52, z: -0.57, turn: -0.96, wide: 2.3, deep: 1.75 },
      { x: -2.34, z: 0.57, turn: -0.96, wide: 0.9, deep: 1 },
    ],
  },
} satisfies Record<string, Place<Thing>>;

const ALL: readonly Place<Thing>[] = Object.values(PLACES);

/** The room that the broken things need. */
export const ROOM: readonly Circle[] = ALL;

/** Where one stands on steel. */
export const HARD: readonly Circle[] = ALL.filter(({ isHard }) => isHard);

/** Where no grass may grow through them. */
export const FLOORS: readonly Floor[] = ALL.flatMap(({ x, z, turn = 0, floors = [] }) =>
  floors.map((floor) => ({
    ...floor,
    ...toWorld({ x, z, turn }, floor),
    turn: floor.turn + turn,
  })),
);

interface Things extends Placed<Thing> {
  /** Which ones are repaired, in the order of the table. */
  readonly done: readonly boolean[];
  /** The nearest thing that is still broken, if there is one. */
  nearest(visitor: Walker): Spot | null;
  /** Kirill repairs the nearest one himself. */
  finishNearest(visitor: Walker): void;
}

interface Spot {
  readonly x: number;
  readonly z: number;
  readonly distance: number;
}

/** Puts every broken thing in its place and knows what is still to do. */
export function placeThings(models: Models): Things {
  const placed = putDown(ALL, models, true);
  const done = ALL.map(() => false);
  /** Kirill has taken care of these. Some of them need a while until they are repaired. */
  const helped = new Set<Thing>();
  const findNearest = (visitor: Walker, isLeft = (thing: Thing) => !thing.isRepaired) => {
    let best = null;
    for (const { thing, spot } of placed.all) {
      const distance = Math.hypot(visitor.x - spot.x, visitor.z - spot.z);
      if (isLeft(thing) && distance < (best?.distance ?? Number.POSITIVE_INFINITY))
        best = { thing, x: spot.x, z: spot.z, distance };
    }
    return best;
  };
  return {
    ...placed,
    // These change while somebody plays, so nobody may only copy them.
    get obstacles() {
      return placed.obstacles;
    },
    get act() {
      return placed.act;
    },
    done,
    step(visitor, held, wish) {
      placed.step(visitor, held, wish);
      placed.all.forEach(({ thing }, i) => {
        done[i] = thing.isRepaired;
      });
    },
    nearest: (visitor) => findNearest(visitor),
    finishNearest(visitor) {
      const nearest = findNearest(visitor, (thing) => !thing.isRepaired && !helped.has(thing));
      if (!nearest) return;
      helped.add(nearest.thing);
      nearest.thing.finish();
    },
  };
}

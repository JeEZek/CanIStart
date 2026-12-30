import { Group, type Object3D, type Vector3 } from 'three/webgpu';
import type { Act } from '../core/act.ts';
import { NO_WISH, type Wish } from '../core/input.ts';
import type { Circle, Walker } from '../core/walk.ts';
import type { Models } from '../shared/model.ts';
import { isBuilding } from '../world/building/clock.ts';
import { createMotion, motionOf, planStart } from '../world/building/motion.ts';
import { heightAt } from '../world/map.ts';
import type { Floor } from '../world/meadow/soil.ts';
import { createThrift } from './thrift.ts';

/** Higher than this the camera is while the world is built. From there so many parts of a large thing still have a shadow. */
const ABOVE = { high: 30, shadows: 2 };

interface Point {
  readonly x: number;
  readonly z: number;
}

/** The middle of a small world inside of the large one, and how it is turned. */
interface Spot extends Point {
  readonly turn: number;
}

/** A point of a small world in the coordinates of the large one. */
export function toWorld({ x, z, turn }: Spot, point: Point): Point {
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  return { x: x + point.x * cos + point.z * sin, z: z - point.x * sin + point.z * cos };
}

/** The other way round. */
export function toThing({ x, z, turn }: Spot, point: Point): Point {
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const right = point.x - x;
  const near = point.z - z;
  return { x: right * cos - near * sin, z: right * sin + near * cos };
}

/** Where the visitor is and how he moves, told in the coordinates of a small world. */
function tellThing(spot: Spot, height: number, visitor: Walker): Walker {
  const { speedX, speedZ } = visitor;
  const speed = toThing({ x: 0, z: 0, turn: spot.turn }, { x: speedX, z: speedZ });
  return {
    ...visitor,
    ...toThing(spot, visitor),
    y: visitor.y - height,
    turn: visitor.turn - spot.turn,
    speedX: speed.x,
    speedZ: speed.z,
  };
}

/** The other way round, when a small world moves him. */
function tellWorld(spot: Spot, height: number, visitor: Walker): Walker {
  const speed = toWorld({ x: 0, z: 0, turn: spot.turn }, { x: visitor.speedX, z: visitor.speedZ });
  return {
    ...visitor,
    ...toWorld(spot, visitor),
    y: visitor.y + height,
    turn: visitor.turn + spot.turn,
    speedX: speed.x,
    speedZ: speed.z,
  };
}

/** What he wants, seen from a small world. */
function turnWish({ turn }: Spot, wish: Wish): Wish {
  const { x, z } = toThing({ x: 0, z: 0, turn }, { x: wish.right, z: -wish.ahead });
  return { ...wish, right: x, ahead: -z };
}

/** What stands in the way in a small world, told in the large one. It is only worked out again when it has changed. */
function createSolids({ thing, spot, height }: Placed<Standing>['all'][number]) {
  let told: readonly Circle[] = [];
  let solids: readonly Circle[] = [];
  return () => {
    if (told === thing.obstacles) return solids;
    told = thing.obstacles;
    solids = told.map(({ top, ...circle }) => ({
      ...circle,
      ...toWorld(spot, circle),
      top: top === undefined ? top : height + top,
    }));
    return solids;
  };
}

/** A broken thing or a small joke. */
interface Standing {
  readonly view: Object3D;
  readonly obstacles: readonly Circle[];
  readonly act?: Act | null;
  step?(visitor: Walker, isHeld: boolean, wish: Wish): void;
  draw?(share: number): void;
  floorAt?(x: number, z: number): number;
}

/** The circle is a clearing: nothing else stands or grows there. */
export interface Place<T extends Standing> extends Circle {
  readonly create: (models: Models) => T;
  /** Turned around itself, in radians. 0 looks towards the camera. */
  readonly turn?: number;
  /** So far to its right it stands from the middle of the clearing. */
  readonly aside?: number;
  /** Whatever one stands on there is of stone or steel. Everything else is of wood. */
  readonly isHard?: boolean;
  /** What it brings instead of grass, seen from its middle. */
  readonly floors?: readonly Floor[];
}

export interface Placed<T> {
  readonly view: Group;
  readonly all: readonly { readonly thing: T; readonly spot: Spot; readonly height: number }[];
  readonly obstacles: readonly Circle[];
  /** How high one stands on something at this point of the large world. */
  floorAt(x: number, z: number): number;
  /** Shows what the arrow has already stamped. `eye` is the camera, `isHis` says that it goes along with the visitor. */
  grow(eye: Vector3, isHis: boolean): void;
  /** What one of them does with the visitor right now, in the large world. */
  readonly act: Act | null;
  /** `held` is the one that he has in his hands. */
  step(visitor: Walker, held?: T | null, wish?: Wish): void;
  draw(share: number): void;
}

/**
 * Puts everything down in its place. Once the world is built, all of it is always there: whatever would only
 * appear on the way to it would seem to grow out of the ground. From above one also sees the shadows of what is `large`.
 */
export function putDown<T extends Standing>(
  places: readonly Place<T>[],
  models: Models,
  isLarge = false,
): Placed<T> {
  const view = new Group();
  const motion = createMotion();
  const all = places.map((place) => {
    const thing = place.create(models);
    const { turn = 0, aside = 0 } = place;
    const spot = { ...toWorld({ ...place, turn }, { x: aside, z: 0 }), turn };
    // In the lake it stands on the water, not on the bottom.
    const height = Math.max(0, heightAt(place.x, place.z));
    const holder = new Group();
    holder.position.set(spot.x, height, spot.z);
    holder.rotation.y = turn;
    holder.add(thing.view);
    view.add(holder);
    const solids = createSolids({ thing, spot, height });
    const start = planStart('thing', spot);
    return { thing, holder, spot, height, solids, start, save: createThrift(thing.view) };
  });
  return {
    view,
    all,
    get obstacles() {
      return all.flatMap(({ solids }) => solids());
    },
    floorAt(x, z) {
      let highest = Number.NEGATIVE_INFINITY;
      for (const { thing, spot, height } of all) {
        if (!thing.floorAt) continue;
        const here = toThing(spot, { x, z });
        highest = Math.max(highest, height + thing.floorAt(here.x, here.z));
      }
      return highest;
    },
    grow(eye, isHis) {
      const few = isLarge && isBuilding() && eye.y > ABOVE.high ? ABOVE.shadows : 0;
      for (const { holder, spot, height, start, save } of all) {
        const { high, wide, tall, leanX, leanZ } = motionOf(start, motion);
        holder.visible = wide > 0;
        holder.position.y = height + high;
        holder.rotation.set(leanX, spot.turn, leanZ);
        holder.scale.set(wide, tall, wide);
        save(holder.position.distanceTo(eye), isHis || isBuilding(), few);
      }
    },
    get act() {
      for (const { thing, spot, height } of all)
        if (thing.act) {
          const { walker, around, ...act } = thing.act;
          const his = { ...act, walker: tellWorld(spot, height, walker) };
          return around ? { ...his, around: tellWorld(spot, height, around) } : his;
        }
      return null;
    },
    step(visitor, held, wish = NO_WISH) {
      for (const { thing, holder, spot, height } of all)
        if (holder.visible)
          thing.step?.(tellThing(spot, height, visitor), thing === held, turnWish(spot, wish));
    },
    draw(share) {
      for (const { thing, holder } of all) if (holder.visible) thing.draw?.(share);
    },
  };
}

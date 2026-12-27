import { Group, type Object3D, type Vector3 } from 'three/webgpu';
import { smooth } from '../core/curves.ts';
import type { Circle, Walker } from '../core/walk.ts';
import type { Models } from '../shared/model.ts';
import { fromRobot, sizeAt } from '../world/growth.ts';
import { heightAt } from '../world/map.ts';
import type { Floor } from '../world/meadow/soil.ts';
import { createThrift } from './thrift.ts';

/** On this last part of the way out of sight it gets smaller, so that nothing disappears suddenly. */
const FADES = 8;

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

/** A broken thing or a small joke. */
interface Standing {
  readonly view: Object3D;
  readonly obstacles: readonly Circle[];
  step?(visitor: Walker, isHeld: boolean): void;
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
  /** What it brings instead of grass, seen from its middle. */
  readonly floors?: readonly Floor[];
}

export interface Placed<T> {
  readonly view: Group;
  readonly all: readonly { readonly thing: T; readonly spot: Spot; readonly height: number }[];
  readonly obstacles: readonly Circle[];
  /** How high one stands on something at this point of the large world. */
  floorAt(x: number, z: number): number;
  /** Shows what the wave of the building has reached and what is not too far from the camera. */
  grow(grown: number, eye: Vector3): void;
  /** `held` is the one that he has in his hands. */
  step(visitor: Walker, held?: T | null): void;
  draw(share: number): void;
}

/** What the camera can see. Everything else would only cost draw calls. */
interface Sight {
  /** How far it sees something between the trees, and how much farther for every meter above them. */
  readonly far: number;
  readonly perMeter: number;
  /** How far a shadow matters. */
  readonly shadows: number;
}

/** Puts everything down in its place. Out of sight it is not shown and does nothing. */
export function putDown<T extends Standing>(
  places: readonly Place<T>[],
  models: Models,
  { far, perMeter, shadows }: Sight,
): Placed<T> {
  const view = new Group();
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
    return { thing, holder, spot, height, save: createThrift(thing.view, shadows) };
  });
  return {
    view,
    all,
    obstacles: all.flatMap(({ thing, spot }) =>
      thing.obstacles.map((circle) => ({ ...toWorld(spot, circle), radius: circle.radius })),
    ),
    floorAt(x, z) {
      let highest = Number.NEGATIVE_INFINITY;
      for (const { thing, spot, height } of all) {
        if (!thing.floorAt) continue;
        const here = toThing(spot, { x, z });
        highest = Math.max(highest, height + thing.floorAt(here.x, here.z));
      }
      return highest;
    },
    grow(grown, eye) {
      const sight = far + eye.y * perMeter;
      for (const { holder, spot, save } of all) {
        const away = holder.position.distanceTo(eye);
        const size = sizeAt(grown, fromRobot(spot.x, spot.z)) * smooth((sight - away) / FADES);
        holder.visible = size > 0;
        holder.scale.setScalar(size);
        save(away);
      }
    },
    step(visitor, held) {
      for (const { thing, holder, spot, height } of all)
        if (holder.visible) thing.step?.(tellThing(spot, height, visitor), thing === held);
    },
    draw(share) {
      for (const { thing, holder } of all) if (holder.visible) thing.draw?.(share);
    },
  };
}

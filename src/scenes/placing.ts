import { Group, type Object3D, type Vector3 } from 'three/webgpu';
import { smooth } from '../core/curves.ts';
import type { Circle, Walker } from '../core/walk.ts';
import { fromRobot, sizeAt } from '../world/growth.ts';
import { heightAt } from '../world/map.ts';
import { createThrift } from './thrift.ts';

/** On this last part of the way out of sight it gets smaller, so that nothing disappears suddenly. */
const FADES = 8;
/** And on this way it makes room for the camera. */
const MAKES_ROOM = 1.5;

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
  step?(visitor: Walker): void;
  draw?(share: number): void;
  floorAt?(x: number, z: number): number;
}

/** The circle is a clearing: nothing else stands or grows there. */
export interface Place<T extends Standing> extends Circle {
  readonly create: () => T;
  /** Turned around itself, in radians. 0 looks towards the camera. */
  readonly turn?: number;
  /** So far to its right it stands from the middle of the clearing. */
  readonly aside?: number;
  /** Leans with the ground, in radians. Plus lifts its right end. */
  readonly slope?: number;
}

export interface Placed<T> {
  readonly view: Group;
  readonly all: readonly { readonly thing: T; readonly spot: Spot }[];
  readonly obstacles: readonly Circle[];
  /** How high one stands on something at this point of the large world. */
  floorAt(x: number, z: number): number;
  /** Shows what the wave of the building has reached and what is not too far from the camera. */
  grow(grown: number, eye: Vector3): void;
  step(visitor: Walker): void;
  draw(share: number): void;
}

/** What the camera can see. Everything else would only cost draw calls. */
interface Sight {
  /** How far it sees something between the trees, and how much farther for every meter above them. */
  readonly far: number;
  readonly perMeter: number;
  /** How far a shadow matters. */
  readonly shadows: number;
  /** Whatever comes so close to the camera makes room, so that it does not hide the visitor. */
  readonly tooClose?: number;
}

/** How much of something is left, from 0 to 1, when it stands right between the camera and the visitor. */
export function leftAt(place: Circle, eye: Point, tooClose: number): number {
  const isAside = Math.abs(eye.x - place.x) > place.radius + MAKES_ROOM;
  return isAside ? 1 : smooth((eye.z - place.z - tooClose) / MAKES_ROOM + 1);
}

/** Puts everything down in its place. Out of sight it is not shown and does nothing. */
export function putDown<T extends Standing>(
  places: readonly Place<T>[],
  { far, perMeter, shadows, tooClose }: Sight,
): Placed<T> {
  const view = new Group();
  const all = places.map((place) => {
    const thing = place.create();
    const { turn = 0, slope = 0, aside = 0 } = place;
    const spot = { ...toWorld({ ...place, turn }, { x: aside, z: 0 }), turn };
    // In the lake it stands on the water, not on the bottom.
    const height = Math.max(0, heightAt(place.x, place.z));
    const holder = new Group();
    holder.position.set(spot.x, height, spot.z);
    holder.rotation.set(0, turn, slope);
    holder.add(thing.view);
    view.add(holder);
    return { place, thing, holder, spot, height, save: createThrift(thing.view, shadows) };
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
      for (const { place, holder, spot, save } of all) {
        const away = holder.position.distanceTo(eye);
        const near = tooClose ? leftAt(place, eye, tooClose) : 1;
        const size =
          sizeAt(grown, fromRobot(spot.x, spot.z)) * smooth((sight - away) / FADES) * near;
        holder.visible = size > 0;
        holder.scale.setScalar(size);
        save(away);
      }
    },
    step(visitor) {
      for (const { thing, holder, spot, height } of all)
        if (holder.visible) thing.step?.(tellThing(spot, height, visitor));
    },
    draw(share) {
      for (const { thing, holder } of all) if (holder.visible) thing.draw?.(share);
    },
  };
}

import { Group } from 'three/webgpu';
import type { Circle, Walker } from '../core/walk.ts';
import type { Thing } from '../things/contract.ts';
import { fromRobot, sizeAt } from '../world/growth.ts';
import { heightAt } from '../world/map.ts';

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

/** Where a broken thing stands. The circle is a clearing: nothing else stands or grows there. */
export interface Place extends Circle {
  readonly create: () => Thing;
  /** Turned around itself, in radians. 0 looks towards the camera. */
  readonly turn: number;
}

export interface Placed {
  readonly view: Group;
  readonly obstacles: readonly Circle[];
  /** Shows what the wave of the building has reached. */
  grow(grown: number): void;
  step(visitor: Walker): void;
  draw(share: number): void;
}

/** Puts everything down in its place. */
export function putDown(places: readonly Place[]): Placed {
  const view = new Group();
  const all = places.map((place) => {
    const thing = place.create();
    const { x, z, turn } = place;
    const height = heightAt(x, z);
    const holder = new Group();
    holder.position.set(x, height, z);
    holder.rotation.y = turn;
    holder.add(thing.view);
    view.add(holder);
    return { place, thing, holder, height };
  });
  return {
    view,
    obstacles: all.flatMap(({ thing, place }) =>
      thing.obstacles.map((circle) => ({ ...toWorld(place, circle), radius: circle.radius })),
    ),
    grow(grown) {
      for (const { place, holder } of all)
        holder.scale.setScalar(sizeAt(grown, fromRobot(place.x, place.z)));
    },
    step(visitor) {
      for (const { thing, place, height } of all) thing.step(tellThing(place, height, visitor));
    },
    draw(share) {
      for (const { thing } of all) thing.draw(share);
    },
  };
}

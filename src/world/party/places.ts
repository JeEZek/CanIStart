import type { Land } from '../../core/walk.ts';
import type { Point } from '../map.ts';

/** Where the neighbours like to stand, the best places first: in degrees around him, 0 is before him and 180 behind him, and how far away. */
const PLACES = [
  [180, 1.45],
  [130, 1.35],
  [230, 1.35],
  [95, 1.4],
  [265, 1.4],
  [155, 2.1],
  [205, 2.1],
  [112, 2.15],
  [248, 2.15],
  [78, 2.2],
  [282, 2.2],
  [180, 2.7],
  [60, 2.5],
  [300, 2.5],
  [140, 2.8],
  [220, 2.8],
] as const;
/** On stairs and in walls nobody stands, and nobody stands in somebody else. */
const LEVEL = 0.5;
const ROOM = { body: 0.32, others: 0.72 };

/** All places around him where there is room, seen from him. */
export function freePlaces(him: Point, land: Land): readonly Point[] {
  // He may be in the air at this moment.
  const ground = land.heightAt(him.x, him.z);
  const { obstacles } = land;
  const free: Point[] = [];
  for (const [degrees, far] of PLACES) {
    const angle = (degrees * Math.PI) / 180;
    const place = { x: Math.sin(angle) * far, z: Math.cos(angle) * far };
    const at = { x: him.x + place.x, z: him.z + place.z };
    const isLevel = Math.abs(land.heightAt(at.x, at.z) - ground) <= LEVEL;
    const isTaken = free.some(({ x, z }) => Math.hypot(x - place.x, z - place.z) < ROOM.others);
    const hasRoom = obstacles.every(
      ({ x, z, radius }) => Math.hypot(x - at.x, z - at.z) > radius + ROOM.body,
    );
    if (isLevel && !isTaken && hasRoom) free.push(place);
  }
  return free;
}

import {
  type BufferGeometry,
  ConeGeometry,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  Quaternion,
  SphereGeometry,
  Vector3,
} from 'three/webgpu';
import { carve, glue, NO_WOOD } from '../../shared/wood.ts';
import type { Pose } from './pose.ts';

const HAIR = 0x43241a;
const WHITE = 0xfffaf0;
const DARK = 0x160b08;
/** Rings of spikes around his head: how many, how far they lean from straight up, and how long they are. */
const RINGS = [
  { count: 1, leans: 0, long: 0.33 },
  { count: 6, leans: 0.55, long: 0.34 },
  { count: 8, leans: 1.05, long: 0.32 },
] as const;
const SPIKE = { wide: 0.062, sides: 6 };
/** Everything is told from the joint of his head. This is the middle of his hair. */
const MIDDLE = 0.17;
const EYE = { aside: 0.056, y: 0.137, z: 0.122, radius: 0.052, pupil: 0.017 };
/** It hides his smile. */
const MOUTH = { y: 0.062, z: 0.128, wide: 0.046, high: 0.04 };
const FLAT = 0.45;
/** Afterwards his hair sinks slowly, so much in a second. */
const SINKS = 0.55;
const UP = new Vector3(0, 1, 0);

/** A round button that looks along Z. */
const button = (x: number, y: number, z: number, wide: number, high: number, colour: number) =>
  carve(new SphereGeometry(1, 14, 8), colour, NO_WOOD)
    .scale(wide, high, wide * FLAT)
    .translate(x, y, z);

function listSpikes(): BufferGeometry[] {
  return RINGS.flatMap(({ count, leans, long }, ring) =>
    Array.from({ length: count }, (_, i) => {
      const around = ((i + ring / 2) / count) * Math.PI * 2;
      const way = new Vector3(
        Math.cos(around) * Math.sin(leans),
        Math.cos(leans),
        Math.sin(around) * Math.sin(leans),
      );
      const high = long * (1 + 0.1 * Math.sin(i * 4 + ring));
      return carve(new ConeGeometry(SPIKE.wide, high, SPIKE.sides, 1, true), HAIR, NO_WOOD)
        .translate(0, high / 2, 0)
        .applyQuaternion(new Quaternion().setFromUnitVectors(UP, way));
    }),
  );
}

/** What one only sees on his head when he gets a fright: hair that stands on end or flies in the wind, large eyes and an open mouth. */
export function createFright(head: Object3D): (fright: Pose['fright'], seconds: number) => void {
  const { aside, y, z, radius, pupil } = EYE;
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
  const hair = new Mesh(glue(listSpikes()), material);
  const mouth = button(0, MOUTH.y - y, MOUTH.z, MOUTH.wide, MOUTH.high, DARK);
  const eyes = [-aside, aside].flatMap((x) => [
    button(x, 0, z, radius, radius * 1.1, WHITE),
    button(x * 0.9, 0, z + radius * FLAT, pupil, pupil, DARK),
  ]);
  const face = new Mesh(glue([...eyes, mouth]), material);
  hair.position.y = MIDDLE;
  face.position.y = y;
  hair.castShadow = true;
  hair.visible = face.visible = false;
  head.add(hair, face);
  let high = 0;
  let last = 0;
  return ({ rises, blown, stares }, seconds) => {
    high = Math.max(rises, high - Math.max(0, seconds - last) * SINKS);
    last = seconds;
    hair.visible = high > 0.01;
    hair.scale.setScalar(high);
    hair.rotation.x = -blown;
    face.visible = stares > 0.01;
    face.scale.y = stares;
  };
}

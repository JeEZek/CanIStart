import { positionGeometry, smoothstep, step, varying, vec3 } from 'three/tsl';
import { Mesh, MeshBasicNodeMaterial, PlaneGeometry } from 'three/webgpu';
import { shadeOnFloor } from '../film.ts';
import { FLOOR, HALF } from '../map.ts';

/** Close to the land the shade is dark, and it fades slowly. */
const SHADE = { reach: 46, dark: 0.42, near: 3.5, soft: 0.2, far: 15 };
const COLOUR = [0.105, 0.125, 0.165] as const;
/** From 300 meters away nobody can tell it from the floor if it lies any lower above it. */
const LIFTED = 0.36;

/** Right beside our land the floor gets less light from all sides. Without this the world would float over the floor. */
export function createShade(): Mesh {
  const wide = (HALF + SHADE.reach) * 2;
  const away = varying(positionGeometry.xz).abs().sub(HALF).max(0).length();
  const near = away.div(-SHADE.near).exp().mul(SHADE.dark);
  const far = away.div(-SHADE.far).exp().mul(SHADE.soft);
  const ends = smoothstep(SHADE.reach * 0.5, SHADE.reach, away).oneMinus();
  const material = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  material.colorNode = vec3(...COLOUR);
  // Under our own land there is a lake that is as low as the shade.
  material.opacityNode = shadeOnFloor(near.add(far).mul(ends)).mul(step(0.02, away));
  const view = new Mesh(new PlaneGeometry(wide, wide).rotateX(-Math.PI / 2), material);
  view.position.y = FLOOR + LIFTED;
  view.renderOrder = 2;
  return view;
}

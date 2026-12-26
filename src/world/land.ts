import {
  Color,
  Float32BufferAttribute,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
} from 'three/webgpu';
import { GRASS, ROCK, SAND } from '../shared/colours.ts';
import { groundAt, HALF, HILL } from './map.ts';

const PIECE = 0.8;
/** Lower than this the ground is wet. */
const WET = 0.3;

function colourAt(x: number, y: number, z: number): number {
  if (y < WET) return SAND;
  const isPeak = Math.hypot(x - HILL.x, z - HILL.z) < 5.5;
  return isPeak ? ROCK : GRASS;
}

function createGround(): PlaneGeometry {
  const pieces = (HALF * 2) / PIECE;
  const shape = new PlaneGeometry(HALF * 2, HALF * 2, pieces, pieces).rotateX(-Math.PI / 2);
  const points = shape.getAttribute('position');
  const colour = new Color();
  const colours: number[] = [];
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i);
    const z = points.getZ(i);
    const y = groundAt(x, z);
    points.setY(i, y);
    colours.push(...colour.set(colourAt(x, y, z)).toArray());
  }
  return shape.setAttribute('color', new Float32BufferAttribute(colours, 3));
}

/** The square of ground. */
export function createLand(): Mesh {
  const land = new Mesh(
    createGround(),
    new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }),
  );
  land.receiveShadow = true;
  return land;
}

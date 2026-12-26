import { mix, mx_noise_float, positionGeometry, positionLocal, smoothstep, vec3 } from 'three/tsl';
import { Mesh, MeshStandardNodeMaterial, PlaneGeometry } from 'three/webgpu';
import { GRASS, ROCK, SAND, WHITE } from '../../shared/colours.ts';
import { FLOOR, groundAt, HALF, HILL } from '../map.ts';
import { colourNode, type Wave } from '../wave.ts';

const PIECE = 0.8;
/** Before the wave comes the land hides right under the white floor. */
const HIDDEN = FLOOR - 0.06;
/** Around the lake there is sand. */
const SHORE = { wet: 0.24, dry: 0.4 };
const EARTH = 0x6d5a30;
const PEAK = { from: 6.4, to: 4.6 };

function createShape(): PlaneGeometry {
  const pieces = (HALF * 2) / PIECE;
  const shape = new PlaneGeometry(HALF * 2, HALF * 2, pieces, pieces).rotateX(-Math.PI / 2);
  const points = shape.getAttribute('position');
  for (let i = 0; i < points.count; i++) points.setY(i, groundAt(points.getX(i), points.getZ(i)));
  shape.computeVertexNormals();
  return shape;
}

/** The earth under the grass, with the sand around the lake. */
export function createGround(wave: Wave): Mesh {
  const { x, y, z } = positionLocal;
  const high = positionGeometry.y;
  const spots = mx_noise_float(positionLocal.xz.mul(0.45)).mul(0.5).add(0.5);
  const grain = mx_noise_float(positionLocal.xz.mul(7)).mul(0.5).add(0.5);
  const dust = mx_noise_float(positionLocal.xz.mul(23)).mul(0.5).add(0.5);

  const meadow = mix(colourNode(EARTH), colourNode(GRASS), spots.mul(0.3).add(0.72)).mul(
    grain.mul(0.5).add(0.6),
  );
  const sand = colourNode(SAND).mul(dust.mul(0.25).add(0.82));
  const toPeak = positionLocal.xz.distance(vec3(HILL.x, HILL.z, 0).xy);
  const isPeak = smoothstep(PEAK.from, PEAK.to, toPeak.add(grain));
  const isShore = smoothstep(SHORE.wet, SHORE.dry, high.add(grain.mul(0.08))).oneMinus();
  const land = mix(
    mix(meadow, colourNode(ROCK).mul(grain.mul(0.3).add(0.8)), isPeak),
    sand,
    isShore,
  );

  const material = new MeshStandardNodeMaterial({ roughness: 0.95 });
  material.positionNode = vec3(x, mix(HIDDEN, y, wave.isThere), z);
  material.colorNode = mix(colourNode(WHITE), land, wave.isThere);
  const ground = new Mesh(createShape(), material);
  ground.receiveShadow = true;
  return ground;
}

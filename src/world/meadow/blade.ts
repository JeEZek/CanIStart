import {
  attribute,
  cos,
  float,
  mix,
  positionLocal,
  sin,
  smoothstep,
  texture,
  transformNormalToView,
  uniform,
  varying,
  vec2,
  vec3,
} from 'three/tsl';
import {
  type DataTexture,
  DoubleSide,
  type MeshLambertNodeMaterial,
  type UniformNode,
  Vector3,
} from 'three/webgpu';
import { colourNode } from '../../shared/colourNode.ts';
import { isRisen } from '../building/land.ts';
import { HALF } from '../map.ts';
import { createMatte } from './matte.ts';
import { FULL, SIGHT, THINS } from './tiles.ts';

/** Far away there are fewer blades, so they are wider. */
const BLADE = { short: 0.09, tall: 0.21, wide: 0.014, widens: 1.9, widest: 0.034, leans: 0.4 };
const WIND = { strong: 0.1, speed: 1.7 };
/** Under the feet of the visitor the grass lies down. */
const FEET = { near: 0.14, far: 0.5, down: 0.55, aside: 0.12 };
const TINT = { young: 0xacb51a, fresh: 0x668c10, dry: 0xdaa824 };
/** Between the roots it is dark. */
const LIGHT = { root: 0.12, tip: 1.3 };
/** Far away the blades become thinner, until only the green ground is left. */
const FADES = { from: SIGHT * 0.6, to: SIGHT * 0.97 };

/**
 * A blade that has to go becomes thinner on so much of its way out. If it became shorter, the grass would grow
 * out of the ground right before the feet of everybody who runs.
 */
const GOES = 0.6;

/** The time of the game on the graphics card. */
export type Seconds = UniformNode<'float', number>;

interface Blades {
  readonly material: MeshLambertNodeMaterial;
  readonly feet: { value: Vector3 };
  readonly eye: { value: Vector3 };
  /** Which part of the blades grows. The others are wider then. */
  readonly share: { value: number };
}

/**
 * All three points of a blade stand at its root. Here the graphics card pulls them apart: `corner` says
 * which point it is, and `chance` makes every blade a little different.
 */
export function createBlades(soilMap: DataTexture, seconds: Seconds): Blades {
  const feet = uniform(new Vector3());
  const eye = uniform(new Vector3());
  const share = uniform(1);
  const root = positionLocal;
  const corner = attribute<'vec2'>('corner', 'vec2');
  const chance = attribute<'vec2'>('chance', 'vec2');
  const soil = texture(soilMap, root.xz.div(HALF * 2).add(0.5)).level(float(0));

  const toEye = root.xz.distance(eye.xz);
  const isHere = smoothstep(chance.y, chance.y.add(0.12), soil.b.mul(1.12));
  const isNear = smoothstep(FADES.from, FADES.to, toEye).oneMinus();
  const farther = toEye.div(FULL);
  // The same as `keepsAt`. Near the camera it is more than 1, so there every blade has its full width.
  const keeps = share.div(farther.pow(THINS));
  const stays = keeps.div(root.y).sub(1).div(GOES).clamp(0, 1);
  const patch = soil.a;
  const away = root.xz.sub(feet.xz);
  const isTrodden = smoothstep(FEET.near, FEET.far, away.length()).oneMinus();
  const tall = mix(BLADE.short, BLADE.tall, chance.x.mul(0.65).add(patch.mul(0.35)))
    .mul(isHere)
    .mul(isRisen(root.xz))
    .mul(isTrodden.mul(FEET.down).oneMinus());

  const turn = chance.y.mul(19).add(chance.x.mul(7));
  const blows = sin(seconds.mul(WIND.speed).add(root.x.mul(0.9)).add(root.z.mul(0.6)));
  const lean = vec2(cos(turn), sin(turn))
    .mul(BLADE.leans)
    .add(vec2(1, -0.35).mul(blows).mul(WIND.strong))
    .mul(tall)
    .add(away.normalize().mul(isTrodden).mul(FEET.aside));
  // The camera never turns, so every blade shows it its flat side.
  const wide = farther
    .max(1)
    .pow(BLADE.widens)
    .mul(BLADE.wide)
    .min(BLADE.widest)
    .div(share)
    .mul(isNear)
    .mul(stays)
    .mul(smoothstep(0, 0.05, tall));

  // Some blades catch the low sun and some do not, that makes the meadow sparkle.
  const facing = varying(vec3(cos(turn), 0.75, sin(turn)).normalize());
  const green = mix(
    colourNode(TINT.fresh),
    colourNode(TINT.young),
    chance.x.mul(0.7).add(patch.mul(0.3)),
  );
  const isDry = smoothstep(0.74, 1.05, chance.y.add(patch.mul(0.25)));
  const light = mix(LIGHT.root, LIGHT.tip, corner.y);
  const colour = varying(mix(green, colourNode(TINT.dry), isDry.mul(0.8)).mul(light));
  const material = createMatte({ colour, normal: facing }, { side: DoubleSide });
  material.normalNode = transformNormalToView(facing);
  material.positionNode = vec3(
    root.x.add(corner.x.mul(wide)).add(lean.x.mul(corner.y)),
    soil.r.add(tall.mul(corner.y)),
    root.z.add(lean.y.mul(corner.y)),
  );
  return { material, feet, eye, share };
}

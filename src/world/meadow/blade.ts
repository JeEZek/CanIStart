import {
  attribute,
  cos,
  float,
  mix,
  mx_noise_float,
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
import { type DataTexture, DoubleSide, MeshStandardNodeMaterial, Vector3 } from 'three/webgpu';
import { HALF } from '../map.ts';
import { colourNode, type Wave } from '../wave.ts';
import { NEAR, SIGHT } from './tiles.ts';

/** Far away there are fewer blades, so they are wider. */
const BLADE = { short: 0.12, tall: 0.29, wide: 0.0125, wideFar: 0.026, leans: 0.42 };
/** Under the feet of the visitor the grass lies down. */
const FEET = { near: 0.16, far: 0.62, down: 0.62, aside: 0.16 };
const TINT = { young: 0x7ba324, fresh: 0x3f7a1a, dry: 0xa8963a };
/** Between the roots it is dark. */
const LIGHT = { root: 0.3, tip: 1.18 };
/** Far away the blades become shorter, until only the green ground is left. */
const FADES = { from: SIGHT * 0.6, to: SIGHT * 0.97 };

interface Blades {
  readonly material: MeshStandardNodeMaterial;
  readonly feet: { value: Vector3 };
  readonly eye: { value: Vector3 };
}

/**
 * All three points of a blade stand at its root. Here the graphics card pulls them apart: `corner` says
 * which point it is, and `chance` makes every blade a little different.
 */
export function createBlades(soilMap: DataTexture, wave: Wave): Blades {
  const feet = uniform(new Vector3());
  const eye = uniform(new Vector3());
  const root = positionLocal;
  const corner = attribute<'vec2'>('corner', 'vec2');
  const chance = attribute<'vec2'>('chance', 'vec2');
  const soil = texture(soilMap, root.xz.div(HALF * 2).add(0.5)).level(float(0));

  const toEye = root.xz.distance(eye.xz);
  const isHere = smoothstep(chance.y, chance.y.add(0.12), soil.b.mul(1.12));
  const isNear = smoothstep(FADES.from, FADES.to, toEye).oneMinus();
  const patch = mx_noise_float(root.xz.mul(0.45)).mul(0.5).add(0.5);
  const away = root.xz.sub(feet.xz);
  const isTrodden = smoothstep(FEET.near, FEET.far, away.length()).oneMinus();
  const tall = mix(BLADE.short, BLADE.tall, chance.x.mul(0.65).add(patch.mul(0.35)))
    .mul(isHere)
    .mul(isNear)
    .mul(wave.thereAt(root.xz))
    .mul(isTrodden.mul(FEET.down).oneMinus());

  const turn = chance.y.mul(19).add(chance.x.mul(7));
  const lean = vec2(cos(turn), sin(turn))
    .mul(BLADE.leans)
    .mul(tall)
    .add(away.normalize().mul(isTrodden).mul(FEET.aside));
  // The camera never turns, so every blade shows it its flat side.
  const isFar = smoothstep(NEAR.sight * 0.7, NEAR.sight * 1.1, toEye);
  const wide = mix(BLADE.wide, BLADE.wideFar, isFar).mul(smoothstep(0, 0.05, tall));

  const material = new MeshStandardNodeMaterial({ roughness: 0.8, side: DoubleSide });
  material.positionNode = vec3(
    root.x.add(corner.x.mul(wide)).add(lean.x.mul(corner.y)),
    soil.r.add(tall.mul(corner.y)),
    root.z.add(lean.y.mul(corner.y)),
  );
  const facing = vec3(lean.x.mul(2.2), 0.5, lean.y.mul(2.2).add(0.12)).normalize();
  material.normalNode = transformNormalToView(facing);
  const green = mix(
    colourNode(TINT.fresh),
    colourNode(TINT.young),
    chance.x.mul(0.7).add(patch.mul(0.3)),
  );
  const isDry = smoothstep(0.74, 1.05, chance.y.add(patch.mul(0.25)));
  const light = mix(LIGHT.root, LIGHT.tip, corner.y);
  material.colorNode = varying(mix(green, colourNode(TINT.dry), isDry.mul(0.8)).mul(light));
  return { material, feet, eye };
}

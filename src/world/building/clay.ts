import {
  diffuseColor,
  fract,
  fwidth,
  mix,
  positionWorld,
  renderGroup,
  smoothstep,
  uniform,
  vec3,
} from 'three/tsl';
import {
  Mesh,
  MeshStandardNodeMaterial,
  type Node,
  type NodeBuilder,
  type Object3D,
} from 'three/webgpu';
import { clock, partOf } from './clock.ts';

type Value = Node<'float'>;
type Colour = Node<'vec3'>;

/** The colour comes as a ring around the middle of the land. Its edge is so soft, and so far it has to go. */
const SOFT = 3;
const FARTHEST = 78 + SOFT * 3;
const EVERYWHERE = 1e4;
/** A little blue, because the sun is orange. */
const CLAY = vec3(0.6, 0.63, 0.67);
const NET = vec3(0.06, 0.07, 0.09);

/** So far from the middle everything has its colour already. */
export function colouredUntil(now: number): number {
  const part = partOf('colour', now);
  return part < 1 ? part ** 1.25 * FARTHEST - SOFT : EVERYWHERE;
}

const ring = uniform(0)
  .setGroup(renderGroup)
  .onRenderUpdate(() => colouredUntil(clock.value));
const away: Value = positionWorld.length();

/** 1 where everything is still grey clay, as in a new scene of a 3D program. */
export const isGrey: Value = smoothstep(ring.sub(SOFT), ring, away);

/** The golden light on the edge of the ring. */
export const glowOfColour: Colour = vec3(1.5, 0.95, 0.35)
  .mul(smoothstep(ring.sub(SOFT * 2.2), ring, away))
  .mul(smoothstep(ring, ring.add(0.8), away).oneMinus());

export const toClay = (colour: Colour): Colour => mix(colour, CLAY, isGrey);

/** 1 on the thin lines of a net. `at` counts its meshes. */
export function netAt(at: Node<'vec2'>): Value {
  const lines = fract(at.sub(0.5)).sub(0.5).abs().div(fwidth(at));
  return lines.x.min(lines.y).oneMinus().clamp(0, 1);
}

/** The net on the grey ground. */
export const netOn = (colour: Colour): Colour =>
  mix(colour, NET, netAt(positionWorld.xz.div(2.4)).mul(isGrey).mul(0.5));

/** These know themselves how they look in the grey world, or they always have their colours. */
const known = new WeakSet<MeshStandardNodeMaterial>();
export function keepsColour(material: MeshStandardNodeMaterial): MeshStandardNodeMaterial {
  known.add(material);
  return material;
}

/** Everything else on the stage is clay until the colour comes, and nothing shines. Call it before the first picture. */
export function coverWithClay(stage: Object3D): void {
  stage.traverse((one) => {
    if (!(one instanceof Mesh)) return;
    const { material } = one;
    if (!(material instanceof MeshStandardNodeMaterial) || known.has(material)) return;
    known.add(material);
    // Only here all colours of a material are put together: its own, those of its corners and of its copies.
    const paint = material.setupDiffuseColor.bind(material);
    material.setupDiffuseColor = (builder: NodeBuilder) => {
      paint(builder);
      diffuseColor.rgb.assign(toClay(diffuseColor.rgb));
    };
    const glow = material.emissiveNode as Colour | null;
    if (glow) material.emissiveNode = glow.mul(isGrey.oneMinus());
  });
}

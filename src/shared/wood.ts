import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { attribute, mix, smoothstep, texture, vec2, vec3 } from 'three/tsl';
import {
  BufferAttribute,
  type BufferGeometry,
  Color,
  Mesh,
  MeshStandardNodeMaterial,
  type Node,
} from 'three/webgpu';
import { paintGrain } from './grain.ts';
import { clearUp } from './seeThrough.ts';

/** How much of the wood one sees: polished, only sawn, under a coat of paint, or no wood at all. */
export const POLISHED = 1;
export const SAWN = 0.5;
export const PAINTED = 0.2;
export const NO_WOOD = 0;

/** What the dark and the light fibres do to the colour of a piece. */
const DARK = [0.66, 0.45, 0.28] as const;
const LIGHT = [1.1, 1.08, 1.04] as const;
const DULL = 0.9;
const SHINY = 0.36;
/** Every piece comes from another place of the tree. The steps never meet, so no two pieces are equal. */
const NEXT_PIECE = { out: 0.618, along: 0.377 };
/** So far from the middle of the tree the wood is taken. The rings are nearly straight there. */
const FROM_MIDDLE = 0.6;

/** The first three numbers are the place in the tree with the fibres along Y, the last one is how much wood one sees. */
const grain = attribute<'vec4'>('grain', 'vec4');
export const showsWood: Node<'float'> = grain.w;

const picture = paintGrain();

/** What the fibres do to the colour of a piece, so far from the middle of the tree and so far up in it. */
export function woodTone(fromMiddle: Node<'float'>, up: Node<'float'>): Node<'vec3'> {
  const bend = texture(picture, vec2(fromMiddle.mul(0.7), up.mul(0.35))).b.sub(0.5);
  const across = fromMiddle.add(bend.mul(0.16));
  const rings = texture(picture, vec2(across.mul(1.3), up.mul(0.16))).r;
  const fibres = texture(picture, vec2(across.mul(2.6), up.mul(0.5))).g;
  const light = smoothstep(0.12, 0.72, rings.mul(0.72).add(fibres.mul(0.28)));
  return mix(vec3(...DARK), vec3(...LIGHT), light);
}

function createWoodColour(): Node<'vec3'> {
  const tone = woodTone(grain.xz.length(), grain.y);
  return attribute<'vec3'>('color', 'vec3').mul(mix(vec3(1), tone, showsWood));
}

/** The colour of carved pieces, and how rough they are. For materials that add something, for example letters. */
export const woodColour = createWoodColour();
export const woodRoughness: Node<'float'> = mix(DULL, SHINY, showsWood.sqrt());

const material = clearUp(new MeshStandardNodeMaterial());
material.colorNode = woodColour;
material.roughnessNode = woodRoughness;

let pieces = 0;

/**
 * Makes a piece of wood out of a shape whose fibres run along Y.
 * Call it before the shape is turned and moved to its place: the fibres stay where they are in the piece.
 */
export function carve(shape: BufferGeometry, colour: number, shows: number): BufferGeometry {
  pieces++;
  const out = FROM_MIDDLE + ((pieces * NEXT_PIECE.out) % 1);
  const along = (pieces * NEXT_PIECE.along) % 1;
  shape.deleteAttribute('uv');
  const carved = shape.index ? shape : mergeVertices(shape);
  const place = carved.getAttribute('position');
  const { r, g, b } = new Color(colour);
  const grains = new Float32Array(place.count * 4);
  const colours = new Float32Array(place.count * 3);
  for (let i = 0; i < place.count; i++) {
    grains.set([place.getX(i) + out, place.getY(i) + along, place.getZ(i), shows], i * 4);
    colours.set([r, g, b], i * 3);
  }
  carved.setAttribute('grain', new BufferAttribute(grains, 4));
  return carved.setAttribute('color', new BufferAttribute(colours, 3));
}

/** Many carved pieces as one, so that they cost only one draw call. */
export function glue(parts: readonly BufferGeometry[]): BufferGeometry {
  const whole = mergeGeometries([...parts]);
  for (const part of parts) part.dispose();
  return whole;
}

/** Shows carved pieces. All of them share one material. */
export function buildWood(parts: readonly BufferGeometry[]): Mesh {
  const mesh = new Mesh(glue(parts), material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

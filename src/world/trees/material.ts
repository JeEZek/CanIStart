import { attribute, mix, normalViewGeometry } from 'three/tsl';
import { DoubleSide, MeshStandardNodeMaterial } from 'three/webgpu';
import { FIR } from '../../shared/colours.ts';
import { colourNode } from '../wave.ts';

const BARK = 0x5a4230;

/** The material of the firs, for their cards and for their wood. */
export function createTreeMaterial(): MeshStandardNodeMaterial {
  const material = new MeshStandardNodeMaterial({ roughness: 0.8, side: DoubleSide });
  const look = attribute<'vec2'>('look', 'vec2');
  const isWood = look.y;
  material.colorNode = mix(colourNode(FIR), colourNode(BARK), isWood).mul(look.x);
  material.aoNode = look.x.clamp(0, 1);
  // Both sides of a card belong to the same round crown.
  material.normalNode = normalViewGeometry;
  return material;
}

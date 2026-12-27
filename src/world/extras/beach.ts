import { Group } from 'three/webgpu';
import { createPlate } from '../../shared/board.ts';
import { layRod, mount } from '../../shared/cut.ts';
import { type Models, withoutShadow } from '../../shared/model.ts';
import { SAWN } from '../../shared/wood.ts';
import type { Extra } from './contract.ts';
import { BEACH } from './texts.ts';

const SIGN = { x: 0.7, z: -1 };
const POST = { high: 1.68, wide: [0.055, 0.045], colour: 0xe9c190 } as const;

/** A beach that is clean, apart from the footprints of the one who has cleaned it. */
export function createBeach({ beach }: Models): Extra {
  const { x, z } = SIGN;
  const plate = createPlate(1.5, 0.7, BEACH);
  plate.position.set(x, 1.2, z + 0.07);
  const post = layRod([x, -0.35, z], [x, POST.high, z], POST.wide, POST.colour, SAWN);
  return {
    view: new Group().add(mount(plate, [post]), withoutShadow(beach)),
    obstacles: [{ ...SIGN, radius: 0.2 }],
  };
}

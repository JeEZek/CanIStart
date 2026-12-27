import { attribute } from 'three/tsl';
import {
  type Group,
  Mesh,
  MeshStandardNodeMaterial,
  type Object3D,
  SkinnedMesh,
} from 'three/webgpu';
import { clearUp } from './seeThrough.ts';

/** Every name is a file in `world/models`. */
export const MODELS = ['quarrel', 'whale'] as const;
export type ModelName = (typeof MODELS)[number];
export type Models = Readonly<Record<ModelName, Model>>;

/** Whatever moves in a model stays inside of so many times its own size. */
const ROOM_TO_MOVE = 1.5;

type Parts<Name extends string> = Readonly<Record<Name, Object3D>>;

/** Something from our own Blender scripts, ready for the stage. */
export interface Model {
  readonly view: Object3D;
  /** The parts with these names. In the file nothing is turned, and each part turns around its own zero point. */
  parts<Name extends string>(names: readonly Name[]): Parts<Name>;
}

export function findParts<Name extends string>(
  view: Object3D,
  names: readonly Name[],
): Parts<Name> {
  const found = names.map((name) => {
    const part = view.getObjectByName(name);
    if (!part) throw new Error(`The model has no part ${name}.`);
    return [name, part] as const;
  });
  return Object.fromEntries(found) as Record<Name, Object3D>;
}

/** Every point brings its own colour with baked soft shadows, as a square root, and how rough it is. */
function createPaint(): MeshStandardNodeMaterial {
  const paint = new MeshStandardNodeMaterial();
  const colour = attribute<'vec4'>('color', 'vec4');
  paint.colorNode = colour.rgb.mul(colour.rgb);
  paint.roughnessNode = colour.a;
  return clearUp(paint);
}

const paint = createPaint();

/** All bones together cost one draw call and one more for their shadow, however many there are. */
export function createModel(view: Group): Model {
  view.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    part.material = paint;
    part.castShadow = part.receiveShadow = true;
    if (!(part instanceof SkinnedMesh)) return;
    // The first bone knows how large the small numbers of the file are.
    const [toBone] = part.skeleton.boneInverses;
    const [bone] = part.skeleton.bones;
    const around = part.geometry.boundingSphere?.clone();
    if (!toBone || !bone || !around) return;
    around.applyMatrix4(toBone).center.add(bone.position);
    around.radius *= ROOM_TO_MOVE;
    part.boundingSphere = around;
  });
  return {
    view,
    parts: (names) => findParts(view, names),
  };
}

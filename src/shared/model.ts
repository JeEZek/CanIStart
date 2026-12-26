import { attribute, step, vec3 } from 'three/tsl';
import {
  BufferAttribute,
  type BufferGeometry,
  type Group,
  Mesh,
  MeshStandardNodeMaterial,
  type Node,
  type Object3D,
  SkinnedMesh,
  Vector3,
} from 'three/webgpu';
import { clearUp } from './seeThrough.ts';

/** Every name is a file in `world/models`. */
export const MODELS = [
  'alarm',
  'beach',
  'brick',
  'broom',
  'car',
  'elephant',
  'facade',
  'goldfish',
  'monument',
  'norths',
  'parrot',
  'penguin',
  'pizza',
  'professor',
  'quarrel',
  'salmon',
  'sheet',
  'shop',
  'stairs',
  'stone',
  'uniqueHouse',
  'welcome',
  'whale',
] as const;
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
  /** A part that is no bone, as a mesh of its own, for `repeat`. */
  mesh(name: string): Mesh;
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

/** How much brighter than paper something is that shines by itself. */
const GLOW = 2.6;
/** Exactly this roughness says that something is chrome, which shows the evening sky like a mirror. */
const CHROME = { roughness: 0.05, exact: 0.002 };

/**
 * Every point brings its own colour with baked soft shadows, as a square root, and how rough it is.
 * Nothing is quite smooth, so 0 says that it shines by itself, for example a flame.
 * `pattern` makes the colour darker or lighter, for example along the fibres of wood.
 */
export function createPaint(pattern: Node<'vec3'> = vec3(1)): MeshStandardNodeMaterial {
  const paint = new MeshStandardNodeMaterial();
  const colour = attribute<'vec4'>('color', 'vec4');
  paint.colorNode = colour.rgb.mul(colour.rgb).mul(pattern);
  paint.roughnessNode = colour.a;
  paint.metalnessNode = step(colour.a.sub(CHROME.roughness).abs(), CHROME.exact);
  paint.emissiveNode = colour.rgb.mul(colour.rgb).mul(step(colour.a, 0.01)).mul(GLOW);
  return clearUp(paint);
}

const paint = createPaint();

/** In the file the positions are small whole numbers, and the mesh brings them back to their size. Here they get it at once. */
function toRealSize({ geometry, matrix }: Mesh): BufferGeometry {
  const packed = geometry.getAttribute('position');
  const position = new BufferAttribute(new Float32Array(packed.count * 3), 3);
  const point = new Vector3();
  for (let i = 0; i < packed.count; i++)
    position.setXYZ(i, ...point.fromBufferAttribute(packed, i).applyMatrix4(matrix).toArray());
  return geometry.setAttribute('position', position);
}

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
    mesh(name) {
      const mesh = findParts(view, [name])[name]?.children[0];
      if (!(mesh instanceof Mesh)) throw new Error(`The part ${name} is a bone.`);
      mesh.updateMatrix();
      return new Mesh(toRealSize(mesh), paint);
    },
  };
}

/** For small parts that lie in the shadow of something larger anyway. It saves a draw call. */
export function withoutShadow({ view }: Model): Object3D {
  view.traverse((part) => {
    part.castShadow = false;
  });
  return view;
}

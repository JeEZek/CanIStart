import { attribute } from 'three/tsl';
import {
  type Group,
  MeshStandardNodeMaterial,
  type Object3D,
  SkinnedMesh,
  Sphere,
  Vector3,
} from 'three/webgpu';

/** Every pose stays inside it, also with both arms up. */
const AROUND = new Sphere(new Vector3(0, 0.65, 0), 1);
const GLOW = 0.75;

export interface Figure {
  readonly view: Group;
  /** The bones with these names. In the file nothing is turned: he stands and his arms hang straight down. */
  bones<Name extends string>(names: readonly Name[]): Readonly<Record<Name, Object3D>>;
}

/**
 * One material for everything. Every point of a model brings its own colour with baked soft shadows,
 * how rough it is, how much of a metal it is, and how much it shines itself.
 */
function createPaint(): MeshStandardNodeMaterial {
  const paint = new MeshStandardNodeMaterial();
  const colour = attribute<'vec4'>('color', 'vec4');
  const look = attribute<'vec2'>('uv', 'vec2');
  paint.colorNode = colour.rgb;
  paint.roughnessNode = look.x;
  paint.metalnessNode = look.y;
  paint.emissiveNode = colour.rgb.mul(colour.a).mul(GLOW);
  return paint;
}

const paint = createPaint();

/** A loaded model with bones, ready for the stage. It costs one draw call and one more for its shadow. */
export function createFigure(view: Group): Figure {
  view.traverse((part) => {
    if (!(part instanceof SkinnedMesh)) return;
    part.material = paint;
    part.castShadow = part.receiveShadow = true;
    part.boundingSphere = AROUND;
  });
  return {
    view,
    bones<Name extends string>(names: readonly Name[]) {
      const found = names.map((name) => {
        const bone = view.getObjectByName(name);
        if (!bone) throw new Error(`The model has no bone ${name}.`);
        return [name, bone] as const;
      });
      return Object.fromEntries(found) as Record<Name, Object3D>;
    },
  };
}

import {
  Bone,
  BufferAttribute,
  BufferGeometry,
  Matrix4,
  type Object3D,
  Skeleton,
  SkinnedMesh,
  Vector3,
} from 'three/webgpu';
import type { ModelName, Models } from '../../shared/model.ts';

/** Somebody from one of the broken things. `without` is a part that he leaves at home. */
export interface Role {
  readonly model: ModelName;
  readonly bone: string;
  readonly without?: string;
}

/** One of them: all his joints by their names without his own name, for example `Head` and `ArmL`. */
export interface Actor {
  readonly body: Bone;
  joint(name: string): Bone | undefined;
}

interface Cast {
  readonly view: SkinnedMesh;
  readonly actors: readonly Actor[];
}

/** A bone, and its number in its own model and in the new one. */
interface Part {
  readonly bone: Bone;
  readonly from: number;
  readonly to: number;
}

function findSkin(view: Object3D): SkinnedMesh {
  const skins: SkinnedMesh[] = [];
  view.traverse((one) => {
    if (one instanceof SkinnedMesh) skins.push(one);
  });
  const [skin] = skins;
  if (!skin) throw new Error('The model has no bones.');
  return skin;
}

/**
 * Twins of people out of many models in one mesh, so that all of them together cost one draw call and one more for the
 * shadow. Every point is told from its bone, so nobody has to know where he sits in his model.
 */
export function gather(models: Models, roles: readonly Role[]): Cast {
  const bones: Bone[] = [];
  const place: number[] = [];
  const normal: number[] = [];
  const colour: number[] = [];
  const joints: number[] = [];
  const point = new Vector3();

  /** Copies the triangles that belong to these parts. The first corner says to whom a triangle belongs. */
  function copy({ geometry, skeleton }: SkinnedMesh, parts: ReadonlyMap<number, Part>): void {
    const [at, looks, paint, owner] = ['position', 'normal', 'color', 'skinIndex'].map((name) =>
      geometry.getAttribute(name),
    );
    if (!at || !looks || !paint || !owner) return;
    const cornerAt = (i: number) => geometry.index?.getX(i) ?? i;
    for (let i = 0; i < (geometry.index?.count ?? at.count); i++) {
      const own = parts.get(owner.getX(cornerAt(i - (i % 3))));
      if (!own) continue;
      const k = cornerAt(i);
      const { from, to } = parts.get(owner.getX(k)) ?? own;
      const toBone = skeleton.boneInverses[from] ?? new Matrix4();
      place.push(...point.fromBufferAttribute(at, k).applyMatrix4(toBone));
      normal.push(...point.fromBufferAttribute(looks, k));
      colour.push(paint.getX(k), paint.getY(k), paint.getZ(k), paint.getW(k));
      joints.push(to, 0, 0, 0);
    }
  }

  const skins = roles.map(({ model }) => findSkin(models[model].view));
  const actors = roles.map(({ bone: name, without }, i): Actor => {
    const skin = skins[i];
    const root = skin?.skeleton.bones.find((one) => one.name === name);
    if (!skin || !root) throw new Error(`Nobody is called ${name}.`);
    const parts = new Map<number, Part>();
    const named = new Map<string, Bone>();
    const visit = (old: Bone, above: Bone | null): Bone => {
      const bone = new Bone();
      const from = skin.skeleton.bones.indexOf(old);
      parts.set(from, { bone, from, to: bones.push(bone) - 1 });
      named.set(old.name.replace(name, ''), bone);
      // His body stands wherever he is put. The other parts stay where they sit on him.
      if (above) bone.position.copy(old.position);
      above?.add(bone);
      for (const child of old.children)
        if (child instanceof Bone && child.name !== without) visit(child, bone);
      return bone;
    };
    const body = visit(root, null);
    body.rotation.order = 'YXZ';
    copy(skin, parts);
    return { body, joint: (joint) => named.get(joint) };
  });

  const shape = new BufferGeometry();
  const weights = joints.map((_, i) => (i % 4 === 0 ? 1 : 0));
  shape.setAttribute('position', new BufferAttribute(new Float32Array(place), 3));
  shape.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
  shape.setAttribute('color', new BufferAttribute(new Float32Array(colour), 4));
  shape.setAttribute('skinIndex', new BufferAttribute(new Uint16Array(joints), 4));
  shape.setAttribute('skinWeight', new BufferAttribute(new Float32Array(weights), 4));
  // The first one says with what all of them are painted.
  const view = new SkinnedMesh(shape, skins[0]?.material);
  view.add(...actors.map(({ body }) => body));
  const untouched = bones.map(() => new Matrix4());
  view.bind(new Skeleton(bones, untouched), new Matrix4());
  view.castShadow = view.receiveShadow = true;
  view.frustumCulled = false;
  return { view, actors };
}

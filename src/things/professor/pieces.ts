import { attribute, float, output, select, varying } from 'three/tsl';
import {
  type Bone,
  BufferAttribute,
  type BufferGeometry,
  DoubleSide,
  Matrix4,
  type MeshStandardNodeMaterial,
  Skeleton,
  SkinnedMesh,
  Sphere,
  Vector3,
} from 'three/webgpu';
import { leaveEmpty } from '../../shared/letters.ts';
import { clearUp } from '../../shared/seeThrough.ts';
import { glue } from '../../shared/wood.ts';

/** Everything that belongs to the professor stays in here. So nobody draws it when he is not in the picture. */
export const AROUND_HIM = new Sphere(new Vector3(0, 1.5, 1), 7);

/** Something that moves on its own. Its shape is told from its bone, which can be anywhere on the stage. */
interface Piece {
  readonly shape: BufferGeometry;
  readonly bone: Bone;
}

/** Says for every point to which of the pieces it belongs. */
function tie({ shape }: Piece, i: number): BufferGeometry {
  const { count } = shape.getAttribute('position');
  const bones = Uint8Array.from({ length: count * 4 }, (_, n) => (n % 4 ? 0 : i));
  const weights = Float32Array.from({ length: count * 4 }, (_, n) => (n % 4 ? 0 : 1));
  return (shape.hasAttribute('uv') ? shape : leaveEmpty(shape))
    .setAttribute('skinIndex', new BufferAttribute(bones, 4))
    .setAttribute('skinWeight', new BufferAttribute(weights, 4));
}

/**
 * Pieces of paper and straw in one mesh, so that all of them cost one draw call. A bone of the size 0 hides its piece.
 * The visitor stands in the piece `around` him, so one never sees through that one, and only that one throws a shadow.
 */
export function joinPieces(
  pieces: readonly Piece[],
  around: Piece,
  paint: MeshStandardNodeMaterial,
): SkinnedMesh {
  clearUp(paint);
  const bone = attribute<'uvec4'>('skinIndex', 'uvec4').x;
  const isAround = varying(float(bone.equal(pieces.indexOf(around)))).greaterThan(0.5);
  paint.outputNode = select(isAround, output, paint.outputNode);
  paint.maskShadowNode = isAround;
  paint.side = DoubleSide;
  const view = new SkinnedMesh(glue(pieces.map(tie)), paint);
  const bones = pieces.map((piece) => piece.bone);
  const asTheyAre = pieces.map(() => new Matrix4());
  view.bind(new Skeleton(bones, asTheyAre), new Matrix4());
  view.boundingSphere = AROUND_HIM;
  view.receiveShadow = true;
  return view;
}

import { attribute, float, output, select, varying } from 'three/tsl';
import { type Object3D, SkinnedMesh } from 'three/webgpu';
import { createPaint } from '../../shared/model.ts';

/** One sees the visitor through everything that hides him, but not through these parts, because he holds them. */
export function keepWhole(view: Object3D, parts: readonly string[]): void {
  view.traverse((mesh) => {
    if (!(mesh instanceof SkinnedMesh)) return;
    const { bones } = mesh.skeleton;
    const bone = attribute<'uvec4'>('skinIndex', 'uvec4').x;
    const isKept = parts
      .map((part) => bone.equal(bones.findIndex(({ name }) => name === part)))
      .reduce((one, other) => one.or(other));
    const paint = createPaint();
    paint.outputNode = select(varying(float(isKept)).greaterThan(0.5), output, paint.outputNode);
    mesh.material = paint;
  });
}

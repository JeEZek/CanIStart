import type { Object3D } from 'three/webgpu';

type Parts<Name extends string> = Readonly<Record<Name, Object3D>>;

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

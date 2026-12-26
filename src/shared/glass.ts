import { type Mesh, MeshStandardMaterial } from 'three/webgpu';

/** So much one still sees of it. */
const CLEAR = 0.3;
const HASTE = 0.12;

interface Glass {
  /** These become see-through together. The other boxes stay as they are. */
  add(...parts: readonly Mesh[]): void;
  /** Once per picture: softly clear while the visitor is behind it, otherwise back. */
  draw(isBehind: boolean): void;
}

/** Something large that must not hide the visitor. */
export function createGlass(): Glass {
  const material = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.9,
    transparent: true,
  });
  return {
    add(...parts) {
      for (const part of parts) part.material = material;
    },
    draw(isBehind) {
      material.opacity += ((isBehind ? CLEAR : 1) - material.opacity) * HASTE;
    },
  };
}

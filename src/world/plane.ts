import { normalFlat, vec3 } from 'three/tsl';
import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicNodeMaterial,
  type PerspectiveCamera,
  Quaternion,
  Vector3,
} from 'three/webgpu';
import { smooth } from '../core/curves.ts';
import { undeveloped } from './film.ts';
import { creasePieces, type Folds, foldPoint } from './origami.ts';

/** The same yellow as the note on the page. */
const YELLOW = 0xfdd658;
/** The light comes from the left, from above and from us. */
const LIGHT = [-0.35, 0.5, 0.8] as const;
const SHADES = { dark: 0.42, bright: 1.12 };
/** The whole way, seen from the camera: right, up, and towards us. At its end the note lies `NEAR` before the camera. */
const NEAR = 2.5;
const WAY = [
  [-20, -8, -105],
  [-2, 9, -70],
  [17, 6, -36],
  [7, -2, -15],
  [-3, -1.9, -7.4],
  [-2.9, 0.45, -3.9],
  [-1, 0.2, -NEAR],
  [0, 0, -NEAR],
] as const;
/** When it arrives and when every fold opens, as parts of the whole time. */
const ARRIVES = 0.6;
const OPENS = { halves: [0.6, 0.72], edges: [0.69, 0.86], corners: [0.8, 0.97] } as const;
const FOLDED = { halves: 1.32, wings: 1.2 };
/** All pieces between the folds have at most so many corners. */
const CORNERS = 90;

/** How large the note is on the page, in pixels. It lies in the middle. */
export interface Sheet {
  readonly width: number;
  readonly height: number;
}

/** The last note of Kirill comes flying as a paper plane, stops before us and unfolds. */
export function createPlane() {
  const material = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false });
  // Every fold has its own light. The open sheet has exactly the colour of the page, so nobody sees where it begins.
  const light = normalFlat.dot(vec3(...LIGHT)).div(LIGHT[2]);
  const paper = vec3(...new Color(YELLOW).toArray());
  material.colorNode = undeveloped(paper.mul(light.clamp(SHADES.dark, SHADES.bright)).min(1));
  const places = new BufferAttribute(new Float32Array(CORNERS * 3), 3);
  const view = new Mesh(new BufferGeometry().setAttribute('position', places), material);
  view.frustumCulled = false;
  const way = new CatmullRomCurve3(
    WAY.map((point) => new Vector3(...point)),
    false,
    'centripetal',
  );
  const at = new Vector3();
  const ahead = new Vector3();
  const up = new Vector3();
  const side = new Vector3();
  const turned = new Matrix4();
  const flat = new Quaternion();
  let shown = '';

  /** Lays all pieces where the folds put them. A page that is not equally wide has other folds. */
  function fold(long: number, folds: Folds): void {
    let i = 0;
    for (const piece of creasePieces(long)) {
      const points = piece.corners.map(({ sheet }) => foldPoint(sheet, piece, folds, long));
      for (let k = 1; k < points.length - 1; k++)
        for (const point of [points[0], points[k], points[k + 1]])
          if (point) places.setXYZ(i++, ...point);
    }
    view.geometry.setDrawRange(0, i);
    places.needsUpdate = true;
  }

  function unfold(part: number, long: number): void {
    const left = ([from, to]: readonly [number, number]) => 1 - smooth((part - from) / (to - from));
    const halves = left(OPENS.halves);
    const folds: Folds = {
      corners: left(OPENS.corners),
      edges: left(OPENS.edges),
      halves: FOLDED.halves * halves,
      wings: FOLDED.wings * halves,
    };
    // On its way it stays as it is.
    const now = [long, ...Object.values(folds)].join();
    if (now === shown) return;
    shown = now;
    fold(long, folds);
  }

  return {
    view,
    /** `part` of its way from 0 to 1. At the end it lies exactly on the `sheet` of the page. */
    draw(part: number, camera: PerspectiveCamera, { width, height }: Sheet, now: number): void {
      unfold(part, width / height);
      // First it is quick and far away, before us it brakes.
      const flown = Math.min(1, part / ARRIVES);
      const along = 1 - (1 - flown) ** 2.1;
      way.getPoint(along, at);
      way.getPoint(Math.min(1, along + 0.004), ahead);
      if (along > 0.99) ahead.copy(at).x += 1;
      ahead.sub(at).normalize();
      // It leans into its bends, and before us it shows its back.
      const near = smooth((flown - 0.55) / 0.45);
      const leans = 0.15 * Math.sin(now * 5) * (1 - near);
      up.set(0, 1 - near * 0.999, near + leans).normalize();
      side.crossVectors(up, ahead).normalize();
      up.crossVectors(ahead, side);
      view.quaternion
        .setFromRotationMatrix(turned.makeBasis(ahead, side, up))
        .slerp(flat, smooth((flown - 0.8) / 0.2))
        .premultiply(camera.quaternion);
      view.position.copy(at).applyMatrix4(camera.matrixWorld);
      const meters = 2 * NEAR * Math.tan((camera.fov / 2) * MathUtils.DEG2RAD);
      view.scale.setScalar((height / innerHeight) * meters);
    },
  };
}

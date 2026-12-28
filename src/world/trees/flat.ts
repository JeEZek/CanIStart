import {
  attribute,
  cameraPosition,
  cross,
  mix,
  positionGeometry,
  positionWorld,
  step,
  texture,
  uv,
  varying,
  vec2,
  vec3,
} from 'three/tsl';
import {
  type BufferGeometry,
  Float32BufferAttribute,
  InstancedBufferGeometry,
  type MeshLambertNodeMaterial,
  type Node,
  type Texture,
} from 'three/webgpu';
import { BELOW, LOOKS_DOWN, PIECE, TURNS } from './album.ts';
import { paint, SKY, TO_SUN } from './light.ts';
import { createSunny, DARKER, MIDDLE_LEAF } from './material.ts';

/** The flat piece stands at the trunk, but what one sees of a tree is so much nearer. There fall the shadows of the others. */
const FRONT = 0.7;
/** The sharp light of the single leaves is gone in a small picture. So it seems a little brighter. */
const TOO_BRIGHT = 1.06;
/** Half covered pixels at the edge of a tree still belong to it. */
const CUT = 0.4;
/** The outline of a tree has so many steps from its foot to its top. The fewer empty pixels a flat tree has, the better. */
const STEPS = 6;
/** The camera looks down on the tree, so its front comes a little deeper in the picture and its back higher. */
const SPILLS = 0.2;
/** Less than this of a tree is nothing. */
const NOTHING = 0.001;

/** How far a tree reaches to its sides between these two heights. */
function reachOf(shape: BufferGeometry, from: number, to: number): number {
  const at = shape.getAttribute('position');
  let reach = 0;
  for (let i = 0; i < at.count; i++)
    if (at.getY(i) > from && at.getY(i) < to)
      reach = Math.max(reach, Math.hypot(at.getX(i), at.getZ(i)));
  return Math.min(reach, PIECE / 2);
}

/** A flat piece with the outline of this tree. `row` is its place in the album, `rows` how many kinds there are. */
export function cutOut(shape: BufferGeometry, row: number, rows: number): InstancedBufferGeometry {
  const places: number[] = [];
  const uvs: number[] = [];
  const faces: number[] = [];
  const step = PIECE / STEPS;
  for (let i = 0; i <= STEPS; i++) {
    const high = i * step;
    const y = high - BELOW;
    const reach = reachOf(shape, y - step - SPILLS, y + step + SPILLS);
    for (const x of [-reach, reach]) {
      places.push(x, y / Math.cos(LOOKS_DOWN), 0);
      uvs.push((x / PIECE + 0.5) / TURNS.length, 1 - (row + high / PIECE) / rows);
    }
    if (i < STEPS) faces.push(2 * i, 2 * i + 1, 2 * i + 3, 2 * i, 2 * i + 3, 2 * i + 2);
  }
  const piece = new InstancedBufferGeometry();
  piece.setAttribute('position', new Float32BufferAttribute(places, 3));
  piece.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  return piece.setIndex(faces);
}

/** One material for all flat trees. They turn around their trunk, to the camera and in the shadow to the sun. */
export function createFlatMaterial(album: Texture): MeshLambertNodeMaterial {
  const foot = attribute<'vec4'>('foot', 'vec4');
  const share = foot.w;
  const up = attribute<'vec4'>('up', 'vec4');
  const wide = up.w;
  const tint = attribute<'vec4'>('tint', 'vec4');
  const turn = tint.w;
  const facing = (way: Node<'vec3'>) =>
    foot.xyz
      .add(cross(up.xyz, way).normalize().mul(positionGeometry.x).mul(wide))
      .add(up.xyz.mul(positionGeometry.y));

  const picture = texture(album, uv().add(vec2(turn.div(TURNS.length), 0)));
  // At the edges the picture is mixed with nothing.
  const { r: sun, g: sky, b: isWood } = picture.div(picture.a.max(0.01));
  const colour = paint(tint.xyz.mul(MIDDLE_LEAF), isWood).div(DARKER * TOO_BRIGHT);
  const front = positionWorld.add(vec3(0, 0, wide.mul(FRONT)));
  const material = createSunny(
    colour.mul(sun),
    colour.mul(sky).mul(vec3(...SKY)),
    picture.a,
    front,
    varying(share),
  );
  material.alphaTest = CUT;
  // Of some trees one only sees the shadow.
  material.positionNode = mix(foot.xyz, facing(cameraPosition.sub(foot.xyz)), step(NOTHING, share));
  material.castShadowPositionNode = facing(TO_SUN);
  return material;
}

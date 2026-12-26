import {
  attribute,
  cameraPosition,
  cross,
  mix,
  positionGeometry,
  positionWorld,
  texture,
  uv,
  vec2,
  vec3,
} from 'three/tsl';
import {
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

/** A flat piece for one kind of tree. `row` is its place in the album, `rows` how many kinds there are. */
export function cutOut(row: number, rows: number): InstancedBufferGeometry {
  const places: number[] = [];
  const uvs: number[] = [];
  for (const high of [0, PIECE])
    for (const x of [-PIECE / 2, PIECE / 2]) {
      places.push(x, (high - BELOW) / Math.cos(LOOKS_DOWN), 0);
      uvs.push((x / PIECE + 0.5) / TURNS.length, 1 - (row + high / PIECE) / rows);
    }
  const piece = new InstancedBufferGeometry();
  piece.setAttribute('position', new Float32BufferAttribute(places, 3));
  piece.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  return piece.setIndex([0, 1, 3, 0, 3, 2]);
}

/** One material for all flat trees. They turn around their trunk, to the camera and in the shadow to the sun. */
export function createFlatMaterial(album: Texture): MeshLambertNodeMaterial {
  const foot = attribute<'vec4'>('foot', 'vec4');
  const isSeen = foot.w;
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
  );
  material.alphaTest = CUT;
  // Of some trees one only sees the shadow.
  material.positionNode = mix(foot.xyz, facing(cameraPosition.sub(foot.xyz)), isSeen);
  material.castShadowPositionNode = facing(TO_SUN);
  return material;
}

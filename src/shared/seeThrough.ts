import {
  output,
  positionView,
  positionWorld,
  renderGroup,
  smoothstep,
  uniform,
  vec4,
} from 'three/tsl';
import {
  type Camera,
  CustomBlending,
  type Node,
  type NodeMaterial,
  OneFactor,
  Vector3,
  ZeroFactor,
} from 'three/webgpu';

/** The middle of the visitor, from his feet. */
const MIDDLE = 0.55;
/** Up to `clear` meters around his middle it is quite clear, from `whole` on nothing is missing. */
const CIRCLE = { clear: 0.65, whole: 1.35 };
/** What is so much nearer to the camera than he is begins to clear up, and is quite clear. */
const BEFORE_HIM = { from: 0, to: 0.25 };
/** The camera looks down on him. So what is lower than his feet never hides him, for example the step he stands on. */
const ABOVE_FEET = { from: 0.05, to: 0.4 };
/** A crown that is so near to the camera would fill the whole picture. Up to `gone` meters nothing of it is left. */
const CLOSE = { gone: 4, whole: 7.5 };
/** So much always stays, so one still sees what stands there. A pixel consists of four samples, and this is one of them. */
const STAYS = 0.25;

/** What the graphics card has to know about him. */
export const him = {
  /** His middle, as the camera sees it. */
  middle: uniform(new Vector3()).setGroup(renderGroup),
  /** How high his feet are in the world. */
  feet: uniform(0).setGroup(renderGroup),
  /** How much one may see through what hides him, from 0 to 1. */
  share: uniform(0).setGroup(renderGroup),
};

/** Which part of this place stays, from STAYS to 1. The graphics card turns it into samples, evenly over the pixels. */
function createCover(): Node<'float'> {
  const { middle, feet, share } = him;
  // Moved along the look of the camera to his distance, so near and far things have the same circle on the screen.
  const aside = positionView.xy.mul(middle.z.div(positionView.z)).sub(middle.xy).length();
  const isAround = smoothstep(CIRCLE.clear, CIRCLE.whole, aside).oneMinus();
  const isBefore = smoothstep(BEFORE_HIM.from, BEFORE_HIM.to, positionView.z.sub(middle.z));
  const isHigh = smoothstep(ABOVE_FEET.from, ABOVE_FEET.to, positionWorld.y.sub(feet));
  const missing = isAround.mul(isBefore).mul(isHigh).mul(share);
  return missing.mul(1 - STAYS).oneMinus();
}

const cover = createCover();

/**
 * How much of a tree stays, from 0 to 1. While the camera goes along with him it sometimes stands between the trees at
 * a wall, and the ones right before it make room.
 */
export const makesRoom: Node<'float'> = smoothstep(CLOSE.gone, CLOSE.whole, positionView.z.negate())
  .oneMinus()
  .mul(him.share)
  .oneMinus();

/**
 * Lets one see the visitor through this material when it stands between him and the camera. Samples of its pixels are
 * left out, the same ones for everything. So it needs no sorting, and ten leaves are as clear as one. Its shadow stays whole.
 * `share` leaves out more of them, from 0 to 1, for something that comes or goes softly.
 */
export function clearUp<Kind extends NodeMaterial>(material: Kind, share?: Node<'float'>): Kind {
  material.outputNode = vec4(output.rgb, output.a.mul(share ? cover.mul(share) : cover));
  material.alphaToCoverage = true;
  // Half covered pixels must not make the picture itself transparent, the white page would shine through.
  material.blending = CustomBlending;
  material.blendSrc = OneFactor;
  material.blendDst = ZeroFactor;
  material.blendSrcAlpha = ZeroFactor;
  material.blendDstAlpha = OneFactor;
  return material;
}

/** Once per picture, when the camera is at its place. `part` from 0 to 1 says how much one may see through. */
export function seeHim(camera: Camera, at: Vector3, part: number): void {
  const middle = him.middle.value.copy(at);
  middle.y += MIDDLE;
  middle.applyMatrix4(camera.matrixWorldInverse);
  him.feet.value = at.y;
  him.share.value = part;
}

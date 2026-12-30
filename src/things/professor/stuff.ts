import {
  mix,
  normalWorld,
  output,
  positionGeometry,
  texture,
  uniform,
  vec2,
  vec3,
  vec4,
} from 'three/tsl';
import { CanvasTexture, type Node, type Object3D, SkinnedMesh, Vector3 } from 'three/webgpu';
import { createPaint } from '../../shared/model.ts';
import { FACE } from './outline.ts';
import { PEDESTAL_HIGH } from './places.ts';
import { STAMP } from './texts.ts';

type Colour = readonly [red: number, green: number, blue: number];

/** In the file the board stands between the first two, and its back is behind the last one. The pedestal is just below it. */
const DEEP = { from: 0.03, to: 0.32, back: 0.12 };
const LOWEST = 0.01;
/** When the board comes down its print gets its light from the warm stones and not from the grass. So much stronger is every colour. */
const FROM_STONES: Colour = [1.7, 1.02, 0.95];
/** Where paper is torn it is pale, so far around the hole. */
const PALE = { wide: 0.03, colour: [0.86, 0.68, 0.46] as Colour };
/** Its back is raw cardboard. One guesses the waves inside. */
const RAW = { colour: [0.5, 0.29, 0.125] as Colour, waves: 0.1175, strong: 0.045, fades: 32 };
/** A strip of brown tape goes across it. */
const TAPE = {
  up: 1.16,
  half: 0.075,
  slope: 0.035,
  colour: [0.68, 0.46, 0.22] as Colour,
  strong: 0.75,
};
/** The stamp is upside down, so one can read it when the board lies there. */
const INK = { wide: 0.86, high: 0.13, across: -0.42, up: 0.6, strong: 0.82 };
const INK_COLOUR: Colour = [0.05, 0.025, 0.012];
const PIXELS = 1024;

function writeStamp(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = PIXELS;
  canvas.height = Math.round((PIXELS * INK.high) / INK.wide);
  const { width, height } = canvas;
  const pen = canvas.getContext('2d');
  if (pen) {
    pen.fillStyle = '#000';
    pen.fillRect(0, 0, width, height);
    pen.fillStyle = '#fff';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.font = `900 ${height * 0.82}px "Arial Black", Impact, system-ui, sans-serif`;
    pen.fillText(STAMP, width / 2, height * 0.54, width * 0.96);
  }
  const stamp = new CanvasTexture(canvas);
  stamp.anisotropy = 8;
  return stamp;
}

/** Where a point is in the file, in meters. The first bone knows how large the small numbers of the file are. */
function placeIn({ skeleton }: SkinnedMesh): Node<'vec3'> {
  const [toBone] = skeleton.boneInverses;
  const size = new Vector3(1, 1, 1);
  const middle = new Vector3();
  if (toBone) {
    size.setFromMatrixScale(toBone);
    middle.setFromMatrixPosition(toBone);
  }
  return positionGeometry.mul(vec3(...size.toArray())).add(vec3(...middle.toArray()));
}

/** Raw cardboard with its waves, the strip of tape and the stamp. */
function paintBack(mark: Node<'vec2'>): Node<'vec3'> {
  // From far away several waves would share one pixel, so they fade.
  const seen = mark.x.fwidth().mul(RAW.fades).oneMinus().max(0);
  const wave = mark.x.mul((Math.PI * 2) / RAW.waves).sin();
  const waves = wave.mul(seen).mul(RAW.strong).add(1);
  const fromTape = mark.y.sub(mark.x.mul(TAPE.slope)).sub(TAPE.up).abs();
  const isTape = fromTape
    .smoothstep(TAPE.half - 0.008, TAPE.half)
    .oneMinus()
    .mul(TAPE.strong);
  const card = mix(vec3(...RAW.colour).mul(waves), vec3(...TAPE.colour), isTape);
  const part = mark.sub(vec2(INK.across, INK.up)).div(vec2(INK.wide, -INK.high)).add(0.5);
  const isStamp = part.sub(0.5).abs().lessThan(0.5).all();
  const ink = texture(writeStamp(), part).r.mul(isStamp.select(INK.strong, 0));
  return mix(card, vec3(...INK_COLOUR), ink);
}

/**
 * The paint of the model, but the board has a raw back and a round hole. In front the print hides the hole until a head
 * bursts through. The function that comes back shows it.
 */
export function dress(view: Object3D): (isBurst: boolean, isFalling: boolean) => void {
  const isOpen = uniform(0);
  const falls = uniform(0);
  view.traverse((mesh) => {
    if (!(mesh instanceof SkinnedMesh)) return;
    const place = placeIn(mesh);
    const mark = place.xy.sub(vec2(0, PEDESTAL_HIGH));
    const isBoard = place.z
      .greaterThan(DEEP.from)
      .and(place.z.lessThan(DEEP.to))
      .and(mark.y.greaterThan(LOWEST));
    const isBack = isBoard.and(place.z.lessThan(DEEP.back));
    const outside = mark.sub(vec2(FACE.across, FACE.up)).length().sub(FACE.radius);
    const isTorn = isBack.or(isBoard.and(isOpen.greaterThan(0.5)));
    const pale = outside.smoothstep(PALE.wide * 0.6, PALE.wide).oneMinus();

    const paint = createPaint();
    const colour = isBack.select(paintBack(mark), paint.colorNode as Node<'vec3'>);
    const lit = colour.mul(mix(vec3(1), vec3(...FROM_STONES), normalWorld.y.negate().max(0)));
    paint.colorNode = mix(lit, vec3(...PALE.colour), isTorn.select(pale, 0));
    paint.maskNode = isTorn.and(outside.lessThan(0)).not();
    // As soon as it falls nobody needs to see through the board any more, because it lies down.
    const cleared = paint.outputNode as Node<'vec4'>;
    paint.outputNode = vec4(output.rgb, mix(cleared.a, output.a, isBoard.select(falls, 0)));
    mesh.material = paint;
  });
  return (isBurst, isFalling) => {
    isOpen.value = Number(isBurst);
    falls.value = Number(isFalling);
  };
}

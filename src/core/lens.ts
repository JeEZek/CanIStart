import {
  Fn,
  float,
  If,
  int,
  ivec2,
  length,
  max,
  min,
  mix,
  type pass,
  rtt,
  smoothstep,
  textureBicubicLevel,
  uniform,
  uv,
  vec2,
  vec4,
} from 'three/tsl';
import {
  LinearMipmapLinearFilter,
  type Node,
  type PerspectiveCamera,
  RenderPipeline,
  Vector2,
  type WebGPURenderer,
} from 'three/webgpu';

type Value = Node<'float'>;
type Place = Node<'vec2'>;

/**
 * A lens that is near to small things is only sharp around the thing it looks at. For what is farther away,
 * all numbers are parts of 1 / distance of this thing: up to `sharp` one sees no blur at all, and from `soft` on
 * it does not grow any more.
 */
const FAR = { sharp: 0.42, soft: 0.95 };
/** What is so many times nearer than the thing begins to be soft, and is quite soft. Whoever reads a note is safe. */
const NEAR = { sharp: 2, soft: 4 };
/** How far a soft point is spread, as a part of the height of the picture. */
const SPREAD = 0.0075;
/** The soft picture has half the size. So what is only a little soft stays in the sharp one, else its edges get steps. */
const BLENDS = { from: 0.1, to: 0.8 };
/** So many looks around itself make one soft pixel. */
const LOOKS = 18;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
/**
 * The light of the whole neighbourhood that lies over everything, from a copy that is so many times halved.
 * On white paper there would be too much of it, so there is a limit.
 */
const GLOW = { part: 0.08, halved: 4.5, limit: 0.7 };
const CORNERS = { darker: 0.22, from: 0.4, to: 1 };
/** A pixel at an edge consists of four samples. */
const SAMPLES = [0, 1, 2, 3];
/** Each pixel of the soft picture covers these places, in pixels of the sharp one. */
const COVERS = [
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
] as const;

/** Places that fill a circle evenly. */
const circle = Array.from({ length: LOOKS }, (_, i) => {
  const far = Math.sqrt((i + 0.5) / LOOKS);
  return [Math.cos(i * GOLDEN_ANGLE) * far, Math.sin(i * GOLDEN_ANGLE) * far] as const;
});

/** What is nearer than the focus of the camera is sharp too, from so many meters on. Mostly there is nothing before it. */
export const sharp = { from: Number.POSITIVE_INFINITY };

/** The lens costs too much for phones and old browsers. */
export const canUseLens = (renderer: WebGPURenderer): boolean =>
  'isWebGPUBackend' in renderer.backend && !matchMedia('(pointer: coarse)').matches;

/**
 * Draws the scene as a photo of a miniature: far things are soft, bright places glow a little and the corners
 * are darker. `camera.focus` says at which distance the picture is sharp.
 */
export function createLens(
  renderer: WebGPURenderer,
  scenePass: ReturnType<typeof pass>,
  camera: PerspectiveCamera,
): () => void {
  const picture = scenePass.getTextureNode();
  const depth = scenePass.getTextureNode('depth');
  const size = uniform(new Vector2());
  const focus = uniform(0);
  const nearest = uniform(0);

  /** How soft it is at this place, from 0 to 1. The depth is made of 1 / distance, so this is quickly done. */
  const softness = (place: Place, sample: number): Value => {
    const kept = depth.load(ivec2(place.mul(size))).level(int(sample)).r;
    const near = kept
      .mul(1 - camera.near / camera.far)
      .oneMinus()
      .div(camera.near);
    const behind = near.div(focus).oneMinus();
    const before = smoothstep(NEAR.sharp, NEAR.soft, near.div(nearest));
    return smoothstep(FAR.sharp, FAR.soft, behind).max(before);
  };

  const seenAt = (place: Place) => picture.sample(place).level(int(0)).rgb;

  /** What is sharp does not flow into the soft picture, else it would have a glow around it. */
  const paintSoftly = Fn(() => {
    const covered = COVERS.map(([x, y]) => softness(uv().add(vec2(x, y).div(size)), 0));
    const own = covered.reduce((one, other) => max(one, other));
    const reach = vec2(size.y.div(size.x), 1).mul(SPREAD).mul(own);
    const light = seenAt(uv()).mul(0.01).toVar();
    const weight = float(0.01).toVar();
    // Most of the picture is sharp. There is nothing to look for, and that saves a lot of time.
    If(own.greaterThan(0), () => {
      for (const [x, y] of circle) {
        const place = uv().add(reach.mul(vec2(x, y)));
        const counts = softness(place, 0);
        light.addAssign(seenAt(place).mul(counts));
        weight.addAssign(counts);
      }
    });
    return vec4(light.div(weight), 1);
  });
  const soft = rtt(paintSoftly(), null, null, {
    resolutionScale: 0.5,
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
  });

  // At the edge of a sharp thing the whole pixel stays sharp, so that the edge stays smooth.
  const isSoft = SAMPLES.map((sample) => softness(uv(), sample)).reduce((one, other) =>
    min(one, other),
  );
  const seen = mix(
    picture.sample(uv()).rgb,
    soft.sample(uv()).rgb,
    smoothstep(BLENDS.from, BLENDS.to, isSoft),
  );
  const glow = textureBicubicLevel(soft.sample(uv()), float(GLOW.halved)).rgb.min(GLOW.limit);
  const fromMiddle = length(uv().sub(0.5)).mul(Math.SQRT2);
  const corner = smoothstep(CORNERS.from, CORNERS.to, fromMiddle).mul(CORNERS.darker).oneMinus();
  const photo = new RenderPipeline(renderer, vec4(seen.add(glow.mul(GLOW.part)).mul(corner), 1));
  return () => {
    focus.value = 1 / camera.focus;
    nearest.value = 1 / Math.min(camera.focus, sharp.from);
    renderer.getDrawingBufferSize(size.value);
    photo.render();
  };
}

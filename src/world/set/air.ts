import {
  abs,
  cameraPosition,
  Fn,
  max,
  mix,
  output,
  positionWorld,
  renderGroup,
  smoothstep,
  step,
  uniform,
  vec3,
  vec4,
} from 'three/tsl';
import { Color, type Scene, Vector3 } from 'three/webgpu';
import { closer, smooth } from '../../core/curves.ts';
import { glowOfColour } from '../building/clay.ts';
import { HALF, WALL_TOP } from '../map.ts';
import { EMPTY_AIR, GOLDEN_AIR, HIGH_SKY, PAPER_LIGHT } from './colours.ts';

/** Behind the middle of the world one sees so far, and after so many units more everything is white. From high above one sees that there are really many. */
const SIGHT = { clear: 110, fades: 420 };
/** From very high above one sees up to the horizon, and there are worlds everywhere. */
const HIGH_SIGHT = { clear: 330, fades: 1500, from: 30, to: 100 };
/** In an empty scene the floor goes on up to the horizon. */
const EMPTY = { clear: 60, fades: 620 };
/** White paper is much brighter than everything else, so it must not begin at once. */
const PALES = 1.8;
/** The haze begins behind the things around the visitor. It is thicker near the ground. */
const HAZE = { from: 18, to: 110, most: 0.36, bends: 0.8, above: 0.35 };
/** Whoever looks down from so high above sees no haze any more. */
const CLEAR_ABOVE = { from: 8, to: 40 };
/** From so high above the land would look pale under so much air, and also beside the pictures of the other worlds. So its colours are stronger there. */
const VIVID = { from: 35, to: 110, colour: 1.04, light: 1.38, contrast: 1.2, middle: 0.3 };
/** How bright red, green and blue are for the eye. */
const EYE = vec3(0.2126, 0.7152, 0.0722);
/** The haze ends right behind the painted sky, so that the white floor around the world stays white. */
const INSIDE = HALF + 0.05;
/** How far the height `y` is on its way between two others, from 0 to 1. */
const partOf = (y: number, { from, to }: { from: number; to: number }): number =>
  smooth((y - from) / (to - from));

interface Air {
  /** `isBelieved` as long as somebody is inside and may think that this is a real sky. */
  step(isBelieved: boolean): void;
  /** `empty` is 1 in the empty scene and 0 when the world is built. `eye` is the place of the camera. */
  show(empty: number, eye: Vector3): void;
}

/**
 * Outside everything is white, and inside there is a golden haze. But a high window on a phone looks over
 * the walls, so from inside the air above them has the colour of the painted sky.
 */
export function createAir(scene: Scene): Air {
  const white = new Color(...PAPER_LIGHT);
  const blue = new Color(...HIGH_SKY);
  const nothing = new Color(...EMPTY_AIR);
  const air = nothing.clone();
  // One group for the whole picture. Else a thing that stands still would keep the air of an earlier moment.
  const changing = (start: number) => uniform(start).setGroup(renderGroup);
  const golden = changing(0);
  const vivid = changing(0);
  const clear = changing(EMPTY.clear);
  const fades = changing(EMPTY.fades);
  const horizon = uniform(new Vector3()).setGroup(renderGroup);
  const [paperLight, emptyLight] = [new Vector3(...PAPER_LIGHT), new Vector3(...EMPTY_AIR)];

  /** The land with its sky, but not the white floor around it. */
  const enliven = () => {
    const { x, y, z } = positionWorld;
    const isAbove = step(z, HALF - 0.01).max(step(0.2, y));
    const isLand = step(max(abs(x), abs(z)), INSIDE)
      .mul(step(y, WALL_TOP + 1))
      .mul(isAbove);
    const grey = vec3(output.rgb.dot(EYE));
    const strong = mix(grey, output.rgb, VIVID.colour).max(0);
    const bright = strong
      .div(VIVID.middle)
      .pow(VIVID.contrast)
      .mul(VIVID.middle * VIVID.light);
    return mix(output.rgb, bright, isLand.mul(vivid));
  };

  const fog = Fn(() => {
    const away = positionWorld.distance(cameraPosition);
    const isInside = step(max(abs(positionWorld.x), abs(positionWorld.z)), INSIDE);
    const long = away
      .sub(HAZE.from)
      .div(HAZE.to - HAZE.from)
      .clamp(0, 1)
      .pow(HAZE.bends);
    const low = mix(1, HAZE.above, smoothstep(0, WALL_TOP, positionWorld.y));
    const haze = long.mul(low).mul(isInside).mul(golden);
    const isWhite = smoothstep(clear, clear.add(fades), away).pow(PALES);
    const hazy = mix(enliven(), vec3(...GOLDEN_AIR), haze);
    return vec4(mix(hazy, horizon, isWhite).add(glowOfColour), output.a);
  });
  scene.background = air;
  scene.fogNode = fog();
  let belief = 1;
  return {
    step(isBelieved) {
      belief = closer(belief, isBelieved ? 1 : 0);
    },
    show(empty, eye) {
      air.lerpColors(white, blue, belief).lerp(nothing, empty);
      horizon.value.lerpVectors(paperLight, emptyLight, empty);
      golden.value = HAZE.most * (1 - empty) * (1 - partOf(eye.y, CLEAR_ABOVE));
      vivid.value = partOf(eye.y, VIVID);
      const high = partOf(eye.y, HIGH_SIGHT);
      const far = eye.length() + SIGHT.clear + (HIGH_SIGHT.clear - SIGHT.clear) * high;
      const fading = SIGHT.fades + (HIGH_SIGHT.fades - SIGHT.fades) * high;
      clear.value = far + (EMPTY.clear - far) * empty;
      fades.value = fading + (EMPTY.fades - fading) * empty;
    },
  };
}

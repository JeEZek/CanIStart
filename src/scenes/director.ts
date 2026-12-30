import { MathUtils, type PerspectiveCamera, Vector3 } from 'three/webgpu';
import { viewAngle } from '../core/angle.ts';
import { smooth } from '../core/curves.ts';
import type { InPicture } from '../core/input.ts';
import { sharp } from '../core/lens.ts';
import type { Walker } from '../core/walk.ts';
import { seeHim } from '../shared/seeThrough.ts';
import { createCameraMan, follow, lensBehind, type Shot, shot } from '../world/camera.ts';
import { FLOOR, ROBOT } from '../world/map.ts';
import type { Shots } from '../world/set/index.ts';
import { createAlong } from './along.ts';
import { createCrane } from './finale/crane.ts';
import { comesDown, filmAt, firstShot, pictureAt } from './opening.ts';
import {
  type Chapter,
  isAboutHim,
  isBuilt,
  isFilm,
  isFinale,
  type Story,
  sinceYes,
} from './story.ts';

type Triple = readonly [x: number, y: number, z: number];

const HOST: Triple = [ROBOT.x, FLOOR, ROBOT.z];
/** The visitor on the white floor and the robot, who has just leapt to his right. Below them there is room for the question. */
const OUTSIDE = shot([0.7, 2.6, 8], [0.7, 0.85, 0]);
/** The lens with which one sees 100 worlds. The pictures of them are made for this angle, in degrees. */
const WIDEST = 50;
/** From above it is sharp up to the first rows of them, in meters. */
const FIRST_ROWS = 300;
/** So near to the camera are his card and the last note. */
const PAPER = 2.6;
const HASTE = { films: 0.35, grows: 0.2, follows: 0.15, rises: 0.022 };

/** So many steps it takes until one sees him through everything, a third of a second. */
const CLEARS_STEPS = 20;
/** And so many until it has the lens with which it goes along with him. Only an upright phone has one of its own. */
const LENS_STEPS = 66;
/** In these chapters it is somewhere else. */
const WITHOUT_HIM: readonly Chapter[] = ['asks', 'helps', 'asks again'];

interface Director {
  /** Where the camera is now. */
  readonly eye: Vector3;
  /** Where the visitor stands in the picture while the camera goes along with him. */
  readonly him: InPicture;
  /** It shows the worlds from above, and nobody sees him. */
  readonly isAbove: boolean;
  /** `isAtOnce` does not fly there, it stands there right away. */
  step(story: Story, walker: Walker, isAtOnce?: boolean): void;
  /** `visitor` is where one sees him in this picture. */
  draw(share: number, visitor: Vector3): void;
}

/**
 * Knows what the camera shows in every chapter and on whom its lens is sharp.
 * When it goes along with the visitor, one sees him through everything that hides him.
 * If it is calm it never flies, it cuts from one shot to the next.
 */
export function createDirector(
  camera: PerspectiveCamera,
  isCalm: boolean,
  { far }: Shots,
  canvas: HTMLElement,
): Director {
  const cameraMan = createCameraMan(camera, firstShot(camera.aspect));
  const along = createAlong(camera, canvas);
  const crane = createCrane(isCalm);
  const here = shot([0, 0, 0], [0, 0, 0]);
  /** Whom one looks at: the robot, and as soon as he is there the visitor. */
  const person = new Vector3(...HOST);
  let chapter: Chapter = 'asks';
  let clear = 0;
  /** How much of the wide lens is there, now and one step ago. */
  let wide = 0;
  let wideBefore = 0;
  /** The same for the lens with which it goes along with him. */
  let own = 0;
  let ownBefore = 0;

  function takeOwnLens(story: Story, isAtOnce: boolean): void {
    const isWithHim = isFilm(story)
      ? comesDown(sinceYes(story), isCalm)
      : !WITHOUT_HIM.includes(story.chapter);
    const step = isAtOnce ? 1 : 1 / LENS_STEPS;
    ownBefore = own;
    own = MathUtils.clamp(own + (isWithHim ? step : -step), 0, 1);
    if (isAtOnce) ownBefore = own;
  }

  /** In the end the camera rises and leaves the visitor. Returns false when it goes along with him. */
  function rise(story: Story): boolean {
    const lead = crane.show(story, cameraMan, along.shot());
    wideBefore = wide;
    wide = lead?.wide ?? 0;
    if (isCalm) wideBefore = wide;
    if (lead) isCalm ? cameraMan.cut(lead.shot) : cameraMan.step(lead.shot, 1);
    return lead !== null;
  }

  function openLens(share: number): void {
    const { aspect } = camera;
    const { lerp } = MathUtils;
    const his = smooth(lerp(ownBefore, own, share));
    const usual = lerp(viewAngle(aspect), lensBehind(aspect), his);
    const angle = lerp(usual, viewAngle(aspect, WIDEST), lerp(wideBefore, wide, share));
    if (camera.fov === angle) return;
    camera.fov = angle;
    camera.updateProjectionMatrix();
  }

  return {
    eye: cameraMan.eye,
    get him() {
      return along.him;
    },
    get isAbove() {
      return crane.isUp;
    },
    step(story, visitor, isAtOnce = false) {
      along.look(visitor);
      const isNew = story.chapter !== chapter;
      chapter = story.chapter;
      takeOwnLens(story, isAtOnce || isCalm);
      if (isBuilt(story)) person.set(visitor.x, visitor.y, visitor.z);
      else person.set(...HOST);
      const isRising = rise(story);
      const isHis = isAboutHim(story) || (isFinale(story) && !crane.isUp);
      clear = MathUtils.clamp(clear + (isHis ? 1 : -1) / CLEARS_STEPS, 0, 1);
      if (isRising) return;
      const go = (to: Shot, haste: number, cuts = isCalm) =>
        isAtOnce || (cuts && isNew) ? cameraMan.cut(to) : cameraMan.step(to, haste);
      const first = firstShot(camera.aspect);
      switch (chapter) {
        case 'asks':
          return go(first, HASTE.films);
        case 'builds':
        case 'shows':
          if (isCalm) return cameraMan.cut(pictureAt(sinceYes(story), first, along.shot()));
          return cameraMan.step(filmAt(sinceYes(story), first, along.shot(), here), HASTE.films);
        case 'helps':
          return go(far(viewAngle(camera.aspect)), HASTE.rises);
        case 'asks again':
          return go(follow(OUTSIDE, visitor, here), HASTE.follows);
        default:
          return go(along.shot(), HASTE.follows);
      }
    },
    draw(share, visitor) {
      cameraMan.draw(share);
      openLens(share);
      // The lens is sharp at this distance.
      camera.focus = crane.isLeading ? FIRST_ROWS : camera.position.distanceTo(person);
      const isBeforePaper = crane.isLeading || chapter === 'enjoys' || chapter === 'calls';
      sharp.from = isBeforePaper ? PAPER : Number.POSITIVE_INFINITY;
      camera.updateMatrixWorld();
      seeHim(camera, visitor, clear);
    },
  };
}

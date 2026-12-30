import { smooth } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { type Shot, shot } from '../../world/camera.ts';
import { type Chapter, type Story, secondsOf } from '../story.ts';

/** What the camera shows while it is above. */
interface Lead {
  readonly shot: Shot;
  /** 0 is the usual lens and 1 the wide one with which one sees 100 worlds. */
  wide: number;
}

/** Our village from above, and then so far back that one sees all the others. */
const VILLAGE = shot([0, 122, 140], [0, 2, -4]);
export const ABOVE = shot([0, 175, 240], [0, 0, -75.7]);
/** The camera rises, waits until the arrow has chosen the village, and goes back while the copies come. In seconds. */
const RISES = 2.1;
const BACK = { from: 2.95, to: 6.5 };
/** Whoever wants to look around first sees more of them coming before it goes down to him again. */
const DOWN = { waits: 1, seconds: 2.2 };
/** In these chapters it stays above, as long as the robot waits for an answer and the last note is read. */
const STAYS: readonly Chapter[] = ['returns', 'boasts', 'calls'];
/** So near to him he may run again. */
const NEARLY = 0.12;

const farOf = ({ eye, target }: Shot) => eye.distanceTo(target);

/** A straight flight that looks steady: in every moment the picture gets the same part smaller. */
function glide(from: Shot, to: Shot, part: number, out: Shot): void {
  const times = Math.log(farOf(to) / farOf(from));
  const flown = Math.abs(times) < 0.01 ? part : Math.expm1(times * part) / Math.expm1(times);
  out.eye.lerpVectors(from.eye, to.eye, flown);
  out.target.lerpVectors(from.target, to.target, flown);
}

/** Lifts the camera away from the visitor up to the 100 worlds, and brings it back to him. If it is calm it is there at once. */
export function createCrane(isCalm: boolean) {
  const lead: Lead = { shot: shot([0, 0, 0], [0, 0, 0]), wide: 0 };
  const start = shot([0, 0, 0], [0, 0, 0]);
  /** How far it is above, from 0 to 1, and for how many seconds it has been on its way down. */
  let high = 0;
  let down = 0;

  function rise(seconds: number): void {
    if (seconds < BACK.from) {
      lead.wide = smooth(seconds / RISES);
      glide(start, VILLAGE, lead.wide, lead.shot);
    } else glide(VILLAGE, ABOVE, smooth((seconds - BACK.from) / (BACK.to - BACK.from)), lead.shot);
  }

  function sink(waits: number): void {
    down += STEP_SECONDS;
    const part = (down - waits) / DOWN.seconds;
    high = isCalm ? Number(part <= 0) : 1 - smooth(part);
  }

  return {
    /** It is on its way up, above, or on its way down. */
    get isLeading() {
      return high > 0;
    },
    /** The visitor is not in the picture. */
    get isUp() {
      return high > NEARLY;
    },
    /** `now` is where the camera is, and `his` where it stands when it goes along with him. Null: it goes along with him. */
    show(story: Story, now: Shot, his: Shot): Lead | null {
      const isRising = story.chapter === 'copies';
      if (high === 0 && !isRising) return null;
      if (high === 0) {
        start.eye.copy(now.eye);
        start.target.copy(now.target);
      }
      if (isRising) [high, down] = [1, 0];
      else if (!STAYS.includes(story.chapter))
        sink(story.chapter === 'makes more' ? DOWN.waits : 0);
      if (isRising && !isCalm) rise(secondsOf(story));
      else {
        glide(his, ABOVE, high, lead.shot);
        lead.wide = high;
      }
      return lead;
    },
  };
}

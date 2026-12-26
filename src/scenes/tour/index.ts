import type { Stage } from '../../core/stage.ts';
import { showSheet } from '../../ui/sheet.ts';
import { TRAIL_POINTS } from '../../world/trail.ts';
import type { Guide } from '../guide.ts';
import { describeDevice } from './device.ts';
import { createPlan } from './plan.ts';
import type { TourResult } from './result.ts';
import { Stopwatch } from './speed.ts';
import * as texts from './texts.ts';

const SPEED_ADDRESS = '/speed';

/** Otherwise a phone that nobody touches goes to sleep. The function that comes back lets it sleep again. */
function keepAwake(): () => void {
  // Some browsers cannot do it and some do not want to. Then the tour goes on without it.
  const lock = navigator.wakeLock?.request('screen').catch(() => null);
  return () => void lock?.then((held) => held?.release());
}

async function send(result: TourResult): Promise<boolean> {
  try {
    const body = JSON.stringify(result);
    const headers = { 'Content-Type': 'application/json' };
    return (await fetch(SPEED_ADDRESS, { method: 'POST', headers, body })).ok;
  } catch {
    return false;
  }
}

/**
 * The game plays by itself, and in the end a sheet says how smooth it was. Open the page with ?tour to see it,
 * or with ?tour=send to send the numbers to the server of the page as well. Escape stops it.
 */
export function openTour(stage: Stage, isSending: boolean): Guide {
  const plan = createPlan(TRAIL_POINTS);
  const watch = new Stopwatch();
  const letSleep = keepAwake();
  const ears = new AbortController();
  const { signal } = ears;
  let ended: TourResult['ended'] = 'at the end';
  let wasHidden = false;
  let lostFocus = false;

  document.addEventListener(
    'visibilitychange',
    () => {
      wasHidden ||= document.hidden;
    },
    { signal },
  );
  addEventListener(
    'blur',
    () => {
      lostFocus = true;
    },
    { signal },
  );
  const stop = (why: TourResult['ended']) => {
    ended = why;
    plan.stop();
  };
  addEventListener('keydown', ({ code }) => code === 'Escape' && stop('stopped'), { signal });

  async function finish(): Promise<void> {
    ears.abort();
    letSleep();
    const speeds = watch.speeds;
    const device = describeDevice(stage);
    const result: TourResult = {
      ...speeds,
      ...device,
      ended,
      wasHidden,
      lostFocus,
      looks: plan.looks,
    };
    const say = showSheet(texts.sheetOf(result));
    if (!isSending) return;
    say(texts.SENDING);
    say((await send(result)) ? texts.SENT : texts.NOT_SENT);
  }

  // It is asked before the loop of the game, so the time belongs to the part that the last picture has shown.
  requestAnimationFrame(function note(now) {
    watch.take(now, plan.part);
    // Without 3D nothing is drawn any more, and an empty page is always fast.
    if (document.body.classList.contains('without-3d')) stop('without 3D');
    if (plan.isOver) finish();
    else requestAnimationFrame(note);
  });
  return plan;
}

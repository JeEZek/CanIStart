import type { Model } from '../../shared/model.ts';

/** The neck sways like a wave: every joint a little later than the one below it. */
const SWAY = { angle: 0.13, pace: 1.6, later: 0.9 };
/** The head turns back by so much of what the neck leans, so it keeps looking straight. */
const LEVEL = 0.75;
/** When he shouts, his head comes forward. */
const FORWARD = { neck: 0.16, head: -0.2 };
/** From time to time the tongue comes out for a moment and trembles. In seconds and radians. */
const TONGUE = { every: 2.3, out: 0.55, trembles: 0.16, pace: 40 };
/** Not quite 0, a flat shape has no light. */
const INSIDE = 0.01;

/** The python. His zero point is on the grass in the middle of his ring. */
export function createPython(model: Model) {
  const { python, neck1, neck2, neck3, head, tongue } = model.parts([
    'python',
    'neck1',
    'neck2',
    'neck3',
    'head',
    'tongue',
  ]);
  const neck = [neck1, neck2, neck3];
  return {
    body: python,
    /** `loud` from 0 to 1 says how much he shouts. */
    draw(now: number, loud: number) {
      let lean = 0;
      neck.forEach((joint, i) => {
        joint.rotation.z = Math.sin(now * SWAY.pace - i * SWAY.later) * SWAY.angle;
        joint.rotation.x = loud * FORWARD.neck;
        lean += joint.rotation.z;
      });
      head.rotation.z = -lean * LEVEL;
      head.rotation.x = loud * FORWARD.head;
      const time = now % TONGUE.every;
      const out = time < TONGUE.out ? Math.sin((time / TONGUE.out) * Math.PI) : 0;
      tongue.scale.z = Math.max(INSIDE, out, loud);
      tongue.rotation.x = Math.sin(now * TONGUE.pace) * TONGUE.trembles * out;
    },
  };
}

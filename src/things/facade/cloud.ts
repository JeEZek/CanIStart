import { smooth } from '../../core/curves.ts';
import type { Model } from '../../shared/model.ts';
import { CLOUD, HOUSE } from './frame.ts';
import type { Moment } from './parts.ts';

/** So high the cloud hangs. The roof that comes from the front lifts it, when it is pulled out so far. */
const HANGS = { y: 3.62, higher: 0.85, from: 1.7, to: 2.8 };
/** When there is nobody left to rain on, it goes away. */
const LEAVES = { waits: 1.4, seconds: 2.4, right: 3.4, up: 1.1 };

/** The cloud that rains on the family. */
export function createCloud(model: Model) {
  const { cloud } = model.parts(['cloud']);
  // One sees its long side.
  cloud.rotation.y = -HOUSE.turn;
  return {
    draw({ depth, now, since, raised }: Moment) {
      const gone = Math.max(0, since - LEAVES.waits) / LEAVES.seconds;
      const away = gone * gone * LEAVES.right;
      const lifted = smooth((depth - HANGS.from) / (HANGS.to - HANGS.from)) * HANGS.higher;
      cloud.position.set(
        CLOUD.x + Math.sin(now * 0.6) * 0.08 + away * Math.cos(HOUSE.turn),
        HANGS.y + lifted + raised + Math.sin(now * 0.9) * 0.04 + gone * LEAVES.up,
        -CLOUD.deep + away * Math.sin(HOUSE.turn),
      );
      cloud.scale.setScalar(1 - smooth((gone - 0.35) / 0.65));
    },
  };
}

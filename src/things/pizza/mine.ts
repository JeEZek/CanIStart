import { MathUtils, Object3D, Vector3 } from 'three/webgpu';
import { arc, smooth } from '../../core/curves.ts';
import { CRUST, GRIP, LONG, OUT, TOP } from './layout.ts';
import type { Moment } from './moment.ts';

/** So far away from the table it is quite free of it, and so much higher it is then than the other slices. */
const LEAVES = { far: 0.6, up: 0.3 };
/** The cheese gets longer when he pulls, up to so many times. The crust, which begins here, does not. */
const STRETCHES = { most: 0.28, crust: 1.24 };
/** The looser the glue is, the more its tip hangs down. */
const HANGS = { least: 0.1, more: 0.35 };
/** The harder he pulls, the more it trembles. */
const TREMBLES = { often: 50, far: 0.014 };
/** It flies up out of his hands, spins like the dough of a pizza baker and lands in his mouth, tip first. */
const FLIES = { seconds: 0.6, up: 1.15, spins: 3 * Math.PI };
/** There it is so small, points up so steeply and is so far in front of him. It lands hard, so it wags for a while. */
const EATS = { size: 0.42, turn: -0.85, ahead: 0.12 };
const WAGS = { far: 0.45, often: 32, fades: 7 };
/** His mouth is so high when he sits. After so many seconds he gets up, so quickly. */
const MOUTH = { sits: 0.52, stands: 0.76, rises: 0.8, haste: 7 };
const BITES = [0.95, 1.25, 1.55];

/** The slice of the visitor: `place` says where it is. It hangs on the glue, whether he pulls it or not. */
export function createMine(table: Object3D, orange: Object3D) {
  const place = new Object3D();
  place.rotation.order = 'YXZ';
  const glue = new Vector3();
  const end = new Vector3();
  const way = new Vector3();
  const home = new Vector3();

  /** Puts the slice down with its middle at `middle`. */
  function put(middle: Vector3, pitch: number, turn: number, size: number) {
    way.set(Math.sin(turn) * Math.cos(pitch), -Math.sin(pitch), Math.cos(turn) * Math.cos(pitch));
    place.position.copy(middle).addScaledVector(way, (-LONG * size) / 2);
    place.rotation.set(pitch, turn, 0);
    place.scale.setScalar(size);
  }

  /** Its crust is in his hands or at the edge of the table, and its tip points to where the glue is. Says how far the tip hangs down. */
  function hang({ crust, tight, now }: Moment): number {
    const longer = 1 + tight * STRETCHES.most;
    const more = STRETCHES.crust * (longer - 1);
    const gone = smooth((Math.hypot(crust.x, crust.z - OUT) + GRIP.along - LONG) / LEAVES.far);
    glue.set(0, TOP + GRIP.high, OUT).applyMatrix4(table.matrix);
    glue.y += LEAVES.up * gone;
    // As long as it lies on the table it moves with it.
    home
      .set(0, TOP + GRIP.high, OUT + LONG - GRIP.along)
      .applyMatrix4(table.matrix)
      .sub(CRUST);
    end.copy(crust).addScaledVector(home, 1 - gone);
    way.subVectors(end, glue).normalize();
    end.addScaledVector(way, GRIP.along - LONG / 2);
    end.y += Math.sin(now * TREMBLES.often) * TREMBLES.far * tight - GRIP.high;
    put(end, -Math.asin(way.y), Math.atan2(way.x, way.z), 1);
    place.position.addScaledVector(way, -more);
    place.scale.z = longer;
    orange.scale.z = 1 / longer;
    orange.position.z = more / longer;
    return (HANGS.least + HANGS.more * (1 - tight)) * gone;
  }

  /** From the pose in which the last thread has torn to the one in which he eats it. */
  function fly({ pizza, him, since }: Moment) {
    const { turn } = pizza.him;
    const part = Math.min(1, since / FLIES.seconds);
    const sits = Math.exp(-Math.max(0, since - MOUTH.rises) * MOUTH.haste);
    const { x: pitch, y: from } = place.rotation;
    const half = (LONG * EATS.size) / 2;
    const ahead = EATS.ahead + half * Math.cos(EATS.turn);
    home.set(
      him.x + Math.sin(turn) * ahead,
      him.y + MathUtils.lerp(MOUTH.stands, MOUTH.sits, sits) - half * Math.sin(EATS.turn),
      him.z + Math.cos(turn) * ahead,
    );
    end.lerp(home, part);
    end.y += arc(part) * FLIES.up;
    const rest = Math.atan2(Math.sin(turn - from - Math.PI), Math.cos(turn - from - Math.PI));
    const landed = Math.max(0, since - FLIES.seconds);
    const wags = Math.sin(landed * WAGS.often) * Math.exp(-landed * WAGS.fades) * WAGS.far;
    put(
      end,
      MathUtils.lerp(pitch, EATS.turn, part) + wags,
      from + (FLIES.spins + rest) * smooth(part),
      MathUtils.lerp(1, EATS.size, part),
    );
    const bites = BITES.filter((second) => since > second).length;
    place.scale.multiplyScalar(1 - bites / BITES.length);
  }

  return {
    place,
    /** Says how far the tip of the slice hangs down. */
    draw(moment: Moment): number {
      const hangs = hang(moment);
      if (moment.since > 0 && moment.pizza.isHeld) fly(moment);
      place.updateMatrix();
      return hangs * (1 - smooth(moment.since / FLIES.seconds));
    },
  };
}

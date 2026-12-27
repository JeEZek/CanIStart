import { MathUtils, Object3D, Vector3 } from 'three/webgpu';
import { smooth } from '../../core/curves.ts';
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
/** He lifts it up to his mouth in so many seconds. There it is so small, and at the other seconds he takes a bite. */
const EATS = { seconds: 0.4, size: 0.42, up: 0.45 };
const BITES = [1.1, 1.6, 2.1];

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

  /** It hangs upright above his mouth and shows its cheese to the camera. */
  function eat({ him, since }: Moment) {
    const up = smooth(since / EATS.seconds);
    const bites = BITES.filter((second) => since > second).length;
    const size = MathUtils.lerp(1, EATS.size, up) * (1 - bites / BITES.length);
    end.set(him.x, him.y + 0.6 + EATS.up * up + (LONG * size) / 2, him.z + 0.1);
    put(end, -Math.PI / 2, Math.PI, size);
  }

  return {
    place,
    /** Says how far the tip of the slice hangs down. */
    draw(moment: Moment): number {
      const hangs = hang(moment);
      if (moment.since > 0 && moment.pizza.isHeld) eat(moment);
      place.updateMatrix();
      return hangs * (1 - smooth(moment.since / EATS.seconds));
    },
  };
}

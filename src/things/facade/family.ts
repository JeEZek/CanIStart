import { Color, Group, Object3D } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { MINT, RED, YELLOW } from '../../shared/colours.ts';
import { repeat } from '../../shared/many.ts';
import { FAMILY, type Facade, isRepaired, TABLE } from './logic.ts';
import { buildPerson, buildUmbrella } from './parts.ts';

const UMBRELLAS = [RED, YELLOW, MINT];
const SIZES = [1, 1, 0.8];
const HOP = { seconds: 0.45, high: 0.35 };
const CHEERS_SECONDS = 2.5;
/** An umbrella that nobody needs any more flies away. */
const FLIGHT = { up: 5.5, back: 1.5, turn: 9, seconds: 1.3 };
const LONG_AGO = -100;

interface Family {
  readonly view: Group;
  draw(facade: Facade, now: number): void;
}

/** Three people at a table under umbrellas. Everybody who gets a roof lets his umbrella go. */
export function createFamily(): Family {
  const people = repeat(buildPerson(), FAMILY.length);
  const umbrellas = repeat(buildUmbrella(), FAMILY.length);
  UMBRELLAS.forEach((colour, i) => {
    umbrellas.setColorAt(i, new Color(colour));
  });
  const view = new Group();
  view.add(people, umbrellas);
  const place = new Object3D();
  const driedAt = FAMILY.map(() => Number.POSITIVE_INFINITY);
  let wasHeld = false;
  let startledAt = LONG_AGO;

  return {
    view,
    draw(facade, now) {
      if (facade.hold && !wasHeld) startledAt = now;
      wasHeld = facade.hold !== null;
      const doesCheer = isRepaired(facade) && facade.age * STEP_SECONDS < CHEERS_SECONDS;
      FAMILY.forEach(({ x, deep }, i) => {
        if (i < facade.dry) driedAt[i] = Math.min(driedAt[i] ?? now, now);
        const dry = Math.max(0, now - (driedAt[i] ?? now));
        const size = SIZES[i] ?? 1;
        const since = doesCheer
          ? (now + i * 0.13) % HOP.seconds
          : Math.min(now - startledAt, dry > 0 ? dry : HOP.seconds);
        const y = Math.max(0, Math.sin((since / HOP.seconds) * Math.PI)) * HOP.high;
        const isHopping = since < HOP.seconds;

        place.position.set(x, isHopping ? y : 0, -deep);
        place.rotation.set(0, Math.atan2(TABLE.x - x, deep - TABLE.deep), 0);
        place.scale.setScalar(size);
        place.updateMatrix();
        people.setMatrixAt(i, place.matrix);

        const gone = Math.min(1, dry / FLIGHT.seconds);
        place.translateX(0.25 * size);
        place.position.y += size + FLIGHT.up * dry;
        place.position.z -= FLIGHT.back * dry;
        place.rotation.set(0, FLIGHT.turn * dry, 0.1 + Math.sin(now * 4 + i) * 0.06);
        place.scale.setScalar(size * Math.min(1, (1 - gone) * 3));
        place.updateMatrix();
        umbrellas.setMatrixAt(i, place.matrix);
      });
      umbrellas.visible = now - (driedAt.at(-1) ?? now) < FLIGHT.seconds;
      people.instanceMatrix.needsUpdate = true;
      umbrellas.instanceMatrix.needsUpdate = true;
    },
  };
}

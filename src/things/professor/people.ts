import type { Object3D } from 'three/webgpu';
import { arc, smooth } from '../../core/curves.ts';
import type { Model } from '../../shared/model.ts';
import { FALL_STEPS, LEAP } from './fall.ts';
import { BOOKS, FANS, PEDESTAL_HIGH, PILE_HIGH, TAPES } from './spots.ts';
import { type Cardboard, holding } from './tapeLogic.ts';

const LEAP_HIGH = 1.5;
/** On the pedestal nobody overlooks him any more. */
const GROWS = 0.5;
const HOP = { pace: 5, books: 0.14, pedestal: 0.05 };
/** The pile sways under him, every book a little more than the one below. */
const SWAY = { pace: 2.5, wide: 0.012, grows: 1.6, leans: 0.02 };
const WAVES = { pace: 9, wide: 0.32 };
/** As soon as somebody comes near the tape he waves and hops so much more. */
const HOPES = 1.2;
/** He thanks everybody, again and again. */
const BOW = { pace: 1.7, first: 1.2, deep: 0.85 };
const WORSHIP = { pace: 2, deep: 0.55 };
/** They take fright: so far they lean back, so high they jump when the cardboard jerks, and so when it hits the ground. */
const FRIGHT = { back: -0.22, jerks: 0.16, lands: 0.3, steps: 22 };
/** So quickly they turn to what they look at. */
const TURNS = 0.12;
const CHEER = { high: 0.55, low: 0.1, seconds: 2.5 };
/** As soon as the flowers have left their hands, they clap. */
const CLAPS = { waits: 0.5, later: 0.13, lifts: -0.45, pace: 15, wide: 0.26 };

/** Somebody who admires the wrong one. Above his waist he bows. */
export interface Fan {
  readonly body: Object3D;
  readonly waist: Object3D;
  readonly arms: readonly Object3D[];
}

function findFan(model: Model, name: 'fan0' | 'fan1' | 'fan2'): Fan {
  const waist = `${name}Waist` as const;
  const left = `${name}ArmL` as const;
  const right = `${name}ArmR` as const;
  const parts = model.parts([name, waist, left, right]);
  return { body: parts[name], waist: parts[waist], arms: [parts[left], parts[right]] };
}

/** The real professor on his books and the people who do not see him. */
export function createPeople(model: Model) {
  const names = ['prof', 'profWaist', 'profHead', 'profArmL', 'profArmR'] as const;
  const { prof, profWaist, profHead, profArmL, profArmR } = model.parts(names);
  const books = Object.values(model.parts(['book0', 'book1', 'book2', 'book3', 'book4']));
  const fans = (['fan0', 'fan1', 'fan2'] as const).map((name) => findFan(model, name));
  const turns = FANS.map(({ x, z }) => Math.atan2(-x, -z));

  function drawProfessor(fallen: number, cheer: number, now: number, thrill: number): void {
    const part = Math.min(1, Math.max(0, (fallen - LEAP.from) / LEAP.steps));
    const way = 1 - smooth(part);
    const wild = 1 + HOPES * thrill * way;
    const hop = Math.abs(Math.sin(now * HOP.pace)) * (part === 0 ? HOP.books * wild : HOP.pedestal);
    const high = PEDESTAL_HIGH + (PILE_HIGH - PEDESTAL_HIGH) * way + LEAP_HIGH * arc(part);
    const sway = Math.sin(now * SWAY.pace) * way;
    const swayAt = (i: number) => sway * SWAY.wide * i ** SWAY.grows;
    books.forEach((book, i) => {
      book.position.x = BOOKS.x + swayAt(i);
      book.rotation.z = -sway * SWAY.leans * i;
    });
    prof.position.set(BOOKS.x * way + swayAt(books.length), high + hop, BOOKS.z * way);
    prof.scale.setScalar(1 + GROWS * (1 - way));
    prof.rotation.set(0, Math.PI * 2 * (1 - way), Math.sin(now * HOP.pace) * 0.08 * way * wild);
    const bow = Math.max(0, Math.sin((cheer - BOW.first) * BOW.pace)) ** 2 * BOW.deep;
    profWaist.rotation.x = cheer > BOW.first ? bow : 0;
    // While he bows, his sign stays upright.
    profArmR.rotation.x = -profWaist.rotation.x;
    profArmL.rotation.z = Math.sin(now * WAVES.pace) * WAVES.wide * wild;
    profHead.rotation.z = Math.sin(now * HOP.pace + 1) * 0.1;
  }

  /** They bow, take fright when somebody pulls at the tape, and cheer when the real one has landed. */
  function drawFan(fan: Fan, i: number, card: Cardboard, cheer: number, now: number): void {
    const { x, z } = FANS[i] ?? BOOKS;
    const hop = Math.abs(Math.sin(now * 8 + i));
    const joy = Math.max(CHEER.low, CHEER.high * (1 - cheer / CHEER.seconds));
    const landed = Math.min(1, Math.max(0, (card.fallen - FALL_STEPS) / FRIGHT.steps));
    const starts =
      card.fallen > 0 ? FRIGHT.lands * arc(landed) : FRIGHT.jerks * Math.abs(card.lean.speed);
    fan.body.position.set(x, cheer > 0 ? hop * joy : starts, z);
    fan.body.rotation.y = turns[i] ?? 0;
    const worships = Math.max(0, Math.sin(now * WORSHIP.pace + i * 2)) * WORSHIP.deep;
    const fright = holding(card) < TAPES.length ? 1 : card.thrill;
    fan.waist.rotation.x = cheer > 0 ? 0 : worships + (FRIGHT.back - worships) * fright;
    const claps = smooth((cheer - CLAPS.waits - i * CLAPS.later) / 0.3);
    fan.arms.forEach((arm, side) => {
      const apart = (1 + Math.sin(now * CLAPS.pace + i)) * CLAPS.wide;
      arm.rotation.set(claps * CLAPS.lifts, claps * apart * (side ? -1 : 1), 0);
    });
  }

  return {
    fans,
    /** They look at the famous one, at the hands that pull at him, and in the end at the real one. */
    step({ strips, chosen, pull, fallen }: Cardboard) {
      const hands = pull > 0 ? strips[chosen]?.end : undefined;
      const goal = fallen > 0 ? prof.position : hands;
      FANS.forEach(({ x, z }, i) => {
        const turn = turns[i] ?? 0;
        const way = Math.atan2((goal?.x ?? 0) - x, (goal?.z ?? 0) - z) - turn;
        turns[i] = turn + Math.atan2(Math.sin(way), Math.cos(way)) * TURNS;
      });
    },
    /** `fallen`: for how many steps the famous one has been falling, `cheer`: seconds since the repair. */
    draw(card: Cardboard, fallen: number, cheer: number, now: number) {
      drawProfessor(fallen, cheer, now, card.thrill);
      fans.forEach((fan, i) => {
        drawFan(fan, i, card, cheer, now);
      });
    },
  };
}

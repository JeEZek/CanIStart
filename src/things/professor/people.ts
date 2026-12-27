import type { Object3D } from 'three/webgpu';
import { arc, smooth } from '../../core/curves.ts';
import type { Model } from '../../shared/model.ts';
import { LEAP } from './fall.ts';
import { type Cardboard, holding } from './logic.ts';
import { BOOKS, FANS, PEDESTAL_HIGH, PILE_HIGH, TAPES } from './spots.ts';

const LEAP_HIGH = 1.5;
/** On the pedestal nobody overlooks him any more. */
const GROWS = 0.5;
const HOP = { pace: 5, books: 0.14, pedestal: 0.05 };
/** The pile sways under him, every book a little more than the one below. */
const SWAY = { pace: 2.5, wide: 0.012, grows: 1.6, leans: 0.02 };
const WAVES = { pace: 9, wide: 0.32 };
/** He thanks everybody, again and again. */
const BOW = { pace: 1.7, first: 1.2, deep: 0.85 };
const WORSHIP = { pace: 2, deep: 0.55, starts: -0.22 };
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

  function drawProfessor(fallen: number, cheer: number, now: number): void {
    const part = Math.min(1, Math.max(0, (fallen - LEAP.from) / LEAP.steps));
    const way = 1 - smooth(part);
    const hop = Math.abs(Math.sin(now * HOP.pace)) * (part === 0 ? HOP.books : HOP.pedestal);
    const high = PEDESTAL_HIGH + (PILE_HIGH - PEDESTAL_HIGH) * way + LEAP_HIGH * arc(part);
    const sway = Math.sin(now * SWAY.pace) * way;
    const swayAt = (i: number) => sway * SWAY.wide * i ** SWAY.grows;
    books.forEach((book, i) => {
      book.position.x = BOOKS.x + swayAt(i);
      book.rotation.z = -sway * SWAY.leans * i;
    });
    prof.position.set(BOOKS.x * way + swayAt(books.length), high + hop, BOOKS.z * way);
    prof.scale.setScalar(1 + GROWS * (1 - way));
    prof.rotation.set(0, Math.PI * 2 * (1 - way), Math.sin(now * HOP.pace) * 0.08 * way);
    const bow = Math.max(0, Math.sin((cheer - BOW.first) * BOW.pace)) ** 2 * BOW.deep;
    profWaist.rotation.x = cheer > BOW.first ? bow : 0;
    // While he bows, his sign stays upright.
    profArmR.rotation.x = -profWaist.rotation.x;
    profArmL.rotation.z = Math.sin(now * WAVES.pace) * WAVES.wide;
    profHead.rotation.z = Math.sin(now * HOP.pace + 1) * 0.1;
  }

  /** They bow, start when the cardboard rocks, look after the real one and cheer when he lands. */
  function drawFan(fan: Fan, i: number, card: Cardboard, cheer: number, now: number): void {
    const { x, z } = FANS[i] ?? BOOKS;
    const hop = Math.abs(Math.sin(now * 8 + i));
    const joy = Math.max(CHEER.low, CHEER.high * (1 - cheer / CHEER.seconds));
    const high = cheer > 0 ? hop * joy : Math.min(0.4, Math.abs(card.lean.at) * 1.6);
    const goal = prof.position;
    const turn = card.fallen > 0 ? Math.atan2(goal.x - x, goal.z - z) : Math.atan2(-x, -z);
    fan.body.position.set(x, high, z);
    fan.body.rotation.y = turn;
    const worships = Math.max(0, Math.sin(now * WORSHIP.pace + i * 2)) * WORSHIP.deep;
    const isWhole = holding(card) === TAPES.length;
    fan.waist.rotation.x = isWhole ? worships : cheer > 0 ? 0 : WORSHIP.starts;
    const claps = smooth((cheer - CLAPS.waits - i * CLAPS.later) / 0.3);
    fan.arms.forEach((arm, side) => {
      const apart = (1 + Math.sin(now * CLAPS.pace + i)) * CLAPS.wide;
      arm.rotation.set(claps * CLAPS.lifts, claps * apart * (side ? -1 : 1), 0);
    });
  }

  return {
    fans,
    /** `fallen`: for how many steps the famous one has been falling, `cheer`: seconds since the repair. */
    draw(card: Cardboard, fallen: number, cheer: number, now: number) {
      drawProfessor(fallen, cheer, now);
      fans.forEach((fan, i) => {
        drawFan(fan, i, card, cheer, now);
      });
    },
  };
}

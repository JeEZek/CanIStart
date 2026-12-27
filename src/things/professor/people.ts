import { type InstancedMesh, Object3D } from 'three/webgpu';
import { arc, smooth } from '../../core/curves.ts';
import type { Model } from '../../shared/model.ts';
import { type Cardboard, FALL_STEPS, LEAP } from './logic.ts';
import { buildFlowers } from './parts.ts';
import { BOOKS, beside, FANS, PEDESTAL_HIGH, PILE_HIGH } from './spots.ts';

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
/** Flowers that already lie before the pedestal: along it and in front of it. */
const LAID = [
  [-1.35, 1.25],
  [-0.95, 1.6],
  [0.95, 1.1],
  [1.25, 1.55],
  [1.65, 1.05],
] as const;
/** Where the flowers stand on the pedestal in the end. The middle belongs to the professor. */
const VASES = [-1.5, -1.15, -0.8, -0.5, 0.5, 0.8, 1.15, 1.5].map((across) => beside(across, 0.3));
const FLOWER = { waits: 0.13, seconds: 0.6, high: 1.5 };
const CHEER = { high: 0.55, low: 0.1, seconds: 2.5 };
/** As soon as the flowers have left their hands, they clap. */
const CLAPS = { waits: 0.5, later: 0.13, lifts: -0.45, pace: 15, wide: 0.26 };

/** Somebody who admires the wrong one. Above his waist he bows. */
interface Fan {
  readonly body: Object3D;
  readonly waist: Object3D;
  readonly arms: readonly Object3D[];
}

interface People {
  /** The flowers. Everybody else is a part of the model. */
  readonly view: InstancedMesh;
  /** `fallen`: for how many steps the famous one has been falling, `cheer`: seconds since the repair. */
  draw(card: Cardboard, fallen: number, cheer: number, now: number): void;
}

function findFan(model: Model, name: 'fan0' | 'fan1' | 'fan2'): Fan {
  const waist = `${name}Waist` as const;
  const left = `${name}ArmL` as const;
  const right = `${name}ArmR` as const;
  const parts = model.parts([name, waist, left, right]);
  return { body: parts[name], waist: parts[waist], arms: [parts[left], parts[right]] };
}

/** The real professor on his books, the people who do not see him, and their flowers. */
export function createPeople(model: Model): People {
  const names = ['prof', 'profWaist', 'profHead', 'profArmL', 'profArmR'] as const;
  const { prof, profWaist, profHead, profArmL, profArmR } = model.parts(names);
  const books = Object.values(model.parts(['book0', 'book1', 'book2', 'book3', 'book4']));
  const fans = (['fan0', 'fan1', 'fan2'] as const).map((name) => findFan(model, name));
  const flowers = buildFlowers(FANS.length + LAID.length);
  const place = new Object3D();
  place.rotation.order = 'YXZ';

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
    const high = cheer > 0 ? hop * joy : Math.min(0.4, Math.abs(card.lean) * 1.6);
    const goal = prof.position;
    const turn = card.fallen > 0 ? Math.atan2(goal.x - x, goal.z - z) : Math.atan2(-x, -z);
    fan.body.position.set(x, high, z);
    fan.body.rotation.y = turn;
    const worships = Math.max(0, Math.sin(now * WORSHIP.pace + i * 2)) * WORSHIP.deep;
    fan.waist.rotation.x = card.cracks === 0 ? worships : cheer > 0 ? 0 : WORSHIP.starts;
    const claps = smooth((cheer - CLAPS.waits - i * CLAPS.later) / 0.3);
    fan.arms.forEach((arm, side) => {
      const apart = (1 + Math.sin(now * CLAPS.pace + i)) * CLAPS.wide;
      arm.rotation.set(claps * CLAPS.lifts, claps * apart * (side ? -1 : 1), 0);
    });
  }

  function drawFlower(i: number, cheer: number, landed: number, now: number): void {
    const fan = FANS[i];
    const [across, before] = LAID[i - FANS.length] ?? [0, 0];
    const home = fan ?? beside(across, before);
    // The first ones are held before the chest, the others lie on the ground.
    const reach = fan ? 1 - 0.42 / Math.hypot(home.x, home.z) : 1;
    const vase = VASES[i] ?? home;
    const part = Math.min(1, Math.max(0, (cheer - i * FLOWER.waits) / FLOWER.seconds));
    const way = smooth(part);
    const shaken = fan ? 0 : 0.35 * arc(Math.min(1, landed));
    const low = fan ? 0.42 : 0;
    place.position.set(
      home.x * reach + (vase.x - home.x * reach) * way,
      low + shaken + (PEDESTAL_HIGH - low) * way + FLOWER.high * arc(part),
      home.z * reach + (vase.z - home.z * reach) * way,
    );
    const lies = fan ? 0 : -0.7 * (1 - way);
    place.rotation.set(lies, 0, Math.sin(now * 3 + i) * 0.12 + Math.PI * 2 * way);
    place.updateMatrix();
    flowers.setMatrixAt(i, place.matrix);
    flowers.instanceMatrix.needsUpdate = true;
  }

  return {
    view: flowers,
    draw(card, fallen, cheer, now) {
      const landed = Math.max(0, fallen - FALL_STEPS) / 20;
      drawProfessor(fallen, cheer, now);
      fans.forEach((fan, i) => {
        drawFan(fan, i, card, cheer, now);
      });
      for (let i = 0; i < FANS.length + LAID.length; i++) drawFlower(i, cheer, landed, now);
    },
  };
}

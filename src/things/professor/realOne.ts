import { type Object3D, Quaternion, Vector3 } from 'three/webgpu';
import { arc, smooth } from '../../core/curves.ts';
import type { Model } from '../../shared/model.ts';
import { BOOKS, beside, PEDESTAL_HIGH, PILE_HIGH } from './places.ts';
import { LEAP } from './wayDown.ts';

const LEAP_HIGH = 1.5;
/** On the pedestal nobody overlooks him any more. */
const GROWS = 0.5;
const HOP = { pace: 5, books: 0.14, pedestal: 0.05 };
/** The pile sways under him, every book a little more than the one below. */
const SWAY = { pace: 2.5, wide: 0.012, grows: 1.6, leans: 0.02 };
const WAVES = { pace: 9, wide: 0.32 };
/** As soon as somebody takes the rope or comes near the pedestal he waves and hops so much more. */
const HOPES = 1.2;
/** Again and again he bows to whoever has helped him. */
const BOW = { pace: 1.7, first: 2.2, deep: 0.85 };
/** He puts his sign down beside him, and then he has both hands free to clap. In seconds after he has landed. */
const PUTS = { from: 0.15, seconds: 0.35 };
const STANDS = { ...beside(-1.68, 0.08), y: PEDESTAL_HIGH + 0.9, turn: 0.12, size: 1.25 };
const CLAPS = { from: 0.45, seconds: 0.2, pace: 17, apart: 0.42, ahead: 0.95, high: 0.1 };
/** In the file both arms are up, they look this way from his shoulders. */
const ARMS = { left: new Vector3(0.66, 0.69, 0.27), right: new Vector3(-0.09, 0.99, 0.08) };

/** The real professor. Nobody sees him on his pile of books, until he stands where the famous one has stood. */
export function createRealOne(model: Model, view: Object3D) {
  const { prof, profWaist, profHead, profArmL, profArmR, sign } = model.parts([
    'prof',
    'profWaist',
    'profHead',
    'profArmL',
    'profArmR',
    'sign',
  ]);
  const books = Object.values(model.parts(['book0', 'book1', 'book2', 'book3', 'book4']));
  const arms = [
    { arm: profArmL, up: ARMS.left.clone().normalize(), side: 1 },
    { arm: profArmR, up: ARMS.right.clone().normalize(), side: -1 },
  ];
  const way = new Vector3();
  const claps = new Quaternion();
  const from = { place: new Vector3(), turn: new Quaternion(), size: 1 };
  const stands = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), STANDS.turn);
  let isHis = true;

  /** The sign leaves his hand and stands beside him. */
  function putDown(seconds: number): void {
    const part = smooth((seconds - PUTS.from) / PUTS.seconds);
    if (part <= 0) return;
    if (isHis) {
      isHis = false;
      prof.updateWorldMatrix(true, true);
      view.attach(sign);
      from.place.copy(sign.position);
      from.turn.copy(sign.quaternion);
      from.size = sign.scale.x;
    }
    sign.position.lerpVectors(from.place, way.set(STANDS.x, STANDS.y, STANDS.z), part);
    sign.quaternion.slerpQuaternions(from.turn, stands, part);
    sign.scale.setScalar(from.size + (STANDS.size - from.size) * part);
  }

  function clap(seconds: number, now: number): void {
    const part = smooth((seconds - CLAPS.from) / CLAPS.seconds);
    if (part <= 0) return;
    const apart = CLAPS.apart * (0.5 + 0.5 * Math.sin(now * CLAPS.pace)) - 0.28;
    for (const { arm, up, side } of arms) {
      way.set(side * apart, CLAPS.high, CLAPS.ahead).normalize();
      arm.quaternion.slerp(claps.setFromUnitVectors(up, way), part);
    }
  }

  return {
    /** `fallen`: for how many steps the famous one has been falling, `cheer`: seconds since the repair. */
    draw(fallen: number, cheer: number, now: number, thrill: number) {
      const part = Math.min(1, Math.max(0, (fallen - LEAP.from) / LEAP.steps));
      const back = 1 - smooth(part);
      const wild = 1 + HOPES * thrill * back;
      const hop = Math.abs(Math.sin(now * HOP.pace));
      const hops = hop * (part === 0 ? HOP.books * wild : HOP.pedestal);
      const high = PEDESTAL_HIGH + (PILE_HIGH - PEDESTAL_HIGH) * back + LEAP_HIGH * arc(part);
      const sway = Math.sin(now * SWAY.pace) * back;
      const swayAt = (i: number) => sway * SWAY.wide * i ** SWAY.grows;
      books.forEach((book, i) => {
        book.position.x = BOOKS.x + swayAt(i);
        book.rotation.z = -sway * SWAY.leans * i;
      });
      prof.position.set(BOOKS.x * back + swayAt(books.length), high + hops, BOOKS.z * back);
      prof.scale.setScalar(1 + GROWS * (1 - back));
      prof.rotation.set(0, Math.PI * 2 * (1 - back), Math.sin(now * HOP.pace) * 0.08 * back * wild);
      const bow = Math.max(0, Math.sin((cheer - BOW.first) * BOW.pace)) ** 2 * BOW.deep;
      profWaist.rotation.x = cheer > BOW.first ? bow : 0;
      profArmL.rotation.set(0, 0, Math.sin(now * WAVES.pace) * WAVES.wide * wild);
      profArmR.rotation.set(0, 0, 0);
      profHead.rotation.z = Math.sin(now * HOP.pace + 1) * 0.1;
      putDown(cheer);
      clap(cheer, now);
    },
  };
}

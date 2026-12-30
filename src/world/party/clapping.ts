import { type Object3D, Vector3, type Vector3Like } from 'three/webgpu';
import { arc, smooth } from '../../core/curves.ts';
import type { Land } from '../../core/walk.ts';
import type { Models } from '../../shared/model.ts';
import type { Point } from '../map.ts';
import { type Actor, gather } from './cast.ts';
import { GUESTS, type Guest } from './guests.ts';
import { freePlaces } from './places.ts';

const { PI, abs, atan2, cos, exp, hypot, max, min, sin } = Math;

/** They run to him, everybody a little later than the one before. In seconds. */
const RUNS = { later: 0.05, seconds: 0.85, hops: 0.17, pace: 15, leans: 0.2 };
/** Whoever lives farther away comes from the edge of the picture. */
const COMES_FROM = 9;
/** Both hands meet above the head, so that one sees it from far away. */
const CLAPS = { pace: 19, wide: 0.62, closed: -0.12, high: 0.92 };
const JUMPS = { pace: 7.5, high: 0.16 };
const NOBODY = 0.00001;

interface Clapper {
  readonly guest: Guest;
  readonly actor: Actor;
  /** The same person at the broken thing where he belongs. Nobody may see both of them. */
  readonly home: Object3D;
  readonly from: Vector3;
  /** Where he stands, seen from the visitor. Nobody comes without a place. */
  place: Point | null;
}

/** Everybody who lives near comes running and claps. */
export function createClappers(models: Models, land: Land) {
  const { view, actors } = gather(models, GUESTS);
  view.visible = false;
  const all = actors.flatMap((actor, i): Clapper[] => {
    const guest = GUESTS[i];
    const home = guest && models[guest.model].parts([guest.bone])[guest.bone];
    return home ? [{ guest, actor, home, from: new Vector3(), place: null }] : [];
  });
  const middle = new Vector3();
  let last = 0;

  function clap({ guest: { low, up }, actor }: Clapper, now: number, i: number, part: number) {
    const open = CLAPS.closed + CLAPS.wide * (0.5 + 0.5 * sin(now * CLAPS.pace + i * 1.9));
    const raised = CLAPS.high * part;
    const forward = low[0] + (up[0] - low[0]) * raised;
    const out = low[1] + (up[1] - low[1]) * raised + open * part;
    actor.joint('ArmL')?.rotation.set(forward, 0, out);
    actor.joint('ArmR')?.rotation.set(forward, 0, -out);
  }

  return {
    view,
    /** The last thing is repaired, and he stands here. */
    begin(him: Vector3Like): void {
      middle.copy(him);
      const places = freePlaces(him, land);
      const away = ({ from }: Clapper) => hypot(from.x - him.x, from.z - him.z);
      for (const one of all) one.home.getWorldPosition(one.from);
      // The neighbours take the best places.
      [...all]
        .sort((one, other) => away(one) - away(other))
        .forEach((one, i) => {
          one.place = places[i] ?? null;
          one.actor.body.scale.setScalar(one.place ? 1 : NOBODY);
          if (away(one) > COMES_FROM) one.from.sub(him).setY(0).setLength(COMES_FROM).add(him);
        });
      view.visible = true;
    },
    end(): void {
      view.visible = false;
      for (const { home } of all) home.scale.setScalar(1);
    },
    /** `since` is how many seconds ago it has begun. */
    draw(now: number, since: number, him: Vector3): void {
      // When he runs away they come after him.
      middle.lerp(him, 1 - exp(-6 * min(0.1, max(0, now - last))));
      last = now;
      all.forEach((one, i) => {
        const { actor, home, from, place, guest } = one;
        if (!place) return;
        home.scale.setScalar(NOBODY);
        const part = smooth((since - i * RUNS.later) / RUNS.seconds);
        const [toX, toZ] = [middle.x + place.x, middle.z + place.z];
        const x = from.x + (toX - from.x) * part;
        const z = from.z + (toZ - from.z) * part;
        const ground = land.heightAt(x, z);
        const isLevel = abs(ground - him.y) < 1;
        const runs = abs(sin(now * RUNS.pace + i)) * RUNS.hops * (1 - part);
        const jumps = arc(((now * JUMPS.pace) / PI + i * 0.37) % 1) * JUMPS.high * part;
        actor.body.position.set(x, (isLevel ? ground : him.y) + runs + jumps, z);
        // First he looks where he runs, and then at him.
        const way = atan2(toX - from.x, toZ - from.z);
        const turns = atan2(-place.x, -place.z) - way;
        const turned = atan2(sin(turns), cos(turns)) * smooth((part - 0.7) / 0.3);
        const leans = guest.leans + RUNS.leans * arc(part);
        actor.body.rotation.set(leans, way + turned, 0.05 * sin(now * 5 + i));
        clap(one, now, i, smooth((part - 0.55) / 0.35));
        actor.joint('Head')?.rotation.set(-0.12, 0, 0.08 * sin(now * 6 + i));
      });
    },
  };
}

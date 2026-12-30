import { type Camera, Group, type Object3D, Vector3 } from 'three/webgpu';
import { FLOOR, HALF, WALL_TOP } from '../map.ts';
import { loadAtlas } from './atlas.ts';
import { type Card, createCards } from './cards.ts';
import { SECOND, startOf } from './copied.ts';
import { WORLDS } from './pictures/list.ts';
import { createShade } from './shade.ts';

/** One storey of worlds is so high. */
const STOREY = WALL_TOP - FLOOR + 0.6;
/** The robot needs so long for the second 99. */
const MORE = { from: 0.1, long: 1.6, uneven: 0.1, crooked: 0.24 };
/** Only beside the first two there is still room on the floor. */
const BESIDE = { aside: 118, back: 26 };

const files = import.meta.glob<string>('./pictures/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});
const urls = Object.entries(files).map(
  ([path, url]) => [path.replace(/^.*\/|\.webp$/g, ''), url] as const,
);

/** What the arrow copies. */
const first = WORLDS.map(
  ([picture, x, z, wide, high], i): Card => ({
    at: new Vector3(x, FLOOR, z),
    wide,
    high,
    picture,
    start: startOf(i),
    tilt: 0,
  }),
);
const fromAfar = first.filter(({ picture }) => !picture.includes('near'));

/** 99 more. There is no room on the floor any more, so each of them lies on the walls of two others. */
const second = first.map((below, i): Card => {
  const { x, z } = below.at;
  const one = fromAfar[(i * 5 + 3) % fromAfar.length] ?? below;
  const roll = Math.sin(i * 12.9898) * 43758.5453;
  const chance = roll - Math.floor(roll);
  const at =
    z > 0
      ? new Vector3(x + Math.sign(x) * BESIDE.aside, FLOOR, z - BESIDE.back)
      : new Vector3(x + HALF + 10, FLOOR + STOREY, z - 6);
  const comes = MORE.long * (i / first.length) ** 0.75 + chance * MORE.uneven;
  const tilt = (chance - 0.5) * MORE.crooked;
  return { ...one, at, start: SECOND + MORE.from + comes, tilt };
});

interface Worlds {
  readonly view: Object3D;
  /** Gets the pictures. If they do not arrive nobody sees the worlds, and one can ask for them again. */
  load(): Promise<void>;
  /** `now` is how many seconds ago the camera has left the visitor, and from `SECOND` on there are 99 more. */
  draw(now: number, camera: Camera): void;
}

/** The 99 other worlds, and 99 more: flat cards with pictures of them. In the middle there is only the shade of ours. */
export function createWorlds(isCalm: boolean): Worlds {
  const cards = createCards(first.length + second.length, isCalm);
  const view = new Group().add(cards.view, createShade());
  let isAsked = false;
  return {
    view,
    async load() {
      if (isAsked) return;
      isAsked = true;
      try {
        const atlas = await loadAtlas(urls);
        // Whatever is farther away is drawn first.
        cards.lay(
          [...first, ...second].sort((one, other) => one.at.z - other.at.z),
          atlas,
        );
      } catch (error) {
        isAsked = false;
        throw error;
      }
    },
    draw: cards.draw,
  };
}

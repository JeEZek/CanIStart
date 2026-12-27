import { Group, Object3D } from 'three/webgpu';
import { arc } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { buildBlocks } from '../../shared/blocks.ts';
import { createNote, createSign } from '../../shared/board.ts';
import { BLUE, INK, LIGHT_GREY, ORANGE, STEEL, WHITE } from '../../shared/colours.ts';
import { createChanging, repeat } from '../../shared/many.ts';
import { FISH, type Fish, isRepaired, LEAP_STEPS, type Shoal } from './logic.ts';
import { NOTE, SIGN, SIGN_SMALL } from './texts.ts';

const LEAP_HEIGHT = 2.7;
const NOTE_SIZE = 1.9;
const DROPS = 7;
const SPLASH = { seconds: 0.6, up: 3.6, out: 1.7, gravity: 13 };

const createFillet = () =>
  buildBlocks([
    { size: [0.5, 0.24, 0.8], at: [0, 0, 0], colour: ORANGE },
    { size: [0.34, 0.2, 0.2], at: [0, 0, -0.48], colour: ORANGE },
    ...[-0.25, 0, 0.25].flatMap((z) =>
      [-1, 1].map((side) => ({
        size: [0.3, 0.26, 0.06] as const,
        at: [side * 0.12, 0, z] as const,
        colour: WHITE,
        turn: [0, side * 0.5, 0] as const,
      })),
    ),
  ]);

const createFish = () =>
  buildBlocks([
    { size: [0.3, 0.38, 0.72], at: [0, -0.05, 0], colour: STEEL },
    { size: [0.31, 0.14, 0.6], at: [0, -0.08, 0.02], colour: LIGHT_GREY },
    { size: [0.24, 0.26, 0.22], at: [0, 0, 0.44], colour: STEEL },
    { size: [0.08, 0.2, 0.26], at: [0, 0.3, -0.02], colour: BLUE },
    { size: [0.1, 0.2, 0.2], at: [0, 0.03, -0.42], colour: STEEL },
    { size: [0.08, 0.52, 0.2], at: [0, -0.1, -0.58], colour: BLUE },
    { size: [0.34, 0.12, 0.12], at: [0, 0.12, 0.36], colour: WHITE },
    { size: [0.36, 0.07, 0.07], at: [0, 0.15, 0.38], colour: INK },
  ]);

function move(body: Object3D, before: Fish, now: Fish, i: number, share: number) {
  const time = now.angle * (now.isAlive ? 14 : 22) + i;
  const x = before.x + (now.x - before.x) * share;
  const z = before.z + (now.z - before.z) * share;
  if (now.leap === null) {
    body.position.set(x, -0.04 + Math.sin(time * 0.6) * 0.05, z);
    body.rotation.set(0, now.turn + Math.sin(time * 2) * 0.32, Math.sin(time) * 0.12);
    body.scale.setScalar(1);
    return;
  }
  const part = Math.min(1, (now.leap + share) / LEAP_STEPS);
  body.position.set(x, LEAP_HEIGHT * arc(part), z);
  // The nose goes up first, then one somersault, and it dives in with the nose down.
  body.rotation.set(-1.1 + part * (2.2 + Math.PI * 2), now.turn, 0);
  // It is largest in the middle, where the fillet becomes a fish.
  body.scale.setScalar(1 + 0.5 * Math.sin(part * Math.PI) ** 4);
}

interface SalmonView {
  readonly view: Group;
  draw(before: Shoal, now: Shoal, steps: number, share: number): void;
}

/** Six fillets that turn into fish, the drops, the sign and the note. */
export function createSalmonView(): SalmonView {
  const shoal = createChanging(createFillet(), createFish(), FISH);
  const body = new Object3D();
  body.rotation.order = 'YXZ';
  const drop = buildBlocks([{ size: [0.15, 0.15, 0.15], at: [0, 0, 0], colour: WHITE }]);
  const drops = repeat(drop, FISH * DROPS);
  // Nobody sees the shadow of a drop.
  drops.castShadow = false;
  drops.receiveShadow = false;
  const sign = createSign(SIGN, SIGN_SMALL);
  sign.position.set(1.25, -0.3, -4.7);
  const note = createNote(NOTE, NOTE_SIZE);
  note.view.position.set(-1.2, 1.7, -1.5);
  const view = new Group();
  view.add(shoal.view, drops, sign, note.view);

  const one = new Object3D();
  function splash({ x, z, leap, landed }: Fish, i: number, share: number) {
    const time = ((leap ?? landed) + share) * STEP_SECONDS;
    const size = time < SPLASH.seconds ? 1.2 - time / SPLASH.seconds : 0;
    for (let k = 0; k < DROPS; k++) {
      const angle = (k / DROPS) * Math.PI * 2 + i;
      const out = size ? 0.2 + SPLASH.out * time : 0;
      const up = SPLASH.up * (k % 2 ? 1 : 0.7);
      const high = size ? up * time - (SPLASH.gravity * time * time) / 2 : 0;
      one.position.set(x + Math.sin(angle) * out, high, z + Math.cos(angle) * out);
      one.scale.setScalar(size);
      one.updateMatrix();
      drops.setMatrixAt(i * DROPS + k, one.matrix);
    }
  }

  return {
    view,
    draw(before, now, steps, share) {
      now.fish.forEach((fish, i) => {
        move(body, before.fish[i] ?? fish, fish, i, share);
        shoal.show(i, body, fish.isAlive);
        splash(fish, i, share);
      });
      drops.instanceMatrix.needsUpdate = true;
      note.draw(isRepaired(now), (steps + share) * STEP_SECONDS);
    },
  };
}

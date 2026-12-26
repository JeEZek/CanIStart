import { Group, Object3D } from 'three/webgpu';
import { arc } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import { buildBlocks } from '../../shared/blocks.ts';
import { createNote, createSign } from '../../shared/board.ts';
import { BLUE, INK, LIGHT_GREY, ORANGE, STEEL, WHITE } from '../../shared/colours.ts';
import { createChanging } from '../../shared/many.ts';
import { FISH, type Fish, isRepaired, LEAP_STEPS, type Shoal } from './logic.ts';
import { createSplashes } from './splash.ts';
import { NOTE, SIGN, SIGN_SMALL } from './texts.ts';

const LEAP_HEIGHT = 2.7;
const NOTE_SIZE = 1.9;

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
  const splashes = createSplashes();
  const sign = createSign(SIGN, SIGN_SMALL);
  sign.position.set(1.25, -0.3, -4.7);
  const note = createNote(NOTE, NOTE_SIZE);
  note.view.position.set(-1.2, 1.7, -1.5);
  const view = new Group();
  view.add(shoal.view, splashes.view, sign, note.view);

  return {
    view,
    draw(before, now, steps, share) {
      now.fish.forEach((fish, i) => {
        move(body, before.fish[i] ?? fish, fish, i, share);
        shoal.show(i, body, fish.isAlive);
      });
      splashes.draw(now, share);
      note.draw(isRepaired(now), (steps + share) * STEP_SECONDS);
    },
  };
}

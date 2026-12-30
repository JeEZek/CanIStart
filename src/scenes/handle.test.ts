import { PerspectiveCamera } from 'three/webgpu';
import { expect, test, vi } from 'vitest';
import type { Act } from '../core/act.ts';
import { EMPTY_HANDS, type Grip } from '../core/grab.ts';
import { NO_WISH } from '../core/input.ts';
import { STILL } from '../core/walk.ts';
import type { Grabbing } from './grabbing.ts';
import { createHandle } from './handle.ts';
import { HOLD } from './texts.ts';

const middle = { x: 0, y: 0, z: 0 };
const GRIP: Grip = { at: middle, root: middle, free: 1, most: 2 };
const CLIMBS: Act = { deed: 'climbs', walker: STILL, part: 0 };

/** Somebody stands beside something orange. Says what the bubble tells him then, null while it is closed. */
function hear(act: Act | null, hint?: string): string | null {
  const parts: { textContent: string; isShown: boolean }[] = [];
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  vi.stubGlobal('document', {
    body: { append: () => {} },
    createElement: () => {
      const part = { textContent: '', isShown: false, append: () => {} };
      parts.push(part);
      const toggle = (_: string, isShown: boolean) => Object.assign(part, { isShown });
      return Object.assign(part, { classList: { toggle } });
    },
  });
  const canvas = { clientWidth: 100, clientHeight: 100 } as HTMLElement;
  const handle = createHandle(new PerspectiveCamera(), canvas);
  const hands: Grabbing = {
    grasp: EMPTY_HANDS,
    held: null,
    grip: hint ? { ...GRIP, hint } : GRIP,
    step: (walker) => walker,
    letGo: () => {},
  };
  handle.step(hands, STILL, NO_WISH, act);
  const [, text, bubble] = parts;
  expect(handle.isSpeaking).toBe(bubble?.isShown);
  return bubble?.isShown ? (text?.textContent ?? null) : null;
}

test('beside something orange it says what space does there', () => {
  expect(hear(null)).toBe(HOLD);
  expect(hear(null, 'Hop on')).toBe('Hop on');
});

test('while he climbs or something takes him along, only that may speak', () => {
  expect(hear(CLIMBS, 'Hop on')).toBeNull();
  expect(hear({ ...CLIMBS, hint: 'Let go' }, 'Hop on')).toBe('Let go');
});

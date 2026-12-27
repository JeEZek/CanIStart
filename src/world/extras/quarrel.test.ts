import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { STILL, type Walker } from '../../core/walk.ts';
import type { Extra } from './contract.ts';
import { createQuarrel } from './quarrel.ts';

/** Boards draw their words on a canvas. Here nobody reads them. */
beforeEach(() => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const at = (z: number, rise = 0): Walker => ({ ...STILL, z, rise });

/** Who talks after so many steps: the crab, the python, both or nobody. */
function listen(extra: Extra, visitor: Walker, steps: number): string[] {
  const heard: string[] = [];
  const isOpen = (name: string) => extra.view.getObjectByName(name)?.visible === true;
  for (let i = 0; i < steps; i++) {
    extra.step?.(visitor);
    extra.draw?.(0);
    const now = ['Rust!', 'Python!'].filter(isOpen).join(' ');
    if (now !== heard.at(-1)) heard.push(now);
  }
  return heard;
}

test('nobody quarrels while nobody is there', () => {
  expect(listen(createQuarrel(), at(20), 1000)).toEqual(['']);
});

test('they shout in turn when somebody comes, the crab begins', () => {
  const heard = listen(createQuarrel(), at(6), 300).filter((words) => !words.includes(' '));
  expect(heard.slice(0, 4)).toEqual(['', 'Rust!', 'Python!', 'Rust!']);
});

test('they fall silent when he stands between them, and both shout when he jumps', () => {
  const quarrel = createQuarrel();
  listen(quarrel, at(6), 200);
  expect(listen(quarrel, at(1), 400).at(-1)).toBe('');
  listen(quarrel, at(1, 5), 1);
  expect(listen(quarrel, at(1), 200)).toEqual(['Rust! Python!', '']);
});

test('the python hides again when he leaves', () => {
  const quarrel = createQuarrel();
  // Only the python is a chain of equal boxes.
  const python = () => quarrel.view.getObjectByProperty('isInstancedMesh', true)?.parent;
  listen(quarrel, at(6), 100);
  expect(python()?.visible).toBe(true);
  listen(quarrel, at(20), 100);
  expect(python()?.visible).toBe(false);
});

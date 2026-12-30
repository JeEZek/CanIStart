import { afterEach, expect, test, vi } from 'vitest';
import { createRecord } from './record.ts';
import type { Chapter } from './story.ts';

const ALL = { done: 8, all: 8 };

afterEach(() => vi.unstubAllGlobals());

function remember(best: string | null = null) {
  const storage = { getItem: vi.fn(() => best), setItem: vi.fn() };
  vi.stubGlobal('localStorage', storage);
  return storage;
}

function play(seconds: number, chapter: Chapter = 'runs') {
  const record = createRecord();
  for (let steps = 0; steps < seconds * 60; steps++) record.step({ chapter, steps });
  return record;
}

test('his card says how long he has searched, and only that time counts', () => {
  const { setItem } = remember();
  const record = play(372);
  for (let steps = 0; steps < 600; steps++) record.step({ chapter: 'asks again', steps });
  expect(record.seconds).toBe(372);
  expect(record.finish(ALL)).toEqual({
    title: 'Checked by you.',
    count: '8 of 8',
    ticks: 8,
    time: '6 min 12 s',
    best: null,
  });
  expect(setItem).toHaveBeenCalledWith(expect.any(String), '372');
});

test('the second time he hears how fast he has been', () => {
  const { setItem } = remember('100');
  expect(play(372).finish(ALL).best).toBe('Your best: 1 min 40 s');
  expect(play(59).finish(ALL)).toMatchObject({ time: '59 s', best: 'Your best: 59 s' });
  expect(setItem).toHaveBeenLastCalledWith(expect.any(String), '59');
});

test('whoever was helped has no time', () => {
  const record = play(100);
  record.step({ chapter: 'helps', steps: 0 });
  record.step({ chapter: 'returns', steps: 0 });
  expect(record.seconds).toBeNull();
});

test('a browser that remembers nothing does not break the end', () => {
  const refuse = () => {
    throw new Error('no storage');
  };
  vi.stubGlobal('localStorage', { getItem: refuse, setItem: refuse });
  expect(play(20).finish(ALL)).toMatchObject({ time: '20 s', best: null });
});

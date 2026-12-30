import { afterEach, expect, test, vi } from 'vitest';
import { createWorlds } from './index.ts';

afterEach(() => vi.unstubAllGlobals());

test('if the pictures do not arrive one can ask for them again, and nobody asks twice at the same time', async () => {
  const net = vi.fn(() => Promise.reject(new Error('no net')));
  vi.stubGlobal('fetch', net);
  vi.stubGlobal('createImageBitmap', vi.fn());
  const worlds = createWorlds(false);
  const first = worlds.load();
  const all = net.mock.calls.length;
  expect(all).toBeGreaterThan(20);
  await worlds.load();
  expect(net).toHaveBeenCalledTimes(all);
  await expect(first).rejects.toThrow('no net');
  await expect(worlds.load()).rejects.toThrow('no net');
  expect(net).toHaveBeenCalledTimes(all * 2);
});

import type { Noise } from '../../shared/noise.ts';
import type { Lake } from './state.ts';

/** He throws a slice, and it falls into the water. All the small splashes stay silent. */
export function noisesOf(before: Lake, now: Lake): readonly Noise[] {
  const all: Noise[] = now.bursts
    .filter(({ kind, age }) => kind === 'column' && age === 0)
    .map(({ x, z }) => ({ name: 'salmon-plunge', at: { x, z } }));
  if (now.him?.moment === 'looks' && before.him?.moment !== 'looks')
    all.push({ name: 'salmon-throw', at: now.him.walker });
  return all;
}

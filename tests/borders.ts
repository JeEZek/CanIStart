import { dirname, join, normalize } from 'node:path';

const MAY_IMPORT: Record<string, readonly string[]> = {
  main: ['scenes', 'world', 'ui', 'core'],
  scenes: ['things', 'world', 'ui', 'sound', 'shared', 'core'],
  things: ['shared', 'core'],
  world: ['shared', 'core'],
  ui: ['core'],
  sound: ['shared'],
  shared: [],
  core: [],
};
const ANY_IMPORT = /(?:from|import)\s*\(?\s*'([^']+)'/g;
const DOOR_OF_A_THING = /^things\/([^/]+\/index|contract)\.ts$/;

/** Files of `src` by their path, for example `core/stage.ts`. */
export type Sources = ReadonlyMap<string, string>;

const importsOf = (file: string, sources: Sources) =>
  [...(sources.get(file) ?? '').matchAll(ANY_IMPORT)].map(([, path = '']) =>
    path.startsWith('.') ? normalize(join(dirname(file), path)) : path,
  );

function reachesThree(file: string, sources: Sources, seen = new Set<string>()): boolean {
  if (file.startsWith('three')) return true;
  if (seen.has(file)) return false;
  seen.add(file);
  return importsOf(file, sources).some((path) => reachesThree(path, sources, seen));
}

function mayImport(file: string, target: string, sources: Sources): boolean {
  const [folder = '', thing] = file.replace(/\.ts$/, '').split('/');
  const [targetFolder = '', targetThing] = target.split('/');
  if (!sources.has(target)) return true;
  if (folder === 'things' && targetFolder === 'things')
    return thing === targetThing || target === 'things/contract.ts';
  if (targetFolder === 'things' && !DOOR_OF_A_THING.test(target)) return false;
  return folder === targetFolder || (MAY_IMPORT[folder]?.includes(targetFolder) ?? false);
}

/** Lists what a file breaks of the rules in docs/architecture.md. */
export function brokenBorders(file: string, sources: Sources): string[] {
  const [folder = ''] = file.replace(/\.ts$/, '').split('/');
  if (!(folder in MAY_IMPORT)) return [`${folder} is not in the plan`];
  const broken = importsOf(file, sources)
    .filter((target) => !mayImport(file, target, sources))
    .map((target) => `must not import ${target}`);
  if (file.endsWith('/logic.ts') && reachesThree(file, sources))
    broken.push('must not know Three.js');
  return broken;
}

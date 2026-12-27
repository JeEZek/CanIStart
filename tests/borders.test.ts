import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { brokenBorders, type Sources } from './borders.ts';

const site: Sources = new Map(
  readdirSync('src', { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.ts'))
    .map((file) => [file, readFileSync(join('src', file), 'utf8')]),
);

test.each([...site.keys()])('%s stays inside its borders', (file) => {
  expect(brokenBorders(file, site)).toEqual([]);
});

describe('the check notices', () => {
  const example = (file: string, code: string) =>
    brokenBorders(file, new Map([...others, [file, code]]));
  const others: [string, string][] = [
    ['core/stage.ts', "import { Scene } from 'three/webgpu';"],
    ['scenes/first.ts', ''],
    ['things/hand/index.ts', ''],
    ['things/hand/logic.ts', ''],
    ['things/hand/view.ts', "import { Mesh } from 'three/webgpu';"],
    ['world/ground.ts', ''],
  ];

  test.each([
    ['an import upwards', 'core/loop.ts', "import { a } from '../world/ground.ts';"],
    ['an import without names', 'core/loop.ts', "import '../world/ground.ts';"],
    ['a late import', 'core/loop.ts', "await import('../scenes/first.ts');"],
    ['a folder that is not in the plan', 'helpers/a.ts', ''],
    ['a start that skips the scenes', 'main.ts', "import './things/hand/index.ts';"],
    ['a scene that skips the door of a thing', 'scenes/b.ts', "import '../things/hand/logic.ts';"],
    ['a thing that uses another thing', 'things/leak/view.ts', "import '../hand/index.ts';"],
    ['rules that know Three.js', 'things/leak/logic.ts', "import { Vector3 } from 'three';"],
    ['rules that get Three.js through others', 'things/hand/logic.ts', "import './view.ts';"],
  ])('%s', (_, file, code) => {
    expect(example(file, code)).toHaveLength(1);
  });

  test('nothing wrong in a scene that opens a thing', () => {
    expect(example('scenes/b.ts', "import { hand } from '../things/hand/index.ts';")).toEqual([]);
  });
});

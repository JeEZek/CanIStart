import { globSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

const MAX_LINES = 200;
const SWITCHES_A_CHECK_OFF = /@ts-(nocheck|expect-error|ignore)|biome-ignore/;

const files = globSync('{src,scripts}/**/*.ts').concat(globSync('tests/**/*.ts'));

test.each(files)('%s is short', (file) => {
  expect(readFileSync(file, 'utf8').split('\n').length).toBeLessThanOrEqual(MAX_LINES);
});

test.each(files.filter((file) => file.startsWith('src')))('%s switches no check off', (file) => {
  expect(readFileSync(file, 'utf8')).not.toMatch(SWITCHES_A_CHECK_OFF);
});

// Compares the size of the built site with the limits in CONTRIBUTING.md.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const KB = 1000;
const FIRST_PICTURE_LIMIT = 150 * KB;
const GAME_LIMIT = 1500 * KB;
const ALREADY_COMPRESSED = /\.(jpg|webp|avif|png|woff2|mp3|ogg)$/;

const files = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => join(entry.parentPath, entry.name));

const sizeOf = (file: string) => {
  const content = readFileSync(file);
  return ALREADY_COMPRESSED.test(file) ? content.length : gzipSync(content).length;
};
const total = (list: string[]) => list.reduce((sum, file) => sum + sizeOf(file), 0);

const firstPicture = total(files.filter((file) => /\.(html|css|webp|avif|jpg|png)$/.test(file)));
const game = total(files);
const show = (bytes: number) => `${(bytes / KB).toFixed(1)} KB`;

console.log(`first picture ${show(firstPicture)} of ${show(FIRST_PICTURE_LIMIT)}`);
console.log(`until the game starts ${show(game)} of ${show(GAME_LIMIT)}`);
if (firstPicture > FIRST_PICTURE_LIMIT || game > GAME_LIMIT) {
  console.error('The site is over its size limit, see CONTRIBUTING.md.');
  process.exit(1);
}

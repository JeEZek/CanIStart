// Compares the size of the built site with the limits in CONTRIBUTING.md.
import { readdirSync, readFileSync } from 'node:fs';
import { join, parse } from 'node:path';
import { gzipSync } from 'node:zlib';

const KB = 1000;
const FIRST_PICTURE_LIMIT = 150 * KB;
const GAME_LIMIT = 1500 * KB;
const WORLDS_LIMIT = 900 * KB;
/** The pictures of the other worlds only come when the visitor is running already, so nobody waits for them. */
const WORLDS = 'src/world/worlds/pictures';
const ALREADY_COMPRESSED = /\.(jpg|webp|avif|png|woff2|mp3|ogg)$/;

const names = readdirSync(WORLDS).filter((file) => file.endsWith('.webp'));
/** The build puts eight signs behind the name of a file. */
const isWorld = (file: string) => names.includes(parse(file).name.slice(0, -9) + parse(file).ext);

const built = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => join(entry.parentPath, entry.name));
const worlds = built.filter(isWorld);
const files = built.filter((file) => !worlds.includes(file));

const sizeOf = (file: string) => {
  const content = readFileSync(file);
  return ALREADY_COMPRESSED.test(file) ? content.length : gzipSync(content).length;
};
const total = (list: string[]) => list.reduce((sum, file) => sum + sizeOf(file), 0);

const firstPicture = total(files.filter((file) => /\.(html|css|webp|avif|jpg|png)$/.test(file)));
const game = total(files);
const later = total(worlds);
const show = (bytes: number) => `${(bytes / KB).toFixed(1)} KB`;

console.log(`first picture ${show(firstPicture)} of ${show(FIRST_PICTURE_LIMIT)}`);
console.log(`until the game starts ${show(game)} of ${show(GAME_LIMIT)}`);
console.log(`pictures of the other worlds ${show(later)} of ${show(WORLDS_LIMIT)}`);
if (worlds.length !== names.length) {
  console.error(
    `${names.length} pictures of other worlds, but ${worlds.length} of them are in the built site.`,
  );
  process.exit(1);
}
if (firstPicture > FIRST_PICTURE_LIMIT || game > GAME_LIMIT || later > WORLDS_LIMIT) {
  console.error('The site is over its size limit, see CONTRIBUTING.md.');
  process.exit(1);
}

// Compares the size of the built site with the limits in CONTRIBUTING.md.
import { execFileSync } from 'node:child_process';
import { readdirSync, statSync } from 'node:fs';
import { join, parse } from 'node:path';

const KB = 1000;
const FIRST_PICTURE_LIMIT = 150 * KB;
const GAME_LIMIT = 1500 * KB;
/** What only comes when somebody is playing already, so nobody waits for it. Every kind has a limit of its own. */
const LATER = [
  {
    what: 'pictures of the other worlds',
    folder: 'src/world/worlds/pictures',
    ending: '.webp',
    limit: 900 * KB,
  },
  {
    what: 'recordings of the sounds',
    folder: 'src/sound/recordings',
    ending: '.mp3',
    limit: 400 * KB,
  },
];
const ALREADY_COMPRESSED = /\.(jpg|webp|avif|png|woff2|mp3|ogg)$/;

const built = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => join(entry.parentPath, entry.name));
/** The build puts eight signs behind the name of a file. */
const nameOf = (file: string) => parse(file).name.slice(0, -9) + parse(file).ext;
const later = LATER.map(({ what, folder, ending, limit }) => {
  const names = readdirSync(folder).filter((file) => file.endsWith(ending));
  return { what, names, files: built.filter((file) => names.includes(nameOf(file))), limit };
});
const needed = built.filter((file) => !later.some(({ files }) => files.includes(file)));

/**
 * So many bytes a visitor gets. GitHub Pages packs files like the ordinary gzip with level 5. The gzip inside Node is not
 * the same everywhere: with it this site weighed 100 KB more on one computer than on another one.
 */
const sizeOf = (file: string) =>
  ALREADY_COMPRESSED.test(file)
    ? statSync(file).size
    : execFileSync('gzip', ['-5', '-c', file], { maxBuffer: GAME_LIMIT }).length;
const total = (list: string[]) => list.reduce((sum, file) => sum + sizeOf(file), 0);
const show = (bytes: number) => `${(bytes / KB).toFixed(1)} KB`;

const firstPicture = needed.filter((file) => /\.(html|css|webp|avif|jpg|png)$/.test(file));
const sizes = [
  { what: 'first picture', size: total(firstPicture), limit: FIRST_PICTURE_LIMIT },
  { what: 'until the game starts', size: total(needed), limit: GAME_LIMIT },
  ...later.map(({ what, files, limit }) => ({ what, size: total(files), limit })),
];
for (const { what, size, limit } of sizes) console.log(`${what} ${show(size)} of ${show(limit)}`);

for (const { what, names, files } of later) {
  if (files.length === names.length) continue;
  console.error(`${names.length} ${what}, but ${files.length} of them are in the built site.`);
  process.exit(1);
}
if (sizes.some(({ size, limit }) => size > limit)) {
  console.error('The site is over its size limit, see CONTRIBUTING.md.');
  process.exit(1);
}

# How we work

Short rules, no exceptions. A change that breaks one of them is not merged.

## Branches

- Every change has its own branch, made from a fresh `main`.
- The name says what it is about: `feature/hand`, `fix/water-sound`, `docs/readme`, `setup/tests`.
- A branch lives for a day or two. A big change is cut into smaller ones.

## Commits

- One commit, one idea. The site starts after every commit.
- The message is one short English sentence that says what the commit does: `Add the hand with extra fingers`.
- If the reason is not obvious, it follows after an empty line.

## Pull requests

- Everything reaches `main` through a pull request. It is merged with a merge commit, so the branch and its commits stay visible.
- Up to 400 changed lines, generated files not counted.
- The description says what changed, why, how to try it and what is not finished. A visible change comes with a picture.
- Before a merge the branch is brought up to date with `main` and checked again.

## Checks

`npm run check` runs everything: types, style, tests, build, size, and the whole game in a browser. It has to be green before every merge. GitHub runs the same for every pull request, on clean machines, and nothing reaches `main` without it.

- Every broken thing has a test: broken, being repaired, repaired.
- Nobody switches a check off, changes an expected value or raises a limit to get green.

## Code

- TypeScript is strict. No `any` and no comments that switch a check off.
- A file has one purpose and at most 200 lines.
- Comments say why, the code says what.
- No dead code and nothing "for later".
- Texts for the visitor are in simple English and live in their own files.

## Three.js

- The version is pinned. Every technique is checked against the manual and the migration guide of this version.
- What leaves the stage frees its memory: geometry, materials, textures.
- Nothing new is created in every frame.

## Speed

| What                                  | Limit      |
| ------------------------------------- | ---------- |
| Draw calls per frame                  | 100        |
| Triangles per frame, shadows included | 300 000    |
| Until the first picture               | 150 KB     |
| Until the game starts                 | 1.5 MB     |
| Pictures of the 99 other worlds       | 900 KB     |
| Recordings of the sounds              | 400 KB     |
| Frames per second on a phone          | 30 or more |

Sizes are measured after compression. The pictures of the other worlds and the recordings of the sounds count on their
own, because nobody waits for them: the pictures are only loaded while the visitor is running already, and the recordings
after the first press. The numbers are our targets, they are checked again on real phones.

## For everybody

- The CV opens without the game. If 3D does not start, there is a picture and the CV, never an empty screen.
- Everything works by touch and by keyboard.
- Nothing is heard before somebody has pressed something, and one button turns the sound off.
- People who asked their system for less motion get a calm camera.

## Packages, secrets, licences

- A new package needs a reason. Its version is exact and at least three days old.
- Passwords, keys and private data never get into the repository.
- Every model, font, picture and sound that is not our own is listed with its source and licence. Unclear licence, no use.

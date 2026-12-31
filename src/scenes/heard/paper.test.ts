import { expect, test } from 'vitest';
import { namesOf } from '../../../tests/moment.ts';
import { createPaper } from './paper.ts';

const NOTHING = { isMapUp: false, isCvOpen: false, isNote: false };

test('the map and the CV rustle when they come and when they go, and are quiet in between', () => {
  const paper = createPaper();
  const [map, cv] = [
    { ...NOTHING, isMapUp: true },
    { ...NOTHING, isCvOpen: true },
  ];
  const heard = [NOTHING, map, map, NOTHING, cv, cv, NOTHING].map((now) => namesOf(paper(now)));
  expect(heard).toEqual([[], ['map-up'], [], ['map-away'], ['cv-open'], [], ['cv-close']]);
});

test('the last note has already unfolded, so it is only heard when somebody puts it away', () => {
  const paper = createPaper();
  expect(paper({ ...NOTHING, isCvOpen: true, isNote: true })).toEqual([]);
  expect(namesOf(paper(NOTHING))).toEqual(['cv-close']);
});

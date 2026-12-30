import type { Noise } from '../../shared/noise.ts';

/** What somebody has in front of his eyes. */
export interface Paper {
  readonly isMapUp: boolean;
  readonly isCvOpen: boolean;
  /** The CV is the last note, and that one has already unfolded. */
  readonly isNote: boolean;
}

/** The map of Kirill and his CV are paper. */
export function createPaper() {
  let before = { isMapUp: false, isCvOpen: false };
  return (now: Paper): readonly Noise[] => {
    const { isMapUp, isCvOpen } = before;
    before = now;
    if (now.isMapUp !== isMapUp) return [{ name: now.isMapUp ? 'map-up' : 'map-away' }];
    if (now.isCvOpen === isCvOpen || (now.isCvOpen && now.isNote)) return [];
    return [{ name: now.isCvOpen ? 'cv-open' : 'cv-close' }];
  };
}

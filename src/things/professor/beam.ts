import { normalView, positionLocal, smoothstep } from 'three/tsl';
import {
  AdditiveBlending,
  BackSide,
  CylinderGeometry,
  Mesh,
  MeshBasicNodeMaterial,
} from 'three/webgpu';
import { pop } from '../../shared/pop.ts';

const HIGH = 7;
const WIDE = { top: 0.35, bottom: 1.25 };
const COLOUR = 0xffd98c;
const STRONG = 0.3;
const OPENS_SECONDS = 0.5;

/**
 * The light that falls on somebody who deserves it. It stands on its zero point.
 * It has no border: it is strongest in its middle and gets lost at all its ends.
 * Only its far side is drawn, so it does not make him pale.
 */
export function createBeam() {
  const shape = new CylinderGeometry(WIDE.top, WIDE.bottom, HIGH, 32, 1, true);
  const material = new MeshBasicNodeMaterial({
    color: COLOUR,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    side: BackSide,
  });
  const middle = smoothstep(0.1, 1, normalView.z.abs());
  const high = positionLocal.y.div(HIGH);
  const fades = smoothstep(0, 0.12, high).mul(high.oneMinus());
  material.opacityNode = middle.mul(fades).mul(STRONG);
  const view = new Mesh(shape.translate(0, HIGH / 2, 0), material);
  return {
    view,
    /** `since`: for how many seconds he has been standing in it. */
    draw(since: number) {
      view.visible = since > 0;
      const open = pop(since / OPENS_SECONDS);
      view.scale.set(open, 1, open);
    },
  };
}

import { mix, smoothstep, uv, vec3 } from 'three/tsl';
import { Color, MeshStandardNodeMaterial, Vector3 } from 'three/webgpu';
import { smooth } from '../../../core/curves.ts';
import type { Land } from '../../../core/walk.ts';
import { HOSE } from '../crew/stations.ts';
import { HYDRANT } from '../places.ts';
import { createTube } from '../tube.ts';

/** Here it begins at the hydrant. */
const TAP = { x: HYDRANT.x + 0.24, y: 0.36, z: HYDRANT.z + 0.1 };
/** Empty it lies flat on the ground, with water in it it is round and thick. */
const WIDE = { empty: 0.045, full: 0.085 };
/** The water comes as a ball that runs through it: how thick and how long it is, in meters. So long is the whole hose. */
const BALL = { thick: 0.24, long: 0.34 };
const HOSE_LONG = 4.7;
/** Its middle line lies so high above the ground. */
export const LIES = 0.06;
const UP = new Vector3(0, 1, 0);

/** Canvas with a red stripe on its upper side. */
function createCanvas(): MeshStandardNodeMaterial {
  const canvas = new MeshStandardNodeMaterial({ roughness: 0.9 });
  const isStripe = smoothstep(0.045, 0.06, uv().x.sub(0.5).abs()).oneMinus();
  const light = vec3(...new Color(0xf0e2bd).toArray());
  canvas.colorNode = mix(light, vec3(...new Color(0xc93a26).toArray()), isStripe);
  return canvas;
}

/** Where it lies on the ground, `part` of its way to the house. It lies in soft waves. */
export function lieAt(part: number, heightAt: Land['heightAt'], out: Vector3): Vector3 {
  const { from, to } = HOSE;
  const calm = Math.min(1, part * 6, (1 - part) * 6);
  const x = from.x + (to.x - from.x) * part;
  const z = from.z + (to.z - from.z) * part + Math.sin(part * 15) * 0.09 * Math.max(0, calm);
  return out.set(x, heightAt(x, z) + LIES, z);
}

/** The hose from the hydrant to its roll, and later to the hands of the fireman. */
export function createHose(heightAt: Land['heightAt']) {
  const tube = createTube(100, 8, createCanvas());
  const points = Array.from({ length: 16 }, () => new Vector3());
  const tap = heightAt(TAP.x, TAP.z) + TAP.y;
  return {
    mesh: tube.mesh,
    /** It is laid until `rolled`. `end` is the pipe, and `held` says how far he has lifted it. `bulge` is where the water is. */
    draw(rolled: number, bulge: number, end: Vector3, held: number, now: number) {
      points.forEach((point, i) => {
        // It comes out of the brass cap and bends down at once.
        if (i < 2) {
          point.set(TAP.x + 0.17 * i, tap - 0.1 * i, TAP.z + 0.06 * i);
          return;
        }
        const part = (i - 2) / (points.length - 3);
        lieAt(part * rolled, heightAt, point);
        // The last piece comes up to his hands.
        point.lerp(end, smooth((part - 0.74) / 0.26) * held);
      });
      tube.through(points);
      const isRunning = bulge > 0 && bulge < 1;
      const ballAt = (part: number) => {
        const far = ((part - bulge) * HOSE_LONG) / BALL.long;
        if (!isRunning || Math.abs(far) >= 1) return 0;
        return BALL.thick * Math.sqrt(1 - far * far) * Math.min(1, bulge * 12, (1 - bulge) * 8);
      };
      // The ball lies on the ground, not half in it.
      tube.line.forEach((point, i) => {
        point.y += ballAt(i / (tube.line.length - 1));
      });
      tube.lay((part) => {
        const isFull = smooth((bulge - part) / 0.02 + 0.5);
        const pulses = 1 + 0.1 * Math.sin(part * 60 - now * 40) * isFull;
        return (WIDE.empty + (WIDE.full - WIDE.empty) * isFull) * pulses + ballAt(part);
      }, UP);
    },
  };
}

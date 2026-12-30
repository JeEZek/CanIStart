import { Color, Group, MeshStandardNodeMaterial, Vector3 } from 'three/webgpu';
import { arc } from '../../../core/curves.ts';
import { createSwarm, DROP } from '../swarm.ts';
import { createTube } from '../tube.ts';
import { dice } from './dice.ts';

const DROPS = { stream: 130, splash: 46 };
/** So many seconds the water needs from the pipe to the fire. */
const FLIES = 0.45;
const WHITE = new Color(0xf4fcff);
const BLUE = new Color(0xa9dcff);
const AHEAD = new Vector3(0, 0, 1);

function createWater(): MeshStandardNodeMaterial {
  const water = new MeshStandardNodeMaterial({ color: 0xcdeeff, roughness: 0.12 });
  water.transparent = true;
  water.opacity = 0.82;
  water.emissive = new Color(0x3d6f8c);
  water.emissiveIntensity = 0.55;
  return water;
}

/** A strong jet of water: a shining core, drops around it, and a splash where it hits. */
export function createJet() {
  const { view: drops, piece, put, clear } = createSwarm(DROP, DROPS.stream + DROPS.splash);
  const core = createTube(40, 9, createWater());
  core.mesh.castShadow = false;
  const view = new Group();
  view.add(drops, core.mesh);
  const next = new Vector3();
  const way = new Vector3();
  let from = new Vector3();
  let to = new Vector3();
  let high = 0;
  /** `part` of its way from the pipe to the fire. */
  const flyTo = (part: number, out: Vector3): Vector3 => {
    out.lerpVectors(from, to, part).y += high * arc(part);
    return out;
  };

  function drawCore(now: number, head: number, tail: number): void {
    core.mesh.visible = true;
    core.line.forEach((point, i) => {
      const part = tail + (head - tail) * (i / (core.line.length - 1));
      flyTo(part, point);
      point.x += Math.sin(part * 22 - now * 34) * 0.03 * part;
      point.y += Math.sin(part * 17 - now * 29 + 1) * 0.03 * part;
    });
    core.lay((share) => {
      const part = tail + (head - tail) * share;
      const round = share > 0.96 ? (1 - share) / 0.04 : 1;
      return (0.055 + 0.085 * part) * (1 + 0.16 * Math.sin(part * 40 - now * 60)) * round;
    }, AHEAD);
  }

  function drawStream(now: number, head: number, tail: number): void {
    for (let i = 0; i < DROPS.stream; i++) {
      const part = (now * 1.9 * (0.9 + 0.2 * dice(i)) + dice(i * 3 + 1)) % 1;
      if (part > head || part < tail) continue;
      flyTo(part, piece.position);
      way.subVectors(flyTo(part + 0.02, next), piece.position).normalize();
      piece.quaternion.setFromUnitVectors(AHEAD, way);
      const off = 0.08 + 0.54 * part * part;
      piece.position.x += (dice(i * 5 + 2) - 0.5) * off;
      piece.position.y += (dice(i * 7 + 3) - 0.5) * off;
      piece.position.z += (dice(i * 11 + 4) - 0.5) * off;
      const size = 0.026 + 0.04 * dice(i * 13 + 5);
      piece.scale.set(size, size, size * 2.4);
      put(dice(i * 17) > 0.45 ? WHITE : BLUE);
    }
  }

  function drawSplash(now: number): void {
    piece.rotation.set(0, 0, 0);
    for (let i = 0; i < DROPS.splash; i++) {
      const part = (now * 2.6 + dice(i * 3 + 9)) % 1;
      const around = dice(i * 7 + 1) * Math.PI * 2;
      const far = (0.25 + 0.75 * dice(i * 5)) * part;
      const up = 0.9 * part * (0.5 + dice(i)) - 1.5 * part * part;
      piece.position.copy(to);
      piece.position.x += Math.cos(around) * far;
      piece.position.y += up;
      piece.position.z += Math.sin(around) * far * 0.6 + 0.15;
      piece.scale.setScalar((0.035 + 0.04 * dice(i * 19)) * (1 - part * 0.6));
      put(i % 2 ? WHITE : BLUE);
    }
  }

  return {
    view,
    clear() {
      clear();
      core.mesh.visible = false;
    },
    /**
     * It flies in an arc that is so `high`. `age` counts the seconds since the water has come, `over` those since it
     * has stopped.
     */
    draw(now: number, pipe: Vector3, fire: Vector3, arched: number, age: number, over: number) {
      [from, to, high] = [pipe, fire, arched];
      const head = Math.min(1, age / FLIES);
      const tail = Math.min(1, Math.max(0, over / FLIES));
      if (head <= 0 || tail >= 1) return;
      drawCore(now, head, tail);
      drawStream(now, head, tail);
      if (head === 1) drawSplash(now);
    },
  };
}

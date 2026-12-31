import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RepeatWrapping, SRGBColorSpace, type Texture, TextureLoader } from 'three/webgpu';
import { createModel, MODELS, type ModelName, type Models } from '../shared/model.ts';
import { createFigure, type Figure } from './models/figure.ts';
import robotUrl from './models/robot.glb?url';
import skyUrl from './models/sky.webp';
import visitorUrl from './models/visitor.glb?url';

/** What has to be there before the curtain opens. All files come out of our own Blender scripts. */
export interface Assets {
  readonly robot: Figure;
  readonly visitor: Figure;
  /** The painted evening sky. Its right end fits to its left one, so it goes on around the corner. */
  readonly sky: Texture;
  readonly models: Models;
}

/** In a train the connection is sometimes gone for a moment, so everything is asked for twice. */
const twice = <Asset>(load: () => Promise<Asset>): Promise<Asset> => load().catch(load);

async function loadSky(): Promise<Texture> {
  const sky = await new TextureLoader().loadAsync(skyUrl);
  sky.colorSpace = SRGBColorSpace;
  sky.wrapS = RepeatWrapping;
  sky.anisotropy = 8;
  return sky;
}

/** If something does not come, there is no game. `tell` hears how much of everything has come, from 0 to 1. */
export async function loadAssets(tell: (part: number) => void): Promise<Assets> {
  const loader = new GLTFLoader();
  const come = new Map<string, number>();
  const count = (url: string, part: number) => {
    come.set(url, part);
    // The robot, the visitor, the sky and the models.
    tell([...come.values()].reduce((sum, one) => sum + one, 0) / (3 + MODELS.length));
  };
  const loadScene = async (url: string) => {
    // A file that was packed for its way is longer than the page has been told, and sometimes nobody knows how long.
    const { scene } = await loader.loadAsync(url, ({ loaded, total }) =>
      count(url, total > 0 ? Math.min(1, loaded / total) : 0),
    );
    count(url, 1);
    return scene;
  };
  const loadModel = async (name: ModelName) => {
    const { href } = new URL(`./models/${name}.glb`, import.meta.url);
    return [name, createModel(await loadScene(href))] as const;
  };
  const [robot, visitor, sky, models] = await Promise.all([
    twice(async () => createFigure(await loadScene(robotUrl))),
    twice(async () => createFigure(await loadScene(visitorUrl))),
    twice(async () => {
      const painting = await loadSky();
      count(skyUrl, 1);
      return painting;
    }),
    Promise.all(MODELS.map((name) => twice(() => loadModel(name)))),
  ]);
  return { robot, visitor, sky, models: Object.fromEntries(models) as Models };
}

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

/** If something does not come, there is no game. */
export async function loadAssets(): Promise<Assets> {
  const loader = new GLTFLoader();
  const loadFigure = async (url: string) => createFigure((await loader.loadAsync(url)).scene);
  const loadModel = async (name: ModelName) => {
    const { href } = new URL(`./models/${name}.glb`, import.meta.url);
    return [name, createModel((await loader.loadAsync(href)).scene)] as const;
  };
  const [robot, visitor, sky, models] = await Promise.all([
    twice(() => loadFigure(robotUrl)),
    twice(() => loadFigure(visitorUrl)),
    twice(loadSky),
    Promise.all(MODELS.map((name) => twice(() => loadModel(name)))),
  ]);
  return { robot, visitor, sky, models: Object.fromEntries(models) as Models };
}

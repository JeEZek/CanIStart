import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RepeatWrapping, SRGBColorSpace, type Texture, TextureLoader } from 'three/webgpu';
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
}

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
  const [robot, visitor, sky] = await Promise.all([
    loadFigure(robotUrl),
    loadFigure(visitorUrl),
    loadSky(),
  ]);
  return { robot, visitor, sky };
}

import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createFigure, type Figure } from './models/figure.ts';
import visitorUrl from './models/visitor.glb?url';

/** Who moves. The files come out of Blender. */
export interface Models {
  readonly visitor: Figure;
}

/** Loads them before the game opens. If one does not come, there is no game. */
export async function loadModels(): Promise<Models> {
  const loader = new GLTFLoader();
  const load = async (url: string) => createFigure((await loader.loadAsync(url)).scene);
  return { visitor: await load(visitorUrl) };
}

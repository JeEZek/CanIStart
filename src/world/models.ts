import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createFigure, type Figure } from './models/figure.ts';
import robotUrl from './models/robot.glb?url';
import visitorUrl from './models/visitor.glb?url';

/** The two who move. Their files come out of Blender. */
export interface Models {
  readonly robot: Figure;
  readonly visitor: Figure;
}

/** Loads both before the game opens. If one does not come, there is no game. */
export async function loadModels(): Promise<Models> {
  const loader = new GLTFLoader();
  const load = async (url: string) => createFigure((await loader.loadAsync(url)).scene);
  const [robot, visitor] = await Promise.all([load(robotUrl), load(visitorUrl)]);
  return { robot, visitor };
}

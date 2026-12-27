import { readFileSync } from 'node:fs';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createModel, MODELS, type Models } from '../src/shared/model.ts';

/** The real models, from the disk instead of the net. So a test notices when a part is missing in a file. */
export async function readModels(): Promise<Models> {
  const loader = new GLTFLoader();
  const load = async (name: string) => {
    const { buffer } = Uint8Array.from(readFileSync(`src/world/models/${name}.glb`));
    return [name, createModel((await loader.parseAsync(buffer, '')).scene)] as const;
  };
  return Object.fromEntries(await Promise.all(MODELS.map(load))) as Models;
}

/**
 * Makes the theme park's models off the page: its rides and stalls from their recipes, its coasters from their rings
 * (`src/models/park/coaster.ts`). It has the kit and the track code, and nothing else.
 */
import type { CoasterLookId, ParkKind } from '../data/park';
import { encodeModels } from '../models/codec';
import { makeDesign } from '../models/kit/design';
import '../models/kit/parkPieces';
import { readRecipe, type Recipe } from '../models/kit/recipe';
import { coasterModel } from '../models/park/coaster';
import { COASTER_LOOKS } from '../models/park/looks';
import { readyRing, type Ring } from '../sim/park/ring';

const files = import.meta.glob<Recipe>('../models/recipes/park/*.ts', { eager: true, import: 'default' });
const recipes = new Map(Object.values(files).map((r) => [r.id, r]));

export type ParkJob = { key: string } & (
  | { kind: ParkKind | 'gate' }
  | { ring: Ring; look: CoasterLookId; w: number; d: number; off: readonly number[] }
);
export interface ParkMade {
  key: string;
  bytes?: ArrayBuffer;
  failed?: string;
}

const post = (m: ParkMade, transfer: Transferable[] = []) =>
  (globalThis as unknown as { postMessage(m: unknown, t: Transferable[]): void }).postMessage(m, transfer);

function make(job: ParkJob) {
  if ('ring' in job)
    return coasterModel('coaster', readyRing(job.ring).track, COASTER_LOOKS[job.look]!, job, job.off);
  const { recipe } = readRecipe(JSON.parse(JSON.stringify(recipes.get(`park-${job.kind}`))));
  if (!recipe) throw new Error(`no recipe for ${job.kind}`);
  return makeDesign(recipe, { kind: 'civic', def: job.kind, design: 1 });
}

globalThis.onmessage = (e: MessageEvent<ParkJob>) => {
  const { key } = e.data;
  try {
    const bytes = encodeModels([make(e.data)]).slice().buffer as ArrayBuffer;
    post({ key, bytes }, [bytes]);
  } catch (err) {
    post({ key, failed: String(err) });
  }
};

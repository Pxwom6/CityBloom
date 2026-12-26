import { FURNITURE, keep, type InPiece } from './furniture';
// The shelves everybody uses. (Each piece puts itself with the rest: `piece` in furniture.ts.)
import '../models/kit/shelves/insideCivic';
import '../models/kit/shelves/insideFolk';
import '../models/kit/shelves/insideFrames';
import '../models/kit/shelves/insideGoods';
import '../models/kit/shelves/insideHome';
import '../models/kit/shelves/insideShop';
import '../models/kit/shelves/insideTwo';
import '../models/kit/shelves/insideWork';

export { FURNITURE };

export const isPiece = (v: unknown): v is InPiece =>
  !!v && typeof v === 'object' && 'build' in v && 'zero' in v && 'id' in v;

/** Puts whatever furniture a file has to give with the rest, where that file was made apart from these (the stage's). */
export function furnish(shelf: object): void {
  for (const v of Object.values(shelf as Record<string, unknown>)) if (isPiece(v)) keep(v);
}

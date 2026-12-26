import { readSaveFile, type SaveFile } from '../sim/save';
import { dossierOf, type Dossier } from '../sim/systems/regionOps';

/**
 * What an agent saw in a friend's city, read from its latest save in the region (`src/client/ops.ts`): only a page whose
 * spy got through reads another city's save itself, so what mends an old one is not in the first download.
 */
export const friendDossier = (save: SaveFile): Dossier | null => dossierOf(readSaveFile(save));

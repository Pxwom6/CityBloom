import { SHOWS } from '../data/showpieces';
import { decodeModels } from '../models/codec';
import { handmade } from '../render/assets/handmade';
import { Designs } from './designs';
import { fetchWhole } from './fetchWhole';
import { reportProblem } from './reports';

/** The kit's buildings, made on this device from their recipes. */
export const designs = new Designs();

/**
 * Whatever draws buildings hears when some it drew without have been made (`all`: some can't be, so every
 * building chooses its look again).
 */
export function whenModelsCome(draw: (all: boolean) => void): void {
  designs.onCame = (gone) => {
    if (gone) handmade.drop(gone);
    draw(gone !== null);
  };
}

/**
 * Fetch the hand-made models (phase 3): one packed file, converted from assets/models at build
 * time, and beside it the recipes of the kit's buildings (`designs`), known from here on and made as
 * they are wanted. Without them (an old cached page, a failed or slow download) every building keeps its
 * generated look, so this never stops the game starting.
 */
export async function loadModels(deadlineMs = 6000): Promise<number> {
  // A slow connection doesn't hold the game up: past the deadline the download is dropped and
  // the city opens with generated looks (a later answer is never used: the meshes are built).
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), deadlineMs);
  try {
    const [{ default: url }, { default: kit }] = await Promise.all([
      import('virtual:citybloom-models'),
      import('virtual:citybloom-designs'),
    ]);
    const get = async (from: string) => {
      const res = await fetch(from, { signal: abort.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return new Uint8Array(await res.arrayBuffer());
    };
    const [bytes, recipes] = await Promise.all([get(url), kit ? get(kit) : null]);
    if (abort.signal.aborted) throw new Error('too slow');
    handmade.maker = (m) => designs.ask(m);
    whenModelsCome(() => undefined);
    designs.onFault = (why) =>
      reportProblem('model', new Error(why), { message: 'A building couldn’t be made from its recipe' });
    const made = recipes ? designs.open(recipes) : [];
    for (const m of made) m.show = SHOWS.get(m.id);
    handmade.set([...decodeModels(bytes), ...made]);
  } catch (e) {
    console.warn('Hand-made models could not be loaded; buildings keep their generated look.', e);
    // A file that's missing or won't decode is a fault to hear about (M41); a slow connection isn't.
    if (!abort.signal.aborted) reportProblem('model', e, { message: 'The building models failed to load' });
  } finally {
    clearTimeout(timer);
  }
  return handmade.count;
}

let war: Promise<{ models: number; units: number }> | null = null;

/**
 * Fetch the war models (phase 5): the military buildings and the units, in a file of their own
 * (assets/models/war, converted at build time) that only a city with war on asks for, once. They
 * arrive while the city is open: buildings drawn before then are drawn again (the caller's job),
 * and until then, or if the download fails, everything keeps its generated look.
 */
export function loadWarModels(): Promise<{ models: number; units: number }> {
  war ??= (async () => {
    try {
      const [{ default: url }, { decodeWarModels }] = await Promise.all([
        import('virtual:citybloom-war-models'),
        import('../models/warCodec'),
      ]);
      const { models, units } = decodeWarModels(await fetchWhole(url));
      handmade.setWar(models, units);
      return { models: models.length, units: units.length };
    } catch (e) {
      console.warn(
        'War models could not be loaded; military buildings and units keep their generated look.',
        e,
      );
      reportProblem('model', e, { message: 'The war models failed to load' });
      return { models: 0, units: 0 };
    }
  })();
  return war;
}

/** Has a city asked for the war models yet (tests: a peaceful city never does)? */
export function warModelsAsked(): boolean {
  return war !== null;
}

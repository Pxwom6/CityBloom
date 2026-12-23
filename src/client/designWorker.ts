/**
 * Makes the kit's buildings from their recipes (the new buildings), off the page: it has the kit and the
 * conversion the build has, and nothing else. Given the designs' file once, then one design to make after
 * another; each answer is the finished design's bytes, the same the build checked (`DesignFile.key`). And, with no
 * file at all, a building somebody made in the builder, from its recipe (`src/client/makeOwn.ts`).
 */
import { designBytes, readDesignFile, unpackRecipes } from '../models/kit/pack';
import { plainName } from '../builder/named';
import { bounds, buildRecipe, carriesMore, readRecipe, triangles, type Recipe } from '../models/kit/recipe';
import type { DesignFile, Target } from '../models/kit/stubs';
import { plotRoom } from '../models/plotRoom';

export interface DesignOpen {
  file: ArrayBuffer;
  /** Test builds: how many times slower than itself to be (a phone's stand-in; the browser slows only the page). */
  slow?: number;
}
export interface DesignJob {
  i: number;
  target: Target;
}
/** A building made in the builder: its recipe's text, from the player's own device or a city's save. */
export interface OwnJob {
  own: string;
  target: Target;
  /** Somebody else's: it must be a building the kit knows to its last piece, standing on its plot, and nothing more. */
  theirs?: boolean;
}
export interface OwnMade {
  own: true;
  bytes?: ArrayBuffer;
  size?: { w: number; d: number };
  /** Triangles it draws close up. */
  tris?: number;
  /** What it is, in the game's own words. */
  name?: string;
  failed?: string;
}
export interface DesignMade {
  i: number;
  bytes?: ArrayBuffer;
  /** Why it couldn't be made. */
  failed?: string;
}

let file: DesignFile;
let recipes: Recipe[];
let slow = 1;

const post = (m: DesignMade | OwnMade, transfer: Transferable[] = []) =>
  (globalThis as unknown as { postMessage(m: unknown, t: Transferable[]): void }).postMessage(m, transfer);

/** How far a building of somebody else's may reach past its plot (a sign hangs over the pavement), and how high (m). */
const REACH = { past: 1, high: 160 };

/** A recipe nobody has checked: read as any stranger's is, and no bigger than its plot allows. */
function makeOwn(text: string, target: Target, theirs = false): OwnMade {
  const given = JSON.parse(text) as unknown;
  const { recipe, notes } = readRecipe(given);
  if (!recipe) return { own: true, failed: notes.join('; ') };
  if (theirs && (notes.length || carriesMore(given)))
    return { own: true, failed: notes[0] ?? 'there is something in it that isn’t a building' };
  const parts = buildRecipe(recipe).filter((p) => p.name !== 'tree_spot');
  const tris = triangles(parts);
  const most = plotRoom(recipe.w, recipe.d);
  if (tris > most * 1.02) return { own: true, failed: `${tris} triangles, and its plot takes ${most}` };
  if (theirs) {
    const [hw, hd] = [recipe.w / 2 + REACH.past, recipe.d / 2 + REACH.past];
    const off = parts.some((p) => {
      const b = bounds(p.tris);
      return b.x0 < -hw || b.x1 > hw || b.z0 < -hd || b.z1 > hd || b.y1 > REACH.high;
    });
    if (off) return { own: true, failed: 'it reaches past its plot' };
  }
  const made = designBytes(recipe, { ...target, skyline: Math.round(most / 8) });
  const bytes = made.slice().buffer as ArrayBuffer;
  return { own: true, bytes, size: { w: recipe.w, d: recipe.d }, tris, name: plainName(recipe, parts) };
}

/** Spins until what took from `t0` to now has taken `slow` times as long. */
function drag(t0: number): void {
  if (slow <= 1) return;
  const until = t0 + (performance.now() - t0) * slow;
  while (performance.now() < until);
}

globalThis.onmessage = (e: MessageEvent<DesignOpen | DesignJob | OwnJob>) => {
  const m = e.data;
  const t0 = performance.now();
  if ('own' in m) {
    let r: OwnMade;
    try {
      r = makeOwn(m.own, m.target, m.theirs);
    } catch (err) {
      r = { own: true, failed: String(err) };
    }
    post(r, r.bytes ? [r.bytes] : []);
    return;
  }
  if ('file' in m) {
    slow = m.slow ?? 1;
    file = readDesignFile(new Uint8Array(m.file));
    recipes = unpackRecipes(file);
    drag(t0);
    return;
  }
  try {
    const made = designBytes(recipes[m.i]!, { ...m.target, skyline: file.sky[m.i] || undefined });
    // (Its own buffer, whole, so it can be handed over without a copy.)
    const bytes = made.byteLength === made.buffer.byteLength ? made : made.slice();
    drag(t0);
    post({ i: m.i, bytes: bytes.buffer as ArrayBuffer }, [bytes.buffer as ArrayBuffer]);
  } catch (err) {
    post({ i: m.i, failed: String(err) });
  }
};

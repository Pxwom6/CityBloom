/**
 * Makes the kit's buildings from their recipes (the new buildings), off the page: it has the kit and the
 * conversion the build has, and nothing else. Given the designs' file once, then one design to make after
 * another; each answer is the finished design's bytes, the same the build checked (`DesignFile.key`).
 */
import { designBytes, readDesignFile, unpackRecipes } from '../models/kit/pack';
import type { Recipe } from '../models/kit/recipe';
import type { DesignFile, Target } from '../models/kit/stubs';

export interface DesignOpen {
  file: ArrayBuffer;
  /** Test builds: how many times slower than itself to be (a phone's stand-in; the browser slows only the page). */
  slow?: number;
}
export interface DesignJob {
  i: number;
  target: Target;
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

const post = (m: DesignMade, transfer: Transferable[] = []) =>
  (globalThis as unknown as { postMessage(m: unknown, t: Transferable[]): void }).postMessage(m, transfer);

/** Spins until what took from `t0` to now has taken `slow` times as long. */
function drag(t0: number): void {
  if (slow <= 1) return;
  const until = t0 + (performance.now() - t0) * slow;
  while (performance.now() < until);
}

globalThis.onmessage = (e: MessageEvent<DesignOpen | DesignJob>) => {
  const m = e.data;
  const t0 = performance.now();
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

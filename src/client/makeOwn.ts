import type { BakedModel } from '../models/baked';
import { decodeModels } from '../models/codec';
import { targetId, type CustomTarget } from '../models/customCheck';
import type { OwnJob, OwnMade } from './designWorker';

/** The longest one may take (ms): a recipe written to hang its reader is stopped. */
export const MAKE_MS = 15_000;

export type MadeOwn =
  { baked: BakedModel; size: { w: number; d: number }; tris: number; name: string } | { why: string };

/**
 * A building from the builder made ready for the city, from its recipe's text, in the worker that makes the
 * kit's own designs: read and checked there as a stranger's is, wherever it came from. `theirs`: it isn't the
 * player's own, and one with anything strange about it isn't made at all.
 */
export function makeOwn(text: string, target: CustomTarget, theirs = false): Promise<MadeOwn> {
  return new Promise((done) => {
    const w = new Worker(new URL('./designWorker.ts', import.meta.url), { type: 'module', name: 'designs' });
    const end = (r: MadeOwn) => {
      clearTimeout(timer);
      w.terminate();
      done(r);
    };
    const timer = setTimeout(() => end({ why: 'it took too long to make' }), MAKE_MS);
    w.onerror = (e) => end({ why: e.message || 'it couldn’t be made' });
    w.onmessage = (e: MessageEvent<OwnMade>) => {
      const m = e.data;
      // (A word that it is still fetching some of the kit.)
      if (!m.own) return;
      if (!m.bytes || !m.size || !m.tris) return end({ why: m.failed ?? 'it couldn’t be made' });
      try {
        const baked = decodeModels(new Uint8Array(m.bytes))[0]!;
        end({ baked, size: m.size, tris: m.tris, name: m.name ?? '' });
      } catch (err) {
        end({ why: String(err) });
      }
    };
    w.postMessage({
      own: text,
      theirs,
      target: { kind: 'civic', def: targetId(target), design: 1 },
    } satisfies OwnJob);
  });
}

import type { ParkKind } from '../data/park';
import type { BakedModel } from '../models/baked';
import { decodeModels } from '../models/codec';
import { buildHandModel } from '../render/assets/handmade';
import { OWN_GLOW, type ModelData } from '../render/assets/builder';
import { siteOf, type ParkThing } from '../sim/park/plan';
import type { ParkJob, ParkMade } from './parkWorker';

/** As many coasters as are remembered: one being bent by a finger is another at every move. */
const KEEP = 12;

export type Wanted = Pick<ParkThing, 'kind' | 'ring' | 'look' | 'w' | 'd'>;

/**
 * The park's models on the player's device: each made from its recipe or its ring, once, in a worker, the first time it is
 * wanted. Until then there is nothing to draw (`get` is null), and `onCame` says when there is.
 */
export class ParkModels {
  private worker: Worker | null = null;
  private made = new Map<string, ModelData>();
  private asked = new Set<string>();
  private failed = new Set<string>();
  private coasters: string[] = [];
  onCame: (() => void) | null = null;

  /** What a thing's model goes by. */
  static key(t: Wanted): string {
    return t.kind === 'coaster' ? `coaster:${t.look}:${JSON.stringify(t.ring)}` : t.kind;
  }

  get(t: Wanted): ModelData | null {
    const key = ParkModels.key(t);
    const had = this.made.get(key);
    if (had) return had;
    if (!this.asked.has(key) && !this.failed.has(key)) this.ask(key, t);
    return null;
  }

  /** Is anything still being made? */
  get busy(): boolean {
    return this.asked.size > 0;
  }

  private ask(key: string, t: Wanted): void {
    this.asked.add(key);
    const [w, d] = siteOf(t);
    const job: ParkJob =
      t.kind === 'coaster' ? { key, ring: t.ring!, look: t.look ?? 'noodle', w, d } : { key, kind: t.kind as ParkKind | 'gate' }; // prettier-ignore
    this.hand().postMessage(job);
  }

  private hand(): Worker {
    if (this.worker) return this.worker;
    const w = new Worker(new URL('./parkWorker.ts', import.meta.url), { type: 'module', name: 'park' });
    w.onmessage = (e: MessageEvent<ParkMade>) => this.came(e.data);
    w.onerror = () => {
      // (A phone out of memory ends it. What it had in hand is asked for again by whoever still wants it.)
      this.worker = null;
      this.asked.clear();
      w.terminate();
    };
    return (this.worker = w);
  }

  private came(m: ParkMade): void {
    this.asked.delete(m.key);
    if (!m.bytes) {
      console.warn(`The park couldn’t make ${m.key.slice(0, 40)}: ${m.failed}`);
      this.failed.add(m.key);
      return;
    }
    const [baked] = decodeModels(new Uint8Array(m.bytes));
    this.made.set(m.key, dressed(baked!));
    if (m.key.startsWith('coaster:')) {
      this.coasters.push(m.key);
      if (this.coasters.length > KEEP) this.made.delete(this.coasters.shift()!);
    }
    this.onCame?.();
  }

  dispose(): void {
    this.worker?.terminate();
    this.worker = null;
  }
}

/** After dark all of a ride is seen by its lamps: every face shines a little in its own colour. */
const LAMPLIT = OWN_GLOW + 0.17;

/** On the park's own grass, every colour its own. */
export function dressed(m: BakedModel): ModelData {
  const of: Parameters<typeof buildHandModel>[1] = { W: m.w, D: m.d, seed: 0, lit: 0.6, mirror: false, base: null, own: ['sign', 'awning'] }; // prettier-ignore
  const made = buildHandModel(m, of);
  for (let i = 0; i < made.emi.length; i++) if (made.emi[i] === 0) made.emi[i] = LAMPLIT;
  return made;
}

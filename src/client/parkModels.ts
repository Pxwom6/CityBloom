import type { ParkKind } from '../data/park';
import type { BakedModel } from '../models/baked';
import { decodeModels } from '../models/codec';
import { buildHandModel } from '../render/assets/handmade';
import { OWN_GLOW, type ModelData } from '../render/assets/builder';
import { boxOf, siteOf, type ParkThing } from '../sim/park/plan';
import type { ParkJob, ParkMade } from './parkWorker';

/** As many coasters as are remembered: one being bent by a finger is another at every move. */
const KEEP = 12;

export type Wanted = Pick<ParkThing, 'kind' | 'ring' | 'look' | 'w' | 'd'> & {
  /** A coaster's: where it has no legs (`standsOver`). */
  off?: readonly number[];
};

/**
 * What stands under a coaster, in its own metres (x0, z0, x1, z1, one after another): it goes over that without a leg.
 * (One came down in the middle of the dodgems, and they drove through it.)
 */
export function standsOver(things: Iterable<ParkThing>, t: ParkThing): number[] {
  const out: number[][] = [];
  const mine = boxOf(t);
  for (const o of things) {
    if (o.kind === 'coaster') continue;
    const b = boxOf(o);
    if (b.u0 >= mine.u1 || b.u1 <= mine.u0 || b.v0 >= mine.v1 || b.v1 <= mine.v0) continue;
    const [u0, u1, v0, v1] = [b.u0 - t.u, b.u1 - t.u, b.v0 - t.v, b.v1 - t.v];
    // (The other way round than `spin`.)
    if (t.turn === 0) out.push([u0, v0, u1, v1]);
    else if (t.turn === 1) out.push([v0, -u1, v1, -u0]);
    else if (t.turn === 2) out.push([-u1, -v1, -u0, -v0]);
    else out.push([-v1, u0, -v0, u1]);
  }
  // (The same ones in whatever order they were built.)
  return out.sort((a, b) => a[0]! - b[0]! || a[1]! - b[1]!).flat();
}

const ringOf = (t: Wanted) => `coaster:${t.look}:${JSON.stringify(t.ring)}`;
const OVER = ' over ';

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
  /** The last one that was made of each coaster, wherever its legs are. */
  private latest = new Map<string, ModelData>();
  onCame: (() => void) | null = null;

  /** What a thing's model goes by. */
  static key(t: Wanted): string {
    if (t.kind !== 'coaster') return t.kind;
    return `${ringOf(t)}${t.off?.length ? OVER + t.off.join() : ''}`;
  }
  has(t: Wanted): boolean {
    return this.made.has(ParkModels.key(t));
  }

  get(t: Wanted): ModelData | null {
    const key = ParkModels.key(t);
    const had = this.made.get(key);
    if (had) {
      // (Whatever stands in the park is asked for whenever something changes there: the others go first.)
      const at = this.coasters.indexOf(key);
      if (at >= 0) this.coasters.push(...this.coasters.splice(at, 1));
      return had;
    }
    if (!this.asked.has(key) && !this.failed.has(key)) this.ask(key, t);
    // (Something was put under it, and its legs are on their way: till then it stands as it stood.)
    return (t.kind === 'coaster' && this.latest.get(ringOf(t))) || null;
  }

  /** Is anything still being made? */
  get busy(): boolean {
    return this.asked.size > 0;
  }

  private ask(key: string, t: Wanted): void {
    this.asked.add(key);
    const [w, d] = siteOf(t);
    const job: ParkJob =
      t.kind === 'coaster' ? { key, ring: t.ring!, look: t.look ?? 'noodle', w, d, off: t.off ?? [] } : { key, kind: t.kind as ParkKind | 'gate' }; // prettier-ignore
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
    const model = dressed(baked!);
    this.made.set(m.key, model);
    if (m.key.startsWith('coaster:')) {
      this.coasters.push(m.key);
      const ring = (key: string) => key.split(OVER)[0]!;
      this.latest.set(ring(m.key), model);
      if (this.coasters.length > KEEP) {
        const old = this.coasters.shift()!;
        this.made.delete(old);
        if (!this.coasters.some((k) => ring(k) === ring(old))) this.latest.delete(ring(old));
      }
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

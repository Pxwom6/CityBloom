import { POOL } from '../../render/high/models';
import { BASIN, type HighPlan } from '../../render/high/plan';
import type { HighEffects } from '../../render/high/show';
import type { Post } from '../solid';
import { by } from './play';

/**
 * What stands in the way on the High Street for whoever walks there: all of it round. What gets out of the way of an engine
 * is moved with it, frame by frame.
 */
const HOP = 0.75;

export class Solids {
  readonly posts: Post[] = [];
  private plan: HighPlan | null = null;
  private tables: Post[] = [];
  private bollards: Post[] = [];
  private fountain: Post | null = null;

  update(fx: HighEffects): void {
    const { plan } = fx;
    if (plan !== this.plan) this.lay(plan, fx);
    if (!plan || !fx.shut) return;
    for (const [i, t] of plan.tables.entries()) {
      const p = this.tables[i];
      const out = Math.max(0, fx.hop(i)) * HOP;
      if (p) Object.assign(p, { x: t.x + t.out.x * out, z: t.z + t.out.z * out });
    }
    for (const [i, b] of plan.bollards.entries()) {
      const p = this.bollards[i];
      if (p) p.y1 = fx.bollardUp(i) ? b.y + 1 : b.y - 1;
    }
    if (this.fountain && plan.fountain) this.fountain.y1 = plan.fountain.y + (fx.fountainUp ? POOL.top : -1);
  }

  private lay(plan: HighPlan | null, fx: HighEffects): void {
    this.plan = plan;
    this.posts.length = 0;
    this.tables = [];
    this.bollards = [];
    this.fountain = null;
    if (!plan) return;
    const put = (o: { x: number; z: number }, y: number, r: number, high: number): Post => {
      const p = { x: o.x, z: o.z, r, y0: y - 0.5, y1: y + high };
      this.posts.push(p);
      return p;
    };
    for (const p of plan.poles) put(p, p.y, 0.12, p.h);
    for (const b of plan.benches) for (const u of [-0.6, 0, 0.6]) put(by(b, u, 0.04), b.y, 0.26, 0.95);
    if (plan.clock) {
      const c = plan.clock;
      for (const u of [-1.05, 1.05]) for (const w of [-c.half, c.half]) put(by(c, u, w), c.y, 0.3, 4.4);
    }
    if (!fx.shut) return;
    for (const t of plan.tubs) for (const u of [-0.4, 0, 0.4]) put(by(t, u, 0), t.y, 0.33, 0.9);
    // (Its chairs are for stepping between.)
    this.tables = plan.tables.map((t) => put(t, t.y, 0.42, 2));
    this.bollards = plan.bollards.map((b) => put(b, b.y, 0.14, -1));
    for (const s of plan.stalls) for (const u of [-1, -0.33, 0.33, 1]) put(by(s, u, -0.68), s.y, 0.38, 2);
    if (plan.busker) put(plan.busker, plan.busker.y, 0.5, 1.2);
    if (plan.fountain) this.fountain = put(plan.fountain, plan.fountain.y, BASIN, POOL.top);
  }
}

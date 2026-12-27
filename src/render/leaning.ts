import type { ModelData } from './assets/builder';

/**
 * A model that leans (the mayor's house, docs/plans/mayors-house.md): everything on its site as far to the side as it is
 * high, by so many metres for every metre up. What lies on the ground stays where it is.
 */

/** One level of detail of it. */
function tilted(m: ModelData, k: number): ModelData {
  const [pos, nrm] = [m.pos.slice(), m.nrm.slice()];
  for (let i = 0; i < pos.length; i += 3) {
    pos[i]! += pos[i + 1]! * k;
    const [x, y, z] = [nrm[i]!, nrm[i + 1]! - nrm[i]! * k, nrm[i + 2]!];
    const l = Math.hypot(x, y, z) || 1;
    nrm.set([x / l, y / l, z / l], i);
  }
  const { col, emi, height, win, winChance, shade, pane, rim, turning } = m;
  return { pos, nrm, col, emi, height, win, winChance, shade, pane, rim, turning };
}

/** As the look it leans from, it paints each level the first time that is drawn. */
class Leaning implements ModelData {
  readonly distant?: boolean;
  readonly hand?: string;
  readonly trees?: Float32Array;
  readonly stacks?: Float32Array;
  readonly turns?: ModelData['turns'];
  private readonly made: ModelData[] = [];

  constructor(
    private readonly of: ModelData,
    private readonly k: number,
  ) {
    this.distant = of.distant ?? !!of.far;
    this.hand = of.hand;
    this.trees = of.trees;
    this.stacks = of.stacks?.map((v, i, all) => (i % 3 ? v : v + all[i + 1]! * k));
    this.turns = of.turns?.map((t) => ({
      ...t,
      at: [t.at[0] + t.at[1] * k, t.at[1], t.at[2]] as typeof t.at,
    }));
  }

  private level(i: number, m: ModelData | undefined): ModelData {
    return (this.made[i] ??= tilted(m ?? this.of, this.k));
  }
  private get near(): ModelData {
    return this.level(0, this.of);
  }
  get far(): ModelData {
    return this.level(1, this.of.far);
  }
  get sky(): ModelData {
    return this.level(2, this.of.sky);
  }
  get waiting() {
    return this.of.waiting;
  }
  get height(): number {
    return this.of.height;
  }
  get pos(): Float32Array {
    return this.near.pos;
  }
  get nrm(): Float32Array {
    return this.near.nrm;
  }
  get col(): Float32Array {
    return this.near.col;
  }
  get emi(): Float32Array {
    return this.near.emi;
  }
  get win() {
    return this.near.win;
  }
  get winChance() {
    return this.near.winChance;
  }
  get shade() {
    return this.near.shade;
  }
  get pane() {
    return this.near.pane;
  }
  get rim() {
    return this.near.rim;
  }
  get turning() {
    return this.near.turning;
  }
}

const made = new WeakMap<ModelData, Map<number, ModelData>>();

/** The model, leaning by `k` metres to the side for every metre up. Made once. */
export function leant(m: ModelData, k: number): ModelData {
  let all = made.get(m);
  if (!all) made.set(m, (all = new Map()));
  let l = all.get(k);
  if (!l) all.set(k, (l = new Leaning(m, k)));
  return l;
}

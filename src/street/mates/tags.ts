import { Vector3, type PerspectiveCamera } from 'three';

/** A name over somebody, or at the edge of the picture pointing at them. */
export interface TagWants {
  id: number;
  name: string;
  colour: string;
  x: number;
  y: number;
  z: number;
  /** Beside the name: how far off they are, or null. */
  note: string | null;
  /** Point at them from the edge when they aren't in the picture. */
  edge: boolean;
  /** Fainter: far off. */
  dim: boolean;
  /** How far off (m): of two at the same edge the nearer has the better place. */
  off: number;
  /** So far up (px): another name hangs there. */
  up?: number;
}

interface Tag {
  el: HTMLDivElement;
  name: HTMLElement;
  note: HTMLElement;
  arrow: HTMLElement;
  emote: { el: HTMLDivElement; until: number } | null;
  wide: number;
  said: string;
  shown: { x: number; y: number } | null;
  /** The edge they are pointed at from: left (-1) or right (1). */
  side: -1 | 1;
}

/** How high a name is, and how far it keeps from a button (px). */
const TALL = 27;
const GAP = 4;

const v = new Vector3();
/** Room at the picture's edges for what stands there (px): the buttons at the top, thumbs at the sides. */
const EDGE = { x: 58, top: 74, foot: 46 };
/** Names at an edge keep above the thumbs (a share of the height) and clear of each other (px). */
const LOWEST = 0.5;
const APART = 31;
const EMOTE_MS = 3200;
/** A name is so high, and keeps so far from a card (px). */
const NAME = { high: 28, off: 8 };

/** Something on the screen that a name would be hidden by: a card, a button (px of the picture). */
export interface Cover {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/**
 * Where a name goes that would be under a card: beside it, on the nearer side with room, or else below it.
 * Null: it isn't in anybody's way.
 */
function clear(c: Cover, x: number, y: number, half: number, w: number) {
  const { high, off } = NAME;
  if (y < c.top - off || y - high > c.bottom + off || x + half < c.left - off || x - half > c.right + off)
    return null;
  const left = c.left - off - half;
  const right = c.right + off + half;
  const [near, far] = x - left < right - x ? [left, right] : [right, left];
  const at = [near, far].find((n) => n - half >= off && n + half <= w - off);
  return at === undefined ? { x, y: c.bottom + off + high, below: true } : { x: at, y, below: false };
}

/** Friends' names over the street and the city, as the page's own words (never as markup). */
export class Tags {
  private readonly layer: HTMLDivElement;
  private readonly tags = new Map<number, Tag>();
  /** The buttons and cards over the street: no name under any of them. */
  around: readonly Cover[] = [];

  constructor(canvas: HTMLCanvasElement) {
    const host = canvas.parentElement ?? document.body;
    this.layer = document.createElement('div');
    this.layer.className = 'mate-tags';
    this.layer.dataset.testid = 'mate-tags';
    host.insertBefore(this.layer, canvas.nextSibling);
  }

  private tag(w: TagWants): Tag {
    let t = this.tags.get(w.id);
    if (t) return t;
    const el = document.createElement('div');
    el.className = 'mate-tag';
    const make = (kind: string) => {
      const e = document.createElement(kind === 'name' ? 'b' : 'span');
      e.className = `mate-${kind}`;
      el.appendChild(e);
      return e;
    };
    t = {
      ...{ el, arrow: make('arrow'), name: make('name'), note: make('note') },
      ...{ emote: null, wide: 0, said: '', shown: null, side: 1 },
    };
    el.style.display = 'none';
    this.layer.appendChild(el);
    this.tags.set(w.id, t);
    return t;
  }

  /** `under`: a card, which names in the picture step out from beside. */
  update(
    wants: readonly TagWants[],
    camera: PerspectiveCamera,
    w: number,
    h: number,
    now: number,
    under: Cover | null = null,
  ): void {
    const keep = new Set<number>();
    const taken: Record<-1 | 1, number[]> = { [-1]: [], 1: [] };
    for (const want of [...wants].sort((a, b) => a.off - b.off)) {
      keep.add(want.id);
      const t = this.tag(want);
      const said = `${want.name}|${want.note ?? ''}|${want.colour}`;
      if (said !== t.said) {
        t.said = said;
        t.name.textContent = want.name;
        t.note.textContent = want.note ?? '';
        t.note.hidden = !want.note;
        t.el.style.setProperty('--player', want.colour);
        t.wide = 0;
      }
      this.place(t, want, camera, w, h, taken, under);
      if (t.emote && now > t.emote.until) {
        t.emote.el.remove();
        t.emote = null;
      }
    }
    for (const [id, t] of this.tags)
      if (!keep.has(id)) {
        t.el.remove();
        this.tags.delete(id);
      }
  }

  /** From here down, the first place where a name isn't on another's. */
  private free(t: Tag, x: number, y: number, half: number): number {
    const others = [...this.tags.values()].filter(
      (o) => o !== t && o.shown && Math.abs(o.shown.x - x) < half + o.wide / 2,
    );
    for (let k = 0; k <= others.length; k++) {
      const on = others.find((o) => Math.abs(o.shown!.y - y) < NAME.high);
      if (!on) break;
      y = on.shown!.y + APART;
    }
    return y;
  }

  private place(
    t: Tag,
    want: TagWants,
    camera: PerspectiveCamera,
    w: number,
    h: number,
    taken: Record<-1 | 1, number[]>,
    under: Cover | null,
  ): void {
    v.set(want.x, want.y, want.z).applyMatrix4(camera.matrixWorldInverse);
    const behind = v.z > -0.3;
    const depth = Math.max(0.3, Math.abs(v.z));
    const up = Math.tan((camera.fov * Math.PI) / 360);
    const nx = v.x / (depth * up * camera.aspect);
    const ny = v.y / (depth * up);
    const out = behind || Math.abs(nx) > 1 || Math.abs(ny) > 1;
    const { el } = t;
    if (out && !want.edge) {
      if (el.style.display !== 'none') el.style.display = 'none';
      t.shown = null;
      return;
    }
    if (el.style.display) el.style.display = '';
    el.dataset.dim = want.dim ? '1' : '';
    if (!t.wide) t.wide = el.offsetWidth || 60;
    const half = t.wide / 2;
    let x = ((nx + 1) / 2) * w;
    let y = ((1 - ny) / 2) * h;
    const side = Math.min(w / 2, EDGE.x + half);
    if (out) {
      // At the side they are nearer by (it doesn't flutter for one straight behind), above the player's thumbs. The arrow
      // points outwards, and turns down the more behind they are; straight up or down is for another floor.
      if (Math.abs(v.x) > 0.1 * Math.hypot(v.x, v.z)) t.side = v.x > 0 ? 1 : -1;
      const over = !behind && Math.abs(nx) <= 1;
      const down = over
        ? -Math.sign(ny) * (Math.PI / 2)
        : Math.max(0, Math.atan2(Math.abs(v.x), -v.z) - Math.PI / 2);
      t.arrow.style.transform = `rotate(${(t.side > 0 ? down : Math.PI - down).toFixed(2)}rad)`;
      x = t.side > 0 ? w - side : side;
      const low = h * LOWEST;
      y = Math.max(EDGE.top, Math.min(low, h * (0.38 + (0.12 * down) / (Math.PI / 2))));
      const spots = taken[t.side];
      const free = (at: number) => spots.every((o) => Math.abs(o - at) >= APART);
      for (let k = 1; !free(y) && k < 12; k++) {
        const near = [y - k * APART, y + k * APART].find((at) => at >= EDGE.top && at <= low && free(at));
        if (near !== undefined) y = near;
      }
      // (No room left: those are the farthest ones, and the panel has them.)
      if (!free(y)) {
        el.style.display = 'none';
        t.shown = null;
        return;
      }
      spots.push(y);
    }
    el.dataset.edge = out ? '1' : '';
    x = Math.max(side, Math.min(w - side, x));
    y = Math.max(EDGE.top, Math.min(h - EDGE.foot, y - (out ? 0 : (want.up ?? 0))));
    // (A card is stepped round as one, side by side or in a row below it; then off any button.)
    const off = under && !out ? clear(under, x, y, half, w) : null;
    if (off) {
      ({ x, y } = off);
      if (off.below) y = this.free(t, x, y, half);
    }
    [x, y] = this.beside(x, y, half, w, h);
    t.shown = { x, y };
    el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
  }

  /** Out from under a button, the shortest way there is; `y` is the foot of the name, `half` half its width. */
  private beside(x: number, y: number, half: number, w: number, h: number): [number, number] {
    const { around } = this;
    const hit = (px: number, py: number) =>
      around.some((b) => px + half > b.left && px - half < b.right && py > b.top && py - TALL < b.bottom);
    if (!hit(x, y)) return [x, y];
    let best: [number, number] = [x, y];
    let least = Infinity;
    for (const b of around)
      for (const [px, py] of [
        [x, b.top - GAP],
        [x, b.bottom + TALL + GAP],
        [b.left - half - GAP, y],
        [b.right + half + GAP, y],
      ] as const) {
        const far = Math.hypot(px - x, py - y);
        const seen = px > half && px < w - half && py > TALL && py < h;
        if (far < least && seen && !hit(px, py)) [best, least] = [[px, py], far];
      }
    return best;
  }

  /** One of the set reactions, over their name for a moment. False: they have no name on show. */
  emote(id: number, e: string, now: number): boolean {
    const t = this.tags.get(id);
    if (!t) return false;
    t.emote?.el.remove();
    const el = document.createElement('div');
    el.className = 'mate-emote';
    el.textContent = e;
    t.el.appendChild(el);
    t.emote = { el, until: now + EMOTE_MS };
    return true;
  }

  /** Where each name is on the screen (tests). */
  shown(): Record<number, { x: number; y: number; edge: boolean; text: string }> {
    const out: Record<number, { x: number; y: number; edge: boolean; text: string }> = {};
    for (const [id, t] of this.tags)
      if (t.shown) out[id] = { ...t.shown, edge: !!t.el.dataset.edge, text: t.el.textContent ?? '' };
    return out;
  }

  dispose(): void {
    this.layer.remove();
    this.tags.clear();
  }
}

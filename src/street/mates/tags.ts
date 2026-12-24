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
}

const v = new Vector3();
/** Room at the picture's edges for what stands there (px): the buttons at the top, thumbs at the sides. */
const EDGE = { x: 58, top: 74, foot: 46 };
const EMOTE_MS = 3200;

/** Friends' names over the street and the city, as the page's own words (never as markup). */
export class Tags {
  private readonly layer: HTMLDivElement;
  private readonly tags = new Map<number, Tag>();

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
      ...{ emote: null, wide: 0, said: '', shown: null },
    };
    el.style.display = 'none';
    this.layer.appendChild(el);
    this.tags.set(w.id, t);
    return t;
  }

  update(wants: readonly TagWants[], camera: PerspectiveCamera, w: number, h: number, now: number): void {
    const keep = new Set<number>();
    for (const want of wants) {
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
      this.place(t, want, camera, w, h);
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

  private place(t: Tag, want: TagWants, camera: PerspectiveCamera, w: number, h: number): void {
    v.set(want.x, want.y, want.z).applyMatrix4(camera.matrixWorldInverse);
    const behind = v.z > -0.3;
    const depth = Math.max(0.3, Math.abs(v.z));
    const up = Math.tan((camera.fov * Math.PI) / 360);
    let nx = v.x / (depth * up * camera.aspect);
    let ny = v.y / (depth * up);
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
    if (out) {
      // Straight behind reads as down there: to the side they are nearer by, at the height of the eye.
      if (behind) ny = Math.min(ny, -0.2);
      const long = Math.max(Math.abs(nx), Math.abs(ny), 1e-3);
      nx /= long;
      ny /= long;
      x = ((nx + 1) / 2) * w;
      y = ((1 - ny) / 2) * h;
      t.arrow.style.transform = `rotate(${Math.atan2(-ny * h, nx * w).toFixed(2)}rad)`;
    }
    el.dataset.edge = out ? '1' : '';
    const side = Math.min(w / 2, EDGE.x + half);
    x = Math.max(side, Math.min(w - side, x));
    y = Math.max(EDGE.top, Math.min(h - EDGE.foot, y));
    t.shown = { x, y };
    el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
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

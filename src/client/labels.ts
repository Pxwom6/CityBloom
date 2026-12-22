import { Vector3 } from 'three';
import type { Game } from '../game';
import { LabelLayout, type LabelView, type Spot } from './labelLayout';

/** The names are chosen again after this many frames, and at least this long (ms). */
const CHOOSE = { frames: 6, ms: 80 };

/** Where along a road its name may stand, the best first. */
const SPOTS = [0.5, 0.3, 0.7];

/**
 * Street-name labels on the map at close zoom: one per street near the view centre, on the part of
 * it nearest the centre that no building hides, turned along the road. A plain DOM layer: the names are
 * chosen a few times a second and placed every frame (`LabelLayout`), so they move with the map.
 */
export class StreetLabels {
  private root: HTMLDivElement;
  private pool = new Map<number, HTMLDivElement>();
  private spare: HTMLDivElement[] = [];
  private frame = CHOOSE.frames;
  private chosenAt = 0;
  private layout = new LabelLayout();
  /** The canvas's place on the page, read when the names are chosen (never every frame). */
  private rect = { left: 0, top: 0, width: 1, height: 1 };
  enabled = true;
  private v = new Vector3();
  private view: LabelView;

  constructor(private game: Game) {
    this.root = document.createElement('div');
    this.root.className = 'street-labels';
    this.root.setAttribute('aria-hidden', 'true');
    game.renderer.canvas.parentElement!.appendChild(this.root);
    this.view = {
      width: 1,
      height: 1,
      project: (x, y, z) => {
        this.v.set(x, y, z).project(game.renderer.camera);
        if (this.v.z > 1) return null;
        return { x: ((this.v.x + 1) / 2) * this.rect.width, y: ((1 - this.v.y) / 2) * this.rect.height };
      },
      covered: (x, y) =>
        game.renderer.buildingOver((x / this.rect.width) * 2 - 1, 1 - (y / this.rect.height) * 2),
    };
  }

  update(): void {
    // Photo mode hides them at once rather than on the next refresh.
    const display = this.game.photo ? 'none' : '';
    if (this.root.style.display !== display) this.root.style.display = display;
    const now = performance.now();
    if (++this.frame >= CHOOSE.frames && now - this.chosenAt >= CHOOSE.ms) {
      this.frame = 0;
      this.chosenAt = now;
      this.choose();
    }
    if (this.layout.count === 0 && this.pool.size === 0) return;
    const placed = this.layout.place(this.view);
    const shown = new Set<number>();
    for (const p of placed) {
      shown.add(p.id);
      let d = this.pool.get(p.id);
      if (!d) {
        d = this.spare.pop();
        if (!d) {
          d = document.createElement('div');
          d.className = 'street-label';
          this.root.appendChild(d);
        }
        d.style.display = 'block';
        this.pool.set(p.id, d);
      }
      if (d.textContent !== p.name) d.textContent = p.name;
      const x = (this.rect.left + p.x).toFixed(1);
      const y = (this.rect.top + p.y).toFixed(1);
      d.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${p.angle.toFixed(1)}deg)`;
    }
    for (const [id, d] of this.pool) {
      if (shown.has(id)) continue;
      d.style.display = 'none';
      this.pool.delete(id);
      this.spare.push(d);
    }
  }

  private choose(): void {
    const r = this.game.renderer;
    const cam = r.controller.current;
    if (!(this.enabled && cam.distance < 330 && this.game.overlay.active === null) || this.game.photo) {
      this.layout.clear();
      return;
    }
    const w = this.game.world;
    const target = r.controller.target;
    this.rect = r.canvas.getBoundingClientRect();
    this.view.width = this.rect.width;
    this.view.height = this.rect.height;
    const near: { s: Spot; d: number }[] = [];
    for (const seg of w.netState.segments.values()) {
      if (seg.type === 'highway' || seg.type === 'ramp') continue;
      const c = w.net.curve(seg.id);
      if (c.length <= 30) continue;
      const name = this.game.names.street(seg.id);
      for (const [k, at] of SPOTS.entries()) {
        const along = c.length * at;
        const m = c.pointAt(along);
        const d = Math.hypot(m.x - target.x, m.z - target.z);
        if (d >= cam.distance * 1.3) continue;
        const t = c.tangentAt(along);
        const y = w.roadHeight(seg.id, along, m.x, m.z) + 0.5;
        const id = seg.id * SPOTS.length + k;
        // (The middle of a block is best: its other spots only when a building hides that one.)
        near.push({ s: { id, name, x: m.x, y, z: m.z, tx: t.x, tz: t.z }, d: d + (k ? 60 : 0) });
      }
    }
    near.sort((a, b) => a.d - b.d);
    this.layout.choose(
      near.map((n) => n.s),
      this.view,
    );
  }
}

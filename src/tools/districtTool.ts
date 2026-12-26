import type { Vec2 } from '../sim/geom';
import type { Game } from '../game';
import { districtColour } from '../client/districtView';
import { DragPath, nextStroke } from './strokes';
import type { Tool, ToolPointer } from './tool';

/**
 * District painting (M21): a round brush along the drag, one undo step per drag. `district` is the
 * one being painted, 0 erases, and 'new' starts a district where the stroke begins, named after the
 * neighbourhood there.
 */
export class DistrictTool implements Tool {
  readonly id = 'district';
  readonly brush = 'drag';
  district: number | 'new' = 'new';
  radius = 48;
  private painting = false;
  private last: Vec2 | null = null;
  private stroke = 0;
  /** The stroke whose refusal has been shown. */
  private told = 0;
  private readonly path: DragPath;
  /** A new district on its way: the drag so far, painted when it has its number. */
  private waiting: Vec2[] | null = null;
  /** The district this tool made last, and the page's count of changes to them then: it may not have heard of it yet. */
  private made = { id: 0, version: 0 };

  constructor(private game: Game) {
    this.path = new DragPath(
      () => !!game.net,
      (points) => this.paint(points),
    );
  }

  /** While a district's colours are being chosen, a drag moves the map to look at them. */
  get usesLeftDrag(): boolean {
    return !this.game.districts.painting;
  }

  /** Has the district in hand gone: undone, or dissolved by a friend? */
  private get gone(): boolean {
    const { district: d, made } = this;
    const w = this.game.world;
    if (typeof d !== 'number' || d === 0 || w.districts.has(d)) return false;
    return d !== made.id || w.districtsVersion > made.version;
  }

  activate(): void {
    if (this.gone) this.district = 'new';
    this.game.districts.selected = typeof this.district === 'number' ? this.district : 0;
    // The panel comes with the tool, for names, figures and policies.
    if (this.game.panel !== 'districts') this.game.openPanel('districts');
  }

  deactivate(): void {
    // The panel goes with the tool, so it doesn't cover the map for the next one.
    this.game.closePanel('districts');
    this.stop();
    this.game.renderer.ghost.showBrush(null, 1);
    this.game.setHint(null);
  }

  cancel(): boolean {
    const was = this.painting;
    this.stop();
    return was;
  }

  private stop(): void {
    this.painting = false;
    this.path.end();
  }

  /** The neighbourhood's name, numbered if a district already has it ("Southmead 2"). */
  defaultName(at: Vec2): string {
    const base = this.game.names.generatedNeighbourhood(at.x, at.z);
    const taken = new Set([...this.game.world.districts.values()].map((d) => d.name));
    if (!taken.has(base)) return base;
    let n = 2;
    while (taken.has(`${base} ${n}`)) n++;
    return `${base} ${n}`;
  }

  /** Pick the district to paint (0 erases, 'new' starts one with the next stroke). */
  pick(d: number | 'new'): void {
    this.path.flush();
    this.district = d;
    this.game.districts.selected = typeof d === 'number' ? d : 0;
    this.game.notify();
  }

  /** Paint along a line, in one command. */
  private paint(points: Vec2[]): number {
    const { district, stroke } = this;
    if (district === 'new') return 0;
    void this.game
      .dispatch({
        type: 'paintDistrict',
        district,
        area: { kind: 'brush', points, radius: this.radius },
        stroke,
      })
      .then((r) => {
        // (Going over what is painted already is no mistake.) A drag paints every few metres: say it once.
        if (r.ok || r.reason === 'Already part of this district' || r.reason === 'No district here') return;
        if (this.told === stroke) return;
        this.told = stroke;
        this.game.audio?.play('error');
        this.game.toast(r.reason, 'bad', 3000);
      });
    return 1;
  }

  pointerDown(p: ToolPointer): void {
    if (p.button !== 0 || !p.ground || this.waiting || this.game.districts.painting) return;
    this.path.end();
    if (this.gone) this.pick('new');
    const at = { x: p.ground.x, z: p.ground.z };
    this.stroke = nextStroke();
    this.last = at;
    this.painting = true;
    if (this.district === 'new') void this.create(at);
    else this.path.start(at);
    this.game.audio?.play('zone');
  }

  /** A new district, which takes the name the map already gives this place. */
  private async create(at: Vec2): Promise<void> {
    const { game } = this;
    const line = (this.waiting = [at]);
    const name = this.defaultName(at);
    const r = await game.dispatch({ type: 'createDistrict', name });
    this.waiting = null;
    if (!r.ok) {
      this.painting = false;
      game.toast(r.reason, 'bad');
      return;
    }
    const id = r.created![0]!;
    this.made = { id, version: game.world.districtsVersion };
    this.pick(id);
    // (A weekly challenge numbers its districts, and nobody renames them there.)
    game.toast(
      game.challengeDef ? 'New district made' : `New district: ${name}. Rename it in the Districts panel.`,
      'ok',
      3000,
    );
    // What was drawn while it was on its way, and no further if the finger has lifted since.
    this.path.start(at);
    for (const q of line.slice(1)) this.path.to(q);
    if (!this.painting) this.path.end();
  }

  pointerMove(p: ToolPointer): void {
    const w = this.game.world;
    if (this.game.districts.painting) {
      this.game.renderer.ghost.showBrush(null, 1);
      this.game.setHint(null);
      return;
    }
    const d = typeof this.district === 'number' ? w.districts.get(this.district) : undefined;
    this.game.renderer.ghost.showBrush(
      p.ground,
      this.radius,
      this.district === 0 ? '#ffffff' : d ? districtColour(d.color) : '#ffffff',
    );
    const what =
      this.district === 0
        ? 'Erase districts'
        : d
          ? `Paint ${d.name}`
          : `New district${p.ground && !this.game.challengeDef ? `: ${this.defaultName(p.ground)}` : ''}`;
    this.game.setHint({
      x: p.clientX,
      y: p.clientY,
      text: `${what} · brush ${this.radius} m ([ ])`,
      tone: 'info',
    });
    if (!this.painting || !p.ground || !this.last) return;
    if (Math.hypot(p.ground.x - this.last.x, p.ground.z - this.last.z) < this.radius / 3) return;
    this.last = { x: p.ground.x, z: p.ground.z };
    if (this.waiting) this.waiting.push(this.last);
    else this.path.to(this.last);
  }

  pointerUp(p?: ToolPointer): void {
    this.stop();
    // As the zone brush: a finger that has lifted is nowhere.
    if (p?.type !== 'touch') return;
    this.game.renderer.ghost.showBrush(null, 1);
    this.game.setHint(null);
  }

  /** The press was taken over (a pinch, a system gesture): no further. */
  pointerCancel(): void {
    this.stop();
  }

  key(e: KeyboardEvent): boolean {
    this.path.flush();
    if (e.code === 'BracketLeft') this.radius = Math.max(16, this.radius - 16);
    else if (e.code === 'BracketRight') this.radius = Math.min(192, this.radius + 16);
    else return false;
    this.game.notify();
    return true;
  }
}

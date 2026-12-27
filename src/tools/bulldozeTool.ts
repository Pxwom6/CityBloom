import type { BulldozeTarget, Command } from '../sim/commands';
import type { Game } from '../game';
import type { Vec2 } from '../sim/geom';
import { along, footprint, type Tool, type ToolPointer, type ToolQuestion } from './tool';
import { CIVIC } from '../data/civic';
import { nameInSentence } from '../ui/warWords';

/** What there is to clear: a road, a building, a stop, or something in the theme park. */
type Target = BulldozeTarget | { kind: 'park'; id: number };
const clearing = (t: Target): Command =>
  t.kind === 'park' ? { type: 'removeRide', id: t.id } : { type: 'bulldoze', target: t };

/** Click a building, civic building or road to demolish it. Hovering shows what would go. */
export class BulldozeTool implements Tool {
  readonly id = 'bulldoze';
  readonly usesLeftDrag = false;
  readonly clickOnly = true;
  private hover: string | null = null;
  private hoverInfo: string | null = null;
  private seq = 0;
  /** The question a finger's tap put (clear this?), while it is open. */
  private asked: ToolQuestion | null = null;

  constructor(private game: Game) {}

  activate(): void {}

  /** Take back the question a tap put: the tool was left, or the finger moved on. */
  private dropQuestion(): void {
    if (this.asked && this.game.question === this.asked) {
      this.game.question = null;
      this.game.notify();
    }
    this.asked = null;
  }

  deactivate(): void {
    this.dropQuestion();
    // A preview still on its way back must not draw a hint on the next tool (P11).
    this.seq++;
    this.hover = null;
    this.game.renderer.ghost.highlightSegment(null, 0);
    this.game.renderer.ghost.showSelection(null);
    this.game.setHint(null);
  }

  cancel(): boolean {
    if (!this.asked || this.game.question !== this.asked) return false;
    this.game.answer(false);
    return true;
  }

  private pick(p: ToolPointer): Target | null {
    // A finger just beside a small building still means it (a mouse points exactly).
    const r = this.game.renderer;
    const hitB = p.type === 'touch' ? r.pickNear(p.clientX, p.clientY) : r.pick(p.clientX, p.clientY);
    if (hitB?.kind === 'civic' || hitB?.kind === 'building') return { kind: hitB.kind, id: hitB.id };
    if (hitB?.kind === 'park') return { kind: 'park', id: hitB.id };
    if (!p.ground) return null;
    const stop = this.game.world.stopAt(p.ground.x, p.ground.z, 8);
    if (stop) return { kind: 'stop', id: stop.id };
    const net = this.game.world.net;
    const hit = net.nearestSegment(p.ground, 14);
    if (!hit || hit.d > net.halfWidth(hit.seg) + 1) return null;
    return { kind: 'segment', id: hit.seg };
  }

  private describe(t: Target, refund: number, buildings: number): string {
    const money = refund > 0 ? ` · refund $${refund.toLocaleString('en-US')}` : '';
    if (t.kind === 'segment')
      return `Bulldoze ${this.strolls(t) ? 'a piece of your High Street' : 'road'}${money}${buildings ? ` · demolishes ${buildings} building${buildings > 1 ? 's' : ''}` : ''}`;
    if (t.kind === 'stop') return `Remove ${this.stopName(t.id)}${money}`;
    if (t.kind === 'park') return `Take away ${this.nameOf(t)}${money}`;
    if (t.kind === 'civic')
      return `Bulldoze ${CIVIC.get(this.game.world.civics.get(t.id)?.def ?? '')?.name ?? 'building'}${money}${this.cutsOff(t.id) ? ' · cuts off the place its boats go to' : ''}`;
    return 'Bulldoze building';
  }

  /** A piece of the High Street: what was paid for goes with it. */
  private strolls(t: Target): boolean {
    return t.kind === 'segment' && !!this.game.world.netState.segments.get(t.id)?.high;
  }

  /** (A bus stop may stand right beside a tram stop.) */
  private stopName(id: number): string {
    return this.game.world.stops.get(id)?.tram ? 'tram stop' : 'bus stop';
  }

  /** Would a ferry pier's going leave roads with no way to the highway (City Life)? */
  private cutsOff(id: number): boolean {
    const w = this.game.world;
    const { over, of } = w.roadIslands();
    if (!over.size) return false;
    // Which side of the water a pier is on: one of the stretches only boats reach, or the highway's own.
    const side = (pier: number): number | null => {
      const road = w.roadBy(pier);
      return road === null || of.has(road) ? null : (over.get(road) ?? 0);
    };
    const line = w.lines.find((l) => l.mode === 'ferry' && l.stops.includes(id));
    const mine = side(id);
    if (!line || mine === null) return false;
    const others = line.stops.filter((s) => s !== id).map(side);
    return !others.includes(mine) && others.some((s) => s !== null && s !== mine);
  }

  private highlight(t: Target | null): void {
    const g = this.game.renderer.ghost;
    const net = this.game.world.net;
    g.highlightSegment(
      t?.kind === 'segment' ? net.curve(t.id) : null,
      t?.kind === 'segment' ? net.halfWidth(t.id) : 0,
    );
    if (t?.kind === 'building') {
      const b = this.game.world.buildings.get(t.id);
      g.showSelection(b ? { x: b.x, z: b.z, hw: b.w * 4, hd: b.d * 4, angle: b.angle } : null);
    } else if (t?.kind === 'civic') {
      const c = this.game.world.civics.get(t.id);
      const d = c ? CIVIC.get(c.def) : undefined;
      g.showSelection(c && d ? { x: c.x, z: c.z, hw: d.w / 2, hd: d.d / 2, angle: c.angle } : null);
    } else if (t?.kind === 'stop') {
      const st = this.game.world.stops.get(t.id);
      g.showSelection(st ? { x: st.x, z: st.z, hw: 4, hd: 4, angle: 0 } : null);
    } else g.showSelection((t?.kind === 'park' && this.game.tools.park.hands?.about(t.id)?.rect) || null);
  }

  pointerMove(p: ToolPointer): void {
    // The finger moved on: a question about what it was on goes. (A mouse is on its way to the answer.)
    if (p.type === 'mouse' && this.asked && this.game.question === this.asked) return;
    this.dropQuestion();
    const t = this.pick(p);
    const key = t ? `${t.kind}:${t.id}` : null;
    if (key !== this.hover) {
      this.hover = key;
      this.hoverInfo = null;
      this.highlight(t);
      if (t) {
        const seq = ++this.seq;
        void this.game.client.preview(clearing(t)).then((r) => {
          if (seq !== this.seq) return;
          this.hoverInfo = r.ok
            ? this.describe(t, -r.cost, ((r.info?.buildings as number[]) ?? []).length)
            : r.reason;
          this.game.setHint({
            x: p.clientX,
            y: p.clientY,
            text: this.hoverInfo,
            tone: r.ok ? 'bad' : 'info',
          });
        });
      }
    }
    this.game.setHint(
      !t
        ? { x: p.clientX, y: p.clientY, text: 'Bulldozer — click a road or building', tone: 'info' }
        : { x: p.clientX, y: p.clientY, text: this.hoverInfo ?? 'Bulldoze', tone: 'bad' },
    );
  }

  pointerDown(p: ToolPointer): void {
    // (The second click of a double click is on whatever stood behind what the first one cleared.)
    if (p.button !== 0 || p.again) return;
    this.dropQuestion();
    const t = this.pick(p);
    // (Five steps of it were paid for: a mouse is asked, too.)
    if (t && this.strolls(t)) this.tap(p);
    else if (t) this.clear(t);
  }

  private clear(t: Target): void {
    void this.game.act(clearing(t)).then((r) => {
      if (r.ok) this.game.audio?.play('bulldoze');
      this.hover = null;
      this.highlight(null);
      // (It read "Bulldoze Ferry pier" over bare ground until the mouse moved.)
      if (r.ok && this.game.tools.activeId === 'bulldoze') {
        this.seq++;
        this.game.setHint(null);
      }
    });
  }

  /** Where the thing is, for its question to stand beside. */
  private spots(t: Target): Vec2[] {
    const w = this.game.world;
    if (t.kind === 'park') {
      const p = this.game.tools.park.hands?.about(t.id);
      return p ? footprint(p.rect) : [];
    }
    if (t.kind === 'segment') return along(w.net.curve(t.id));
    if (t.kind === 'building') {
      const b = w.buildings.get(t.id);
      return b ? footprint({ x: b.x, z: b.z, hw: b.w * 4, hd: b.d * 4, angle: b.angle }) : [];
    }
    if (t.kind === 'civic') {
      const c = w.civics.get(t.id);
      const d = c && CIVIC.get(c.def);
      return c && d ? footprint({ x: c.x, z: c.z, hw: d.w / 2, hd: d.d / 2, angle: c.angle }) : [];
    }
    const st = w.stops.get(t.id);
    return st ? [{ x: st.x, z: st.z }] : [];
  }

  /** What a question calls the thing a tap is on. */
  private nameOf(t: Target): string {
    if (t.kind === 'park') return this.game.tools.park.hands?.about(t.id)?.name ?? 'this';
    if (t.kind === 'segment') return this.strolls(t) ? 'this piece of your High Street' : 'this road';
    if (t.kind === 'stop') return `this ${this.stopName(t.id)}`;
    if (t.kind === 'civic')
      return `the ${nameInSentence(CIVIC.get(this.game.world.civics.get(t.id)?.def ?? '')?.name ?? 'building')}`;
    return 'this building';
  }

  /**
   * A finger's tap: what it is on lights up as hovering shows with a mouse, and a card asks before
   * anything is cleared (one stray tap took out a whole street). A tap elsewhere asks about that
   * instead; something that can't be cleared says why.
   */
  tap(p: ToolPointer): void {
    this.dropQuestion();
    const t = this.pick(p);
    const at = { x: p.clientX, y: p.clientY };
    this.hover = t ? `${t.kind}:${t.id}` : null;
    this.hoverInfo = null;
    this.highlight(t);
    const seq = ++this.seq;
    if (!t) {
      this.game.setHint({ ...at, text: 'Bulldozer — click a road or building', tone: 'info' });
      return;
    }
    void this.game.client.preview(clearing(t)).then((r) => {
      if (seq !== this.seq || this.game.tools.activeId !== 'bulldoze') return;
      if (!r.ok) {
        this.game.setHint({ ...at, text: r.reason, tone: 'info' });
        return;
      }
      this.game.setHint(null);
      const n = ((r.info?.buildings as number[]) ?? []).length;
      const refund = -r.cost;
      const more = [
        n ? `It demolishes ${n} building${n > 1 ? 's' : ''} beside it.` : '',
        refund > 0 ? `Refund $${refund.toLocaleString('en-US')}.` : '',
      ]
        .filter(Boolean)
        .join(' ');
      const q: ToolQuestion = {
        ...at,
        text: `Clear ${this.nameOf(t)}?${more ? ' ' + more : ''}`,
        yes: 'Clear it',
        no: 'Keep it',
        danger: true,
        about: this.spots(t),
        onYes: () => {
          this.asked = null;
          this.clear(t);
        },
        onNo: () => {
          this.asked = null;
          this.hover = null;
          this.highlight(null);
        },
      };
      this.asked = q;
      this.game.ask(q);
    });
  }

  pointerUp(): void {}
}

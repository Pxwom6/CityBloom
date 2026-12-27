import { DoubleSide, Mesh, PlaneGeometry, ShaderMaterial, Vector2 } from 'three';
import { HOME_KIND, HOME_ROOMS, HU, rectOf, type HomeKind, type HomeThing } from '../data/homeThings';
import { about, grow, mul, shift, type Mat } from '../inside/motion';
import type { RoomSound } from '../inside/sounds';
import type { RoomView } from '../inside/view';
import { middleOf, settle, type Stand } from './settle';

/**
 * Furnishing by thumb (docs/plans/mayors-house.md): what a finger on the room's picture does while it is being furnished.
 * A thing that is dragged comes off the floor and goes with the finger; under it lies the place where it will stand,
 * which is always one it fits. A tap turns it. Whatever was touched last is in hand: a drag on the bare floor moves that,
 * so that no thumb has to reach across the phone, and a tap there sends it to that spot, for a thumb that would rather tap.
 */

export interface ArrangeHost {
  readonly view: RoomView;
  /** Which of the house's rooms. */
  readonly room: number;
  /** What stands in the house, as it is known here. */
  things(): readonly HomeThing[];
  /** The room's picture is made again of what stands in it, and of `more`, which nobody has bought yet. */
  remake(more?: HomeThing | null): void;
  /** The mover a thing has in that picture, or −1. */
  moverOf(n: number): number;
  move(n: number, to: Stand): void;
  buy(kind: string, at: Stand): void;
  sell(n: number): void;
  /** Why one of these can't be bought just now, or null. */
  whyNot(kind: HomeKind): string | null;
  play(sound: RoomSound, note?: number): void;
  /** Something is in hand, or no longer; or over the tray, where it is sold. */
  changed(): void;
}

/** A press this still is a tap (px); how wide of a thing a finger may be. */
const SLOP = { mouse: 4, touch: 9 };
const REACH = { mouse: 4, touch: 20 };
/** The same for a tap with something in hand: bare floor beside a lamp is where that may go. */
const CLOSE = { mouse: 2, touch: 7 };
/** How high something is carried (m), and how it swings behind the thumb. */
const CARRY = 0.34;
const SWING = 0.055;
/** How far beyond its walls a spot of the floor is still in the room (m); how long a word stays (s). */
const BESIDE = 0.35;
const NOTE = 2.8;
/** Nobody has bought it yet. */
export const NEW = -2;

const standOf = ({ x, z, turn }: Stand): Stand => ({ x, z, turn });
const sameStand = (a: Stand, b: Stand): boolean => a.x === b.x && a.z === b.z && a.turn === b.turn;

/** Something that isn't where it stands: carried, turning, or on its way down. */
interface Loose {
  n: number;
  kind: HomeKind;
  /** Where the picture was made with it, and where it will stand. */
  from: Stand;
  to: Stand;
  /** Where it is now: its middle, how high, which way it faces (quarter turns), and how fast it goes. */
  x: number;
  z: number;
  y: number;
  turn: number;
  vx: number;
  vz: number;
  vy: number;
  /** Seconds since it came down, while it is still flat from that; less than nothing: it is in the air. */
  down: number;
  carried: boolean;
}

interface Finger {
  id: number;
  x: number;
  y: number;
  x0: number;
  y0: number;
  touch: boolean;
  as: 'wait' | 'carry' | 'look' | 'none';
  /** What it was put on, or null. */
  on: number | null;
  /** From the finger's spot on the floor to the thing's middle. */
  dx: number;
  dz: number;
}

type Mark = Mesh<PlaneGeometry, ShaderMaterial>;
/** Where a thing will stand, drawn on the floor: one for as long as the page is there. */
let mark: Mark | null = null;
function markOf(): Mark {
  if (mark) return mark;
  mark = new Mesh(
    new PlaneGeometry(1, 1),
    new ShaderMaterial({
      vertexShader: `varying vec2 vAt; uniform vec2 uSize;
        void main() { vAt = position.xy * uSize; gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x * uSize.x, 0.0, position.y * uSize.y, 1.0); }`,
      fragmentShader: `varying vec2 vAt; uniform vec2 uSize; uniform float uSeen; uniform vec3 uTint;
        void main() {
          vec2 q = abs(vAt) - uSize * 0.5 + 0.14;
          float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.12;
          float w = fwidth(d);
          float inside = 1.0 - smoothstep(-w, w, d);
          float rim = inside * smoothstep(-0.055 - w, -0.055 + w, d);
          gl_FragColor = vec4(uTint, uSeen * max(rim * 0.95, inside * 0.3));
        }`,
      uniforms: {
        uSize: { value: new Vector2(1, 1) },
        uSeen: { value: 0 },
        uTint: { value: [1, 1, 1] },
      },
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
    }),
  );
  mark.frustumCulled = false;
  mark.renderOrder = 4;
  // (Drawn once while there is nothing to see of it, so that the first thing picked up doesn't wait for its shader.)
  const its = mark;
  its.onAfterRender = () => {
    if (!its.material.uniforms.uSeen!.value) its.visible = false;
  };
  return mark;
}
/** The room is opening: whatever is needed to furnish it is made ready behind the door. */
export function ready(view: RoomView): void {
  const its = markOf();
  its.material.uniforms.uSeen!.value = 0;
  its.visible = true;
  view.over.add(its);
}

export class Arranger {
  /** What was touched last: a drag on the bare floor moves it. */
  picked: number | null = null;
  /** What is carried is over the tray: let go, and it is sold (or, not yet bought, put back). */
  over = false;
  /** A word about what has just not happened, for a moment. */
  note: string | null = null;
  private noted = 0;
  private loose: Loose | null = null;
  private finger: Finger | null = null;
  private readonly mark: Mesh<PlaneGeometry, ShaderMaterial>;
  private seen = 0;

  constructor(private readonly host: ArrangeHost) {
    this.mark = markOf();
    host.view.over.add(this.mark);
  }

  stop(): void {
    this.land();
    this.host.view.over.remove(this.mark);
  }

  say(words: string): void {
    this.note = words;
    this.noted = NOTE;
    this.host.play('thump');
    this.host.changed();
  }

  private thing(n: number | null): HomeThing | null {
    return this.host.things().find((t) => t.n === n) ?? null;
  }
  /** What is in hand, for its name and what it fetches. */
  get hand(): HomeKind | null {
    return this.loose?.kind ?? HOME_KIND.get(this.thing(this.picked)?.kind ?? '') ?? null;
  }
  get carrying(): HomeKind | null {
    return this.loose?.carried ? this.loose.kind : null;
  }
  /** Is a finger on it, or something still in the air? */
  get busy(): boolean {
    return !!this.finger || !!this.loose;
  }
  get isNew(): boolean {
    return this.loose?.n === NEW;
  }

  // ---- fingers

  press(id: number, x: number, y: number, touch: boolean): void {
    // (A second finger does nothing: this is for one thumb.)
    if (this.finger) return;
    this.finger = {
      ...{ id, x, y, x0: x, y0: y, touch, as: 'wait' },
      ...{ on: this.under(x, y, touch ? REACH.touch : REACH.mouse), dx: 0, dz: 0 },
    };
  }

  moved(id: number, x: number, y: number, tray = false): void {
    const f = this.finger;
    if (f?.id !== id) return;
    if (f.as === 'wait') {
      if (Math.hypot(x - f.x0, y - f.y0) <= (f.touch ? SLOP.touch : SLOP.mouse)) return;
      const n = f.on ?? this.picked;
      f.as = n !== null && this.lift(n, f) ? 'carry' : 'look';
      [f.x, f.y] = [f.x0, f.y0];
    }
    if (f.as === 'look') this.host.view.turn((x - f.x) * 0.0058, -(y - f.y) * 0.0046);
    [f.x, f.y] = [x, y];
    if (f.as === 'carry') this.carry(f, tray);
  }

  released(id: number, cancelled = false): void {
    const f = this.finger;
    if (f?.id !== id) return;
    this.finger = null;
    if (f.as === 'carry') return this.letGo(cancelled);
    if (f.as !== 'wait' || cancelled) return;
    // (It may have been sold while the finger was on it; and a rug is floor to whatever is in hand, unless that is a rug.)
    const flat = (n: number | null) => !!HOME_KIND.get(this.thing(n)?.kind ?? '')?.flat;
    const held = this.thing(this.picked);
    const on = held && f.on !== held.n ? this.under(f.x0, f.y0, f.touch ? CLOSE.touch : CLOSE.mouse) : f.on;
    if (this.thing(on) && !(held && flat(on) && !flat(held.n))) {
      this.picked = on;
      return this.turnIt();
    }
    const at = this.host.view.floorAt(f.x, f.y);
    if (at && this.picked !== null && this.inside(at)) return this.sendTo({ x: at[0], z: at[1] });
    if (this.picked !== null) this.host.play('swish');
    this.picked = null;
    this.host.changed();
  }

  /** No finger is there any more, whatever became of it (a call came, or the page went away): nothing has happened. */
  lost(): void {
    if (this.finger) this.released(this.finger.id, true);
  }

  private inside([x, z]: readonly [number, number]): boolean {
    const r = HOME_ROOMS[this.host.room]!;
    return Math.abs(x) < r.w / HU / 2 + BESIDE && Math.abs(z) < r.d / HU / 2 + BESIDE;
  }

  /** The thing under a finger: the one a line of sight meets first, or the nearest that is a finger's width away. */
  private under(px: number, py: number, reach: number): number | null {
    const { view, room } = this.host;
    let [best, least] = [null as number | null, Infinity];
    const hit = view.boxAt.bind(view);
    for (const t of this.host.things()) {
      if (t.room !== room) continue;
      const k = HOME_KIND.get(t.kind)!;
      const mover = this.host.moverOf(t.n);
      const box = mover < 0 ? null : view.boxOf(mover);
      if (!box) continue;
      const far = hit(px, py, box.min, box.max);
      const [x0, y0, x1, y1] = view.frameOf(box.min, box.max);
      const off = Math.hypot(Math.max(x0 - px, 0, px - x1), Math.max(y0 - py, 0, py - y1));
      if (far === null && off > reach) continue;
      // (What is really under it comes first, the nearest to the eye; a rug only where nothing stands on it; and what
      // was touched last wins over its neighbour.)
      const size = Math.min(x1 - x0, y1 - y0);
      const score =
        (far ?? 60 + off * 2) + (k.flat ? 100 : 0) + size * 0.004 - (t.n === this.picked ? 0.5 : 0);
      if (score < least) [best, least] = [t.n, score];
    }
    return best;
  }

  // ---- off the floor and down again

  private lift(n: number, f: Finger): boolean {
    const { view, room } = this.host;
    if (this.loose && this.loose.n !== n) this.land();
    if (!this.loose) {
      const t = this.thing(n);
      const kind = t && HOME_KIND.get(t.kind);
      if (!t || !kind) return false;
      this.loose = this.off(n, kind, t, middleOf(room, kind, t));
    }
    const l = this.loose;
    const floor = view.floorAt(f.x0, f.y0);
    if (!floor) return false;
    [f.dx, f.dz] = [l.x - floor[0], l.z - floor[1]];
    l.carried = true;
    l.down = -1;
    this.wish = { x: l.x, z: l.z };
    this.picked = n;
    view.liftShade(this.host.moverOf(n));
    this.host.play('pop');
    this.host.changed();
    return true;
  }

  private off(n: number, kind: HomeKind, at: Stand, mid: { x: number; z: number }): Loose {
    const { x, z, turn } = at;
    const from = { x, z, turn };
    return { n, kind, from, to: from, ...mid, y: 0, turn, vx: 0, vz: 0, vy: 0, down: -1, carried: false };
  }

  private carry(f: Finger, tray: boolean): void {
    const l = this.loose;
    if (!l) return;
    if (tray !== this.over) {
      this.over = tray;
      this.host.changed();
    }
    const at = this.host.view.floorAt(f.x, f.y);
    if (!at) return;
    const wish = { x: at[0] + f.dx, z: at[1] + f.dz };
    this.wish = wish;
    if (tray) return;
    const to = settle(this.host.room, l.kind, wish, l.to.turn, this.host.things(), { but: l.n, last: l.to });
    if (to && (to.turn !== l.to.turn || to.x !== l.to.x || to.z !== l.to.z)) {
      if (to.turn !== l.to.turn) this.host.play('swish');
      l.to = to;
    }
  }
  private wish = { x: 0, z: 0 };

  private letGo(cancelled: boolean): void {
    const l = this.loose;
    const { over } = this;
    this.over = false;
    if (!l) return this.host.changed();
    l.carried = false;
    if ((over && !cancelled) || (cancelled && l.n === NEW)) {
      this.loose = null;
      this.picked = null;
      if (l.n === NEW) this.host.remake();
      else this.host.sell(l.n);
      return this.host.changed();
    }
    // (Where the city has it: it may have been on its way there when the thumb took it up again.)
    const is = this.thing(l.n);
    if (cancelled && is) l.to = standOf(is);
    if (l.n === NEW) this.host.buy(l.kind.id, l.to);
    else if (is && !sameStand(is, l.to)) this.host.move(l.n, l.to);
    this.host.changed();
  }

  /** What is in hand goes to a spot of the floor by itself, with a hop. */
  private sendTo(spot: { x: number; z: number }): void {
    this.land();
    const t = this.thing(this.picked);
    const kind = t && HOME_KIND.get(t.kind);
    if (!t || !kind) return;
    const { room } = this.host;
    const to = settle(room, kind, spot, t.turn, this.host.things(), { but: t.n, last: t });
    this.loose = this.off(t.n, kind, t, middleOf(room, kind, t));
    const goes = to && !sameStand(t, to);
    this.loose.vy = goes ? 2.8 : 1.4;
    if (goes) {
      this.host.view.liftShade(this.host.moverOf(t.n));
      this.loose.to = to;
      this.host.move(t.n, to);
    }
    this.host.play(goes ? 'pop' : 'thump');
    this.host.changed();
  }

  /**
   * Somebody else has bought, moved or sold something in here (or what was wanted was not to be had): the picture is made
   * again of what there is, and what is in the air stays there, if nobody has sold it.
   */
  others(): void {
    const l = this.loose;
    if (this.picked !== NEW && !this.thing(this.picked)) {
      if (this.picked !== null && this.finger) this.say('Somebody has sold it.');
      this.picked = null;
    }
    const is = l && this.thing(l.n);
    if (!l || (l.n !== NEW && !is)) {
      this.loose = null;
      this.over = false;
      if (this.finger?.as === 'carry') this.finger.as = 'none';
      this.host.view.lifted.clear();
      this.host.remake();
      return this.host.changed();
    }
    if (is) {
      l.from = standOf(is);
      if (!l.carried) l.to = l.from;
    }
    const { kind } = l;
    this.host.remake(l.n === NEW ? { n: NEW, kind: kind.id, room: this.host.room, ...l.from } : null);
    this.host.view.liftShade(this.host.moverOf(l.n));
    // (Something may stand by now where it was going to.)
    if (l.carried) {
      const to = settle(this.host.room, kind, this.wish, l.to.turn, this.host.things(), {
        but: l.n,
        last: l.to,
      });
      if (to) l.to = to;
    }
    this.host.changed();
  }

  /** A quarter turn, with a hop. */
  private turnIt(): void {
    if (this.loose) this.land();
    const t = this.thing(this.picked);
    const kind = t && HOME_KIND.get(t.kind);
    if (!t || !kind) return;
    const { room } = this.host;
    const mid = middleOf(room, kind, t);
    const to = settle(room, kind, mid, (t.turn + 1) % 4, this.host.things(), { but: t.n, keepTurn: true });
    this.loose = this.off(t.n, kind, t, mid);
    this.loose.vy = 2.1;
    if (to) this.loose.to = to;
    this.host.play(to ? 'pop' : 'thump');
    if (to) this.host.move(t.n, to);
    this.host.changed();
  }

  /** Something out of the tray, at a finger or (none) in the middle of the room: it is bought when it is let go of. */
  bring(kind: HomeKind, finger: { id: number; x: number; y: number } | null): boolean {
    const { view, room } = this.host;
    const no = this.host.whyNot(kind);
    if (no) {
      this.say(no);
      return false;
    }
    // (Another finger may have something in the air: that is where it was, then.)
    this.lost();
    this.land();
    const at = finger && view.floorAt(finger.x, finger.y);
    const spot = at ? { x: at[0], z: at[1] } : { x: 0, z: 0 };
    const to = settle(room, kind, spot, 0, this.host.things());
    if (!to) {
      this.say('There’s no room for that in here.');
      return false;
    }
    this.note = null;
    this.host.remake({ n: NEW, kind: kind.id, room, ...to });
    view.liftShade(this.host.moverOf(NEW));
    const l = (this.loose = this.off(NEW, kind, to, finger ? spot : middleOf(room, kind, to)));
    this.picked = NEW;
    l.y = finger ? CARRY : 1.1;
    this.wish = spot;
    this.host.play('pop');
    if (finger) {
      l.carried = true;
      const { id, x, y } = finger;
      this.finger = { id, x, y, x0: x, y0: y, touch: true, as: 'carry', on: null, dx: 0, dz: 0 };
    } else this.letGo(false);
    this.host.changed();
    return true;
  }

  /** Something that was sold is back: it comes down where it stands now, and is in hand. */
  comes(n: number): void {
    this.lost();
    this.land();
    const t = this.thing(n);
    const kind = t && HOME_KIND.get(t.kind);
    if (!t || !kind) return;
    const { room, view } = this.host;
    this.note = null;
    this.host.remake();
    this.picked = n;
    this.loose = this.off(n, kind, t, middleOf(room, kind, t));
    this.loose.y = 1.1;
    view.liftShade(this.host.moverOf(n));
    this.host.play('pop');
    this.host.changed();
  }

  /**
   * What was new has a number now (the one it is known by until the city has given it its own, and then that): or there
   * was no money for it (null). (`moverOf` knows it by the new one already.)
   */
  bought(n: number | null, was = NEW): void {
    if (this.picked === was) this.picked = n;
    if (this.loose?.n === was) {
      if (n === null) {
        this.loose = null;
        this.over = false;
      } else this.loose.n = n;
    }
    if (n === null) {
      this.host.view.lifted.clear();
      this.host.remake();
    }
    this.host.changed();
  }

  /** Whatever is in the air is down at once. */
  private land(): void {
    const l = this.loose;
    if (!l) return;
    this.loose = null;
    const { view } = this.host;
    view.lifted.clear();
    // (Where the picture has it already: a room made anew costs a phone a frame or two.)
    const is = this.thing(l.n);
    if (is && sameStand(is, l.from)) view.liftShade(-1);
    else this.host.remake();
  }

  // ---- a frame

  frame(dt: number): void {
    if (this.note && (this.noted -= dt) <= 0) {
      this.note = null;
      this.host.changed();
    }
    const l = this.loose;
    const { view, room } = this.host;
    const t = l ? null : this.thing(this.picked);
    const kind = l?.kind ?? (t && HOME_KIND.get(t.kind)) ?? null;
    const want = kind ? (l?.carried ? 1 : 0.75) : 0;
    this.seen += (want - this.seen) * (1 - Math.exp(-dt * 14));
    const { uSize, uSeen, uTint } = this.mark.material.uniforms;
    uSeen!.value = this.over ? 0 : this.seen;
    this.mark.visible = this.seen > 0.02;
    if (kind) {
      const at = l?.to ?? t!;
      const [x0, z0, x1, z1] = rectOf(kind, at.x, at.z, at.turn);
      const mid = middleOf(room, kind, at);
      (uSize!.value as Vector2).set((x1 - x0) / HU, (z1 - z0) / HU);
      this.mark.position.set(mid.x, 0.03, mid.z);
      uTint!.value = l?.carried ? [0.35, 0.9, 0.55] : [1, 1, 1];
    }
    if (!l) return;
    this.fly(l, dt);
    const mover = this.host.moverOf(l.n);
    if (mover < 0) return;
    view.lifted.clear();
    if (this.loose) view.lifted.set(mover, this.stands(l));
  }

  private fly(l: Loose, dt: number): void {
    const { room, view } = this.host;
    const to = middleOf(room, l.kind, l.to);
    const r = HOME_ROOMS[room]!;
    // (Out over the edge of the room, on its way to the tray, but not out of sight.)
    const by = this.over ? 4 : 0.6;
    const [hw, hd] = [r.w / HU / 2 + by, r.d / HU / 2 + by];
    const goal = l.carried
      ? { x: Math.min(hw, Math.max(-hw, this.wish.x)), z: Math.min(hd, Math.max(-hd, this.wish.z)) }
      : to;
    // (In small steps: a spring that is asked about ten times a second rings.)
    for (let left = dt; left > 0; left -= 1 / 120) {
      const h = Math.min(left, 1 / 120);
      const [k, c] = l.carried ? [420, 34] : [260, 30];
      l.vx += ((goal.x - l.x) * k - l.vx * c) * h;
      l.vz += ((goal.z - l.z) * k - l.vz * c) * h;
      l.x += l.vx * h;
      l.z += l.vz * h;
      const turn = ((l.to.turn - l.turn + 6) % 4) - 2;
      l.turn += turn * (1 - Math.exp(-h * 16));
      if (l.carried) {
        l.vy += ((CARRY - l.y) * 300 - l.vy * 24) * h;
        l.y += l.vy * h;
      } else if (l.down < 0) {
        l.vy -= 13 * h;
        l.y += l.vy * h;
        if (l.y <= 0) {
          [l.y, l.vy, l.down] = [0, 0, 0];
          this.host.play('thump', 5);
        }
      } else l.down += h;
    }
    if (view.calm) {
      if (!l.carried) l.down = 1;
      l.vx = l.vz = 0;
    }
    // Down, square, and no longer flat from it: the picture is made with it there, and nobody sees a difference.
    if (l.down > 0.26 && Math.abs(l.x - to.x) + Math.abs(l.z - to.z) < 0.004) this.land();
    else if (l.down > 0.6) this.land();
  }

  /** The matrix that takes a thing from where the picture was made with it to where it is. */
  private stands(l: Loose): Mat {
    const was = middleOf(this.host.room, l.kind, l.from);
    const at = [l.x, 0, l.z];
    let m = shift([l.x - was.x, l.y, l.z - was.z]);
    // (It hangs from the thumb that pulls it, and its foot comes after.)
    const v = Math.hypot(l.vx, l.vz);
    if (v > 0.02 && !this.host.view.calm)
      m = mul(about([l.vz / v, 0, -l.vx / v], [l.x, l.y + 0.9, l.z], Math.min(0.28, v * SWING)), m);
    m = mul(about([0, 1, 0], at, ((l.turn - l.from.turn) * Math.PI) / 2), m);
    if (l.down >= 0 && l.down < 0.26) {
      const q = Math.sin((l.down / 0.26) * Math.PI) * (1 - l.down * 2);
      m = mul(grow(at, 1 + q * 0.07, 1 - q * 0.16), m);
    }
    return m;
  }
}

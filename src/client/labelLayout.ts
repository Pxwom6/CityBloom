/**
 * Which streets are named on the map, and where each name stands (kept free of the page and the
 * renderer so tests can move a stand-in camera): a name is given a spot on its road a few times a second,
 * stays there while it can be read, and is placed from that spot in the world every frame, so it moves
 * with its road.
 */

/** A spot on a road that could carry its street's name, and the road's direction there. */
export interface Spot {
  /** Its own, the same from one choice to the next. */
  id: number;
  name: string;
  x: number;
  y: number;
  z: number;
  /** Unit direction along the road (x, z). */
  tx: number;
  tz: number;
}

/** What the camera sees now, in screen pixels. */
export interface LabelView {
  width: number;
  height: number;
  /** Where a point of the world is on the screen; null behind the camera. */
  project(x: number, y: number, z: number): { x: number; y: number } | null;
  /** Is there a building, or a sign, in front of the ground at this place on the screen? */
  covered(x: number, y: number): boolean;
}

export interface Placed {
  id: number;
  name: string;
  x: number;
  y: number;
  /** Degrees, never upside down. */
  angle: number;
}

/** At most this many names at once, and this many looks for a building in the way at each choice. */
export const MAX_LABELS = 10;
const MAX_LOOKS = 90;
/** A new name starts well inside the picture; one already there stays until it reaches the edge. */
const INSIDE = { x: 0.05, y: 0.075 };
/** About how wide a letter is, and how much of a name must lie on open ground (from its middle). */
const LETTER_PX = 6.2;
const CLEAR_SHARE = 0.7;
/** Half a name's height, and what is left clear at its ends, with the room each wants: two are never read as one. */
const HALF_HIGH = 8;
const SPACE = 8;

/** The angle of a line on the screen as text is turned along it: left to right, never upside down. */
export function uprightAngle(dx: number, dy: number): number {
  let a = (Math.atan2(dy, dx) * 180) / Math.PI;
  if (a > 90) a -= 180;
  if (a < -90) a += 180;
  return a;
}

/**
 * Do two names lie across each other? (Two streets behind one another, seen from low down.) Boxes turned along
 * their roads: they are apart if they are along any of their four sides' directions.
 */
export function across(a: Placed, b: Placed): boolean {
  const half = (p: Placed) => (p.name.length * LETTER_PX) / 2 + SPACE;
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const box = [a, b].map((p) => {
    const t = (p.angle * Math.PI) / 180;
    return { ux: Math.cos(t), uy: Math.sin(t), w: half(p) };
  });
  return box.every(({ ux, uy }) =>
    [
      [ux, uy],
      [-uy, ux],
    ].every(([x, y]) => {
      const reach = box.reduce(
        (n, o) => n + o.w * Math.abs(o.ux * x! + o.uy * y!) + HALF_HIGH * Math.abs(-o.uy * x! + o.ux * y!),
        0,
      );
      return Math.abs(dx * x! + dy * y!) < reach;
    }),
  );
}

export class LabelLayout {
  private chosen: Spot[] = [];
  /** Looks left at this choice (each follows a line of sight through the town). */
  private looks = 0;

  /** Names on show. */
  get count(): number {
    return this.chosen.length;
  }

  /**
   * Choose the names to show from `spots` (nearest the view's middle first). A name keeps its
   * spot while that is on screen and in sight; otherwise its street's next good one gets it, or none.
   */
  choose(spots: readonly Spot[], view: LabelView): void {
    this.looks = MAX_LOOKS;
    const byId = new Map(spots.map((s) => [s.id, s]));
    const next: Spot[] = [];
    const named = new Set<string>();
    const written: Placed[] = [];
    const add = (s: Spot) => {
      next.push(s);
      named.add(s.name);
      written.push(this.at(s, view)!);
    };
    const clear = (s: Spot) => {
      const p = this.at(s, view);
      return !!p && !written.some((q) => across(p, q));
    };
    for (const c of this.chosen) {
      const s = byId.get(c.id);
      if (s && !named.has(s.name) && clear(s) && this.readable(s, view, 0)) add(s);
    }
    for (const s of spots) {
      if (next.length >= MAX_LABELS || this.looks <= 0) break;
      if (!named.has(s.name) && clear(s) && this.readable(s, view, 1)) add(s);
    }
    this.chosen = next;
  }

  clear(): void {
    this.chosen = [];
  }

  /** Where every chosen name stands now: cheap enough for every frame. */
  place(view: Pick<LabelView, 'project'>): Placed[] {
    const out: Placed[] = [];
    for (const s of this.chosen) {
      const p = this.at(s, view);
      if (p) out.push(p);
    }
    return out;
  }

  private at(s: Spot, view: Pick<LabelView, 'project'>): Placed | null {
    const a = view.project(s.x, s.y, s.z);
    const b = view.project(s.x + s.tx * 10, s.y, s.z + s.tz * 10);
    if (!a || !b) return null;
    return { id: s.id, name: s.name, x: a.x, y: a.y, angle: uprightAngle(b.x - a.x, b.y - a.y) };
  }

  /** Can the name be read there: on the screen (`inset` 1: well inside it), with no building over it? */
  private readable(s: Spot, view: LabelView, inset: number): boolean {
    const p = this.at(s, view);
    if (!p) return false;
    const mx = view.width * INSIDE.x * inset;
    const my = view.height * INSIDE.y * inset;
    if (p.x < mx || p.y < my || p.x > view.width - mx || p.y > view.height - my) return false;
    const half = ((s.name.length * LETTER_PX) / 2) * CLEAR_SHARE;
    const a = (p.angle * Math.PI) / 180;
    return [0, -1, 1].every(
      (k) => this.looks-- > 0 && !view.covered(p.x + Math.cos(a) * half * k, p.y + Math.sin(a) * half * k),
    );
  }
}

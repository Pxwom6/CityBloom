import { FURNITURE } from '../../src/inside/pieces';
import { isHue, isPot } from '../../src/inside/colours';
import { wayTo } from '../../src/inside/crowd';
import { blocked, floorUnder, heightOn, reach, type RoomGround, type Spots } from '../../src/inside/ground';
import { PLACE_FOR, type Motion, type Solid } from '../../src/inside/maker';
import { pretend } from '../../src/inside/pretend';
import { readRoom, ROOM_LIMITS } from '../../src/inside/recipe';
import { dress } from '../../src/inside/dress';
import { openSite } from '../../src/inside/site';
import { ROOM_SOUNDS } from '../../src/inside/sounds';
import { onWall, wallAt } from '../../src/inside/plan';
import { neverInHand } from './onFoot';
import { change, hiddenMats, insideOut } from './roomLooks';

/**
 * Is a room fit to be opened? What a test asks of every one of them, and `roomcheck.ts` tells whoever is making one:
 * it is read without a word lost, it isn't too rich, nothing stands in anything else, through a wall or inside out, the
 * door is clear, and everything that answers a tap can be walked to, is where a finger looks for it, and does something
 * you can see. `own`: its recipe, or null for a dressed one.
 */
export interface RoomReport {
  id: string;
  tris: number;
  toys: string[];
  places: number;
  /** How much of its floor can be walked on (0 to 1). */
  open: number;
  problems: string[];
}

/** How far whoever comes in can go in a straight line, `side` radians from straight on (m, 1.2 at the most). */
function freeAhead(g: RoomGround, side: number): number {
  const a = g.start.heading + side;
  let [y, gone] = [0, 0];
  for (; gone < 1.2; gone += 0.05) {
    const [x, z] = [g.start.x - Math.sin(a) * (gone + 0.05), g.start.z - Math.cos(a) * (gone + 0.05)];
    y = floorUnder(g, x, z, y);
    if (blocked(g, x, z, y)) break;
  }
  return gone;
}

/** Whether a floor (or the upper end of a flight) can be walked to from the door, if there is room on it to stand. */
function gotUpTo(g: RoomGround, s: RoomGround['steps'][number], spots: Spots): boolean {
  const top = Math.max(s.y, s.to ?? s.y);
  if (top < 0.35) return true;
  const on = (x: number, z: number) => {
    const h = heightOn(s, x, z);
    return h !== null && h > top - (s.to === undefined ? 0.01 : 0.45) ? h : null;
  };
  if (spots.some(([x, z, y]) => on(x, z) !== null && Math.abs(y - top) < 0.46)) return true;
  // (A bed as big as the floor it stands on leaves nowhere to stand.)
  const far = (s.w + s.d) / 2;
  for (let x = s.x - far; x < s.x + far; x += 0.12)
    for (let z = s.z - far; z < s.z + far; z += 0.12) {
      const h = on(x, z);
      if (h !== null && floorUnder(g, x, z, h) < h + 0.01 && !blocked(g, x, z, h)) return false;
    }
  return true;
}

/** The numbers each movement can't do without. */
const NEEDS: Partial<Record<Motion['k'], string[]>> = {
  spin: ['axis', 'at', 'rate'],
  swing: ['axis', 'at', 'by', 'every'],
  bob: ['way', 'every'],
  ride: ['way', 'every', 'phase'],
  flicker: ['at', 'by', 'rate'],
  hand: ['axis', 'at'],
};

/** Households a home is tried with: from one alone to five. */
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];

export function checkRoom(id: string, own: unknown): RoomReport {
  const problems = new Set<string>();
  const best: RoomReport = { id, tris: 0, toys: [], places: 99, open: 1, problems: [] };
  for (const n of readRoom(own ?? dress(id, id, 3)).notes) problems.add(n);
  for (const seed of /^R/.test(id) ? SEEDS : own ? [1] : [1, 2, 3]) {
    const s = openSite(
      // (Each household in the next house: all that there is for two has been in every home that has a place for it.)
      pretend({
        design: id,
        when: { hour: 18, season: 'winter', weather: 'clear' },
        seed,
        along: seed - 1,
      }),
      own,
    );
    const { built: b, ground: g } = s;
    const who = /^R/.test(id) || !own ? ` (household ${seed})` : '';
    const name = (i: number) => {
      const u = s.recipe.pieces[i];
      return u && 'p' in u ? `${u.p} (piece ${i + 1})` : 'a wall';
    };
    const say = (what: string) => problems.add(what + who);
    if (b.tris > ROOM_LIMITS.tris) say(`has ${b.tris} triangles, more than ${ROOM_LIMITS.tris}`);
    if (b.toys.length < 3) say(`has only ${b.toys.length} things that answer a tap: 3 at least`);
    if (!b.places.length) say('has nowhere for anybody to be');
    for (const t of b.toys)
      if (!(ROOM_SOUNDS as readonly string[]).includes(t.sound))
        say(`${t.name} makes no known sound: ${t.sound}`);
    for (const { name: n, pair } of b.toys)
      for (const [sound] of pair?.then ?? [])
        if (!(ROOM_SOUNDS as readonly string[]).includes(sound)) say(`${n} makes no known sound: ${sound}`);
    for (const t of b.toys)
      for (const [sound, after] of t.then ?? [])
        if (!(ROOM_SOUNDS as readonly string[]).includes(sound) || (t.kind === 'once' && after >= t.secs))
          say(`${t.name}: its "${sound}" after ${after} s is never heard`);
    for (const p of b.parts) {
      const c = p.c.replace(/[+-]+$/, '');
      if (!isPot(c) && !isHue(c) && !/^#[0-9a-f]{6}$/i.test(c)) say(`${name(p.of)} has no colour ${p.c}`);
    }

    // A movement with a number missing takes what moves by it out of the picture altogether.
    for (const p of b.parts) {
      const { m } = b.movers[p.mover]!;
      for (const k of NEEDS[m.k] ?? [])
        if (![(m as unknown as Record<string, unknown>)[k]].flat().every(Number.isFinite))
          say(`${name(p.of)}: a "${m.k}" with no ${k}, so that it isn't drawn`);
    }

    // (Its shapes and its toys are the same whoever lives there: once is enough.)
    if (seed === 1) {
      for (const [p, n] of insideOut(b.parts))
        say(`${name(p.of)}: ${n} triangles in ${p.c} are inside out, and you see through them`);
      b.toys.forEach((t, i) => {
        const { moved, lit } = change(b, i);
        if (moved < 0.025 && lit < 0.2) say(`${t.name}: nothing to be seen happens when it is tapped`);
        if (!Number.isFinite(t.box.min[0])) return void say(`${t.name} has nowhere for a finger`);
      });
      for (const c of s.cast)
        if (Math.hypot(c.at[0] - g.start.x, c.at[2] - g.start.z) < 0.55)
          say(`somebody ${c.pose === 'stand' ? 'stands' : 'is'} in the way of the door`);
    }

    // Two can only have a go at what they can both see. (What a household is fond of may be a cupboard of a thing.)
    for (const { toy, hidden, by } of hiddenMats(b))
      if (hidden > 0.5) say(`the mat of ${b.toys[toy]!.name} is behind ${name(by)}`);

    // Through a wall, or the floor. (What hangs in a window may lie a little in it.)
    const out = new Set<number>();
    for (const p of b.parts) {
      if (p.of < 0 || out.has(p.of)) continue;
      for (let i = 0; i < p.t.length; i += 3) {
        const [x, y, z] = [p.t[i]!, p.t[i + 1]!, p.t[i + 2]!];
        const deep = Math.min(...g.walls.map((w) => (x - w.mid[0]) * w.n[0] + (z - w.mid[1]) * w.n[1]));
        if (deep < -0.16 || y < -1.6) {
          out.add(p.of);
          say(`${name(p.of)} goes through ${y < -1.6 ? 'the floor' : `a wall by ${(-deep).toFixed(2)} m`}`);
          break;
        }
      }
    }

    // In one another. (A chair is pushed under its table.)
    const seat = (i: number) => {
      const u = s.recipe.pieces[i];
      return !!u && 'p' in u && FURNITURE.get(u.p)?.shelf === 'seats';
    };
    // (And a belt runs through whatever is made to stand over one.)
    const what = (i: number) => {
      const u = s.recipe.pieces[i];
      return u && 'p' in u ? u.p : '';
    };
    const through = (i: number, k: number) =>
      /belt/.test(what(i)) && 'over' in (FURNITURE.get(what(k))?.params ?? {});
    for (let i = 0; i < b.solids.length; i++)
      for (let k = i + 1; k < b.solids.length; k++) {
        const [p, q] = [b.solids[i]!, b.solids[k]!];
        if (p.of === q.of || through(p.of, q.of) || through(q.of, p.of)) continue;
        const by = overlap(p, q);
        if (by > (seat(p.of) || seat(q.of) ? 0.34 : 0.09))
          say(`${name(p.of)} and ${name(q.of)} stand ${by.toFixed(2)} m in one another`);
      }

    // A doormat is at a door. (On the front wall, `along` is towards +x: it is easily turned round.)
    const doors = s.recipe.openings
      .filter((o) => o.kind !== 'window')
      .map((o) => onWall(b.walls[wallAt(b.walls, o.wall)]!, o.along ?? 0));
    const at = ([x, z]: readonly [number, number], u: readonly number[]) =>
      Math.hypot(u[0]! - x, u[2]! - z) < 1;
    for (const u of s.recipe.pieces)
      if (
        'p' in u &&
        u.p === 'in_doormat' &&
        u.at &&
        ![[g.door.x, g.door.z] as const, ...doors].some((d) => at(d, u.at!))
      )
        say(`the doormat isn't at the door, which is at x ${g.door.x.toFixed(1)}`);

    // The way in, and to everything.
    if (blocked(g, g.start.x, g.start.z, 0)) say('the door is blocked');
    // A thumb is pushed forward first: straight on or half to either side there has to be somewhere to go.
    const ahead = Math.max(...[0, 0.5, -0.5].map((side) => freeAhead(g, side)));
    if (ahead < 0.6) say(`something stands ${ahead.toFixed(2)} m from whoever comes in`);
    const { spots } = reach(g);
    const floor = area(g.walls.map((w) => w.a));
    const open = (spots.filter(([, , y]) => y < 0.4).length * 0.12 * 0.12) / floor;
    if (open < 0.16) say(`only ${Math.round(open * 100)} % of the floor can be walked on`);
    for (const q of g.steps)
      if (!gotUpTo(g, q, spots))
        say(
          `nobody can get up the ${q.to === undefined ? 'floor' : 'flight'} at x ${q.x.toFixed(1)}, z ${q.z.toFixed(1)}`,
        );
    for (const t of g.toys) if (!t.from) say(`${b.toys[t.i]!.name} can't be walked to`);
    for (const name of neverInHand(b, g))
      say(`${name} is never in hand for somebody on foot: too far off, or something else is always nearer`);
    for (const p of b.places)
      if (
        p.pose !== 'lie' &&
        !g.walls.every((w) => (p.at[0] - w.mid[0]) * w.n[0] + (p.at[2] - w.mid[1]) * w.n[1] > 0.05)
      )
        say(`somebody at ${name(p.of)} would be in a wall`);
    for (const p of b.places)
      if (!(PLACE_FOR as readonly string[]).includes(p.use))
        say(`${name(p.of)} has a place for "${p.use}", which nobody does`);
    for (const p of b.places)
      if (!wayTo(g, [g.start.x, 0, g.start.z], p.at))
        say(`nobody can walk to where ${name(p.of)} has somebody ${p.pose === 'lie' ? 'asleep' : 'be'}`);
    if (floorUnder(g, g.start.x, g.start.z, 0) > 0.15) say('the door opens on a step');

    if (b.tris > best.tris) best.tris = b.tris;
    if (b.places.length < best.places) best.places = b.places.length;
    if (open < best.open) best.open = open;
    if (b.toys.length > best.toys.length) best.toys = b.toys.map((t) => t.name);
  }
  for (const u of (
    own as { openings?: { wall: unknown }[]; pieces?: { p?: string; wall?: unknown[] }[] } | null
  )?.pieces ?? [])
    if (u.wall && (u.wall[0] === 'front' || u.wall[0] === 0))
      problems.add(`${u.p} is on the front wall, which nobody sees`);
  best.problems = [...problems];
  return best;
}

const area = (p: readonly (readonly [number, number])[]): number =>
  Math.abs(
    p.reduce((s, a, i) => {
      const b = p[(i + 1) % p.length]!;
      return s + a[0] * b[1] - b[0] * a[1];
    }, 0),
  ) / 2;

/** How far two solids are in one another (m), or 0: along the line that parts them soonest. */
function overlap(p: Solid, q: Solid): number {
  if (p.y1 <= q.y0 + 0.02 || q.y1 <= p.y0 + 0.02) return 0;
  const corners = (s: Solid): [number, number][] => {
    if ('r' in s)
      return Array.from({ length: 10 }, (_, i) => [
        s.x + Math.cos(i * 0.6283) * s.r,
        s.z + Math.sin(i * 0.6283) * s.r,
      ]);
    const a = (s.deg * Math.PI) / 180;
    const [c, n] = [Math.cos(a), Math.sin(a)];
    return [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1],
    ].map(([i, k]) => {
      const [u, v] = [(i! * s.w) / 2, (k! * s.d) / 2];
      return [s.x + u * c + v * n, s.z - u * n + v * c];
    });
  };
  const [a, b] = [corners(p), corners(q)];
  let least = Infinity;
  for (const s of [a, b])
    for (let i = 0; i < s.length; i++) {
      const [e, f] = [s[i]!, s[(i + 1) % s.length]!];
      const [nx, nz] = [f[1] - e[1], e[0] - f[0]];
      const l = Math.hypot(nx, nz) || 1;
      const on = (r: [number, number][]) => r.map(([x, z]) => (x * nx + z * nz) / l);
      const [u, v] = [on(a), on(b)];
      least = Math.min(least, Math.max(...v) - Math.min(...u), Math.max(...u) - Math.min(...v));
      if (least <= 0) return 0;
    }
  return least;
}

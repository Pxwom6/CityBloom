import { InstancedMesh, Mesh, MeshBasicMaterial, type Object3D } from 'three';
import { describe, expect, it } from 'vitest';
import { FAIR_LONG, notesIn, SAD_NOTES, FAIR_NOTES } from '../../src/audio/fairTune';
import { SEAT_SOUNDS, type SeatSounds } from '../../src/audio/seatSounds';
import { dressed } from '../../src/client/parkModels';
import { READY_COASTERS } from '../../src/data/park';
import { PLAIN } from '../../src/look/look';
import { makeDesign } from '../../src/models/kit/design';
import '../../src/models/kit/parkPieces';
import { readRecipe } from '../../src/models/kit/recipe';
import carousel from '../../src/models/recipes/park/carousel';
import dodgems from '../../src/models/recipes/park/dodgems';
import haunted from '../../src/models/recipes/park/haunted';
import ship from '../../src/models/recipes/park/ship';
import slide from '../../src/models/recipes/park/slide';
import teacups from '../../src/models/recipes/park/teacups';
import tower from '../../src/models/recipes/park/tower';
import wheel from '../../src/models/recipes/park/wheel';
import type { ParkPicture } from '../../src/render/parkPicture';
import { eyesFor } from '../../src/seat/eyes';
import { riddenOf } from '../../src/seat/kinds';
import { roundOf } from '../../src/seat/ridable';
import type { Ridden, Sat } from '../../src/seat/ridden';
import { making } from '../../src/seat/rides/machine';
import type { ParkThing } from '../../src/sim/park/plan';

/** All of the park's rides, as somebody has them who tries one after another (docs/plans/theme-park.md). */

const RECIPES = { wheel, tower, ship, carousel, teacups, haunted, slide, dodgems } as const;
const KINDS = ['coaster', ...(Object.keys(RECIPES) as (keyof typeof RECIPES)[])] as const;

function rideOf(kind: (typeof KINDS)[number], later = false): Ridden {
  const own = kind === 'coaster' ? null : RECIPES[kind];
  const model = own && dressed(makeDesign(readRecipe(JSON.parse(JSON.stringify(own))).recipe!, { kind: 'civic', def: kind, design: 1 })); // prettier-ignore
  const thing = { id: 9, kind, u: 0, v: 90, turn: 0, y: 0, ring: own ? undefined : READY_COASTERS[0]!.ring } as unknown as ParkThing; // prettier-ignore
  const picture = {
    models: { get: () => model },
    plain: new MeshBasicMaterial(),
    angles: () => (model?.turns ?? []).map(() => 0),
    carry: () => {},
  } as unknown as ParkPicture;
  expect(roundOf(thing), kind).not.toBeNull();
  making.later = later;
  try {
    return riddenOf(thing, picture, { x: 100, z: 100 })!;
  } finally {
    making.later = false;
  }
}

interface Heard {
  labels: Set<string>;
  hints: Set<string>;
  lines: { t: number; text: string }[];
  plays: { t: number; name: string; how: number }[];
  tunes: { t: number; from: number; to: number; sad: boolean }[];
  caption: string;
}
/** A round of it with a friend, for somebody who presses the button when it asks for it, or now and then. */
function round(on: Ridden, from = 0): Heard {
  const heard: Heard = { labels: new Set(), hints: new Set(), lines: [], plays: [], tunes: [], caption: '' };
  let t = from;
  const sounds = {
    speed() {},
    air() {},
    hums() {},
    play: (name: string, how = 0) => void heard.plays.push({ t, name, how }),
    tune: (a: number, b: number, _loud: number, _high = 1, sad = false) => void heard.tunes.push({ t, from: a, to: b, sad }), // prettier-ignore
  } as unknown as SeatSounds;
  const mates = [{ id: 2, seat: 1, hands: false, look: PLAIN, shirt: '#d8433b' }];
  const sat = { seat: 0, mates, up: 0, handsUp: false, clock: 0, speed: 0, calm: false, soft: false, nameOf: () => 'Sam' }; // prettier-ignore
  const eyes = eyesFor();
  const dt = 1 / 30;
  while (t + dt < on.seconds) {
    const was = t;
    t += dt;
    mates[0]!.hands = t % 5 > 3;
    const s = Object.assign(sat, { clock: t, speed: on.speedAt(t) }) as unknown as Sat;
    on.place({ all: mates, t, dt, time: t, mine: 0, eyes: true, out: true });
    on.eyes(s, eyes, dt, 844 / 390);
    if (on.now) {
      if (on.now(s) || (was < 3 && t >= 3 && !sat.handsUp)) sat.handsUp = !sat.handsUp;
    } else sat.handsUp = t % 6 > 3;
    const text = on.tells?.();
    if (text) heard.lines.push({ t, text });
    if (on.drops?.()) sat.handsUp = false;
    sat.up += ((sat.handsUp ? 1 : 0) - sat.up) * Math.min(1, dt * 9);
    on.hear(sounds, was, t, s);
    for (const label of on.does) heard.labels.add(label);
    if (on.hint) heard.hints.add(on.hint.text);
    if (!heard.caption && t >= on.photoAt) heard.caption = on.caption(s, sat.handsUp);
  }
  return heard;
}

/** What there is to be seen of it: how many triangles, and how many things. */
function seen(o: Object3D): { triangles: number; things: number } {
  let [triangles, things] = [0, 0];
  o.traverseVisible((q) => {
    if (!(q instanceof Mesh)) return;
    const g = (q as Mesh).geometry;
    const n = ((g.index ?? g.attributes.position)?.count ?? 0) / 3;
    triangles += n * (q instanceof InstancedMesh ? q.count : 1);
    if (n) things++;
  });
  return { triangles, things };
}

describe('getting on (docs/plans/theme-park.md, "Made while they get on")', () => {
  for (const kind of KINDS)
    it(`${kind}: made a thing at a time it is never gone, and the same in the end as made at once`, () => {
      const put = (on: Ridden) =>
        on.place({ all: [], t: 0, dt: 1 / 60, time: 1, mine: 0, eyes: true, out: false });
      const atOnce = rideOf(kind);
      expect(making.jobs).toHaveLength(0);
      const on = rideOf(kind, true);
      const all: ReturnType<typeof seen>[] = [];
      try {
        do {
          making.some(0);
          making.later = true;
          put(on);
          making.later = false;
          all.push(seen(on.carrier.group));
        } while (making.jobs.length);
      } finally {
        making.later = false;
        making.jobs.length = 0;
      }
      for (const o of [atOnce, on]) for (let i = 0; i < 3; i++) put(o);
      const whole = seen(on.carrier.group);
      expect(whole).toEqual(seen(atOnce.carrier.group));
      if (kind !== 'coaster') expect(all.length).toBeGreaterThan(1);
      if (kind !== 'coaster') expect(all[0]!.triangles).not.toBe(whole.triangles);
      // (The city's own stands in for what isn't there yet.)
      if (['ship', 'tower', 'wheel', 'carousel', 'teacups'].includes(kind))
        for (const { triangles } of all) expect(triangles).toBeGreaterThan(whole.triangles * 0.25);
      for (const o of [atOnce, on]) o.dispose();
    });

  it('whoever gets off again before it is all there leaves nothing behind', () => {
    const on = rideOf('ship', true);
    expect(making.jobs.length).toBeGreaterThan(0);
    on.dispose();
    const { group } = on.carrier;
    const before = seen(group);
    making.some(Infinity);
    expect(making.jobs).toHaveLength(0);
    expect(seen(group)).toEqual(before);
  });
});

describe('one ride after another', () => {
  for (const kind of KINDS)
    it(`${kind}: the button, the words, the photo and the organ are of one kind with all the others`, () => {
      const on = rideOf(kind);
      expect(on.seconds).toBeGreaterThan(24);
      // (The dodgems are a game: a round of them is as long as a round of anything.)
      expect(on.seconds).toBeLessThan(kind === 'dodgems' ? 95 : 75);
      const h = round(on);
      // What the button does is short enough for it, and an invitation; what stops it is none.
      const [does, stops] = on.does;
      for (const l of h.labels) expect(l.length, l).toBeLessThanOrEqual(12);
      expect(does).toMatch(/!$/);
      if (does !== stops) expect(stops).not.toMatch(/!$/);
      // Somebody on it for the first time is told what there is to do, in one line on a phone.
      for (const text of h.hints) expect(text.length, text).toBeLessThanOrEqual(50);
      expect(h.hints.size).toBeGreaterThan(0);
      // (Longer than that, and it runs into the button on a phone held sideways.)
      for (const { text } of h.lines) expect(text.length, text).toBeLessThanOrEqual(42);
      expect(h.caption).toMatch(/^\S.* · \S.*$/);
      expect(h.caption.length, h.caption).toBeLessThanOrEqual(48);
      const { fact, said } = on.words(0);
      expect(fact).not.toMatch(/[.!]$/);
      expect(said).toMatch(/[.!?]$/);
      // Every note of the organ comes once, from the very first of them on.
      let till = -Infinity;
      const notes = h.tunes.map(({ from, to, sad }) => {
        expect(from, `${kind}: ${till}`).toBeGreaterThanOrEqual(till - 1e-9);
        till = to;
        return notesIn(from, to, sad ? SAD_NOTES : FAIR_NOTES).length;
      });
      if (notes.length) {
        const count = notes.reduce((a, b) => a + b, 0);
        const all = h.tunes[0]!.sad ? SAD_NOTES : FAIR_NOTES;
        expect(count).toBeLessThanOrEqual((till / FAIR_LONG + 1) * all.length);
        // (The one in the haunted house comes up slowly, from somewhere.)
        if (!h.tunes[0]!.sad) expect(notes[0]).toBeGreaterThan(0);
      }
      for (const { name } of h.plays) expect(SEAT_SOUNDS).toHaveProperty(name);
      // Another round begins like the first.
      const again = round(on);
      expect(again.tunes[0]).toEqual(h.tunes[0]);
      on.dispose();
    });
});

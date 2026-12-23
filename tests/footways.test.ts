/**
 * People keep to the pavements (the polish round): they walked out into the middle of the crossroads,
 * where vans drove through them, and jumped ten metres to the next street when their way turned.
 */
import { describe, expect, it } from 'vitest';
import { ROAD_TYPES, isRail } from '../src/data/roads';
import { drawn, streets, type Streets } from './streets';

const RAIL = new URL('./fixtures/streets/rail.citybloom', import.meta.url);
const ASHTON = new URL('../Saves/Ashton.citybloom', import.meta.url);
const DEMO = new URL('../public/demo.citybloom', import.meta.url);

/** Watch the people near a place for `ticks`: how they went, and whether anyone was driven over. */
function watch(s: Streets, cam: { x: number; z: number; distance: number }, ticks: number) {
  const net = s.world.net;
  const last = new Map<number, { x: number; z: number; leg: number }>();
  const out = { corners: 0, crossed: 0, astray: 0, hit: 0, hop: 0, seen: 0 };
  const everyone = new Set<number>();
  // Pairs in the very same place, for how many ticks so far, and those who were for over a second.
  const together = new Map<string, number>();
  const inside = new Set<number>();
  s.view.cam = cam;
  const end = s.tick + ticks;
  while (s.tick < end) {
    s.step(8 / 60);
    const cars = drawn(s, (m) => !m.startsWith('rail-') || m.includes('tram')).filter(
      (c) => Math.hypot(c.x - cam.x, c.z - cam.z) < 140,
    );
    const list = s.people.walkers;
    list.forEach((w, i) => {
      out.seen++;
      everyone.add(w.id);
      const p = last.get(w.id);
      if (p) {
        out.hop = Math.max(out.hop, Math.hypot(w.x - p.x, w.z - p.z));
        if (w.leg > p.leg) out.corners++;
      }
      last.set(w.id, { x: w.x, z: w.z, leg: w.leg });
      for (let k = 0; k < i; k++) {
        const o = list[k]!;
        const pair = `${o.id}/${w.id}`;
        if (Math.hypot(o.x - w.x, o.z - w.z) > 0.05) together.delete(pair);
        else {
          together.set(pair, (together.get(pair) ?? 0) + 8 / 60);
          if (together.get(pair)! > 8) inside.add(w.id);
        }
      }
      for (const id of net.segHash.queryPoint(w.x, w.z, 1)) {
        const seg = s.world.netState.segments.get(id)!;
        if (isRail(seg.type)) continue;
        const curve = net.curve(id);
        const at = curve.project(w);
        if (at.d > ROAD_TYPES[seg.type].width / 2 - 0.3) continue;
        // (Beyond the end of a road is not on it: whatever road is there is asked in its turn.)
        const end = at.s < 0.01 ? 0 : at.s > curve.length - 0.01 ? curve.length : -1;
        if (end >= 0) {
          const e = curve.pointAt(end);
          const t = curve.tangentAt(end);
          if (((w.x - e.x) * t.x + (w.z - e.z) * t.z) * (end ? 1 : -1) > 0.5) continue;
        }
        // On the road: only where people cross it.
        const near = [
          Math.abs(at.s - (s.flow.shape.node(seg.a).foot.get(id) ?? -99)),
          Math.abs(curve.length - at.s - (s.flow.shape.node(seg.b).foot.get(id) ?? -99)),
        ];
        if (Math.min(...near) < 1) out.crossed++;
        else out.astray++;
      }
      for (const c of cars) {
        const along = Math.abs((w.x - c.x) * c.hx + (w.z - c.z) * c.hz);
        const across = Math.abs(-(w.x - c.x) * c.hz + (w.z - c.z) * c.hx);
        if (along < c.half && across < c.width) out.hit++;
      }
    });
  }
  return { ...out, people: everyone.size, inside: inside.size };
}

/** A town's morning rush, with whoever is about by then. */
function morning(file: URL, seed: number): Streets {
  const s = streets(file, seed);
  while (s.hour < 7 || s.hour > 8) s.step(0.8);
  return s;
}

describe('people on foot', () => {
  // Three towns, two draws of trips each, at two busy places in every one: which car meets which walker
  // is chance, so one town and one draw prove little.
  const towns: [string, URL, [number, number][]][] = [
    [
      'a town with trams, buses and a roundabout',
      RAIL,
      [
        [344, 1000],
        [244, 1100],
      ],
    ],
    [
      'a small town',
      ASHTON,
      [
        [259, 1452],
        [251, 1330],
      ],
    ],
    [
      'a town of avenues',
      DEMO,
      [
        [600, 1360],
        [36, 600],
      ],
    ],
  ];
  for (const [name, file, places] of towns)
    for (const seed of [7, 2])
      it(`turn at corners, cross at crossings and never meet a vehicle in ${name}, draw ${seed}`, () => {
        const s = morning(file, seed);
        const all = { corners: 0, crossed: 0, people: 0, inside: 0 };
        for (const [x, z] of places) {
          const r = watch(s, { x, z, distance: 60 }, 300);
          expect(r.seen, 'people about').toBeGreaterThan(1000);
          expect(r.hop, 'the farthest anyone moved in a frame, m').toBeLessThan(0.5);
          expect(r.astray, 'frames someone was out on the road elsewhere').toBe(0);
          expect(r.hit, 'frames someone was under a vehicle').toBe(0);
          for (const k of ['corners', 'crossed', 'people', 'inside'] as const) all[k] += r[k];
        }
        expect(all.corners, 'corners turned').toBeGreaterThan(10);
        expect(all.crossed, 'frames someone was crossing a road').toBeGreaterThan(100);
        // (Up to 7 in 100 were before each kept a little to their own side.)
        expect(all.inside / all.people, 'people standing inside someone else').toBeLessThan(0.02);
      }, 60_000);

  it('keep to the pavement as it is drawn round the corners', () => {
    // Round a corner the kerb runs straight from where the one road's edge ends to where the next one's
    // starts (`buildJunction` in render/roadMesh.ts): the walkers' way lies behind it.
    let corners = 0;
    for (const [, file] of towns) {
      const s = morning(file, 7);
      const { edge } = s.flow.shape.node(-1);
      expect(edge).toBeInstanceOf(Map);
      const seen = new Set<object>();
      for (const [x, z] of towns.find((t) => t[1] === file)![2]) {
        s.view.cam = { x, z, distance: 60 };
        for (let k = 0; k < 200; k++) {
          s.step(0.8);
          for (const w of s.people.walkers) {
            const way = w.way;
            const node = s.flow.shape.endNode(w.legs[w.leg]!);
            const info = s.flow.shape.node(node);
            if (!way || seen.has(way) || info.kind !== 'plain' || info.tight.size) continue;
            seen.add(way);
            const arms = s.world.net
              .segmentsAt(node)
              .filter((id) => info.edge.has(id))
              .map((id) => ({
                d: s.world.net.directionAt(id, node),
                half: ROAD_TYPES[s.world.netState.segments.get(id)!.type].width / 2,
                edge: info.edge.get(id)!,
              }))
              .sort((a, b) => Math.atan2(a.d.z, a.d.x) - Math.atan2(b.d.z, b.d.x));
            // Every point they turn at, and halfway to the next, against each corner's kerb.
            for (let i = 0; i + 1 < way.over.length; i++) {
              if (way.over[i + 1]! >= 0) continue;
              const px = (way.pts[i * 2]! + way.pts[i * 2 + 2]!) / 2 - info.x;
              const pz = (way.pts[i * 2 + 1]! + way.pts[i * 2 + 3]!) / 2 - info.z;
              arms.forEach((a, k) => {
                const b = arms[(k + 1) % arms.length]!;
                const [ax, az] = [a.d.x * a.edge - a.d.z * a.half, a.d.z * a.edge + a.d.x * a.half];
                const [bx, bz] = [b.d.x * b.edge + b.d.z * b.half, b.d.z * b.edge - b.d.x * b.half];
                const [ex, ez] = [bx - ax, bz - az];
                const len = Math.hypot(ex, ez);
                const u = ((px - ax) * ex + (pz - az) * ez) / (len * len || 1);
                if (len < 0.5 || u < 0 || u > 1) return;
                const out = ((px - ax) * -ez + (pz - az) * ex) / len;
                // On this corner's side of the junction, not across it.
                if (Math.abs(out) > 3) return;
                corners++;
                const middle = (-ax * -ez + -az * ex) / len;
                expect(out * Math.sign(middle), 'metres out over the kerb').toBeLessThan(0.1);
              });
            }
          }
        }
      }
    }
    expect(corners, 'corners looked at').toBeGreaterThan(20);
  }, 60_000);

  it('are still on their crossing, for the traffic too, while the game is paused', () => {
    const s = morning(RAIL, 7);
    s.view.cam = { x: 344, z: 1000, distance: 60 };
    for (let k = 0; k < 2000 && !s.flow.afoot.length; k++) s.step(8 / 60);
    const [arms, out] = [[...s.flow.feet], [...s.flow.afoot]];
    expect(out.length, 'people on a crossing').toBeGreaterThan(0);
    s.step(0);
    expect([...s.flow.feet]).toEqual(arms);
    expect(s.flow.afoot).toEqual(out);
  }, 60_000);

  it('have no car set down on their crossing: every trip sets out behind the line', () => {
    for (const [, file] of towns) {
      const s = streets(file, 7);
      const over: string[] = [];
      let trips = 0;
      const add = s.flow.add.bind(s.flow);
      s.flow.add = (m, leg, t) => {
        add(m, leg, t);
        if (m.kind !== 'car') return;
        trips++;
        if (m.t + m.half > m.line_ + 0.01) over.push(`car ${m.id}: ${m.t + m.half} past ${m.line_}`);
      };
      for (let k = 0; k < 500; k++) s.step(0.8);
      expect(trips, 'trips set out').toBeGreaterThan(50);
      expect(over, 'set down past the line').toEqual([]);
    }
  }, 60_000);

  it('walk back the way they came from a road nobody lets them over, and nobody vanishes at the kerb', () => {
    const s = morning(RAIL, 7);
    s.view.cam = { x: 344, z: 1000, distance: 60 };
    s.flow.clearToCross = () => false;
    const last = new Map<number, { x: number; z: number; waited: number; homeward: boolean }>();
    const back = new Set<number>();
    let [vanished, waited] = [0, 0];
    let hop = 0;
    for (let k = 0; k < 4000; k++) {
      s.step(0.2);
      const here = new Set(s.people.walkers.map((w) => w.id));
      for (const [id, was] of last)
        if (!here.has(id)) {
          if (was.waited > 200) vanished++;
          last.delete(id);
        }
      for (const w of s.people.walkers) {
        const was = last.get(w.id);
        if (was) hop = Math.max(hop, Math.hypot(w.x - was.x, w.z - was.z));
        if (was && was.homeward !== w.homeward) back.add(w.id);
        waited = Math.max(waited, w.waited);
        last.set(w.id, { x: w.x, z: w.z, waited: w.waited, homeward: w.homeward });
      }
    }
    expect(waited, 'ticks somebody waited').toBeGreaterThan(200);
    expect(back.size, 'people who turned back').toBeGreaterThan(5);
    expect(vanished, 'people gone from where they waited').toBe(0);
    expect(hop, 'the farthest anyone moved in a step, m').toBeLessThan(0.7);
  }, 60_000);

  it('with nobody left at home for a trip the street is as full as it will be, and paused nobody turns up', () => {
    const s = morning(RAIL, 7);
    // (A city opened from a save has its trips worked out over its first hours.)
    while (!s.world.trips.length) s.step(0.8);
    s.view.cam = { x: 344, z: 1000, distance: 200 };
    // One of each home is out at a time, as `People.setsOut` has it for the smallest.
    let asked = 0;
    s.people.who = (trip) => {
      asked++;
      return s.people.walkers.some((w) => w.trip.from === trip.from)
        ? null
        : { home: trip.from, born: 0, slot: 0 };
    };
    for (let k = 0; k < 60; k++) s.step(0.13);
    expect(s.people.count).toBeGreaterThan(10);
    for (let k = 0; k < 40; k++) s.step(0);
    const there = s.people.walkers.map((w) => w.id);
    asked = 0;
    for (let k = 0; k < 200; k++) s.step(0);
    expect(s.people.walkers.map((w) => w.id)).toEqual(there);
    expect(asked, 'asked again while nothing moves').toBe(0);
    // And the homes are asked again as people get back.
    for (let k = 0; k < 600; k++) s.step(0.5);
    expect(asked).toBeGreaterThan(5);
  }, 60_000);
});

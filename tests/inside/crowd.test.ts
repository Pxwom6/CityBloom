import { describe, expect, it } from 'vitest';
import { Crowd, wayTo } from '../../src/inside/crowd';
import { blocked, floorUnder } from '../../src/inside/ground';
import { gather } from '../../src/inside/gather';
import { NOISES } from '../../src/inside/noises';
import { pretend } from '../../src/inside/pretend';
import { openSite, type Site } from '../../src/inside/site';
import { ROOM_SOUNDS } from '../../src/inside/sounds';
import { BODY, RoomPlace, Stroll, walkerIn } from '../../src/inside/roomPlace';

/** People and the player on the floor of a room: round the furniture, never through it. */

const rooms = gather(
  import.meta.glob<Record<string, unknown>>('../../src/models/recipes/inside/*/*.ts', { eager: true }),
);
const at = (design: string, hour: number, seed = 3): Site =>
  pretend({ design, seed, when: { hour, season: 'summer', weather: 'clear' } });
const open = (design: string, hour: number) => {
  const site = at(design, hour);
  return { site, ...openSite(site, rooms.get(design) ?? null) };
};

describe('the way across a room', () => {
  it.each([...rooms.keys(), 'I101', 'R013', 'C001'])(
    '%s: from the door to everybody, on the floor',
    (design) => {
      const { ground, cast } = open(design, 11);
      expect(cast.length).toBeGreaterThan(0);
      for (const p of cast) {
        const way = wayTo(ground, [ground.start.x, 0, ground.start.z], p.at);
        expect(way, `${p.key} at ${p.at.join()}`).not.toBeNull();
        for (const [x, y, z] of way!) {
          expect(Number.isFinite(x + y + z)).toBe(true);
          // (A corner cut may graze a chair, never go through the middle of one.)
          expect(blocked(ground, x, z, y, 0.03), `${design} ${x},${z}`).toBe(false);
        }
        const end = way!.at(-1)!;
        expect(Math.hypot(end[0] - p.at[0], end[2] - p.at[2])).toBeLessThan(1.4);
      }
    },
  );
});

describe('an evening at home', () => {
  it('whoever comes home comes in by the door, and at night they are all in bed', () => {
    const noon = open('R001', 11);
    const some = noon.site.guests.slice(0, 1);
    const crowd = new Crowd(
      noon.ground,
      noon.cast.filter((c) => c.guest === some[0]),
    );
    expect(crowd.shown).toHaveLength(1);
    crowd.update(noon.site.guests, 16.9, 17, noon.site.roll);
    expect(crowd.shown).toHaveLength(noon.site.guests.length);
    const { door } = noon.ground;
    const fresh = crowd.shown.filter((p) => p.guest !== some[0]);
    for (const p of fresh) expect(Math.hypot(p.at[0] - door.x, p.at[2] - door.z)).toBeLessThan(0.3);
    // Half a minute is enough for anybody to be where they are going.
    for (let k = 0; k < 30 * 30; k++) crowd.step(1 / 30);
    for (const p of crowd.shown) expect(p.pose).not.toBe('walk');

    const night = at('R001', 23.5);
    crowd.update(night.guests, 22.9, 23.5, noon.site.roll);
    for (let k = 0; k < 30 * 30; k++) crowd.step(1 / 30);
    expect(crowd.shown.length).toBe(night.guests.length);
    expect(crowd.shown.some((p) => p.pose === 'lie')).toBe(true);
    // And nobody is where somebody else is.
    const spots = crowd.shown.map((p) => p.at.map((v) => v.toFixed(2)).join());
    expect(new Set(spots).size).toBe(spots.length);
  });

  it('whoever goes, goes out by the door and is gone', () => {
    const { ground, cast } = open('R001', 11);
    const crowd = new Crowd(ground, cast);
    crowd.update([], 7.9, 8, 1);
    expect(crowd.shown.length).toBe(cast.length);
    for (let k = 0; k < 30 * 30; k++) crowd.step(1 / 30);
    expect(crowd.shown).toEqual([]);
  });

  it('with less motion they are simply there', () => {
    const { ground, cast, site } = open('R001', 11);
    const crowd = new Crowd(ground, [], true);
    crowd.update(site.guests, 16.9, 17, site.roll);
    expect(crowd.shown.length).toBe(cast.length);
    for (const p of crowd.shown) expect(p.pose).not.toBe('walk');
  });
});

describe('a place that is shut for the night', () => {
  it.each(['I103', 'C223-3', 'I202-3', 'C121', 'library', 'militaryhq', 'I101'])(
    '%s has somebody in it, and it isn’t those of the day',
    (design) => {
      for (const seed of [1, 2, 3, 4]) {
        const site = at(design, 23, seed);
        const { cast } = openSite(site, rooms.get(design) ?? null);
        expect(cast).toHaveLength(1);
        const [one] = cast;
        expect(one!.guest.as).toBe('night');
        expect(one!.guest.says.length).toBeGreaterThan(5);
        // Asleep at a desk, or up and about with a mop or a torch.
        if (one!.guest.asleep) expect(one!.build).toMatchObject({ asleep: true });
        else expect(['guard', 'cleaner']).toContain(one!.build.wear);
      }
    },
  );

  it('nobody sleeps standing up: with no chair in the place they sit down on the floor', () => {
    let floor = 0;
    for (const design of rooms.keys())
      for (const seed of [1, 2]) {
        const { cast } = openSite(at(design, 23.5, seed), rooms.get(design)!);
        for (const p of cast.filter((q) => q.guest.asleep)) {
          expect(['doze', 'lie'], `${design}, night ${seed}`).toContain(p.pose);
          if (p.guest.as === 'night' && p.at[1] < 0.05) floor++;
        }
      }
    expect(floor).toBeGreaterThan(10);
  });

  it('a guard goes on a round, and never through the furniture', () => {
    for (const seed of Array.from({ length: 12 }, (_, i) => i + 1)) {
      const site = at('I103', 23, seed);
      const { ground, cast } = openSite(site, rooms.get('I103') ?? null);
      if (cast[0]!.guest.asleep) continue;
      const crowd = new Crowd(ground, cast);
      let [gone, last] = [0, [...cast[0]!.at]];
      for (let k = 0; k < 40 * 30; k++) {
        crowd.step(1 / 30);
        const p = crowd.shown[0]!;
        gone += Math.hypot(p.at[0] - last[0]!, p.at[2] - last[2]!);
        last = [...p.at];
        expect(blocked(ground, p.at[0], p.at[2], p.at[1], 0.03)).toBe(false);
      }
      expect(gone).toBeGreaterThan(4);
      // With less motion they stand.
      const still = new Crowd(ground, cast, true);
      for (let k = 0; k < 20 * 30; k++) still.step(1 / 30);
      expect(still.shown[0]!.at).toEqual(cast[0]!.at);
    }
  });
});

describe('the player', () => {
  it('stays on the floor and between the walls, wherever they are pushed', () => {
    for (const design of ['R001', 'R213-2', 'C011-2', 'firestation']) {
      const { ground } = open(design, 11);
      const place = new RoomPlace(ground);
      const w = walkerIn(ground);
      let turn = 1;
      for (let k = 0; k < 4000; k++) {
        if (k % 40 === 0) turn = (turn * 48271) % 2147483647;
        const a = (turn % 360) * (Math.PI / 180);
        w.step(place, { x: Math.cos(a), z: Math.sin(a), jump: k % 97 === 0 }, 1 / 30);
        for (const wall of ground.walls)
          expect((w.x - wall.mid[0]) * wall.n[0] + (w.z - wall.mid[1]) * wall.n[1]).toBeGreaterThan(0.1);
        expect(w.y).toBeGreaterThanOrEqual(floorUnder(ground, w.x, w.z, w.y) - 0.6);
      }
      expect(w.gone).toBeGreaterThan(20);
    }
  });
});

describe('the player goes where they are sent', () => {
  it.each([...rooms.keys(), 'I101', 'R013', 'C001'])(
    '%s: to everybody there, on their own feet',
    (design) => {
      const { ground, cast } = open(design, 11);
      const place = new RoomPlace(ground);
      for (const p of cast) {
        const w = walkerIn(ground);
        const way = wayTo(ground, [w.x, 0, w.z], p.at, BODY.r)!;
        const end = way.at(-1)!;
        const stroll = new Stroll([...way]);
        for (let k = 0; k < 60 * 30; k++) {
          const ask = stroll.ask(w, 1 / 60);
          if (!ask) break;
          w.step(place, ask, 1 / 60);
        }
        const off = Math.hypot(w.x - end[0], w.z - end[2]);
        expect(off, `${p.key} at ${p.at.join()}, stuck at ${w.x},${w.y},${w.z}`).toBeLessThan(0.2);
      }
    },
  );

  it('and up a flight as steep as a ship’s, whose every tread has a higher one right behind it', () => {
    const { ground } = open('R003-2', 11);
    const w = walkerIn(ground);
    // (To the little window, up on the boat.)
    const way = wayTo(ground, [w.x, 0, w.z], [0.75, 0.9, 0.53], BODY.r)!;
    const end = way.at(-1)!;
    expect(end[1]).toBeGreaterThan(0.8);
    const stroll = new Stroll([...way]);
    for (let k = 0; k < 60 * 30; k++) {
      const ask = stroll.ask(w, 1 / 60);
      if (!ask) break;
      w.step(new RoomPlace(ground), ask, 1 / 60);
    }
    expect(Math.hypot(w.x - end[0], w.z - end[2])).toBeLessThan(0.2);
    expect(w.y).toBeCloseTo(end[1], 1);
  });

  it('and to the top of every flight there is', () => {
    const [fallen, climbed] = [[] as string[], [] as string[]];
    for (const design of rooms.keys()) {
      const { ground } = open(design, 11);
      const place = new RoomPlace(ground);
      for (const s of ground.steps) {
        if (s.to === undefined || Math.max(s.y, s.to) < 0.5) continue;
        // The upper end of it, wherever it is turned.
        const [a, v] = [(s.deg * Math.PI) / 180, (s.to > s.y ? 1 : -1) * (s.d / 2 - 0.05)];
        const top = [s.x + Math.sin(a) * v, Math.max(s.y, s.to), s.z + Math.cos(a) * v] as const;
        const w = walkerIn(ground);
        const way = wayTo(ground, [w.x, 0, w.z], top, BODY.r);
        const end = way?.at(-1);
        if (!end || Math.hypot(end[0] - top[0], end[2] - top[2]) > 0.5 || top[1] - end[1] > 0.3) {
          fallen.push(`${design} ${top.map((q) => q.toFixed(1)).join()}: no way`);
          continue;
        }
        const stroll = new Stroll([...way!]);
        for (let k = 0; k < 60 * 30; k++) {
          const ask = stroll.ask(w, 1 / 60);
          if (!ask) break;
          w.step(place, ask, 1 / 60);
        }
        const there = Math.hypot(w.x - end[0], w.z - end[2]) < 0.2 && Math.abs(w.y - end[1]) < 0.3;
        (there ? climbed : fallen).push(`${design} ${top.map((q) => q.toFixed(1)).join()}`);
      }
    }
    expect(fallen).toEqual([]);
    expect(climbed.length).toBeGreaterThan(10);
  });
});

describe('the sounds of a room', () => {
  it('there is one for every toy’s', () => {
    expect(Object.keys(NOISES).sort()).toEqual([...ROOM_SOUNDS].sort());
  });
});

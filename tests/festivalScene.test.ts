import { Matrix4, PerspectiveCamera, Vector3, type InstancedMesh } from 'three';
import { describe, expect, it } from 'vitest';
import { FESTIVALS, KITS, LEAGUE, clubOf, type FestivalId } from '../src/data/festivals';
import type { ClientWorld } from '../src/client/world';
import { buildingYaw } from '../src/render/buildings';
import { Calm } from '../src/render/calm';
import type { Crowd } from '../src/render/crowd';
import type { Mover } from '../src/render/roadFlow';
import { FESTIVAL_QUALITY, FestivalEffects, PACE } from '../src/render/festivals';
import {
  PROP_ROOM,
  planFair,
  planStroll,
  siteOf,
  strollAt,
  type FairPlan,
  type Site,
} from '../src/render/festivalPlan';
import { walksTo } from '../src/render/festivalWalks';
import { Fireworks, facing } from '../src/render/fireworks';
import { ballAt } from '../src/render/matchDay';
import { scoreAt } from '../src/render/scoreline';
import type { FestivalNow } from '../src/sim/systems/festivals';
import type { MatchSummary } from '../src/sim/systems/season';
import { placeAlong } from './helpers';
import { streets, type Streets } from './streets';

/** What a festival and a match look like, without a screen (City Life, feature 3): where things stand and who goes where. */

const ASHTON = new URL('../Saves/Ashton.citybloom', import.meta.url);

/** Ashton with a plaza on one of its streets, where a festival can be put on. */
function town(): Streets {
  const s = streets(ASHTON);
  s.sim.testMode = true;
  s.sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  s.sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 200_000 });
  const longest = [...s.sim.state.net.segments.values()]
    .filter((g) => g.type === 'street' && s.sim.isSegmentConnected(g.id))
    .sort((a, b) => s.sim.net.curve(b.id).length - s.sim.net.curve(a.id).length);
  for (const g of longest)
    try {
      placeAlong(s.sim, 'plaza', g.id);
      return s;
    } catch {
      // No room along this one.
    }
  throw new Error('no room for a plaza');
}
/** Put one on there now. */
function hold(s: Streets, id: FestivalId, size: 'small' | 'big'): FestivalNow {
  expect(s.sim.dispatch({ type: 'cheat', cheat: 'festival', festival: id, size }).ok).toBe(true);
  s.step(1);
  return s.world.stats.festivals!.now!;
}
function fair(id: FestivalId, size: 'small' | 'big'): { s: Streets; now: FestivalNow } {
  const s = town();
  return { s, now: hold(s, id, size) };
}
function laid(world: ClientWorld, now: FestivalNow): { site: Site; plan: FairPlan } {
  const site = siteOf(world, now, buildingYaw(world.civics.get(now.civic)!))!;
  return { site, plan: planFair(world, site, now) };
}

describe('the fair, laid out', () => {
  it('stands down both kerbs with a way kept clear, the gate open and nothing in anything', () => {
    const s = town();
    for (const f of FESTIVALS) {
      const now = hold(s, f.id, 'big');
      const { site, plan } = laid(s.world, now);
      const st = site.street!;
      expect(st, f.id).toBeTruthy();
      expect(plan.stalls.length, f.id).toBeGreaterThan(3);
      for (const a of plan.stalls) {
        // Three metres and more down the middle for whatever has to get through.
        const p = st.curve.project(a);
        expect(p.d, f.id).toBeGreaterThan(st.half - 0.5);
        expect(p.s).toBeGreaterThanOrEqual(st.from - 0.01);
        expect(p.s).toBeLessThanOrEqual(st.to + 0.01);
        if (Math.sign(a.v) === st.side) expect(Math.abs(a.s - st.s)).toBeGreaterThan(3);
        for (const b of plan.stalls)
          if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(2.9);
      }
      for (const who of [...plan.stand, ...plan.sit])
        for (const p of plan.props)
          if (p.kind !== 'rug' && p.kind !== 'barrier')
            expect(Math.hypot(p.x - who.x, p.z - who.z), `${f.id} ${p.kind}`).toBeGreaterThan(
              PROP_ROOM[p.kind] * p.size * 0.6,
            );
      // The same for everybody who looks.
      expect(laid(s.world, now).plan).toEqual(plan);
      const small = laid(s.world, { ...now, size: 'small' }).plan;
      expect(small.stalls.length, f.id).toBeLessThan(plan.stalls.length);
      expect(small.ropes.length, f.id).toBeLessThan(plan.ropes.length);
    }
  });

  it('in a park of the player’s own model, whatever is in it, all keep to its edge', () => {
    const { s, now } = fair('townday', 'big');
    s.world.civics.get(now.civic)!.look = '0123456789abcdef';
    const { site, plan } = laid(s.world, now);
    const inside = [...plan.stand, ...plan.sit, ...plan.poles, ...plan.props].filter((p) => {
      const [dx, dz] = [p.x - site.x, p.z - site.z];
      const [c, k] = [Math.cos(site.yaw), Math.sin(site.yaw)];
      return Math.abs(dx * c - dz * k) < site.w / 2 - 2.6 && Math.abs(dx * k + dz * c) < site.d / 2 - 2.6;
    });
    expect(inside).toEqual([]);
    expect(plan.stand.length).toBeGreaterThan(20);
    expect(plan.stalls.length).toBeGreaterThan(5);
  });

  it('strollers keep to the way between the stalls and never jump', () => {
    const { s, now } = fair('harvest', 'big');
    const { site, plan } = laid(s.world, now);
    const st = site.street!;
    const at = { s: 0, v: 0, dir: 0, walking: false };
    for (let k = 0; k < 40; k++) {
      const w = planStroll(now, st, plan.stalls, k, PACE);
      let last: { s: number; v: number } | null = null;
      for (let t = 0; t < 900; t += 0.5) {
        strollAt(w, t, at);
        expect(Math.abs(at.v)).toBeLessThanOrEqual(st.half - 1.8);
        expect(at.s).toBeGreaterThan(st.from - 2);
        expect(at.s).toBeLessThan(st.to + 2);
        if (last) expect(Math.hypot(at.s - last.s, at.v - last.v)).toBeLessThanOrEqual(PACE * 0.5 + 1e-6);
        last = { s: at.s, v: at.v };
      }
    }
  });

  it('people walk there from real homes, street by street, and end at the gate', () => {
    const { s, now } = fair('harvest', 'big');
    const { site } = laid(s.world, now);
    const st = site.street!;
    const trips = walksTo(s.world, now.civic, st.seg, st.s, 30);
    expect(trips.length).toBeGreaterThan(10);
    const segs = s.world.netState.segments;
    const nodeAt = (l: { seg: number; s0: number; s1: number }, end: boolean) => {
      const seg = segs.get(l.seg)!;
      return l.s1 > l.s0 === end ? seg.b : seg.a;
    };
    for (const t of trips) {
      expect(t.purpose).toBe('event');
      expect(s.world.buildings.get(t.from)?.zone).toBe(1);
      const last = t.legs.at(-1)!;
      expect([last.seg, last.s1]).toEqual([st.seg, st.s]);
      for (let i = 1; i < t.legs.length; i++)
        expect(nodeAt(t.legs[i - 1]!, true)).toBe(nodeAt(t.legs[i]!, false));
    }
  });
});

describe('the fair, drawn', () => {
  function effects(s: Streets, quality: 'high' | 'phone' = 'high', still = false) {
    const fx = new FestivalEffects(s.world, new Calm(() => still), () => still);
    fx.quality = FESTIVAL_QUALITY[quality];
    fx.flow = s.flow;
    const camera = new PerspectiveCamera(45, 1.6, 1, 5000);
    let time = 0;
    const draw = (at: { x: number; z: number }, night: number, dt = 0.1) => {
      camera.position.set(at.x, 80, at.z + 80);
      camera.lookAt(at.x, 0, at.z);
      camera.updateMatrixWorld();
      time += dt;
      fx.update({
        time,
        tick: s.world.displayTick,
        camera,
        distance: Math.hypot(80, 80),
        night,
        pxPerMetre: 1000,
        look: { season: [0, 1, 0, 0], kind: 'clear', strength: 0, wet: 0, snow: 0, winter: 0 },
        mapOn: false,
      });
    };
    return { fx, draw };
  }

  it('closes its street, fills it, and is gone when it is over', () => {
    const { s, now } = fair('midsummer', 'big');
    const { fx, draw } = effects(s);
    draw(now, 0);
    expect(fx.streets.size).toBe(1);
    expect(fx.takeStreetsMoved()).toBe(true);
    expect(fx.takeStreetsMoved()).toBe(false);
    expect([...fx.closedWith(new Set([999]))].sort((a, b) => a - b)).toContain(999);
    expect(fx.stats.stalls).toBeGreaterThan(5);
    const early = fx.stats.crowd;
    for (let i = 0; i < 150; i++) s.step(1);
    draw(now, 0);
    // They come over the first part of it.
    expect(fx.stats.crowd).toBeGreaterThan(early);
    expect(fx.guests!.trips.length).toBeGreaterThan(5);
    expect(fx.guests!.home).toBe(false);
    for (let i = 0; i < 9 * 60 - 140; i++) s.step(1);
    expect(s.world.stats.festivals!.now).toBeNull();
    draw(now, 1);
    expect(fx.streets.size).toBe(0);
    expect(fx.guests).toBeNull();
    expect([fx.stats.crowd, fx.stats.stalls, fx.stats.sparks]).toEqual([0, 0, 0]);
  }, 60_000);

  it('a fire engine comes through it: down the middle, clear of the stalls, and everyone stands aside', () => {
    const { s, now } = fair('midsummer', 'big');
    const { fx, draw } = effects(s);
    draw(now, 0);
    const { plan, site } = laid(s.world, now);
    const st = site.street!;
    s.flow.closeStreets(fx.closedWith(new Set()));
    for (let i = 0; i < 150; i++) s.step(1);
    // Fires in the houses along the street, and the station's engines out to them.
    const near = [...s.sim.state.buildings.values()]
      .filter((b) => b.state === 1)
      .sort((a, b) => Math.hypot(a.x - now.x, a.z - now.z) - Math.hypot(b.x - now.x, b.z - now.z));
    for (const b of near.slice(0, 6)) s.sim.dispatch({ type: 'cheat', cheat: 'ignite', id: b.id });
    let seen = 0;
    let touched = 0;
    let stalls = Infinity;
    const turned = new Map<Mover, number>();
    const m = new Matrix4();
    const { people } = (fx as unknown as { crowd: Crowd }).crowd;
    for (let t = 0; t < 500; t += 0.5) {
      s.step(0.5);
      draw(now, 0, 0.03);
      for (const v of s.flow.movers) {
        const l = v.legs[v.leg];
        if (v.gone || v.kind === 'car' || l?.seg !== st.seg) continue;
        // (Turning round to go home it needs the width of the street, whoever is in it.)
        if (v.join) turned.set(v, t);
        if (v.join || t - (turned.get(v) ?? -99) < 6) continue;
        const at = l.s0 + Math.sign(l.s1 - l.s0) * v.t;
        // (Swinging out to the middle as it turns in, it passes the barriers and no stall.)
        if (at < st.from + 6 || at > st.to - 6) continue;
        seen++;
        const c = Math.cos(v.heading);
        const k = Math.sin(v.heading);
        /** How far a point is from the vehicle's side, seen from above. */
        const off = (x: number, z: number) => {
          const [dx, dz] = [x - v.x, z - v.z];
          const along = Math.max(0, Math.abs(dx * c + dz * k) - v.half);
          return Math.hypot(along, Math.max(0, Math.abs(dz * c - dx * k) - 1.2));
        };
        let near = Infinity;
        for (let i = 0; i < people.count; i++) {
          people.getMatrixAt(i, m);
          near = Math.min(near, off(m.elements[12]!, m.elements[14]!));
        }
        if (!near) touched++;
        // A stall's counter stands a metre out from its middle.
        for (const q of plan.stalls)
          stalls = Math.min(stalls, off(q.x - Math.sin(q.yaw), q.z - Math.cos(q.yaw)));
      }
    }
    expect(seen, 'an engine on the street').toBeGreaterThan(5);
    // (But for a moment as it pulls out on the slant.)
    expect(touched / seen, 'nobody in its way').toBeLessThan(0.02);
    expect(stalls, 'nor a stall').toBeGreaterThan(0.1);
  }, 60_000);

  it('its parade goes up the street and back; with less motion asked for it stands there, flags and all', () => {
    const run = (still: boolean) => {
      const { s, now } = fair('midsummer', 'big');
      const { fx, draw } = effects(s, 'high', still);
      fx.flow = null;
      const flags = () => {
        draw(now, 0);
        const m = fx.group.getObjectByName('festival-flags') as InstancedMesh;
        return [...(m.instanceMatrix.array as Float32Array)].slice(0, m.count * 16);
      };
      for (let i = 0; i < 200; i++) s.step(1);
      const first = flags();
      for (let i = 0; i < 25; i++) s.step(1);
      return { first, then: flags(), street: laid(s.world, now).site.street! };
    };
    const moving = run(false);
    expect(moving.first.length).toBeGreaterThan(16);
    expect(moving.then).not.toEqual(moving.first);
    const still = run(true);
    expect(still.first.length).toBe(moving.first.length);
    expect(still.then).toEqual(still.first);
    // In the middle of the street, all of them in it, facing one way.
    const { street } = still;
    const along = Array.from({ length: still.first.length / 16 }, (_, k) =>
      street.curve.project({ x: still.first[k * 16 + 12]!, z: still.first[k * 16 + 14]! }),
    );
    for (const p of along) {
      expect(p.s).toBeGreaterThan(street.from);
      expect(p.s).toBeLessThan(street.to);
      expect(p.d).toBeLessThan(street.half);
    }
    const mid = along.reduce((n, p) => n + p.s, 0) / along.length;
    expect(Math.abs(mid - (street.from + street.to) / 2)).toBeLessThan(6);
  });

  it('costs a phone a third of what it costs High, and never more than a quality may have', () => {
    for (const k of ['sparks', 'lights', 'crowd', 'stands'] as const)
      expect(FESTIVAL_QUALITY.phone[k], k).toBeLessThanOrEqual(FESTIVAL_QUALITY.high[k] / 3);
    const { s, now } = fair('lights', 'big');
    for (let i = 0; i < 100; i++) s.step(1);
    for (const q of ['high', 'phone'] as const) {
      const { fx, draw } = effects(s, q);
      draw(now, 1);
      expect(fx.stats.crowd, q).toBeGreaterThan(q === 'high' ? 80 : 30);
      expect(fx.stats.crowd, q).toBeLessThanOrEqual(FESTIVAL_QUALITY[q].crowd);
      expect(fx.stats.lights, q).toBeGreaterThan(100);
      expect(fx.stats.lights, q).toBeLessThanOrEqual(FESTIVAL_QUALITY[q].lights);
    }
  });

  it('rockets go up when it is dark; softened, there are fewer and nothing flashes', () => {
    const show = (soft: boolean) => {
      const f = new Fireworks();
      f.setSparks(FESTIVAL_QUALITY.high.sparks);
      let bangs = 0;
      let light = 0;
      f.onBurst = () => bangs++;
      for (let t = 0; t < 40; t += 1 / 60) {
        f.update(t, t / 40, [{ x: 0, y: 0, z: 0 }], true, soft, 5, 1000);
        light = Math.max(light, f.light);
      }
      return { bangs, light, alive: f.alive };
    };
    const [plain, soft] = [show(false), show(true)];
    expect(plain.bangs).toBeGreaterThan(30);
    expect(soft.bangs).toBeLessThan(plain.bangs * 0.75);
    expect(soft.bangs).toBeGreaterThan(8);
    expect(plain.light).toBeGreaterThan(0.5);
    expect(soft.light).toBe(0);
  });
});

describe('a match, drawn', () => {
  const m: MatchSummary = {
    name: 'Saltergate',
    civic: 1,
    kickOff: 9_000,
    until: 9_000 + 2 * LEAGUE.half + LEAGUE.break,
    crowd: 12_000,
    home: [12, 88],
    away: [40],
  };

  it('the score goes up as each goal goes in, and the clock stops for half time', () => {
    const at = (t: number) => scoreAt(m, m.kickOff + t);
    expect(at(-5)).toMatchObject({ phase: 'before', home: 0, away: 0 });
    expect(at(11.9)).toMatchObject({ phase: 'first', home: 0, minute: 12 });
    expect(at(12)).toMatchObject({ home: 1, away: 0 });
    expect(at(50)).toMatchObject({ phase: 'break', home: 1, away: 1, minute: 45 });
    expect(at(61)).toMatchObject({ phase: 'second', minute: 47 });
    expect(at(104)).toMatchObject({ home: 2, minute: 90 });
    expect(at(110)).toMatchObject({ phase: 'over', home: 2, away: 1 });
  });

  it('the ball is in the net when a goal is given, on the pitch when it isn’t, and never jumps', () => {
    const p = { x: 0, z: 0, up: 0 };
    let last: { x: number; z: number } | null = null;
    for (let t = 0; t < 105; t += 0.1) {
      ballAt(m, m.kickOff + t, p);
      expect(Math.abs(p.x)).toBeLessThanOrEqual(31);
      expect(Math.abs(p.z)).toBeLessThanOrEqual(20);
      if (last && (t < 44.9 || t > 60.2))
        expect(Math.hypot(p.x - last.x, p.z - last.z), `at ${t}`).toBeLessThan(4);
      last = { x: p.x, z: p.z };
    }
    // The city attacks one end before the break and the other after it; the visitors the other way about.
    for (const [t, way] of [
      [12, 1],
      [40, -1],
      [88, -1],
    ] as const) {
      ballAt(m, m.kickOff + t + 1, p);
      expect(Math.sign(p.x), `goal at ${t}`).toBe(way);
      expect(Math.abs(p.x)).toBeGreaterThan(26);
    }
  });

  it('no two clubs that meet wear shirts taken for each other', () => {
    const far = (a: string, b: string) =>
      Math.hypot(...[1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)));
    for (const [shirt, trim] of KITS)
      for (const town of [...LEAGUE.others, 'Ashford', 'Norton', 'Ivy Spa'])
        expect(far(clubOf(town, { name: 'x', shirt, trim }).shirt, shirt)).toBeGreaterThan(150);
  });
});

describe('a ring or a heart in the sky', () => {
  // New Year on the Islands had a striped stick across it: a ring of sparks, seen along its edge.
  it('is open to whoever looks, from any side, height and distance', () => {
    const at = { x: 400, y: 60, z: 1390 };
    const [across, up] = [new Vector3(), new Vector3()];
    let least = 1;
    for (const far of [40, 250, 2_500])
      for (let side = 0; side < 6.28; side += 0.35)
        for (const height of [-1.5, -0.4, 0, 0.3, 1, 1.5, Math.PI / 2])
          for (const turn of [0, 0.8, 2.1, 3.9, 5.5])
            for (const roll of [0, 0.5, 1])
              for (const upright of [false, true]) {
                const v = new Vector3(
                  Math.cos(side) * Math.cos(height),
                  Math.sin(height),
                  Math.sin(side) * Math.cos(height),
                );
                const eye = v
                  .clone()
                  .multiplyScalar(far)
                  .add(new Vector3(at.x, at.y, at.z));
                facing(at, eye, turn, roll, upright, across, up);
                expect(across.length()).toBeCloseTo(1, 5);
                expect(up.length()).toBeCloseTo(1, 5);
                expect(across.dot(up)).toBeCloseTo(0, 5);
                // How deep it is on the picture for its width: how squarely its face is turned to the eye.
                least = Math.min(least, Math.abs(new Vector3().crossVectors(across, up).dot(v)));
                // And a heart is the right way up.
                if (upright) expect(up.y).toBeGreaterThanOrEqual(-1e-6);
              }
    expect(least).toBeGreaterThan(0.5);
  });
});

import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { cleanStreet, DOINGS } from '../relay/street';
import { decodeSave } from '../src/client/saves';
import { ClientWorld } from '../src/client/world';
import { ZONE_R } from '../src/data/zones';
import { Sim } from '../src/sim/sim';
import { Chase } from '../src/street/jobs/chase';
import { fareNear, shopNear } from '../src/street/jobs/choose';
import { CityMap, Follow } from '../src/street/jobs/cityMap';
import { Delivery, type Been } from '../src/street/jobs/delivery';
import { Fire } from '../src/street/jobs/fire';
import type { Flame } from '../src/street/jobs/hose';
import { Jobs } from '../src/street/jobs/jobs';
import { result, RULES } from '../src/street/jobs/rules';
import { readJob, wordOf, type Shown } from '../src/street/jobs/shared';
import { Taxi } from '../src/street/jobs/taxi';
import type { Job, JobEvent, Me, Stop, Thrown } from '../src/street/jobs/types';

/** One job, two pages (docs/plans/two-in-a-car.md): the driver's plays it, the other shows it from a few numbers. */
function dice(seed: number): () => number {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32;
}
const NONE: ReadonlySet<number> = new Set();
const DT = 1 / 20;

/** Each page has a city of its own: the same one. */
function open() {
  const file = new Uint8Array(readFileSync('Saves/Ashton.citybloom'));
  const sim = Sim.fromSave(decodeSave(file) as Parameters<typeof Sim.fromSave>[0]);
  const world = new ClientWorld(sim.snapshot());
  world.applyFrame(sim.collectFrame());
  return new CityMap(world);
}
let theirs: CityMap, ours: CityMap;
let start: Stop;
beforeAll(() => {
  [theirs, ours] = [open(), open()];
  const homes = [...theirs.world.buildings.values()].filter((b) => b.zone === ZONE_R);
  const mid = (k: 'x' | 'z') => homes.reduce((n, b) => n + b[k], 0) / homes.length;
  const on = theirs.on(mid('x'), mid('z'), 200)!;
  start = { ...theirs.kerb(on.seg, on.s, 1), kind: 'street', id: on.seg, name: 'here' } as Stop;
}, 120_000);

const at = (p: { x: number; z: number }): Me => ({
  ...{ x: p.x, z: p.z, heading: 0, speed: 0, driving: true, bump: 0, rough: false },
});

/** As it goes over the line: through the room's own hands. */
function posted(job: Job, go: number, hose = 0): number[] {
  const s = [0, 0, 0, 0, 0, 0, DOINGS.indexOf('drive')];
  const m = cleanStreet(JSON.parse(JSON.stringify({ t: 'st', s, j: wordOf(job, go, hose) })));
  expect(m && 'j' in m && m.j, 'the room lets it through').toBeTruthy();
  return (m as { j: number[] }).j;
}

/** The driver goes along the arrows at `v`; a word every so often, a moment on its way. */
function both(job: Job, v: number, each: (m: Me, t: number, shown: Shown) => void, hose = () => 0) {
  const roll = dice(77);
  const m = at(start);
  let follow: Follow | null = null;
  let to: Stop | null = null;
  let gone = 0;
  let shown: Shown | null = null;
  const events: JobEvent[] = [];
  const post: { at: number; w: number[]; line: string; goal: number | null; left: number | null }[] = [];
  let due = 0;
  const p = { x: 0, y: 0, z: 0, heading: 0 };
  for (let t = 0; t < 420; t += DT) {
    const goal = job.goals[0] ?? null;
    if (goal !== to) {
      to = goal;
      const way = goal && theirs.route(m, goal);
      follow = way && new Follow(way);
      gone = 0;
    }
    if (follow && to && Math.hypot(m.x - to.x, m.z - to.z) > 2) {
      gone += v * DT;
      m.speed = v;
      follow.at = 0;
      if (follow.ahead(gone, p)) Object.assign(m, { x: p.x, z: p.z, heading: p.heading });
      else Object.assign(m, { x: to.x, z: to.z });
    } else m.speed = 0;
    if (shown) each(m, t, shown);
    job.step(m, DT);
    job.told();
    if (t >= due || job.result) {
      const { line, left } = job;
      post.push({ at: t + 0.15, w: posted(job, 3, hose()), line, goal: job.goals[0]?.id ?? null, left });
      due = t + 0.25 + roll();
    }
    while (post[0] && (post[0].at <= t || job.result)) {
      const w = post.shift()!;
      const was: Shown | null = shown;
      shown = readJob(ours, w.w, shown, roll);
      expect(shown, 'it makes sense').not.toBeNull();
      // (The same one all along: everything that draws it holds on to it.)
      if (was) expect(shown).toBe(was);
      expect(shown!.line).toBe(w.line);
      expect(shown!.goals[0]?.id ?? null).toBe(w.goal);
      if (w.left !== null) expect(shown!.left).toBeCloseTo(w.left, 0);
    }
    if (job.result) break;
    shown?.drift(m, DT);
    if (shown) {
      events.push(...shown.told());
      expect(shown.line).toMatch(/\w/);
    }
  }
  if (shown) events.push(...shown.told());
  const [a, b] = [job.result!, shown!.result!];
  expect(a).not.toBeNull();
  // The same card at the end of it, but for what somebody says.
  expect({ ...b, words: '' }).toEqual({ ...a, words: '' });
  expect(shown!.coins).toBe(job.coins);
  expect(events.filter((e) => e.what === 'done')).toHaveLength(1);
  return {
    shown: shown!,
    events,
    count: (what: JobEvent['what']) => events.filter((e) => e.what === what).length,
  };
}

describe('the same job on the passenger’s page', () => {
  it('a taxi ride: the same fare, the same way, the same face, the same card', () => {
    const roll = dice(21);
    const job = Taxi.make(theirs, fareNear(theirs, start.x, start.z, NONE, roll)!, NONE, roll)!;
    const { shown, count } = both(job, 13, (m, t) => (m.bump = Math.floor(t * 20) % 90 === 0 ? 9 : 0));
    expect((shown as Taxi).who).toBe(job.who);
    expect(count('aboard')).toBe(1);
    expect(count('away')).toBe(1);
    expect(count('ouch')).toBeGreaterThan(0);
  });

  it('deliveries: thrown by either of them, and nothing thrown twice', () => {
    for (const who of ['driver', 'passenger'] as const) {
      const roll = dice(4);
      const shop = shopNear(theirs, start.x, start.z, NONE, roll)!;
      const job = Delivery.make(theirs, shop.stop, shop.goods, roll)!;
      let due: { at: number; what: Thrown }[] = [];
      const been: Been[] = [];
      let threw = 0;
      const { shown, count } = both(job, 12, (m, t, mine) => {
        if (who === 'driver') return void (job.inReach(m) && job.throwTo(m));
        // Theirs: it is on its way at once here, and there a moment later.
        been.push({ ...m });
        if (been.length > 60) been.shift();
        const what = (mine as Delivery).throwTo(m);
        if (what) {
          due.push({ at: t + 0.2, what });
          threw++;
          expect((mine as Delivery).result).toBeNull();
        }
        const now = due.filter((d) => d.at <= t);
        due = due.filter((d) => d.at > t);
        for (const d of now) expect(job.caught(d.what, been)).toBe(true);
      });
      expect((shown as Delivery).given).toBe(3);
      expect(count('thrown'), who).toBe(3);
      if (who === 'passenger') expect(threw).toBe(3);
    }
  });

  it('a good press lands, however late the driver’s page hears of it, on whom the thrower saw it land', () => {
    // Past them all at full tilt; the car on the thrower's screen a quarter of a second behind, and their word half a
    // second more on its way.
    const [late, on, v] = [0.25, 0.5, 22];
    let [presses, great, past] = [0, 0, 0];
    for (const seed of [4, 11, 23, 40]) {
      const roll = dice(seed);
      const shop = shopNear(theirs, start.x, start.z, NONE, roll)!;
      const job = Delivery.make(theirs, shop.stop, shop.goods, roll)!;
      for (let k = 0; k < 60 && !job.loaded; k++) job.step(at(shop.stop), 0.1);
      const m = { ...at(shop.stop), speed: v };
      const been: (Me & { t: number })[] = [];
      const events: JobEvent[] = [];
      const post: { at: number; w: number[] }[] = [];
      const p = { x: 0, y: 0, z: 0, heading: 0 };
      let mine = readJob(ours, posted(job, 3), null, roll) as Delivery & Shown;
      let due: { at: number; what: Thrown }[] = [];
      let was: { m: Me; to: number } | null = null;
      let t = 0;
      const moment = () => {
        t += DT;
        been.push({ ...m, t });
        while (been[0]!.t < t - 3) been.shift();
        for (const { what } of due.filter((d) => d.at <= t)) {
          const to = job.goals.find((g) => g.id === what.id)!;
          past = Math.max(past, Math.hypot(m.x - to.px, m.z - to.pz));
          expect(job.caught(what, been)).toBe(true);
          expect(job.goals.some((g) => g.id === what.id)).toBe(false);
        }
        due = due.filter((d) => d.at > t);
        job.step(m, DT);
        job.told();
        if (Math.round(t / DT) % 5 === 0) post.push({ at: t + 0.15, w: posted(job, 3) });
        while (post[0] && post[0].at <= t)
          mine = readJob(ours, post.shift()!.w, mine, roll) as Delivery & Shown;
        mine.drift(m, DT);
        events.push(...mine.told());
        const saw = been.findLast((b) => b.t <= t - late);
        const to = saw && mine.inReach(saw);
        // The very last moment the button is there: one frame more, and it is gone.
        const what = was && to?.id !== was.to ? mine.throwTo(was.m) : null;
        if (what) {
          expect(what.id).toBe(was!.to);
          due.push({ at: t + on, what });
          presses++;
          great += +what.great;
        }
        const next = saw && mine.inReach(saw);
        was = next ? { m: { ...saw }, to: next.id } : null;
      };
      for (const to of [...job.goals, shop.stop]) {
        const way = theirs.route(m, to);
        if (!way) continue;
        const follow = new Follow(way);
        for (
          let gone = v * DT;
          follow.ahead(gone, p) && Math.hypot(p.x - to.x, p.z - to.z) > 2;
          gone += v * DT
        ) {
          Object.assign(m, { x: p.x, z: p.z, heading: p.heading });
          moment();
          if (job.result) break;
        }
      }
      const ids = events.flatMap((e) => (e.what === 'thrown' ? [e.to.id] : []));
      expect(new Set(ids).size, 'nobody is thrown to twice').toBe(ids.length);
    }
    console.log(
      `${presses} presses at the last moment, ${great} great, the car up to ${past.toFixed(0)} m past them`,
    );
    expect(presses).toBeGreaterThan(5);
    expect(great).toBe(presses);
    // (Judged by where the car is as the word comes, those would have been out of reach.)
    expect(past).toBeGreaterThan(RULES.delivery.reach + 9);
  });

  it('what was thrown to somebody the car was never near is not caught, nor twice, nor when it is over', () => {
    const roll = dice(4);
    const shop = shopNear(theirs, start.x, start.z, NONE, roll)!;
    const job = Delivery.make(theirs, shop.stop, shop.goods, roll)!;
    const by = (s: Stop, speed = 0): Been[] => [{ x: s.px, z: s.pz + 5, speed }];
    const [first] = theirs.world.buildings.keys();
    expect(job.caught({ id: job.tells()[7]!, great: false }, by(shop.stop)), 'nothing aboard yet').toBe(
      false,
    );
    for (let k = 0; k < 60 && !job.loaded; k++) job.step(at(shop.stop), 0.1);
    const [a, b] = job.goals as [Stop, Stop];
    expect(job.caught({ id: a.id, great: false }, [])).toBe(false);
    expect(job.caught({ id: a.id, great: false }, [{ x: a.px + 40, z: a.pz, speed: 9 }])).toBe(false);
    expect(job.caught({ id: -first!, great: false }, by(a))).toBe(false);
    expect(job.given).toBe(0);
    // Great is only what was fast.
    expect(job.caught({ id: a.id, great: true }, by(a))).toBe(true);
    expect(job.great).toBe(0);
    expect(job.caught({ id: a.id, great: true }, by(a))).toBe(false);
    expect(job.caught({ id: b.id, great: true }, by(b, 12))).toBe(true);
    expect([job.given, job.great]).toEqual([2, 1]);
  });

  it('the time is up, and what is still in the air counts', () => {
    const go = (helped: boolean, wait: number) => {
      const roll = dice(4);
      const shop = shopNear(theirs, start.x, start.z, NONE, roll)!;
      const job = Delivery.make(theirs, shop.stop, shop.goods, roll)!;
      const far = at(shop.stop);
      for (let k = 0; k < 60 && !job.loaded; k++) job.step(far, 0.1);
      job.helped = helped;
      const away = { ...far, speed: 5 };
      while (job.left! > 0) job.step(away, 0.05);
      for (let t = 0; t < wait; t += 0.05) job.step(away, 0.05);
      const [door] = job.goals;
      return !!door && job.caught({ id: door.id, great: false }, [{ x: door.px, z: door.pz, speed: 9 }]);
    };
    expect(go(true, 0.6)).toBe(true);
    expect(go(true, 1)).toBe(false);
    // Whoever is alone has nobody to wait for.
    expect(go(false, 0)).toBe(false);
  });

  it('a throw the driver’s page never took comes back to be thrown again', () => {
    const roll = dice(4);
    const shop = shopNear(theirs, start.x, start.z, NONE, roll)!;
    const job = Delivery.make(theirs, shop.stop, shop.goods, roll)!;
    job.step(at(shop.stop), 0.1);
    for (let k = 0; k < 60 && !job.tells()[0]; k++) job.step(at(shop.stop), 0.1);
    let mine = readJob(ours, posted(job, 1), null, roll) as Delivery & Shown;
    const door = mine.goals[0]!;
    expect(mine.throwTo(at(door))).toEqual({ id: door.id, great: false });
    expect(mine.given).toBe(1);
    mine = readJob(ours, posted(job, 1), mine, roll) as Delivery & Shown;
    expect(mine.given).toBe(1);
    // (Not before their page could still say that it has: it would be thrown to twice.)
    for (let k = 0; k < 60; k++) mine.drift(at(door), 0.05);
    mine = readJob(ours, posted(job, 1), mine, roll) as Delivery & Shown;
    expect(mine.given).toBe(1);
    for (let k = 0; k < 20; k++) mine.drift(at(door), 0.05);
    mine = readJob(ours, posted(job, 1), mine, roll) as Delivery & Shown;
    expect(mine.given).toBe(0);
    expect(mine.goals.map((g) => g.id)).toContain(door.id);
  });

  it('whoever gets in as it is over has no part in it: neither its card nor its coins', () => {
    const roll = dice(21);
    const go = () => Taxi.make(theirs, fareNear(theirs, start.x, start.z, NONE, roll)!, NONE, roll)!;
    const page = () => {
      const jobs = Object.create(Jobs.prototype) as Jobs;
      const clear = () => void (jobs.shared = jobs.job = null);
      const stood = { host: { game: { drawNow: () => undefined } }, ready: () => ({ map: ours }) };
      return Object.assign(jobs, {
        go: 0,
        done: -1,
        card: null,
        shared: null,
        job: null,
        roll,
        ...stood,
        clear,
      }) as Jobs;
    };
    const [there, late] = [page(), page()];
    const job = go();
    there.hears(posted(job, 3));
    expect(there.shared?.result).toBeNull();
    // It is over: her page tells of it for as long as she leaves the card where it is.
    job.result = result('taxi', true, 'There!', '', [{ label: 'Fare', coins: 30 }]);
    for (const p of [there, late]) p.hears(posted(job, 3));
    expect(there.shared?.result?.coins).toBe(30);
    expect(late.shared).toBeNull();
    // The next one is theirs as well.
    late.hears(posted(go(), 4));
    expect(late.shared?.result).toBeNull();
  });

  it('a chase: the robber is where the driver has him, never jumps about, and loses as many coins', () => {
    const job = Chase.make(theirs, at(start), NONE, dice(2))!;
    const me = at(start);
    let shown: (Chase & Shown) | null = null;
    let last: { x: number; z: number } | null = null;
    const post: { at: number; w: number[] }[] = [];
    let [worst, leap, coins] = [0, 0, 0];
    for (let t = 0; t < 100 && !job.result; t += 1 / 60) {
      const { pos } = job.way;
      const d = Math.hypot(pos.x - me.x, pos.z - me.z) || 1;
      const v = Math.min(11.5, d * 60);
      me.x += ((pos.x - me.x) / d) * (v / 60);
      me.z += ((pos.z - me.z) / d) * (v / 60);
      job.step(me, 1 / 60);
      job.told();
      if (Math.round(t * 60) % 15 === 0) post.push({ at: t + 0.12, w: posted(job, 1) });
      while (post[0] && post[0].at <= t)
        shown = readJob(ours, post.shift()!.w, shown, dice(1)) as Chase & Shown;
      if (!shown) continue;
      shown.drift(me, 1 / 60);
      coins += shown.told().filter((e) => e.what === 'coin').length;
      const mine = shown.way.pos;
      worst = Math.max(worst, Math.hypot(mine.x - pos.x, mine.z - pos.z));
      if (last) leap = Math.max(leap, Math.hypot(mine.x - last.x, mine.z - last.z));
      last = { x: mine.x, z: mine.z };
    }
    shown = readJob(ours, posted(job, 1), shown, dice(1)) as Chase & Shown;
    coins += shown.told().filter((e) => e.what === 'coin').length;
    console.log(
      'the robber: at most',
      worst.toFixed(2),
      'm off,',
      (leap * 60).toFixed(1),
      'm/s at the fastest',
    );
    expect(worst).toBeLessThan(6);
    // (Sixty frames a second: at no moment does he go twice as fast as a scooter can.)
    expect(leap * 60).toBeLessThan(45);
    expect(coins).toBe(job.picked);
    expect(shown.result).toMatchObject({ won: true, coins: job.result!.coins });
  });

  it('a fire: the same flames, and two hoses put them out sooner than one', () => {
    const perch = (s: Stop): Flame[] =>
      [0, 1, 2, 3, 4, 5].map((k) => ({ x: s.px + k * 0.7, y: 2 + k, z: s.pz, heat: 1, nx: 1, nz: 0 }));
    const go = (hoses: number) => {
      const roll = dice(3);
      const job = Fire.make(theirs, at(start), NONE, roll, perch)!;
      const { to } = job;
      const there: Me = { ...at(to), driving: false };
      let t = 0;
      let shown: (Fire & Shown) | null = null;
      const events: JobEvent[] = [];
      const first = () => job.flames.findIndex((f) => f.heat > 0);
      for (; t < 60 && !job.result; t += DT) {
        job.helped = hoses > 1;
        if (job.spraying) {
          job.soak(first());
          // (On the same one: half the time.)
          if (hoses > 1) job.soak(first());
        }
        job.step(there, DT);
        job.told();
        if (Math.round(t / DT) % 8 === 0)
          shown = readJob(ours, posted(job, 1, first() + 2), shown, roll) as Fire & Shown;
        shown?.drift(there, DT);
        if (shown) events.push(...shown.told());
      }
      shown = readJob(ours, posted(job, 1), shown, roll) as Fire & Shown;
      events.push(...shown.told());
      expect(job.result?.won).toBe(true);
      expect({ ...shown.result, words: '' }).toEqual({ ...job.result, words: '' });
      expect(shown.flames).toHaveLength(6);
      shown.flames.forEach((f, k) =>
        expect(Math.hypot(f.x - job.flames[k]!.x, f.z - job.flames[k]!.z)).toBeLessThan(0.02),
      );
      expect(events.filter((e) => e.what === 'out')).toHaveLength(6);
      return t;
    };
    const [one, two] = [go(1), go(2)];
    expect(two).toBeLessThan(one * 0.8);
  });
});

describe('what another page might say', () => {
  it('nothing it can say breaks anything, pays more than a go is worth, or is ever read as words', () => {
    const roll = dice(9);
    const shop = shopNear(theirs, start.x, start.z, NONE, roll)!;
    const real = [
      Taxi.make(theirs, fareNear(theirs, start.x, start.z, NONE, roll)!, NONE, roll)!,
      Delivery.make(theirs, shop.stop, shop.goods, roll)!,
      Chase.make(theirs, at(start), NONE, roll)!,
      Fire.make(theirs, at(start), NONE, roll, () => [])!,
    ].map((j) => posted(j, 1));
    const wild = () => pickOf([0, 1, -1, 2, 7, 255, 1e6, -1e7, 1e7, Math.floor(roll() * 5000)], roll);
    let [read, left] = [0, 0];
    let was: Shown | null = null;
    for (let k = 0; k < 6000; k++) {
      const w = [...pickOf(real, roll)];
      const n = 1 + Math.floor(roll() * 5);
      for (let i = 0; i < n; i++) w[Math.floor(roll() * w.length)] = wild();
      if (roll() < 0.2) w.length = Math.floor(roll() * w.length);
      const job = readJob(ours, w, roll() < 0.5 ? was : null, roll);
      if (!job) {
        left++;
        continue;
      }
      read++;
      was = job;
      job.drift(at(start), 0.1);
      expect(typeof job.line).toBe('string');
      expect(Number.isFinite(job.left ?? 0)).toBe(true);
      expect(job.result?.coins ?? 0).toBeLessThanOrEqual(130);
      expect(job.goals.every((g) => Number.isFinite(g.x) && Number.isFinite(g.z))).toBe(true);
      job.told();
    }
    expect(read).toBeGreaterThan(300);
    expect(left).toBeGreaterThan(300);
    for (const w of [[], [9], [0], [-1, 0], real[0]!.slice(0, 12)])
      expect(readJob(ours, w, null, roll)).toBeNull();
  });
});
const pickOf = <T>(l: readonly T[], roll: () => number): T => l[Math.floor(roll() * l.length)]!;

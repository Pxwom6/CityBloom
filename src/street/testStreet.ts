import { Vector3 } from 'three';
import { ROAD_TYPES } from '../data/roads';
import type { Game } from '../game';
import { isPlain, keepLook, listOf, myLook, readLook } from '../look/look';
import type { Fire } from './jobs/fire';
import type { Jobs } from './jobs/jobs';
import type { JobKind } from './jobs/types';
import type { GarageKind } from './garage';
import type { GaragePart } from './garagePart';
import { along, tour, type TourPoint } from './tour';

/** A tour of the streets with the camera behind an unseen walker, timed frame by frame (`scripts/dev/streetprobe.mjs`). */
export interface TourReport {
  /** Per frame: ms since the last, the game's own work, draw calls, triangles, chunk meshes built. */
  interval: number[];
  work: number[];
  calls: number[];
  triangles: number[];
  built: number[];
  /** Metres gone. */
  metres: number;
}

export interface TourOptions {
  seed: number;
  /** Metres a second, and how long (s of real time). */
  speed: number;
  seconds: number;
  by: 'foot' | 'lane';
  /** The eye: how far behind and above the walker's feet (m). */
  back: number;
  up: number;
  at?: { x: number; z: number };
  /** The street's own look (`GameRenderer.setStreet`), as it is down there. */
  look?: { slice: number; haze: number; shadows: number };
}

/** The street view's own tests and tools, beside the game's test API (`window.__game.street`). */
export function streetTests(game: Game) {
  const r = game.renderer;
  /** The eye behind a place on a tour, looking the way it goes a little ahead. */
  const look = (path: TourPoint[], m: number, o: TourOptions) => {
    const a = along(path, m);
    const b = along(path, m + 14);
    const h = Math.atan2(b.x - a.x, b.z - a.z);
    const c = r.controller;
    const eye = new Vector3(a.x - Math.sin(h) * o.back, a.y + o.up, a.z - Math.cos(h) * o.back);
    eye.y = Math.max(eye.y, game.world.ground.h(eye.x, eye.z) + 0.6);
    c.camera.position.copy(eye);
    c.camera.near = 0.2;
    c.camera.far = 14000;
    c.camera.fov = 60;
    c.camera.updateProjectionMatrix();
    c.target.set(a.x, a.y + 1.4, a.z);
    c.camera.lookAt(a.x + Math.sin(h) * 4, a.y + 1.5, a.z + Math.cos(h) * 4);
    for (const p of [c.goal, c.current])
      Object.assign(p, { x: a.x, z: a.z, distance: 14, yaw: h + Math.PI, tilt: 0 });
  };
  const jobs = () => game.street?.parts.find((p): p is Jobs => (p as Jobs).name === 'jobs') ?? null;
  const garage = () => game.street?.parts.find((p): p is GaragePart => 'bring' in p);
  return {
    /** The game itself, for a hunt through all of it (`scripts/dev/streetplay.mjs`). */
    game: () => game,
    /** The street's jobs (src/street/jobs): what is on, who waits by the kerb, the purse; null up here. */
    jobs() {
      const j = jobs();
      if (!j) return null;
      const { job, card, hud, purse } = j;
      const goal = job?.goals[0];
      return {
        ...{
          kind: job?.kind ?? null,
          line: job?.line ?? null,
          left: job?.left ?? null,
          coins: job?.coins ?? 0,
        },
        ...{ goals: job?.goals.map((s) => ({ ...s })) ?? [], result: job?.result ?? null },
        // (A friend's, whom they ride along with: that friend's page plays it.)
        shared: !!j.shared,
        ...{ card: !!card && j.clock >= card.at, far: hud.far, arrow: hud.arrow, purse },
        way: goal && j.follow ? { left: j.follow.left, off: j.follow.off } : null,
        waiting: j.waiting.map((o) => ({ kind: o.kind, stop: { ...o.stop } })),
      };
    },
    /** What the jobs take of a frame, over the next `n` of them (ms: the mean, the 95th percentile and the longest). */
    timeJobs(n = 240): Promise<{ mean: number; p95: number; max: number } | null> {
      const j = jobs();
      if (!j) return Promise.resolve(null);
      const own = j.frame.bind(j);
      const took: number[] = [];
      return new Promise((resolve) => {
        j.frame = (dt) => {
          const t = performance.now();
          own(dt);
          took.push(performance.now() - t);
          if (took.length < n) return;
          j.frame = own;
          const by = [...took].sort((a, b) => a - b);
          const mean = took.reduce((a, b) => a + b, 0) / n;
          resolve({ mean, p95: by[Math.floor(n * 0.95)]!, max: by[n - 1]! });
        };
      });
    },
    takeJob: (kind: JobKind) => jobs()?.start(kind) ?? false,
    /** The other thumb: the view turned a good part of the way to the first flame still alight. False: they are all out. */
    aimAtFire() {
      const s = game.street;
      const job = jobs()?.job;
      const flames = job?.kind === 'fire' ? (job as Fire).flames : [];
      const f = flames.find((o) => o.heat > 0);
      if (!s || !f) return false;
      const { position: p } = r.camera;
      const yaw = Math.atan2(f.z - p.z, f.x - p.x) - s.view.yaw;
      const pitch = Math.atan2(f.y - p.y, Math.hypot(f.x - p.x, f.z - p.z)) - s.view.pitch;
      s.controls.look(Math.atan2(Math.sin(yaw), Math.cos(yaw)), pitch);
      return true;
    },
    /** Hands on the wheel that follow a job's arrows (a plain, careful driver), until called with false. */
    async pilot(on: boolean) {
      const s = game.street;
      if (!s) return;
      const was = s.parts.findIndex((p) => (p as { name?: string }).name === 'pilot');
      if (was >= 0) s.parts.splice(was, 1);
      s.controls.release();
      if (!on) return;
      const { hands } = await import('./jobs/pilot');
      const drive = hands(s, () => jobs());
      s.parts.push(Object.assign({ frame: drive }, { name: 'pilot' }));
    },
    /** Down into the street, as the tool bar's button and a tap would (`Game.goDown`). */
    goDown: (at: { x: number; z: number; car?: number }) => game.goDown(at),
    /** The player down there: their record, and what is going on round them; null up here. */
    now() {
      const s = game.street;
      if (!s) return null;
      const near = game.renderer.traffic.cars.filter((c) => Math.hypot(c.x - s.self.x, c.z - s.self.z) < 60);
      return {
        ...s.self,
        // The place they have in a friend's car, and what that car is.
        rides: s.guest && { seat: s.guest.seat, car: s.guest.car?.model ?? null },
        ...{ phase: s.phase, act: s.act, sign: s.sign?.name ?? null, gear: s.gear },
        ...{
          indoors: s.indoors.phase,
          offer: s.offer && { label: s.offer.label, note: s.offer.note ?? null },
        },
        ...{ cars: near.length, waiting: near.filter((c) => c.waited > 0).length, left: s.left.length },
        view: { yaw: s.view.yaw, pitch: s.view.pitch, distance: s.view.distance, share: s.view.share },
      };
    },
    /** The street's sounds now, how often each was made, and the sixteen voices' limit; null up here. */
    sounds() {
      const all = game.street?.sounds.all;
      return all ? { ...all.now, played: { ...all.played } } : null;
    },
    /** Every one of them rendered and measured (`streetCheck.ts`). */
    checkSounds: async () => (await import('../audio/streetCheck')).checkStreetSounds(),
    /**
     * The doors within `reach` of the player that somebody could walk to from the pavement, the nearest first: whose,
     * where, the way out of each, and a spot `back` metres outside it.
     */
    doors(reach = 60, back = 4) {
      const s = game.street;
      if (!s) return [];
      const { x, z } = s.self;
      return s.place.buildings
        .flatMap((b) => s.place.doors(b).map((d, door) => ({ b, d, door })))
        .map(({ b, d, door }) => ({
          ...{ kind: b.kind, id: b.id, door, name: s.nameOf(b), x: d.x, y: d.y, z: d.z, out: d.out },
          from: { x: d.x + Math.cos(d.out) * back, z: d.z + Math.sin(d.out) * back },
          away: Math.hypot(d.x - x, d.z - z),
        }))
        .filter((o) => o.away < reach && s.place.floor(o.from.x, o.from.z, o.y + 1.5) !== null)
        .sort((a, b) => a.away - b.away);
    },
    /** What the player has on (`look/look.ts`), put on them first if it is given: at once, as out of the wardrobe. */
    look(list?: readonly number[]) {
      if (list) keepLook(readLook(list));
      const worn = game.street?.['figure'];
      return {
        ...{ list: listOf(myLook()), plain: isPlain(myLook()) },
        // What the figure in the street has on, how much of a drawing that is, and how high its hat ends.
        worn: worn ? { list: listOf(worn.look), triangles: worn.triangles, crown: worn.crown } : null,
      };
    },
    /** Friends in the street and the game with them, as this page has them; null while there is nobody. */
    mates: () => game.mates.here?.report() ?? null,
    /** Ask something of a game, or for one (`Mates.act`, `Mates.ask`). */
    mate: (a: 'join' | 'leave' | 'start' | 'again' | 'race' | 'hide', long = false) =>
      a === 'race' || a === 'hide' ? game.mates.here?.ask(a, long) : game.mates.here?.act(a),
    /**
     * What so many friends near by cost this page, driving round the player: the friends' own work a frame (ms) and
     * the draw calls and triangles of the picture, without them and with. (Made up on this page: nobody hears of it.)
     * `looks`: on foot, in these.
     */
    async crowd(n: number, seconds = 3, looks?: readonly (readonly number[])[]) {
      const m = game.mates.here;
      const s = game.street;
      if (!m || !s) return null;
      const frame = () => new Promise((done) => requestAnimationFrame(done));
      const picture = async () => {
        for (let k = 0; k < 6; k++) await frame();
        return { calls: r.lastStats.calls, triangles: r.lastStats.triangles };
      };
      const without = await picture();
      const { x, y, z } = s.self;
      const say = (now: number) => {
        for (let k = 0; k < n; k++) {
          const a = now / 2600 + (k * 6.283) / n;
          const { yaw } = s.view;
          // (Walkers go along in front of the player, all of them in the picture; cars go round and round.)
          const [ahead, side] = [7 + k * 1.4, ((k % 5) - 2) * 1.5];
          const to = looks
            ? {
                x: Math.cos(yaw) * ahead - Math.sin(yaw) * side,
                z: Math.sin(yaw) * ahead + Math.cos(yaw) * side,
              }
            : { x: Math.cos(a) * (12 + k * 3), z: Math.sin(a) * (12 + k * 3) };
          const by: [number, number, number, number, number, number, number] = [
            Math.round(now),
            Math.round((x + to.x) * 100),
            Math.round(y * 100),
            Math.round((z + to.z) * 100),
            Math.round((looks ? yaw : Math.atan2(Math.cos(a), -Math.sin(a))) * 1000),
            looks ? 160 : 800,
            looks ? 1 : 5,
          ];
          m.line.box.hear({
            t: 'st',
            from: 900 + k,
            s: by,
            w: looks
              ? { cap: '#d8433b', car: null, l: [...looks[k % looks.length]!] }
              : { cap: '#d8433b', car: ['sedan', '#2f7fd0'] },
          });
        }
      };
      let [ms, frames] = [0, 0];
      const own = m.frame.bind(m);
      m.frame = (dt) => {
        const t = performance.now();
        own(dt);
        ms += performance.now() - t;
        frames++;
      };
      const t0 = performance.now();
      let last = 0;
      let most = without;
      while (performance.now() - t0 < seconds * 1000) {
        if (performance.now() - last > 200) say((last = performance.now()));
        await frame();
        if (r.lastStats.calls > most.calls)
          most = { calls: r.lastStats.calls, triangles: r.lastStats.triangles };
      }
      m.frame = own;
      for (let k = 0; k < n; k++) m.line.box.hear({ t: 'st', from: 900 + k, up: true });
      return { n, ms: ms / Math.max(1, frames), without, with: most };
    },
    /** So many metres short of a race's finish. */
    short: (m: number) => game.mates.here?.short(m) ?? false,
    /** Set the player down elsewhere, on foot or at the wheel, facing `heading` (tests and pictures). */
    put(x: number, z: number, heading: number, up = game.world.ground.h(x, z) + 6) {
      const s = game.street;
      if (!s) return false;
      s.place.look(x, z);
      // (What was on offer where they stood isn't here; what is, the street finds in a moment. And its button goes at
      // once: a finger on one that is only left over was a finger on nothing.)
      s.offer = null;
      game.drawNow();
      if (s.car) {
        const ok = s.car.body.put(s.place, x, z, up, heading);
        s.view.set({ ...s.car.body, speed: 0 }, true);
        return ok;
      }
      s.settle(null);
      const ok = s.walker.put(s.place, x, z, up, heading);
      s.view.set(s.walker, false);
      return ok;
    },
    /** A pavement on the flat, one on a bridge and one on a slope, near the middle of town (null: there is none). */
    heights() {
      const { world } = game;
      const mid = r.controller.goal;
      const out: Record<string, { x: number; z: number; h: number; side: number; up: number } | null> = {
        ...{ pavement: null, bridge: null, slope: null },
      };
      const best: Record<string, number> = { pavement: Infinity, bridge: Infinity, slope: 0.045 };
      for (const seg of world.netState.segments.values()) {
        const type = ROAD_TYPES[seg.type];
        const curve = world.net.curve(seg.id);
        if (!type.sidewalk || !type.access || curve.length < 40) continue;
        const s = curve.length / 2;
        const p = curve.pointAt(s);
        const t = curve.tangentAt(s);
        const y = world.roadHeight(seg.id, s, p.x, p.z);
        const over = y - world.ground.h(p.x, p.z);
        const steep =
          Math.abs(
            world.roadHeight(seg.id, s + 8, curve.pointAt(s + 8).x, curve.pointAt(s + 8).z) -
              world.roadHeight(seg.id, s - 8, curve.pointAt(s - 8).x, curve.pointAt(s - 8).z),
          ) / 16;
        const far = Math.hypot(p.x - mid.x, p.z - mid.z);
        const at = {
          x: p.x,
          z: p.z,
          h: Math.atan2(t.z, t.x),
          side: type.width / 2 + type.sidewalk / 2,
          up: y + 1.2,
        };
        const kind = over > 1.5 ? 'bridge' : steep > 0.045 ? 'slope' : steep < 0.004 ? 'pavement' : null;
        if (!kind) continue;
        const score = kind === 'slope' ? -steep : far;
        if (score < (kind === 'slope' ? -best[kind]! : best[kind]!)) {
          best[kind] = Math.abs(score);
          out[kind] = at;
        }
      }
      return out;
    },
    /** At the wheel of one of the garage's (`garagePart.ts`), where they are or elsewhere. */
    drive(kind: GarageKind, at?: { x: number; z: number; heading: number }): boolean {
      return garage()?.bring(kind, at) ?? false;
    },
    /** Follow what they drive from elsewhere, to try a view: how far behind, how high and how far to the side (m). */
    follow(car: { back: number; up: number; side?: number }): void {
      if (game.street) game.street.view.car = car;
    },
    /** A long one leaps over what is before it, as it does by itself once it has waited behind it long enough. */
    leap(): void {
      game.street?.car?.body.giveUp();
    },
    /** `n` of the garage's stand along the lanes round the player, `level` near or far (0: none), for a measurement. */
    fleet(
      n: number,
      level: 'near' | 'far' = 'near',
      kinds: GarageKind[] = ['taxi', 'police', 'fire', 'garbage', 'bus'],
    ) {
      const s = game.street;
      if (!s) return;
      const { x, z } = s.self;
      const path = tour(game.world, { seed: 5, length: n * 14 + 40, by: 'lane', at: { x, z } });
      garage()?.stand(
        [...Array(n).keys()].map((k) => {
          const p = along(path, 12 + k * 14);
          return [kinds[k % kinds.length]!, { ...p, pitch: 0 }, { level }];
        }),
      );
    },
    /** Where a tour starts: a spot on a pavement, `m` metres along it. */
    spot(seed: number, m = 0, by: 'foot' | 'lane' = 'foot') {
      return along(tour(game.world, { seed, length: m + 80, by }), m);
    },
    /** Stand the eye on a tour, `m` metres along it, for a picture (null: back to the map's camera). */
    stand(o: (TourOptions & { m: number }) | null): void {
      if (!o) {
        r.controller.eye = null;
        r.camera.fov = 45;
        return;
      }
      const path = tour(game.world, { seed: o.seed, length: o.m + 60, by: o.by, at: o.at });
      r.controller.eye = { place: () => look(path, o.m, o) };
    },
    tour(o: TourOptions): Promise<TourReport> {
      const path = tour(game.world, { seed: o.seed, length: o.speed * o.seconds + 60, by: o.by, at: o.at });
      const out: TourReport = { interval: [], work: [], calls: [], triangles: [], built: [], metres: 0 };
      const built = () => r.buildings.chunks.rebuilt + r.civics.chunks.rebuilt;
      return new Promise((resolve) => {
        const t0 = performance.now();
        let last = t0;
        let was = built();
        const own = r.frame.bind(r);
        r.setStreet(o.look ?? null);
        r.controller.eye = {
          place: () => look(path, out.metres, o),
        };
        r.frame = (dt) => {
          const now = performance.now();
          const gone = now - last;
          last = now;
          // (As the game would: a long frame doesn't throw the walker down the street.)
          out.metres += o.speed * Math.min(0.1, gone / 1000);
          own(dt);
          out.interval.push(gone);
          out.work.push(performance.now() - now);
          out.calls.push(r.lastStats.calls);
          out.triangles.push(r.lastStats.triangles);
          out.built.push(built() - was);
          was = built();
          if (now - t0 > o.seconds * 1000) {
            r.frame = own;
            r.controller.eye = null;
            r.camera.fov = 45;
            r.setStreet(null);
            resolve(out);
          }
        };
      });
    },
  };
}

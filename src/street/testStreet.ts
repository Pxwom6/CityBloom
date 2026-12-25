import { Vector3 } from 'three';
import type { Game } from '../game';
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
  const garage = () => game.street?.parts.find((p): p is GaragePart => 'bring' in p);
  return {
    /** Down into the street, as the tool bar's button and a tap would (`Game.goDown`). */
    goDown: (at: { x: number; z: number; car?: number }) => game.goDown(at),
    /** The player down there: their record, and what is going on round them; null up here. */
    now() {
      const s = game.street;
      if (!s) return null;
      const near = game.renderer.traffic.cars.filter((c) => Math.hypot(c.x - s.self.x, c.z - s.self.z) < 60);
      return {
        ...s.self,
        ...{
          phase: s.phase,
          act: s.act,
          offer: s.offer?.label ?? null,
          sign: s.sign?.name ?? null,
          gear: s.gear,
        },
        ...{ cars: near.length, waiting: near.filter((c) => c.waited > 0).length, left: s.left.length },
        view: { yaw: s.view.yaw, pitch: s.view.pitch, distance: s.view.distance, share: s.view.share },
      };
    },
    /** Set the player down elsewhere, facing `heading` (tests and pictures). */
    put(x: number, z: number, heading: number) {
      const s = game.street;
      if (!s || s.car) return false;
      s.place.look(x, z);
      const ok = s.walker.put(s.place, x, z, game.world.ground.h(x, z) + 6, heading);
      s.view.set(s.walker, false);
      return ok;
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
    crowd(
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

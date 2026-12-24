import { Vector3 } from 'three';
import type { Game } from '../game';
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
  /** Put chunks together a slice a frame (ms; `LodChunks.slice`), as the street does. */
  slice?: number;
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
  return {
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
        const chunks = [r.buildings.chunks, r.civics.chunks];
        for (const c of chunks) c.slice = o.slice ?? 0;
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
            for (const c of chunks) c.slice = 0;
            resolve(out);
          }
        };
      });
    },
  };
}

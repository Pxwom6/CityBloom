// Dev (theme park): the page's half of the park's pictures. Served by Vite's dev server and brought into a running
// game by `scripts/dev/parkshot.mjs` and `coastershot.mjs`, it shares the game's own modules: the park's rides are made
// as the player's device would make them and stand on the page as sites nobody built, lit, turned and seen from afar as
// any building; a coaster is laid by the sim's code, drawn along its track, and its train runs on it.
import { BoxGeometry, Mesh, MeshLambertMaterial, Vector3 } from 'three';
import { READY_COASTERS } from '../../../src/data/park';
import type { BakedModel } from '../../../src/models/baked';
import '../../../src/models/kit/parkPieces';
import { makeDesign } from '../../../src/models/kit/design';
import { readRecipe, type Recipe } from '../../../src/models/kit/recipe';
import { bestSpot, coasterModel } from '../../../src/models/park/coaster';
import { COASTER_LOOKS } from '../../../src/models/park/looks';
import { buildHandModel, handmade } from '../../../src/render/assets/handmade';
import { assets } from '../../../src/render/assets/registry';
import { ParkTrain } from '../../../src/render/parkTrain';
import { GameRenderer } from '../../../src/render/renderer';
import { thrillWord } from '../../../src/sim/park/track';
import {
  readyRing,
  ringFromLine,
  TRICKS,
  withTrick,
  type Coaster,
  type Mood,
  type Ring,
} from '../../../src/sim/park/ring';
import { LINES } from './lines';

const files = import.meta.glob('../../../src/models/recipes/park/*.ts', { eager: true, import: 'default' });
const recipes = Object.values(files) as Recipe[];

let caught: Promise<GameRenderer> | null = null;
/** The game's renderer, caught as it draws its next frame. */
export const renderer = (): Promise<GameRenderer> =>
  (caught ??= new Promise((done) => {
    const proto = GameRenderer.prototype;
    const frame = proto.frame;
    proto.frame = function (this: GameRenderer, dt: number) {
      proto.frame = frame;
      done(this);
      frame.call(this, dt);
    };
  }));

const made = new Map<string, BakedModel>();
const laid = new Map<string, Coaster>();

export interface Shown {
  id: string;
  name: string;
  w: number;
  d: number;
  near: number;
  far: number;
  sky: number;
  /** A coaster's facts, for the picture's words. */
  facts?: Coaster['thrill']['facts'] & { score: number; wobble: number };
}

interface Standing {
  id: string;
  name: string;
  w: number;
  d: number;
  look: string;
  c: Coaster;
}
const looks = new Map<string, string>();
const rings = new Map<string, Ring>();
const WEARS: Record<Mood, string> = { gentle: 'caterpillar', classic: 'dipper', wild: 'noodle' };

/** Every ride and coaster, made and known to the game by its name. */
export function rides(): Shown[] {
  for (const r of recipes) {
    const { recipe, notes } = readRecipe(JSON.parse(JSON.stringify(r)));
    if (!recipe || notes.length) throw new Error(`${r.id}: ${notes.join('; ')}`);
    if (!made.has(r.id)) made.set(r.id, makeDesign(recipe, { kind: 'civic', def: r.id, design: 1 }));
  }
  const coasters: Standing[] = [
    ...READY_COASTERS.map((r) => ({ ...r, id: `coaster-${r.id}`, look: r.id, c: readyRing(r.ring) })),
    // … and what becomes of a line drawn with a finger, in each mood.
    ...Object.entries(LINES).flatMap(([id, { name, line }]) =>
      (['gentle', 'classic', 'wild'] as const).flatMap((mood): Standing[] => {
        const c = ringFromLine(line, mood);
        if (!c.ring) return [];
        const { track } = c.coaster;
        const far = (axis: 0 | 2) =>
          Math.max(...Array.from({ length: track.n }, (_, i) => Math.abs(track.at[i * 3 + axis]!)));
        const [w, d] = [0, 2].map((a) => Math.ceil((far(a as 0 | 2) + 5) / 2) * 4) as [number, number];
        rings.set(`line-${id}-${mood}`, c.ring);
        return [{ id: `line-${id}-${mood}`, name, w, d, look: WEARS[mood], c: c.coaster }];
      }),
    ),
  ];
  for (const { id, w, d, look, c } of coasters) {
    laid.set(id, c);
    looks.set(id, look);
    if (!made.has(id)) made.set(id, coasterModel(id, c.track, COASTER_LOOKS[look]!, { w, d }));
  }
  handmade.setWar([...made.values()], []);
  // A coaster stands on the park's own grass, not on a paved lot.
  for (const r of coasters)
    assets.override(r.id, () =>
      buildHandModel(made.get(r.id)!, {
        W: r.w,
        D: r.d,
        seed: 0,
        lit: 0.6,
        mirror: false,
        base: null,
        own: ['sign', 'awning'],
      }),
    );
  const count = (id: string) => {
    const { near, far, sky } = made.get(id)!.counts;
    return { near, far, sky };
  };
  return [
    ...recipes.map((r) => ({ id: r.id, name: r.name, w: r.w, d: r.d, ...count(r.id) })),
    ...coasters.map(({ id, name, w, d, c }) => {
      const { facts, score, wobble } = c.thrill;
      return { id, name, w, d, ...count(id), facts: { ...facts, score, wobble } };
    }),
  ];
}

// ---------------------------------------------------------------- trains, paths, and a camera on them

interface Boarded {
  it: ParkTrain;
  c: Coaster;
  s: number;
}
const trains: Boarded[] = [];
const paths: Mesh[] = [];

/** Takes every train and path away. */
export function clear(): void {
  for (const t of trains.splice(0)) t.it.dispose();
  for (const p of paths.splice(0)) {
    p.geometry.dispose();
    p.removeFromParent();
  }
}

/** A train on the coaster whose site's middle is here (which the game stands with its front to the south). */
export async function board(id: string, x: number, z: number, far = false): Promise<void> {
  const g = await renderer();
  const c = laid.get(id)!;
  const it = new ParkTrain(c.track, c.ride, COASTER_LOOKS[looks.get(id)!]!.train, far);
  it.group.position.set(x, g.world.heightAt(x, z), z);
  it.group.rotation.y = Math.PI;
  it.group.updateMatrixWorld();
  g.scene.add(it.group);
  trains.push({ it, c, s: 0 });
  run('best', trains.length - 1);
}

/** A strip of sandy path from corner to corner (world metres). */
export async function path(x0: number, z0: number, x1: number, z1: number): Promise<void> {
  const g = await renderer();
  const mesh = new Mesh(new BoxGeometry(x1 - x0, 0.3, z1 - z0), new MeshLambertMaterial({ color: 0xe7cf9c }));
  const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2];
  mesh.position.set(x, g.world.heightAt(x, z) - 0.07, z);
  mesh.receiveShadow = true;
  g.scene.add(mesh);
  paths.push(mesh);
}

/** Puts a train at its best spot, or so many seconds into its round; says where that is (world metres). */
export function run(
  when: 'best' | number,
  which = 0,
): { x: number; y: number; z: number; way: number[]; seconds: number } {
  const t = trains[which]!;
  t.s = when === 'best' ? bestSpot(t.c.track, t.c.ride) : t.it.at(when);
  t.it.update(t.s, 0, typeof when === 'number' ? when : 0);
  const [eye, look] = seat(which);
  const way = look.sub(eye).normalize();
  return { x: eye.x, y: eye.y, z: eye.z, way: way.toArray(), seconds: t.c.ride.seconds };
}

/** The front seat in the world: the eyes, what they look at, and which way is up. */
function seat(which: number): [Vector3, Vector3, Vector3] {
  const { it, s } = trains[which]!;
  const [eye, look, up] = [new Vector3(), new Vector3(), new Vector3()];
  it.front(s, eye, look, up);
  return [
    it.group.localToWorld(eye),
    it.group.localToWorld(look),
    up.transformDirection(it.group.matrixWorld),
  ];
}

let own: ((dt: number) => void) | null = null;
/** The camera taken off its stand: in a front seat, or anywhere at all looking at a place (world metres). Null puts it back. */
export async function look(
  how: { seat: number; fov?: number } | { eye: number[]; at: number[]; fov?: number } | null,
): Promise<void> {
  const g = await renderer();
  const ctl = g.controller;
  own ??= ctl.update.bind(ctl);
  const back = own;
  const sits = how && 'seat' in how ? how.seat : -1;
  trains.forEach((t, i) => {
    t.it.kept = i === sits ? 1 : 0;
    t.it.update(t.s);
  });
  if (!how) {
    ctl.update = back;
    g.camera.up.set(0, 1, 0);
    g.camera.fov = 45;
    g.camera.near = 1;
    g.camera.updateProjectionMatrix();
    return;
  }
  const [eye, at, up] = [new Vector3(), new Vector3(), new Vector3()];
  ctl.update = (dt: number) => {
    back(dt);
    up.set(0, 1, 0);
    if ('seat' in how) {
      const [e, l, u] = seat(how.seat);
      eye.copy(e);
      at.copy(l);
      up.copy(u);
    } else {
      eye.fromArray(how.eye);
      at.fromArray(how.at);
    }
    // (Shadows and detail go by what the stand would be looking at.)
    ctl.target.copy(at);
    ctl.current.distance = Math.max(24, eye.distanceTo(at));
    const c = g.camera;
    c.near = 0.25;
    c.fov = how.fov ?? 45;
    c.updateProjectionMatrix();
    c.up.copy(up);
    c.position.copy(eye);
    c.lookAt(at);
    c.updateMatrixWorld();
  };
}

/** A coaster made of a line, as its owner would see it while bending it: corners, runs, and what each trick would do. */
export function bending(id: string, run: number) {
  const ring = rings.get(id)!;
  const { track, thrill } = laid.get(id)!;
  let high = 0;
  for (let i = 0; i < track.n; i++) high += track.at[i * 3 + 1]! / track.n;
  return {
    corners: ring.corners.map((c) => [c.x, 0, c.z]),
    runs: ring.runs.map((r) => r.map((t) => t.t)),
    // (docs/plans/theme-park.md, what it costs.)
    price: Math.round((9000 + track.length * (90 + 6 * high) + 2500 * thrill.facts.over) / 100) * 100,
    word: thrillWord(thrill.score),
    tricks: TRICKS.map((trick) => {
      const c = withTrick(ring, run, trick);
      return { trick, gain: c.ring ? c.coaster.thrill.score - thrill.score : null, say: c.ring ? '' : c.say };
    }),
  };
}

/** Where places of the coaster whose site's middle is here are on the screen (px); y over the ground. */
export async function onScreen(x: number, z: number, at: readonly number[][]): Promise<number[][]> {
  const g = await renderer();
  const y = g.world.heightAt(x, z);
  const { clientWidth: w, clientHeight: h } = g.renderer.domElement;
  return at.map(([a, b, c]) => {
    const p = new Vector3(x - a!, y + b!, z - c!).project(g.camera);
    return [((p.x + 1) * w) / 2, ((1 - p.y) * h) / 2];
  });
}

/** The lines as they were drawn (metres; the road's side first). */
export const lines = (): { id: string; name: string; line: readonly (readonly [number, number])[] }[] =>
  Object.entries(LINES).map(([id, l]) => ({ id, ...l }));

/** How high the ground is there. */
export const ground = async (x: number, z: number): Promise<number> =>
  (await renderer()).world.heightAt(x, z);

/** The field as it was: no ride, no coaster, no train and no path. */
export async function empty(): Promise<void> {
  clear();
  const { world } = await renderer();
  const removed = [...world.civics.keys()].filter((id) => id >= 9_700_000);
  world.applyFrame({ tick: world.stats.tick, stats: world.stats, civics: { upserts: [], removed } });
}

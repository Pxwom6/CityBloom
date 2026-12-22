/**
 * The town newspaper's photographer (City Life, feature 2): one picture an issue, of the place its front
 * page is about, by day unless it happened at night. It is drawn through the game's own renderer
 * (`captureView`), never while the player is moving the map, a photo or a video is being made, or the page
 * is out of sight: it waits a while for its moment, and an issue can do without one.
 */
import type { Game } from '../game';
import type { CameraPose } from '../render/camera';
import { CIVIC } from '../data/civic';
import { PAPER } from '../data/paper';
import type { NewsItem, Place } from './paperNews';
import type { ClientWorld } from './world';

/** How long it waits for the player to let go of the map (ms), looking this often. */
const PATIENCE_MS = 20_000;
const LOOK_MS = 250;
/** Daylight it likes: morning, early afternoon, late afternoon. */
const HOURS = [9.5, 13.5, 16];

let canvas: HTMLCanvasElement | OffscreenCanvas | null = null;

/** Ways to stand round a building, from square across its street to looking along it (radians). */
const STANDS = [0.6, 0.35, 0.95, 1.25];

/** Where the camera stands for a picture of `at`: across the street from a building, where least is in the way. */
export function poseFor(world: ClientWorld, at: Place, span: number, turn: number): CameraPose {
  const near = (p: { x: number; z: number }) => Math.hypot(p.x - at.x, p.z - at.z) < 1;
  const civic = [...world.civics.values()].find(near);
  const building = civic ? undefined : [...world.buildings.values()].find(near);
  const big = civic ? CIVIC.get(civic.def) : undefined;
  const distance = Math.max(span, big ? Math.max(big.w, big.d) * 1.6 : 0);
  const hand = turn % 2 ? 1 : -1;
  const front = civic ?? building;
  const yaws = front
    ? STANDS.flatMap((lean) => [frontYaw(front) + lean * hand, frontYaw(front) - lean * hand])
    : Array.from({ length: 8 }, (_, k) => ((turn + k) % 8) * (Math.PI / 4) + 0.35);
  // Lower than the game looks from this far, so there is some sky and some skyline in it; among tall
  // buildings, the way with the least in it, from higher up only where that is much the better.
  const low = distance > 220 ? -0.12 : -0.02;
  let best = { yaw: yaws[0]!, tilt: low };
  let least = Infinity;
  for (const up of [0, 0.22, 0.47])
    yaws.forEach((yaw, k) => {
      const cost = inTheWay(world, at, yaw, distance, PITCH + low + up, building?.id) + k * 2 + up * 260;
      if (cost < least) [best, least] = [{ yaw, tilt: low + up }, cost];
    });
  return { x: at.x, z: at.z, distance, ...best };
}

/** How steeply the camera looks down from this near (`CameraController.pitchFor`), before any tilt. */
const PITCH = 0.33;

/** The yaw a camera looks along, from across the road, to see a building's street front. */
const frontYaw = (b: { angle: number; side: 1 | -1 }): number =>
  b.side === 1 ? -b.angle : Math.PI - b.angle;

/** About how tall zoned buildings stand (m), by density; the city's own count as the middle one. */
const TALL = [11, 32, 95];

/**
 * How much of the line from a place up to a camera `distance` off runs through other buildings (m): those near
 * the camera count for more, being all the picture would be of.
 */
function inTheWay(
  world: ClientWorld,
  at: Place,
  yaw: number,
  distance: number,
  pitch: number,
  but?: number,
): number {
  const [dx, dz, rise] = [Math.sin(yaw), Math.cos(yaw), Math.tan(pitch)];
  const far = distance * Math.cos(pitch);
  let blocked = 0;
  const step = 7;
  // (A picture of the whole town isn't spoiled by the houses round its middle, only by one in the lens.)
  for (let s = distance > 220 ? far * 0.5 : 14; s < far + 8; s += step) {
    const x = at.x + dx * s;
    const z = at.z + dz * s;
    const wide = s > far * 0.6 ? 11 : 6;
    const box = { minX: x - wide, minZ: z - wide, maxX: x + wide, maxZ: z + wide };
    const weight = s > far * 0.6 ? 4 : 1;
    for (const id of world.bldHash.query(box)) {
      const b = id === but ? undefined : world.buildings.get(id);
      if (b && (TALL[b.density] ?? 11) + 2 > s * rise) blocked += step * weight;
    }
    for (const id of world.civHash.query(box)) {
      const c = world.civics.get(id);
      if (c && Math.hypot(c.x - at.x, c.z - at.z) > 1 && TALL[1]! > s * rise) blocked += step * weight;
    }
  }
  return blocked;
}

const steady = (game: Game): boolean => {
  const c = game.renderer.controller;
  return (
    !c.isDragging &&
    !c.fingers &&
    !c.gliding &&
    !game.photo &&
    !game.makingVideo &&
    !game.timelapse.busy &&
    document.visibilityState === 'visible'
  );
};

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Take the picture, and the main-thread time it took (ms); null if there was never a good moment. */
export async function photograph(
  game: Game,
  at: Place,
  item: Pick<NewsItem, 'span' | 'night'> & { /** As it is, by whatever light there is. */ now?: true },
  turn: number,
): Promise<{ blob: Blob; ms: number } | null> {
  const from = performance.now();
  // (Looked at again once the frame has come: the player may have taken hold of the map meanwhile.)
  for (;;) {
    if (steady(game)) await nextFrame();
    if (steady(game)) break;
    if (performance.now() - from > PATIENCE_MS) return null;
    await wait(LOOK_MS);
  }
  const { width, height } = PAPER.picture;
  const c = (canvas ??= makeCanvas(width, height));
  const ctx = c.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if (!ctx) return null;
  const t0 = performance.now();
  const hour = item.now ? null : (item.night ?? HOURS[turn % HOURS.length]!);
  game.renderer.captureView(poseFor(game.world, at, item.span ?? 130, turn), ctx, width, height, hour);
  // The player's own view is drawn again at once: a still city's next frame may be a tenth of a second away.
  game.renderer.frame(0);
  const ms = performance.now() - t0;
  const blob = await encode(c);
  return blob && { blob, ms };
}

function makeCanvas(w: number, h: number): HTMLCanvasElement | OffscreenCanvas {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** As JPEG, as good as fits `PAPER.picture.bytes`. */
async function encode(c: HTMLCanvasElement | OffscreenCanvas): Promise<Blob | null> {
  let best: Blob | null = null;
  for (const quality of [0.82, 0.7, 0.58, 0.45, 0.32]) {
    best =
      'convertToBlob' in c
        ? await c.convertToBlob({ type: 'image/jpeg', quality })
        : await new Promise<Blob | null>((resolve) => c.toBlob(resolve, 'image/jpeg', quality));
    if (best && best.size <= PAPER.picture.bytes) return best;
  }
  return best;
}

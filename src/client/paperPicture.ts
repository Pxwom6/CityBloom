/**
 * The town newspaper's photographer (City Life, feature 2): one picture an issue, of the place its front
 * page is about, by day unless it happened at night. It is drawn through the game's own renderer
 * (`captureView`), never while the player is moving the map or trying a paint on the town, a photo or a video
 * is being made, or the page is out of sight: it waits a while for its moment, and an issue can do without one.
 */
import type { Game } from '../game';
import type { CameraPose } from '../render/camera';
import { CIVIC } from '../data/civic';
import { PAPER } from '../data/paper';
import type { NewsItem, Place } from './monthLog';
import { SKY, clearest, standsRound } from './clearView';
import type { ClientWorld } from './world';

/** How long it waits for the player to let go of the map (ms), looking this often. */
const PATIENCE_MS = 20_000;
const LOOK_MS = 250;
/** How long it waits for two shells to be open at once over a festival (ms the rockets are going up). */
const SHELLS_MS = 4000;
/** Daylight it likes: morning, early afternoon, late afternoon. */
const HOURS = [9.5, 13.5, 16];

let canvas: HTMLCanvasElement | OffscreenCanvas | null = null;

/** Where the camera stands for a picture of `at`: across the street from a building, where least is in the way. */
export function poseFor(world: ClientWorld, at: Place, span: number, turn: number, sky = false): CameraPose {
  const near = (p: { x: number; z: number }) => Math.hypot(p.x - at.x, p.z - at.z) < 1;
  const civic = [...world.civics.values()].find(near);
  const building = civic ? undefined : [...world.buildings.values()].find(near);
  const big = civic ? CIVIC.get(civic.def) : undefined;
  const distance = Math.max(span, big ? Math.max(big.w, big.d) * 1.6 : 0, sky ? 200 : 0);
  const front = civic ?? building;
  const yaws = front
    ? standsRound(front, turn % 2 ? 1 : -1)
    : Array.from({ length: 8 }, (_, k) => ((turn + k) % 8) * (Math.PI / 4) + 0.35);
  return clearest(world, at, yaws, distance, {
    // Lower than the game looks from this far, so there is some sky and some skyline in it.
    low: sky ? SKY.tilt : distance > 220 ? -0.12 : -0.02,
    but: building?.id,
    town: distance > 220 && !sky,
  });
}

export const steady = (game: Game): boolean => {
  const c = game.renderer.controller;
  return (
    !c.isDragging &&
    !c.fingers &&
    !c.gliding &&
    !game.photo &&
    !game.street &&
    // (On a ride the view is somebody's own, and in the haunted house there is no city in it at all.)
    !game.seat &&
    !game.renderer.resting &&
    !game.makingVideo &&
    !game.timelapse.busy &&
    // (Nor in a paint only being tried.)
    !game.renderer.buildings.paintwork.trying &&
    document.visibilityState === 'visible'
  );
};

/**
 * Is there enough in the sky for a picture of fireworks: `bloom` shells open, after waiting `ran` ms with the clock
 * running? (Paused, the rockets hang where they are: a player who stopped to look at them got a front page of an
 * empty sky.)
 */
export const skyReady = (bloom: number, ran: number): boolean =>
  ran > SHELLS_MS || bloom >= (ran > SHELLS_MS / 3 ? 1 : 2);

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Take the picture, and the main-thread time it took (ms); null if there was never a good moment. */
export async function photograph(
  game: Game,
  at: Place,
  item: Pick<NewsItem, 'span' | 'night'> & {
    /** As it is, by whatever light there is. */
    now?: true;
    /** With fireworks over it: from further back, and once a few shells are open. */
    sky?: boolean;
  },
  turn: number,
): Promise<{ blob: Blob; ms: number } | null> {
  const from = performance.now();
  let last = from;
  let ran = 0;
  // (Looked at again once the frame has come: the player may have taken hold of the map meanwhile.)
  for (;;) {
    if (steady(game)) await nextFrame();
    const now = performance.now();
    const { moving } = game.renderer.calm;
    if (moving) ran += now - last;
    last = now;
    if (steady(game) && (!item.sky || skyReady(game.renderer.life.festivals.bloom, ran))) break;
    if (now - from > PATIENCE_MS) return null;
    await wait(item.sky && moving ? 60 : LOOK_MS);
  }
  const { width, height } = PAPER.picture;
  const c = (canvas ??= makeCanvas(width, height));
  const ctx = c.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if (!ctx) return null;
  const t0 = performance.now();
  const hour = item.now ? null : (item.night ?? HOURS[turn % HOURS.length]!);
  game.renderer.captureView(
    poseFor(game.world, at, item.span ?? 130, turn, item.sky),
    ctx,
    width,
    height,
    hour,
  );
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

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

/** How long it waits for the player to let go of the map (ms), looking this often. */
const PATIENCE_MS = 20_000;
const LOOK_MS = 250;
/** Daylight it likes: morning, early afternoon, late afternoon. */
const HOURS = [9.5, 13.5, 16];

let canvas: HTMLCanvasElement | OffscreenCanvas | null = null;

/** Where the camera stands for a picture of `at`: in front of a building, else from a corner of its own. */
export function poseFor(game: Game, at: Place, span: number, turn: number): CameraPose {
  const world = game.world;
  const near = (p: { x: number; z: number }) => Math.hypot(p.x - at.x, p.z - at.z) < 1;
  const civic = [...world.civics.values()].find(near);
  const building = civic ? undefined : [...world.buildings.values()].find(near);
  const lean = turn % 2 ? 0.6 : -0.6;
  // A building looks out over its street: the camera stands across it, a little to one side.
  const yaw = civic
    ? frontYaw(civic) + lean
    : building
      ? frontYaw(building) + lean
      : ((turn % 8) * Math.PI) / 4 + 0.35;
  const big = civic ? CIVIC.get(civic.def) : undefined;
  const distance = Math.max(span, big ? Math.max(big.w, big.d) * 1.6 : 0);
  // Lower than the game looks from this far, so there is some sky and some skyline in it.
  return { x: at.x, z: at.z, distance, yaw, tilt: distance > 220 ? -0.12 : -0.04 };
}

/** The yaw a camera looks along, from across the road, to see a building's street front. */
const frontYaw = (b: { angle: number; side: 1 | -1 }): number =>
  b.side === 1 ? -b.angle : Math.PI - b.angle;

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
  item: Pick<NewsItem, 'span' | 'night'>,
  turn: number,
): Promise<{ blob: Blob; ms: number } | null> {
  const from = performance.now();
  while (!steady(game)) {
    if (performance.now() - from > PATIENCE_MS) return null;
    await wait(LOOK_MS);
  }
  await nextFrame();
  if (!steady(game)) return null;
  const { width, height } = PAPER.picture;
  const c = (canvas ??= makeCanvas(width, height));
  const ctx = c.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if (!ctx) return null;
  const t0 = performance.now();
  const hour = item.night ?? HOURS[turn % HOURS.length]!;
  game.renderer.captureView(poseFor(game, at, item.span ?? 130, turn), ctx, width, height, hour);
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

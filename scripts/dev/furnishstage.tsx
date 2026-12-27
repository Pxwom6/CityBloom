/**
 * The page `furnish.mjs` tries the furnishing on: the mayor's front room and the real tray, without a game round them.
 */
import { render } from 'preact';
import type { HomeThing } from '../../src/data/homeThings';
import type { ArrangeHost, Arranger } from '../../src/home/arrange';
import { pictureOf, takePictures } from '../../src/home/pictures';
import { furnished } from '../../src/home/rooms';
import { buildRoom } from '../../src/inside/recipe';
import type { When } from '../../src/inside/sky';
import { RoomView } from '../../src/inside/view';
import base from '../../src/models/recipes/inside/town/mayorhouse';
import { Furnish } from '../../src/ui/home/Furnish';

const el = document.querySelector<HTMLElement>('#room')!;
const view = new RoomView(document.querySelector('canvas')!, {
  pixelRatio: devicePixelRatio,
  shadows: true,
  shadowSize: 1024,
});
let things: HomeThing[] = [
  { n: 1, kind: 'oldchair', room: 0, x: 24, z: 20, turn: 0 },
  { n: 2, kind: 'sofa', room: 0, x: 6, z: 36, turn: 0 },
  { n: 3, kind: 'rug', room: 0, x: 10, z: 18, turn: 0 },
  { n: 4, kind: 'lamp', room: 0, x: 26, z: 38, turn: 0 },
];
let piece = new Map<number, number>();
let arranger: Arranger | null = null;
const log: string[] = [];
const spent = { remake: [] as number[] };
let next = 50;
/** `#full`: a room with hardly any room left in it. */
const full = location.hash === '#full' || 'FULL' in window;
if (full)
  things = (
    [
      ['rug', 20, 16, 0],
      ['sofa', 4, 36, 0],
      ['lamp', 0, 40, 0],
      ['bookcase', 22, 41, 0],
      ['jukebox', 33, 39, 0],
      ['fish', 43, 40, 0],
      ['piano', 0, 0, 3],
      ['arcade', 49, 30, 1],
      ['fridge', 49, 23, 1],
      ['table', 23, 19, 0],
      ['chair', 25, 27, 2],
      ['chair', 31, 14, 0],
      ['cat', 19, 22, 0],
      ['armchair', 2, 22, 3],
    ] as const
  ).map(([kind, x, z, turn], i) => ({ n: i + 1, kind, room: 0, x, z, turn }));

const host: ArrangeHost = {
  view,
  room: 0,
  things: () => things,
  remake(more) {
    const t0 = performance.now();
    const made = furnished(base, 0, more ? [...things, more] : things);
    piece = made.piece;
    view.show(buildRoom(made.recipe, { loose: true }), !!view.room);
    spent.remake.push(performance.now() - t0);
  },
  moverOf: (n) => view.room?.loose?.[piece.get(n) ?? -1]?.mover ?? -1,
  move(n, to) {
    log.push(`move ${n} ${to.x},${to.z},${to.turn}`);
    things = things.map((t) => (t.n === n ? { ...t, ...to } : t));
  },
  buy(kind, at) {
    log.push(`buy ${kind} ${at.x},${at.z},${at.turn}`);
    const n = next++;
    things = [...things, { n, kind, room: 0, ...at }];
    arranger!.bought(n);
  },
  sell(n) {
    log.push(`sell ${n}`);
    things = things.filter((t) => t.n !== n);
    host.remake();
  },
  play: (s) => void log.push(`(${s})`),
  changed: () => undefined,
};

const frameOf = () => {
  const tray = document.querySelector('.fur-tray')?.getBoundingClientRect();
  const [w, h] = [innerWidth, innerHeight];
  const upright = h > w;
  const free = upright
    ? { x: 8, y: 60, w: w - 16, h: (tray?.top ?? h) - 68 }
    : { x: 60, y: 8, w: (tray?.left ?? w) - 68, h: h - 16 };
  view.resize(w, h, free);
};

const when = (w: When) => view.setWhen(w);
view.resize(innerWidth, innerHeight, { x: 0, y: 0, w: innerWidth, h: innerHeight });
view.setWhen({ hour: 15, season: 'summer', weather: 'clear' });
const t0 = performance.now();
takePictures(view);
const pictures = performance.now() - t0;
view.show(buildRoom(furnished(base, 0, things).recipe, { loose: true }));
host.remake();
view.setPose({ yaw: 0.2, tilt: 0.86, near: 1 });
render(
  <Furnish
    host={host}
    onArranger={(a) => (arranger = a)}
    money={() => (full ? 90_000 : 9_000)}
    picture={pictureOf}
    done={() => log.push('done')}
  />,
  el,
);
let last = 0;
let slowest = 0;
const frame = (t: number) => {
  frameOf();
  const dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60;
  if (last) slowest = Math.max(slowest, t - last);
  last = t;
  arranger?.frame(dt);
  view.draw(t);
  requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
Object.assign(window, {
  trial: {
    view,
    when,
    log,
    spent,
    pictures,
    things: () => things,
    at: (n: number) => {
      const box = view.boxOf(host.moverOf(n))!;
      const [x0, y0, x1, y1] = view.frameOf(box.min, box.max);
      return [(x0 + x1) / 2, (y0 + y1) / 2];
    },
    slowest: () => {
      const s = slowest;
      slowest = 0;
      return s;
    },
  },
});

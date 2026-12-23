import { PIECES } from '../models/kit/pieces';
import type { Param } from '../models/kit/piece';
import type { Recipe, Setting, Use } from '../models/kit/recipe';
import { PAINT_SETS } from './paint';
import { meterOf } from './doc';
import { hostOf, onPlot } from './site';
import { pieceOf } from './shapes';

/**
 * "Surprise me": a whole building nobody asked for, by rules a builder would keep: one body or two, windows in
 * even bays with the door on one of them, a roof that fits what it covers, a garden round it and one thing to
 * smile at. The same number makes the same building.
 */

type O = Record<string, Setting>;

/** A body with four walls: where it stands, and how much of it. */
interface Body {
  x: number;
  z: number;
  w: number;
  d: number;
  y: number;
  h: number;
}

/** Numbers that follow one from another (mulberry32). */
function dice(seed: number) {
  let a = (seed ^ 0x9e3779b9) >>> 0;
  const next = (): number => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    /** Whole numbers, both ends among them. */
    int: (from: number, to: number) => from + Math.floor(next() * (to - from + 1)),
    chance: (p: number) => next() < p,
    pick: <T>(of: readonly T[]): T => of[Math.floor(next() * of.length)]!,
  };
}
type Dice = ReturnType<typeof dice>;

const q = (v: number) => Math.round(v * 4) / 4;
const fine = (v: number) => Math.round(v * 20) / 20;
const within = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** How the windows of one building look: one kind for the walls, all over it. */
interface Style {
  piece: string;
  w: number;
  h: number;
  /** A bay's least width. */
  bay: number;
  o: O;
  door: O;
}
const STYLES: readonly Style[] = [
  { piece: 'window', w: 1.25, h: 1.5, bay: 2.5, o: { bars: 'cross' }, door: { top: 'round' } },
  { piece: 'window', w: 1.25, h: 1.75, bay: 2.5, o: { top: 'round' }, door: { top: 'round' } },
  { piece: 'window', w: 1.25, h: 1.5, bay: 3, o: { bars: 'cross', shutters: true }, door: { top: 'arch' } },
  { piece: 'window', w: 1.25, h: 1.75, bay: 2.5, o: { top: 'arch', bars: 'middle' }, door: { top: 'arch' } },
  { piece: 'window', w: 1.75, h: 1.75, bay: 3, o: { frame: 'thin' }, door: { glass: 'full' } },
  {
    piece: 'window',
    w: 1.5,
    h: 1.75,
    bay: 2.75,
    o: { frame: 'moulded', sill: true },
    door: { glass: 'over' },
  },
];

class Builder {
  readonly pieces: Use[] = [];
  readonly style: Style;
  constructor(
    readonly r: Dice,
    readonly w: number,
    readonly d: number,
  ) {
    this.style = r.pick(STYLES);
  }

  add(p: string, at: [number, number, number], o: O = {}, more: Partial<Use> = {}): Use {
    const piece = PIECES.get(p)!;
    const kept: O = {};
    for (const [key, v] of Object.entries(o)) {
      const param = piece.params[key] as Param | undefined;
      if (!param) throw new Error(`${p} has no ${key}`);
      kept[key] = typeof v === 'number' && 'min' in param ? within(v, param.min, param.max) : v;
    }
    const u: Use = { p, at: [fine(at[0]), fine(at[1]), fine(at[2])], o: kept, ...more };
    this.pieces.push(u);
    return u;
  }

  ground(of: string): void {
    this.add('ground', [0, 0, 0], { w: this.w, d: this.d, of });
  }

  block(b: Body, o: O = {}): void {
    this.add('block', [b.x, b.y, b.z], { w: b.w, d: b.d, h: b.h, ...o });
  }

  /** On a wall: `s` along it from its middle to the right as it is looked at, `y` up from the body's foot. */
  on(b: Body, side: 0 | 2 | 4 | 6, p: string, s: number, y: number, o: O = {}, more: Partial<Use> = {}): Use {
    const at: [number, number, number] =
      side === 0
        ? [b.x - s, b.y + y, b.z - b.d / 2]
        : side === 4
          ? [b.x + s, b.y + y, b.z + b.d / 2]
          : side === 6
            ? [b.x + b.w / 2, b.y + y, b.z - s]
            : [b.x - b.w / 2, b.y + y, b.z + s];
    return this.add(p, at, o, { ...(side ? { turn: side } : {}), ...more });
  }

  /** Bays along a wall: how many, how far apart, where each is. */
  bays(length: number): { n: number; apart: number; at: number[] } {
    const n = Math.max(1, Math.floor((length - 0.5) / this.style.bay));
    const apart = fine(length / n);
    return { n, apart, at: Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * apart) };
  }

  /** Windows in every bay of a wall, from one storey to another (0 the ground's). */
  windows(b: Body, side: 0 | 2 | 4 | 6, from: number, to: number, storey = 3): void {
    if (to < from) return;
    const { n, apart } = this.bays(side === 0 || side === 4 ? b.w : b.d);
    const s = this.style;
    this.on(
      b,
      side,
      s.piece,
      0,
      1 + from * storey,
      { w: s.w, h: s.h, ...s.o },
      {
        ...(n > 1 ? { row: [n, apart] as [number, number] } : {}),
        ...(to > from ? { up: [to - from + 1, storey] as [number, number] } : {}),
      },
    );
  }

  /** The ground floor of a wall with a door in it. Where the door is comes back (`s`). */
  doorway(b: Body, side: 0 | 4, o: O = {}, leave = false): number {
    const { at } = this.bays(b.w);
    const k = Math.floor((at.length - 1) / 2) + (at.length % 2 ? 0 : this.r.int(0, 1));
    const s = this.style;
    at.forEach((u, i) => {
      if (i === k) {
        if (!leave) this.on(b, side, 'door', u, 0.1, { w: 1.25, h: 2.25, ...s.door, ...o });
      } else this.on(b, side, s.piece, u, 1, { w: s.w, h: s.h, ...s.o });
    });
    return at[k]!;
  }

  /** Windows on every side but the front's ground floor, and a door at the back. */
  round(b: Body, floors: number, from = 0): void {
    for (const side of [2, 6] as const) this.windows(b, side, from, floors - 1);
    if (from === 0) {
      this.doorway(b, 4, { top: 'square', glass: 'light' });
      this.windows(b, 4, 1, floors - 1);
    } else this.windows(b, 4, from, floors - 1);
  }

  /** From a door to the road. */
  path(x: number, z: number, w = 1.5): void {
    const from = -this.d / 2;
    if (z - from < 0.75) return;
    this.add('ground', [x, 0, (from + z) / 2], { w, d: q(z - from), of: 'paving', layer: 1 });
  }

  // ---- roofs

  /** A roof for a body, with what stands on it. How high its top is comes back. */
  roof(b: Body, kind: 'pitched' | 'hip' | 'flat'): void {
    const { r } = this;
    const top = b.y + b.h;
    if (kind === 'pitched') {
      const along = b.w >= b.d;
      const [across, long] = along ? [b.d, b.w] : [b.w, b.d];
      if (across <= 16 && long <= 20) {
        const shape = r.pick(['pitched', 'pitched', 'bell', 'barn']);
        const rise = q(across * (shape === 'barn' ? 0.5 : r.pick([0.4, 0.45, 0.5])));
        this.add(
          'house_roof',
          [b.x, top, b.z],
          { shape, w: across, d: long, rise, eave: 0.5, courses: r.int(2, 4) },
          along ? { turn: 2 } : {},
        );
        if (shape === 'pitched' && along) this.dormers(b, top, rise);
        else if (!along && rise >= 2) this.on(b, 0, 'round_window', 0, b.h + rise * 0.3, { r: 0.5 });
        this.chimney(b, top, rise, along, shape);
        return;
      }
      kind = 'hip';
    }
    if (kind === 'hip') {
      const least = Math.min(b.w, b.d);
      const style = r.pick(['hip', 'hip', 'bell', 'mansard']);
      const rise = q(within(least * 0.32, 1.5, 4));
      this.add('hip_roof', [b.x, top, b.z], { w: b.w, d: b.d, style, rise, eave: 0.5 });
      if (r.chance(0.3) && style !== 'mansard') this.finial(b.x, top + rise - 0.15, b.z);
      return;
    }
    this.flat(b, top);
  }

  private finial(x: number, y: number, z: number): void {
    const { r } = this;
    if (r.chance(0.5)) this.add('pennant', [x, y, z], { h: 2.5 });
    else this.add('civ_belfry', [x, y - 0.75, z], { w: 2, h: 1.75, rise: 1.75 });
  }

  private dormers(b: Body, top: number, rise: number): void {
    if (b.w < 6 || !this.r.chance(0.6)) return;
    const slope = rise / (b.d / 2);
    const n = b.w > 11 ? 3 : b.w > 8 ? 2 : 1;
    const at: [number, number, number] = [b.x, top + slope * 1.1 - 0.15, b.z - b.d / 2 + 1.1];
    this.add('dormer', at, { w: 1.75, h: 1, d: 2 }, n > 1 ? { row: [n, fine(b.w / n)] } : {});
  }

  private chimney(b: Body, top: number, rise: number, along: boolean, shape: string): void {
    if (!this.r.chance(0.7)) return;
    const [long, across] = along ? [b.w, b.d] : [b.d, b.w];
    const out = (long / 2 - 1.25) * (this.r.chance(0.5) ? 1 : -1);
    const over = across * 0.18;
    const y = top + rise * (shape === 'barn' ? 0.6 : 0.5);
    this.add('chimney', along ? [b.x + out, y, b.z + over] : [b.x + over, y, b.z + Math.abs(out)], {
      h: q(rise * 0.5 + 1.25),
      pots: this.r.int(1, 2),
    });
  }

  /** A flat roof is somewhere to be. */
  flat(b: Body, top: number): void {
    const { r } = this;
    this.add('parapet', [b.x, top, b.z], { w: b.w, d: b.d, h: r.pick([0.5, 0.75]) });
    const y = top + 0.05;
    const [iw, id] = [b.w - 1.5, b.d - 1.5];
    if (Math.min(iw, id) < 3) return;
    const kind = r.int(0, 4);
    if (kind === 0) {
      this.add('green_edge', [b.x, y, b.z], { w: b.w - 0.75, d: b.d - 0.75, h: 0.75, wide: 0.75 });
      if (Math.min(iw, id) >= 5)
        this.add('flat_pergola', [b.x, y, b.z], { w: q(iw - 2.5), d: q(id - 2.5), h: 2.5 });
    } else if (kind === 1) {
      this.add('water_tank', [b.x + iw / 4, y, b.z + id / 4], {
        r: q(within(Math.min(iw, id) / 5, 0.75, 1.75)),
      });
    } else if (kind === 2) {
      const n = Math.max(1, Math.floor(id / 2.5));
      this.add(
        'solar_panel',
        [b.x, y, b.z],
        { w: q(within(iw - 0.5, 2, 9)), d: 1.75 },
        n > 1 ? { row: [1, 0] } : {},
      );
    } else if (kind === 3) {
      this.add('skylight', [b.x, y, b.z], { w: q(within(iw - 1, 1, 4)), d: 1.5 });
      if (iw > 6) this.add('air_unit', [b.x + iw / 2 - 0.75, y, b.z + id / 2 - 0.75]);
    } else this.add('parasol', [b.x, y, b.z], { r: 1.25 });
  }

  /** One of the giant things, as big as it can be up there. */
  giant(b: Body, top: number): void {
    const room = Math.min(b.w, b.d) - 0.5;
    const things: [string, string, number, O][] = [
      // The piece, the setting that is its size, how wide it is for each of that.
      ['civ_duck', 's', 1.15, {}],
      ['giant_cup', 'size', 1.35, {}],
      ['fac_giant_teddy', 's', 0.72, {}],
      ['work_giant_kettle', 'r', 3, {}],
      ['tow_planet', 'r', 3.6, { ring: 0 }],
      ['work_giant_strawberry', 'r', 2.35, {}],
      ['fac_giant_bulb', 'r', 2.1, {}],
      ['work_giant_pumpkin', 'r', 2, {}],
      ['civ_star', 's', 0.9, {}],
      ['fac_cotton_reel', 'r', 2.1, {}],
    ];
    const [p, key, wide, o] = this.r.pick(things);
    const size = q(within(room / wide, 0.75, 6));
    this.add(p, [b.x, top, b.z], {
      ...o,
      ...(p === 'tow_planet' ? { ring: q(size * 1.75) } : {}),
      [key]: size,
    });
  }

  // ---- the garden

  /** What is round the building: a hedge along the road, trees where there is room, something to sit on. */
  garden(taken: Body[], way: number | null, green: boolean): void {
    const { r, w, d } = this;
    const front = -d / 2;
    const free = (x: number, z: number, reach: number) =>
      Math.abs(x) <= w / 2 - Math.min(reach, 1) &&
      Math.abs(z) <= d / 2 - Math.min(reach, 1) &&
      taken.every((b) => Math.abs(x - b.x) > b.w / 2 + reach || Math.abs(z - b.z) > b.d / 2 + reach) &&
      (way === null || Math.abs(x - way) > 0.9 + reach || z > 0);
    if (green && r.chance(0.75)) {
      const p = r.pick(['hedge', 'hedge', 'fence', 'low_wall']);
      const o: O = p === 'hedge' ? { d: 0.75, h: 0.75 } : {};
      const gap = 1.25;
      const x = way ?? 0;
      for (const [a, z] of [
        [-w / 2 + 0.25, x - gap],
        [x + gap, w / 2 - 0.25],
      ] as const)
        if (z - a >= 1.5) this.add(p, [(a + z) / 2, 0, front + 0.6], { ...o, w: q(z - a - 0.1) });
    }
    const beds = taken[0]!;
    const before = beds.z - beds.d / 2 - front;
    if (green && before > 2.5 && way !== null)
      for (const side of [-1, 1]) {
        const from = side < 0 ? beds.x - beds.w / 2 : way + 1.25;
        const to = side < 0 ? way - 1.25 : beds.x + beds.w / 2;
        if (to - from >= 1.25 && r.chance(0.8))
          this.add('flower_bed', [(from + to) / 2, 0, beds.z - beds.d / 2 - 0.55], {
            w: q(to - from - 0.25),
            d: 0.75,
          });
      }
    const spots: [number, number][] = [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
      [0, 1],
      [-1, 0],
      [1, 0],
    ].map(([a, b]) => [a! * (w / 2 - 2), b! * (d / 2 - (b! < 0 ? 2.75 : 2))]);
    let n = 0;
    for (const [x, z] of spots) {
      if (!free(x, z, 1.25) || n >= 6) continue;
      n++;
      const kind = r.int(0, 9);
      if (kind < 7) this.add('tree_spot', [x, 0, z]);
      else if (kind === 7)
        this.add('topiary', [x, 0, z], { shape: r.pick(['cone', 'ball', 'tiers']), r: 0.75, h: 2.25 });
      else if (kind === 8) this.add('seat', [x, 0, z], {}, { turn: x < 0 ? 6 : 2 });
      else this.add(green ? 'work_fruit_tree' : 'flat_tree', [x, 0, z], green ? {} : { r: 0.75, h: 2 });
    }
  }
}

// ---- kinds of building

type Kind = (b: Builder) => void;

/** A house: one body and a roof you can see, a door on a bay and a garden. */
const house: Kind = (b) => {
  const { r, w, d } = b;
  const small = Math.min(w, d) < 12;
  const bw = small ? w - 1.5 : q(within(w - r.int(4, 7), 7, 14));
  const bd = small ? d - 2.5 : q(within(d - r.int(6, 8), 6, 10));
  const floors = r.pick(small ? [2, 2, 3] : [1, 2, 2]);
  const main: Body = {
    x: small ? 0 : q((r.chance(0.5) ? 1 : -1) * ((w - bw) / 2 - 1.5)),
    z: small ? 0.75 : q((d - bd) / 2 - 2),
    w: bw,
    d: bd,
    y: 0,
    h: floors * 3 + 0.25,
  };
  if (!small) main.x = q(within(main.x, -2, 2));
  b.ground('grass');
  b.block(main);
  if (floors > 1 && r.chance(0.4)) b.add('band', [main.x, 3, main.z], { w: main.w, d: main.d });
  const porch = !small && r.chance(0.4);
  const s = b.doorway(main, 0, {}, porch);
  const x = main.x - s;
  if (porch) b.on(main, 0, 'porch', s, 0.1, { w: 2.25, out: 1.25, h: 2.5 });
  b.windows(main, 0, 1, floors - 1);
  b.round(main, floors);
  b.roof(main, r.pick(['pitched', 'pitched', 'pitched', 'hip']));
  if (r.chance(0.35)) b.on(main, r.pick([2, 6]), 'flat_ivy', 0, 0, { w: 1, h: q(main.h - 0.5) });
  b.path(x, main.z - main.d / 2);
  b.garden([main], x, true);
};

/** A shop: glass and an awning, rooms over it, and very likely something enormous on the roof. */
const shop: Kind = (b) => {
  const { r, w, d } = b;
  const bw = q(within(w - r.pick([1, 1.5]), 6, 15));
  const bd = q(within(d - 2.75, 5, 14));
  const floors = r.pick([1, 1, 2, 3]);
  const main: Body = { x: 0, z: q((d - bd) / 2 - 0.5), w: bw, d: bd, y: 0, h: 4.25 + (floors - 1) * 3 };
  b.ground('paving');
  b.block(main);
  const front = q(bw - 0.75);
  const n = front > 12 ? 2 : 1;
  const each = q(front / n - (n > 1 ? 0.25 : 0));
  for (let i = 0; i < n; i++) {
    const s = n > 1 ? (i - 0.5) * (front / 2) : 0;
    b.on(main, 0, r.pick(['shopfront', 'top_light_front']), s, 0.1, {
      w: each,
      h: 2.75,
      panes: Math.max(2, Math.round(each / 2.75)),
      door: n > 1 ? (i ? 'none' : 'left') : r.pick(['left', 'middle', 'right']),
    });
    b.on(main, 0, 'awning', s, 3.5, {
      w: q(each + 0.25),
      out: 1.25,
      stripes: Math.round(each) | 1,
      points: r.chance(0.6),
      edge: 0.3,
    });
  }
  if (floors === 1) b.on(main, 0, 'sign', 0, 3.55, { w: q(within(bw * 0.55, 2.5, 8)), h: 0.75 });
  // Rooms over the shop, their storeys from the shop's own height.
  const up: Body = { ...main, y: 4.25, h: main.h - 4.25 };
  if (floors > 1) {
    b.add('band', [main.x, 4, main.z], { w: main.w, d: main.d, style: 'cornice', h: 0.25, out: 0.15 });
    for (const side of [0, 2, 4, 6] as const) b.windows(up, side, 0, floors - 2);
  }
  b.doorway({ ...main, h: 3 }, 4, { top: 'square', glass: 'light' });
  const sides: Body = { ...main, h: 3 };
  for (const side of [2, 6] as const) b.windows(sides, side, 0, 0);
  const top = main.y + main.h;
  if (r.chance(0.55)) {
    b.add('parapet', [main.x, top, main.z], { w: bw, d: bd, h: 0.5 });
    b.giant(main, top + 0.05);
  } else if (floors > 1 && r.chance(0.5)) b.roof(main, 'hip');
  else b.flat(main, top);
  const out = main.z - main.d / 2;
  if (out + d / 2 > 1.75) {
    if (r.chance(0.6))
      b.add('wares', [q(-bw / 4), 0, out - 1], { of: r.pick(['flowers', 'loaves', 'books', 'sweets']) });
    b.add('flat_tree', [w / 2 - 0.9, 0, -d / 2 + 0.9], { r: 0.5, h: 1.75 });
  }
  b.garden([main], null, false);
};

/** A tower: a wide foot, floors and floors, and a crown to know it by. */
const tower: Kind = (b) => {
  const { r, w, d } = b;
  const base = q(within(Math.min(w, d) - 2, 6, 22));
  const foot: Body = { x: 0, z: 0.5, w: base, d: q(Math.min(base, d - 2.5)), y: 0, h: 4 };
  const plan = r.pick(['box', 'cut', 'round', 'round']);
  const tw = q(within(foot.w - 1.5, 5, 14));
  const td = q(within(foot.d - 1.5, 5, 14));
  const floors = r.int(5, w < 12 ? 7 : 11);
  b.ground(r.pick(['paving', 'grass']));
  b.block(foot, { skin: 'wall_alt' });
  b.add('band', [0, 3.75, foot.z], {
    w: foot.w,
    d: foot.d,
    style: 'crown',
    h: 0.5,
    out: 0.3,
    skin: r.pick(['trim', 'accent']),
  });
  const front = q(within(foot.w - 1.5, 3, 16));
  b.on(foot, 0, 'shopfront', 0, 0.1, {
    w: front,
    h: 2.75,
    panes: within(Math.round(front / 2.5), 1, 6),
    door: 'middle',
  });
  b.on(foot, 0, 'awning', 0, 3.5, { w: q(front + 0.25), out: 1.25, stripes: Math.round(front) | 1 });
  for (const side of [2, 6] as const) b.windows(foot, side, 0, 0);
  b.on(foot, 4, 'door', 0, 0.1, { w: 2, h: 2.5, leaves: 2 });
  b.add('tow_floors', [0, 4, foot.z], { plan, w: tw, d: td, r: 1.5, floors, apart: r.pick([2.5, 2.75, 3]) });
  const main: Body = { x: 0, z: foot.z, w: tw, d: td, y: 4, h: floors * 3 };
  const top = 4 + floors * 3;
  const corner: O = plan === 'box' ? {} : { corner: plan === 'cut' ? 'cut' : 'round', r: 1.5 };
  const crown = r.int(0, 5);
  if (crown === 0)
    b.add('tow_sunburst', [0, top, foot.z], {
      w: q(tw - 0.5),
      h: q(within(tw * 0.9, 4, 12)),
      needle: 5,
      tiers: 3,
    });
  else if (crown === 1)
    b.add('hip_roof', [0, top, foot.z], {
      w: tw,
      d: td,
      ...corner,
      rise: q(within(tw * 0.5, 2, 6)),
      style: r.pick(['hip', 'bell']),
    });
  else {
    b.add('parapet', [0, top, foot.z], { w: tw, d: td, h: 0.75, ...corner });
    if (crown === 2)
      b.add('dome', [0, top + 0.05, foot.z], {
        r: q(Math.min(tw, td) / 2 - 0.75),
        h: q(within(tw * 0.4, 1.5, 5)),
        sides: 14,
      });
    else if (crown === 3) {
      b.add('civ_helipad', [0, top + 0.05, foot.z], { r: q(within(Math.min(tw, td) / 2 - 0.5, 2, 6)), h: 1 });
    } else if (crown === 4) b.giant(main, top + 0.05);
    else {
      b.add('green_edge', [0, top + 0.05, foot.z], {
        w: tw - 0.75,
        d: td - 0.75,
        h: 0.75,
        wide: 0.75,
        ...corner,
      });
      b.add('water_tank', [0, top + 0.05, foot.z], { r: 1.25 });
    }
  }
  b.garden([foot], 0, false);
};

/** A works: a long low hall under teeth or a curve, big doors, and a chimney or a tank in the yard. */
const works: Kind = (b) => {
  const { r, w, d } = b;
  const bw = q(within(w - 4.5, 6, 26));
  const bd = q(within(d - 6, 5, 22));
  const main: Body = { x: -q((w - bw) / 2 - 0.75), z: q((d - bd) / 2 - 1), w: bw, d: bd, y: 0, h: 5 };
  b.ground(r.pick(['asphalt', 'paving']));
  b.block(main);
  if (r.chance(0.5))
    b.add('band', [main.x, 0, main.z], { w: bw, d: bd, style: 'plinth', h: 0.5, out: 0.1, skin: 'wall_alt' });
  const doors = Math.max(1, Math.floor((bw - 3) / 5));
  const door = { w: 3.25, h: 3.5 };
  b.on(main, 0, 'roll_door', 1.25, 0.1, door, doors > 1 ? { row: [doors, 4.5] } : {});
  const left = bw / 2 + 1.25 - (doors * 4.5) / 2;
  if (left > 1.75) b.on(main, 0, 'door', -(bw / 2 - left / 2), 0.1, { w: 1.25, h: 2.25 });
  for (const side of [2, 6, 4] as const) {
    const long = side === 4 ? bw : bd;
    b.on(main, side, 'ribbon', 0, 1.75, {
      w: q(long - 2),
      h: 1.75,
      runs: within(Math.round(long / 3.5), 1, 8),
      frame: 'thin',
    });
  }
  const top = main.y + main.h;
  const roof = r.int(0, 3);
  if (roof <= 1)
    b.add('saw_roof', [main.x, top, main.z], {
      w: bw,
      d: bd,
      teeth: within(Math.round(bw / 4), 2, 8),
      rise: 2.5,
    });
  else if (roof === 2)
    b.add('fac_shed_roof', [main.x, top, main.z], {
      shape: 'arch',
      w: bw,
      d: bd,
      rise: q(within(bw * 0.25, 2, 5)),
      seams: 6,
    });
  else {
    b.add('parapet', [main.x, top, main.z], { w: bw, d: bd, h: 0.5 });
    b.giant(main, top + 0.05);
  }
  const yard = main.x + bw / 2;
  const gap = w / 2 - yard;
  const x = yard + gap / 2;
  if (gap >= 2.5) {
    if (r.chance(0.7))
      b.add('smoke_stack', [x, 0, d / 2 - 2], {
        r: 0.75,
        h: r.int(11, 16),
        base: 1.75,
        skin: r.pick(['wall', 'wall_alt']),
      });
    else b.add('water_tank', [x, 0, d / 2 - 2.25], { r: q(within(gap / 2 - 0.25, 0.75, 1.5)), legs: 2.5 });
    b.add(r.pick(['crates', 'barrels']), [x, 0, 0]);
  }
  const yards = main.z - bd / 2 + d / 2;
  if (yards > 3.5) b.add('fac_toy_car', [q(w / 2 - 2.5), 0, -d / 2 + 1.75], { l: 3.25 }, { turn: 2 });
  b.garden([main, { ...main, x, w: 2.5 }], null, false);
};

/** A castle: a keep with a tower at every corner, all with teeth or pointed hats. */
const castle: Kind = (b) => {
  const { r, w, d } = b;
  const tight = Math.min(w, d) < 12;
  const round = tight ? 1 : r.pick([1.5, 1.75]);
  const bw = q(within(w - round * 2 - 2.5, 4, 16));
  const bd = q(within(d - round * 2 - (tight ? 2 : 5), 4, 14));
  const main: Body = { x: 0, z: q((d - bd) / 2 - round - 0.75), w: bw, d: bd, y: 0, h: r.pick([5, 6]) };
  b.ground('grass');
  b.block(main);
  b.add('battlements', [0, main.h, main.z], { w: bw, d: bd });
  const tall = main.h + r.pick([2, 2.5, 3]);
  const hats = r.chance(0.7);
  for (const [i, k] of [
    [1, -1],
    [-1, -1],
    [1, 1],
    [-1, 1],
  ] as const) {
    const at: [number, number, number] = [(i * bw) / 2, 0, main.z + (k * bd) / 2];
    b.add('turret', at, { r: round, h: tall, sides: 12 });
    if (hats)
      b.add('cone_roof', [at[0], tall, at[2]], { r: round, rise: q(round * 2.25), sides: 12, eave: 0.35 });
    else b.add('battlements', [at[0], tall, at[2]], { w: q(round * 2), d: q(round * 2), round: 12 });
    if (k < 0 && round >= 1.5)
      b.add('window', [at[0], main.h - 1.25, at[2] - round], { w: 0.75, h: 1.5, top: 'round' });
  }
  b.on(main, 0, 'door', 0, 0.1, {
    w: q(within(bw * 0.3, 1.5, 3)),
    h: 3.25,
    top: 'round',
    leaves: 2,
    glass: 'none',
  });
  const slit: O = { w: 1, h: 1.75, top: 'round' };
  for (const side of [4, 2, 6] as const) {
    const long = (side === 4 ? bw : bd) - round * 2;
    const n = Math.max(1, Math.floor(long / 2.5));
    b.on(main, side, 'window', 0, 2.25, slit, n > 1 ? { row: [n, fine(long / n)] } : {});
  }
  if (bw - round * 2 > 7.5)
    for (const s of [-1, 1]) b.on(main, 0, 'window', s * (bw / 2 - round - 1.25), 2.25, slit);
  if (Math.min(bw, bd) >= 8) {
    const keep: Body = { x: 0, z: q(main.z + 0.5), w: q(bw * 0.5), d: q(bd * 0.5), y: main.h, h: 4.5 };
    b.block(keep);
    b.add('battlements', [0, keep.y + keep.h, keep.z], { w: keep.w, d: keep.d });
    b.on(keep, 0, 'window', 0, 1.75, slit, keep.w > 4 ? { row: [2, 1.75] } : {});
    b.add('civ_flag', [0, keep.y + keep.h + 0.05, keep.z], { h: 4.5, w: 2, skin: 'awning' });
  } else b.add('civ_flag', [0, main.h + 0.05, main.z], { h: 6, w: 2, skin: 'awning' });
  b.path(0, main.z - bd / 2, 2);
  b.garden([{ ...main, w: bw + round * 2, d: bd + round * 2 }], 0, true);
};

/** Boxes on boxes, each a little less than the last and another colour, and a hat on top. */
const stack: Kind = (b) => {
  const { r, w, d } = b;
  let bw = q(within(w - 2, 5, 18));
  let bd = q(within(d - 3, 5, 16));
  const z = q(within((d - bd) / 2 - 0.75, 0, 2));
  const many = r.int(2, 4);
  const corner = r.pick(['square', 'square', 'round', 'cut']);
  b.ground(r.pick(['grass', 'paving']));
  let y = 0;
  let last: Body | null = null;
  const foot = { x: 0, z, w: bw, d: bd, y: 0, h: 3.5 };
  for (let i = 0; i < many; i++) {
    const cut = corner === 'square' ? 0 : 1.25;
    const body: Body = { x: 0, z, w: bw, d: bd, y, h: i ? 3.25 : 3.5 };
    b.block(body, { skin: i % 2 ? 'wall_alt' : 'wall', corner, r: 1.25, top: 'paving' });
    // Only the straight part of a wall has bays.
    const n = (long: number) => Math.max(1, Math.floor((long - cut * 2 - 0.5) / b.style.bay));
    const s = b.style;
    for (const side of [0, 2, 4, 6] as const) {
      const long = (side === 0 || side === 4 ? bw : bd) - cut * 2;
      const k = n(long + cut * 2);
      if (i === 0 && side === 0) {
        b.on(body, 0, 'door', 0, 0.1, { w: 1.5, h: 2.5, ...s.door, leaves: 2 });
        b.on(body, 0, 'canopy', 0, 2.75, { w: 2.5, out: 1.25, h: 0.25, skin: 'accent' });
        const spare = long / 2 - 1.5;
        if (spare > s.w + 0.4)
          for (const e of [-1, 1])
            b.on(body, 0, s.piece, e * (1.5 + spare / 2), 1, { w: s.w, h: s.h, ...s.o });
        continue;
      }
      b.on(body, side, s.piece, 0, 1, { w: s.w, h: s.h, ...s.o }, k > 1 ? { row: [k, fine(long / k)] } : {});
    }
    y = body.y + body.h;
    last = body;
    const next = q(Math.min(bw, bd) - (Math.min(bw, bd) < 8 ? 1.5 : r.pick([2, 2.5, 3])));
    if (next < 3 || i === many - 1) break;
    // The terrace round the next one is a garden.
    b.add('green_edge', [0, y, z], { w: q(bw - 0.25), d: q(bd - 0.25), h: 0.5, wide: 0.5, corner, r: 1.25 });
    const less = Math.min(bw, bd) - next;
    [bw, bd] = [q(bw - less), q(bd - less)];
  }
  const top = last!;
  const hat = r.int(0, 3);
  const over: O = corner === 'square' ? {} : { corner, r: 1.25 };
  if (hat === 0)
    b.add('dome', [0, y, z], {
      r: q(within(Math.min(top.w, top.d) / 2 - 0.25, 1, 7)),
      h: q(within(Math.min(top.w, top.d) / 2.4, 1, 5)),
      sides: 14,
    });
  else if (hat === 1)
    b.add('hip_roof', [0, y, z], {
      w: top.w,
      d: top.d,
      ...over,
      style: 'bell',
      rise: q(within(Math.min(top.w, top.d) * 0.4, 1.5, 4)),
    });
  else {
    b.add('parapet', [0, y, z], { w: top.w, d: top.d, h: 0.5, ...over });
    b.giant(top, y + 0.05);
  }
  b.path(0, z - foot.d / 2, 2);
  b.garden([foot], 0, true);
};

/** A hall: columns under a gable or a dome, and steps up to it. */
const hall: Kind = (b) => {
  const { r, w, d } = b;
  const bw = q(within(w - 3, 6, 20));
  const bd = q(within(d - (d < 12 ? 3.5 : 7), 4.5, 13));
  const main: Body = { x: 0, z: q((d - bd) / 2 - (d < 12 ? 0.5 : 1.25)), w: bw, d: bd, y: 0, h: 5.5 };
  const s = b.style;
  b.ground('grass');
  b.block(main);
  b.add('band', [0, 5.25, main.z], { w: bw, d: bd, style: 'crown', h: 0.5, out: 0.25 });
  const face = main.z - bd / 2;
  const pw = q(within(bw * 0.55, 4, 9));
  const out = 1.75;
  // The way in, with its columns.
  b.add('block', [0, 0, face - out / 2], { w: pw, d: out, h: 0.5, skin: 'trim' });
  b.add('pillars', [0, 0.5, face - out + 0.4], { w: q(pw - 0.5), n: pw > 6 ? 4 : 2, h: 4.25, r: 0.25 });
  b.add('block', [0, 4.75, face - out / 2], { w: pw, d: out, h: 0.75, skin: 'trim' });
  b.add('house_roof', [0, 5.5, face - out / 2 + 0.25], {
    w: pw,
    d: 2.25,
    rise: q(pw * 0.25),
    eave: 0.25,
    verge: 0.2,
    ends: 'trim',
    courses: 0,
  });
  b.on(main, 0, 'door', 0, 0.55, { w: 2, h: 3, top: 'round', leaves: 2 });
  b.add('stairs', [0, 0, face - out], { w: q(pw - 1), n: 2, rise: 0.5 });
  const spare = (bw - pw) / 2;
  if (spare > s.w + 0.4)
    for (const e of [-1, 1])
      b.on(main, 0, s.piece, e * (pw / 2 + spare / 2), 1.25, { w: s.w, h: 2.5, ...s.o });
  for (const side of [2, 4, 6] as const) {
    const { n, apart } = b.bays(side === 4 ? bw : bd);
    b.on(main, side, s.piece, 0, 1.25, { w: s.w, h: 2.5, ...s.o }, n > 1 ? { row: [n, apart] } : {});
  }
  const top = main.h;
  if (r.chance(0.5)) {
    b.add('hip_roof', [0, top, main.z], { w: bw, d: bd, rise: q(within(bd * 0.3, 1.5, 3.5)), eave: 0.6 });
    if (r.chance(0.6))
      b.add('civ_belfry', [0, top + q(within(bd * 0.3, 1.5, 3.5)) - 1, main.z], { w: 2.5, h: 2, rise: 2.25 });
  } else {
    b.add('parapet', [0, top, main.z], { w: bw, d: bd, h: 0.75 });
    const round = q(within(Math.min(bw, bd) / 2 - 1, 1.25, 4.5));
    b.add('turret', [0, top, main.z], { r: round, h: 1.25, sides: 12, skin: 'trim' });
    b.add('dome', [0, top + 1.25, main.z], { r: round, h: q(round * 0.9), sides: 14 });
    b.add('lantern', [0, top + 1.25 + q(round * 0.9) - 0.15, main.z], { r: 0.5, h: 1, rise: 0.75 });
  }
  b.path(0, face - out - 0.7, 2);
  b.garden([main, { x: 0, z: face - 1.25, w: pw, d: 2.5, y: 0, h: 5 }], 0, true);
};

/** One round tower: a lighthouse, a mill, a wizard's. */
const lookout: Kind = (b) => {
  const { r, w, d } = b;
  const round = q(within(Math.min(w, d) / 2 - 1.75, 1.75, 4));
  const z = q(within((d / 2 - round) / 2, 0, 1.5));
  const kind = r.int(0, 2);
  b.ground('grass');
  const face = z - round;
  if (kind === 2) {
    const h = r.int(9, 14);
    b.add('turret', [0, 0, z], { r: round, h, sides: 12, skin: 'wall' });
    b.add('turret_band', [0, h - 0.3, z], { r: round, sides: 12, out: 0.25 });
    b.add('cone_roof', [0, h, z], { r: round, rise: q(round * 2), sides: 12, eave: 0.6 });
    for (let y = 3.5; y < h - 2; y += 3) b.add('window', [0, y, face], { w: 1, h: 1.75, top: 'round' });
    for (const [turn, x] of [
      [6, round],
      [2, -round],
    ] as const)
      for (let y = 2; y < h - 2; y += 3)
        b.add('window', [x, y, z], { w: 1, h: 1.75, top: 'round' }, { turn });
  } else {
    const h = r.int(8, kind ? 10 : 16);
    const lean = 0.05;
    b.add('taper_tower', [0, 0, z], { r: round, h, sides: 12, lean, stripes: kind ? 1 : r.pick([1, 5, 7]) });
    const up = q(round - h * lean);
    if (kind) {
      b.add('cone_roof', [0, h, z], { r: up, rise: q(up * 1.25), sides: 12, flared: false });
      b.add('sails', [0, h - 1.25, z - (round - (h - 1.25) * lean)], {
        r: q(within(h * 0.45, 3, w / 2 - 0.25)),
      });
    } else b.add('lantern', [0, h, z], { r: q(up * 0.75), h: 2, out: 0.75, rise: 1.75, sides: 12 });
  }
  b.add('door', [0, 0.1, kind === 2 ? face : face + 0.05], { w: 1.25, h: 2.25, top: 'round' });
  b.path(0, face, 1.5);
  b.garden([{ x: 0, z, w: round * 2, d: round * 2, y: 0, h: 9 }], 0, true);
};

/** Each with its name for the shelf, and the smallest plot it fits on (m). */
const KINDS: readonly { make: Kind; name: string; least: number }[] = [
  { make: house, name: 'House', least: 7 },
  { make: shop, name: 'Shop', least: 7 },
  { make: tower, name: 'Tower', least: 8 },
  { make: works, name: 'Works', least: 14 },
  { make: castle, name: 'Castle', least: 8 },
  { make: stack, name: 'Villa', least: 8 },
  { make: hall, name: 'Hall', least: 8 },
  { make: lookout, name: 'Round tower', least: 7 },
];

/**
 * Another building every time (`seed`): on a plot as big as this one, or as big as it likes. The kinds take turns,
 * so numbers in a row never give the same kind twice running (by chance alone it was four castles in twelve).
 */
export function surprise(seed: number, plot?: { w: number; d: number }): Recipe {
  const fit = plot ? KINDS.filter((k) => Math.min(plot.w, plot.d) >= k.least) : KINDS;
  const from = fit.length ? fit : KINDS.slice(0, 1);
  const kind = from[Math.abs(seed) % from.length]!;
  let best: Recipe | null = null;
  // (The odd one comes out too full, over its edge, or with something that hangs on nothing: the next number's
  // is taken for it.)
  for (let k = 0; k < 8; k++) {
    const { recipe, whole } = one(seed + k * 7919, kind, plot);
    best ??= recipe;
    if (whole && meterOf(recipe).full <= 0.92 && !loose(recipe)) return recipe;
  }
  return best!;
}

const loose = (r: Recipe) => r.pieces.some((u, i) => pieceOf(u).sits === 'wall' && hostOf(r.pieces, i) < 0);

function one(
  seed: number,
  kind: (typeof KINDS)[number],
  plot?: { w: number; d: number },
): { recipe: Recipe; whole: boolean } {
  const r = dice(seed);
  const side = r.pick([8, 16, 16, 24].filter((s) => s >= kind.least));
  const w = plot?.w ?? side;
  const d = plot?.d ?? side;
  // (On a very big plot the building stands on the front of it, and the garden behind.)
  const [bw, bd] = [Math.min(w, 28), Math.min(d, 26)];
  const b = new Builder(r, bw, bd);
  kind.make(b);
  const set = r.pick(PAINT_SETS);
  const recipe: Recipe = {
    v: 1,
    id: 'mine',
    name: kind.name,
    w,
    d,
    paint: { ...set.paint },
    pieces: b.pieces.map((u, i) => {
      if (i === 0) return { ...u, o: { ...u.o, w, d } };
      return bd < d ? { ...u, at: [u.at[0], u.at[1], fine(u.at[2] - (d - bd) / 2)] as Use['at'] } : u;
    }),
  };
  const pieces = recipe.pieces.filter((u) => onPlot(u, recipe));
  return { recipe: { ...recipe, pieces }, whole: pieces.length === recipe.pieces.length };
}

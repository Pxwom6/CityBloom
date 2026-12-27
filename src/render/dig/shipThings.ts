import type { Color } from 'three';
import { PAINT } from './shipBody';
import { ALL, disc, hose, NEAR, plate, quad, ring, type Bit } from './shipKit';
import { Soup, type P } from './soup';

/**
 * What the pirates had with them (docs/plans/the-dig.md): they were on their way to the seaside. Each thing in its own
 * metres, its foot (or what it hangs by) at nought, its front toward the road.
 */

const soup = (coarse: boolean): Soup => new Soup(coarse ? 5 : 99);

// ---------------------------------------------------------------- the washing: it hangs from y = 0, along x

/** A front and a back of the same shape. */
function flat(s: Soup, list: readonly (readonly [number, number])[], c: Color, off: number): void {
  const at = (z: number) => list.map(([x, y]): P => [x, y, z]);
  plate(s, at(off), c);
  plate(s, at(-off).reverse(), c);
}

/** A sock, its toe toward +x: striped, and as long as an arm. */
function sock(a: Color, b: Color, k = 1): Soup {
  const s = new Soup();
  const w = 0.17 * k;
  const l = 0.78 * k;
  const bands = 4;
  for (let j = 0; j < bands; j++) {
    const [y0, y1] = [(-l * j) / bands, (-l * (j + 1)) / bands];
    s.box([0, (y0 + y1) / 2, 0], [w * 2, l / bands, 0.12], j % 2 ? b : a);
  }
  // Its heel and its foot.
  s.box([0.1 * k, -l - 0.12 * k, 0], [w * 2 + 0.2 * k, 0.24 * k, 0.13], a);
  s.egg([0.34 * k, -l - 0.12 * k, 0], [0.17 * k, 0.13 * k, 0.085], b, 6, 4);
  return s;
}

/** Bloomers, with spots: the captain's. */
function bloomers(coarse: boolean): Soup {
  const s = new Soup();
  const c = PAINT.snow;
  const shape: [number, number][] = [[-0.55, 0], [-0.72, -0.8], [-0.62, -1.02], [-0.12, -1.02], [0, -0.5], [0.12, -1.02], [0.62, -1.02], [0.72, -0.8], [0.55, 0]]; // prettier-ignore
  const depth = 0.14;
  // (A front and a back, and the edge between them.)
  const left: [number, number][] = [shape[0]!, shape[1]!, shape[2]!, shape[3]!, shape[4]!, [0, 0]];
  const right: [number, number][] = [[0, 0], shape[4]!, shape[5]!, shape[6]!, shape[7]!, shape[8]!];
  for (const half of [left, right]) flat(s, half, c, depth);
  for (let k = 0; k < shape.length; k++) {
    const [p, q] = [shape[k]!, shape[(k + 1) % shape.length]!];
    quad(s, [[p[0], p[1], depth], [p[0], p[1], -depth], [q[0], q[1], -depth], [q[0], q[1], depth]], k === 2 || k === 5 ? PAINT.red : c); // prettier-ignore
  }
  const spots: [number, number][] = [[-0.42, -0.3], [-0.02, -0.24], [0.4, -0.38], [-0.4, -0.74], [0.42, -0.76]]; // prettier-ignore
  for (const [x, y] of coarse ? spots.slice(0, 4) : spots)
    for (const z of [1, -1]) disc(s, [x, y, z * (depth + 0.015)], [0, 0, z], 0.13, PAINT.red, 6);
  return s;
}

/** A jersey, hung up by its sleeves. */
function jersey(): Soup {
  const s = new Soup();
  const n = 5;
  for (let j = 0; j < n; j++) {
    const y = -0.1 - j * 0.18;
    s.box([0, y - 0.09, 0], [0.82, 0.18, 0.2], j % 2 ? PAINT.snow : PAINT.navy);
  }
  for (const k of [1, -1]) {
    s.pipe([k * 0.36, -0.2, 0], [k * 0.74, 0.02, 0], 0.1, PAINT.navy, 5, 0.085);
    s.pipe([k * 0.74, 0.02, 0], [k * 0.84, -0.42, 0], 0.085, PAINT.snow, 5, 0.075);
  }
  return s;
}

/** A towel with a sun on it: for the beach. */
function towel(): Soup {
  const s = new Soup();
  s.box([0, -0.56, 0], [0.92, 1.12, 0.06], PAINT.sky);
  s.box([0, -1.1, 0], [0.94, 0.1, 0.08], PAINT.snow);
  for (const z of [1, -1]) disc(s, [0, -0.5, z * 0.045], [0, 0, z], 0.24, PAINT.gold, 8);
  return s;
}

// ---------------------------------------------------------------- on deck

/** Her wheel, its axle along x at a man's chest. */
function wheel(coarse: boolean): Soup {
  const s = soup(coarse);
  ring(s, [0, 0, 0], [1, 0, 0], 0.66, 0.075, PAINT.mast, 12, 5);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const at = (r: number): P => [0, Math.sin(a) * r, Math.cos(a) * r];
    s.pipe(at(0.08), at(0.98), 0.045, k ? PAINT.rail : PAINT.red, 4, 0.06);
  }
  s.pipe([-0.1, 0, 0], [0.1, 0, 0], 0.17, PAINT.gold, 7);
  return s;
}
const wheelPost = (coarse: boolean): Soup =>
  soup(coarse)
    .box([0.18, 0.55, 0], [0.22, 1.1, 0.34], PAINT.hull)
    .box([0.18, 1.13, 0], [0.3, 0.08, 0.42], PAINT.rail);

/** The lantern over her stern. */
function lantern(coarse: boolean): Soup {
  const s = soup(coarse);
  s.pipe([0, 0, 0], [-0.1, 0.7, 0], 0.05, PAINT.ink, 5);
  s.lathe([-0.1, 0.7, 0], [[0.16, 0], [0.27, 0.12], [0.22, 0.5]], 6, PAINT.lamp); // prettier-ignore
  s.lathe([-0.1, 1.2, 0], [[0.3, 0], [0.16, 0.18], [0, 0.32]], 6, PAINT.ink); // prettier-ignore
  return s;
}

/** The bell, in its frame: once for dinner, twice for ice cream. */
function bell(coarse: boolean): Soup {
  const s = soup(coarse);
  for (const x of [-0.42, 0.42]) s.box([x, 0.6, 0], [0.12, 1.2, 0.12], PAINT.hull);
  s.box([0, 1.24, 0], [1.1, 0.13, 0.17], PAINT.rail);
  s.lathe([0, 0.62, 0], [[0, 0.04], [0.29, 0], [0.2, 0.14], [0.16, 0.4], [0, 0.5]], 8, PAINT.gold); // prettier-ignore
  s.egg([0, 0.6, 0], [0.07, 0.08, 0.07], PAINT.ink, 5, 3);
  return s;
}

/** A deck chair: striped, and the captain's. */
function chair(coarse: boolean): Soup {
  const s = soup(coarse);
  const w = 0.42;
  for (const z of [w, -w]) {
    s.pipe([-0.75, 0.04, z], [0.6, 1.16, z], 0.045, PAINT.rail, 4);
    s.pipe([0.5, 0.04, z], [-0.45, 0.62, z], 0.045, PAINT.rail, 4);
  }
  const line: P[] = [[0.58, 1.12, 0], [0.2, 0.62, 0], [-0.1, 0.3, 0], [-0.44, 0.6, 0]]; // prettier-ignore
  const n = 4;
  for (let i = 0; i < n; i++)
    for (let k = 0; k + 1 < line.length; k++) {
      const [a, b] = [line[k]!, line[k + 1]!];
      const [z0, z1] = [-w + (i / n) * 2 * w, -w + ((i + 1) / n) * 2 * w];
      quad(s, [[a[0], a[1], z0], [a[0], a[1], z1], [b[0], b[1], z1], [b[0], b[1], z0]], i % 2 ? PAINT.snow : PAINT.leaf, true); // prettier-ignore
    }
  return s;
}

/** The ice box. There are three lollies left. */
function icebox(coarse: boolean): Soup {
  const s = soup(coarse);
  s.box([0, 0.3, 0], [0.95, 0.6, 0.6], PAINT.sky);
  s.box([0, 0.67, 0], [1.02, 0.16, 0.67], PAINT.snow);
  hose(s, [[-0.36, 0.74, 0], [-0.3, 0.98, 0], [0.3, 0.98, 0], [0.36, 0.74, 0]], 0.04, PAINT.snow, 4); // prettier-ignore
  if (!coarse) {
    s.box([-0.2, 0.36, 0.31], [0.13, 0.26, 0.03], PAINT.red);
    s.box([-0.2, 0.18, 0.31], [0.04, 0.12, 0.03], PAINT.rail);
  }
  return s;
}

/** A barrel with a sun on it: not rum. */
function barrel(coarse: boolean): Soup {
  const s = soup(coarse);
  s.lathe([0, 0, 0], [[0.36, 0], [0.45, 0.32], [0.45, 0.6], [0.36, 0.95]], 9, PAINT.mast); // prettier-ignore
  s.lathe(
    [0, 0.94, 0],
    [
      [0.36, 0],
      [0, 0.01],
    ],
    9,
    PAINT.rail,
  );
  for (const y of [0.2, 0.68]) s.lathe([0, y, 0], [[0.45, 0], [0.465, 0.04], [0.45, 0.09]], 9, PAINT.steel); // prettier-ignore
  disc(s, [0, 0.47, 0.47], [0, 0, 1], 0.19, PAINT.gold, 8);
  return s;
}

/** The cannon on its little carriage: it looks at +z, and has been used for one thing only. */
function cannon(coarse: boolean): Soup {
  const s = soup(coarse);
  s.box([0, 0.36, -0.1], [0.5, 0.26, 1.05], PAINT.red);
  for (const z of [-0.45, 0.28])
    for (const x of [-0.33, 0.33]) s.pipe([x - 0.06, 0.2, z], [x + 0.06, 0.2, z], 0.2, PAINT.stripe, 7);
  return s;
}
/** Its barrel alone, which turns: about its own middle. */
function gun(coarse: boolean): Soup {
  const s = soup(coarse);
  const up = 0.18;
  const at = (z: number): P => [0, z * up, z];
  s.pipe(at(-0.62), at(0.5), 0.26, PAINT.steel, 8, 0.2);
  s.pipe(at(0.5), at(0.86), 0.2, PAINT.steel, 8, 0.27);
  s.egg(at(-0.72), [0.13, 0.13, 0.13], PAINT.steel, 6, 4);
  disc(s, [0, 0.87 * up + 0.012, 0.875], [0, up, 1], 0.19, PAINT.ink, 8);
  return s;
}

/** What she has at her bow instead of a mermaid: it is blown up, and has a valve. */
function flamingo(coarse: boolean): Soup {
  const s = soup(coarse);
  // Its body, as fat as somebody could blow it, against her stem; its tail over her bow.
  s.egg([0.35, 0.05, 0], [1.05, 0.78, 0.82], PAINT.pink, 10, 7);
  s.pipe([-0.35, 0.45, 0], [-0.95, 0.95, 0], 0.3, PAINT.pink2, 6, 0.08);
  for (const z of [1, -1]) s.egg([0.2, 0.2, z * 0.76], [0.62, 0.36, 0.2], PAINT.pink2, 7, 5);
  // Its neck, in one long S, and its head.
  const at: P[] = [];
  for (let k = 0; k <= 9; k++) {
    const t = k / 9;
    at.push([1 + 0.52 * Math.sin(t * Math.PI * 1.7) * (1 - 0.35 * t) + 0.42 * Math.max(0, t - 0.7), 0.15 + 2.6 * t, 0]); // prettier-ignore
  }
  hose(
    s,
    at,
    at.map((_, k) => 0.42 - 0.2 * Math.sin(Math.min(1, k / 6) * (Math.PI / 2)) + 0.002 * k),
    PAINT.pink,
    8,
  );
  s.egg([1.02, 2.86, 0], [0.42, 0.34, 0.32], PAINT.pink, 9, 7);
  s.pipe([1.3, 2.84, 0], [1.72, 2.64, 0], 0.2, PAINT.snow, 6, 0.15);
  s.pipe([1.68, 2.67, 0], [1.8, 2.28, 0], 0.15, PAINT.ink, 6, 0.03);
  for (const z of [1, -1]) disc(s, [1.16, 2.99, z * 0.29], [0.25, 0.25, z], 0.09, PAINT.ink, 7);
  // The valve.
  s.pipe([0.1, -0.1, 0.8], [0.06, -0.12, 0.98], 0.08, PAINT.snow, 6);
  return s;
}

/** Her anchor. */
function anchor(coarse: boolean): Soup {
  const s = soup(coarse);
  const c = PAINT.steel;
  s.pipe([0, -1.5, 0], [0, 0, 0], 0.09, c, 5);
  s.pipe([-0.42, -0.25, 0], [0.42, -0.25, 0], 0.07, PAINT.mast, 5);
  hose(s, [[-0.72, -1.05, 0], [-0.42, -1.46, 0], [0, -1.6, 0], [0.42, -1.46, 0], [0.72, -1.05, 0]], 0.09, c, 5); // prettier-ignore
  for (const x of [-1, 1]) s.box([x * 0.74, -1.02, 0], [0.28, 0.2, 0.16], c, 0);
  ring(s, [0, 0.12, 0], [0, 0, 1], 0.13, 0.04, c, 8, 4);
  return s;
}

/** Her rudder: turned left, and it has been for some time. */
const rudder = (coarse: boolean): Soup =>
  soup(coarse)
    .box([-0.5, -1.6, 0], [0.95, 2.6, 0.18], PAINT.low)
    .box([-0.45, -0.45, 0], [0.9, 0.16, 0.24], PAINT.stripe);

/** An oar, a bucket and a ball: for the seaside. */
function oar(coarse: boolean): Soup {
  const s = soup(coarse);
  s.pipe([-1.5, 0.1, 0], [1, 0.3, 0], 0.055, PAINT.rail, 5);
  s.box([1.35, 0.33, 0], [0.8, 0.09, 0.34], PAINT.red);
  return s;
}
function ball(coarse: boolean): Soup {
  const s = new Soup();
  const n = coarse ? 6 : 8;
  const colours = [PAINT.red, PAINT.snow, PAINT.sky, PAINT.snow, PAINT.gold, PAINT.snow];
  for (let k = 0; k < 6; k++) {
    const [a, b] = [(k / 6) * Math.PI * 2, ((k + 1) / 6) * Math.PI * 2];
    const line = Array.from({ length: n / 2 + 1 }, (_, j) => {
      const t = (j / (n / 2)) * Math.PI;
      return [Math.sin(t) * 0.46, -Math.cos(t) * 0.46] as const;
    });
    s.lathe([0, 0.46, 0], line, 1, colours[k]!, { from: a, to: b });
  }
  return s;
}
/** The board with her name on it: an arrow one way, an arrow the other, and a star, which is where they are now. */
function board(coarse: boolean): Soup {
  const s = soup(coarse);
  s.box([0, 0, 0], [2.6, 0.56, 0.1], PAINT.navy);
  s.box([0, 0, -0.02], [2.78, 0.74, 0.06], PAINT.stripe);
  for (const k of [1, -1]) {
    s.box([k * 0.66, 0, 0.055], [0.56, 0.11, 0.02], PAINT.snow);
    plate(s, [[k * 1.18, 0, 0.066], [k * 0.9, 0.2, 0.066], [k * 0.9, -0.2, 0.066]], PAINT.snow, true); // prettier-ignore
  }
  disc(s, [0, 0, 0.066], [0, 0, 1], 0.19, PAINT.gold, 7);
  return s;
}
/** A sunshade, half open. */
function shade(coarse: boolean): Soup {
  const s = soup(coarse);
  s.pipe([0, 0, 0], [0, 2.1, 0], 0.045, PAINT.rail, 5);
  const n = 8;
  for (let k = 0; k < n; k++) {
    const p = (i: number, r: number, y: number): P => [Math.cos((i / n) * Math.PI * 2) * r, y, Math.sin((i / n) * Math.PI * 2) * r]; // prettier-ignore
    quad(s, [p(k + 1, 1.15, 1.62), p(k, 1.15, 1.62), [0, 2.14, 0], [0, 2.14, 0]], k % 2 ? PAINT.snow : PAINT.gold, true); // prettier-ignore
  }
  return s;
}

/** The parrot. He is still on duty. */
function parrot(coarse: boolean): Soup {
  const s = soup(coarse);
  s.egg([0, 0.34, 0], [0.2, 0.32, 0.22], PAINT.red, 7, 5);
  s.egg([0, 0.74, 0.03], [0.19, 0.19, 0.2], PAINT.red, 7, 5);
  s.pipe([0, 0.74, 0.18], [0, 0.6, 0.33], 0.1, PAINT.gold, 5, 0.02);
  for (const x of [1, -1]) {
    s.egg([x * 0.2, 0.36, -0.05], [0.06, 0.26, 0.17], x > 0 ? PAINT.sky : PAINT.leaf, 6, 4);
    disc(s, [x * 0.155, 0.8, 0.12], [x, 0.1, 0.75], 0.06, x > 0 ? PAINT.snow : PAINT.ink, 6);
    if (x > 0) disc(s, [x * 0.168, 0.8, 0.132], [x, 0.1, 0.75], 0.032, PAINT.ink, 5);
  }
  // (His tail, and his captain's hat.)
  s.pipe([0, 0.2, -0.12], [0, -0.28, -0.3], 0.1, PAINT.sky, 4, 0.03);
  s.box([0, 0.94, 0.02], [0.46, 0.05, 0.3], PAINT.ink);
  s.box([0, 1.02, 0.02], [0.28, 0.14, 0.18], PAINT.ink);
  s.box([0, 0.99, 0.115], [0.29, 0.04, 0.02], PAINT.gold);
  return s;
}

/** The plank: from the edge of the deck (nought) down and out along +z, with something to put a foot against. */
export const PLANK = { long: 5.1, wide: 1.5 };
function plank(): Soup {
  const s = new Soup();
  const { long, wide } = PLANK;
  s.box([0, -0.05, long / 2], [wide, 0.1, long], PAINT.deck2, 0, PAINT.deck);
  for (let k = 0; k < 7; k++) s.box([0, 0.02, 0.5 + k * 0.68], [wide - 0.2, 0.05, 0.1], PAINT.hull);
  return s;
}

/** A sock by itself, as it flies. */
export const looseSock = (): Soup => sock(PAINT.red, PAINT.snow, 0.7);

/** Everything they had with them, by name. */
export function thingBits(slim: boolean) {
  const bit = (s: Soup, on = ALL): Bit => ({ soup: s, on });
  return {
    sock1: bit(sock(PAINT.red, PAINT.snow)),
    sock2: bit(sock(PAINT.navy, PAINT.gold)),
    pants: bit(bloomers(slim)),
    jersey: bit(jersey()),
    sock3: bit(sock(PAINT.leaf, PAINT.snow, 0.6)),
    towel: bit(towel()),
    wheel: bit(wheel(slim), NEAR),
    wheelPost: bit(wheelPost(slim), NEAR),
    lantern: bit(lantern(slim)),
    bell: bit(bell(slim), NEAR),
    chair: bit(chair(slim), NEAR),
    icebox: bit(icebox(slim), NEAR),
    barrel: bit(barrel(slim), NEAR),
    cannon: bit(cannon(slim), NEAR),
    gun: bit(gun(slim), NEAR),
    flamingo: bit(flamingo(slim)),
    anchor: bit(anchor(slim), NEAR),
    rudder: bit(rudder(slim), NEAR),
    oar: bit(oar(slim), NEAR),
    ball: bit(ball(slim)),
    board: bit(board(slim), NEAR),
    shade: bit(shade(slim)),
    parrot: bit(parrot(slim), NEAR),
    plank: bit(plank()),
  } satisfies Record<string, Bit>;
}

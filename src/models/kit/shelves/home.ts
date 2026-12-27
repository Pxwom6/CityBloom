import { chuteY } from '../../../home/plot';
import { TRI_FAR, TRI_NEAR } from '../../baked';
import { box, lathe, prismX, type P2, type Tris } from '../geometry';
import { pick, piece, size, wallAndGround, yes } from '../piece';

/** What the mayor's house has (docs/plans/mayors-house.md), for whoever builds one of their own. */

const COLOUR = ['awning', 'accent', 'sign', 'metal', 'door', 'roof', 'wood', 'trim'] as const;

/** A slide out of an upstairs window, down to the ground: it hangs on the wall by its top. */
export const homeSlide = piece({
  id: 'home_slide',
  name: 'Slide from a window',
  shelf: 'garden',
  sits: 'wall',
  params: {
    h: size('Height it starts at', 3.75, 1, 12),
    out: size('Length', 7, 2, 16),
    w: size('Width', 1.25, 0.75, 3),
    waves: yes('Waves', true),
    skin: pick('Slide', COLOUR, 'awning'),
    rail: pick('Sides', COLOUR, 'sign'),
    post: pick('Posts', ['trim', 'wood', 'metal', 'accent', 'sign'], 'trim'),
  },
  host: wallAndGround,
  build(o, m) {
    const x = o.w / 2;
    const at = (u: number): P2 => [-u * o.out, chuteY(o.h, u, o.waves)];
    /** A strip along it, from `under` it to `over` it, between two sides. */
    const strip = (t: Tris, n: number, x0: number, x1: number, under: number, over: number): void => {
      const line = Array.from({ length: n + 1 }, (_, i) => at(i / n));
      prismX(
        t,
        [
          ...line.map(([z, y]): P2 => [z + (z ? 0 : 0.15), y + over]),
          ...[...line].reverse().map(([z, y]): P2 => [z + (z ? 0 : 0.15), Math.max(0.05, y - under)]),
        ],
        x0,
        x1,
      );
    };
    const n = o.waves ? 16 : 10;
    const sides = (t: Tris, k: number): void => {
      for (const s of [-1, 1]) {
        const [a, b] = [s * x, s * (x + 0.14)];
        strip(t, k, Math.min(a, b), Math.max(a, b), 0.2, 0.34);
      }
    };
    m.part('slide_chute', o.skin, (t) => strip(t, n, -x, x, 0.14, 0));
    if (m.levels) {
      m.only(TRI_NEAR, () => m.part('slide_rail', o.rail, (t) => sides(t, n)));
      m.only(TRI_FAR, () => m.part('slide_rail', o.rail, (t) => sides(t, 5)), true);
    } else m.part('slide_rail', o.rail, (t) => sides(t, n));
    // It stands on a pair of posts for every three metres, the last of them where it is still a man's height up.
    const pairs = Math.max(1, Math.round(o.out / 3.5));
    m.part('slide_post', o.post, (t) => {
      for (let i = 1; i <= pairs; i++) {
        const [z, y] = at((i * 0.62) / pairs);
        if (y < 0.6) continue;
        for (const s of [-1, 1])
          box(t, s * (x + 0.07) - 0.07, s * (x + 0.07) + 0.07, 0, y - 0.15, z - 0.07, z + 0.07, ['y-', 'y+']);
      }
    });
  },
});

/** A bell on a post, with a rope to pull: whoever is at the gate rings it. */
export const homeBell = piece({
  id: 'home_bell',
  name: 'Bell on a post',
  shelf: 'garden',
  sits: 'ground',
  params: {
    h: size('Height', 1.75, 1, 4),
    skin: pick('Post', COLOUR, 'wood'),
    roof: pick('Its little roof', COLOUR, 'roof'),
    bell: pick('Bell', COLOUR, 'sign'),
  },
  build(o, m) {
    // The post, an arm out of it over the path, a small roof over both.
    m.part('bell_post', o.skin, (t) => {
      box(t, -0.09, 0.09, 0, o.h, -0.09, 0.09, ['y-']);
      box(t, -0.62, -0.09, o.h - 0.24, o.h - 0.1, -0.06, 0.06, ['x+']);
    });
    m.part('bell_roof', o.roof, (t) => prismX(t, [[-0.3, o.h], [0.3, o.h], [0, o.h + 0.34]], -0.78, 0.22)); // prettier-ignore
    const [x, top] = [-0.44, o.h - 0.24];
    m.part(
      'bell_brass',
      o.bell,
      (t) =>
      lathe(t, [[0, top - 0.32], [0.22, top - 0.32], [0.13, top - 0.2], [0.09, top - 0.04], [0, top]], 8, x, 0), // prettier-ignore
    );
    const rope = (t: Tris): void => box(t, x - 0.02, x + 0.02, top - 0.85, top - 0.3, -0.02, 0.02);
    if (m.levels) m.only(TRI_NEAR, () => m.part('bell_rope', 'trim', rope));
    else m.part('bell_rope', 'trim', rope);
  },
});

/** A chimney put up in three goes, by three people who never met: every bit stands a little beside the one under it. */
export const homeChimney = piece({
  id: 'home_chimney',
  name: 'Chimney in three bits',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width', 1, 0.5, 2, 0.05),
    h: size('Height', 4, 1.5, 8),
    off: size('Out of line', 0.3, 0, 0.5, 0.05),
    skin: pick('Colour', ['accent', 'wall', 'wall_alt', 'trim', 'roof'], 'accent'),
    slab: pick('Slabs between', COLOUR, 'trim'),
    pots: pick('Pots', COLOUR, 'metal'),
  },
  build(o, m) {
    /** Of each bit: how far to the right and to the back of the first, how wide, and where it ends. */
    const bits = [
      { x: 0, z: 0, r: o.w * 0.56, top: o.h * 0.42 },
      { x: o.off * o.w, z: -o.off * o.w * 0.4, r: o.w * 0.48, top: o.h * 0.75 },
      { x: -o.off * o.w * 0.5, z: o.off * o.w * 0.3, r: o.w * 0.4, top: o.h },
    ];
    // (A bit goes a hand's breadth into the slab over it and out of the one under it, so that no two faces lie in one plane.)
    m.part('chimney', o.skin, (t) =>
      bits.forEach(({ x, z, r, top }, i) =>
        box(t, x - r, x + r, i ? bits[i - 1]!.top + 0.05 : 0, top + 0.05, z - r, z + r),
      ),
    );
    const slabs = (t: Tris): void =>
      bits.forEach(({ x, z, r, top }) =>
        box(t, x - r - 0.1, x + r + 0.1, top, top + 0.16, z - r - 0.1, z + r + 0.1),
      );
    if (m.levels) m.only(TRI_NEAR, () => m.part('chimney_slab', o.slab, slabs));
    else m.part('chimney_slab', o.slab, slabs);
    // Two pots, one of them a present.
    const { x, z, r } = bits[2]!;
    m.part('chimney_pot', o.pots, (t) => {
      for (const [side, foot, lip, high] of [[-1, 0.42, 0.34, 0.45], [1, 0.3, 0.42, 0.85]] as const) // prettier-ignore
        lathe(t, [[0, o.h + 0.1], [r * foot, o.h + 0.1], [r * lip, o.h + 0.16 + high], [0, o.h + 0.16 + high]], 6, x + side * r * 0.5, z); // prettier-ignore
    });
  },
});

import { cos, sin } from '../maths';
import type { Colour } from '../kit/colours';
import { box, lathe, prismZ, quad, softRect, type P2, type Tris, type V3 } from '../kit/geometry';
import { star } from '../kit/parkToys';
import { Chute, GATES, LINES, SKELTER } from './chute';
import { Crayon, orb, set } from './crayon';
import type { Coloured } from './train';

/**
 * What there is on the helter-skelter for whoever is on it (docs/plans/theme-park.md, "The helter-skelter"): the stairs
 * inside, a mat each, what lies on the chute, the cat that sleeps there, and a crown. In metres, and pure.
 */

const TAU = Math.PI * 2;
const put = (a: number, r: number, y: number): V3 => [-sin(a) * r, y, -cos(a) * r];

// ---- a mat

export const MATS = { wide: 0.62, long: 0.98 } as const;
/** One for each seat. */
export const MAT_DYES: readonly Colour[] = ['poppy', 'sunflower', 'aqua', 'lime', 'fuchsia', 'violet', 'marigold', 'snow']; // prettier-ignore

/** It lies along +x, its front rolled up; the middle of it is where they sit. */
export function matShape(seat: number): Coloured {
  const c = new Crayon();
  const dye = MAT_DYES[seat % MAT_DYES.length]!;
  const { wide, long } = MATS;
  const [a, b] = [-long * 0.42, long * 0.5];
  const side = (thick: number, from = a, to = b): P2[] => {
    const curl = Array.from({ length: 5 }, (_, i): P2 => {
      const q = (i / 4) * 1.9;
      return [to + sin(q) * 0.12, 0.12 - cos(q) * 0.12];
    });
    const inner = Array.from({ length: 5 }, (_, i): P2 => {
      const q = (1 - i / 4) * 1.9;
      return [to + sin(q) * (0.12 - thick), 0.12 - cos(q) * (0.12 - thick)];
    });
    return to < b ? [[from, 0], [to, 0], [to, thick], [from, thick]] : [[from, 0], ...curl, ...inner, [from, thick]]; // prettier-ignore
  };
  c.part(dye, (t) => prismZ(t, side(0.045), -wide / 2, wide / 2));
  c.part(dye === 'snow' ? 'poppy' : 'snow', (t) => {
    for (const z of [-0.17, 0.17]) prismZ(t, side(0.052), z - 0.035, z + 0.035);
  });
  // A fringe at the back.
  c.part('honey', (t) => {
    for (let i = 0; i < 7; i++)
      box(t, a - 0.06, a, 0.008, 0.03, (i - 3) * 0.092 - 0.026, (i - 3) * 0.092 + 0.026);
  });
  return c.done();
}

// ---- on the chute

/** A strip on its floor between two lines, `lift` over it. */
function strip(t: Tris, chute: Chute, from: number, till: number, a: number, b: number, lift: number): void {
  const n = Math.max(2, Math.ceil((till - from) / 0.45));
  const at = (i: number, off: number): V3 => {
    const { phi, on } = chute.along(from + ((till - from) * i) / n);
    // (Round ends.)
    const u = Math.min(i, n - i) / n;
    const k = u < 0.18 ? 0.62 + 0.38 * (u / 0.18) : 1;
    const mid = (a + b) / 2;
    return chute.rim(phi, mid + (off - mid) * k, lift, on);
  };
  for (let i = 0; i < n; i++) quad(t, at(i, a), at(i + 1, a), at(i + 1, b), at(i, b));
}
const dice = (i: number, k: number) => {
  const x = sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/** Everything that lies on a chute, for this one's course. */
export function courseShape(
  patches: readonly { from: number; till: number; line: number; what: 'soap' | 'jam' }[],
  chute: Chute,
): Coloured {
  const c = new Crayon();
  const off = (line: number) => LINES.in + LINES.apart * line;
  patches.forEach(({ from, till, line, what }, k) => {
    const mid = off(line);
    const on = (s: number, across: number, lift: number): V3 => {
      const { phi, on: past } = chute.along(s);
      return chute.rim(phi, mid + across, lift, past);
    };
    if (what === 'soap') {
      c.part('frost', (t) => strip(t, chute, from, till, mid - 0.5, mid + 0.5, 0.045));
      c.part('snow', (t) => {
        for (let i = 0; i < 17; i++) {
          const s = from + 0.15 + (till - from - 0.3) * dice(i, k);
          const [x, y, z] = on(s, (dice(i, k + 40) - 0.5) * 0.92, 0.04);
          const r = 0.05 + 0.08 * dice(i, k + 80);
          orb(t, [x, y, z], r, r * 0.8, 7);
        }
      });
      // Arrows show the way to it.
      c.part('snow', (t) => {
        for (const back of [1.0, 1.7, 2.4]) {
          const tip = (q: number, a: number) => on(from - back + q, a - (line ? 1 : -1) * back * 0.16, 0.045);
          quad(t, tip(0, -0.24), tip(0.22, -0.24), tip(0.5, 0), tip(0.28, 0));
          quad(t, tip(0.28, 0), tip(0.5, 0), tip(0.22, 0.24), tip(0, 0.24));
        }
      });
      return;
    }
    c.part('poppy', (t) => {
      strip(t, chute, from, till, mid - 0.47, mid + 0.47, 0.047);
      for (let i = 0; i < 9; i++) {
        const [x, y, z] = on(from + 0.1 + (till - from - 0.2) * dice(i, k + 9), (dice(i, k + 50) - 0.5) * 0.9, 0.035); // prettier-ignore
        orb(t, [x, y, z], 0.08 + 0.09 * dice(i, k + 90), 0.05, 8);
      }
    });
    c.part('salmon', (t) => {
      for (let i = 0; i < 6; i++) {
        const [x, y, z] = on(from + 0.2 + (till - from - 0.4) * dice(i, k + 19), (dice(i, k + 60) - 0.5) * 0.7, 0.06); // prettier-ignore
        orb(t, [x, y, z], 0.05, 0.03, 7);
      }
    });
    // The jar it came out of stands on the rim.
    const [x, y, z] = on(from - 0.2, SKELTER.wide - 0.07 - mid, 0.46);
    c.part('poppy', (t) => lathe(t, [[0, y], [0.13, y], [0.15, y + 0.05], [0.15, y + 0.24], [0.11, y + 0.29], [0, y + 0.29]], 10, x, z)); // prettier-ignore
    c.part('snow', (t) => lathe(t, [[0.152, y + 0.08], [0.158, y + 0.09], [0.158, y + 0.2], [0.152, y + 0.21]], 10, x, z)); // prettier-ignore
    c.part('sunflower', (t) => lathe(t, [[0, y + 0.29], [0.14, y + 0.29], [0.14, y + 0.35], [0, y + 0.37]], 10, x, z)); // prettier-ignore
  });
  return c.done();
}

// ---- the cat

/** Curled up, its nose to +x: asleep on the chute, or on somebody's head. Its middle is on what it lies on. */
export function catShape(): Coloured {
  const c = new Crayon();
  c.part('marigold', (t) => {
    set(t, (q) => orb(q, [0, 0, 0], 0.25, 0.15, 14), [0, 0.13, 0], { k: [1, 1, 0.86] });
    orb(t, [0.17, 0.2, 0.05], 0.125, 0.112, 12);
    for (const s of [-1, 1]) set(t, (q) => lathe(q, [[0, 0], [0.05, 0], [0, 0.095]], 4), [0.16, 0.285, 0.05 + s * 0.07], { x: s * 0.25 }); // prettier-ignore
    // Its tail, round its feet.
    for (let i = 0; i < 9; i++) {
      const a = 2.7 - i * 0.26;
      orb(t, [cos(a) * 0.25, 0.055, sin(a) * 0.23], 0.056 - i * 0.002, 0.054, 7);
    }
  });
  c.part('snow', (t) => {
    const a = 2.7 - 9 * 0.26;
    orb(t, [cos(a) * 0.25, 0.055, sin(a) * 0.23], 0.042, 0.042, 7);
    orb(t, [0.262, 0.175, 0.05], 0.052, 0.04, 8);
  });
  c.part('chestnut', (t) => {
    // Stripes over its back, and eyes shut.
    for (const [x, r] of [
      [-0.13, 0.2],
      [-0.03, 0.223],
      [0.06, 0.2],
    ] as const)
      // prettier-ignore
      for (let i = 0; i < 5; i++) {
        const [a, b] = [i, i + 1].map((k) => -0.9 + (k / 5) * 1.8) as [number, number];
        const at = (q: number, w: number): V3 => [x + w, 0.13 + cos(q) * r * 0.69, sin(q) * r];
        quad(t, at(a, -0.018), at(b, -0.018), at(b, 0.018), at(a, 0.018));
        quad(t, at(a, 0.018), at(b, 0.018), at(b, -0.018), at(a, -0.018));
      }
    for (const s of [-1, 1]) set(t, (q) => box(q, -0.006, 0.006, -0.007, 0.007, -0.028, 0.028), [0.283, 0.222, 0.05 + s * 0.05], { x: s * 0.35, z: 0.3 }); // prettier-ignore
  });
  c.part('flamingo', (t) => orb(t, [0.312, 0.19, 0.05], 0.014, 0.012, 6));
  return c.done();
}

// ---- for whoever wins

export function crownShape(): Coloured {
  const c = new Crayon();
  const [r, n] = [0.19, 7];
  c.part('sunflower', (t) => {
    for (let i = 0; i < n; i++) {
      const [a, m, b] = [i, i + 0.5, i + 1].map((k) => (k / n) * TAU) as [number, number, number];
      const at = (q: number, y: number, k = 1): V3 => [cos(q) * r * k, y, sin(q) * r * k];
      for (const [k, back] of [
        [1, false],
        [0.88, true],
      ] as const) {
        // prettier-ignore
        const [p, q, s, u, w] = [at(a, 0, k), at(b, 0, k), at(b, 0.1, k), at(m, 0.21, k * 1.1), at(a, 0.1, k)];
        const f: [V3, V3, V3][] = [[p, s, q], [p, w, s], [w, u, s]]; // prettier-ignore
        for (const [x, y, z] of f) t.push(...x, ...(back ? z : y), ...(back ? y : z));
      }
    }
  });
  c.part('snow', (t) => lathe(t, [[0.165, 0], [0.2, 0.005], [0.205, 0.03], [0.195, 0.045]], 14)); // prettier-ignore
  const GEMS: readonly Colour[] = ['poppy', 'aqua', 'fuchsia'];
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * TAU;
    c.part(GEMS[i % 3]!, (t) => orb(t, [cos(a) * r * 1.1, 0.225, sin(a) * r * 1.1], 0.03, 0.03, 7));
  }
  return c.done();
}

/** A loose one, for when somebody lands in the heap. */
export function cushionShape(dye: Colour): Coloured {
  const c = new Crayon();
  c.part(
    dye,
    (t) =>
    set(t, (q) => {
      const ring = (w: number, y: number): V3[] => softRect(w, w, w * 0.24, 2).map(([x, z]) => [x, y, z]);
      const rows = [ring(0.34, -0.09), ring(0.46, 0), ring(0.34, 0.09)];
      rows.slice(1).forEach((b, i) => {
        const a = rows[i]!;
        a.forEach((p, k) => {
          const l = (k + 1) % a.length;
          quad(q, p, b[k]!, b[l]!, a[l]!);
        });
      });
      for (const [k, y] of [[2, 0.13], [0, -0.13]] as const) { // prettier-ignore
        const a = rows[k]!;
        a.forEach((p, i) => {
          const o = a[(i + 1) % a.length]!;
          const tip: V3 = [0, y, 0];
          q.push(...tip, ...(k ? o : p), ...(k ? p : o));
        });
      }
    }, [0, 0, 0]), // prettier-ignore
  );
  return c.done();
}

// ---- the stairs

/** All that is seen on the way up: a rainbow to climb, one colour after another, with lamps along it and pictures. */
export function stairsShape(chute: Chute, high: (round: number) => number, stairs: number): Coloured {
  const c = new Crayon();
  const { h } = chute;
  const inner = (y: number) => chute.wall(y) - 0.13;
  const n = 24;
  const wall = (dye: Colour, y0: number, y1: number, gate?: { a: number; high: number }) =>
    c.part(dye, (t) => {
      const from = gate ? gate.a - TAU / n : 0;
      for (let i = 0; i < n; i++) {
        const [a, b] = [i, i + 1].map((k) => from + (k * TAU) / n) as [number, number];
        const y = gate && i < 2 ? gate.high : y0;
        if (y >= y1) continue;
        quad(t, put(a, inner(y), y), put(a, inner(y1), y1), put(b, inner(y1), y1), put(b, inner(y), y));
      }
    });
  const bands: readonly Colour[] = ['honey', 'apricot', 'rose', 'lilac', 'periwinkle', 'lagoon'];
  const step = (h - 2.4) / 5;
  wall(bands[0]!, 0.25, 2.55, { a: GATES.foot, high: 2.1 });
  for (let i = 1; i < 6; i++) wall(bands[i]!, 2.55 + (i - 1) * step, Math.min(h + 0.14, 2.55 + i * step));
  wall('pistachio', h + 0.14, h + 2.2, { a: GATES.top, high: h + 1.95 });
  // White lines between them.
  c.part('snow', (t) => {
    for (let i = 0; i < 6; i++) {
      const y = i < 5 ? 2.55 + i * step : h + 0.14;
      const r = inner(y);
      const line: P2[] = [[r + 0.02, y + 0.05], [r - 0.05, y + 0.05], [r - 0.05, y - 0.05], [r + 0.02, y - 0.05]]; // prettier-ignore
      lathe(t, line, n);
    }
  });
  c.part('sand', (t) => lathe(t, [[0, 0.24], [0.01, 0.25], [2.6, 0.25]].reverse() as P2[], n)); // prettier-ignore
  c.part('snow', (t) => lathe(t, [[1.7, h + 2.2], [0, h + 2.25]].reverse() as P2[], n)); // prettier-ignore
  // The steps, and the pole they go round.
  const steps = 40;
  const [first, last] = [0.35, stairs - 0.7];
  const y = (k: number) => high(first + ((last - first) * (k + 1)) / steps);
  const wedge = (t: Tris, a: number, b: number, top: number, r0: number, thick = 0.16) => {
    const r1 = inner(top) + 0.04;
    const at = (q: number, r: number, k: number): V3 => put(GATES.foot + q, r, k);
    const [p, q, s, u] = [at(a, r0, top), at(a, r1, top), at(b, r1, top), at(b, r0, top)];
    const low = ([x, , z]: V3): V3 => [x, top - thick, z];
    quad(t, p, q, s, u);
    quad(t, low(u), low(s), low(q), low(p));
    quad(t, low(p), low(q), q, p);
    quad(t, u, s, low(s), low(u));
    quad(t, low(p), p, u, low(u));
  };
  for (let k = 0; k < steps; k++) {
    const [a, b] = [k, k + 1].map((i) => first + ((last - first) * i) / steps) as [number, number];
    c.part(k % 2 ? 'larch' : 'oak', (t) => wedge(t, a, b + 0.02, y(k), 0.28));
  }
  c.part('sand', (t) => {
    for (let i = 0; i < 8; i++) wedge(t, last + i * 0.26, last + (i + 1) * 0.26, h + 0.14, 0);
  });
  for (let i = 0; i < 16; i++)
    c.part(i % 2 ? 'snow' : 'poppy', (t) => {
      const [p, q] = [i, i + 1].map((k) => 0.25 + (k * (h + 1.95)) / 16) as [number, number];
      lathe(t, [[0.3, p], [0.3, q]], 12); // prettier-ignore
    });
  // Lamps along the wall, as high as a hat.
  c.lamp('lemon', (t) => {
    for (let q = 0.2; q < stairs + 0.3; q += 0.42) {
      const top = high(q) + 2.05;
      const [x, , z] = put(GATES.foot + q, inner(top) - 0.05, 0);
      orb(t, [x, top, z], 0.055, 0.055, 6);
    }
  });
  // Pictures of whoever was quickest.
  const HUNG: readonly { q: number; dye: Colour; draw: (c: Crayon) => void }[] = [
    { q: 1.9, dye: 'aqua', draw: duck },
    { q: 3.35, dye: 'flamingo', draw: cat },
    { q: 4.8, dye: 'lemon', draw: snail },
    { q: 6.25, dye: 'lime', draw: duck },
    { q: 7.4, dye: 'snow', draw: (d) => d.part('sunflower', (t) => set(t, (q) => star(q, [0, 0, 0], 0.24, 0.05), [0, 0, 0])) }, // prettier-ignore
  ];
  for (const { q, dye, draw } of HUNG) {
    const top = high(q) + 1.45;
    // (On the outer wall, its face to the middle.)
    c.put(put(GATES.foot + q, inner(top) - 0.05, top), { y: GATES.foot + q }, (d) => {
      d.part('sunflower', (t) => box(t, -0.36, 0.36, -0.42, 0.42, -0.02, 0.03));
      d.part(dye, (t) => box(t, -0.3, 0.3, -0.36, 0.36, 0.02, 0.04));
      d.put([0, -0.04, 0.05], {}, draw);
    });
  }
  return c.done();
}

/** Drawn flat, looking out along +z. */
function face(c: Crayon, skin: Colour, r: number): void {
  c.part(skin, (t) => set(t, (q) => orb(q, [0, 0, 0], r, r, 12), [0, 0, 0], { k: [1, 1, 0.3] }));
  c.part('soot', (t) => {
    for (const s of [-1, 1]) orb(t, [s * r * 0.4, r * 0.2, r * 0.28], 0.026, 0.034, 7);
  });
  c.part('sunflower', (t) => {
    // (Every one of them wears the crown.)
    const y = r * 0.86;
    const line: P2[] = [[-0.13, y], [0.13, y], [0.16, y + 0.15], [0.07, y + 0.08], [0, y + 0.17], [-0.07, y + 0.08], [-0.16, y + 0.15]]; // prettier-ignore
    prismZ(t, line, -0.01, 0.05);
  });
}
function duck(c: Crayon): void {
  face(c, 'yellow', 0.19);
  c.part('tangerine', (t) => set(t, (q) => orb(q, [0, 0, 0], 0.09, 0.035, 9), [0, -0.05, 0.06]));
}
function cat(c: Crayon): void {
  face(c, 'marigold', 0.19);
  c.part('marigold', (t) => {
    for (const s of [-1, 1]) prismZ(t, [[s * 0.05, 0.12], [s * 0.19, 0.06], [s * 0.18, 0.25]], 0, 0.03); // prettier-ignore
  });
  c.part('flamingo', (t) => orb(t, [0, -0.02, 0.065], 0.026, 0.02, 7));
  c.part('chestnut', (t) => {
    for (const s of [-1, 1]) for (const y of [-0.05, -0.09]) box(t, s * 0.12 - 0.05, s * 0.12 + 0.05, y - 0.006, y + 0.006, 0.05, 0.062); // prettier-ignore
  });
}
function snail(c: Crayon): void {
  face(c, 'pistachio', 0.13);
  c.part('rose', (t) => set(t, (q) => orb(q, [0, 0, 0], 0.16, 0.16, 12), [0.1, -0.13, -0.01], { k: [1, 1, 0.25] })); // prettier-ignore
}

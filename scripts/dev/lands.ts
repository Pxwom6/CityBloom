// Dev: the two new lands (City Life), many seeds at a time and no browser: what each map is like (land,
// flat ground, room by the highway, water a pump can reach, islands, ways across), what is wrong with any,
// and a sheet of them from above.
// Usage: npx tsx scripts/dev/lands.ts islands|desert|… [seeds=40] [--sheet out.png] [--per 5] [--px 256]
//        [--prefix s] [--wide] (the scenery beyond the map too) [--roads] (lays the first grid of streets)
//        [--shore] (how much of the shore a ferry pier fits on, and how wide the sand is that counts as water)
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import {
  GRID_CELL,
  GRID_RES,
  HEIGHT_RES,
  HEIGHT_STEP,
  MAP_SIZE,
  SHORE_HEIGHT,
  type MapPreset,
} from '../../src/data/world';
import { CIVIC } from '../../src/data/civic';
import { GRADING } from '../../src/data/roads';
import { Terrain } from '../../src/sim/terrain/terrain';
import { pierBerth } from '../../src/sim/systems/ferries';
import { Sim } from '../../src/sim/sim';

const args = process.argv.slice(2);
const flag = (n: string) => args.includes(`--${n}`);
const opt = (n: string, d: string) => (flag(n) ? args[args.indexOf(`--${n}`) + 1]! : d);
const preset = (args[0] ?? 'islands') as MapPreset;
const seeds = Number(args[1] && !args[1].startsWith('--') ? args[1] : 40);
const prefix = opt('prefix', 'land');
const per = Number(opt('per', '5'));
const px = Number(opt('px', '256'));
const sheet = flag('sheet') ? opt('sheet', 'lands.png') : null;

/** A PNG of 8-bit RGB rows. */
function png(w: number, h: number, rgb: Uint8Array): Buffer {
  const table = new Uint32Array(256).map((_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    let c = 0xffffffff;
    for (const b of body) c = table[(c ^ b) & 255]! ^ (c >>> 8);
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE((c ^ 0xffffffff) >>> 0);
    return Buffer.concat([len, body, crc]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head.set([8, 2, 0, 0, 0], 8);
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) raw.set(rgb.subarray(y * w * 3, (y + 1) * w * 3), y * (w * 3 + 1) + 1);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

type RGB = [number, number, number];
const mix = (a: RGB, b: RGB, t: number): RGB => {
  const k = Math.min(1, Math.max(0, t));
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
};
function colour(h: number, forest: number): RGB {
  if (h < SHORE_HEIGHT) return mix([150, 220, 215], [28, 84, 140], (-h - 0.3) / 9);
  const sand: RGB = [236, 220, 170];
  const low: RGB = preset === 'desert' ? [228, 190, 130] : [156, 200, 104];
  const high: RGB = preset === 'desert' ? [176, 92, 58] : [120, 130, 90];
  let c = mix(low, high, (h - (preset === 'desert' ? 14 : 12)) / 45);
  if (preset === 'desert' && h < 5) c = [170, 196, 110];
  c = mix(c, [60, 120, 62], forest * 0.8);
  return preset === 'desert' ? c : mix(sand, c, (h - 1.6) / 1.2);
}

interface Facts {
  land: number;
  flat: number;
  start: number;
  peak: number;
  isles: string;
  wood: number;
  gw: number;
  oil: number;
  ore: number;
  river: number;
  bad: string[];
}

function look(t: Terrain): Facts {
  const n = GRID_RES;
  const hz = t.gen.params.highway.connectZ;
  const dry = new Uint8Array(n * n);
  let land = 0;
  let flat = 0;
  let start = 0;
  let peak = 0;
  let riverPump = Infinity;
  let gw = 0;
  const bad: string[] = [];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * GRID_CELL;
      const z = (j + 0.5) * GRID_CELL;
      const h = t.heightAt(x, z);
      peak = Math.max(peak, h);
      const away = Math.hypot(x, z - hz);
      if (h < SHORE_HEIGHT) {
        if (x > 24) riverPump = Math.min(riverPump, away);
        continue;
      }
      dry[j * n + i] = 1;
      land++;
      if (away < 700) gw = Math.max(gw, t.groundwater[j * n + i]! / 255);
      if (t.slopeAt(x, z) < 0.12) {
        flat++;
        if (away < 600) start++;
      }
    }
  // Pieces of dry land, largest first (ha).
  const seen = new Uint8Array(n * n);
  const pieces: number[] = [];
  for (let k = 0; k < n * n; k++) {
    if (!dry[k] || seen[k]) continue;
    const q = [k];
    seen[k] = 1;
    let c = 0;
    while (q.length) {
      const a = q.pop()!;
      c++;
      const i = a % n;
      for (const b of [i > 0 ? a - 1 : -1, i < n - 1 ? a + 1 : -1, a - n, a + n])
        if (b >= 0 && b < n * n && dry[b] && !seen[b]) {
          seen[b] = 1;
          q.push(b);
        }
    }
    pieces.push(Math.round((c * GRID_CELL * GRID_CELL) / 10_000));
  }
  pieces.sort((a, b) => b - a);
  for (let x = 0; x <= 200; x += 10) {
    if (t.isWater(x, hz)) bad.push(`way in wet at ${x}`);
    if (t.slopeAt(x, hz) >= 0.12) bad.push(`way in steep at ${x} (${t.slopeAt(x, hz).toFixed(2)})`);
  }
  const ha = (start * GRID_CELL * GRID_CELL) / 10_000;
  if (ha < 30) bad.push(`only ${ha.toFixed(0)} ha to start on`);
  if (riverPump > 900) bad.push(`water ${Math.round(riverPump)} m off`);
  return {
    land: land / (n * n),
    flat: flat / (n * n),
    start: ha,
    peak,
    isles: pieces.filter((p) => p >= 1).join('+'),
    wood: t.initialTrees.reduce((s, v) => s + (v > 60 ? 1 : 0), 0) / (n * n),
    gw,
    oil: t.oil.reduce((s, v) => s + (v > 90 ? 1 : 0), 0) / (n * n),
    ore: t.ore.reduce((s, v) => s + (v > 90 ? 1 : 0), 0) / (n * n),
    river: riverPump,
    bad,
  };
}

/** The first streets a new player lays, as `tests/terrain.test.ts`; and whether a railway came in. */
function roads(seed: string): string[] {
  const sim = Sim.create({ seed, preset });
  const hw = sim.state.net.nodes.get(sim.state.highway.connect)!;
  const why: string[] = [];
  const road = (type: 'avenue' | 'street', a: [number, number], b: [number, number]) => {
    const r = sim.dispatch({
      type: 'buildRoad',
      road: type,
      points: [
        { x: hw.x + a[0], z: hw.z + a[1] },
        { x: hw.x + b[0], z: hw.z + b[1] },
      ],
    });
    if (!r.ok) why.push(`${type} ${a} to ${b}: ${r.reason}`);
  };
  road('avenue', [0, 0], [480, 0]);
  for (const dx of [96, 192, 288, 384]) road('street', [dx, -160], [dx, 160]);
  if (!sim.state.railway) why.push('no railway');
  return why;
}

/**
 * The shore all round, a spot at a time (every height sample where dry ground meets wet): how far the sand
 * goes on past the line the sim calls water before the sea covers it, and whether a ferry pier fits there, its
 * back to the sea (the footprint's own rules, `checkPlacement`: the ground alone, without the road).
 */
function shoreOf(t: Terrain): { strip: number[]; fits: number; spots: number } {
  const def = CIVIC.get('ferrypier')!;
  const h = (x: number, z: number) => t.heightAt(x, z);
  const strip: number[] = [];
  let fits = 0;
  for (let j = 4; j < HEIGHT_RES - 4; j++)
    for (let i = 4; i < HEIGHT_RES - 4; i++) {
      const at = (a: number, b: number) => t.heights[(j + b) * HEIGHT_RES + i + a]!;
      if (at(0, 0) < SHORE_HEIGHT) continue;
      if (Math.min(at(1, 0), at(-1, 0), at(0, 1), at(0, -1)) >= SHORE_HEIGHT) continue;
      const gx = at(-1, 0) - at(1, 0) + (at(-1, 1) - at(1, 1) + at(-1, -1) - at(1, -1)) / 2;
      const gz = at(0, -1) - at(0, 1) + (at(1, -1) - at(1, 1) + at(-1, -1) - at(-1, 1)) / 2;
      const len = Math.hypot(gx, gz);
      if (len < 1e-6) continue;
      const [ux, uz] = [gx / len, gz / len];
      const [x, z] = [i * HEIGHT_STEP, j * HEIGHT_STEP];
      let edge = 0;
      while (edge < 12 && h(x + ux * edge, z + uz * edge) >= SHORE_HEIGHT) edge++;
      if (edge >= 12) continue;
      let d = 0;
      while (d < 120 && h(x + ux * (edge + d), z + uz * (edge + d)) > 0) d++;
      strip.push(d);
      // The pier's back is `side`'s own way out (`awayDir`): turned so that is straight out to sea.
      const angle = Math.atan2(-ux, uz);
      const ok = [0, 4, 8, 12].some((back) => {
        const c = { x: x + ux * (edge - 1 - back), z: z + uz * (edge - 1 - back) };
        let lo = Infinity;
        let hi = -Infinity;
        for (const u of [-1, 0, 1])
          for (const v of [-1, 0]) {
            const y = h(
              c.x + (u * def.w * -uz) / 2 + (v * def.d * ux) / 2,
              c.z + (u * def.w * ux) / 2 + (v * def.d * uz) / 2,
            );
            lo = Math.min(lo, y);
            hi = Math.max(hi, y);
          }
        if (lo < SHORE_HEIGHT || hi - lo > GRADING.padMax * 2) return false;
        return ([1, -1] as const).some((side) => {
          const site = { ...c, angle, side, def: def.id };
          const b = pierBerth(h, site);
          return !!b && (b.landing.x - c.x) * ux + (b.landing.z - c.z) * uz > 0;
        });
      });
      if (ok) fits++;
    }
  return { strip, fits, spots: strip.length };
}

const strips: number[] = [];
const fit: number[] = [];
const rows = Math.ceil(seeds / per);
const W = per * (px + 6);
const H = rows * (px + 6);
const img = new Uint8Array(W * H * 3).fill(24);
const wide = flag('wide');
let made = 0;
const sums = { land: 0, flat: 0, start: 0, wood: 0, oil: 0, ore: 0 };
let least = { land: 1, start: Infinity };
let troubled = 0;
for (let k = 0; k < seeds; k++) {
  const seed = `${prefix}${k}`;
  const at = performance.now();
  const t = new Terrain(seed, preset);
  made += performance.now() - at;
  const f = look(t);
  if (flag('roads')) f.bad.push(...roads(seed));
  if (f.bad.length) troubled++;
  if (flag('shore')) {
    const o = shoreOf(t);
    strips.push(...o.strip);
    fit.push(o.fits / Math.max(1, o.spots));
  }
  sums.land += f.land;
  sums.flat += f.flat;
  sums.start += f.start;
  sums.wood += f.wood;
  sums.oil += f.oil;
  sums.ore += f.ore;
  least = { land: Math.min(least.land, f.land), start: Math.min(least.start, f.start) };
  if (seeds <= 60 || f.bad.length)
    console.log(
      `${seed}: land ${(f.land * 100).toFixed(0)}% flat ${(f.flat * 100).toFixed(0)}% start ${f.start.toFixed(0)} ha peak ${f.peak.toFixed(0)} m woods ${(f.wood * 100).toFixed(0)}% water ${f.gw.toFixed(2)} at best, open water ${Math.round(f.river)} m off, oil ${(f.oil * 100).toFixed(0)}% ore ${(f.ore * 100).toFixed(0)}% pieces ${f.isles}${f.bad.length ? `  !! ${f.bad.join('; ')}` : ''}`,
    );
  if (!sheet) continue;
  const ox = (k % per) * (px + 6) + 3;
  const oy = Math.floor(k / per) * (px + 6) + 3;
  const span = wide ? MAP_SIZE + 5000 : MAP_SIZE;
  const from = wide ? -2500 : 0;
  for (let y = 0; y < px; y++)
    for (let x = 0; x < px; x++) {
      const wx = from + ((x + 0.5) / px) * span;
      const wz = from + ((y + 0.5) / px) * span;
      const e = (span / px) * 1.2;
      const at = (a: number, b: number) =>
        wide
          ? t.gen.height(a, b)
          : t.heights[
              Math.round(Math.min(MAP_SIZE, Math.max(0, b)) / HEIGHT_STEP) * HEIGHT_RES +
                Math.round(Math.min(MAP_SIZE, Math.max(0, a)) / HEIGHT_STEP)
            ]!;
      const h = at(wx, wz);
      const s = (at(wx - e, wz - e) - at(wx + e, wz + e)) / (2 * e);
      const inside = wx >= 0 && wz >= 0 && wx < MAP_SIZE && wz < MAP_SIZE;
      const trees = inside
        ? t.initialTrees[Math.floor(wz / GRID_CELL) * GRID_RES + Math.floor(wx / GRID_CELL)]! / 255
        : 0;
      const c = colour(h, trees);
      const lit = h < SHORE_HEIGHT ? 1 : Math.min(1.35, Math.max(0.45, 1 - s * (wide ? 1.4 : 2)));
      const dim = wide && !inside ? 0.86 : 1;
      const o = ((oy + y) * W + ox + x) * 3;
      for (let q = 0; q < 3; q++) img[o + q] = Math.min(255, c[q]! * lit * dim);
    }
}
const mean = (v: number) => v / seeds;
console.log(
  `${preset}: ${seeds} seeds, ${troubled} with trouble; land ${(mean(sums.land) * 100).toFixed(1)}% (least ${(least.land * 100).toFixed(0)}%), flat ${(mean(sums.flat) * 100).toFixed(1)}%, start ${mean(sums.start).toFixed(0)} ha (least ${least.start.toFixed(0)}), woods ${(mean(sums.wood) * 100).toFixed(1)}%, oil ${(mean(sums.oil) * 100).toFixed(1)}%, ore ${(mean(sums.ore) * 100).toFixed(1)}%; ${mean(made).toFixed(1)} ms a map`,
);
if (fit.length) {
  strips.sort((a, b) => a - b);
  fit.sort((a, b) => a - b);
  const pct = (list: number[], q: number) => list[Math.min(list.length - 1, Math.floor(list.length * q))]!;
  console.log(
    `shore: a pier fits on ${(pct(fit, 0.5) * 100).toFixed(0)}% of it (${(fit[0]! * 100).toFixed(0)} to ${(fit[fit.length - 1]! * 100).toFixed(0)}%); dry-looking sand that counts as water: ${pct(strips, 0.5)} m wide at the middle, ${pct(strips, 0.9)} m at nine in ten, ${pct(strips, 0.99)} m at 99 in 100, ${strips[strips.length - 1]} m at most`,
  );
}
if (sheet) writeFileSync(sheet, png(W, H, img));

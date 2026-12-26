// Dev (theme park): every sound of a seat on the park's rides rendered and measured, beside a few of the street's.
// Usage: node scripts/dev/park/seataudio.mjs [--wav <folder>]
import { chromium } from '@playwright/test';
import { build } from 'esbuild';
import { mkdirSync, writeFileSync } from 'node:fs';

const wav = process.argv.includes('--wav') && process.argv[process.argv.indexOf('--wav') + 1];
const { outputFiles } = await build({
  stdin: {
    contents: `import * as c from './src/audio/streetCheck'; import { Kit } from './src/audio/streetKit'; import { SEAT_SOUNDS, SeatSounds, pipe } from './src/audio/seatSounds'; import { FAIR_LONG, FAIR_NOTES, SAD_NOTES } from './src/audio/fairTune'; window.S = { ...c, Kit, SEAT_SOUNDS, SeatSounds, pipe, FAIR_LONG, FAIR_NOTES, SAD_NOTES };`,
    resolveDir: process.cwd(),
    loader: 'ts',
  },
  bundle: true,
  write: false,
  format: 'iife',
  target: 'es2022',
});
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('page error:', e.message));
  await page.goto('about:blank');
  await page.addScriptTag({ content: outputFiles[0].text });
  const rows = await page.evaluate(async () => {
    const { S } = window;
    const rate = S.CHECK_RATE;
    const rows = [];
    const add = (name, buffer) => {
      const l = buffer.getChannelData(0);
      const pcm = Array.from({ length: l.length }, (_, i) => Math.round(Math.max(-1, Math.min(1, l[i])) * 32767)); // prettier-ignore
      rows.push({ ...S.measureStreet('once', name, buffer, 0), pcm });
    };
    for (const n of ['wave', 'hornCar', 'carShut', 'stepStone', 'camera'])
      add(`(street) ${n}`, (await S.renderOnce(n)).buffer);
    for (const [name, make] of Object.entries(S.SEAT_SOUNDS))
      for (const how of [
        'cheer',
        'clop',
        'snort',
        'crunch',
        'whinny',
        'pop',
        'froth',
        'sneeze',
        'pad',
        'boo',
        'cuckoo',
        'teeth',
        'slurp',
        'snore',
        'yell',
        'miaow',
        'bop',
        'suds',
        'squelch',
        'flump',
      ].includes(name)
        ? [0.2, 1]
        : [0]) {
        const ctx = new OfflineAudioContext(2, rate * 4, rate);
        make(new S.Kit(ctx, ctx.destination, 0.005, S.dice(3), 1, how));
        add(how ? `${name} ${how}` : name, await ctx.startRendering());
      }
    {
      const ctx = new OfflineAudioContext(2, rate * Math.ceil(S.FAIR_LONG + 1), rate);
      const k = new S.Kit(ctx, ctx.destination, 0.005, S.dice(3));
      for (const n of S.FAIR_NOTES) S.pipe(k, n.at, n, 1);
      add('the organ', await ctx.startRendering());
    }
    {
      const ctx = new OfflineAudioContext(2, rate * Math.ceil(S.FAIR_LONG / 0.84 + 1), rate);
      const k = new S.Kit(ctx, ctx.destination, 0.005, S.dice(3));
      for (const n of S.SAD_NOTES) S.pipe(k, n.at / 0.84, n, 0.8);
      add('the sad organ', await ctx.startRendering());
    }
    for (const high of [0, 1]) {
      const ctx = new OfflineAudioContext(2, rate * 3, rate);
      const s = new S.SeatSounds(() => ({ ctx, out: ctx.destination }));
      s.air(high);
      add(`wind, ${high ? 'at the top' : 'on the ground'}`, await ctx.startRendering());
    }
    for (const v of [3, 12, 22]) {
      const ctx = new OfflineAudioContext(2, rate * 3, rate);
      const s = new S.SeatSounds(() => ({ ctx, out: ctx.destination }));
      s.speed(v);
      add(`wheels and wind ${v} m/s`, await ctx.startRendering());
    }
    return rows;
  });
  const f = (v, n = 1) => v.toFixed(n).padStart(7);
  console.log('                        peak   loud  phone  sharp');
  for (const r of rows) {
    console.log(r.name.padEnd(22), f(r.peak, 2), f(r.loud), f(r.phone), f(r.sharp, 2), r.finite ? '' : 'NOT FINITE'); // prettier-ignore
    if (!wav) continue;
    mkdirSync(wav, { recursive: true });
    const pcm = Buffer.from(Int16Array.from(r.pcm).buffer);
    const h = Buffer.alloc(44);
    h.write('RIFF', 0);
    h.writeUInt32LE(36 + pcm.length, 4);
    h.write('WAVEfmt ', 8);
    h.writeUInt32LE(16, 16);
    h.writeUInt16LE(1, 20);
    h.writeUInt16LE(1, 22);
    h.writeUInt32LE(44100, 24);
    h.writeUInt32LE(88200, 28);
    h.writeUInt16LE(2, 32);
    h.writeUInt16LE(16, 34);
    h.write('data', 36);
    h.writeUInt32LE(pcm.length, 40);
    writeFileSync(`${wav}/${r.name.replace(/[^a-z0-9]+/gi, '-')}.wav`, Buffer.concat([h, pcm]));
  }
} finally {
  await browser.close();
}

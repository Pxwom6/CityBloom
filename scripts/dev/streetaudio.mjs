// The street's sounds (src/audio/street*.ts), rendered and measured in a browser without opening the game: a table of
// peak, loudness, loudness through a phone's speaker, and cost; and what to add to each `trim` for it to be as loud as
// `AIMS` says it should be. Usage: node scripts/dev/streetaudio.mjs [--webkit] [--only name,name] [--wav dir] [--json f]
import { mkdirSync, writeFileSync } from 'node:fs';
import { build } from 'esbuild';
import { chromium, webkit } from 'playwright';

const flag = (name) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const only = flag('only')?.split(',');
const wavs = flag('wav');

/** How loud each should be (its loudest fifth of a second, dB): the player's own feet under everything, horns on top. */
export const AIMS = [
  [/^step/, -33],
  [/^(jump|land|liftDoors|door|carOpen|parcel)/, -29],
  [/^(carShut|carDrop|bump|airBrakes|brakes|shopBell|liftDing|coins|hup|bikeBell)$/, -27],
  [/^horn(Bus|Fire|Boat)$/, -22],
  [/^(horn|schoolBell|stationChime|hail|wave|whee|countTick)/, -24],
  [/^(countGo|wellDone|neverMind)$/, -22],
  [/^(lion|elephant|monkey|seal|penguin|parrot|bear|zebra|goat|duck)$/, -23],
  [/^engine/, -26],
  [/^(passing|skid|hose|coasterClimb)$/, -27],
  [/^(siren)$/, -28],
  [/^(coasterRush|carousel)$/, -24],
  [/^(birds|crickets|wind|water|fire|office)$/, -34],
  [/./, -31],
];
const aim = (name) => AIMS.find(([re]) => re.test(name))[1];

const { outputFiles } = await build({
  stdin: {
    contents: `import * as c from './src/audio/streetCheck'; import { ONCE } from './src/audio/streetOnce'; import { LOOPS } from './src/audio/streetLoops'; import { AROUND } from './src/audio/streetAmbience'; window.S = { ...c, ONCE, LOOPS, AROUND };`,
    resolveDir: process.cwd(),
    loader: 'ts',
  },
  bundle: true,
  write: false,
  format: 'iife',
  target: 'es2022',
});
const browser = await (process.argv.includes('--webkit') ? webkit : chromium).launch();
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('page error:', e.message));
  await page.goto('about:blank');
  await page.addScriptTag({ content: outputFiles[0].text });
  const rows = await page.evaluate(
    async ({ only, wavs }) => {
      const S = window.S;
      const rows = [];
      const say = async (kind, name, make) => {
        if (only && !only.includes(name)) return;
        const { buffer, took, most, sounds } = await make();
        const row = S.measureStreet(kind, name, buffer, took / buffer.duration);
        row.most = most;
        row.played = sounds?.played;
        row.trim = (S.ONCE[name] ?? S.LOOPS[name] ?? S.AROUND[name])?.trim;
        if (wavs) {
          const [l, r] = [buffer.getChannelData(0), buffer.getChannelData(1)];
          const pcm = new Int16Array(l.length * 2);
          for (let i = 0; i < l.length; i++) {
            pcm[i * 2] = Math.max(-1, Math.min(1, l[i])) * 32767;
            pcm[i * 2 + 1] = Math.max(-1, Math.min(1, r[i])) * 32767;
          }
          const bytes = new Uint8Array(pcm.buffer);
          let s = '';
          for (let i = 0; i < bytes.length; i += 8192)
            s += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
          row.wav = btoa(s);
        }
        rows.push(row);
      };
      for (const n of Object.keys(S.ONCE)) await say('once', n, () => S.renderOnce(n));
      for (const n of Object.keys(S.LOOPS)) await say('loop', n, () => S.renderLoop(n));
      for (const n of Object.keys(S.AROUND)) await say('around', n, () => S.renderAround(n));
      await say('all', 'busiest', () => S.renderBusiest());
      return rows;
    },
    { only, wavs: !!wavs },
  );
  if (wavs) mkdirSync(wavs, { recursive: true });
  const f = (v, n = 1, w = 6) => v.toFixed(n).padStart(w);
  console.log('                 sound     s   peak   loud  phone sharp click cost%   trim should be');
  for (const r of rows) {
    if (r.wav) {
      const pcm = Buffer.from(r.wav, 'base64');
      const h = Buffer.alloc(44);
      h.write('RIFF', 0);
      h.writeUInt32LE(36 + pcm.length, 4);
      h.write('WAVEfmt ', 8);
      h.writeUInt32LE(16, 16);
      h.writeUInt16LE(1, 20);
      h.writeUInt16LE(2, 22);
      h.writeUInt32LE(44100, 24);
      h.writeUInt32LE(44100 * 4, 28);
      h.writeUInt16LE(4, 32);
      h.writeUInt16LE(16, 34);
      h.write('data', 36);
      h.writeUInt32LE(pcm.length, 40);
      writeFileSync(`${wavs}/${r.kind}-${r.name}.wav`, Buffer.concat([h, pcm]));
      delete r.wav;
    }
    const want = r.kind === 'all' ? null : (r.trim ?? 0) + aim(r.name) - Math.max(r.loud, r.phone + 2);
    r.should = want;
    console.log(
      `${r.name.padStart(22)} ${f(r.seconds, 1, 5)} ${f(r.peak, 3)} ${f(r.loud)} ${f(r.phone)} ${f(r.sharp, 2, 5)} ${f(r.click, 3, 5)} ${f(r.cost * 100, 2, 5)} ${want === null ? '' : f(want, 1, 6)}${r.finite ? '' : '  NOT FINITE'}${r.most ? `  ${r.most.voices} voices ${r.most.beds} beds` : ''}`,
    );
  }
  if (flag('json')) writeFileSync(flag('json'), JSON.stringify(rows, null, 1));
} finally {
  await browser.close();
}

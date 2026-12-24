// The street's sounds (src/audio/street*.ts), rendered and measured in a browser without opening the game: a table of
// peak, loudness, loudness through a phone's speaker, and cost; and what each one's `TRIM`
// (src/audio/streetLevels.ts) should be for it to be as loud as `AIMS` says. Usage: node scripts/dev/streetaudio.mjs [--webkit] [--only name,name] [--wav dir] [--json f]
//   [--sheet out.png] (a picture of each: time across, 60 Hz to 12 kHz upwards) [--set] (write the trims into the file)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { build } from 'esbuild';
import { chromium, webkit } from 'playwright';

const flag = (name) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const only = flag('only')?.split(',');
const wavs = flag('wav');
const sheet = flag('sheet');

/** How loud each should be (its loudest fifth of a second, dB): the player's own feet under everything, horns on top. */
const AIMS = [
  [/^step/, -36],
  [/^(jump|land|liftDoors|door|carOpen|parcel)/, -32],
  [/^(carShut|carDrop|bump|airBrakes|brakes|shopBell|liftDing|coins|hup|bikeBell)$/, -30],
  [/^horn(Bus|Fire|Boat)$/, -25],
  [/^(horn|schoolBell|stationChime|hail|wave|whee|countTick)/, -27],
  [/^(countGo|wellDone|neverMind)$/, -25],
  [/^(lion|elephant|monkey|seal|penguin|parrot|bear|zebra|goat|duck)$/, -26],
  [/^engine/, -29],
  [/^(passing|skid|hose|coasterClimb|siren)$/, -31],
  [/^(coasterRush|carousel)$/, -27],
  [/^(birds|crickets|wind|water|fire|office)$/, -37],
  [/./, -34],
];
const aim = (name) => AIMS.find(([re]) => re.test(name))[1];

/** Runs in the page: how loud each note is, moment by moment, as a small picture. */
function picture(name, buffer) {
  const [W, H, N] = [300, 150, 2048];
  const x = buffer.getChannelData(0).map((v, i) => (v + buffer.getChannelData(1)[i]) / 2);
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H + 34;
  const g = c.getContext('2d');
  g.fillStyle = '#10141c';
  g.fillRect(0, 0, W, H + 34);
  const img = g.createImageData(W, H);
  const re = new Float32Array(N);
  const im = new Float32Array(N);
  const rows = [...Array(H)].map((_, y) => ((60 * Math.pow(200, 1 - y / H)) / 44100) * N);
  let top = 1e-9;
  const cols = [];
  for (let px = 0; px < W; px++) {
    const at = Math.floor((px / W) * x.length) - N / 2;
    for (let i = 0; i < N; i++) {
      re[i] = (x[at + i] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
      im[i] = 0;
    }
    for (let i = 1, j = 0; i < N; i++) {
      let bit = N >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) [re[i], re[j]] = [re[j], re[i]];
    }
    for (let len = 2; len <= N; len <<= 1)
      for (let i = 0; i < N; i += len)
        for (let k = 0; k < len / 2; k++) {
          const a = (-2 * Math.PI * k) / len;
          const [u, v] = [i + k, i + k + len / 2];
          const tr = re[v] * Math.cos(a) - im[v] * Math.sin(a);
          const ti = re[v] * Math.sin(a) + im[v] * Math.cos(a);
          [re[v], im[v], re[u], im[u]] = [re[u] - tr, im[u] - ti, re[u] + tr, im[u] + ti];
        }
    const col = rows.map((f) => Math.hypot(re[Math.round(f)], im[Math.round(f)]));
    top = Math.max(top, ...col);
    cols.push(col);
  }
  cols.forEach((col, px) =>
    col.forEach((v, y) => {
      const k = Math.max(0, 1 + (20 * Math.log10(v / top + 1e-9)) / 60);
      const i = (y * W + px) * 4;
      img.data[i] = 255 * Math.min(1, k * 1.7);
      img.data[i + 1] = 235 * Math.max(0, k * 1.6 - 0.45);
      img.data[i + 2] = 90 + 120 * k * (1 - k) * 2;
      img.data[i + 3] = 255 * Math.min(1, 0.12 + k);
    }),
  );
  g.putImageData(img, 0, 0);
  g.strokeStyle = 'rgba(255,255,255,.25)';
  for (const f of [350, 1000, 4000]) {
    const y = H * (1 - Math.log(f / 60) / Math.log(200));
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(W, y);
    g.stroke();
  }
  g.strokeStyle = '#7fd6a8';
  g.beginPath();
  const peak = x.reduce((m, v) => Math.max(m, Math.abs(v)), 1e-6);
  for (let px = 0; px < W; px++) {
    let m = 0;
    for (let i = Math.floor((px / W) * x.length); i < ((px + 1) / W) * x.length; i++)
      m = Math.max(m, Math.abs(x[i]));
    g.moveTo(px + 0.5, H + 17 + (m / peak) * 15);
    g.lineTo(px + 0.5, H + 17 - (m / peak) * 15);
  }
  g.stroke();
  g.fillStyle = '#fff';
  g.font = '13px sans-serif';
  g.fillText(`${name}  ${buffer.duration.toFixed(1)} s`, 6, 15);
  return c;
}

const { outputFiles } = await build({
  stdin: {
    contents: `import * as c from './src/audio/streetCheck'; import { ONCE } from './src/audio/streetOnce'; import { LOOPS } from './src/audio/streetLoops'; import { AROUND } from './src/audio/streetAmbience'; import { TRIM } from './src/audio/streetLevels'; window.S = { ...c, ONCE, LOOPS, AROUND, TRIM };`,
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
  const page = await browser.newPage({ viewport: { width: 1560, height: 900 } });
  page.on('pageerror', (e) => console.log('page error:', e.message));
  await page.goto('about:blank');
  await page.addScriptTag({ content: outputFiles[0].text });
  await page.addScriptTag({ content: picture.toString() });
  const rows = await page.evaluate(
    async ({ only, wavs, sheet }) => {
      const S = window.S;
      const rows = [];
      const say = async (kind, name, make) => {
        if (only && !only.includes(name)) return;
        const { buffer, took, most, sounds, page } = await make();
        const row = S.measureStreet(kind, name, buffer, took / buffer.duration);
        row.most = most;
        row.page = page;
        row.played = sounds?.played;
        row.trim = S.TRIM[name];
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
        if (sheet) document.body.append(window.picture(name, buffer));
        rows.push(row);
      };
      document.body.style.cssText = 'margin:6px;display:flex;flex-wrap:wrap;gap:6px;background:#2a3040';
      for (const n of Object.keys(S.ONCE)) await say('once', n, () => S.renderOnce(n));
      for (const n of Object.keys(S.LOOPS)) await say('loop', n, () => S.renderLoop(n));
      for (const n of Object.keys(S.AROUND)) await say('around', n, () => S.renderAround(n));
      await say('all', 'busiest', () => S.renderBusiest());
      return rows;
    },
    { only, wavs: !!wavs, sheet: !!sheet },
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
      `${r.name.padStart(22)} ${f(r.seconds, 1, 5)} ${f(r.peak, 3)} ${f(r.loud)} ${f(r.phone)} ${f(r.sharp, 2, 5)} ${f(r.click, 3, 5)} ${f(r.cost * 100, 2, 5)} ${want === null ? '' : f(want, 1, 6)}${r.finite ? '' : '  NOT FINITE'}${r.most ? `  ${r.most.voices} voices ${r.most.beds} beds, page ${r.page.mean.toFixed(2)} ms, at worst ${r.page.worst.toFixed(1)}` : ''}`,
    );
  }
  if (sheet) await page.screenshot({ path: sheet, fullPage: true });
  if (process.argv.includes('--set')) {
    const path = 'src/audio/streetLevels.ts';
    let text = readFileSync(path, 'utf8');
    for (const r of rows)
      if (r.should !== null)
        text = text.replace(new RegExp(`(\\n  ${r.name}: )-?[\\d.]+`), `$1${r.should.toFixed(1)}`);
    writeFileSync(path, text);
  }
  if (flag('json')) writeFileSync(flag('json'), JSON.stringify(rows, null, 1));
} finally {
  await browser.close();
}

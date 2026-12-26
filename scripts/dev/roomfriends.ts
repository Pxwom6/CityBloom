// What friends in one room cost a phone (docs/plans/mates-inside.md): a page at the phone's quality, sideways, in a room
// alone, and with friends who aren't there (visitors of its region, made up here) walking about in it, then dancing.
// Prints per run what the page has to do a frame at 60 a second (all of it, the processor slowed), its drawing's worst
// twentieth, how long this Mac's graphics take over a frame (it is waited for: the best quarter), draw calls, triangles, the memory of its scripts and of the graphics card's buffers and pictures, and how
// much is sent there a second.
// Usage: VITE_RELAY_URL=ws://127.0.0.1:8990 npx vite build --mode test --outDir dist-mates-inside
//   npx tsx scripts/dev/roomfriends.ts [--friends 0,2,4,7,0] [--def C,R0] [--seconds 8] [--throttle 4] [--hour 13] [--out dir]
//   [--dist dist-mates-inside] [--port 4490] [--relay 8990] [--profile] [--trace (what of it is
//   scripts, styles, layout and painting)] [--css "rule|rule" (each run again with this)]
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium, devices, type Page } from 'playwright';
import { WebSocket } from 'ws';
import { PROTOCOL_VERSION } from '../../relay/protocol';
import { DOINGS } from '../../relay/street';
import { listOf, PLAIN, surprise } from '../../src/look/look';
// @ts-expect-error (a plain script)
import { clickMain } from './menu.mjs';

declare global {
  interface Window {
    bench: { work: number[]; every: number[]; bytes: number; sent: number; finish: boolean; waits: number[] };
  }
}

const flag = (name: string, d: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1]! : d;
};
const [PORT, RELAY] = [Number(flag('port', '4490')), Number(flag('relay', '8990'))];
const seconds = Number(flag('seconds', '8'));
const out = flag('out', '');
if (out) mkdirSync(out, { recursive: true });

const vite = ['vite', 'preview', '--outDir', flag('dist', 'dist-mates-inside'), '--host', '127.0.0.1'];
const kids = [
  [...vite, '--port', `${PORT}`, '--strictPort'],
  ['tsx', 'relay/local.ts', `${RELAY}`],
].map((args) => spawn('npx', args, { stdio: 'ignore', detached: true }));
process.on('exit', () => {
  for (const k of kids)
    try {
      process.kill(-k.pid!);
    } catch {
      /* gone */
    }
});
for (const url of [`http://127.0.0.1:${PORT}/`, `http://127.0.0.1:${RELAY}/health`])
  for (let k = 0; k < 80 && !(await fetch(url).catch(() => null)); k++)
    await new Promise((r) => setTimeout(r, 300));

/** Somebody who walks round and round in a room, or dances on the spot. */
class Bot {
  static roll = 12345;
  private readonly ws: WebSocket;
  private readonly look = listOf(
    surprise(PLAIN, () => (Bot.roll = (Bot.roll * 16807) % 2147483647) / 2147483647),
  );
  private timer: ReturnType<typeof setInterval> | undefined;
  constructor(code: string, city: number, nth: number, room: { id: number; w: number; d: number }) {
    this.ws = new WebSocket(`ws://127.0.0.1:${RELAY}/region/${code}`);
    const say = (m: object) => this.ws.readyState === 1 && this.ws.send(JSON.stringify(m));
    const t0 = performance.now();
    let told = false;
    this.ws.on('open', () =>
      say({
        ...{ t: 'rhello', v: PROTOCOL_VERSION, mayor: `Bot ${nth}`, color: nth % 8, city: '', visitor: true },
      }),
    );
    this.ws.on('message', (raw) => {
      const m = JSON.parse(String(raw)) as { t: string; you?: number };
      if (m.t === 'rwelcome') say({ t: 'stin', city });
      if (m.t !== 'stwho' || !m.you || this.timer) return;
      this.timer = setInterval(() => {
        const t = performance.now() - t0;
        const a = t / 1700 + nth * 0.9;
        const [rx, rz] = [room.w * 0.28, room.d * 0.24];
        const cm = (v: number) => Math.round(v * 100);
        const dance = Bot.dance;
        const [x, z] = dance
          ? [Math.cos(nth * 0.9) * rx, Math.sin(nth * 0.9) * rz]
          : [Math.cos(a) * rx, Math.sin(a) * rz];
        const heading = Math.round(Math.atan2(Math.cos(a) * rz, -Math.sin(a) * rx) * 1000);
        const v = Math.hypot(rx * Math.sin(a), rz * Math.cos(a)) / 1.7;
        const doing = DOINGS.indexOf(dance ? 'dance' : 'walk');
        const now = Math.round(t);
        say({
          ...{ t: 'st', s: [now, 0, 0, 0, 0, 0, DOINGS.indexOf('inside')] },
          r: [0, room.id, 0, cm(x), 0, cm(z), heading, dance ? 0 : cm(v), doing],
          ...(told ? {} : { w: { cap: '#2f7de1', car: null, l: this.look } }),
        });
        told = true;
      }, 240);
    });
  }
  static dance = false;
  leave() {
    clearInterval(this.timer);
    this.ws.close();
  }
}

const browser = await chromium.launch({
  args: ['--use-angle=metal'],
});
const { defaultBrowserType: _b, viewport: _v, ...iphone } = devices['iPhone 13']!;
const size = { width: 844, height: 390 };
const ctx = await browser.newContext({ ...iphone, viewport: size, screen: size });
// (What tsx puts round a function that has a name.)
await ctx.addInitScript('globalThis.__name = (f) => f');
await ctx.addInitScript(() => {
  localStorage.setItem('citybloom.player', JSON.stringify({ name: 'Ada', color: 0 }));
  localStorage.setItem('citybloom.insideTold', '1');
  localStorage.setItem(
    'citybloom.settings',
    JSON.stringify({
      ...{ tips: false, graphicsChecked: true, crashReports: false, reportsNotice: true, sound: false },
      ...{ music: false, quality: 'phone', shadows: false, drawDistance: 'near', fpsCap: 0 },
    }),
  );
  // Whatever is done in a frame, and what is sent to the graphics card and kept there.
  const b: Window['bench'] = (window.bench = {
    work: [],
    every: [],
    bytes: 0,
    sent: 0,
    finish: false,
    waits: [],
  });
  const raf = window.requestAnimationFrame.bind(window);
  let [frame, spent] = [0, 0];
  window.requestAnimationFrame = (f) =>
    raf((t) => {
      if (t !== frame) {
        if (frame) b.work.push(spent);
        if (frame) b.every.push(t - frame);
        [frame, spent] = [t, 0];
      }
      const from = performance.now();
      f(t);
      spent += performance.now() - from;
      const gl =
        b.finish &&
        (document.querySelector('.ins-canvas canvas') as HTMLCanvasElement | null)?.getContext('webgl2');
      if (gl) {
        const at = performance.now();
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
        b.waits.push(performance.now() - at);
      }
    });
  const gl = WebGL2RenderingContext.prototype;
  type Kept = WebGLBuffer | WebGLTexture;
  const sizes = new WeakMap<Kept, number>();
  const keep = (o: Kept | null, n: number) => {
    if (!o) return;
    b.bytes += n - (sizes.get(o) ?? 0);
    sizes.set(o, n);
  };
  const many = (d: unknown) => (typeof d === 'number' ? d : ((d as ArrayBufferView | null)?.byteLength ?? 0));
  const { bufferData, bufferSubData, texImage2D, texSubImage2D, deleteBuffer, deleteTexture } = gl;
  const held: Record<number, number> = {
    [gl.ARRAY_BUFFER]: gl.ARRAY_BUFFER_BINDING,
    [gl.ELEMENT_ARRAY_BUFFER]: gl.ELEMENT_ARRAY_BUFFER_BINDING,
  };
  gl.bufferData = function (this: WebGL2RenderingContext, ...a: unknown[]) {
    const n = many(a[1]);
    keep(this.getParameter(held[a[0] as number] ?? gl.UNIFORM_BUFFER_BINDING) as WebGLBuffer, n);
    if (typeof a[1] !== 'number') b.sent += n;
    return (bufferData as (...a: unknown[]) => void).apply(this, a);
  } as typeof bufferData;
  gl.bufferSubData = function (this: WebGL2RenderingContext, ...a: unknown[]) {
    b.sent += a.length > 4 ? (a[4] as number) * (a[2] as Float32Array).BYTES_PER_ELEMENT : many(a[2]);
    return (bufferSubData as (...a: unknown[]) => void).apply(this, a);
  } as typeof bufferSubData;
  gl.texImage2D = function (this: WebGL2RenderingContext, ...a: unknown[]) {
    if (a[0] === gl.TEXTURE_2D && a.length >= 9)
      keep(
        this.getParameter(gl.TEXTURE_BINDING_2D) as WebGLTexture,
        many(a[8]) || (a[3] as number) * (a[4] as number) * 4,
      );
    b.sent += many(a[8]);
    return (texImage2D as (...a: unknown[]) => void).apply(this, a);
  } as typeof texImage2D;
  gl.texSubImage2D = function (this: WebGL2RenderingContext, ...a: unknown[]) {
    b.sent += many(a[8]);
    return (texSubImage2D as (...a: unknown[]) => void).apply(this, a);
  } as typeof texSubImage2D;
  gl.deleteBuffer = function (this: WebGL2RenderingContext, o) {
    keep(o, 0);
    return deleteBuffer.call(this, o);
  };
  gl.deleteTexture = function (this: WebGL2RenderingContext, o) {
    keep(o, 0);
    return deleteTexture.call(this, o);
  };
});
const page: Page = await ctx.newPage();
page.on('pageerror', (e) => console.log('page error:', e.message));
const cdp = await ctx.newCDPSession(page);
await cdp.send('Performance.enable');

/** The costliest functions of a profile, by their own time (ms). */
type Profile = Awaited<ReturnType<typeof stopProfile>>;
const stopProfile = async () => (await cdp.send('Profiler.stop')).profile;
function costly(prof: Profile): string[] {
  const by = new Map(prof.nodes.map((n) => [n.id, n]));
  const self = new Map<string, number>();
  // (And with all they call: `~`.)
  const above = new Map<number, number>();
  for (const n of prof.nodes) for (const c of n.children ?? []) above.set(c, n.id);
  const named = (c?: { functionName: string; url: string; lineNumber: number }) =>
    `${c?.functionName || '(anonymous)'} ${c?.url.split('/').pop()?.split('-')[0] ?? ''}:${(c?.lineNumber ?? 0) + 1}`;
  const whole = new Map<string, number>();
  prof.samples?.forEach((id, i) => {
    const ms = (prof.timeDeltas?.[i + 1] ?? 0) / 1000;
    const seen = new Set<string>();
    for (let n: number | undefined = id; n !== undefined; n = above.get(n))
      seen.add(named(by.get(n)?.callFrame));
    for (const k of seen) whole.set(k, (whole.get(k) ?? 0) + ms);
    const c = by.get(id)?.callFrame;
    if (!c || ['(idle)', '(program)', '(root)'].includes(c.functionName)) return;
    self.set(named(c), (self.get(named(c)) ?? 0) + ms);
  });
  const top = (m: Map<string, number>, tag: string) =>
    [...m]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 60)
      .map(([k, ms]) => `    ${ms.toFixed(0).padStart(5)} ms ${tag} ${k}`);
  return [...top(self, ' '), ...top(whole, '~')];
}

/** What the page's own thread did, by kind and by its own time (ms a frame). */
interface Event {
  name: string;
  ph: string;
  ts: number;
  dur?: number;
  pid: number;
  tid: number;
  args?: { name?: string };
}
const tracer = process.argv.includes('--trace') ? await browser.newBrowserCDPSession() : null;
const events: Event[] = [];
tracer?.on('Tracing.dataCollected', (m) => void events.push(...(m.value as unknown as Event[])));
const categories = 'devtools.timeline,disabled-by-default-devtools.timeline,__metadata';
async function traced(frames: number): Promise<string> {
  const done = new Promise<void>((r) => tracer!.once('Tracing.tracingComplete', () => r()));
  await tracer!.send('Tracing.end');
  await done;
  const mains = events.filter((e) => e.name === 'thread_name' && e.args?.name === 'CrRendererMain');
  const by = new Map<string, number>();
  for (const { pid, tid } of mains) {
    const open: { name: string; end: number; own: number }[] = [];
    const shut = (until: number) => {
      while (open.length && open.at(-1)!.end <= until) {
        const e = open.pop()!;
        by.set(e.name, (by.get(e.name) ?? 0) + e.own / 1000);
      }
    };
    for (const e of events
      .filter((e) => e.pid === pid && e.tid === tid && e.ph === 'X' && e.dur)
      .sort((a, b) => a.ts - b.ts || b.dur! - a.dur!)) {
      shut(e.ts);
      if (open.length) open.at(-1)!.own -= e.dur!;
      open.push({ name: e.name, end: e.ts + e.dur!, own: e.dur! });
    }
    shut(Infinity);
  }
  events.length = 0;
  return [...by]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([k, ms]) => `${k} ${(ms / frames).toFixed(2)}`)
    .join(', ');
}

const pct = (l: number[], p: number) => [...l].sort((a, b) => a - b)[Math.floor(l.length * p)] ?? 0;
/**
 * The page left to itself for a while: what a frame of it takes. `finish`: after each, the graphics card is waited for.
 */
async function look(finish: boolean) {
  await page.evaluate(
    (finish) => Object.assign(window.bench, { work: [], every: [], waits: [], sent: 0, finish }),
    finish,
  );
  const busy = async () =>
    (await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'TaskDuration')!.value * 1000;
  const from = await busy();
  await page.waitForTimeout(seconds * 1000);
  const spent = (await busy()) - from;
  const b = await page.evaluate(() => ({ ...window.bench }));
  return { ...b, busy: spent / b.work.length };
}

try {
  await page.goto(`http://127.0.0.1:${PORT}/`);
  await clickMain(page, 'main-load', { timeout: 120_000 });
  await Promise.all([
    page.waitForURL(/\?load=/),
    page.getByTestId('import-file').setInputFiles(flag('city', 'Saves/Ashton.citybloom')),
  ]);
  await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
    timeout: 180_000,
  });
  await page.evaluate(
    async (h) => {
      const g = window.__game!;
      const now = ((await g.getState()).tick + 7 * 60) % 1440;
      await g.advance((h * 60 - now + 1440) % 1440 || 1);
    },
    Number(flag('hour', '13')),
  );
  await page.keyboard.press('Shift+N');
  await page.getByTestId('region-start').click();
  await page.waitForFunction(() => window.__game!.getRegion()?.state === 'in', null, { timeout: 120_000 });
  await page.keyboard.press('Shift+N');
  const { invite, slot } = (await page.evaluate(() => window.__game!.getRegion()))!;
  for (const def of flag('def', 'C,R0').split(',')) {
    const id = await page.evaluate(
      (def) => window.__game!.getBuildings().find((b) => b.def.startsWith(def) && b.state === 1)!.id,
      def,
    );
    await page.evaluate((id) => window.__game!.goInside({ building: id }, 0), id);
    await page.waitForFunction(() => (window.__game!.getInside()?.view.frames ?? 0) > 60);
    const room = (await page.evaluate(() => window.__game!.getInside()))!;
    console.log(`${def}: ${room.design} ${room.name}, ${room.people.length} townspeople`);
    let first: { work: number; card: number; heap: number; bytes: number } | null = null;
    let bots: Bot[] = [];
    for (const n of flag('friends', '0,2,4,7,0').split(',').map(Number)) {
      while (bots.length > n) bots.pop()!.leave();
      while (bots.length < n) bots.push(new Bot(invite!, slot, bots.length + 1, { id, w: 7, d: 6 }));
      for (const dance of n ? [false, true] : [false]) {
        Bot.dance = dance;
        await page.waitForFunction(
          ([n, dance]) => {
            const f = window.__game!.getInside()!.friends.filter((f) => f.state === 'in' && f.seen === 1);
            return f.length === n && f.every((f) => (f.doing === 'dance') === dance);
          },
          [n, dance] as const,
          { timeout: 60_000 },
        );
        await page.waitForTimeout(2500);
        const free = await look(true);
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(flag('throttle', '4')) });
        await page.waitForTimeout(500);
        const profile = process.argv.includes('--profile');
        if (profile) {
          await cdp.send('Profiler.enable');
          await cdp.send('Profiler.setSamplingInterval', { interval: 250 });
          await cdp.send('Profiler.start');
        }
        await tracer?.send('Tracing.start', { categories });
        const slow = await look(false);
        const kinds = tracer && (await traced(slow.work.length));
        const found = profile ? costly(await stopProfile()) : [];
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
        await cdp.send('HeapProfiler.collectGarbage');
        const { usedSize } = await cdp.send('Runtime.getHeapUsage');
        const { calls, tris } = await page.evaluate(() => window.__game!.getInside()!.view);
        const now = {
          ...{ work: slow.busy, card: pct(free.waits, 0.25) },
          ...{ heap: usedSize / 1e6, bytes: slow.bytes / 1e6 },
        };
        first ??= now;
        const more = (k: keyof typeof now) => `${now[k].toFixed(2)} (${(now[k] / first![k]).toFixed(2)}x)`;
        console.log(
          `${n} friends${dance ? ' dancing' : ''}: work ${more('work')} ms, drawing’s 95th ${pct(slow.work, 0.95).toFixed(1)}, ` +
            `card ${more('card')} ms, ${(1000 / pct(slow.every, 0.5)).toFixed(0)} a second, ${calls} calls, ${tris} triangles, heap ${more('heap')} MB, ` +
            `kept there ${more('bytes')} MB, sent ${(slow.sent / 1000 / seconds).toFixed(0)} KB/s`,
        );
        if (kinds) console.log(`    ${kinds}`);
        for (const css of flag('css', '').split('|').filter(Boolean)) {
          const tag = await page.addStyleTag({ content: css });
          await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(flag('throttle', '4')) });
          await page.waitForTimeout(500);
          const other = await look(false);
          await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
          await tag.evaluate((t) => (t as HTMLStyleElement).remove());
          console.log(`    with ${css}: work ${other.busy.toFixed(2)} ms`);
        }
        for (const l of found) console.log(l);
        if (out) await page.screenshot({ path: `${out}/${def}-${n}${dance ? '-dance' : ''}.png` });
      }
    }
    for (const b of bots) b.leave();
    bots = [];
    await page.evaluate(() => window.__game!.comeOut());
    await page.waitForTimeout(1200);
  }
} finally {
  await browser.close();
}
process.exit(0);

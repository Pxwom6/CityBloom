// What a page holds, for the phone probes (phoneprobe.mjs, lightfeet.mjs): what it has handed to the graphics chip,
// counted in the page as it is made and let go, and what its process takes of the machine.
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

/** Counts what the page hands the GPU: every buffer, texture and render buffer's bytes while it lives. */
export function gpuTracker() {
  const sizes = new Map();
  let total = 0;
  const set = (obj, key, bytes) => {
    if (!obj) return;
    let m = sizes.get(obj);
    if (!m) sizes.set(obj, (m = new Map()));
    total += bytes - (m.get(key) ?? 0);
    m.set(key, bytes);
  };
  const drop = (obj) => {
    const m = sizes.get(obj);
    if (!m) return;
    for (const v of m.values()) total -= v;
    sizes.delete(obj);
  };
  const BPP = new Map([
    [0x8058, 4], // RGBA8
    [0x8051, 3], // RGB8
    [0x881a, 8], // RGBA16F
    [0x8814, 16], // RGBA32F
    [0x8229, 1], // R8
    [0x822b, 2], // RG8
    [0x822d, 2], // R16F
    [0x822e, 4], // R32F
    [0x81a5, 2], // DEPTH16
    [0x81a6, 4], // DEPTH24
    [0x8cac, 4], // DEPTH32F
    [0x88f0, 4], // DEPTH24_STENCIL8
    [0x8c43, 4], // SRGB8_ALPHA8
    [0x8c3a, 4], // R11F_G11F_B10F
  ]);
  const bpp = (fmt, type) => BPP.get(fmt) ?? (type === 0x1406 ? 16 : type === 0x140b ? 8 : 4);
  for (const C of [WebGL2RenderingContext, WebGLRenderingContext]) {
    const P = C.prototype;
    const wrap = (name, fn) => {
      const orig = P[name];
      if (!orig) return;
      P[name] = function (...a) {
        const r = orig.apply(this, a);
        try {
          fn.call(this, a);
        } catch {
          /* counting only */
        }
        return r;
      };
    };
    const bound = (gl, target) => {
      const q = {
        0x8892: 0x8894, // ARRAY_BUFFER
        0x8893: 0x8895, // ELEMENT_ARRAY_BUFFER
        0x8a11: 0x8a28, // UNIFORM_BUFFER
        0x0de1: 0x8069, // TEXTURE_2D
        0x8c1a: 0x8c1d, // TEXTURE_2D_ARRAY
        0x806f: 0x806a, // TEXTURE_3D
        0x8513: 0x8514, // TEXTURE_CUBE_MAP
        0x8d41: 0x8ca7, // RENDERBUFFER
      }[target];
      if (q) return gl.getParameter(q);
      if (target >= 0x8515 && target <= 0x851a) return gl.getParameter(0x8514);
      return null;
    };
    wrap('bufferData', function (a) {
      const [target, src] = a;
      const n = typeof src === 'number' ? src : (src?.byteLength ?? 0);
      set(bound(this, target), 'b', n);
    });
    wrap('deleteBuffer', (a) => drop(a[0]));
    wrap('texImage2D', function (a) {
      const [target, level] = a;
      let w, h, fmt, type;
      if (a.length >= 8) [, , fmt, w, h, , , type] = a;
      else {
        const src = a[5];
        fmt = a[2];
        type = a[4];
        w = src?.width ?? src?.videoWidth ?? 0;
        h = src?.height ?? src?.videoHeight ?? 0;
      }
      set(bound(this, target), `${target}:${level}`, w * h * bpp(fmt, type));
    });
    wrap('texStorage2D', function (a) {
      const [target, levels, fmt, w, h] = a;
      const faces = target === 0x8513 ? 6 : 1;
      set(bound(this, target), 's', w * h * bpp(fmt) * faces * (levels > 1 ? 4 / 3 : 1));
    });
    wrap('texImage3D', function (a) {
      const [target, level, fmt, w, h, d, , , type] = a;
      set(bound(this, target), `${target}:${level}`, w * h * d * bpp(fmt, type));
    });
    wrap('texStorage3D', function (a) {
      const [target, levels, fmt, w, h, d] = a;
      set(bound(this, target), 's', w * h * d * bpp(fmt) * (levels > 1 ? 4 / 3 : 1));
    });
    wrap('deleteTexture', (a) => drop(a[0]));
    wrap('renderbufferStorage', function (a) {
      const [target, fmt, w, h] = a;
      set(bound(this, target), 'r', w * h * bpp(fmt));
    });
    wrap('renderbufferStorageMultisample', function (a) {
      const [target, samples, fmt, w, h] = a;
      set(bound(this, target), 'r', w * h * bpp(fmt) * Math.max(1, samples));
    });
    wrap('deleteRenderbuffer', (a) => drop(a[0]));
  }
  window.__gpuBytes = () => total;
  /** How many buffers, textures and render buffers there are: one more each time round is one never let go. */
  window.__gpuObjects = () => sizes.size;
}

/**
 * The renderer process's memory (MB): resident, and private (pages no other process shares: closest
 * to what a phone counts against a tab), from /proc's smaps_rollup or macOS's footprint; and the GPU process's resident
 * memory (where SwiftShader keeps what a phone's GPU would hold).
 */
export function processRss() {
  const rollup = (pid, rss) => {
    // (macOS has no /proc; `footprint` says there what a phone would count against the tab.)
    if (process.platform === 'darwin') {
      const m = execSync(`footprint ${pid}`, { encoding: 'utf8' }).match(
        /Footprint:\s*([\d.]+)\s*(KB|MB|GB)/,
      );
      return { rss, priv: m ? Number(m[1]) * { KB: 1, MB: 1024, GB: 1024 * 1024 }[m[2]] : 0 };
    }
    try {
      const t = readFileSync(`/proc/${pid}/smaps_rollup`, 'utf8');
      const kb = (k) => Number(t.match(new RegExp(`^${k}:\\s+(\\d+)`, 'm'))?.[1] ?? 0);
      return { rss: kb('Rss'), priv: kb('Private_Clean') + kb('Private_Dirty') };
    } catch {
      return { rss: 0, priv: 0 };
    }
  };
  try {
    // (This probe's own browser only: on a machine shared with others theirs may be bigger.)
    const rows = execSync('ps -axo pid,ppid,rss,args', { encoding: 'utf8', maxBuffer: 64e6 })
      .split('\n')
      .flatMap((r) => {
        const m = r.trim().match(/^(\d+)\s+(\d+)\s+(\d+)\s+(.*)$/);
        return m ? [{ pid: Number(m[1]), parent: Number(m[2]), kb: Number(m[3]), args: m[4] }] : [];
      });
    const parents = new Map(rows.map((r) => [r.pid, r.parent]));
    const mine = (pid) => {
      for (let p = pid; p > 1; p = parents.get(p) ?? 0) if (p === process.pid) return true;
      return false;
    };
    let renderer = { pid: 0, rss: 0 };
    let gpu = 0;
    for (const { pid, kb, args } of rows) {
      if (!/--type=(renderer|gpu-process)/.test(args) || !mine(pid)) continue;
      if (/--type=gpu-process/.test(args)) gpu = Math.max(gpu, kb);
      else if (kb > renderer.rss) renderer = { pid, rss: kb };
    }
    const r = rollup(renderer.pid, renderer.rss);
    return {
      renderer: Math.round(r.rss / 1024),
      private: Math.round(r.priv / 1024),
      gpu: Math.round(gpu / 1024),
    };
  } catch {
    return { renderer: 0, private: 0, gpu: 0 };
  }
}

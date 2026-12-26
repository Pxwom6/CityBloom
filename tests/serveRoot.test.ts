import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';

/** A port nobody has. */
const freePort = () =>
  new Promise<number>((done) => {
    const s = createServer().listen(0, '127.0.0.1', () => {
      const { port } = s.address() as AddressInfo;
      s.close(() => done(port));
    });
  });

/**
 * The browser tests' web server (December 2026): asked to serve a build from "/", it sent "/" to "/". Playwright, waiting
 * for the server, follows a redirect at once and for ever, and within half a minute the Mac had no port left.
 */
it.each(['/', '/CityBloom/'])(
  'a build served from %s is a page there, not a way round to itself',
  async (base) => {
    const dir = mkdtempSync(join(tmpdir(), 'serve-'));
    writeFileSync(join(dir, 'index.html'), 'the page');
    const port = await freePort();
    const server = spawn('node', ['e2e/serve.mjs', dir, String(port), base]);
    try {
      await new Promise((up) => server.stdout.once('data', up));
      const at = `http://127.0.0.1:${port}`;
      const home = await fetch(at + base, { redirect: 'manual' });
      expect(home.status).toBe(200);
      expect(await home.text()).toBe('the page');
      if (base !== '/') {
        const root = await fetch(`${at}/`, { redirect: 'manual' });
        expect([root.status, root.headers.get('location')]).toEqual([302, base]);
      }
    } finally {
      server.kill();
      rmSync(dir, { recursive: true, force: true });
    }
  },
);

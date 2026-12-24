import { spawn, type ChildProcess } from 'node:child_process';
import { createServer, connect, type AddressInfo } from 'node:net';
import { networkInterfaces } from 'node:os';
import { afterAll, beforeAll, expect, it } from 'vitest';

/** The browser tests' web server can be told to serve any folder, so only this computer may reach it. */
let server: ChildProcess;
let port = 0;

const freePort = () =>
  new Promise<number>((done) => {
    const s = createServer().listen(0, '127.0.0.1', () => {
      const p = (s.address() as AddressInfo).port;
      s.close(() => done(p));
    });
  });

const answers = (host: string) =>
  new Promise<boolean>((done) => {
    const s = connect({ host, port, timeout: 2000 });
    const end = (yes: boolean) => () => {
      s.destroy();
      done(yes);
    };
    s.on('connect', end(true)).on('error', end(false)).on('timeout', end(false));
  });

beforeAll(async () => {
  port = await freePort();
  server = spawn('node', ['e2e/serve.mjs', 'public', String(port), '/CityBloom/'], { stdio: 'pipe' });
  await new Promise((done) => server.stdout!.once('data', done));
});
afterAll(() => void server.kill());

it('answers this computer, and no address the rest of the network could use', async () => {
  expect(await answers('127.0.0.1')).toBe(true);
  const others = Object.values(networkInterfaces())
    .flat()
    .filter((a) => a && !a.internal && a.family === 'IPv4')
    .map((a) => a!.address);
  for (const host of others) expect(await answers(host), host).toBe(false);
});

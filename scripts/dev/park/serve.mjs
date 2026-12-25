// Dev (theme park): the game from Vite's dev server on a port, started unless one answers there already.
import { spawn } from 'node:child_process';

export async function serve(port) {
  const url = `http://127.0.0.1:${port}`;
  const up = () => fetch(`${url}/`).then((r) => r.ok, () => false); // prettier-ignore
  if (await up()) return { url, stop: () => {} };
  const server = spawn(
    'npx',
    [
      'vite',
      '--config',
      'scripts/dev/park/vite.config.ts',
      '--mode',
      'test',
      '--port',
      String(port),
      '--strictPort',
      '--host',
      '127.0.0.1',
    ],
    {
      stdio: 'ignore',
      detached: true,
    },
  );
  for (let i = 0; i < 120 && !(await up()); i++) await new Promise((r) => setTimeout(r, 500));
  return { url, stop: () => process.kill(-server.pid) };
}

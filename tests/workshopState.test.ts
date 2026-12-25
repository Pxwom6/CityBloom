import { describe, expect, it, vi } from 'vitest';
import type { CustomResult } from '../src/models/customCheck';

/** The check's worker, answering when the test says so. */
const asked: { bytes: Uint8Array; say: (r: { ok: boolean }) => void }[] = [];
vi.mock('../src/client/modelCheck', () => ({
  checkModelFile: (bytes: Uint8Array) =>
    new Promise((done) =>
      asked.push({
        bytes,
        say: ({ ok }) =>
          done({ result: { ok, problems: [], baked: null } as unknown as CustomResult, picture: null }),
      }),
    ),
  modelHash: async (bytes: Uint8Array) => `hash-${bytes[0]}`,
}));

const { WorkshopState } = await import('../src/client/workshopState');

describe('The Workshop, in a hurry', () => {
  it('isn’t left checking for good when something else is picked meanwhile', async () => {
    const w = new WorkshopState();
    const answer = w.checkFile(new Uint8Array([1]), 'one.glb');
    expect(w.checking).toBe(true);
    w.pick({ kind: 'landmark', size: 3 });
    expect(w.checking).toBe(false);
    asked.pop()!.say({ ok: true });
    expect(await answer).toBeNull();
    expect([w.checking, w.check]).toEqual([false, null]);
  });

  it('shows what the check said of the last file chosen, whichever answer comes first', async () => {
    const w = new WorkshopState();
    const one = w.checkFile(new Uint8Array([1]), 'one.glb');
    const two = w.checkFile(new Uint8Array([2]), 'two.glb');
    const [first, second] = asked.splice(0);
    second!.say({ ok: false });
    expect(await two).toMatchObject({ hash: 'hash-2', ok: false });
    first!.say({ ok: true });
    expect(await one).toBeNull();
    expect(w.file!.name).toBe('two.glb');
    expect(w.check).toMatchObject({ hash: 'hash-2', ok: false });
    expect(w.checking).toBe(false);
  });
});

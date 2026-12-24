import { afterAll, describe, expect, it, vi } from 'vitest';
import { challengeFor, challengeOptions } from '../../src/data/challenges';
import type { Command } from '../../src/sim/commands';
import type { MainToWorker, WorkerToMain } from '../../src/sim/protocol';
import { CHALLENGE_TOWN, RUN_VERSION, replayRun, type RunEntry } from '../../src/sim/runReplay';
import { Sim } from '../../src/sim/sim';
import { challengeScoreNow } from '../../src/sim/systems/scenario';

/**
 * Watching a weekly challenge run (M44) is checking it: at its end the page tells the board whether it came to
 * the city it claims. So what a watched run comes to is what a replay says of it, commands no player could give
 * included: such a run isn't played.
 */
const out: WorkerToMain[] = [];
const scope = {
  postMessage: (msg: WorkerToMain) => out.push(msg),
  onmessage: null as ((e: { data: MainToWorker }) => void) | null,
};
vi.useFakeTimers();
(globalThis as unknown as { self: unknown }).self = scope;
await import('../../src/sim/worker');
const send = (data: MainToWorker) => scope.onmessage!({ data });
afterAll(() => vi.useRealTimers());

const week = 46;
const def = challengeFor(week);

/** A run of these commands at its start, as it would be posted, and whether a replay and a watched one agree to it. */
function both(cmds: Command[]) {
  const sim = Sim.create(challengeOptions(def, CHALLENGE_TOWN));
  const entries: RunEntry[] = [];
  for (const cmd of cmds) if (sim.dispatch(cmd).ok) entries.push({ tick: 0, cmd });
  expect(entries.length).toBe(cmds.length);
  sim.settle();
  entries.push({ tick: 0, settle: true });
  while (sim.tick < 60) sim.step();
  const claims = { entries, end: sim.tick, hash: sim.runHash(), score: challengeScoreNow(sim) };
  out.length = 0;
  send({ type: 'init', options: challengeOptions(def, CHALLENGE_TOWN) });
  send({ type: 'watchRun', run: claims });
  send({ type: 'advance', id: 1, ticks: 200 });
  const said = out.filter((m) => m.type === 'runDone');
  expect(said).toHaveLength(1);
  return { replayed: replayRun({ v: RUN_VERSION, week, def, ...claims }).ok, watched: said[0]!.ok };
}

describe('a run from the board, watched', () => {
  it('is found right if a player could have played it, and only then', () => {
    const tax = { type: 'setTax', zone: 'R', wealth: 'all', rate: 0.1 } as unknown as Command;
    expect(both([tax])).toEqual({ replayed: true, watched: true });
    const cheat = { type: 'cheat', cheat: 'unlockAll' } as Command;
    expect(both([tax, cheat])).toEqual({ replayed: false, watched: false });
  });
});

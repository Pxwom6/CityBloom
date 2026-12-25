/**
 * Checking a weekly challenge run off the page's thread (M44): replay it from the challenge alone and
 * say whether it came to the hash and score it claims. Pure sim code, so every machine agrees.
 */
import { replayRun, type ChallengeRun, type ReplayResult } from '../sim/runReplay';

export interface RunCheckJob {
  id: number;
  run: ChallengeRun;
}

export type RunCheckReply = { id: number; result: ReplayResult } | { id: number; error: string };

self.onmessage = (e: MessageEvent<RunCheckJob>) => {
  const { id, run } = e.data;
  let reply: RunCheckReply;
  try {
    reply = { id, result: replayRun(run) };
  } catch (err) {
    const why = err instanceof Error ? err.message : String(err);
    // A run the game can't play through didn't replay. (A machine out of memory can't say either way.)
    reply = /memory|alloc/i.test(why)
      ? { id, error: why }
      : { id, result: { ok: false, hash: '', score: 0, tick: 0, why } };
  }
  (self as unknown as Worker).postMessage(reply);
};

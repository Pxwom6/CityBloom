import { afterEach, beforeEach, vi } from 'vitest';

/** What of a page a building from the builder needs to be made and kept: a worker, and somewhere to keep it. */

let answer: ((data: unknown) => void) | null = null;
let busy: Promise<void> = Promise.resolve();

/** The page's worker, made here: the real one's code, asked and answered in turn. */
export class WorkerHere {
  onmessage: ((e: MessageEvent) => void) | null = null;
  onerror: ((e: ErrorEvent) => void) | null = null;
  postMessage(m: unknown) {
    // (The one module's `onmessage` serves every worker of a test: one job at a time.)
    busy = busy.then(async () => {
      await import('../../src/client/designWorker');
      answer = (data) => this.onmessage?.({ data } as MessageEvent);
      (globalThis as unknown as { onmessage(e: { data: unknown }): void }).onmessage({ data: m });
    });
  }
  terminate() {
    this.onmessage = null;
  }
}

export function pageHere(): void {
  const store = new Map<string, string>();
  beforeEach(() => {
    store.clear();
    vi.stubGlobal('Worker', WorkerHere);
    vi.stubGlobal('postMessage', (data: unknown) => answer?.(data));
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    });
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
}

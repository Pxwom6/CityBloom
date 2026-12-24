import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppUpdates } from '../src/client/pwa';

/** A service worker's life as the page hears of it (`src/client/pwa.ts`). */
class Worker extends EventTarget {
  state = 'installing';
  go(state: string) {
    this.state = state;
    this.dispatchEvent(new Event('statechange'));
  }
}
class Registration extends EventTarget {
  installing: Worker | null = null;
  waiting: Worker | null = null;
  active: Worker | null = null;
  found(w: Worker) {
    this.installing = w;
    this.dispatchEvent(new Event('updatefound'));
  }
}
class Container extends EventTarget {
  controller: Worker | null = null;
  reg = new Registration();
  ready = new Promise<Registration>(() => {});
  register = () => Promise.resolve(this.reg);
  take(w: Worker) {
    this.controller = w;
    this.dispatchEvent(new Event('controllerchange'));
  }
}

async function page(before?: (sw: Container) => void) {
  const sw = new Container();
  before?.(sw);
  vi.stubGlobal('navigator', { serviceWorker: sw });
  vi.stubGlobal('document', new EventTarget());
  vi.stubGlobal('setInterval', () => 0);
  const updates = new AppUpdates(() => {});
  updates.start('sw.js', './');
  await Promise.resolve();
  await Promise.resolve();
  return { sw, updates };
}
afterEach(() => vi.unstubAllGlobals());

describe('a new version', () => {
  it('is not what a first visit gets, whatever order the browser tells it in', async () => {
    const first = new Worker();
    const usual = await page();
    usual.sw.reg.found(first);
    first.go('installed');
    usual.sw.reg.active = first;
    first.go('activating');
    usual.sw.take(first);
    first.go('activated');
    expect(usual.updates.waiting).toBe(false);

    // Safari, when the page is busy: it is in the worker's hands before it hears that there is one.
    const early = new Worker();
    const safari = await page();
    safari.sw.reg.found(early);
    safari.sw.controller = early;
    early.go('installed');
    safari.sw.reg.active = early;
    early.go('activating');
    safari.sw.take(early);
    early.go('activated');
    expect(safari.updates.waiting).toBe(false);
  });

  it('is told of once it is downloaded, or if it was already', async () => {
    const old = new Worker();
    const playing = (sw: Container) => (sw.controller = sw.reg.active = old);
    const { sw, updates } = await page(playing);
    const next = new Worker();
    sw.reg.found(next);
    expect(updates.waiting).toBe(false);
    next.go('installed');
    expect(updates.waiting).toBe(true);

    const later = await page((sw) => {
      playing(sw);
      sw.reg.waiting = new Worker();
    });
    expect(later.updates.waiting).toBe(true);
  });

  it('is told of when another tab has gone over to it', async () => {
    const old = new Worker();
    const { sw, updates } = await page((sw) => (sw.controller = sw.reg.active = old));
    sw.take(new Worker());
    expect(updates.waiting).toBe(true);
  });
});

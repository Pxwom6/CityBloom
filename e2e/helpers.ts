import {
  expect,
  test,
  type Browser,
  type BrowserContext,
  type BrowserContextOptions,
  type Locator,
  type Page,
} from '@playwright/test';

/** Contexts a multi-page spec opened itself, closed after each test by `closeContextsAfterEach`. */
const opened: BrowserContext[] = [];

/** A browser context of a spec's own (another player), closed after the test even if it fails. */
export async function newContext(browser: Browser, options: BrowserContextOptions): Promise<BrowserContext> {
  const ctx = await browser.newContext(options);
  opened.push(ctx);
  return ctx;
}

/**
 * Close every context `newContext` opened after each test, passed or failed: a failed spec's pages
 * left running slow the next spec into a timeout on a software renderer.
 */
export function closeContextsAfterEach(): void {
  test.afterEach(async () => {
    for (const c of opened.splice(0)) await c.close().catch(() => undefined);
  });
}

/** Collects console errors and unhandled rejections; call `check()` at the end of a test. */
export function watchErrors(page: Page): { errors: string[]; check: () => void } {
  const errors: string[] = [];
  // Where each page error was thrown, for the failure message.
  const stacks: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => {
    errors.push(`pageerror: ${e.message}`);
    stacks.push(e.stack ?? '');
  });
  return {
    errors,
    check: () => expect(errors, [...errors, ...stacks].join('\n')).toEqual([]),
  };
}

/**
 * Mark the first-launch graphics check as done, so a test that starts at the main menu keeps the
 * default (high) graphics for its screenshots; m15-publish tests the check itself.
 */
export async function skipGraphicsCheck(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const key = 'citybloom.settings';
    const s = JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, unknown>;
    localStorage.setItem(key, JSON.stringify({ ...s, graphicsChecked: true }));
  });
}

export async function openGame(page: Page, query = ''): Promise<void> {
  // Contextual tips are for new players; keep them out of these scripted towns and their screenshots
  // (m11-shell checks them). Merge, so other settings still persist across reloads.
  await page.addInitScript(() => {
    const key = 'citybloom.settings';
    const s = JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, unknown>;
    localStorage.setItem(key, JSON.stringify({ ...s, tips: false }));
  });
  await page.goto(`./?paused=1${query}`);
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 90_000 });
  await page.evaluate(() => window.__game!.waitFrames(2));
}

/**
 * Keep notices up while a test looks for them, or at where they stand. They go after 3.5 to 9 seconds, and a page drawn
 * in software on a busy machine can take longer than that to answer. (Those of undo and redo go after 1.8, and
 * the paper's after 14: a test of them says so with `least` and `most`.)
 */
export async function keepNotices(page: Page, least = 3500, most = 9000): Promise<void> {
  await page.addInitScript(
    ([least, most]) => {
      const later = window.setTimeout as (f: TimerHandler, ms?: number, ...a: unknown[]) => number;
      window.setTimeout = ((f: TimerHandler, ms = 0, ...a: unknown[]) =>
        later(f, ms >= least! && ms <= most! ? 600_000 : ms, ...a)) as typeof window.setTimeout;
    },
    [least, most],
  );
}

/**
 * Before a picture is kept: the loading screen has gone (it fades for half a second after the game is
 * ready), and the new city screen's lands are drawn on their cards (one at a time, once it is up).
 */
export async function settled(page: Page): Promise<void> {
  await page.locator('#boot').waitFor({ state: 'hidden' });
  const lands = page.locator('[data-testid^="preset-"]');
  if (await lands.count())
    await lands
      .last()
      .locator('img')
      .waitFor({ timeout: 30_000 })
      .catch(() => undefined);
}

export async function shot(page: Page, name: string): Promise<void> {
  await settled(page);
  await page.evaluate(() => window.__game!.waitFrames(2));
  // (What is still fading in is shown as it ends up.)
  await page.screenshot({ path: `docs/screenshots/${name}.png`, animations: 'disabled' });
}

/** Same planned town as tests/helpers.ts `buildTown`, dispatched through the test API. */
export async function buildTownViaApi(page: Page, len = 480, streets = 4): Promise<void> {
  await page.evaluate(
    async ([len, streets]) => {
      const g = window.__game!;
      const s = await g.getState();
      const c = { x: 24, z: s.highwayZ };
      const ok = async (cmd: Parameters<typeof g.dispatch>[0]) => {
        const r = await g.dispatch(cmd);
        if (!r.ok) throw new Error(`${cmd.type} failed: ${r.reason}`);
      };
      await ok({ type: 'buildRoad', road: 'avenue', points: [c, { x: c.x + len!, z: c.z }] });
      for (let k = 1; k <= streets!; k++) {
        const x = c.x + (len! * k) / (streets! + 1);
        await ok({
          type: 'buildRoad',
          road: 'street',
          points: [
            { x, z: c.z - 160 },
            { x, z: c.z + 160 },
          ],
        });
      }
      const brush = (
        zone: 'R' | 'C' | 'I',
        a: { x: number; z: number },
        b: { x: number; z: number },
        radius: number,
      ) => ok({ type: 'zone', zone, area: { kind: 'brush', points: [a, b], radius } });
      await brush('R', { x: c.x + 20, z: c.z - 100 }, { x: c.x + len!, z: c.z - 100 }, 70);
      await brush('C', { x: c.x + 20, z: c.z + 20 }, { x: c.x + len!, z: c.z + 20 }, 22);
      await brush('R', { x: c.x + 20, z: c.z + 90 }, { x: c.x + len! / 2, z: c.z + 90 }, 50);
      await brush('I', { x: c.x + len! / 2 + 20, z: c.z + 110 }, { x: c.x + len!, z: c.z + 110 }, 50);
    },
    [len, streets],
  );
}

/** Power, water, sewage and garbage for the planned town (via the test API). */
export async function serveTownViaApi(page: Page): Promise<void> {
  const ok = await page.evaluate(async () => {
    const g = window.__game!;
    await g.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    await g.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 80_000 });
    const s = await g.getState();
    const near = { x: 300, z: s.highwayZ + 170 };
    const ids = [];
    for (const def of ['coal', 'pump', 'pump', 'treatment', 'landfill'])
      ids.push(await g.placeCivic(def, near));
    return ids.every((x) => x !== null);
  });
  expect(ok).toBe(true);
}

/**
 * Every visible button (or link, or role=button) must say what it does: an accessible name (its
 * text, aria-label, aria-labelledby or title), and any text it shows must be readable against
 * whatever is behind it (contrast at least 3:1; disabled buttons are exempt from contrast).
 * Returns one line per problem, prefixed with `where`.
 */
export const auditButtons = (page: Page, where: string): Promise<string[]> => audit(page, where, null);

/**
 * Every word on show inside `within` is easy to read: 4.5:1 against what is behind it (3:1 for large
 * text), with any fading of it or of what holds it counted. Disabled controls are exempt.
 */
export const auditText = (page: Page, where: string, within: string): Promise<string[]> =>
  audit(page, where, within);

async function audit(page: Page, where: string, within: string | null): Promise<string[]> {
  // Let colour transitions (a button turning active or danger under the mouse) finish first.
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a instanceof CSSTransition)
        .map((a) => a.finished.catch(() => undefined)),
    ),
  );
  const problems = await page.evaluate((within) => {
    const out: string[] = [];
    const rgba = (c: string): [number, number, number, number] => {
      const m = c.match(/rgba?\(([^)]+)\)/);
      // (A `color-mix` computes to "color(srgb 0.9 0.9 0.8 / 0.5)".)
      const mixed = c.match(/^color\(srgb ([^)]+)\)/);
      if (mixed) {
        const p = mixed[1]!
          .split(/[\s/]+/)
          .filter(Boolean)
          .map(Number);
        return [p[0]! * 255, p[1]! * 255, p[2]! * 255, p.length > 3 ? p[3]! : 1];
      }
      if (!m) return [0, 0, 0, 0];
      const p = m[1]!
        .split(/[\s,/]+/)
        .filter(Boolean)
        .map(Number);
      return [p[0]!, p[1]!, p[2]!, p.length > 3 ? p[3]! : 1];
    };
    const lum = ([r, g, b]: number[]) => {
      const f = (v: number) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * f(r!) + 0.7152 * f(g!) + 0.0722 * f(b!);
    };
    // The colour behind an element: its own background or the nearest ancestor's, with any
    // translucent layers composited over white (the canvas behind the UI is mostly light).
    const backdrop = (el: Element): number[] => {
      const layers: number[][] = [];
      for (let e: Element | null = el; e; e = e.parentElement) {
        const st = getComputedStyle(e);
        // A gradient counts as a layer of its average colour, as see-through as its stops are on average
        // (the ruled lines of a diary, the pattern on an album's page: ink a pixel wide on clear paper).
        const stops = [...st.backgroundImage.matchAll(/rgba?\([^)]+\)|color\(srgb [^)]+\)/g)].map((m) =>
          rgba(m[0]),
        );
        if (stops.length) {
          const a = stops.reduce((t, c) => t + c[3], 0) / stops.length;
          if (a > 0)
            layers.push(
              [0, 1, 2]
                .map((i) => stops.reduce((t, c) => t + c[i]! * c[3], 0) / (a * stops.length))
                .concat(a),
            );
          if (a >= 1) break;
        }
        const c = rgba(st.backgroundColor);
        if (c[3] > 0) layers.push(c);
        if (c[3] >= 1) break;
      }
      let col = [255, 255, 255];
      for (const [r, g, b, a] of layers.reverse())
        col = [r! * a! + col[0]! * (1 - a!), g! * a! + col[1]! * (1 - a!), b! * a! + col[2]! * (1 - a!)];
      return col;
    };
    const visibleText = (el: Element): string => {
      let t = '';
      const walk = (n: Node) => {
        if (n.nodeType === Node.TEXT_NODE) t += n.textContent ?? '';
        else if (n instanceof Element && n.getAttribute('aria-hidden') !== 'true') n.childNodes.forEach(walk);
      };
      walk(el);
      return t.replace(/\s+/g, ' ').trim();
    };
    const nameOf = (el: Element): string => {
      const label = el.getAttribute('aria-label');
      if (label?.trim()) return label.trim();
      const by = el.getAttribute('aria-labelledby');
      if (by) {
        const t = by
          .split(/\s+/)
          .map((id) => document.getElementById(id)?.textContent ?? '')
          .join(' ')
          .trim();
        if (t) return t;
      }
      const text = visibleText(el);
      if (text) return text;
      const img = el.querySelector('img[alt], svg title');
      const alt = img?.getAttribute('alt') ?? img?.textContent ?? '';
      if (alt.trim()) return alt.trim();
      return el.getAttribute('title')?.trim() ?? '';
    };
    const describe = (el: Element) => {
      const id = el.getAttribute('data-testid');
      return id
        ? `[data-testid=${id}]`
        : `<${el.tagName.toLowerCase()} class="${el.getAttribute('class') ?? ''}">`;
    };
    /** The contrast of an element's own text with what is behind it, `faded` counting its opacity too. */
    const contrastOf = (run: Element, faded: boolean) => {
      const cs = getComputedStyle(run);
      const fg = rgba(cs.color);
      const bg = backdrop(run);
      let a = fg[3];
      if (faded) for (let e: Element | null = run; e; e = e.parentElement) a *= +getComputedStyle(e).opacity;
      const shown = [0, 1, 2].map((i) => fg[i]! * a + bg[i]! * (1 - a));
      const [x, y] = [lum(shown), lum(bg)];
      const ratio = (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
      return { ratio, on: `${cs.color} on rgb(${bg.map(Math.round).join(', ')})`, cs };
    };
    if (within !== null) {
      const runs = new Set<Element>();
      for (const root of document.querySelectorAll(within)) {
        const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        while (w.nextNode())
          if (w.currentNode.textContent?.trim() && w.currentNode.parentElement)
            runs.add(w.currentNode.parentElement);
      }
      if (!runs.size) out.push(`nothing to read in ${within}`);
      for (const run of runs) {
        const r = run.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) continue;
        if (!run.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
        if (run.closest(':disabled, [aria-disabled="true"], [aria-hidden="true"]')) continue;
        const { ratio, on, cs } = contrastOf(run, true);
        const px = parseFloat(cs.fontSize);
        const large = px >= 24 || (px >= 18.66 && +cs.fontWeight >= 700);
        if (ratio < (large ? 3 : 4.5))
          out.push(
            `"${(run.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 60)}" is ${ratio.toFixed(2)}:1 at ${px.toFixed(0)} px (${on})`,
          );
      }
      return out;
    }
    const els = document.querySelectorAll(
      'button, [role="button"], a[href], input[type="button"], input[type="submit"]',
    );
    for (const el of els) {
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const name = nameOf(el);
      if (!name) {
        out.push(`${describe(el)} has no label or accessible name`);
        continue;
      }
      if ((el as HTMLButtonElement).disabled) continue;
      // Each run of text is checked against its own element's colour and background (a badge
      // inside a button has its own).
      const runs = new Set<Element>();
      const collect = (n: Node) => {
        if (n.nodeType === Node.TEXT_NODE && n.textContent?.trim() && n.parentElement)
          runs.add(n.parentElement);
        else if (n instanceof Element && n.getAttribute('aria-hidden') !== 'true')
          n.childNodes.forEach(collect);
      };
      collect(el);
      for (const run of runs) {
        const { ratio, on } = contrastOf(run, false);
        if (ratio < 3) {
          const text = (run.textContent ?? '').replace(/\s+/g, ' ').trim();
          out.push(`${describe(el)} "${text}" is unreadable: contrast ${ratio.toFixed(2)}:1 (${on})`);
          break;
        }
      }
    }
    return out;
  }, within);
  return problems.map((p) => `${where}: ${p}`);
}

/** The key that goes from button to button: Safari's Tab stops at text fields only, and Option takes it to the rest. */
export const tabKey = (page: Page): string =>
  page.context().browser()?.browserType().name() === 'webkit' ? 'Alt+Tab' : 'Tab';

/** The sub-menu each main-menu button sits in since the menu was tidied (Menu tidy); others are on the main level. */
export const MAIN_MENU_HOME: Record<string, 'play' | 'multiplayer' | 'create'> = {
  'main-new': 'play',
  'main-load': 'play',
  'main-scenarios': 'play',
  'main-learn': 'play',
  'main-friends': 'multiplayer',
  'main-match': 'multiplayer',
  'main-join-code': 'multiplayer',
  'main-join': 'multiplayer',
  'main-builder': 'create',
  'main-buildings': 'create',
  'main-editor': 'create',
  'main-friendmap': 'create',
};

/**
 * A main-menu button by its test id, with the menu showing the level it sits on: its sub-menu (Play,
 * Multiplayer or Create) opened first, or, for Continue, Settings, the week's card and the quiet row,
 * the main buttons (backing out of a sub-menu left open). `tap` presses by touch.
 */
export async function mainButton(
  page: Page,
  id: string,
  opts: { tap?: boolean; timeout?: number } = {},
): Promise<Locator> {
  const menu = page.getByTestId('main-menu');
  await expect(menu).toBeVisible({ timeout: opts.timeout ?? 90_000 });
  const want = MAIN_MENU_HOME[id] ?? '';
  const press = (l: Locator) => (opts.tap ? l.tap() : l.click());
  const open = (await menu.getAttribute('data-sub')) ?? '';
  if (open !== want) {
    if (open) {
      await press(page.getByTestId('main-back'));
      await expect(menu).toHaveAttribute('data-sub', '');
    }
    if (want) {
      await press(page.getByTestId(`main-${want}`));
      await expect(menu).toHaveAttribute('data-sub', want);
    }
  }
  return page.getByTestId(id);
}

/** Click (or tap) a main-menu button by its test id, through its sub-menu. */
export async function clickMain(
  page: Page,
  id: string,
  opts: { tap?: boolean; timeout?: number } = {},
): Promise<void> {
  const button = await mainButton(page, id, opts);
  await (opts.tap ? button.tap() : button.click());
}

/**
 * A browser that can play H.264 as well as make it, for `test.use`: Playwright's own Chromium on a Mac
 * can't (its encoder is macOS's, and it has no decoder), so the timelapse specs use the installed Chrome
 * there. Elsewhere, the suite's browser.
 */
export const PLAYS_H264 = process.platform === 'darwin' ? { channel: 'chrome' as const } : {};

/** Wait until a video on the page knows its length; one this browser can't play fails at once, and says why. */
export async function videoLoaded(page: Page, testId: string): Promise<void> {
  await page.getByTestId(testId).evaluate(async (el) => {
    const v = el as HTMLVideoElement;
    const why = () => new Error(`The video can't be played here: ${v.error?.message ?? 'no reason given'}`);
    if (v.error) throw why();
    if (v.readyState >= 1) return;
    await new Promise<void>((ok, no) => {
      v.addEventListener('loadedmetadata', () => ok(), { once: true });
      v.addEventListener('error', () => no(why()), { once: true });
    });
  });
}

/**
 * The share of a picture (a screenshot, or an image's own address) that is black through and through. Nothing in
 * the game's toy boxes is: a building that is has lost its colours on the way to the screen.
 */
export async function blackShare(page: Page, picture: Buffer | string): Promise<number> {
  const src = typeof picture === 'string' ? picture : `data:image/png;base64,${picture.toString('base64')}`;
  return page.evaluate(async (src) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const c = document.createElement('canvas');
    [c.width, c.height] = [img.naturalWidth, img.naturalHeight];
    const x = c.getContext('2d')!;
    x.drawImage(img, 0, 0);
    const { data } = x.getImageData(0, 0, c.width, c.height);
    let black = 0;
    for (let i = 0; i < data.length; i += 4) if (Math.max(data[i]!, data[i + 1]!, data[i + 2]!) < 10) black++;
    return black / (data.length / 4);
  }, src);
}

import { h, render, type ComponentType } from 'preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { shareOrDownload } from '../src/client/shareFile';
import { Game } from '../src/game';
import { BudgetPanel } from '../src/ui/Budget';
import { CityPanel } from '../src/ui/CityPanel';
import { TimeChart, compactMoney } from '../src/ui/charts';
import { GameContext, formatMoney } from '../src/ui/hooks';
import { Inspector, clearAway } from '../src/ui/Inspector';
import { Rci } from '../src/ui/Rci';
import { UtilityLine } from '../src/ui/Region';
import { miniPage, type MiniNode } from './miniPage';

vi.mock('../src/client/shareFile', () => ({ shareOrDownload: vi.fn(() => Promise.resolve('downloaded')) }));

/** What the panels say and do, drawn without a browser. */
let page: MiniNode;
beforeEach(() => {
  vi.useFakeTimers();
  page = miniPage();
  vi.stubGlobal('requestAnimationFrame', () => 0);
  vi.stubGlobal('cancelAnimationFrame', () => undefined);
});
afterEach(() => {
  render(null, page as never);
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
const all = (n: MiniNode, is: (n: MiniNode) => boolean): MiniNode[] => [
  ...(is(n) ? [n] : []),
  ...n.childNodes.flatMap((c) => all(c, is)),
];

describe('City history’s charts', () => {
  const chart = (months: number) =>
    h(TimeChart, {
      title: 'Traffic',
      series: [{ name: 'Traffic', cls: 'chart-line', values: Array.from({ length: months }, (_, i) => i) }],
      months: Array.from({ length: months }, (_, i) => i + 0.5),
      step: 1,
      from: 0,
      to: months,
      markers: [],
      fmt: (v) => `${v.toFixed(1)} min`,
      axis: 'minutes',
      monthLabel: (m) => `month ${Math.floor(m)}`,
    });

  it('go on with fewer points under a mouse that rests at their end', async () => {
    render(chart(26), page as never);
    const plot = all(page, (n) => n.localName === 'rect').at(-1)!;
    Object.assign(plot, { getBoundingClientRect: () => ({ left: 0, width: 260 }) });
    plot.fire('MouseMove', { currentTarget: plot, clientX: 260 });
    await vi.advanceTimersByTimeAsync(50);
    expect(page.text).toContain('month 25 25.0 min');
    // A year of months gone from the range, or an old city's points folded two into one.
    render(chart(13), page as never);
    expect(page.text).toContain('month 12 12.0 min');
  });
});

describe('the Region panel’s supply and demand', () => {
  const says = (res: 'power' | 'water', make: number, use: number, bought = 0) => {
    render(h(UtilityLine, { res, b: { make, use, bought, sold: 0 } }), page as never);
    return page.text;
  };
  it('counts from nothing and from one', () => {
    expect(says('power', 0, 0)).toContain('You make 0 MW and use 0 MW: 0 MW to spare.');
    expect(says('water', 306, 305)).toContain('use 305 units: 1 unit to spare.');
    expect(says('water', 305, 306)).toContain(': 1 unit short.');
    // Fractions are not said, nor counted.
    expect(says('power', 120.1, 120.4)).toContain('use 120 MW: 0 MW to spare.');
    expect(says('water', 100, 110, 9)).toContain('10 units short, 1 unit of it still uncovered.');
  });
});

/** Enough of the game for a panel, whose orders are answered by `answer`. */
function city(over: object, answer: { ok: boolean; reason?: string } = { ok: true }) {
  const g = {
    panel: null as string | null,
    selected: null as object | null,
    viewChanges: 0,
    said: [] as string[],
    sent: [] as object[],
    heard: new Set<() => void>(),
    subscribe: (f: () => void) => (g.heard.add(f), () => g.heard.delete(f)),
    toasts: [] as { text: string }[],
    toast: (t: string) => g.said.push(t),
    select: (s: object | null) => (g.selected = s),
    dispatch: (cmd: object) => (g.sent.push(cmd), Promise.resolve(answer)),
    order: Game.prototype.order,
    names: { street: (seg: number) => `Street ${seg}` },
    audio: null,
    inMenu: () => true,
    ...over,
  };
  const draw = async (C: ComponentType) => {
    render(h(GameContext.Provider, { value: g as unknown as Game }, h(C, null)), page as never);
    g.viewChanges++;
    for (const f of g.heard) f();
    await vi.advanceTimersByTimeAsync(700);
  };
  return { g, draw };
}

describe('the budget', () => {
  it('says the same a month as the top bar', async () => {
    const report = {
      treasury: 5000,
      monthStartTreasury: 5000,
      month: {},
      projection: { taxR0: 101, taxC0: 50, roadUpkeep: -49 },
      bigCity: 1,
      funding: {},
    };
    const { draw } = city({
      panel: 'budget',
      // (100.6 + 49.6 − 49.4, in whole dollars.)
      world: { stats: { netMonthly: 101 } },
      client: { query: () => Promise.resolve(report) },
      renderer: { civics: { paid: () => undefined } },
    });
    await draw(BudgetPanel);
    await draw(BudgetPanel);
    expect(page.text).toContain('+$101 / month');
  });

  it('never says minus nothing', () => {
    expect([-0.4, 0, 0.4, -0.6, -1234.5].map(formatMoney)).toEqual(['$0', '$0', '$0', '−$1', '−$1,234']);
    expect([-0.4, -0.6, -1234].map(compactMoney)).toEqual(['$0', '−$1', '−$1.2k']);
  });
});

describe('the inspector', () => {
  it('asks about bulldozing the stop that is picked, not the one before it', async () => {
    const stop = (id: number) => [id, { id, seg: id, x: 0, z: 0 }] as const;
    const { g, draw } = city({
      selected: { kind: 'stop', id: 1 },
      world: {
        stops: new Map([stop(1), stop(2)]),
        stopUse: new Map(),
        lines: [],
        civics: new Map(),
        disasters: { damaged: [], flooded: [] },
      },
    });
    await draw(Inspector);
    page.find('bulldoze')!.click();
    await draw(Inspector);
    expect(page.text).toContain('Bulldoze the bus stop?');
    g.selected = { kind: 'stop', id: 2 };
    await draw(Inspector);
    expect(page.text).toContain('Street 2');
    expect(page.find('bulldoze-confirm')).toBeNull();
  });

  it('says why a building stays that can’t be knocked down', async () => {
    const reason = 'The airfield keeps the robot: stand it down first';
    const no = city({ selected: { kind: 'civic', id: 7 } }, { ok: false, reason });
    clearAway(no.g as unknown as Game, { kind: 'civic', id: 7 });
    await vi.advanceTimersByTimeAsync(1);
    expect(no.g).toMatchObject({ selected: null, said: [reason] });
    const yes = city({ selected: { kind: 'civic', id: 7 } });
    clearAway(yes.g as unknown as Game, { kind: 'civic', id: 7 });
    await vi.advanceTimersByTimeAsync(1);
    expect(yes.g).toMatchObject({ selected: null, said: [] });
  });
});

describe('the City panel', () => {
  const reason = 'The host hasn’t let you set policies';
  const stats = {
    milestone: 5,
    peak: 9000,
    population: 9000,
    policies: [],
    visitors: 0,
    cityName: 'Ours',
    achievements: {},
  };
  const panel = {
    panel: 'city',
    match: { active: false },
    world: { stats, options: {}, districts: new Map() },
  };

  it('opens each tab at its top, however far down the last was read', async () => {
    const { draw } = city(panel);
    await draw(CityPanel);
    const list = () => all(page, (n) => n.attributes.some((a) => a.value === 'advisors-list'))[0]!;
    page.find('city-tab-policies')!.click();
    await draw(CityPanel);
    Object.assign(list(), { scrollTop: 79 });
    await draw(CityPanel);
    expect(list()).toMatchObject({ scrollTop: 79 });
    page.find('city-tab-achievements')!.click();
    await draw(CityPanel);
    expect(list()).not.toMatchObject({ scrollTop: 79 });
  });

  it('tells a guest in a friend’s city why a policy won’t be set', async () => {
    const { g, draw } = city(panel, { ok: false, reason });
    await draw(CityPanel);
    page.find('city-tab-policies')!.click();
    await draw(CityPanel);
    const box = all(page, (n) => n.localName === 'input')[0]!;
    Object.assign(box, { checked: true });
    box.fire('change');
    await vi.advanceTimersByTimeAsync(1);
    expect(g.sent).toHaveLength(1);
    expect(g.said).toEqual([reason]);
  });
});

describe('the demand bars', () => {
  it('put their card away at Escape or a second press, with the mouse still on them', async () => {
    const none = { R: 0, C: 0, I: 0 };
    const stats = { demand: none, demandFactors: { R: [], C: [], I: [] } };
    const { g, draw } = city({ world: { stats }, popup: null });
    const card = async (popup: string | null) => {
      Object.assign(g, { popup });
      await draw(Rci);
      await draw(Rci);
      return page.find('rci-card') !== null;
    };
    expect(await card(null)).toBe(false);
    page.find('rci')!.fire('PointerEnter', { pointerType: 'mouse' });
    expect(await card(null)).toBe(true);
    expect(await card('demand')).toBe(true);
    expect(await card(null)).toBe(false);
  });
});

describe('photo mode', () => {
  it('counts a photo for the sticker book however it was saved', async () => {
    const count = vi.fn();
    const { g } = city({
      photo: { scale: 1 },
      renderer: { capture: () => ({ width: 640, height: 400, blob: Promise.resolve({ size: 9000 }) }) },
      world: { stats: { tick: 0, cityName: 'Ashton' } },
      setPhoto: () => undefined,
      life: { stickers: { count } },
    });
    // (Enter saves one this way, and so does the button.)
    const save = () => Game.prototype.savePhoto.call(g as unknown as Game);
    await save();
    expect(count.mock.calls).toEqual([['photos']]);
    vi.mocked(shareOrDownload).mockResolvedValueOnce('cancelled');
    await save();
    expect(count).toHaveBeenCalledTimes(1);
  });
});

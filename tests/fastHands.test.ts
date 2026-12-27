import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { OneOrder, ORDER_REST_MS } from '../src/client/oneOrder';
import { DOUBLE_CLICK_MS, DOUBLE_CLICK_SLOP, DOUBLE_TAP_SLOP, Presses } from '../src/client/presses';
import { saveFromScreen } from '../src/client/saveOnce';
import type { Game } from '../src/game';
import type { Command, CommandResult } from '../src/sim/commands';
import type { Sim } from '../src/sim/sim';
import { LONG_PRESS_MS, ToolManager } from '../src/tools/manager';
import type { ToolQuestion } from '../src/tools/tool';
import { buildTown, connectPoint, newSim } from './helpers';

/**
 * Fast hands (polish, December 2026): double clicks, both mouse buttons at once and quick changes of
 * mind, with stand-ins for the page and the game and the real sim behind them.
 *
 * An accident is a press on the same spot as the last within a double click's time (`DOUBLE_CLICK_MS`).
 * A press anywhere else, or a moment later, is meant and must work at any speed.
 */

type Listener = (e: unknown) => void;
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
const onWindow = new Map<string, Listener[]>();
const saved = (globalThis as { window?: unknown }).window;
/** What the page shows at a spot, for `document.elementFromPoint`: the map, unless a test says otherwise. */
let shownAt: (x: number, y: number) => unknown = () => null;
beforeAll(() => {
  (globalThis as { document?: unknown }).document = {
    elementFromPoint: (x: number, y: number) => shownAt(x, y),
  };
  (globalThis as { window?: unknown }).window = {
    // The tools' own listeners hear the capture phase first, as a page does.
    addEventListener: (type: string, on: Listener, capture?: boolean) =>
      onWindow.set(type, capture ? [on, ...(onWindow.get(type) ?? [])] : [...(onWindow.get(type) ?? []), on]),
  };
});
afterAll(() => {
  (globalThis as { window?: unknown }).window = saved;
  delete (globalThis as { document?: unknown }).document;
});

const mouse = (x: number, y: number, t: number) => ({
  clientX: x,
  clientY: y,
  timeStamp: t,
  pointerType: 'mouse',
});

describe('a tap on the map that brings something out under the finger', () => {
  it('is no press of it: only a press that began on the interface is', () => {
    const p = new Presses(() => 1000);
    const tap = { detail: 1, isTrusted: true };
    p.press({ ...mouse(150, 635, 1000), pointerType: 'touch' }, false);
    expect(p.fellThrough(tap), 'the street’s card opened there').toBe(true);
    expect(p.fellThrough({ detail: 0, isTrusted: true }), 'a button pressed by a key').toBe(false);
    expect(p.fellThrough({ detail: 1, isTrusted: false }), 'or by the game itself').toBe(false);
    p.press({ ...mouse(150, 635, 1600), pointerType: 'touch' }, true);
    expect(p.fellThrough(tap), 'the next tap is the button’s').toBe(false);
  });

  it('and the page keeps its click from the button, but not the next one', () => {
    const { hand } = stand();
    hand.click(150, 635, 'touch');
    expect(hand.browsers('mousedown', 'ui')).toBe('kept back');
    expect(hand.browsers('click', 'ui')).toBe('kept back');
    hand.click(150, 635, 'touch');
    expect(hand.browsers('click', 'map'), 'the map’s own click').toBe('let through');
    hand.press(150, 635, undefined, 'touch');
    expect(hand.browsers('mousedown', 'ui')).toBe('let through');
    expect(hand.browsers('click', 'ui')).toBe('let through');
  });
});

describe('what a double click is', () => {
  it('the same spot within a double click’s time, by mouse or finger', () => {
    let now = 0;
    const p = new Presses(() => now);
    const press = (x: number, t: number, type = 'mouse') => {
      now = t;
      p.press({ ...mouse(x, 0, t), pointerType: type }, true);
      return p.again();
    };
    expect(press(100, 1000)).toBe(false);
    expect(press(100, 1200), 'a double click').toBe(true);
    expect(press(103, 1400), 'and the third of three').toBe(true);
    expect(press(103, 1400 + DOUBLE_CLICK_MS + 1), 'a moment later').toBe(false);
    expect(press(103 + DOUBLE_CLICK_SLOP + 1, 1900), 'somewhere else, however quick').toBe(false);
    expect(press(300, 3000, 'touch')).toBe(false);
    expect(press(300 + DOUBLE_TAP_SLOP - 1, 3200, 'touch'), 'a finger lands a little off').toBe(true);
  });

  it('keys, and clicks no press made, are never the second click of one', () => {
    let now = 0;
    const p = new Presses(() => now);
    p.press(mouse(5, 5, 0), true);
    p.press(mouse(5, 5, 100), true);
    now = 100;
    expect(p.again()).toBe(true);
    // A screen reader's click seconds later has no press of its own.
    now = 5000;
    expect(p.again()).toBe(false);
    // (Unless it is only the page that was slow, and the click says when it was made.)
    expect(p.again(180), 'a double tap on a bin, on a busy phone').toBe(true);
    p.press(mouse(5, 5, 6000), true);
    p.press(mouse(5, 5, 6100), true);
    now = 6150;
    p.key();
    expect(p.again()).toBe(false);
  });

  it('is not for what came on show after its first press, however late the page hears of it', () => {
    let now = 0;
    const p = new Presses(() => now);
    p.press(mouse(5, 5, 1000), true);
    now = 1010;
    expect(p.notFor(400), 'the first click, on what was there').toBe(false);
    // Its answer took two seconds to draw; the second press came down meanwhile.
    p.press(mouse(5, 5, 1200), true);
    now = 3200;
    expect(p.notFor(3100)).toBe(true);
    // Both came down before the page heard either: the first is still for what was there.
    expect(p.notFor(400)).toBe(false);
    // The next press, a moment later, is for what is there now; so is a click no press made.
    now = 9000;
    expect(p.notFor(3100)).toBe(false);
    p.press(mouse(5, 5, 9100), true);
    now = 9110;
    expect(p.notFor(3100)).toBe(false);
  });
});

describe('an order and its answer', () => {
  it('is sent once for a double click, and again when asked for later', async () => {
    vi.useFakeTimers();
    try {
      let sent = 0;
      let draws = 0;
      let answer = () => {};
      const o = new OneOrder(() => draws++);
      const order = () => {
        sent++;
        return new Promise<void>((resolve) => (answer = resolve));
      };
      expect(o.send(order)).toBe(true);
      expect(o.busy).toBe(true);
      expect(o.send(order), 'while the answer is out').toBe(false);
      answer();
      await vi.advanceTimersByTimeAsync(ORDER_REST_MS - 50);
      expect(o.send(order), 'as the button changes under the pointer').toBe(false);
      await vi.advanceTimersByTimeAsync(100);
      expect(o.busy).toBe(false);
      expect(o.send(order), 'a moment later it is meant').toBe(true);
      expect(sent).toBe(2);
      expect(draws, 'drawn as it goes off, on and off').toBe(3);
    } finally {
      vi.useRealTimers();
    }
  });

  it('is not sent by the second click of a double click whose first pressed something else', () => {
    const o = new OneOrder(
      () => {},
      () => true,
    );
    expect(o.send(() => Promise.resolve())).toBe(false);
    expect(o.busy).toBe(false);
  });

  it('a refusal or a failure frees the button too', async () => {
    vi.useFakeTimers();
    try {
      const o = new OneOrder(() => {});
      o.send(() => Promise.reject(new Error('gone')));
      await vi.advanceTimersByTimeAsync(ORDER_REST_MS + 1);
      expect(o.busy).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('Save as new, double-clicked', () => {
  /** The game's screens and its save, which takes a moment, as `Game.saveTo` does. */
  function menus() {
    const g = {
      screens: ['pause', 'save'],
      saving: false,
      saves: 0,
      get screen() {
        return g.screens[g.screens.length - 1] ?? null;
      },
      async saveTo() {
        if (g.saving) return false;
        g.saving = true;
        await flush();
        g.saves++;
        g.saving = false;
        return true;
      },
      closeScreen() {
        g.screens.pop();
      },
    };
    return g;
  }
  const save = (g: ReturnType<typeof menus>) => saveFromScreen(g as unknown as Game, 's1', 'Town');

  it('saves once and leaves the pause menu up, however the second click falls', async () => {
    const g = menus();
    const first = save(g);
    expect(await save(g), 'while the save is being made').toBe(false);
    expect(await first).toBe(true);
    // The button is still drawn, live again, though its screen has closed.
    expect(await save(g)).toBe(false);
    expect(g.saves).toBe(1);
    expect(g.screens).toEqual(['pause']);
  });

  it('closes only its own screen, if another came up meanwhile', async () => {
    const g = menus();
    const first = save(g);
    g.screens.push('report');
    await first;
    expect(g.screens).toEqual(['pause', 'save', 'report']);
  });
});

/** The town the tools work on, and a stand-in for the page and the game in front of it. */
let sim: Sim;
let c: { x: number; z: number };

function stand() {
  onWindow.clear();
  const onCanvas = new Map<string, Listener[]>();
  const canvas = {
    closest: () => null,
    addEventListener: (type: string, on: Listener) => onCanvas.set(type, [...(onCanvas.get(type) ?? []), on]),
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 4000, height: 4000 }),
  };
  shownAt = () => canvas;
  const sent: Command[] = [];
  const quiet: object = new Proxy({}, { get: () => () => {} });
  let now = 1000;
  const presses = new Presses(() => now);
  const g = {
    presses,
    sent,
    screens: [] as string[],
    screen: null,
    photo: null,
    mode: 'play',
    panel: null as string | null,
    popup: null as string | null,
    modal: null as string | null,
    selected: null,
    pointerType: 'mouse',
    question: null as ToolQuestion | null,
    // (Nobody is followed: no names over the streets.)
    life: { people: { tagAt: () => null } },
    dig: { hit: () => false },
    renderer: {
      canvas,
      ghost: quiet,
      zones: { setGridVisible() {}, group: { visible: true } },
      terrain: { uniforms: { uGridOn: { value: 0 } }, limitStrong: false },
      controller: {
        // A screen pixel is a metre of ground.
        screenToGround: (x: number, y: number) => ({ x, z: y }),
        groundToScreen: (x: number, z: number) => ({ x, y: z }),
        current: { x: 0, z: 0, distance: 500, yaw: 0, tilt: 0 },
        leftDragPans: true,
        isDragging: false,
        endDrag() {},
      },
      /** What the bulldozer finds under a point: always another house (the row behind shows). */
      houses: 100,
      pick() {
        return { kind: 'building', id: this.houses++ };
      },
      pickNear() {
        return this.pick();
      },
    },
    world: {
      net: sim.net,
      netState: sim.state.net,
      highway: sim.state.highway,
      heightAt: () => 5,
      buildings: new Map(),
      stats: {},
    },
    overlay: { active: null as string | null },
    client: {
      preview: (cmd: Command): Promise<CommandResult> => Promise.resolve(sim.preview(cmd)),
    },
    dispatch: (cmd: Command) => {
      sent.push(cmd);
      return Promise.resolve(
        cmd.type === 'bulldoze' || cmd.type === 'terraform'
          ? { ok: true as const, cost: 100 }
          : sim.dispatch(cmd),
      );
    },
    /** (Not in a room, one is the other.) */
    act: (cmd: Command) => g.dispatch(cmd),
    audio: null,
    notify() {},
    drawNow() {},
    setHint() {},
    pointerAt() {},
    toast() {},
    select() {},
    selectByTouch() {},
    /** How often it heard that a finger held on the map has left it. */
    lifted: 0,
    fingerLifted() {
      g.lifted++;
    },
    openPanel(p: string | null) {
      g.panel = g.panel === p ? null : p;
    },
    closePanel() {
      g.panel = null;
    },
    /** On a phone (`phone`), as `Game.oneSheet` for a tool: the open panel goes, but for the tool's own. */
    phone: false,
    oneSheet(_keep: string, but?: string) {
      if (!g.phone || !g.panel || g.panel === but) return false;
      g.panel = null;
      return true;
    },
    openPopup(p: string | null) {
      g.popup = p;
    },
    leaveModal: () => false,
    openScreen(s: string) {
      g.screens.push(s);
    },
    ask(q: ToolQuestion) {
      g.question = q;
    },
    answer(yes: boolean) {
      const q = g.question;
      g.question = null;
      if (q) (yes ? q.onYes : q.onNo)();
    },
    tools: null as unknown as ToolManager,
  };
  const tools = new ToolManager(g as unknown as Game);
  g.tools = tools;
  const ui = { closest: (sel: string) => (sel === '#ui' ? {} : null) };
  /** The buttons held, as `PointerEvent.buttons` counts them. */
  let held = 0;
  const event = (
    type: string,
    x: number,
    y: number,
    button: number,
    target: object,
    pointerType: string,
  ) => ({
    type,
    target,
    clientX: x,
    clientY: y,
    button,
    buttons: held,
    isPrimary: true,
    pointerId: 1,
    pointerType,
    timeStamp: now,
    shiftKey: false,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
  });
  const fire = (e: ReturnType<typeof event>, map: boolean) => {
    for (const on of onWindow.get(e.type) ?? []) on(e);
    if (map) for (const on of onCanvas.get(e.type) ?? []) on(e);
  };
  const BIT = [1, 4, 2];
  const hand = {
    wait: (ms: number) => (now += ms),
    /**
     * A mouse button going down or up on the map as browsers tell it: the first one down is a
     * `pointerdown` and the last one up a `pointerup`; any other is a `pointermove`.
     */
    button(which: 'left' | 'middle' | 'right', down: boolean, x: number, y: number) {
      const b = { left: 0, middle: 1, right: 2 }[which];
      const before = held;
      held = down ? held | BIT[b]! : held & ~BIT[b]!;
      const type = down && !before ? 'pointerdown' : !down && !held ? 'pointerup' : 'pointermove';
      fire(event(type, x, y, b, canvas, 'mouse'), true);
    },
    move(x: number, y: number) {
      fire(event('pointermove', x, y, -1, canvas, 'mouse'), true);
    },
    click(x: number, y: number, pointerType = 'mouse') {
      held = 1;
      fire(event('pointerdown', x, y, 0, canvas, pointerType), true);
      now += 30;
      held = 0;
      fire(event('pointerup', x, y, 0, canvas, pointerType), true);
      now += 1;
    },
    /** A finger drawn from one spot to another. */
    draw(x0: number, y0: number, x1: number, y1: number) {
      held = 1;
      fire(event('pointerdown', x0, y0, 0, canvas, 'touch'), true);
      now += 60;
      fire(event('pointermove', x1, y1, -1, canvas, 'touch'), true);
      now += 60;
      held = 0;
      fire(event('pointerup', x1, y1, 0, canvas, 'touch'), true);
    },
    /** A finger drawn from one spot to another, and taken by the browser there. */
    taken(x0: number, y0: number, x1: number, y1: number) {
      held = 1;
      fire(event('pointerdown', x0, y0, 0, canvas, 'touch'), true);
      now += 60;
      fire(event('pointermove', x1, y1, -1, canvas, 'touch'), true);
      held = 0;
      fire(event('pointercancel', x1, y1, 0, canvas, 'touch'), true);
    },
    /** Held still on the map till it is a long press, and not let go. */
    hold(x: number, y: number, pointerType: string) {
      held = 1;
      fire(event('pointerdown', x, y, 0, canvas, pointerType), true);
      vi.advanceTimersByTime(LONG_PRESS_MS);
      now += LONG_PRESS_MS;
    },
    /** And let go. */
    release(x: number, y: number, pointerType: string) {
      held = 0;
      fire(event('pointerup', x, y, 0, canvas, pointerType), true);
    },
    /** The browser takes the press over. */
    cancel(x: number, y: number, pointerType: string) {
      held = 0;
      fire(event('pointercancel', x, y, 0, canvas, pointerType), true);
    },
    /** Two fingers down on the map, the first at the spot given, and up again. */
    pinch(x: number, y: number) {
      const second = (type: string) => ({
        ...event(type, x + 60, y, 0, canvas, 'touch'),
        isPrimary: false,
        pointerId: 2,
      });
      fire(event('pointerdown', x, y, 0, canvas, 'touch'), true);
      fire(second('pointerdown'), true);
      now += 80;
      fire(second('pointerup'), true);
      fire(event('pointerup', x, y, 0, canvas, 'touch'), true);
      now += 1;
    },
    /** A click on a button or a card of the interface: `act` is its handler. */
    press(x: number, y: number, act: () => void = () => {}, pointerType = 'mouse') {
      held = 1;
      fire(event('pointerdown', x, y, 0, ui, pointerType), false);
      now += 30;
      held = 0;
      fire(event('pointerup', x, y, 0, ui, pointerType), false);
      now += 1;
      act();
    },
    /** What the browser makes of the last press by itself, once it is over, and whether a button would hear of it. */
    browsers(type: 'mousedown' | 'click', on: 'ui' | 'map') {
      let kept = 0;
      const e = { type, target: on === 'ui' ? ui : canvas, detail: 1, isTrusted: true };
      const keep = { preventDefault: () => kept++, stopImmediatePropagation: () => kept++ };
      for (const hear of onWindow.get(type) ?? []) hear({ ...e, ...keep });
      return kept === 2 ? 'kept back' : kept ? 'half kept' : 'let through';
    },
    key(code: string, target: object | null = null, repeat = false) {
      const e = { type: 'keydown', code, key: code, target, repeat, preventDefault() {} };
      for (const on of onWindow.get('keydown') ?? []) on(e);
    },
  };
  return { g, tools, hand, sent };
}

beforeEach(() => {
  sim = newSim({ seed: 'citybloom', disasters: false });
  sim.testMode = true;
  buildTown(sim, { length: 480, streets: 4, zone: false });
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 1_000_000 });
  c = connectPoint(sim);
});

describe('a double click on something that closes', () => {
  it('its second click is no press on the map: the bulldozer and the road pen stay still', async () => {
    const { tools, hand, sent } = stand();
    tools.use('bulldoze');
    hand.press(500, 300); // A panel's ×, with a house under it.
    hand.wait(180);
    hand.click(501, 300);
    hand.wait(150);
    hand.click(501, 301);
    expect(sent, 'nor the third of three').toEqual([]);
    // The same spot a moment later is meant.
    hand.wait(DOUBLE_CLICK_MS + 100);
    hand.click(501, 300);
    expect(sent).toHaveLength(1);

    tools.use('road');
    hand.press(300, 900);
    hand.wait(200);
    hand.click(300, 900);
    expect(tools.road.drawing, 'no road begun').toBe(false);
    // Straight from a button to somewhere else on the map, at any speed.
    hand.wait(1000);
    hand.press(300, 900);
    hand.click(500, 700);
    expect(tools.road.drawing).toBe(true);
  });

  it('nor with a key held down to pan meanwhile; a key pressed is an order of its own', () => {
    const { g, hand } = stand();
    hand.key('KeyD');
    hand.press(500, 300);
    hand.key('KeyD', null, true);
    hand.wait(180);
    hand.press(500, 300);
    expect(g.presses.again()).toBe(true);
    hand.key('KeyM');
    expect(g.presses.again()).toBe(false);
  });

  it('a press beside a button that is still there is meant, however soon and near', () => {
    const { tools, hand } = stand();
    tools.use('road');
    // The road tool's button, at the edge of the bar, then the map a finger's width above it.
    shownAt = (_x, y) => (y >= 850 ? {} : null);
    hand.press(700, 855, undefined, 'touch');
    hand.wait(200);
    hand.click(700, 840, 'touch');
    expect(tools.road.drawing).toBe(true);
  });

  it('two taps with a finger are the same', () => {
    const { tools, hand } = stand();
    tools.use('road');
    hand.press(300, 900, undefined, 'touch');
    hand.wait(220);
    hand.click(312, 908, 'touch');
    expect(tools.road.drawing).toBe(false);
  });
});

describe('a pinch', () => {
  it('is no first click: what is pressed where it began, right after it, is meant', () => {
    const { tools, hand, sent } = stand();
    tools.use('bulldoze');
    hand.pinch(500, 500);
    expect(sent, 'nor does it clear anything').toHaveLength(0);
    hand.wait(60);
    hand.click(500, 500);
    expect(sent).toHaveLength(1);
  });

  it('nor is it the second of a double click', () => {
    const { tools, hand, sent } = stand();
    tools.use('bulldoze');
    hand.click(500, 500);
    hand.wait(60);
    hand.pinch(500, 500);
    hand.wait(60);
    hand.click(500, 500);
    expect(sent).toHaveLength(2);
  });
});

describe('a press that came to nothing is no first click', () => {
  it('nor is a touch the browser took for a scroll: a button pressed where it began is meant', () => {
    const { g, hand } = stand();
    hand.taken(700, 600, 700, 480);
    hand.wait(80);
    hand.press(700, 600, undefined, 'touch');
    expect(g.presses.again()).toBe(false);
    // (Pressed once more at once, that is the second of two.)
    hand.wait(80);
    hand.press(700, 600, undefined, 'touch');
    expect(g.presses.again()).toBe(true);
  });

  it('nor one taken back with the right button', () => {
    const { tools, hand, sent } = stand();
    tools.use('bulldoze');
    hand.button('left', true, 500, 500);
    hand.button('right', true, 500, 500);
    hand.button('left', false, 500, 500);
    hand.button('right', false, 500, 500);
    expect(sent).toHaveLength(0);
    hand.wait(200);
    hand.click(500, 500);
    expect(sent).toHaveLength(1);
  });

  it('a finger held on the map is heard to lift, so that what it picked can come out from under its card', () => {
    const { hand, g } = stand();
    vi.useFakeTimers();
    try {
      hand.hold(500, 500, 'touch');
      expect(g.lifted).toBe(0);
      hand.release(500, 500, 'touch');
      expect(g.lifted).toBe(1);
      hand.wait(1000);
      hand.pinch(500, 500);
      expect(g.lifted, 'not after a pinch').toBe(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('a pen held down till the browser takes it leaves its next tap a tap', () => {
    const { tools, hand, sent } = stand();
    vi.useFakeTimers();
    try {
      tools.use('bulldoze');
      hand.hold(500, 500, 'pen');
      expect(tools.longPresses).toBe(1);
      hand.cancel(500, 500, 'pen');
      hand.wait(1000);
      hand.click(500, 500, 'pen');
      expect(sent).toHaveLength(1);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('the bulldozer', () => {
  it('clears one thing for a double click, and two for clicks on two', () => {
    const { tools, hand, sent } = stand();
    tools.use('bulldoze');
    hand.click(400, 400);
    hand.wait(200);
    hand.click(401, 400);
    expect(sent, 'the house behind stays').toHaveLength(1);
    hand.click(430, 400);
    hand.wait(40);
    hand.click(460, 400);
    hand.wait(40);
    hand.click(490, 400);
    expect(sent, 'a quick run along a street').toHaveLength(4);
  });
});

describe('tram track laid by clicking a road', () => {
  it('stays down after a double click; a click a moment later takes it up', async () => {
    const { tools, hand, sent } = stand();
    tools.use('road');
    tools.road.setMode('tram');
    const at = { x: c.x + 96, z: c.z - 100 };
    const track = () => sim.net.segment(sim.net.nearestSegment(at, 5)!.seg).tram;
    hand.move(at.x, at.z);
    hand.click(at.x, at.z);
    await flush();
    hand.wait(200);
    hand.click(at.x, at.z);
    await flush();
    expect(sent.filter((x) => x.type === 'setTram')).toHaveLength(1);
    expect(track()).toBeTruthy();
    hand.wait(600);
    hand.click(at.x, at.z);
    await flush();
    expect(track()).toBeFalsy();
  });
});

describe('a tool’s button', () => {
  it('a double click leaves the tool out; pressed again a moment later it goes away', () => {
    const { tools, hand } = stand();
    const road = () => hand.press(700, 880, () => tools.toggle('road'));
    road();
    hand.wait(170);
    road();
    expect(tools.activeId).toBe('road');
    hand.wait(1000);
    road();
    expect(tools.activeId).toBe('select');
    // A building category is the same.
    const power = () => hand.press(760, 880, () => tools.toggleCategory('power'));
    hand.wait(1000);
    power();
    hand.wait(170);
    power();
    expect(tools.browsing('power')).toBe(true);
    hand.wait(1000);
    power();
    expect(tools.activeId).toBe('select');
    // And going from one tool straight to another is never held up.
    road();
    hand.press(730, 880, () => tools.toggle('zone'));
    expect(tools.activeId).toBe('zone');
  });

  it('nor does its second click put it away when the first took a busy page long to draw', () => {
    const { tools, hand } = stand();
    let slow = 0;
    const road = () => hand.press(700, 880, () => (hand.wait(slow), tools.toggle('road')));
    road();
    hand.wait(150);
    // (Made 180 ms after the first, and heard two seconds later.)
    slow = 2000;
    road();
    expect(tools.activeId).toBe('road');
    slow = 0;
    hand.wait(1000);
    road();
    expect(tools.activeId).toBe('select');
  });
});

describe('a tool’s button on a phone, which has room for one sheet at a time (the polish update)', () => {
  it('puts the open panel away; pressed again with the panel over its options, it brings them back', () => {
    const { tools, hand, g } = stand();
    g.phone = true;
    const press = (id: 'zone') => {
      hand.wait(1000);
      hand.press(700, 880, () => tools.toggle(id));
    };
    g.panel = 'budget';
    press('zone');
    expect([tools.activeId, g.panel]).toEqual(['zone', null]);
    // The budget opened with the zones out hides their options: the button shows them, the tool still in hand.
    g.panel = 'budget';
    press('zone');
    expect([tools.activeId, g.panel]).toEqual(['zone', null]);
    press('zone');
    expect(tools.activeId).toBe('select');
  });

  it('leaves the panel alone on a bigger screen', () => {
    const { tools, hand, g } = stand();
    g.panel = 'budget';
    hand.press(700, 880, () => tools.toggle('zone'));
    expect([tools.activeId, g.panel]).toEqual(['zone', 'budget']);
  });
});

describe('both mouse buttons at once', () => {
  const zone = (sent: Command[]) => sent.filter((x) => x.type === 'zone').length;

  it('the brush stops when the left button comes up, whatever else is held', () => {
    for (const other of ['right', 'middle'] as const) {
      const { tools, hand, sent } = stand();
      tools.use('zone');
      hand.button('left', true, 200, 900);
      hand.button(other, true, 200, 900);
      hand.button('left', false, 200, 900);
      const n = zone(sent);
      hand.move(400, 900);
      hand.button(other, false, 400, 900);
      hand.move(600, 900);
      expect(zone(sent), `${other} button: nothing painted with the left one up`).toBe(n);
      expect(tools.activeId, 'and the tool is still out').toBe('zone');
      // The next stroke paints as ever.
      hand.button('left', true, 600, 900);
      hand.move(700, 900);
      hand.button('left', false, 700, 900);
      expect(zone(sent)).toBeGreaterThan(n + 1);
    }
  });

  it('terrain stops digging', () => {
    vi.useFakeTimers();
    try {
      const { tools, hand, sent } = stand();
      tools.use('terrain');
      hand.button('left', true, 200, 900);
      hand.button('right', true, 200, 900);
      hand.button('left', false, 200, 900);
      hand.button('right', false, 200, 900);
      const n = sent.length;
      vi.advanceTimersByTime(3000);
      expect(sent.length).toBe(n);
      expect(tools.activeId).toBe('terrain');
    } finally {
      vi.useRealTimers();
    }
  });

  it('a right click takes back a road being dragged out, and a click about to be made', async () => {
    const { tools, hand, sent } = stand();
    const built = () => sent.filter((x) => x.type === 'buildRoad').length;
    tools.use('road');
    const drag = (cancel: boolean) => {
      hand.button('left', true, 1200, 1200);
      hand.move(1260, 1200);
      hand.move(1300, 1200);
      if (cancel) {
        hand.button('right', true, 1300, 1200);
        hand.button('right', false, 1300, 1200);
      }
      hand.button('left', false, 1300, 1200);
    };
    drag(true);
    await flush();
    expect(built()).toBe(0);
    expect(tools.activeId).toBe('road');
    drag(false);
    await flush();
    expect(built(), 'the same drag without it').toBe(1);

    tools.use('bulldoze');
    const n = sent.length;
    hand.button('left', true, 900, 900);
    hand.button('right', true, 900, 900);
    hand.button('right', false, 900, 900);
    hand.button('left', false, 900, 900);
    expect(sent.length).toBe(n);
  });

  it('a right click on its own still leaves the tool, and a middle drag does not stop a stroke', () => {
    const { tools, hand, sent } = stand();
    tools.use('zone');
    hand.button('left', true, 200, 900);
    hand.button('middle', true, 200, 900);
    const n = zone(sent);
    hand.move(300, 900);
    expect(zone(sent)).toBeGreaterThan(n);
    hand.button('middle', false, 300, 900);
    hand.button('left', false, 300, 900);
    hand.button('right', true, 300, 900);
    hand.button('right', false, 300, 900);
    expect(tools.activeId).toBe('select');
  });
});

describe('the map moved under a mouse that stays where it is', () => {
  /** The camera goes east by `by` metres. */
  const pan = ({ g, tools }: ReturnType<typeof stand>, by: number) => {
    const view = g.renderer.controller;
    const was = view.screenToGround;
    view.screenToGround = (x: number, y: number) => ({ ...was(x, y), x: was(x, y).x + by });
    view.current = { ...view.current, x: view.current.x + by };
    tools.follow();
  };
  const drawn = (tools: ToolManager) => {
    const cmd = (tools.road as unknown as { currentCommand(): Command | null }).currentCommand();
    return cmd?.type === 'buildRoad' ? cmd.points.at(-1) : null;
  };

  it('the road drawn reaches to where the pointer now is, as a click would build it', async () => {
    const s = stand();
    const { tools, hand, sent } = s;
    tools.use('road');
    const from = { x: c.x + 500, z: c.z - 400 };
    hand.move(from.x, from.z);
    hand.click(from.x, from.z);
    hand.wait(1000);
    hand.move(from.x + 130, from.z);
    expect(drawn(tools)).toMatchObject({ x: from.x + 130, z: from.z });
    pan(s, 174);
    expect(drawn(tools)).toMatchObject({ x: from.x + 304, z: from.z });
    hand.click(from.x + 130, from.z);
    await flush();
    const road = sent.find((x) => x.type === 'buildRoad');
    expect(road?.type === 'buildRoad' && road.points.at(-1)).toMatchObject({ x: from.x + 304, z: from.z });
  });

  it('and the grid switched on with G is shown before the click', () => {
    const { tools, hand } = stand();
    tools.use('road');
    const from = { x: 8 * 100, z: 8 * 60 };
    hand.click(from.x, from.z);
    hand.wait(1000);
    hand.move(from.x + 61, from.z + 27);
    expect(drawn(tools)).toMatchObject({ x: from.x + 61, z: from.z + 27 });
    hand.key('KeyG');
    expect(drawn(tools)).toMatchObject({ x: from.x + 64, z: from.z + 24 });
  });

  it('nothing is said of a finger, of a mouse off the map, or while a card asks', () => {
    const s = stand();
    const { g, tools, hand } = s;
    tools.use('road');
    let told = 0;
    tools.road.pointerMove = () => void told++;
    hand.click(500, 700, 'touch');
    pan(s, 50);
    expect(told, 'a finger that has gone').toBe(0);
    hand.move(500, 700);
    told = 0;
    tools.follow();
    expect(told, 'nothing moved').toBe(0);
    pan(s, 50);
    expect(told).toBe(1);
    g.question = {} as ToolQuestion;
    pan(s, 50);
    g.question = null;
    expect(told, 'a question stands where it was asked').toBe(1);
  });
});

describe('a finger the browser takes away in the middle of a drag', () => {
  it('leaves nothing half drawn: the next drag is a road of its own', async () => {
    /** What the tool asks of a road drawn by touch, after a drag that was taken away or none. */
    const asked = async (mode: 'straight' | 'free', taken: boolean) => {
      const { g, tools, hand } = stand();
      g.pointerType = 'touch';
      tools.use('road');
      tools.road.setMode(mode);
      if (taken) {
        hand.taken(500, 700, 580, 700);
        expect(tools.road.drawing, mode).toBe(false);
        hand.wait(1000);
      }
      hand.draw(620, 760, 720, 760);
      await flush();
      return g.question?.text;
    };
    for (const mode of ['straight', 'free'] as const) {
      const alone = await asked(mode, false);
      expect(alone, mode).toMatch(/^This road doesn’t join any other yet\. It costs \$[\d,]+\.$/);
      expect(await asked(mode, true), mode).toBe(alone);
    }
  });

  it('a chain’s start from an earlier tap stays', () => {
    const { tools, hand } = stand();
    tools.use('road');
    hand.click(500, 700, 'touch');
    hand.wait(1000);
    hand.taken(560, 700, 640, 700);
    expect(tools.road.drawing).toBe(true);
  });
});

describe('undo while drawing roads click by click', () => {
  const click = async (h: ReturnType<typeof stand>['hand'], x: number, z: number) => {
    h.wait(600);
    h.move(x, z);
    h.click(x, z);
    await flush();
    await flush();
  };
  const last = (sent: Command[]) =>
    [...sent].reverse().find((x) => x.type === 'buildRoad') as Extract<Command, { type: 'buildRoad' }>;
  const undo = (tools: ToolManager) => {
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    tools.road.gone();
  };

  it('the pen goes back to where the road was drawn from, one road at a time', async () => {
    const { tools, hand, sent } = stand();
    tools.use('road');
    const top = { x: c.x + 96, z: c.z - 160 };
    await click(hand, top.x, top.z);
    await click(hand, top.x, top.z - 100);
    await click(hand, top.x, top.z - 200);
    expect(sent.filter((x) => x.type === 'buildRoad')).toHaveLength(2);
    undo(tools);
    undo(tools);
    await click(hand, top.x + 110, top.z - 90);
    const cmd = last(sent);
    expect(
      Math.hypot(cmd.points[0]!.x - top.x, cmd.points[0]!.z - top.z),
      'from the first click',
    ).toBeLessThan(1);
    const hit = sim.net.nearestSegment({ x: top.x + 55, z: top.z - 45 }, 12);
    expect(hit, 'and it was built').not.toBeNull();
  });

  it('undoing something else leaves the pen where it is; one left on a road that has gone is dropped', async () => {
    const { tools, hand, sent } = stand();
    tools.use('road');
    const top = { x: c.x + 96, z: c.z - 160 };
    await click(hand, top.x, top.z);
    await click(hand, top.x, top.z - 100);
    // Zoned while the pen was out, and taken back: the road still stands, and so does the pen.
    sim.dispatch({
      type: 'zone',
      zone: 'R',
      area: { kind: 'brush', points: [{ x: top.x, z: top.z - 50 }], radius: 24 },
    });
    undo(tools);
    await click(hand, top.x, top.z - 200);
    expect(last(sent).points[0]!.z).toBeCloseTo(top.z - 100, 0);
    // Back to the first road's end; that road's own undo then leaves nothing to draw from but its start.
    undo(tools);
    undo(tools);
    expect(tools.road.drawing).toBe(true);
    await click(hand, top.x, top.z);
  });

  it('a pen put on a road that is undone next is lifted', async () => {
    const { tools, hand } = stand();
    const top = { x: c.x + 96, z: c.z - 160 };
    // A street of its own, then the pen on its far end.
    expect(
      sim.dispatch({ type: 'buildRoad', road: 'street', points: [top, { x: top.x, z: top.z - 100 }] }).ok,
    ).toBe(true);
    tools.use('road');
    await click(hand, top.x, top.z - 100);
    expect(tools.road.drawing).toBe(true);
    undo(tools);
    expect(tools.road.drawing).toBe(false);
  });
});

describe('a question goes with its tool', () => {
  it('by touch, the terrain stroke’s price', async () => {
    const { g, tools, hand } = stand();
    tools.use('terrain');
    const stroke = () => {
      hand.wait(1000);
      hand.draw(c.x + 300, c.z - 300, c.x + 340, c.z - 300);
    };
    stroke();
    await flush();
    expect(g.question?.text).toContain('this stroke costs');
    tools.use('zone');
    expect(g.question).toBeNull();
    // Gone before the price came back: nothing is asked.
    tools.use('terrain');
    stroke();
    tools.use('select');
    await flush();
    expect(g.question).toBeNull();
  });

  it('by touch, a clean-up crew’s price; a mouse, whose hint has said it, sends the crew', async () => {
    const { g, tools, hand } = stand();
    g.overlay.active = 'radiation';
    g.client.preview = () => Promise.resolve({ ok: true, cost: 350_000 });
    tools.use('cleanup');
    hand.wait(1000);
    hand.click(c.x + 300, c.z - 300, 'touch');
    await flush();
    expect(g.sent).toEqual([]);
    expect(g.question?.text).toBe('A clean-up crew here costs $350,000.');
    g.answer(false);
    expect(g.sent).toEqual([]);
    hand.wait(1000);
    hand.click(c.x + 300, c.z - 300, 'touch');
    await flush();
    g.answer(true);
    expect(g.sent).toEqual([{ type: 'cleanFallout', x: c.x + 300, z: c.z - 300 }]);
    // Put down with the question up: it goes with the tool.
    hand.wait(1000);
    hand.click(c.x + 300, c.z - 300, 'touch');
    await flush();
    expect(g.question).not.toBeNull();
    tools.use('select');
    expect(g.question).toBeNull();
    tools.use('cleanup');
    hand.wait(1000);
    hand.click(c.x + 300, c.z - 300);
    expect(g.sent).toHaveLength(2);
  });

  it('a crew sent by touch isn’t called one too many over its own ground', async () => {
    const { g, tools, hand } = stand();
    g.overlay.active = 'radiation';
    let crews = 0;
    g.client.preview = () =>
      Promise.resolve(
        crews ? { ok: false, reason: 'A crew is already working there' } : { ok: true, cost: 350_000 },
      );
    g.dispatch = () => Promise.resolve({ ok: true, cost: 350_000 * ++crews });
    const hints: (string | null)[] = [];
    g.setHint = (h?: { text: string } | null) => void hints.push(h?.text ?? null);
    tools.use('cleanup');
    hand.wait(1000);
    hand.click(c.x + 300, c.z - 300, 'touch');
    await flush();
    g.answer(true);
    await flush();
    expect(crews).toBe(1);
    expect(hints.at(-1)).toBeNull();
    // Another tap there is told so.
    hand.wait(1000);
    hand.click(c.x + 300, c.z - 300, 'touch');
    await flush();
    expect(hints.at(-1)).toBe('A crew is already working there');
  });
});

describe('Escape, and a phone’s Back', () => {
  it('close a pop-up before the tool, the panel and the pause menu', () => {
    const { g, tools, hand } = stand();
    tools.use('zone');
    g.panel = 'budget';
    g.popup = 'maps';
    hand.key('Escape');
    expect([g.popup, tools.activeId, g.panel, g.screens]).toEqual([null, 'zone', 'budget', []]);
    hand.key('Escape');
    expect([tools.activeId, g.panel]).toEqual(['select', 'budget']);
    hand.key('Escape');
    expect([g.panel, g.screens]).toEqual([null, []]);
    hand.key('Escape');
    expect(g.screens).toEqual(['pause']);

    g.screens.length = 0;
    g.popup = 'build';
    tools.back();
    expect([g.popup, g.screens]).toEqual([null, []]);
    tools.back();
    expect(g.screens).toEqual(['pause']);
  });

  it('a press on the map closes a pop-up', () => {
    const { g, hand } = stand();
    g.popup = 'weather';
    hand.click(300, 300);
    expect(g.popup).toBeNull();
  });
});

describe('behind a card that covers the city', () => {
  it('the tools’ keys wait', () => {
    const { g, tools, hand, sent } = stand();
    const keys: string[] = [];
    Object.assign(g, {
      modal: 'brief',
      modalKey: (e: { code: string }) => {
        keys.push(e.code);
        return e.code === 'Enter';
      },
    });
    for (const k of ['KeyT', 'KeyU', 'Escape', 'Enter']) hand.key(k);
    expect(tools.activeId).toBe('select');
    expect(sent).toEqual([]);
    expect(g.screens).toEqual([]);
    expect(keys, 'the card hears them instead').toEqual(['KeyT', 'KeyU', 'Escape', 'Enter']);
  });
});

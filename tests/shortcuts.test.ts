import { describe, expect, it } from 'vitest';
import type { Game } from '../src/game';
import { ToolManager } from '../src/tools/manager';
import { shortcut } from '../src/ui/shortcuts';

/** The game's shortcuts, pressed as a keyboard presses them: held down, with Ctrl or Cmd, on another layout. */
type Press = { code: string; key?: string; repeat?: boolean; ctrlKey?: boolean; metaKey?: boolean };
const event = (p: Press) =>
  ({
    key: p.code,
    shiftKey: false,
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    repeat: false,
    target: null,
    defaultPrevented: false,
    preventDefault(this: { defaultPrevented: boolean }) {
      this.defaultPrevented = true;
    },
    ...p,
  }) as unknown as KeyboardEvent;
/** One press held long enough to send itself again and again. */
const held = (code: string, o: Partial<Press> = {}) =>
  [false, true, true, true].map((repeat) => event({ code, repeat, ...o }));

function city() {
  const g = {
    screen: null as string | null,
    modal: null,
    panel: null as string | null,
    speed: 0,
    world: { stats: {} },
    overlay: { active: null },
    setSpeed: (s: number) => (g.speed = s),
    openPanel: (p: string) => (g.panel = g.panel === p ? null : p),
  };
  return { g, press: (e: KeyboardEvent) => shortcut(g as unknown as Game, e) };
}

describe('the city’s shortcuts', () => {
  it('a key held down is one press: the panel stays open, and the clock doesn’t flicker', () => {
    const { g, press } = city();
    for (const e of held('KeyM')) press(e);
    expect(g.panel).toBe('budget');
    for (const e of held('Space')) {
      press(e);
      // (Nor does a held Space scroll the panel under it.)
      expect(e.defaultPrevented).toBe(true);
    }
    expect(g.speed).toBe(1);
  });

  it('with Ctrl or Cmd it is the browser’s: going to its second tab leaves a paused city paused', () => {
    const { g, press } = city();
    for (const code of ['Digit1', 'Digit2', 'Digit3', 'Space', 'KeyM'])
      for (const mod of ['ctrlKey', 'metaKey'] as const) press(event({ code, [mod]: true }));
    expect(g).toMatchObject({ speed: 0, panel: null });
    press(event({ code: 'Digit2' }));
    expect(g.speed).toBe(2);
  });
});

describe('the tools’ keys', () => {
  /** What a key does in a city with nothing in hand. */
  const pressed = (...events: KeyboardEvent[]) => {
    const did: string[] = [];
    const select = { id: 'select' };
    const self = {
      active: select,
      select,
      district: { id: 'district' },
      game: {
        mode: 'play',
        photo: null as object | null,
        undo: () => did.push('undo'),
        redo: () => did.push('redo'),
        enterPhoto: () => (did.push('photo'), (self.game.photo = {})),
        exitPhoto: () => (did.push('photo over'), (self.game.photo = null)),
      },
      use: (id: string) => did.push(id),
      escape: () => did.push('escape'),
    };
    const keys = ToolManager.prototype as unknown as Record<string, (e: KeyboardEvent) => void>;
    Object.assign(self, { photoKey: keys.photoKey });
    for (const e of events) keys.onKey!.call(self, e);
    return did;
  };

  it('a key held down is one press; undo goes on for as long as it is held', () => {
    expect(pressed(...held('Escape'))).toEqual(['escape']);
    expect(pressed(...held('KeyI'))).toEqual(['district']);
    expect(pressed(...held('KeyK'))).toEqual(['photo']);
    expect(pressed(...held('KeyU'))).toEqual(['undo', 'undo', 'undo', 'undo']);
  });

  it('photo mode takes its own keys, held or not, and leaves the rest to the page', () => {
    const [, ...k] = held('KeyK');
    const tab = held('Tab');
    pressed(event({ code: 'KeyK' }), ...k, ...tab);
    expect(k.map((e) => e.defaultPrevented)).toEqual([true, true, true]);
    // (Tab goes from button to button of its panel for as long as it is held.)
    expect(tab.map((e) => e.defaultPrevented)).toEqual([false, false, false, false]);
  });

  it('Ctrl+Z is undo and Ctrl+Y redo by the letters on the keys, wherever a keyboard has them', () => {
    const ctrl = (code: string, key: string) => pressed(event({ code, key, ctrlKey: true }));
    expect(ctrl('KeyZ', 'z')).toEqual(['undo']);
    expect(ctrl('KeyY', 'y')).toEqual(['redo']);
    // A German keyboard has Z and Y the other way round; a French one has Z where W is.
    expect(ctrl('KeyY', 'z')).toEqual(['undo']);
    expect(ctrl('KeyZ', 'y')).toEqual(['redo']);
    expect(ctrl('KeyW', 'z')).toEqual(['undo']);
    // Where the letters aren't Latin, by place.
    expect(ctrl('KeyZ', 'я')).toEqual(['undo']);
  });
});

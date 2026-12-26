import { describe, expect, it } from 'vitest';
import { TILES } from '../../src/builder/catalogue';
import { PAINT_SETS } from '../../src/builder/paint';
import type { Eye } from '../../src/builder/place';
import { BuilderSession } from '../../src/builder/session';
import type { Ray } from '../../src/builder/shapes';
import { STARTS } from '../../src/builder/starts';
import { recipeText } from '../../src/builder/text';

/** Two thumbs on a phone held sideways: one carries a piece, and the other lands on whatever is under it. */

const FRONT: Eye = [0, -1];
const down = (x: number, z: number): Ray => ({ from: [x, 60, z], dir: [0, -1, 0] });
const shop = () => new BuilderSession(STARTS.find((s) => s.id === 'shop')!.recipe);

/** Every button there is while a piece is in the air. */
const BUTTONS: Record<string, (s: BuilderSession) => unknown> = {
  turn: (s) => s.turn(),
  copy: (s) => s.copy(),
  mirror: (s) => s.mirror(),
  fill: (s) => s.fill(),
  row: (s) => s.repeat('row', 1),
  up: (s) => s.repeat('up', 1),
  apart: (s) => s.apart(),
  bigger: (s) => s.scale(1.12),
  size: (s) => s.set('w', 2),
  nudge: (s) => s.nudge(1, 0, FRONT),
  middle: (s) => s.middle(),
  flip: (s) => s.flip(),
  delete: (s) => s.remove(),
  floor: (s) => s.floor(1),
  colour: (s) => s.colour('wall', 'plum'),
  pot: (s) => s.pot('wall', 'plum'),
  set: (s) => s.paintSet(PAINT_SETS[0]!),
  plot: (s) => s.plot(8, 8),
  ground: (s) => s.cover('water'),
  tile: (s) => s.tap('block', FRONT),
  'another tile': (s) => s.liftNew('tree', FRONT),
  'another piece': (s) => s.lift(2),
  select: (s) => s.select(1),
  redo: (s) => s.redo(),
};

describe('a second finger while a piece is carried', () => {
  it('changes nothing and breaks nothing: the piece lands where the first finger puts it', () => {
    for (const from of ['the tray', 'the building'])
      for (const [name, press] of Object.entries(BUTTONS)) {
        const said = `${name}, with one from ${from}`;
        const [s, alone] = [shop(), shop()];
        for (const x of [s, alone]) {
          if (from === 'the tray') x.liftNew('tree', FRONT);
          else {
            x.select(x.kept.pieces.length - 1);
            x.lift(x.i);
          }
          x.carry(down(3, 3), FRONT, 0.3);
          if (x === s) expect(() => press(x), said).not.toThrow();
          x.carry(down(-3, 5), FRONT, 0.3);
          x.drop();
        }
        expect(s.carrying, said).toBe(false);
        expect(recipeText(s.kept), said).toBe(recipeText(alone.kept));
        expect(s.i, said).toBe(alone.i);
        s.undo();
        expect(recipeText(s.kept), said).toBe(recipeText(shop().kept));
      }
  });

  it('undo lets go of it, and takes back nothing else', () => {
    const s = shop();
    const n = s.kept.pieces.length;
    s.tap('tree', FRONT);
    s.liftNew('hedge', FRONT);
    s.carry(down(3, 3), FRONT, 0.3);
    s.undo();
    expect([s.carrying, s.kept.pieces.length, s.recipe.pieces.length]).toEqual([false, n + 1, n + 1]);
    s.drop();
    expect(s.kept.pieces).toHaveLength(n + 1);
    s.undo();
    expect(s.kept.pieces).toHaveLength(n);
  });

  it('whatever two hands do, there is always a real piece in hand, or none', () => {
    let seed = 3;
    const dice = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    const pick = <T>(of: readonly T[]): T => of[Math.floor(dice() * of.length)]!;
    for (let run = 0; run < 80; run++) {
      const s = new BuilderSession(pick(STARTS).recipe);
      for (let k = 0; k < 40; k++) {
        const hand = pick(['press', 'press', 'lift', 'fetch', 'carry', 'drop', 'cancel', 'undo']);
        if (hand === 'press') pick(Object.values(BUTTONS))(s);
        else if (hand === 'lift') s.lift(s.i);
        else if (hand === 'fetch') s.liftNew(pick(TILES).id, FRONT);
        else if (hand === 'carry') s.carry(down(dice() * 20 - 10, dice() * 20 - 10), FRONT, 0.3);
        else if (hand === 'drop') s.drop();
        else if (hand === 'cancel') s.cancel();
        else s.undo();
        expect(s.i < 0 || !!s.recipe.pieces[s.i], `run ${run}, step ${k}: ${hand}`).toBe(true);
      }
    }
  });
});

describe('a piece behind the building', () => {
  /** The eye in front and above, as the builder's view has it. */
  const EYE = [0, 22, -34] as const;
  const to = (x: number, y: number, z: number): Ray => ({
    from: [...EYE],
    dir: [x - EYE[0], y - EYE[1], z - EYE[2]],
  });
  const garden = () => {
    const s = new BuilderSession({
      ...STARTS.find((x) => x.id === 'shop')!.recipe,
      w: 24,
      d: 24,
      pieces: [
        { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24 } },
        { p: 'block', at: [0, 0, 0], o: { w: 8, d: 8, h: 6 } },
        { p: 'flat_tree', at: [0, 0, 7] },
      ],
    });
    s.select(2);
    return s;
  };
  const at = (s: BuilderSession) => s.recipe.pieces[2]!.at;

  it('goes about behind it as the finger does, and doesn’t come out through it', () => {
    const s = garden();
    s.lift(2, to(0, 0, 7));
    s.carry(to(0.1, 0, 7), FRONT, 0.15);
    expect(at(s)[2]).toBeCloseTo(7, 0);
    s.carry(to(2.5, 0, 8), FRONT, 0.15);
    expect(at(s)[0]).toBeCloseTo(2.5, 0);
    expect(at(s)[2]).toBeCloseTo(8, 0);
    s.drop();
    expect(at(s)[2]).toBeCloseTo(8, 0);
  });

  it('comes round to the front, by the side or down over it', () => {
    const s = garden();
    s.lift(2, to(0, 0, 7));
    s.carry(to(9, 0, 7), FRONT, 0.15);
    expect(at(s)[0]).toBeCloseTo(9, 0);
    // Out in the open: the walls are what they always were to it.
    s.carry(to(0, 1, -4), FRONT, 0.15);
    expect(at(s)[2]).toBeLessThan(-4);
    s.cancel();
    s.lift(2, to(0, 0, 7));
    s.carry(to(0, 1, -4), FRONT, 0.15);
    expect(at(s)[2]).toBeLessThan(-4);
  });

  it('one in front of it is put against its wall, as ever', () => {
    const s = garden();
    s.lift(2, to(0, 0, 7));
    s.carry(to(0, 0, -8), FRONT, 0.15);
    s.drop();
    s.lift(2, to(0, 0, -8));
    s.carry(to(0, 4, -4), FRONT, 0.15);
    expect(at(s)[2]).toBeLessThan(-4);
    expect(at(s)[1]).toBe(0);
  });
});

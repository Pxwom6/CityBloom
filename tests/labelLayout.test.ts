import { describe, expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { signOver } from '../src/render/matchDay';
import { LabelLayout, across, uprightAngle, type LabelView, type Spot } from '../src/client/labelLayout';

/** The street names move with their roads and keep off the towers (they lagged a few frames behind). */

/** A camera straight above (x, z), 2 px a metre on an 800 x 600 picture, over towers by their screen boxes. */
function above(x: number, z: number, towers: { x: number; z: number; r: number }[] = []): LabelView {
  const k = 2;
  return {
    width: 800,
    height: 600,
    project: (px, _y, pz) => ({ x: 400 + (px - x) * k, y: 300 + (pz - z) * k }),
    covered: (sx, sy) =>
      towers.some(
        (t) => Math.abs(x + (sx - 400) / k - t.x) < t.r && Math.abs(z + (sy - 300) / k - t.z) < t.r,
      ),
  };
}

const spot = (id: number, name: string, x: number, z: number): Spot => ({
  id,
  name,
  x,
  y: 0,
  z,
  tx: 1,
  tz: 0,
});
const nearest = (list: Spot[], x: number, z: number) =>
  [...list].sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));

describe('street names on the map', () => {
  it('a name moves with its road on every frame, not only when the names are chosen', () => {
    const l = new LabelLayout();
    l.choose([spot(1, 'Mill Lane', 0, 0)], above(0, 0));
    expect(l.place(above(0, 0))[0]).toMatchObject({ name: 'Mill Lane', x: 400, y: 300, angle: 0 });
    for (let i = 1; i <= 5; i++) expect(l.place(above(i, 0))[0]!.x).toBe(400 - 2 * i);
  });

  it('keeps its spot while that is on the screen, though another comes nearer the middle', () => {
    const l = new LabelLayout();
    const street = [spot(1, 'Mill Lane', 0, 0), spot(2, 'Mill Lane', 150, 0)];
    for (let x = 0; x <= 190; x += 10) {
      l.choose(nearest(street, x, 0), above(x, 0));
      expect(
        l.place(above(x, 0)).map((p) => p.id),
        `at ${x}`,
      ).toEqual([1]);
    }
    // Off the edge: now the next one has it.
    l.choose(nearest(street, 210, 0), above(210, 0));
    expect(l.place(above(210, 0)).map((p) => p.id)).toEqual([2]);
  });

  it('is not written across a building: the street’s next spot has the name, or none', () => {
    const l = new LabelLayout();
    const street = [spot(1, 'Mill Lane', 0, 0), spot(2, 'Mill Lane', 80, 0)];
    const tower = { x: 0, z: 0, r: 12 };
    l.choose(street, above(0, 0, [tower]));
    expect(l.place(above(0, 0)).map((p) => p.id)).toEqual([2]);
    l.choose(street, above(0, 0, [tower, { x: 80, z: 0, r: 12 }]));
    expect(l.place(above(0, 0))).toEqual([]);
    // A tower over one end of the name is enough.
    l.choose([street[0]!], above(0, 0, [{ x: 12, z: 0, r: 3 }]));
    expect(l.place(above(0, 0))).toEqual([]);
  });

  it('names each street once, ten at most, and never upside down', () => {
    const l = new LabelLayout();
    const many = Array.from({ length: 30 }, (_, i) =>
      spot(i, `Road ${i >> 1}`, (i % 6) * 40 - 100, i * 6 - 90),
    );
    l.choose(many, above(0, 0));
    const names = l.place(above(0, 0)).map((p) => p.name);
    expect(names).toHaveLength(10);
    expect(new Set(names).size).toBe(10);
    for (let a = 0; a < 360; a += 7) {
      const r = (a * Math.PI) / 180;
      expect(Math.abs(uprightAngle(Math.cos(r), Math.sin(r)))).toBeLessThanOrEqual(90);
    }
  });
});

describe('two names on the picture', () => {
  it('are never written across each other: the nearer street has the place', () => {
    const l = new LabelLayout();
    // (Two streets 8 px apart, as they lie when seen from low down.)
    const streets = [spot(1, 'Sycamore Way', 0, 0), spot(2, 'Cypress Road', 10, 4)];
    l.choose(streets, above(0, 0));
    expect(l.place(above(0, 0)).map((p) => p.name)).toEqual(['Sycamore Way']);
    // With another good spot along it, the second street is named there.
    l.clear();
    l.choose([...streets, spot(3, 'Cypress Road', 90, 4)], above(0, 0));
    expect(l.place(above(0, 0)).map((p) => p.id)).toEqual([1, 3]);
  });

  it('may stand side by side, and cross only where neither has its letters', () => {
    const at = (x: number, y: number, angle: number) => ({ id: 0, name: 'Badger Road', x, y, angle });
    expect(across(at(0, 0, 0), at(0, 10, 0))).toBe(true);
    expect(across(at(0, 0, 0), at(0, 20, 0))).toBe(false);
    expect(across(at(0, 0, 0), at(0, 0, 90))).toBe(true);
    expect(across(at(0, 0, 0), at(56, 0, 90))).toBe(false);
    expect(across(at(0, 0, 0), at(90, 0, 0))).toBe(false);
  });
});

describe('a sign over the map', () => {
  // City Life's cup final had "Badger Road" written across its scoreboard.
  it('covers what is behind it on the picture, and nothing beside it or once the camera turns away', () => {
    const camera = new PerspectiveCamera(40, 1.6, 1, 5000);
    camera.position.set(0, 100, 200);
    camera.lookAt(0, 30, 0);
    camera.updateMatrixWorld();
    const board = { position: new Vector3(0, 30, 0), scale: new Vector3(60, 16, 1) };
    const at = (x: number, y: number) => {
      // (A point on the board's own plane, as it faces the camera.)
      const p = new Vector3(x, y, 0).applyQuaternion(camera.quaternion).add(board.position);
      const s = p.project(camera);
      return signOver(board, s.x, s.y, camera);
    };
    expect(at(0, 0)).toBe(true);
    expect(at(29, 7)).toBe(true);
    expect(at(-29, -7)).toBe(true);
    expect(at(31, 0)).toBe(false);
    expect(at(0, 9)).toBe(false);
    camera.lookAt(0, 100, 400);
    camera.updateMatrixWorld();
    expect(signOver(board, 0, 0, camera)).toBe(false);
  });
});

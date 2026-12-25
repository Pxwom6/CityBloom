import { PerspectiveCamera } from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Tags, type TagWants } from '../src/street/mates/tags';

/** As much of a page as the names use. */
const element = () => {
  const el = {
    ...{ className: '', textContent: '', hidden: false, offsetWidth: 96, children: [] as unknown[] },
    dataset: {} as Record<string, string>,
    style: { setProperty() {}, display: '', transform: '' },
    appendChild: (c: unknown) => el.children.push(c),
    insertBefore: (c: unknown) => el.children.push(c),
    remove() {},
  };
  return el;
};
beforeEach(() => vi.stubGlobal('document', { createElement: element, body: element() }));
afterEach(() => vi.unstubAllGlobals());

/** An iPhone held sideways, the player's eye looking along x from the origin. */
const [W, H] = [844, 390];
function picture() {
  const camera = new PerspectiveCamera(60, W / H, 0.1, 3000);
  camera.position.set(0, 2, 0);
  camera.lookAt(10, 0.8, 0);
  camera.updateMatrixWorld(true);
  const host = element();
  const tags = new Tags({ parentElement: host, nextSibling: null } as unknown as HTMLCanvasElement);
  const layer = host.children[0] as { children: unknown[] };
  const show = (people: [x: number, z: number][], from = 0) => {
    tags.update(
      people.map(([x, z], k): TagWants => {
        const off = Math.hypot(x, z);
        return {
          id: from + k + 1,
          name: `P${k}`,
          colour: '#fff',
          x,
          y: 2,
          z,
          note: '20 m',
          edge: true,
          dim: false,
          off,
        };
      }),
      ...([camera, W, H, 0] as const),
    );
    return tags.shown();
  };
  const turned = () => {
    const tag = layer.children[0] as { children: { className: string; style: { transform: string } }[] };
    const arrow = tag.children.find((c) => c.className === 'mate-arrow')!;
    return Number(/rotate\((.*)rad\)/.exec(arrow.style.transform)![1]);
  };
  return { show, turned, tags };
}

describe('names in the street', () => {
  it('stand over whoever is in the picture', () => {
    const { show } = picture();
    const t = show([[20, 0]])[1]!;
    expect(t.edge).toBe(false);
    expect(t.x).toBeCloseTo(W / 2, 3);
  });

  it('point at the others from the sides, above the thumbs and never over the player', () => {
    const { show } = picture();
    for (let a = 0; a < 360; a += 7) {
      const t = show([[Math.cos(a / 57.3) * 40, Math.sin(a / 57.3) * 40]])[1]!;
      if (!t.edge) continue;
      expect(t.y).toBeLessThanOrEqual(H / 2);
      expect(t.y).toBeGreaterThanOrEqual(74);
      expect(Math.abs(t.x - W / 2)).toBeGreaterThan(250);
      // The side they are on: z is to the right of somebody who looks along x.
      const z = Math.sin(a / 57.3);
      if (Math.abs(z) > 0.3) expect(Math.sign(t.x - W / 2)).toBe(Math.sign(z));
    }
  });

  it('have an arrow that points outwards for the side, and down for behind', () => {
    const { show, turned } = picture();
    const arrow = (x: number, z: number) => {
      expect(show([[x, z]])[1]!.edge).toBe(true);
      return turned();
    };
    // (0 points to the right, a quarter turn down. The camera looks down a little, as it does behind a player.)
    for (const far of [8, 150]) {
      expect(arrow(0.2 * far, far)).toBeCloseTo(0, 1);
      expect(arrow(0.2 * far, -far)).toBeCloseTo(Math.PI, 1);
      expect(arrow(-far, 0.2 * far)).toBeCloseTo(Math.PI / 2 - 0.2, 1);
      expect(arrow(-far, -0.2 * far)).toBeCloseTo(Math.PI / 2 + 0.2, 1);
    }
  });

  it('do not flutter from side to side for a friend straight behind', () => {
    const { show } = picture();
    const was = show([[-30, 6]])[1]!.x;
    for (const z of [1, -1, 0.5, -0.5]) expect(show([[-30, z]])[1]!.x).toBe(was);
    expect(show([[-30, -9]])[1]!.x).toBeLessThan(was);
  });

  it('never lie on each other, and the nearest have the first pick', () => {
    const { show } = picture();
    const seven = show([8, 9, 10, 11, 12, 13, 14].map((m) => [-m, m * 0.7] as [number, number]));
    const ys = Object.values(seven).map((t) => t.y);
    expect(ys.length).toBeGreaterThan(2);
    for (const [k, a] of ys.entries())
      for (const b of ys.slice(k + 1)) expect(Math.abs(a - b)).toBeGreaterThanOrEqual(31);
    expect(Object.keys(seven)[0]).toBe('1');
  });

  it('never lie under a button, wherever their friend goes', () => {
    const { show, tags } = picture();
    // The big buttons of an iPhone held sideways, driver at the wheel: two small ones, an offer, Hop out, the pedals.
    const box = (left: number, top: number, wide: number, high: number) => {
      return { left, top, right: left + wide, bottom: top + high };
    };
    tags.around = [
      box(638, 12, 48, 48),
      box(692, 12, 48, 48),
      box(670, 120, 120, 48),
      box(680, 180, 110, 48),
      box(620, 290, 66, 66),
      box(700, 280, 84, 84),
      box(12, 12, 90, 48),
    ];
    for (let far = 6; far < 60; far += 9)
      for (let a = 0; a < 360; a += 3) {
        const t = show([[Math.cos(a / 57.3) * far, Math.sin(a / 57.3) * far]])[1]!;
        for (const b of tags.around) {
          const over = t.x + 48 > b.left && t.x - 48 < b.right && t.y > b.top && t.y - 27 < b.bottom;
          expect(over, `${far} m off at ${a}°, by the button at ${b.left},${b.top}`).toBe(false);
        }
        expect(t.x).toBeGreaterThan(48);
        expect(t.x).toBeLessThan(W - 48);
      }
  });
});

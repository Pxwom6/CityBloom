import { PerspectiveCamera } from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Tags, type Cover, type TagWants } from '../src/street/mates/tags';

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
  const show = (people: [x: number, z: number, y?: number][], from = 0, ...under: (Cover | null)[]) => {
    tags.update(
      people.map(([x, z, y = 2], k): TagWants => {
        const off = Math.hypot(x, z);
        return {
          id: from + k + 1,
          name: `P${k}`,
          colour: '#fff',
          x,
          y,
          z,
          note: '20 m',
          edge: true,
          dim: false,
          off,
        };
      }),
      ...([camera, W, H, 0, under.filter((c) => !!c)] as const),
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

  it('step out from under a card, to the nearer side of it that has room', () => {
    const { show } = picture();
    const at = show([[20, 0]])[1]!;
    const half = 96 / 2;
    const card = (left: number, right: number, top = at.y - 60, bottom = at.y + 10): Cover => ({ left, right, top, bottom }); // prettier-ignore
    const x = (c: Cover) => show([[20, 0]], 0, c)[1]!.x;
    // Beside it: left of one that reaches further to the right, and the other way about.
    expect(x(card(400, 800))).toBeCloseTo(400 - 8 - half);
    expect(x(card(100, 440))).toBeCloseTo(440 + 8 + half);
    // One it can only pass on the right; and one with no room on either side of it: below, one under the other.
    expect(x(card(90, 500))).toBeCloseTo(500 + 8 + half);
    const wide = card(60, 790);
    const [a, b] = Object.values(show([[20, 0], [22, 0]], 0, wide)); // prettier-ignore
    expect(a!.x).toBeCloseTo(at.x);
    expect(a!.y).toBeGreaterThan(wide.bottom + 28);
    expect(b!.y).toBeGreaterThanOrEqual(a!.y + 28);
    // Nor under the bar at the top, or a notice that has just come up below the card.
    const bar: Cover = { left: 0, right: W, top: 0, bottom: at.y - 20 };
    expect(show([[20, 0]], 0, bar)[1]!.y).toBeGreaterThanOrEqual(bar.bottom + 28);
    const notice = card(20, 820, wide.bottom + 6, wide.bottom + 50);
    expect(show([[20, 0]], 0, wide, notice)[1]!.y).toBeGreaterThanOrEqual(notice.bottom + 28);
    // And never on top of one that stands there by itself.
    const near = card(60, 790, at.y - 120, at.y - 40);
    const two: [number, number, number][] = [
      [20, 0, 2],
      [20, 0, 5],
    ];
    expect(show(two)[2]!.y).toBeLessThan(near.bottom);
    const [own, sent] = Object.values(show(two, 0, near));
    expect(own!.y).toBeCloseTo(at.y);
    expect(sent!.y).toBeGreaterThanOrEqual(own!.y + 28);
    // One that isn't over it leaves it alone.
    expect(x(card(400, 800, 0, at.y - 60))).toBeCloseTo(at.x);
    expect(x(card(600, 800))).toBeCloseTo(at.x);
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

  it('keep above the buttons under a thumb, where those reach up', () => {
    const { show } = picture();
    // Three behind on the right, and "Ride with Ada" over "Call a car" (as at the foot of a wheel).
    const three: [number, number][] = [
      [-10, 20],
      [-12, 24],
      [-14, 28],
    ];
    const offer: Cover = { left: 665, right: 797, top: 150, bottom: 200, thumb: true };
    const at = Object.values(show(three, 0, offer));
    expect(at).toHaveLength(3);
    for (const t of at) {
      expect(t.x).toBeGreaterThan(W / 2);
      expect(t.y).toBeLessThanOrEqual(146);
      expect(t.y).toBeGreaterThanOrEqual(74);
    }
    // On the other side they are where they always are; and a name in the picture isn't sent anywhere by one.
    expect(show([[-10, -20]], 10, offer)[11]!.y).toBeCloseTo(show([[-10, -20]], 10)[11]!.y);
    const wide: Cover = { left: 300, right: 800, top: 0, bottom: 390, thumb: true };
    expect(show([[20, 0]], 20, wide)[21]!).toEqual(show([[20, 0]], 20)[21]!);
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

  it('two who stand side by side: one name over the other, and the same one however they shuffle', () => {
    const { show } = picture();
    const one = show([[12, 0]])[1]!;
    for (const [near, far] of [
      [12, 12.2],
      [12.2, 12],
    ] as const) {
      const at = show([
        [near, -0.3],
        [far, 0.3],
        [12.1, 0],
      ]);
      const ys = [at[1]!.y, at[2]!.y, at[3]!.y];
      // (The first where it always is.)
      expect(ys[0]).toBeCloseTo(one.y, -1);
      expect(ys[0]! - ys[1]!).toBeGreaterThan(27);
      expect(ys[1]! - ys[2]!).toBeGreaterThan(27);
    }
    // Apart again, each over whom it belongs to.
    const apart = show([
      [12, -5],
      [12, 5],
    ]);
    expect(Math.abs(apart[1]!.y - apart[2]!.y)).toBeLessThan(3);
  });

  it('of two in one van are both read, where a button is in the way of the upper one', () => {
    const { show, tags } = picture();
    const buttons = [
      { left: 48, top: 12, right: 138, bottom: 60 },
      { left: 145, top: 12, right: 242, bottom: 60 },
      { left: 250, top: 12, right: 315, bottom: 60 },
    ];
    tags.around = buttons;
    let moved = 0;
    for (let z = -9; z < -2; z += 0.25)
      for (let y = 3; y < 8; y += 0.25) {
        const van: [number, number, number] = [12, z, y];
        for (let k = 0; k < 3; k++) show([van, van]);
        const [a, b] = Object.values(show([van, van]));
        if (a!.edge || b!.edge) continue;
        const apart = Math.abs(a!.y - b!.y) >= 28 || Math.abs(a!.x - b!.x) >= 96;
        expect(apart, `at ${z}, ${y} high: ${JSON.stringify([a, b])}`).toBe(true);
        if (Math.abs(a!.x - b!.x) > 1) moved++;
        for (const t of [a!, b!])
          for (const o of buttons)
            expect(t.x + 48 > o.left && t.x - 48 < o.right && t.y > o.top && t.y - 27 < o.bottom).toBe(false);
      }
    expect(moved).toBeGreaterThan(3);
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
    // A card at the top as well (somebody asks them to a race), which is stepped round as one.
    const card = box(270, 60, 300, 110);
    for (const under of [null, card])
      for (let far = 6; far < 60; far += 9)
        for (let a = 0; a < 360; a += 3) {
          const t = show([[Math.cos(a / 57.3) * far, Math.sin(a / 57.3) * far]], 0, under)[1]!;
          for (const b of under ? [under, ...tags.around] : tags.around) {
            const over = t.x + 48 > b.left && t.x - 48 < b.right && t.y > b.top && t.y - 27 < b.bottom;
            expect(over, `${far} m off at ${a}°, by what stands at ${b.left},${b.top}`).toBe(false);
          }
          expect(t.x).toBeGreaterThan(48);
          expect(t.x).toBeLessThan(W - 48);
        }
  });
});

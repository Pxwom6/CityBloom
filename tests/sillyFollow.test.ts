/** "Watch it": the camera keeps a flying saucer or a giant duck in the part of the picture no card covers. */
import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import type { View } from '../src/client/battleFollow';
import { SillyFollow, freePart, type Lens, type Watched } from '../src/client/sillyFollow';

const FOV = 45;
/** Over a hill that rises to the north, with a cliff down to the sea in the east. */
const ground = (x: number, z: number) => (x > 1000 ? 0 : Math.max(0, (1000 - z) * 0.08));
const pitch = (v: View) => {
  const t = Math.min(1, Math.max(0, (v.distance - 25) / 2575));
  return Math.min(1.52, Math.max(0.1, 0.32 + 0.68 * t * t * (3 - 2 * t) + v.tilt));
};
/** The game's own camera (`CameraController.apply`). */
function camera(v: View, aspect: number): PerspectiveCamera {
  const c = new PerspectiveCamera(FOV, aspect, 1, 10_000);
  const p = pitch(v);
  const y = ground(v.x, v.z);
  c.position.set(
    v.x + Math.sin(v.yaw) * Math.cos(p) * v.distance,
    y + Math.sin(p) * v.distance,
    v.z + Math.cos(v.yaw) * Math.cos(p) * v.distance,
  );
  c.lookAt(v.x, y, v.z);
  c.updateMatrixWorld();
  return c;
}
const half = Math.tan((FOV * Math.PI) / 360);

describe('Watch it', () => {
  // The bars and the card as they stand on a laptop, on a phone sideways and on one upright (px).
  const looks = {
    laptop: {
      size: [1280, 800],
      over: [
        [100, 1180, 8, 66],
        [424, 856, 76, 190],
        [190, 1090, 716, 792],
      ],
    },
    sideways: {
      size: [874, 402],
      over: [
        [116, 760, 4, 54],
        [4, 114, 192, 394],
        [514, 866, 64, 168],
      ],
    },
    upright: {
      size: [402, 874],
      over: [
        [8, 394, 60, 150],
        [8, 394, 158, 290],
        [0, 402, 790, 874],
      ],
    },
  } as const;

  for (const [name, { size, over }] of Object.entries(looks))
    for (const kind of ['ufo', 'duck'] as const)
      it(`a ${kind} is whole and clear of the card, ${name}`, () => {
        const [w, h] = size;
        const boxes = over.map(([left, right, top, bottom]) => ({ left, right, top, bottom }));
        const follow = new SillyFollow();
        follow.free = freePart(w, h, boxes);
        const lens: Lens = { pitch, ground, half, wide: (half * w) / h };
        const [tall, across] = kind === 'ufo' ? [62, 44] : [41, 45];
        const at = (x: number, z: number, a: number | null): Watched => ({
          x,
          y: ground(x, z) + tall / 2,
          z,
          tall,
          across,
          a,
        });
        const seen = (v: View, x: number, y: number, z: number) => {
          const p = new Vector3(x, y, z).project(camera(v, w / h));
          return { x: ((p.x + 1) / 2) * w, y: ((1 - p.y) / 2) * h };
        };
        const check = (v: View, x: number, z: number) => {
          const [foot, top] = [0, tall].map((y) => seen(v, x, ground(x, z) + y, z).y) as [number, number];
          // From side to side too, however it stands to the camera: up where a saucer flies, or at a duck's middle.
          const y = ground(x, z) + (kind === 'ufo' ? tall - 12 : tall / 2);
          const [c, s] = [(Math.cos(v.yaw) * across) / 2, (Math.sin(v.yaw) * across) / 2];
          const [left, right] = [seen(v, x - c, y, z + s).x, seen(v, x + c, y, z - s).x];
          expect(left, 'its left side').toBeGreaterThan(0);
          expect(right, 'its right side').toBeLessThan(w);
          expect(
            Math.max((foot - top) / h / follow.free.tall, (right - left) / w / follow.free.wide),
            'at least half the free height, or width',
          ).toBeGreaterThan(0.5);
          for (const y of [0, tall / 2, tall]) {
            const p = seen(v, x, ground(x, z) + y, z);
            expect(p.x).toBeGreaterThan(0);
            expect(p.x).toBeLessThan(w);
            expect(p.y).toBeGreaterThan(0);
            expect(p.y).toBeLessThan(h);
            for (const b of boxes)
              expect(p.x > b.left && p.x < b.right && p.y > b.top && p.y < b.bottom, `${name} ${y} m`).toBe(
                false,
              );
          }
        };
        const start = { x: 300, z: 300, distance: 700, yaw: 2.5, tilt: 0.3 };
        let view = follow.start(kind, at(900, 800, 1.1), start, lens);
        expect(view.distance).toBeLessThan(901);
        check(view, 900, 800);
        follow.sent(view);
        // It walks on, up the hill, and turns.
        for (let i = 1; i <= 60; i++) {
          view = follow.aim(at(900 + i, 800 - i * 2, 1.1 + i * 0.01), view, lens, 0.1, false)!;
          follow.sent(view);
        }
        check(view, 960, 680);
        // The player turns and zooms, and it stays; they move the map, and it lets go.
        view = follow.aim(
          at(960, 680, 1.7),
          { ...view, yaw: view.yaw + 0.4, distance: 260 },
          lens,
          0.1,
          true,
        )!;
        expect(view.distance).toBe(260);
        follow.sent(view);
        expect(follow.aim(at(960, 680, 1.7), { ...view, x: view.x + 40 }, lens, 0.1, true)).toBeNull();
        expect(follow.on).toBe(false);
      });
});

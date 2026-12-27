import { PerspectiveCamera, Raycaster, Vector2, Vector3 } from 'three';
import { aimEye } from '../../src/inside/eye';
import { Goings } from '../../src/inside/motion';
import { touched } from '../../src/inside/touch';
import { open } from './house';

/** An iPhone held upright, the part of it nothing covers, and how near a room is looked at then (`stage.ts`). */
const [W, H] = [390, 844];
const FREE = { x: 8, y: 163, w: 374, h: 643 };
const NEAR = Math.min(2.1, 1 + (FREE.h / FREE.w - 0.7) * 0.85);
const SPOTS = [0.5, 0.25, 0.75, 0.08, 0.92];

/**
 * What a finger can't get at in a room on a phone held upright, where a room is wider than the picture and goes along with
 * the player: from the door they come in by (`first`), and from nowhere at all, having walked to either side (`never`).
 */
export function outOfReach(design: string): { toys: number; first: string[]; never: string[] } {
  const { built, ground } = open(design);
  const go = new Goings(built.toys, built.cues);
  go.step(1 / 60, true);
  const c = new PerspectiveCamera();
  const seen = (toy: number, x: number, z: number): boolean => {
    aimEye(c, built, { yaw: built.yaw, tilt: 0.62, near: NEAR, at: { x, y: 0.7, z } }, W, H, FREE);
    const folds = built.walls.map((o) =>
      (c.position.x - o.mid[0]) * o.n[0] + (c.position.z - o.mid[1]) * o.n[1] < 0.3 ? 1 : 0,
    );
    const now = { hour: 15, folds, h: built.h, calm: false };
    return built.toys[toy]!.boxes.some(({ min, max }) => {
      const at = Array.from({ length: 8 }, (_, k) =>
        new Vector3(...([0, 1, 2].map((i) => (k & (1 << i) ? max : min)[i]!) as [number, number, number])).project(c),
      ).map((v) => [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H] as const); // prettier-ignore
      const span = (i: 0 | 1, t: number) => {
        const list = at.map((p) => p[i]);
        return Math.min(...list) + (Math.max(...list) - Math.min(...list)) * t;
      };
      return SPOTS.some((s) =>
        SPOTS.some((t) => {
          const [px, py] = [span(0, s), span(1, t)];
          if (px < FREE.x || px > FREE.x + FREE.w || py < FREE.y || py > FREE.y + FREE.h) return false;
          const ray = new Raycaster();
          ray.setFromCamera(new Vector2((px / W) * 2 - 1, 1 - (py / H) * 2), c);
          const hit = touched(built, go, now, ray.ray.origin.toArray(), ray.ray.direction.toArray());
          return !!hit && 'toy' in hit && hit.toy === toy;
        }),
      );
    });
  };
  const all = built.toys.map((_, i) => i);
  const first = all.filter((i) => !seen(i, ground.start.x, ground.start.z));
  const never = first.filter(
    (i) => ![-0.36, 0.36].some((x) => [0.2, -0.2].some((z) => seen(i, x * built.w, z * built.d))),
  );
  const names = (list: number[]) => list.map((i) => built.toys[i]!.name);
  return { toys: all.length, first: names(first), never: names(never) };
}

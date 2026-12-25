import { Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { JOINTS, PIVOT, poseAt, sizeOf } from '../../src/inside/figure';
import { stance } from '../../src/inside/stance';

const X = new Vector3(1, 0, 0);
const Z = new Vector3(0, 0, 1);
/** A turn by `a` about an axis through `p`, as three.js has it. */
const about = (axis: Vector3, p: readonly number[], a: number) =>
  new Matrix4()
    .makeTranslation(p[0]!, p[1]!, p[2]!)
    .multiply(new Matrix4().makeRotationAxis(axis, a))
    .multiply(new Matrix4().makeTranslation(-p[0]!, -p[1]!, -p[2]!));

describe('where everybody’s joints are', () => {
  it('is what turning them one after another comes to, whatever they do and however tall they are', () => {
    for (const pose of ['stand', 'jump', 'sit', 'lie', 'work', 'serve', 'dance', 'float'] as const)
      for (const [age, face, walk] of [
        [40, 30, 0],
        [6, -110, 0.8],
      ] as const) {
        const [at, k] = [[1.5, 0.2, -2.25], sizeOf(age)];
        const held = poseAt(pose, 12.3, 137, walk, 4.1);
        const root = new Matrix4()
          .makeTranslation(at[0]!, at[1]! + held.up * k, at[2]!)
          .multiply(new Matrix4().makeRotationY((face * Math.PI) / 180))
          .multiply(new Matrix4().makeScale(k, k, k));
        if (held.laid)
          root
            .multiply(new Matrix4().makeTranslation(0, 0.2, 0.75))
            .multiply(new Matrix4().makeRotationX(-Math.PI / 2));
        const turn = (on: Matrix4, j: number) => {
          const p = PIVOT[JOINTS[j]!];
          const [x, z] = held.turns[j]!;
          return on
            .clone()
            .multiply(about(X, p, x))
            .multiply(about(Z, p, z));
        };
        const body = turn(root, 0);
        const seen: number[] = [];
        stance(at, face, k, held, (j, m) => {
          seen.push(j);
          const want = !j ? body : turn(/^leg/.test(JOINTS[j]!) ? root : body, j);
          const e = want.elements;
          const flat = [0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14].map((n) => e[n]!);
          m.forEach((v, n) => expect(v, `${pose} ${JOINTS[j]} ${n}`).toBeCloseTo(flat[n]!, 9));
        });
        expect(seen).toEqual(JOINTS.map((_, j) => j));
      }
  });
});

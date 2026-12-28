import { Color, ShaderLib, type BufferGeometry, type InstancedMesh, type MeshLambertMaterial } from 'three';
import { describe, expect, it } from 'vitest';
import { Blobs } from '../src/street/blobs';
import { CLOSE_TO, Townsfolk } from '../src/street/people';
import { plainGeometry, PlainFolk } from '../src/street/plain';
import { BODY, personParts } from '../src/street/toys';

/** Everybody else out on foot, seen from the street: from close to as they are, and plainer further off. */
type Passer = Parameters<Townsfolk['update']>[0][number];
const shirt = new Color('#c94c4c');
const passer = (id: number, x: number, more: Partial<Passer & { sits: boolean }> = {}): Passer => ({
  ...{ id, x, y: 0, z: 0, heading: 0, shirt, indoors: undefined },
  ...more,
});
const me = { x: 0, z: 0, heading: 0, speed: 0, half: 0.3, wide: 0.3 };
const triangles = (g: BufferGeometry) => (g.index?.count ?? g.attributes.position!.count) / 3;

function street(phone: boolean) {
  const folk = new Townsfolk();
  folk.few = phone;
  const mesh = (name: string) => folk.group.getObjectByName(`street-people-${name}`) as InstancedMesh;
  return {
    folk,
    mesh,
    /** So many frames of a sixtieth: how many are drawn from close to, and how many plainer. */
    frame(list: readonly Passer[], frames = 2, eye = me, cam: { x: number; z: number } | null = null) {
      for (let i = 0; i < frames; i++) {
        folk.update(list, [], eye, { ...me, x: eye.x, z: eye.z }, 1 / 60, i / 60, new Blobs(), cam);
        folk.end();
      }
      return { close: mesh('rest').count, plain: mesh('plain').count };
    },
    cost: () =>
      folk.group.children.reduce((n, c) => {
        const m = c as InstancedMesh;
        return n + (m.visible ? m.count * triangles(m.geometry) : 0);
      }, 0),
  };
}

describe('people in the street', () => {
  it('on a phone the nearest few are as from close to, and all the others plainer, whoever hands them over', () => {
    const { frame, cost } = street(true);
    const crowd = Array.from({ length: 40 }, (_, i) => passer(i + 1, 2 + ((i * 17) % 40) * 0.6));
    expect(frame(crowd)).toEqual({ close: CLOSE_TO.phone.most, plain: 34 });
    // (All forty as from close to were 89,000.)
    expect(cost()).toBeLessThan(22_000);
    // Never more of them than that, however they walk about; and always nearly as many.
    for (let i = 0; i < 90; i++) {
      const about = crowd.map((p, k) => ({ ...p, x: p.x + Math.sin(i / 9 + k) * 1.5 }));
      const { close } = frame(about, 1);
      if (i < 2) continue;
      expect(close).toBeLessThanOrEqual(CLOSE_TO.phone.most + 1);
      expect(close).toBeGreaterThanOrEqual(CLOSE_TO.phone.most - 2);
    }
    // Nobody near: nobody of those.
    expect(frame([passer(1, 30), passer(2, 50)])).toEqual({ close: 0, plain: 2 });
    expect(cost()).toBeLessThan(700);
  });

  it('it is the camera they are near to, not the player it looks at; and nobody behind it counts', () => {
    const { mesh, frame } = street(true);
    // The camera is in the middle of a crowd, and the player walks away from it. (Some stand beside it, out of the picture.)
    const by = (x: number, n: number) =>
      Array.from({ length: n }, (_, i) => passer(100 * (x + 50) + i, x, { z: i * 0.3 }));
    const beside = [1.5, 2, 2.5].map((z, i) => passer(9000 + i, -5, { z }));
    const [behind, before, beyond] = [by(-7, 8), by(-3.5, 5), by(6, 8)];
    frame([...beyond, ...behind, ...beside, ...before], 3, me, { x: -5, z: 0 });
    const at = mesh('rest').instanceMatrix.array;
    const xs = Array.from({ length: mesh('rest').count }, (_, i) => at[i * 16 + 12]!);
    expect(xs.filter((x) => Math.abs(x + 3.5) < 1)).toHaveLength(5);
    expect(xs.filter((x) => x < -4.5)).toHaveLength(0);
    expect(mesh('plain').count).toBe(18);
  });

  it('whoever is taken out of the way of the camera is not one of the few', () => {
    const { mesh, frame } = street(true);
    const between = Array.from({ length: 6 }, (_, i) => passer(10 + i, -2.5 + i * 0.2, { z: 0.1 * (i % 2) }));
    const others = Array.from({ length: 6 }, (_, i) => passer(20 + i, 1.5 + i * 0.4, { z: 2.2 }));
    const cam = { x: -4, z: 0 };
    const { close, plain } = frame([...between, ...others], 60, me, cam);
    // (Six are drawn. One who was seventh for a moment comes in once somebody is further off by a step.)
    expect(close + plain).toBe(6);
    expect(close).toBeGreaterThanOrEqual(CLOSE_TO.phone.most - 1);
    const at = mesh('rest').instanceMatrix.array;
    for (let i = 0; i < close; i++) expect(at[i * 16 + 14]).toBeCloseTo(2.2, 1);
  });

  it('their clothes are there before anybody comes near: made later, everybody near by went in black', () => {
    // (three.js ties a mesh up as it first finds it. One that throws a shadow and gets its colours in a frame without
    // shadows, as every other one is on a phone, never had them.)
    const { mesh, frame } = street(true);
    for (const name of ['shirt', 'hair']) expect(mesh(name).instanceColor?.count, name).toBe(220);
    const given = mesh('shirt').instanceColor;
    frame([passer(1, 3)]);
    expect(mesh('shirt').instanceColor).toBe(given);
    expect([...given!.array.slice(0, 3)]).toEqual(shirt.toArray().map(Math.fround));
  });

  it('a good computer draws a whole street of them from close to', () => {
    const { frame } = street(false);
    const crowd = Array.from({ length: 50 }, (_, i) => passer(i + 1, 2 + i * 0.7));
    expect(frame(crowd)).toEqual({ close: 50, plain: 0 });
  });

  it('nobody goes back and forth between the two on every step', () => {
    const { frame } = street(true);
    let [was, changes] = [frame([passer(1, 12.2)]).close, 0];
    expect(was).toBe(0);
    for (let i = 0; i < 120; i++) {
      const { close } = frame([passer(1, 11.9 + Math.sin(i) * 0.3)], 1);
      if (close !== was) changes++;
      was = close;
    }
    expect([was, changes]).toEqual([1, 1]);
  });

  it('the plainer one has the same outline: as tall, as wide, the same head, hands and shoes', () => {
    const near = personParts('#3a4150', '#dfae88', '#2e3138');
    const box = (at: [BufferGeometry, number, number][]) => {
      const b = { x: [9, -9], y: [9, -9], z: [9, -9] };
      for (const [g, dy, dz] of at) {
        const p = g.attributes.position!;
        for (let i = 0; i < p.count; i++)
          for (const [k, v] of [
            ['x', p.getX(i)],
            ['y', p.getY(i) + dy],
            ['z', p.getZ(i) + dz],
          ] as const)
            // prettier-ignore
            [b[k][0], b[k][1]] = [Math.min(b[k][0]!, v), Math.max(b[k][1]!, v)];
      }
      return [...b.x, ...b.y, ...b.z];
    };
    const full = box([
      [near.rest, 0, 0],
      [near.shirt, 0, 0],
      [near.hair, 0, 0],
      [near.arm, BODY.shoulder, BODY.arms],
      [near.arm, BODY.shoulder, -BODY.arms],
      [near.leg, BODY.hip, BODY.apart],
      [near.leg, BODY.hip, -BODY.apart],
    ]);
    const plain = plainGeometry();
    box([[plain, 0, 0]]).forEach((v, i) => expect(Math.abs(v - full[i]!), `side ${i}`).toBeLessThan(0.035));
    expect(triangles(plain)).toBeLessThan(340);
    // Every corner knows whose it is: the body or one of four limbs, in a colour of its own, the shirt's or the hair's.
    const parts = new Set(plain.attributes.aPart!.array);
    expect([...parts].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 8, 9, 10, 16]);
  });

  it('they sit on their chairs, walk, and wave back in either', () => {
    for (const x of [4, 20]) {
      const { folk, frame, mesh } = street(true);
      const pose = () => [...(mesh('plain').geometry.attributes.iPose!.array as Float32Array)].slice(0, 4);
      frame([passer(1, x, { sits: true })]);
      if (x > 9) {
        const [, , left, right] = pose();
        expect([left, right]).toEqual([1.5, 1.5]);
      }
      // One who walks has one leg before the other.
      const legs: number[] = [];
      for (let i = 0; i < 60; i++) {
        frame([passer(2, x + i * 0.025)], 1);
        if (x > 9) legs.push(pose()[2]!);
      }
      if (x > 9) expect(Math.max(...legs) - Math.min(...legs)).toBeGreaterThan(0.4);
      frame([passer(3, Math.min(x, 12.5))]);
      expect(folk.greet(0, 0)).toBeGreaterThan(0);
    }
  });

  it('the plainer ones are posed and painted by the graphics card, in the places three.js has for it', () => {
    const mat = new PlainFolk(4).mesh.material as MeshLambertMaterial;
    const { vertexShader, fragmentShader } = ShaderLib.lambert;
    const s = { uniforms: {}, vertexShader, fragmentShader };
    mat.onBeforeCompile(s as never, undefined as never);
    const main = s.vertexShader.slice(s.vertexShader.indexOf('void main()'));
    // (Its colour first, then its normal with the pose, then its place.)
    const order = [
      'vColor = vec4(color, 1.0)',
      'plainPose(plainAt, objectNormal)',
      'vec3 transformed = plainAt',
    ];
    const at = order.map((w) => main.indexOf(w));
    expect(Math.min(...at)).toBeGreaterThan(0);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    for (const chunk of ['color_vertex', 'beginnormal_vertex', 'begin_vertex'])
      expect(main).not.toContain(`#include <${chunk}>`);
    expect(s.vertexShader.split('{').length).toBe(s.vertexShader.split('}').length);
  });
});

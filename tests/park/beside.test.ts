import { Matrix4, PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { READY_COASTERS } from '../../src/data/park';
import { BACKS, HATS, SUITS } from '../../src/look/wardrobe';
import { PLAIN, type Look } from '../../src/look/look';
import type { Person } from '../../src/look/person';
import { FRONT } from '../../src/render/parkTrain';
import { asSeen, ASIDE, seated } from '../../src/seat/crew';
import { eyesOf, outwards, viewOf, type Eyes } from '../../src/seat/eyes';
import { coasterOf } from '../../src/sim/park/plan';

/**
 * Two in one car (src/seat/eyes.ts): whoever is beside a player is there to be seen, a shoulder and a hat, and never in
 * the way of the track, whatever they have on and whether their arms are up or not.
 */
const { track } = coasterOf(READY_COASTERS.find((r) => r.id === 'dipper')!.ring);
const eyes: Eyes = { at: new Vector3(), look: new Vector3(), up: new Vector3(), side: new Vector3() };
const AT = new Matrix4();

/**
 * How far in they come, over the nose of the car: 0 the middle of the picture, 1 its edge, more: they aren't in it. (Their
 * knees are lower, and in the car.)
 */
function covers(p: Person, aspect: number, across: number, up: number, time: number) {
  asSeen(p, track, 0, { row: 0, across: -across, up, time });
  p.group.updateMatrixWorld(true);
  eyesOf(track, 0, 0, across, FRONT.up.dipper, eyes);
  const cam = new PerspectiveCamera(viewOf(aspect, across), aspect, 0.12, 100);
  cam.position.copy(eyes.at);
  cam.up.copy(eyes.up);
  cam.lookAt(eyes.look.clone().applyAxisAngle(eyes.up, -outwards(across)).add(eyes.at));
  cam.updateMatrixWorld();
  const to = AT.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(p.group.matrixWorld);
  const at = p.mesh.geometry.attributes.position!;
  const bone = p.mesh.geometry.attributes.skinIndex!;
  const table = p.mesh.skeleton;
  table.update();
  const e = table.boneTexture.image.data as Float32Array;
  const side = -Math.sign(across);
  const m = to.elements;
  // Each corner in the picture's own numbers (x, y and what they are divided by).
  const flat = new Float32Array(at.count * 3);
  for (let i = 0; i < at.count; i++) {
    const [x, y, z, b] = [at.getX(i), at.getY(i), at.getZ(i), bone.getX(i) * 16];
    const on = [0, 1, 2].map((r) => e[b + r]! * x + e[b + 4 + r]! * y + e[b + 8 + r]! * z + e[b + 12 + r]!);
    [0, 1, 3].forEach((r, k) => (flat[i * 3 + k] = m[r]! * on[0]! + m[r + 4]! * on[1]! + m[r + 8]! * on[2]! + m[r + 12]!)); // prettier-ignore
  }
  // (Some of its triangles are as large as the picture: looked at all over, not only at their corners.)
  let inmost = Infinity;
  const N = 5;
  for (let t = 0; t < at.count; t += 3)
    for (let a = 0; a <= N; a++)
      for (let b = 0; b <= N - a; b++) {
        const [i, j, k] = [a / N, b / N, (N - a - b) / N];
        const [x, y, w] = [0, 1, 2].map((r) => i * flat[t * 3 + r]! + j * flat[t * 3 + 3 + r]! + k * flat[t * 3 + 6 + r]!); // prettier-ignore
        if (w! > 0.12 && Math.abs(x!) < w! && y! < w! && y! > -0.5 * w!)
          inmost = Math.min(inmost, (x! / w!) * side);
      }
  return inmost;
}

/** The widest there are; on a helmet or a robot's head they are wider still. */
const WIDE = ['straw', 'horns', 'wizard'].map((w) => HATS.findIndex(([n]) => n === w));
const looks: [string, Look][] = [
  ...HATS.map(([n], hat): [string, Look] => [`hat ${n}`, { ...PLAIN, hat }]),
  ...SUITS.map(([n], suit): [string, Look] => [`suit ${n}`, { ...PLAIN, hat: 0, suit }]),
  ...SUITS.flatMap(([n], suit) =>
    WIDE.map((hat): [string, Look] => [`suit ${n} in ${HATS[hat]![0]}`, { ...PLAIN, hat, suit }]),
  ),
  ...BACKS.map(([n], back): [string, Look] => [`back ${n}`, { ...PLAIN, back }]),
];

/** Held sideways and upright, and a laptop; from either seat. */
const PICTURES = { sideways: 844 / 390, upright: 390 / 844, laptop: 1.6 };
const SEATS = [ASIDE, -ASIDE];

describe('somebody beside you', () => {
  it('leaves the middle half of the picture to the track, whatever they have on, arms up or down', () => {
    for (const [name, look] of looks) {
      const p = seated(look, '#d8433b');
      for (const [held, aspect] of Object.entries(PICTURES))
        for (const across of SEATS)
          for (const up of [0, 1])
            expect(covers(p, aspect, across, up, 1), `${name}, ${held}, arms ${up}`).toBeGreaterThan(0.5);
      p.dispose();
    }
  });

  it('is there to be seen: a shoulder and a hat at the edge, and their arm when it goes up', () => {
    for (const [name, look] of looks) {
      const p = seated(look, '#d8433b');
      for (const across of SEATS) {
        expect(covers(p, PICTURES.sideways, across, 0, 1), name).toBeLessThan(0.95);
        expect(covers(p, PICTURES.sideways, across, 1, 1), `${name}, arms up`).toBeLessThan(0.85);
      }
      p.dispose();
    }
  });
});

import { Matrix4, PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { READY_COASTERS } from '../../src/data/park';
import { BACKS, HATS, SUITS } from '../../src/look/wardrobe';
import { PLAIN, type Look } from '../../src/look/look';
import type { Person } from '../../src/look/person';
import { FRONT } from '../../src/render/parkTrain';
import { asSeen } from '../../src/seat/neighbour';
import { ASIDE, seated } from '../../src/seat/sit';
import { eyesOf, outwards, viewOf, type Eyes } from '../../src/seat/eyes';
import { coasterOf } from '../../src/sim/park/plan';

/**
 * Two in one car (src/seat/eyes.ts): whoever is beside a player is there to be seen, a shoulder and a hat, and never in
 * the way of the track, whatever they have on and whether their arms are up or not.
 */
const { track } = coasterOf(READY_COASTERS.find((r) => r.id === 'dipper')!.ring);
const eyes: Eyes = { at: new Vector3(), look: new Vector3(), up: new Vector3(), side: new Vector3() };
const AT = new Matrix4();

/** The picture is looked at in so many places, across and up. */
const GRID = [80, 36] as const;

/**
 * How far in they come, over the nose of the car: 0 the middle of the picture, 1 its edge, more: they aren't in it. (Their
 * knees are lower, and in the car.) And how much of the whole picture they are.
 */
function covers(p: Person, aspect: number, across: number, up: number, on = { track, s: 0 }) {
  asSeen(p, on.track, on.s, { row: 0, across: -across, up, time: 1 });
  p.group.updateMatrixWorld(true);
  eyesOf(on.track, on.s, 0, across, FRONT.up.dipper, eyes);
  const cam = new PerspectiveCamera(viewOf(aspect, across), aspect, 0.12, 100);
  cam.position.copy(eyes.at);
  cam.up.copy(eyes.up);
  cam.lookAt(eyes.look.clone().applyAxisAngle(eyes.up, -outwards(across)).add(eyes.at));
  cam.updateMatrixWorld();
  const m = AT.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(
    p.group.matrixWorld,
  ).elements;
  const at = p.mesh.geometry.attributes.position!;
  const bone = p.mesh.geometry.attributes.skinIndex!;
  p.mesh.skeleton.update();
  const e = p.mesh.skeleton.boneTexture!.image.data as Float32Array;
  // Each corner in the picture's own numbers: x, y and what they are divided by (less than nothing: behind the eye).
  const flat = new Float32Array(at.count * 3);
  for (let i = 0; i < at.count; i++) {
    const [x, y, z, b] = [at.getX(i), at.getY(i), at.getZ(i), bone.getX(i) * 16];
    const [X, Y, Z] = [0, 1, 2].map((r) => e[b + r]! * x + e[b + 4 + r]! * y + e[b + 8 + r]! * z + e[b + 12 + r]!); // prettier-ignore
    [0, 1, 3].forEach(
      (r, k) => (flat[i * 3 + k] = m[r]! * X! + m[r + 4]! * Y! + m[r + 8]! * Z! + m[r + 12]!),
    );
  }
  // Which places a face lies over: all three of its edges go round them the same way.
  const [W, H] = GRID;
  const seen = new Uint8Array(W * H);
  for (let t = 0; t < flat.length; t += 9) {
    const [a, b, c, d, f, g, h, k, l] = flat.subarray(t, t + 9) as unknown as number[] & { length: 9 };
    if (Math.max(c!, g!, l!) < 0.12) continue;
    const edges = [
      [f! * l! - g! * k!, g! * h! - d! * l!, d! * k! - f! * h!],
      [k! * c! - l! * b!, l! * a! - h! * c!, h! * b! - k! * a!],
      [b! * g! - c! * f!, c! * d! - a! * g!, a! * f! - b! * d!],
    ] as const;
    const whole = a! * edges[0][0] + b! * edges[0][1] + c! * edges[0][2];
    if (Math.abs(whole) < 1e-9) continue;
    // (Where it could be: all of the picture, if part of it is behind the eye.)
    const all = Math.min(c!, g!, l!) < 0.05;
    const span = (u: number, v: number, w: number, n: number) => {
      if (all) return [0, n - 1];
      const q = [u / c!, v / g!, w / l!];
      return [Math.max(0, Math.floor(((Math.min(...q) + 1) / 2) * n)), Math.min(n - 1, Math.floor(((Math.max(...q) + 1) / 2) * n))]; // prettier-ignore
    };
    const [x0, x1] = span(a!, d!, h!, W);
    const [y0, y1] = span(b!, f!, k!, H);
    for (let y = y0!; y <= y1!; y++)
      for (let x = x0!; x <= x1!; x++) {
        const [u, v] = [((x + 0.5) / W) * 2 - 1, ((y + 0.5) / H) * 2 - 1];
        if (edges.every((o) => (o[0] * u + o[1] * v + o[2]) / whole >= 0)) seen[y * W + x] = 1;
      }
  }
  let inmost = Infinity;
  let part = 0;
  const side = -Math.sign(across);
  seen.forEach((on, i) => {
    if (!on) return;
    part += 1 / seen.length;
    if (Math.floor(i / W) > H / 4) inmost = Math.min(inmost, (((i % W) + 0.5) / W) * 2 * side - side);
  });
  return { inmost, part };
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
            expect(covers(p, aspect, across, up).inmost, `${name}, ${held}, arms ${up}`).toBeGreaterThan(0.5);
      p.dispose();
    }
  });

  it('is there to be seen: a shoulder and a hat at the edge, and their arm when it goes up', () => {
    for (const [name, look] of looks) {
      const p = seated(look, '#d8433b');
      for (const across of SEATS) {
        expect(covers(p, PICTURES.sideways, across, 0).inmost, name).toBeLessThan(1);
        expect(covers(p, PICTURES.sideways, across, 1).inmost, `${name}, arms up`).toBeLessThan(0.85);
      }
      p.dispose();
    }
  });

  it('keeps to the edge all the way round, in bends to their side and over the top of a hill', () => {
    const some = ['suit penguin', 'hat top', 'hat straw', 'suit astro in straw', 'hat cap'];
    for (const { ring, id } of READY_COASTERS) {
      const { track } = coasterOf(ring);
      for (const name of some) {
        const p = seated(looks.find(([n]) => n === name)![1], '#d8433b');
        const parts: number[] = [];
        for (let k = 0; k < 40; k++) {
          const s = (k * track.length) / 40;
          const { inmost, part } = covers(p, PICTURES.sideways, SEATS[k % 2]!, 1, { track, s });
          expect(inmost, `${name} on ${id} at ${s.toFixed(0)} m`).toBeGreaterThan(0.35);
          expect(part, `${name} on ${id} at ${s.toFixed(0)} m`).toBeLessThan(0.18);
          parts.push(part);
        }
        // And there they are, for a good part of it.
        expect(parts.filter((q) => q > 0.005).length, `${name} on ${id}`).toBeGreaterThan(14);
        p.dispose();
      }
    }
  });
});

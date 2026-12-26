import {
  Color,
  DoubleSide,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Raycaster,
  ShaderLib,
  Vector3,
  type BufferGeometry,
} from 'three';
import { afterAll, describe, expect, it } from 'vitest';
import { VEHICLE_MODELS } from '../src/render/vehicles';
import { LAMP } from '../src/street/chunky';
import { OwnCar } from '../src/street/cars';
import { Fleet } from '../src/street/fleet';
import {
  CALLED,
  countOf,
  emptyGarage,
  GARAGE_KINDS,
  nextCalled,
  partsFor,
  recipeOf,
  ROOF,
  VEHICLES,
  wholeOf,
} from '../src/street/garage';
import { fleetMaterial, lampLit, noGlow, windowMaterial } from '../src/street/garageLook';
import { MIRRORS, mirrorsOf } from '../src/street/mirrors';
import { Figure } from '../src/street/people';
import { voiceOf } from '../src/street/sound';
import { FOLLOW } from '../src/street/shoulder';
import { carParts, manyPainted, type CarModel } from '../src/street/toys';

const shapeOf = (g: BufferGeometry) => ({
  at: g.getAttribute('position').array as Float32Array,
  of: g.index!.array as Uint16Array,
});

function box(g: BufferGeometry) {
  g.computeBoundingBox();
  return g.boundingBox!;
}

/** Edges that only one triangle has, and what the whole of it holds (m3). */
function skin(g: BufferGeometry) {
  const { at, of } = shapeOf(g);
  const key = (i: number) => [0, 1, 2].map((k) => Math.round(at[i * 3 + k]! * 2000)).join();
  const open = new Map<string, number>();
  let holds = 0;
  for (let t = 0; t < of.length; t += 3) {
    const [a, b, c] = [of[t]!, of[t + 1]!, of[t + 2]!];
    const [p, q, r] = [a, b, c].map((i) => [at[i * 3]!, at[i * 3 + 1]!, at[i * 3 + 2]!]) as [
      number[],
      number[],
      number[],
    ];
    holds +=
      (p[0]! * (q[1]! * r[2]! - q[2]! * r[1]!) -
        p[1]! * (q[0]! * r[2]! - q[2]! * r[0]!) +
        p[2]! * (q[0]! * r[1]! - q[1]! * r[0]!)) /
      6;
    for (const [i, j] of [
      [a, b],
      [b, c],
      [c, a],
    ] as const) {
      const [u, v] = [key(i), key(j)];
      if (u === v) continue;
      // (One way round and the other cancel out.)
      const [k, by] = u < v ? [`${u}|${v}`, 1] : [`${v}|${u}`, -1];
      open.set(k, (open.get(k) ?? 0) + by);
    }
  }
  return { open: [...open.values()].filter((n) => n).length, holds };
}

/** Its colours, those that cover most of it first. */
function colours(at: ArrayLike<number>, col: ArrayLike<number>, of?: ArrayLike<number>) {
  const by = new Map<string, number>();
  const n = of ? of.length : at.length / 3;
  for (let t = 0; t < n; t += 3) {
    const id = [t, t + 1, t + 2].map((k) => (of ? of[k]! : k));
    const p = id.map((i) => [at[i * 3]!, at[i * 3 + 1]!, at[i * 3 + 2]!]);
    const [u, v] = [1, 2].map((k) => p[k]!.map((w, i) => w - p[0]![i]!)) as [number[], number[]];
    const area = Math.hypot(
      u[1]! * v[2]! - u[2]! * v[1]!,
      u[2]! * v[0]! - u[0]! * v[2]!,
      u[0]! * v[1]! - u[1]! * v[0]!,
    );
    const c = [0, 1, 2].map((k) => Math.round(col[id[0]! * 3 + k]! * 100)).join();
    by.set(c, (by.get(c) ?? 0) + area);
  }
  return [...by].sort((a, b) => b[1] - a[1]).map(([c]) => c);
}

afterAll(emptyGarage);

describe('the garage', () => {
  for (const kind of GARAGE_KINDS)
    describe(kind, () => {
      const { size, seat, wheels } = recipeOf(kind);
      const water = VEHICLES[kind].on === 'water';

      it('keeps to its triangles: few from close by, very few from afar', () => {
        // (The everyday cars of the traffic have 2,300 each down there.)
        expect(countOf(kind, 'near')).toBeLessThanOrEqual(1700);
        expect(countOf(kind, 'far')).toBeLessThanOrEqual(560);
        expect(countOf(kind, 'far')).toBeGreaterThan(100);
      });

      it('is closed all over, its faces outwards', () => {
        const p = partsFor(kind);
        for (const g of [p.body, p.glass, p.wheel, ...p.moving.map((m) => m.shape)]) {
          if (!g.index!.count) continue;
          const { open, holds } = skin(g);
          expect(open).toBe(0);
          expect(holds).toBeGreaterThan(0);
        }
        for (const level of ['near', 'far'] as const) expect(skin(wholeOf(kind, level).solid).open).toBe(0);
      });

      it('is as big as it says, and stands on its wheels', () => {
        for (const level of ['near', 'far'] as const) {
          const b = box(wholeOf(kind, level).solid);
          // (A key, a plough's blade and a fishing rod stick out farther.)
          expect(b.max.x).toBeGreaterThan(size.half - 0.2);
          expect(b.min.x).toBeLessThan(0.2 - size.half);
          expect(b.max.y).toBeGreaterThan(size.tall - 0.6);
          if (!water) expect(Math.abs(b.min.y)).toBeLessThan(0.05);
        }
        if (wheels.axles.length) expect(box(partsFor(kind).wheel).max.y).toBeCloseTo(wheels.radius, 1);
      });

      it('has a place for whoever drives inside it', () => {
        const [x, y, z] = seat;
        expect(Math.abs(x)).toBeLessThan(size.half - 0.3);
        expect(Math.abs(z)).toBeLessThan(size.wide);
        // (Under a roof they have to fit: sitting they are 1.4 m from their feet's zero to their cap.)
        if (!['scooter', 'cabrio', 'motorboat', 'rowboat'].includes(kind))
          expect(y + 1.4).toBeLessThan(size.tall);
      });

      it('has its lamps in front and behind, on both its sides', () => {
        if (water || kind === 'scooter' || kind === 'tramMiddle') return;
        const g = wholeOf(kind, 'near').solid;
        const at = g.getAttribute('position').array;
        const lamp = g.getAttribute('aLamp').array;
        const seen = { front: new Set<number>(), back: new Set<number>() };
        for (let i = 0; i < lamp.length; i++) {
          const [px, pz] = [at[i * 3]!, at[i * 3 + 2]!];
          if (lamp[i] === LAMP.front) {
            expect(px).toBeGreaterThan(size.half * 0.55);
            seen.front.add(Math.sign(pz));
          } else if (lamp[i] === LAMP.back) {
            expect(px).toBeLessThan(-size.half * 0.55);
            seen.back.add(Math.sign(pz));
          }
        }
        expect([...seen.front]).toEqual(expect.arrayContaining([1, -1]));
        // (A tram's other end has its own white ones.)
        if (kind !== 'tram') expect([...seen.back]).toEqual(expect.arrayContaining([1, -1]));
      });

      it('has a name for a button, a horn, and a view from over its roof', () => {
        const v = VEHICLES[kind];
        expect(v.name.length).toBeLessThanOrEqual(16);
        expect(voiceOf(kind).horn).toMatch(/^horn/);
        // (The camera looks down a little, so it stands higher than the point it looks past.)
        expect(v.view.up + v.view.back * 0.17).toBeGreaterThan(Math.min(size.tall, 3.2) * 0.8);
        // (A tram is seen from inside, behind whoever drives it.)
        if (v.on === 'rails') expect(v.view.back).toBeLessThan(1);
        else expect(v.view.back).toBeGreaterThan(size.half);
      });
    });

  it('is the city as it was seen from above: as long, and in the same colours', () => {
    for (const kind of ['police', 'fire', 'ambulance', 'garbage', 'plough'] as const) {
      const m = VEHICLE_MODELS[kind]!;
      const xs = m.pos.filter((_, i) => i % 3 === 0);
      const long = Math.max(...xs) - Math.min(...xs);
      expect(Math.abs(long - recipeOf(kind).size.half * 2), kind).toBeLessThan(0.7);
      const far = wholeOf(kind, 'far').solid;
      const { at, of } = shapeOf(far);
      const mine = colours(at, far.getAttribute('color').array, of).slice(0, 5);
      // (The same colour, if a shade lighter: the city's models have the shade under their sills painted on.)
      const [its, ...ours] = [colours(m.pos, m.col)[0]!, ...mine].map((c) => c.split(',').map(Number));
      const same = ours.some((c) => {
        const by = Math.max(...c) / Math.max(...its!);
        return by > 0.8 && by < 1.25 && c.every((v, i) => Math.abs(v / by - its![i]!) <= 2);
      });
      expect(same, `${kind}: ${its!.join()} among ${mine.join(' ')}`).toBe(true);
    }
  });

  it('lets go of its shapes, and makes them again', () => {
    const was = wholeOf('taxi', 'near').solid;
    expect(wholeOf('taxi', 'near').solid).toBe(was);
    emptyGarage();
    expect(wholeOf('taxi', 'near').solid).not.toBe(was);
  });

  it('brings another each time one is called, in the player’s own colour where it takes paint', () => {
    const came = CALLED.map(() => nextCalled('#123456'));
    expect(new Set(came.map((c) => c.kind)).size).toBe(CALLED.length);
    for (const { kind, colour } of came) {
      expect(VEHICLES[kind].on).toBe('road');
      expect(colour).toBe(recipeOf(kind).paint ?? '#123456');
    }
    expect(came.filter((c) => c.colour === '#123456').length).toBeGreaterThanOrEqual(5);
  });

  it('can be boarded, driven, honked, left and put away, every one of them', () => {
    for (const kind of GARAGE_KINDS) {
      const car = new OwnCar(kind, '#4fa3d8');
      const who = new Figure({ shirt: '#2f7fd0' });
      car.seat(who);
      expect(who.group.parent).not.toBeNull();
      car.honk();
      car.body.wheel = 0.5;
      car.show(1 / 60, false);
      // (By day it has none; at night every one of them, a boat on the water too.)
      let lamps = 0;
      const lights = { night: 1, add: () => lamps++, shine: () => lamps++ };
      car.light(lights as never, true);
      expect(lamps, kind).toBeGreaterThan(0);
      car.leave();
      car.dispose();
      who.dispose();
      expect(car.group.parent).toBeNull();
    }
  });

  it('its blue lights go round for six seconds after the horn, or for as long as a job keeps them on', () => {
    const car = new OwnCar('fire', VEHICLES.fire.colour);
    const lamps = car.fit as unknown as { glow: { value: number[] } };
    /** How brightly they shone at most in a second, after `s` seconds. */
    const after = (s: number) => {
      for (let t = 0; t < s; t += 0.1) car.show(0.1, false);
      let most = 0;
      for (let t = 0; t < 1; t += 0.1) {
        car.show(0.1, false);
        car.light({ night: 0, add: () => undefined } as never, false);
        most = Math.max(most, lamps.glow.value[LAMP.blueA]!, lamps.glow.value[LAMP.blueB]!);
      }
      return most;
    };
    expect(after(0)).toBe(0);
    car.honk();
    expect(after(1)).toBeGreaterThan(1);
    expect(after(8)).toBe(0);
    car.beacons(true);
    expect(after(1)).toBeGreaterThan(1);
    expect(after(30)).toBeGreaterThan(1);
    car.beacons(false);
    expect(after(8)).toBe(0);
    car.beacons(true);
    car.show(0.1, false);
    car.leave();
    expect(after(1)).toBe(0);
    car.dispose();
  });

  it('has room on its roof where it says so, in front of the giraffe', () => {
    for (const [kind, [x, y]] of Object.entries(ROOF) as [keyof typeof VEHICLES, [number, number]][]) {
      const body = new Mesh(partsFor(kind).body, new MeshBasicMaterial());
      const down = new Vector3(0, -1, 0);
      const highs = [-0.45, 0, 0.45].flatMap((dx) =>
        [-0.45, 0, 0.45].map((z) => {
          const ray = new Raycaster(new Vector3(x + dx, 9, z), down);
          return ray.intersectObject(body)[0]!.point.y;
        }),
      );
      expect(Math.max(...highs), kind).toBeLessThan(y + 0.03);
      expect(Math.min(...highs), kind).toBeGreaterThan(y - 0.25);
    }
  });
});

describe('who is at the wheel', () => {
  const blocked = (body: Mesh, from: Vector3, to: Vector3) => {
    const way = to.clone().sub(from);
    const far = way.length();
    return new Raycaster(from, way.normalize(), 0, far - 0.05).intersectObject(body).length > 0;
  };
  const share = (n: boolean[]) => n.filter((b) => !b).length / n.length;

  it('can be seen through the windows from either side, in every one of them', () => {
    const everyday = ['sedan', 'hatch', 'van', 'truck'] as const;
    for (const kind of [...GARAGE_KINDS.filter((k) => k !== 'tramMiddle'), ...everyday]) {
      const parts = carParts(kind);
      const body = new Mesh(parts.body, new MeshBasicMaterial({ side: DoubleSide }));
      const [x, y, z] = parts.seat;
      for (const side of [1, -1]) {
        const seen = [-6, -3, 0, 3, 6].map((ahead) => {
          const from = new Vector3(x + ahead, 2, z + side * 8);
          return share(
            [1.4, 1.5, 1.6, 1.7].flatMap((h) =>
              [-0.12, 0, 0.12].map((d) => blocked(body, from, new Vector3(x + d, y + h, z))),
            ),
          );
        });
        const name = `${kind} from the ${side > 0 ? 'right' : 'left'}: ${seen.map((n) => n.toFixed(2)).join(' ')}`;
        expect(Math.max(...seen), name).toBeGreaterThan(0.9);
        expect(seen.reduce((a, b) => a + b) / seen.length, name).toBeGreaterThan(0.45);
      }
    }
  });

  it('or in the mirrors, from behind, where the player looks from', () => {
    for (const [kind, at] of Object.entries(MIRRORS) as [
      CarModel,
      readonly [number, number, number, number],
    ][]) {
      const [x, y, out, r] = at;
      const p = carParts(kind);
      const car = new OwnCar(kind, '#4488cc');
      const { back, up } = car.view ?? FOLLOW.car;
      car.dispose();
      const pitch = FOLLOW.car.pitch;
      const eye = new Vector3(-back * Math.cos(pitch), up - back * Math.sin(pitch), 0);
      const body = new Mesh(p.body, new MeshBasicMaterial({ side: DoubleSide }));
      for (const s of [1, -1]) {
        const face = [-0.4, -0.1, 0.2, 0.5].flatMap((h) =>
          [-0.3, 0, 0.3].map((d) => blocked(body, eye, new Vector3(x - r * 0.3, y + h * r, s * out + d * r))),
        );
        expect(share(face), kind).toBeGreaterThan(0.7);
      }
      const g = mirrorsOf(kind, { cap: '#d8433b', skin: '#e2b08a', hair: '#5b3a24' })!;
      expect(g.attributes.position!.count / 3).toBeLessThan(900);
      g.computeBoundingBox();
      // (No further out than a lamp post stands from the kerb.)
      expect(g.boundingBox!.max.z - p.wide, kind).toBeLessThan(1.05);
      g.dispose();
    }
    // Whatever has no mirrors has no roof between them and the view either, but for the tram: seen from inside.
    const open = GARAGE_KINDS.filter((k) => !MIRRORS[k] && k !== 'tramMiddle');
    expect(open.sort()).toEqual(['bubble', 'cabrio', 'motorboat', 'rowboat', 'scooter', 'tram']);
    for (const kind of open) {
      const { back, up } = VEHICLES[kind].view;
      const [x, y, z] = recipeOf(kind).seat;
      const eye = new Vector3(-back * Math.cos(-0.17), up + back * Math.sin(0.17), 0);
      const body = new Mesh(partsFor(kind).body, new MeshBasicMaterial());
      const cap = [1.6, 1.7].flatMap((h) =>
        [-0.1, 0, 0.1].map((d) => blocked(body, eye, new Vector3(x, y + h, z + d))),
      );
      expect(share(cap), kind).toBeGreaterThan(0.6);
    }
  });
});

describe('in the way', () => {
  it('each of them fades, by how long it is, whichever way it is drawn', () => {
    const lampy = new MeshLambertMaterial();
    lampLit(lampy, noGlow(), new Matrix4());
    const all = { lampy, fleet: fleetMaterial(noGlow(), partsFor('bus')), pane: windowMaterial(noGlow()) };
    for (const [name, m] of Object.entries({ ...all, traffic: manyPainted({ half: 4, wide: 1.2 }) })) {
      const s = {
        uniforms: {} as Record<string, { value: { x: number; y: number } }>,
        vertexShader: ShaderLib.lambert.vertexShader,
        fragmentShader: ShaderLib.lambert.fragmentShader,
      };
      m.onBeforeCompile(s as never, null as never);
      expect(s.vertexShader, name).toContain('vWhole = wholeOf(');
      expect(s.fragmentShader, name).toContain('if (vWhole <= dots(gl_FragCoord.xy)) discard;');
      const { x, y } = s.uniforms.uSize!.value;
      expect(x + y, name).toBeCloseTo({ fleet: partsFor('bus').half, traffic: 4 }[name] ?? 2.25, 5);
    }
  });
});

describe('a street full of them', () => {
  const at = (x: number) => ({ x, y: 0, z: 0, heading: 0, pitch: 0 });

  it('is two draw calls for a kind near by and one for a kind far off, however many there are', () => {
    const f = new Fleet();
    const kinds = ['taxi', 'police', 'fire', 'garbage', 'bus'] as const;
    f.begin(0, 0, false);
    for (let k = 0; k < 30; k++) f.add(kinds[k % 5]!, at(k * 9), 0.25, { level: k < 15 ? 'near' : 'far' });
    expect(f.count).toBe(30);
    const drawn = () => f.group.children.filter((o) => (o as unknown as { count: number }).count > 0).length;
    expect(drawn()).toBe(5 * 2 + 5);
    f.begin(0, 1, false);
    expect(drawn()).toBe(0);
    f.add('taxi', at(0));
    expect(drawn()).toBe(2);
    f.dispose();
    expect(f.group.children.length).toBe(0);
  });

  it('finds room for more than it began with, and keeps those it had', () => {
    const f = new Fleet();
    f.begin(0, 0, false);
    for (let k = 0; k < 40; k++) f.add('taxi', at(k), 0, { rolled: k, colour: new Color(k / 40, 0, 0) });
    const solid = f.group.children.find((o) => o.name === 'fleet-taxi-near') as unknown as {
      count: number;
      instanceMatrix: { array: Float32Array };
      instanceColor: { array: Float32Array };
      geometry: BufferGeometry;
    };
    expect(solid.count).toBe(40);
    for (const k of [0, 7, 8, 31, 39]) {
      expect(solid.instanceMatrix.array[k * 16 + 12]).toBe(k);
      expect(solid.geometry.getAttribute('aRun').array[k * 4]).toBe(k);
      expect(solid.instanceColor.array[k * 3]).toBeCloseTo(k / 40, 5);
    }
    f.dispose();
  });
});

import { existsSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { Skeleton, type Bone } from 'three';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanLook, LOOK } from '../relay/street';
import { rgbOf, USUAL_PAINT } from '../src/inside/colours';
import { RoomMaker } from '../src/inside/maker';
import { JOINTS, ROOM_BODY, STREET_BODY, type Body } from '../src/look/body';
import { dressed, type Dressed } from '../src/look/dressed';
import {
  accentOf,
  forgetLook,
  keepLook,
  listOf,
  myLook,
  PLAIN,
  put,
  readLook,
  sameLook,
  SIZES,
  SLOTS,
  surprise,
  type Look,
  type Slot,
} from '../src/look/look';
import { Person } from '../src/look/person';
import { Sewing, shaded } from '../src/look/sewing';
import {
  BACKS,
  DYE_NAMES,
  DYES,
  FACES,
  HAIR_DYES,
  HAIR_NAMES,
  HAIRS,
  HATS,
  LEGS,
  SHOES,
  SKINS,
  SUITS,
  TOPS,
} from '../src/look/wardrobe';
import { ROOF, sits } from '../src/street/cars';
import { Friend } from '../src/street/mates/friend';
import { carParts, type CarModel } from '../src/street/toys';

/** The wardrobe (docs/plans/street-looks.md): what a look is, what is kept and sent, and that nothing in it has a hole. */

const MINE = '#2f7fd0';
const LISTS = {
  hair: HAIRS,
  face: FACES,
  hat: HATS,
  top: TOPS,
  legs: LEGS,
  shoes: SHOES,
  back: BACKS,
  suit: SUITS,
};
const at = (slot: keyof typeof LISTS, id: string): number => {
  const n = (LISTS[slot] as readonly (readonly [string, string])[]).findIndex(([i]) => i === id);
  if (n < 0) throw new Error(`No ${id}`);
  return n;
};
/** Dice that fall the same way every time. */
const dice = (seed: number) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;

describe('a look', () => {
  it('goes there and back as a short list of small numbers', () => {
    const roll = dice(5);
    let look = PLAIN;
    for (let i = 0; i < 300; i++) {
      look = surprise({ ...look, skin: Math.floor(roll() * SIZES.skin) }, roll);
      const list = listOf(look);
      expect(list.length).toBeLessThanOrEqual(LOOK.slots);
      expect(Math.max(...list)).toBeLessThanOrEqual(LOOK.most);
      expect(readLook(JSON.parse(JSON.stringify(list)))).toEqual(look);
    }
  });

  it('is the plain person wherever a list makes no sense', () => {
    const junk = [
      null,
      undefined,
      7,
      'x',
      {},
      { length: 17 },
      [],
      [[]],
      Array(65).fill(1),
      Array(1e5).fill(0),
    ];
    for (const v of junk) expect(readLook(v)).toEqual(PLAIN);
    for (const bad of [-1, 1.5, NaN, Infinity, 1e9, '3', null, {}, [2], true])
      expect(readLook(SLOTS.map(() => bad))).toEqual(PLAIN);
    // One bad number is only that one thing's.
    const list = listOf({ ...PLAIN, hat: at('hat', 'duck'), suit: 2 });
    list[SLOTS.indexOf('suit')] = SIZES.suit;
    expect(readLook(list)).toEqual({ ...PLAIN, hat: at('hat', 'duck') });
    // A shorter one, from an older page: what it doesn't say is plain.
    expect(readLook([4, 3])).toEqual({ ...PLAIN, skin: 4, hair: 3 });
  });

  it('is passed on by a room as numbers or not at all', () => {
    const l = listOf({ ...PLAIN, hat: 5 });
    const w = { cap: '#112233', car: null };
    expect(cleanLook({ ...w, l })).toEqual({ ...w, l });
    for (const bad of [
      ...['x', 7, {}, [], ['<b>'], [-1], [0.5], [100], [null], [[1]], Array(25).fill(0)],
      ...[l.map(String), [...l, NaN]],
    ])
      expect(cleanLook({ ...w, l: bad })).toEqual(w);
    expect(JSON.stringify({ l }).length).toBeLessThan(70);
  });

  it('puts costumes on and takes them off again', () => {
    const was = { ...PLAIN, hat: at('hat', 'duck'), hatDye: 0, back: at('back', 'cape'), backDye: 3 };
    const dino = put(was, 'suit', at('suit', 'dino'));
    expect(dino).toMatchObject({ suit: at('suit', 'dino'), hat: 0, back: 0 });
    expect(put(dino, 'suit', 0, was)).toEqual(was);
    // A hat over a costume stays, and so does it through the next one.
    const topped = put(dino, 'hat', at('hat', 'top'));
    expect(put(topped, 'suit', at('suit', 'bee'))).toMatchObject({ hat: at('hat', 'top') });
    // Trousers aren't seen under one.
    expect(put(dino, 'legs', 2)).toMatchObject({ suit: 0, legs: 2 });
    // The duck is yellow, whatever the last hat was dyed.
    expect(put({ ...PLAIN, hatDye: 8 }, 'hat', at('hat', 'duck')).hatDye).toBe(0);
    expect(put({ ...PLAIN, hatDye: 8 }, 'hat', at('hat', 'beanie')).hatDye).toBe(8);
  });

  it('has hair that shows on every skin, until they choose its colour themselves', () => {
    const deep = put(PLAIN, 'skin', 9);
    expect(HAIR_NAMES[deep.hairDye]).toBe('Black');
    expect(put(deep, 'skin', 2)).toEqual({ ...PLAIN, skin: 2 });
    const ginger = put(PLAIN, 'hairDye', 4);
    expect(put(ginger, 'skin', 9).hairDye).toBe(4);
    // How bright a colour is, 0 to 255: the two are told apart on each of the twelve.
    const bright = (c: string) => shaded(c).reduce((sum, v, i) => sum + v * [0.3, 0.59, 0.11][i]!, 0);
    for (let n = 0; n < 12; n++) {
      const l = put(PLAIN, 'skin', n);
      expect(bright(SKINS[n]!) - bright(HAIR_DYES[l.hairDye]!), `skin ${n}`).toBeGreaterThan(9);
    }
  });

  it('has a name for every thing and every colour', () => {
    expect(DYE_NAMES).toHaveLength(DYES.length);
    expect(HAIR_NAMES).toHaveLength(HAIR_DYES.length);
    for (const list of Object.values(LISTS)) {
      const ids = list.map(([id]) => id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const [, name] of list) expect(name).toMatch(/^[A-Z]/);
    }
    for (const s of SLOTS) expect(SIZES[s], s).toBeLessThanOrEqual(LOOK.most + 1);
    expect(accentOf(PLAIN, MINE)).toBe('#d8433b');
    expect(accentOf({ ...PLAIN, hatDye: 0 }, MINE)).toBe(MINE);
  });
});

describe('on this device', () => {
  const kept = new Map<string, string>();
  beforeEach(() => {
    kept.clear();
    forgetLook();
    Object.assign(globalThis, {
      localStorage: {
        getItem: (k: string) => kept.get(k) ?? null,
        setItem: (k: string, v: string) => kept.set(k, v),
      },
    });
  });
  afterEach(() => {
    forgetLook();
    Reflect.deleteProperty(globalThis, 'localStorage');
  });

  it('is kept at once, and read again', () => {
    expect(myLook()).toEqual(PLAIN);
    const look = { ...PLAIN, hat: 3, suit: 2 };
    keepLook(look);
    expect(myLook()).toEqual(look);
    // (The same object until it changes: the street asks every frame.)
    expect(myLook()).toBe(myLook());
    forgetLook();
    expect(myLook()).toEqual(look);
  });

  it('is the plain person when what was kept is broken, or can’t be', () => {
    for (const bad of ['{', '"x"', '[99,99,99]', 'null']) {
      kept.set('citybloom.look', bad);
      forgetLook();
      expect(sameLook(myLook(), PLAIN), bad).toBe(true);
    }
    Reflect.deleteProperty(globalThis, 'localStorage');
    forgetLook();
    keepLook({ ...PLAIN, hat: 4 });
    expect(myLook().hat).toBe(4);
  });
});

// ---- the shapes

const [W, H] = [72, 132];
/** Seen from here (azimuth, up): all round, from above and from a little below. */
const FROM: readonly (readonly [number, number])[] = [
  ...[0, 45, 90, 135, 180, 225, 270, 315].map((a) => [a, 8] as const),
  ...[20, 110, 200, 290].map((a) => [a, 48] as const),
  ...[60, 240].map((a) => [a, -14] as const),
];

/**
 * Holes: how many of the spots where one sees them one looks at the inside of something, whose outside isn't there.
 * (Only the outsides of things are drawn: there one would see right through them.)
 */
function holes(d: Dressed): { share: number; worst: string } {
  const joints = d.parts.map((p) => p.joint);
  const seen = new Map<string, number>();
  let [all, bad] = [0, 0];
  const depth = new Float32Array(W * H);
  const front = new Float32Array(W * H);
  const who = new Int16Array(W * H);
  const wide = 1.9;
  const tall = (wide * H) / W;
  for (const [az, up] of FROM) {
    const [a, u] = [(az * Math.PI) / 180, (up * Math.PI) / 180];
    const to = [Math.sin(a) * Math.cos(u), Math.sin(u), Math.cos(a) * Math.cos(u)];
    const right = [Math.cos(a), 0, -Math.sin(a)];
    const top = [-Math.sin(a) * Math.sin(u), Math.cos(u), -Math.cos(a) * Math.sin(u)];
    depth.fill(-Infinity);
    front.fill(-Infinity);
    who.fill(-1);
    d.parts.forEach(({ part }, k) => {
      const { t } = part;
      for (let i = 0; i < t.length; i += 9) {
        const q = [0, 3, 6].map((o) => {
          const [x, y, z] = [t[i + o]!, t[i + o + 1]! - 1.05, t[i + o + 2]!];
          return [
            ((x * right[0]! + y * right[1]! + z * right[2]!) / wide + 0.5) * W,
            (0.5 - (x * top[0]! + y * top[1]! + z * top[2]!) / tall) * H,
            x * to[0]! + y * to[1]! + z * to[2]!,
          ] as const;
        });
        const [A, B, C] = q as [(typeof q)[0], (typeof q)[0], (typeof q)[0]];
        const area = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
        if (Math.abs(area) < 1e-9) continue;
        const out = area < 0;
        const [x0, x1] = [Math.min(A[0], B[0], C[0]), Math.max(A[0], B[0], C[0])];
        const [y0, y1] = [Math.min(A[1], B[1], C[1]), Math.max(A[1], B[1], C[1])];
        for (let y = Math.max(0, Math.ceil(y0 - 0.5)); y <= Math.min(H - 1, y1 - 0.5); y++)
          for (let x = Math.max(0, Math.ceil(x0 - 0.5)); x <= Math.min(W - 1, x1 - 0.5); x++) {
            const [px, py] = [x + 0.5, y + 0.5];
            const w0 = ((B[0] - px) * (C[1] - py) - (B[1] - py) * (C[0] - px)) / area;
            const w1 = ((C[0] - px) * (A[1] - py) - (C[1] - py) * (A[0] - px)) / area;
            const w2 = 1 - w0 - w1;
            if (w0 < 0 || w1 < 0 || w2 < 0) continue;
            const z = w0 * A[2] + w1 * B[2] + w2 * C[2];
            const n = y * W + x;
            if (out) front[n] = Math.max(front[n]!, z);
            else if (z > depth[n]!) {
              depth[n] = z;
              who[n] = k;
            }
          }
      }
    });
    for (let n = 0; n < W * H; n++) {
      if (front[n] === -Infinity && depth[n] === -Infinity) continue;
      all++;
      if (depth[n]! <= front[n]! + 0.012) continue;
      bad++;
      const name = `${joints[who[n]!]!} ${d.parts[who[n]!]!.part.c} from ${az}/${up}`;
      seen.set(name, (seen.get(name) ?? 0) + 1);
    }
  }
  const worst = [...seen].sort((x, y) => y[1] - x[1]).slice(0, 3);
  return { share: bad / Math.max(1, all), worst: worst.map(([k, n]) => `${k} (${n})`).join(', ') };
}

const wearing = (slot: Slot, n: number, more: Partial<Look> = {}): Look => ({
  ...PLAIN,
  hat: 0,
  back: 0,
  [slot]: n,
  ...more,
});

describe.each([
  ['the street’s', STREET_BODY],
  ['the rooms’', ROOM_BODY],
] as [string, Body][])('every thing on %s body', (_, body) => {
  it.each(Object.keys(LISTS) as (keyof typeof LISTS)[])(
    '%s: whole, sound, and not too much of it',
    (slot) => {
      const bad: string[] = [];
      LISTS[slot].forEach(([id], n) => {
        // (Hair under a hat is another cut of it.)
        const looks =
          slot === 'hair'
            ? [wearing(slot, n), wearing(slot, n, { hat: 1 }), wearing(slot, n, { hat: 10 })]
            : [wearing(slot, n)];
        if (slot === 'suit' && n)
          looks.push(wearing(slot, n, { hat: at('hat', 'top'), back: at('back', 'pack') }));
        for (const look of looks) {
          const d = dressed(look, body, MINE);
          let tris = 0;
          for (const { part } of d.parts) {
            tris += part.t.length / 9;
            if (part.t.some((v) => !Number.isFinite(v)) || part.n.some((v) => !Number.isFinite(v)))
              bad.push(`${id}: not a number`);
            if (part.n.length !== part.t.length) bad.push(`${id}: normals`);
          }
          // (A rim thinner than a spot is missed now and then: a quarter of a hundredth is no hole.)
          const h = holes(d);
          if (h.share > 0.0025)
            bad.push(`${id} (hat ${look.hat}): ${(h.share * 100).toFixed(2)} % holes: ${h.worst}`);
          if (tris > 6500) bad.push(`${id}: ${tris} triangles`);
          // Their feet are on the ground.
          let low = Infinity;
          for (const { part } of d.parts)
            for (let i = 1; i < part.t.length; i += 3) low = Math.min(low, part.t[i]!);
          if (low < -0.03 || low > 0.03) bad.push(`${id}: feet at ${low.toFixed(3)}`);
        }
      });
      expect(bad).toEqual([]);
    },
  );
});

describe('a person', () => {
  it('is one drawing, whatever they have on, and light enough for ten friends in a street', () => {
    const roll = dice(11);
    let [most, sum] = [0, 0];
    for (let i = 0; i < 60; i++) {
      const p = new Person(surprise(PLAIN, roll), MINE);
      let meshes = 0;
      p.group.traverse((o) => (meshes += 'isMesh' in o ? 1 : 0));
      expect(meshes).toBe(1);
      most = Math.max(most, p.triangles);
      sum += p.triangles;
      p.moved({ speed: 5, air: true, time: 1.5 });
      p.dispose();
    }
    expect(most).toBeLessThan(7500);
    expect(sum / 60).toBeLessThan(4800);
  });

  it('fits under every roof, or sticks out through it on purpose', () => {
    for (const model of Object.keys(ROOF) as CarModel[]) {
      const [under, over] = ROOF[model];
      expect(sits(1.75, ROOF[model])).toBe(0);
      const all = [
        ...HATS.map((_, n) => wearing('hat', n)),
        ...SUITS.map((_, n) => wearing('suit', n)),
        ...SUITS.map((_, n) => wearing('suit', n, { hat: at('hat', 'chef') })),
        ...HAIRS.map((_, n) => wearing('hair', n)),
      ];
      for (const look of all) {
        const { crown } = dressed(look, STREET_BODY, MINE);
        const y = sits(crown, ROOF[model]);
        const top = crown + y;
        expect(top <= under + 1e-6 || top >= over + 0.099, `${model} ${listOf(look)}: ${top}`).toBe(true);
        expect(y).toBeGreaterThan(-0.1);
        expect(y).toBeLessThan(0.37);
      }
    }
  });

  it('knows how high each car’s roof is', () => {
    for (const model of ['sedan', 'hatch', 'truck'] as const) {
      const c = carParts(model);
      const [x, y, z] = c.seat;
      const p = c.body.attributes.position!;
      const ix = c.body.index;
      const over: number[] = [];
      for (let i = 0; i < (ix ? ix.count : p.count); i += 3) {
        const v = [0, 1, 2].map((k) => (ix ? ix.getX(i + k) : i + k));
        const [ax, bx, cx] = v.map((k) => p.getX(k)) as [number, number, number];
        const [az, bz, cz] = v.map((k) => p.getZ(k)) as [number, number, number];
        const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
        if (Math.abs(d) < 1e-9) continue;
        const a = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d;
        const b = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d;
        if (a < 0 || b < 0 || a + b > 1) continue;
        over.push(a * p.getY(v[0]!) + b * p.getY(v[1]!) + (1 - a - b) * p.getY(v[2]!) - y);
      }
      const [under, top] = over.sort((a, b) => a - b).slice(-2) as [number, number];
      expect(under).toBeCloseTo(ROOF[model][0], 1);
      expect(top).toBeCloseTo(ROOF[model][1], 1);
    }
  });
});

describe('a friend', () => {
  const s = (doing: number): [number, number, number, number, number, number, number] => [
    1000,
    100,
    0,
    100,
    0,
    0,
    doing,
  ];
  const looks = (f: Friend) => f.look;

  it('is seen in what they say they wear, and as the plain person if it makes no sense', () => {
    const f = new Friend(3, MINE);
    expect(looks(f)).toBe(PLAIN);
    const look = { ...PLAIN, hat: at('hat', 'duck'), suit: at('suit', 'penguin') };
    f.hear({ t: 'st', from: 3, s: s(0), w: { cap: '#112233', car: null, l: listOf(look) } }, 1000);
    expect(looks(f)).toEqual(look);
    // At the wheel, in the same things.
    f.hear(
      { t: 'st', from: 3, s: s(5), w: { cap: '#112233', car: ['van', '#112233'], l: listOf(look) } },
      2000,
    );
    expect(looks(f)).toEqual(look);
    expect(f.car).not.toBeNull();
    f.hear({ t: 'st', from: 3, s: s(0), w: { cap: '#112233', car: null, l: [99, 99, 99, 99, 99] } }, 3000);
    expect(looks(f)).toEqual(PLAIN);
    f.hear({ t: 'st', from: 3, s: s(0), w: { cap: '#112233', car: null } }, 4000);
    expect(looks(f)).toEqual(PLAIN);
    f.dispose();
  });
});

describe('what it is made with', () => {
  it('moves on its joints as three’s own skeleton would', () => {
    const person = new Person({ ...PLAIN, hat: at('hat', 'whirl'), back: at('back', 'cape') }, MINE);
    const { skeleton } = person.mesh;
    const threes = new Skeleton(skeleton.joints as Bone[]);
    person.lean(0.3);
    person.joint('armL', 1.1, 0.2);
    person.joint('legR', -0.7);
    person.joint('head', 0.1, 0, 0.6);
    person.moved({ speed: 4, air: true, time: 0.08 });
    skeleton.update();
    threes.update();
    const table = skeleton.boneTexture.image.data as Float32Array;
    expect(threes.boneMatrices!.length).toBe(JOINTS.length * 16);
    threes.boneMatrices!.forEach((n, i) => expect(table[i], `number ${i}`).toBeCloseTo(n, 5));
    person.dispose();
  });

  it('puts a thing where a room’s own maker would, to the last corner', () => {
    const make = (m: RoomMaker | Sewing) => {
      const bit = () => m.part('#e4572e', (t) => t.push(0, 0, 0, 0.3, 0.1, 0, 0.1, 0.4, 0.2), { gloss: 0.7 });
      m.at({ at: [0.1, 1.2, -0.3], scale: 0.34 }, () => {
        bit();
        m.at({ at: [0.5, 0, 0.2], deg: 35, lean: 12, tip: -20, flip: true }, () => {
          bit();
          m.at({ deg: -70, flip: true, scale: 1.4 }, bit);
          m.part('#ffffff', (t) => t.push(0, 0, 0, 1, 0, 0, 0, 1, 0), { glow: 1, clear: true, crease: 0 });
        });
      });
      bit();
      return m.parts;
    };
    expect(make(new Sewing())).toEqual(make(new RoomMaker()));
  });

  it('is of colours a room reads the same way', () => {
    const colours = new Set<string>();
    for (const body of [STREET_BODY, ROOM_BODY])
      for (const [slot, list] of Object.entries(LISTS))
        list.forEach((_, n) => {
          for (const { part } of dressed({ ...PLAIN, [slot]: n }, body, MINE).parts) colours.add(part.c);
        });
    expect(colours.size).toBeGreaterThan(40);
    for (const c of colours) {
      expect(c).toMatch(/^#[0-9a-f]{6}(\++|-*)$/i);
      expect(shaded(c), c).toEqual(rgbOf(c, USUAL_PAINT));
    }
  });
});

describe('what the first page brings', () => {
  const src = join(import.meta.dirname, '../src');
  /** Every file reached from one by imports that aren't only types (a late part is asked for with `import()`). */
  const reach = (from: string): string[] => {
    const seen = new Set<string>();
    const follow = (file: string): void => {
      const name = relative(src, file);
      if (seen.has(name)) return;
      seen.add(name);
      const text = readFileSync(file, 'utf8');
      for (const [, to] of text.matchAll(/^(?:import|export) (?!type)(?:[^;]*?from )?'(\.[^']+)'/gms)) {
        const path = join(file, '..', to!);
        const found = [path, `${path}.ts`, `${path}.tsx`].find((f) => /\.tsx?$/.test(f) && existsSync(f));
        if (found) follow(found);
      }
    };
    follow(join(src, from));
    return [...seen];
  };
  const CLOTHES = /^(look|inside|ui\/inside|ui\/look|street)\//;

  it('has nobody’s clothes in it: they come with the street, a room or the wardrobe', () => {
    const first = reach('main.ts');
    expect(first).toContain('client/profile.ts');
    expect(first.filter((f) => CLOTHES.test(f))).toEqual([]);
    // (The same walk does find them where they are.)
    for (const late of ['late/wardrobe.ts', 'late/street.ts'])
      expect(reach(late), late).toContain('look/person.ts');
  });

  it('nor does the street bring the rooms, for all that both are dressed alike', () => {
    expect(reach('late/street.ts').filter((f) => /^(ui\/)?inside\//.test(f))).toEqual([]);
  });
});

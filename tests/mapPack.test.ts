import { deflateSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { ridgeMap } from '../scripts/lib/ridgeMap';
import { openPacked } from '../relay/mapGround';
import {
  GROUND_BYTES,
  MAP_WIRE,
  WIRE_CLIMATES,
  WIRE_LANDS,
  formatMapCode,
  fromBase64,
  makeMapCode,
  mapCodeProblem,
  parseMapCode,
  readHead,
  sumOf,
  toBase64,
  writeHead,
} from '../relay/mapWire';
import { FRIENDS_MAP, landHash, packMap, unpackMap } from '../src/client/mapPack';
import { CLIMATES } from '../src/data/climate';
import { MAP_PRESETS, type MapPreset } from '../src/data/world';
import { Rng, isSealed, sealSeed, seedFromString } from '../src/sim/rng';
import { Sim } from '../src/sim/sim';
import { mapFromGenerator, type MapData } from '../src/sim/terrain/customMap';
import { Terrain } from '../src/sim/terrain/terrain';

const lands = MAP_PRESETS.map((p) => p.id);
/** A land with something drawn on it in the editor: a hill, a lake, woods, ore, and its ways in moved. */
function drawn(preset: MapPreset, seed = 'rose cottage'): MapData {
  const sim = Sim.create({ editor: true }, mapFromGenerator(seed, preset, 'Kev’s secret island'));
  sim.testMode = true;
  let stroke = 1;
  for (const [brush, x, z] of [
    ['raise', 1500, 500],
    ['water', 900, 1500],
    ['forest', 600, 300],
    ['ore', 1300, 900],
  ] as const) {
    stroke++;
    for (let n = 0; n < 4; n++)
      sim.dispatch({ type: 'editMap', brush, points: [{ x, z }], radius: 120, stroke });
  }
  const highwayZ = sim.state.map!.highwayZ;
  sim.dispatch({ type: 'setMapEntry', entry: 'rail', z: highwayZ > 1000 ? highwayZ - 300 : highwayZ + 300 });
  sim.dispatch({ type: 'setMapInfo', climate: 'alpine' });
  return (sim.query({ type: 'exportMap' }) as { map: MapData }).map;
}
const changed = (b: Uint8Array, f: (b: Uint8Array) => void): Uint8Array => {
  const c = b.slice();
  f(c);
  return c;
};

describe('a map packed for a code', () => {
  it('comes back the same land to the centimetre, on every land, and small enough', () => {
    for (const map of [
      ...lands.map((p) => drawn(p)),
      ridgeMap(),
      mapFromGenerator('m', 'lakes', 'flat', true),
    ]) {
      const bytes = packMap(map)!;
      expect(bytes.length).toBeLessThan(MAP_WIRE.bytes);
      const back = unpackMap(bytes)!;
      for (const k of ['heights', 'trees', 'ore', 'oil'] as const) expect(back[k]).toEqual(map[k]);
      expect(back).toMatchObject({
        preset: map.preset,
        climate: map.climate,
        highwayZ: map.highwayZ,
        railZ: map.railZ,
      });
      expect(landHash(back)).toBe(landHash(map));
      // Passed on again it is the same bytes, so it keeps its code.
      expect(packMap({ ...back, name: 'Another name' })).toEqual(bytes);
    }
  });

  it('carries no words: not its name, nor the seed somebody typed', () => {
    const map = drawn('river');
    const bytes = packMap(map)!;
    const text =
      Buffer.from(bytes).toString('latin1') + Buffer.from(toBase64(bytes), 'base64').toString('utf16le');
    for (const word of ['Kev', 'secret', 'rose', 'cottage']) expect(text).not.toContain(word);
    const back = unpackMap(bytes)!;
    expect(back.name).toBe(FRIENDS_MAP);
    expect(isSealed(back.seed)).toBe(true);
    expect(JSON.stringify({ ...back, heights: 0, trees: 0, ore: 0, oil: 0 })).not.toMatch(/rose|cottage|Kev/);
    // The name makes no difference to the bytes, a different seed does.
    expect(packMap({ ...map, name: 'x' })).toEqual(bytes);
    expect(packMap({ ...map, seed: 'rose cottages' })).not.toEqual(bytes);
  });

  it('gives the same scenery, wind and ground water under a sealed seed', () => {
    for (const preset of lands) {
      const map = drawn(preset);
      const [a, b] = [map, unpackMap(packMap(map)!)!].map((m) => new Terrain(m.seed, m.preset, 2, m));
      expect(b!.groundwater).toEqual(a!.groundwater);
      expect(b!.gen.params).toEqual({ ...a!.gen.params, seed: sealSeed(map.seed) });
      for (const [x, z] of [
        [-300, 900],
        [2300, 1000],
        [1000, -500],
        [1500, 2600],
      ] as const)
        expect(b!.gen.height(x, z)).toBe(a!.gen.height(x, z));
    }
  });

  it('is refused if anything about it is wrong', () => {
    const map = drawn('coast');
    const good = packMap(map)!;
    expect(unpackMap(good)).not.toBeNull();
    const head = good.subarray(0, MAP_WIRE.head);
    const withGround = (raw: Uint8Array) => {
      const body = deflateSync(raw);
      const out = new Uint8Array(head.length + body.length);
      out.set(head);
      out.set(body, head.length);
      return out;
    };
    const bad: [string, Uint8Array][] = [
      ['nothing', new Uint8Array(0)],
      ['noise', Uint8Array.from({ length: 5000 }, (_, i) => (i * 7919) & 255)],
      ['a JPEG', Uint8Array.from({ length: 500 }, (_, i) => [0xff, 0xd8, 0xff, 0xe0][i] ?? 0)],
      ['cut short', good.subarray(0, good.length >> 1)],
      ['only the head', good.subarray(0, MAP_WIRE.head + 40)],
      ['another version', changed(good, (b) => (b[3] = 2))],
      ['a land there isn’t', changed(good, (b) => (b[4] = 200))],
      ['a climate there isn’t', changed(good, (b) => (b[5] = 6))],
      ['something in the spare bytes', changed(good, (b) => (b[6] = 1))],
      ['a highway off the map', changed(good, (b) => new DataView(b.buffer).setFloat64(8, -40, true))],
      ['a highway nowhere', changed(good, (b) => new DataView(b.buffer).setFloat64(8, NaN, true))],
      ['a railway off the map', changed(good, (b) => new DataView(b.buffer).setFloat64(16, 1e9, true))],
      ['one bit of its ground changed', changed(good, (b) => (b[good.length - 200]! ^= 4))],
      ['too little ground', withGround(new Uint8Array(1000))],
      ['ground that unpacks to 60 MB', withGround(new Uint8Array(60_000_000))],
      ['too big', new Uint8Array(MAP_WIRE.bytes + 1).fill(1)],
    ];
    for (const [what, bytes] of bad) expect(unpackMap(bytes), what).toBeNull();
  });

  it('stops a small one that unpacks into something huge as soon as it is too long', () => {
    // How far into a packed map anything looks.
    let read = 0;
    class Watched extends Uint8Array {
      override subarray(from?: number, to?: number): Uint8Array<ArrayBuffer> {
        read = Math.max(read, to ?? 0);
        return super.subarray(from, to) as Uint8Array<ArrayBuffer>;
      }
    }
    const watched = (b: Uint8Array): boolean => {
      read = 0;
      return openPacked(new Watched(b)) !== null;
    };
    const good = packMap(drawn('lakes'))!;
    expect(watched(good)).toBe(true);
    expect(read).toBeGreaterThan(good.length - 2_100);
    // 60 MB of nothing in some 60 kB, under a real map's head: a page that unpacked it all would stand still.
    const body = deflateSync(new Uint8Array(60_000_000), { level: 9 });
    const bomb = new Uint8Array(MAP_WIRE.head + body.length);
    bomb.set(good.subarray(0, MAP_WIRE.head));
    bomb.set(body, MAP_WIRE.head);
    expect(bomb.length).toBeLessThan(MAP_WIRE.bytes);
    expect(bomb.length).toBeGreaterThan(50_000);
    // (Its checksum is its own, too: nothing but the length gives it away.)
    const head = readHead(good)!;
    bomb.set(writeHead({ ...head, sum: sumOf(new Uint8Array(60_000_000)) }));
    expect(watched(bomb)).toBe(false);
    expect(read).toBeLessThanOrEqual(2 * 2_048);
    expect(unpackMap(bomb)).toBeNull();
  });

  it('is refused with anything hidden after its end, or in its spare bytes', () => {
    const words = new TextEncoder().encode('meet me behind the shop');
    for (const land of lands) {
      const good = packMap(drawn(land))!;
      expect(openPacked(good), land).not.toBeNull();
      for (const n of [1, 2, words.length]) {
        const more = new Uint8Array(good.length + n);
        more.set(good);
        more.set(words.subarray(0, n), good.length);
        expect(openPacked(more), `${land} and ${n} more`).toBeNull();
        expect(unpackMap(more)).toBeNull();
      }
    }
    // Whatever way it was packed, whoever keeps it and passes it on passes on the land and nothing else.
    const map = drawn('river');
    const good = packMap(map)!;
    const loose = deflateSync(openPacked(good)!.ground, { level: 1 });
    const other = new Uint8Array(MAP_WIRE.head + loose.length);
    other.set(good.subarray(0, MAP_WIRE.head));
    other.set(loose, MAP_WIRE.head);
    expect(toBase64(other)).not.toBe(toBase64(good));
    expect(toBase64(packMap(unpackMap(other)!)!)).toBe(toBase64(good));
  });

  it('is refused if a height is out of this world, or the map can’t be played', () => {
    const flat = mapFromGenerator('m', 'lakes', 'x', true);
    // Up a kilometre in the far corner, in steps a brush couldn't make.
    const heights = flat.heights.slice();
    heights[heights.length - 1] = 32_000;
    expect(unpackMap(packMap({ ...flat, heights })!)).toBeNull();
    // Under the sea from end to end.
    const sea = flat.heights.slice();
    sea[0] = -500;
    expect(unpackMap(packMap({ ...flat, heights: sea })!)).toBeNull();
    expect(unpackMap(packMap({ ...flat, highwayZ: 20 })!)).toBeNull();
  });

  it('says when there is more on it than a code can carry', () => {
    const flat = mapFromGenerator('m', 'lakes', 'x', true);
    const rng = Rng.fromSeed('noise');
    const heights = flat.heights.map(() => rng.int(3000) - 1500);
    expect(packMap({ ...flat, heights })).toBeNull();
    expect(landHash({ ...flat, heights })).toMatch(/^[0-9a-f]{16}$/);
  });

  it('knows every land and climate the game has', () => {
    expect([...WIRE_LANDS].sort()).toEqual([...lands].sort());
    expect([...WIRE_CLIMATES].sort()).toEqual(Object.keys(CLIMATES).sort());
    // By number, for ever: a code already out would open as another land.
    expect(WIRE_LANDS.join()).toBe('river,coast,lakes,highlands,islands,desert');
    expect(WIRE_CLIMATES.join()).toBe('temperate,maritime,continental,alpine,arid,tropical');
    expect(GROUND_BYTES).toBe(181_250);
    expect(MAP_WIRE.chars).toBe((MAP_WIRE.bytes / 3) * 4);
  });
});

describe('a sealed seed', () => {
  it('hashes as the seed it was made from, and only after the two words the land uses', () => {
    for (const seed of ['', 'citybloom', 'k3x9qa', 'Ünïcode ≈ 街', '=short']) {
      const s = sealSeed(seed);
      expect(s).toMatch(/^=[0-9a-f]{64}$/);
      expect(sealSeed(s)).toBe(s);
      for (const [before, after] of [
        ['terrain:', ':river'],
        ['terrain:', ''],
        ['noise:', ':base'],
        ['noise:', ':forest'],
      ])
        expect(seedFromString(before + s + after)).toEqual(seedFromString(before + seed + after));
      expect(seedFromString(`weather:${s}`)).not.toEqual(seedFromString(`weather:${seed}`));
    }
    // An ordinary seed that begins with the mark is an ordinary seed.
    expect(seedFromString('noise:=abc:base')).not.toEqual(seedFromString('noise:abc:base'));
  });
});

describe('the code', () => {
  it('is read however it is typed or pasted', () => {
    for (const typed of [
      'K7QM-2RXP',
      'k7qm2rxp',
      ' k7qm 2rxp ',
      'K7QM – 2RXP',
      'k.7.q.m.2.r.x.p',
      'https://example.com/CityBloom/?mapcode=K7QM-2RXP',
      'Play my map on Citybloom! The code is k7qm-2rxp. See you there',
    ])
      expect(parseMapCode(typed), typed).toBe('K7QM2RXP');
    expect(formatMapCode('K7QM2RXP')).toBe('K7QM-2RXP');
    // The game's own link, though something else in the message looks like a code.
    const link = 'https://example.com/CityBloom/?mapcode=K7QM-2RXP';
    expect(parseMapCode(`HEHE-HAHA here it is ${link}`)).toBe('K7QM2RXP');
    for (let i = 0; i < 200; i++) {
      const code = makeMapCode();
      expect(parseMapCode(formatMapCode(code).toLowerCase())).toBe(code);
    }
  });

  it('says what is wrong with one that isn’t', () => {
    expect(mapCodeProblem('K7QM-2RXP')).toBeNull();
    expect(mapCodeProblem('  ')).toMatch(/Type the code/);
    expect(mapCodeProblem('K7QM-2RX')).toMatch(/too short/);
    expect(mapCodeProblem('7KQ2MX')).toMatch(/too short/);
    expect(mapCodeProblem('K7QM-2RXP9')).toMatch(/too long/);
    expect(mapCodeProblem('K7QM-2RX0')).toMatch(/never has 0, O/);
    expect(mapCodeProblem('K7QM-2RXI')).toMatch(/never has 0, O/);
  });

  it('is one, however many a message has, and only the start of a very long one is read', () => {
    const codes = Array.from({ length: 100_000 }, () => formatMapCode(makeMapCode()));
    expect(parseMapCode(codes.join(' '))).toBe(codes[0]!.replace('-', ''));
    expect(parseMapCode(codes.join('\n?mapcode='))).toBe(codes[1]!.replace('-', ''));
    for (const long of ['K7QM-2RX '.repeat(300_000), '-'.repeat(3_000_000), ' '.repeat(3_000_000)]) {
      expect(parseMapCode(long)).toBeNull();
      expect(parseMapCode(`${long}K7QM-2RXP`)).toBeNull();
      expect(mapCodeProblem(long)).toMatch(/too long|Type the code/);
    }
  });

  it('takes tidy base64 only', () => {
    expect(fromBase64('AAEC')).toEqual(Uint8Array.of(0, 1, 2));
    for (const bad of ['AAE', 'AA=C', 'A A=', '<b>=']) expect(fromBase64(bad)).toBeNull();
    expect(fromBase64('AAAA'.repeat(MAP_WIRE.chars / 4))).not.toBeNull();
    expect(fromBase64('AAAA'.repeat(MAP_WIRE.chars / 4 + 1))).toBeNull();
    expect(readHead(new Uint8Array(200))).toBeNull();
  });
});

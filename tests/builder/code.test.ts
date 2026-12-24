import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadRecipes } from '../../scripts/kit/recipes';
import { LISTS_FILE, moved, settingsList, type CodeLists } from '../../scripts/builder/codeLists';
import { fromLetters, Reader, toLetters, Writer } from '../../src/builder/bits';
import { buildLink, fromCode, toCode } from '../../src/builder/code';
import { CODE_COLOURS, CODE_PIECES, CODE_ROLES, WERE } from '../../src/builder/codeList';
import { onNewPlot } from '../../src/builder/change';
import { STARTS } from '../../src/builder/starts';
import { surprise } from '../../src/builder/surprise';
import { recipeText } from '../../src/builder/text';
import { COLOURS } from '../../src/models/kit/colours';
import { PIECES } from '../../src/models/kit/pieces';
import type { Recipe } from '../../src/models/kit/recipe';
import { ROLES } from '../../src/models/roles';

/** A building as a short code to send a friend: it comes back the same, for as long as there are codes about. */

const back = (text: string): string => {
  const got = fromCode(text);
  if ('why' in got) throw new Error(got.why);
  return recipeText(got.recipe);
};
const why = (text: string) => {
  const got = fromCode(text);
  return 'why' in got ? got.why : 'a building';
};
const shop = STARTS.find((s) => s.id === 'shop')!.recipe;
const castle = STARTS.find((s) => s.id === 'castle')!.recipe;

describe('a building’s code', () => {
  it('comes back as the very building: every one of the game’s, every ready-made one, a hundred surprises', async () => {
    const lengths: number[] = [];
    const all: [string, Recipe][] = [
      ...(await loadRecipes()).map((r) => [r.id, r] as [string, Recipe]),
      ...STARTS.map((s) => [s.id, s.recipe] as [string, Recipe]),
      ...Array.from({ length: 100 }, (_, i) => [`surprise ${i}`, surprise(i)] as [string, Recipe]),
    ];
    let checked = 0;
    for (const [id, r] of all) {
      const code = toCode(r);
      const got = fromCode(code);
      // (A tower of the game's own may have more to it than a plot of the player's takes.)
      if ('why' in got) {
        expect(got.why, id).toMatch(/can make/);
        continue;
      }
      checked++;
      expect(got.code).toBe(code);
      expect(recipeText(got.recipe), id).toBe(recipeText(r));
      if (!id.startsWith('surprise')) continue;
      lengths.push(code.length);
    }
    expect(checked).toBeGreaterThan(all.length * 0.9);
    lengths.sort((a, b) => a - b);
    expect(lengths[50]).toBeLessThan(230);
    expect(lengths.at(-1)).toBeLessThan(420);
  });

  it('is letters and digits only, a link no chat breaks', () => {
    const code = toCode(shop);
    expect(code).toMatch(/^CB1[0-9A-Za-z]+$/);
    expect(code.length).toBeLessThan(170);
    const link = buildLink(code, { origin: 'https://example.org', pathname: '/CityBloom/' });
    expect(link).toBe(`https://example.org/CityBloom/?build=${code}`);
    expect(back(link)).toBe(recipeText(shop));
  });

  it('is found in a message, broken over lines, with words round it', () => {
    const [code, want] = [toCode(castle), recipeText(castle)];
    expect(back(`  ${code}\n`)).toBe(want);
    expect(back(`Look what I built!! ${code} its a castle`)).toBe(want);
    expect(back(`“${code}”`)).toBe(want);
    expect(back(`CBeebies made me do it: ${code}`)).toBe(want);
    expect(back((code.match(/.{1,30}/g) ?? []).join('\n> '.slice(0, 1)))).toBe(want);
    expect(back((code.match(/.{1,40}/g) ?? []).join('\u200b'))).toBe(want);
  });

  it('says kindly what is wrong with one that isn’t right', () => {
    const code = toCode(shop);
    expect(why('')).toMatch(/no building’s code/);
    expect(why('A7KQ2M')).toMatch(/no building’s code/);
    expect(why(code.slice(0, -4))).toMatch(/end of that code is missing/);
    expect(why(code.slice(0, 9))).toMatch(/end of that code is missing/);
    expect(why(`CB2${code.slice(3)}`)).toMatch(/newer version/);
    // Any one letter wrong, anywhere in it.
    for (let i = 3; i < code.length; i++) {
      const c = code[i] === 'a' ? 'b' : 'a';
      expect(why(code.slice(0, i) + c + code.slice(i + 1)), `letter ${i}`).toMatch(
        /mistake in it|end of that/,
      );
    }
    // Two neighbours swapped.
    for (let i = 4; i < code.length; i++)
      if (code[i] !== code[i - 1])
        expect(why(code.slice(0, i - 1) + code[i]! + code[i - 1]! + code.slice(i + 1))).not.toBe(
          'a building',
        );
  });

  it('is never trusted: whatever the letters say, a building the game can make or a kind no', () => {
    // Codes with a good check on nonsense, made as a stranger might.
    let a = 7;
    const dice = () => (a = (Math.imul(a, 1103515245) + 12345) >>> 0) >>> 16;
    let made = 0;
    for (let n = 0; n < 1500; n++) {
      const body = Uint8Array.from({ length: 4 + (dice() % 90) }, () => dice() & 255);
      const got = fromCode(forged(body));
      if ('recipe' in got) made++;
      else expect(got.why).toMatch(/isn’t for a building|newer version/);
    }
    expect(made).toBeLessThan(700);
    expect(why(forged(new Uint8Array(0)))).not.toBe('');
    expect(why(`CB1${'z'.repeat(50_000)}`)).toMatch(/mistake in it/);
    expect(why('CB1'.repeat(5_000))).not.toBe('a building');
  });

  it('looks at one code of a text, not at a page of them one after another', () => {
    // (Each arrived whole and is for a building too big to make, which is only known by beginning to make it.)
    const huge = toCode({
      ...shop,
      w: 32,
      d: 32,
      pieces: [
        { p: 'work_crops', at: [0, 0, 0], o: { l: 24, n: 6, of: 'pumpkins' }, row: [40, 0.1], up: [30, 0.1] },
      ],
    });
    expect(why(huge)).toMatch(/isn’t for a building/);
    const sent = toCode(castle);
    expect(why(`${huge} ${sent}`)).toMatch(/isn’t for a building/);
    // Letters that only look like one don't hide it.
    expect(back(`CB1 or CB12 or CB1nonsense, then ${sent}`)).toBe(recipeText(castle));
  });

  it('writes numbers and letters that read back, to the last', () => {
    const w = new Writer();
    const nums = Array.from({ length: 400 }, (_, i) => ((i * 7919) % 613) * (i % 3 ? 1 : 40));
    for (const [i, n] of nums.entries()) {
      w.num('a', n);
      w.int('b', i % 2 ? n : -n);
      w.fixed('c', 9, n % 512);
    }
    const r = new Reader(w.bytes());
    for (const [i, n] of nums.entries())
      expect([r.num('a'), r.int('b'), r.fixed('c', 9)]).toEqual([n, i % 2 || !n ? n : -n, n % 512]);
    for (let n = 0; n < 40; n++) {
      const bytes = Uint8Array.from({ length: n }, (_, i) => (i * 97 + n * 31) & 255);
      expect(fromLetters(toLetters(bytes))).toEqual(bytes);
    }
  });
});

/** A code with a right check on any bytes: its writer's own steps, but for what is in it. */
function forged(body: Uint8Array): string {
  const all = Uint8Array.of(body.length >> 8, body.length & 255, ...body);
  let h = 0x811c9dc5;
  for (const b of [...'CB1'].map((c) => c.charCodeAt(0)).concat([...all]))
    h = Math.imul(h ^ b, 0x01000193) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b) >>> 0;
  h = (h ^ (h >>> 13)) >>> 0;
  return `CB1${toLetters(Uint8Array.of(...all, h >>> 24, (h >>> 16) & 255, (h >>> 8) & 255))}`;
}

const lists = JSON.parse(readFileSync(LISTS_FILE, 'utf8')) as CodeLists;
const CODES_FILE = 'tests/fixtures/builder/codes.json';

describe('the lists a code is written by', () => {
  it('only ever grow, at their ends (npx tsx scripts/builder/golden.ts adds what is new)', () => {
    expect(moved(lists)).toEqual([]);
    expect(CODE_PIECES).toEqual(lists.pieces.map(([id]) => id));
    expect(CODE_COLOURS).toEqual(lists.colours);
    expect(CODE_ROLES).toEqual(lists.roles);
    for (const [id, settings] of lists.pieces)
      for (const [key, , def] of settings)
        expect(WERE[id]?.[key] ?? PIECES.get(id)!.params[key]!.def, `${id}.${key} by default`).toBe(def);
  });

  it('have every piece, setting, colour and role there is', () => {
    const has = new Map(lists.pieces);
    for (const id of PIECES.keys()) {
      expect(has.has(id), `${id} is on the list`).toBe(true);
      expect(
        has.get(id)!.map((s) => [s[0], s[3]]),
        id,
      ).toEqual(settingsList(id).map((s) => [s[0], s[3]]));
    }
    expect(Object.keys(COLOURS).filter((c) => !(lists.colours as string[]).includes(c))).toEqual([]);
    expect(ROLES.filter((r) => !lists.roles.some(([role]) => role === r))).toEqual([]);
    expect(CODE_PIECES.length).toBeLessThan(1152);
  });

  it('codes sent long ago still give the buildings they gave', () => {
    if (!existsSync(CODES_FILE)) {
      const some = [...STARTS.map((s) => s.recipe), ...[3, 14, 15, 92].map((i) => surprise(i))];
      some.push(onNewPlot(castle, 32, 32));
      writeFileSync(
        CODES_FILE,
        `${JSON.stringify(
          some.map((r) => ({ code: toCode(r), text: recipeText(r) })),
          null,
          1,
        )}\n`,
      );
    }
    const old = JSON.parse(readFileSync(CODES_FILE, 'utf8')) as { code: string; text: string }[];
    expect(old.length).toBeGreaterThanOrEqual(17);
    for (const { code, text } of old) expect(back(code)).toBe(text);
  });
});

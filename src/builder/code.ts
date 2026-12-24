import type { Role } from '../models/roles';
import { COLOURS, type Colour } from '../models/kit/colours';
import { PIECES } from '../models/kit/pieces';
import {
  buildRecipe,
  readRecipe,
  RECIPE_LIMITS,
  type Recipe,
  type Setting,
  type Use,
} from '../models/kit/recipe';
import { tooMuch, worthMaking } from '../models/kit/theirs';
import { Bits, fromLetters, lettersFor, Reader, toLetters, Writer } from './bits';
import { CODE_COLOURS, CODE_PIECES, CODE_ROLES, WERE } from './codeList';
import { fromText, recipeText } from './text';

/**
 * A building as a short code to send a friend: letters and digits only, so no chat mangles it, a hundred or two for
 * most buildings. `CB1`, how long the rest is, the building, and a check that every letter of it arrived.
 *
 * The building is written as numbers from fixed lists (`codeList.ts`: pieces, colours, roles; a piece's own settings
 * and their choices by their order), against what each setting is by default and what the last piece of its kind had.
 * So the lists only ever grow, at their ends, and a default that moves is remembered in `WERE`: a code somebody kept
 * must always give the building it gave. tests/builder/code.test.ts holds all of it.
 *
 * There is nothing in a code but a building: no name, no words, nothing that runs or joins anything.
 */

const MARK = 'CB';
const VERSION = '1';

const pieceNo = new Map(CODE_PIECES.map((id, i) => [id, i]));
const colourNo = new Map(CODE_COLOURS.map((c, i) => [c, i]));

/** Lengths are whole numbers of 5 cm, as they are kept. */
const units = (v: number) => Math.round(v * 20);
const metres = (n: number) => n / 20;

/** What a piece's settings are in a code that doesn't say. */
function listed(id: string): Record<string, Setting> {
  const out: Record<string, Setting> = {};
  const were = WERE[id];
  for (const [key, p] of Object.entries(PIECES.get(id)!.params)) out[key] = were?.[key] ?? p.def;
  return out;
}

class Unknown extends Error {}
const known = <T>(list: readonly T[], i: number): T => {
  if (i >= list.length) throw new Unknown();
  return list[i]!;
};

/** A length: most are whole quarters of a metre. */
function length(b: Bits, ctx: string, n = 0): number {
  if (b.bit(`${ctx}/`, n % 5 === 0)) return b.int(ctx, n / 5) * 5;
  return b.int(`${ctx}.`, n);
}

/** Where along one axis: where the last one was, across the middle from it, or so far. */
function place(b: Bits, axis: string, last: number, n = 0): number {
  if (b.bit(`${axis}s`, n === last)) return last;
  if (last && b.bit(`${axis}m`, n === -last)) return -last;
  return length(b, axis, n);
}

interface Last {
  o: Record<string, Setting>;
  y: number;
}

/**
 * One building, written or read by the same steps: a writer is given it and gives it back, a reader is given nothing
 * and gives what was written.
 */
function building(b: Bits, r: Recipe | null): Recipe {
  const w = metres(length(b, 'w', r ? units(r.w) : 0));
  const d = b.bit('square', r?.w === r?.d) ? w : metres(length(b, 'w', r ? units(r.d) : 0));
  const paint: Partial<Record<Role, Colour>> = {};
  const colour = (ctx: string, c?: Colour) => known(CODE_COLOURS, b.num(ctx, c ? colourNo.get(c)! : 0));
  for (const [role, usual] of CODE_ROLES) {
    const c = r?.paint?.[role];
    paint[role] = b.bit('usual', !c || c === usual) ? usual : colour('colour', c);
  }
  const count = b.num('pieces', r ? r.pieces.length - 1 : 0) + 1;
  if (count > RECIPE_LIMITS.uses) throw new Error('too many pieces');
  const pieces: Use[] = [];
  /** The pieces used so far, the last first. */
  const recent: string[] = [];
  const lasts = new Map<string, Last>();
  let [x, z, turn] = [0, 0, 0];
  let runs = { row: [0, 0] as [number, number], up: [0, 0] as [number, number] };
  for (let i = 0; i < count; i++) {
    const u = r?.pieces[i];
    let rank = u ? recent.indexOf(u.p) : -1;
    let p: string;
    if (recent.length && b.bit('again', rank >= 0)) {
      rank = b.num('rank', Math.max(0, rank));
      p = known(recent, rank);
      recent.splice(rank, 1);
    } else {
      const no = u ? pieceNo.get(u.p)! : 0;
      // (The tray's own come first in the list.)
      p = known(
        CODE_PIECES,
        b.bit('tray', no < 128) ? b.fixed('t', 7, no) : 128 + b.fixed('p', 10, no - 128),
      );
    }
    recent.unshift(p);
    const last = lasts.get(p);

    const to = b.bit(`turn${turn}`, (u?.turn ?? 0) === turn) ? turn : b.fixed('turn', 3, u?.turn ?? 0);
    turn = to;
    const flip = b.bit('flip', !!u?.flip);
    x = place(b, 'x', x, u ? units(u.at[0]) : 0);
    const y =
      last && b.bit('y', !!u && units(u.at[1]) === last.y) ? last.y : length(b, 'y', u ? units(u.at[1]) : 0);
    z = place(b, 'z', z, u ? units(u.at[2]) : 0);

    const params = PIECES.get(p)!.params;
    const keys = Object.keys(params);
    const from = last?.o ?? listed(p);
    const o = { ...from };
    const other = u ? keys.flatMap((k, n) => (u.o![k] === from[k] ? [] : [n])) : [];
    const changed = b.num(last ? 'changed again' : 'changed', other.length);
    for (let n = 0, at = -1; n < changed; n++) {
      at += 1 + b.num('key', u ? other[n]! - at - 1 : 0);
      const key = known(keys, at);
      const q = params[key]!;
      const v = u?.o![key];
      const c = `${p}.${key}`;
      if (q.kind === 'yes') o[key] = !from[key];
      else if (q.kind === 'pick') o[key] = known(q.of, b.num('pick', u ? q.of.indexOf(v as string) : 0));
      else if (q.kind === 'count')
        o[key] = (from[key] as number) + b.int('count', u ? (v as number) - (from[key] as number) : 0);
      else {
        const was = units(from[key] as number);
        o[key] = metres(was + length(b, last ? c : 'size', u ? units(v as number) - was : 0));
      }
    }
    lasts.set(p, { o, y });

    const use: Use = { p, at: [metres(x), metres(y), metres(z)], o };
    if (turn) use.turn = turn;
    if (flip) use.flip = true;
    for (const way of ['row', 'up'] as const) {
      if (!b.bit(way, !!u?.[way])) continue;
      const [n0, a0] = runs[way];
      const has = u?.[way];
      const n = n0 && b.bit(`${way}n`, has?.[0] === n0) ? n0 : b.num(`${way}n`, has ? has[0] - 2 : 0) + 2;
      const a =
        n0 && b.bit(`${way}a`, !!has && units(has[1]) === a0)
          ? a0
          : length(b, `${way}a`, has ? units(has[1]) : 0);
      runs = { ...runs, [way]: [n, a] };
      use[way] = [n, metres(a)];
    }
    if (b.bit('paint', !!u?.paint)) {
      const own: Partial<Record<Role, Colour>> = {};
      const roles = CODE_ROLES.map(([role]) => role);
      const mine = u ? roles.flatMap((role, n) => (u.paint![role] ? [n] : [])) : [];
      const many = b.num('own', mine.length - 1) + 1;
      for (let n = 0, at = -1; n < many; n++) {
        at += 1 + b.num('role', u ? mine[n]! - at - 1 : 0);
        const role = known(roles, at);
        own[role] = colour('own colour', u?.paint?.[role]);
      }
      use.paint = own;
    }
    pieces.push(use);
  }
  return { v: 1, id: 'mine', name: 'Mine', w, d, paint, pieces };
}

/** Three bytes that come out otherwise when any letter does. */
function check(bytes: Uint8Array): Uint8Array {
  let h = 0x811c9dc5;
  const eat = (b: number) => {
    h = Math.imul(h ^ b, 0x01000193) >>> 0;
  };
  for (const c of MARK + VERSION) eat(c.charCodeAt(0));
  for (const b of bytes) eat(b);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b) >>> 0;
  h = (h ^ (h >>> 13)) >>> 0;
  return Uint8Array.of(h >>> 24, (h >>> 16) & 255, (h >>> 8) & 255);
}

/** A building's code. */
export function toCode(r: Recipe): string {
  const w = new Writer();
  // (As it is kept: every setting there, on its step.)
  building(w, fromText(recipeText(r))!);
  const body = w.bytes();
  const all = new Uint8Array(2 + body.length + 3);
  all[0] = body.length >> 8;
  all[1] = body.length & 255;
  all.set(body, 2);
  all.set(check(all.subarray(0, 2 + body.length)), 2 + body.length);
  return MARK + VERSION + toLetters(all);
}

export type ReadCode = { recipe: Recipe; code: string } | { why: string };

/** Longer than any building's (300 pieces, no two alike, are some 9,000). */
const LONGEST = 16_000;
/** How many places in a text are looked at for one. */
const TRIES = 50;
const WHY = {
  none: 'There is no building’s code in that. One starts with CB1.',
  newer: 'That code is from a newer version of the game. Reload the page, then try it again.',
  short: 'The end of that code is missing. Copy it again, all of it.',
  wrong: 'That code has a mistake in it. Copy it again, or ask your friend to send it again.',
  strange: 'That code isn’t for a building the game can make.',
};

/**
 * The building of a code, wherever in a text it is: on its own, in a link, or in the middle of a message, broken over
 * lines or not. Nothing in it is trusted: what it says is read as any stranger's building is.
 */
export function fromCode(text: string): ReadCode {
  const given = text.slice(0, LONGEST * 2).replace(/[\u200b-\u200d\u2060\ufeff]/g, '');
  let why: string = WHY.none;
  let tried = 0;
  // (Words may have those letters in them too: they are tried one after another, and the best answer given.)
  for (const m of given.matchAll(/CB([0-9A-Za-z])/g)) {
    if (++tried > TRIES) break;
    const rest = given.slice(m.index + 3).replace(/\s+/g, '');
    const letters = /^[0-9A-Za-z]*/.exec(rest)![0];
    if (m[1] !== VERSION) {
      if (/^[2-9]$/.test(m[1]!) && letters.length > 20) why = WHY.newer;
      continue;
    }
    const got = read(letters);
    // (One that arrived whole is the code, whatever is in it. Going on to the next, a page of them, each a building
    // too big to make, kept the game busy for minutes.)
    if ('recipe' in got || got.why === WHY.strange || got.why === WHY.newer) return got;
    if (why === WHY.none) why = got.why;
  }
  return { why };
}

function read(letters: string): ReadCode {
  if (letters.length < 11) return { why: letters.length < 4 ? WHY.none : WHY.short };
  const head = fromLetters(letters.slice(0, 11));
  if (!head) return { why: WHY.wrong };
  const size = 2 + head[0]! * 256 + head[1]! + 3;
  const takes = lettersFor(size);
  if (letters.length < takes) return { why: takes > LONGEST ? WHY.wrong : WHY.short };
  const mine = letters.slice(0, takes);
  const all = fromLetters(mine);
  if (!all) return { why: WHY.wrong };
  const body = all.subarray(0, size - 3);
  if (check(body).some((b, i) => b !== all[size - 3 + i])) return { why: WHY.wrong };
  try {
    const { recipe, notes } = readRecipe(building(new Reader(body.subarray(2)), null));
    if (!recipe || notes.length || tooMuch(recipe, buildRecipe(recipe, worthMaking(recipe))))
      return { why: WHY.strange };
    return { recipe, code: MARK + VERSION + mine };
  } catch (e) {
    return { why: e instanceof Unknown ? WHY.newer : WHY.strange };
  }
}

/** The link that opens the builder with a building in it. */
export const buildLink = (code: string, page: { origin: string; pathname: string }): string =>
  `${page.origin}${page.pathname}?build=${code}`;

/** (For the lists' own test.) */
export const COLOUR_NAMES = Object.keys(COLOURS) as Colour[];

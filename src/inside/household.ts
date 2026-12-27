import { AGES, type Stage } from '../data/people';
import { CELL } from '../data/zones';
import type { Person } from '../client/peopleWho';
import { rollOf } from '../client/peopleWho';
import type { Nook, RoomRecipe, RoomUse, When } from './recipe';
import type { Season } from './sky';
import { cos, sin } from './shapes';
import { speck } from './shell';
import { PICTURES } from '../models/kit/shelves/insideHome';
import { FOR_TWO } from '../models/kit/shelves/insideTwo';

/**
 * Whose room it is: the beds its children need, the thing each of them is fond of, how many are at the table and
 * what is on it, whether there is a cat. All of it from who they are (`Person`, the same for everybody who looks),
 * so the flat next door is another flat, and a friend who visits sees the same one.
 */

export interface House {
  seed: string;
  /** Those of one door, eldest first. */
  people: Person[];
  /** 0 poor to 2 rich. */
  wealth: number;
  season: Season;
  /** Within a week or two of Christmas. */
  christmas?: boolean;
  hour: number;
  /** A number of the household's own. */
  roll: number;
  /** Where it stands along its street (`along`): the houses beside it have other numbers. */
  along?: number;
}

/**
 * A home's number along its street, by how far along it stands (`s`, metres), on which side, and on which street: those
 * next door have another, whoever moves in and whatever is pulled down between them; so does the one across the road.
 */
export const along = (s: number, side: number, street: number, door = 0): number =>
  Math.floor(s / CELL) + (side > 0 ? 0 : 1) + street * 5 + door;

/** All that there is for two, each ending of each: round the shelf, and round it again. */
const RING = [0, 1, 2, 3].flatMap((k) =>
  FOR_TWO.flatMap((t) => (t.of[k] ? [{ p: t.p, o: { [t.o]: t.of[k] } }] : [])),
);
/** What a home has for two to play with. (Seventeen, which no street of houses two or three wide divides.) */
export const twoOf = (n: number): { p: string; o: Record<string, string> } =>
  RING[((n % RING.length) + RING.length) % RING.length]!;

const stageOf = (age: number): Stage =>
  age < AGES.child
    ? 'tiny'
    : age < AGES.teen
      ? 'child'
      : age < AGES.adult
        ? 'teen'
        : age < AGES.old
          ? 'adult'
          : 'old';

/** Something to be fond of: what is said of it, and what stands about because of it. */
export interface Fond {
  name: string;
  who: readonly Stage[];
  /** Against a wall, or out on the floor. */
  use: Pick<RoomUse, 'p' | 'o'>;
  small?: boolean;
}
const grown = ['adult', 'old'] as const;
const all = ['child', 'teen', 'adult', 'old'] as const;
export const FONDS: readonly Fond[] = [
  { name: 'trains', who: ['child', 'adult', 'old'], use: { p: 'in_toy_train', o: { w: 1.5, d: 1.2 } } },
  { name: 'the stars', who: all, use: { p: 'in_telescope', o: { s: 0.9 } } },
  { name: 'painting', who: all, use: { p: 'in_easel' } },
  { name: 'fish', who: all, use: { p: 'in_aquarium', o: { w: 1 } } },
  { name: 'reading', who: ['teen', 'adult', 'old'], use: { p: 'in_bookcase', o: { w: 1.3, h: 1.3 } } },
  { name: 'birds', who: grown, use: { p: 'in_birdcage' } },
  {
    name: 'mending things',
    who: grown,
    use: { p: 'in_workbench', o: { w: 1.3, of: 'radios', tools: false } },
  },
  { name: 'arcade games', who: ['child', 'teen'], use: { p: 'in_arcade' } },
  { name: 'old records', who: ['teen', 'adult', 'old'], use: { p: 'in_jukebox', o: { s: 0.8 } } },
  { name: 'winning', who: ['teen', 'adult'], use: { p: 'in_lockers', o: { n: 2, high: 1 } } },
  { name: 'dinosaurs', who: ['child', 'teen'], use: { p: 'in_dinosaur', o: { s: 0.5 } } },
  { name: 'faraway places', who: all, use: { p: 'in_globe', o: { r: 0.32 } } },
  { name: 'plants', who: grown, use: { p: 'in_tree', o: { h: 1.5, kind: 'palm' } } },
  { name: 'clocks', who: ['old'], use: { p: 'in_workbench', o: { w: 1.3, of: 'clocks', tools: false } } },
  { name: 'robots', who: ['child', 'teen', 'adult'], use: { p: 'in_giant', o: { of: 'robots', s: 4 } } },
  { name: 'ducks', who: all, use: { p: 'in_giant', o: { of: 'ducks', s: 4 } } },
  { name: 'dressing up', who: ['child', 'teen', 'adult'], use: { p: 'in_mannequin', o: { kind: 'crown' } } },
  {
    name: 'guitars',
    who: ['teen', 'adult', 'old'],
    use: { p: 'in_island', o: { of: 'guitars', and: 'records', w: 1, big: 1.5 } },
  },
  { name: 'pinball', who: ['teen', 'adult'], use: { p: 'in_pinball' } },
  {
    name: 'knitting',
    who: grown,
    use: { p: 'in_island', o: { of: 'wool', and: 'jumpers', w: 1, big: 1.2 } },
  },
];

/** What somebody is fond of. (Rolls below 200 are City Life's own.) */
export function fondOf(seed: string, p: Person): Fond {
  const mine = FONDS.filter((f) => f.who.includes(stageOf(p.age)));
  const of = mine.length ? mine : FONDS;
  return of[rollOf(seed, p.id, 230) % of.length]!;
}

/** Which of a recipe's conditions hold for them. */
export function holdsFor(h: House): (w: When) => boolean {
  const ages = h.people.map((p) => stageOf(p.age));
  const grownUps = ages.filter((s) => s === 'adult' || s === 'old').length;
  const is: Record<string, boolean> = {
    tiny: ages.includes('tiny'),
    child: ages.includes('child'),
    teen: ages.includes('teen'),
    old: ages.includes('old'),
    couple: grownUps > 1,
    alone: h.people.length < 2,
    many: h.people.length > 3,
    rich: h.wealth > 1,
    poor: h.wealth < 1,
    winter: h.season === 'winter',
    christmas: h.christmas === true,
    even: h.roll % 2 === 0,
  };
  return (w) => (w.startsWith('!') ? !is[w.slice(1)] : !!is[w]);
}

const meal = (hour: number): string =>
  hour >= 6 && hour < 10
    ? 'breakfast'
    : hour >= 17 && hour < 20.5
      ? 'dinner'
      : hour >= 14 && hour < 17
        ? 'cake'
        : 'tea';

/** The recipe with its household moved in: every nook filled or left bare, every condition settled. */
export function moveIn(r: RoomRecipe, h: House | null): RoomRecipe {
  const holds = h ? holdsFor(h) : (w: When) => w.startsWith('!');
  const pieces: RoomUse[] = [];
  const young = h ? h.people.filter((p) => p.age < AGES.adult) : [];
  // (A baby's cot comes first, where there is another place for the rest.)
  if (r.pieces.filter((u) => 'nook' in u && u.nook === 'bed').length > 1) young.sort((a, b) => a.age - b.age);
  let beds = 0;
  let fonds = 0;
  let small = 0;
  let pictures = 0;
  const wants = h ? [...h.people].sort((a, b) => rollOf(h.seed, a.id, 231) - rollOf(h.seed, b.id, 231)) : [];
  for (const u of r.pieces) {
    if (!('nook' in u)) {
      if (!u.when || u.when.every(holds)) pieces.push(u);
      continue;
    }
    pieces.push(...fill(u));
  }
  return { ...r, pieces };

  function fill(n: Nook): RoomUse[] {
    const at: Pick<RoomUse, 'at' | 'wall' | 'deg'> = {
      ...(n.at ? { at: n.at } : {}),
      ...(n.wall ? { wall: n.wall } : {}),
      ...(n.deg ? { deg: n.deg } : {}),
    };
    const roll = h ? h.roll + pieces.length * 7 : pieces.length;
    switch (n.nook) {
      case 'bed': {
        const [a, b] = [young[beds], young[beds + 1]];
        if (!a)
          return [
            { p: 'in_drawers', ...at, o: { w: 1, on: ['flowers', 'lamp', 'things', 'mirror'][roll % 4]! } },
          ];
        const quilt = ['two', 'three', 'one'][beds % 3]!;
        const pattern = ['patch', 'stripes', 'dots', 'plain'][rollOf(h!.seed, a.id, 232) % 4]!;
        if (a.age < 3) {
          beds++;
          return [{ p: 'in_cot', ...at, o: { quilt } }];
        }
        if (b && b.age >= 3) {
          beds += 2;
          return [{ p: 'in_bunk', ...at, o: { quilt } }];
        }
        beds++;
        return [{ p: 'in_bed', ...at, o: { w: 0.9, l: 1.6, quilt, pattern, head: 'cushion' } }];
      }
      case 'fond': {
        const who = wants[fonds];
        fonds++;
        if (!who) return [{ p: 'in_plant', ...at, o: { h: 1, kind: roll % 5 } }];
        // (Two of a family with one love between them: the second has a plant.)
        const f = fondOf(h!.seed, who);
        if (wants.slice(0, fonds - 1).some((o) => fondOf(h!.seed, o) === f))
          return [{ p: 'in_plant', ...at, o: { h: 1, kind: roll % 5 } }];
        return [{ ...at, ...f.use }];
      }
      case 'table': {
        const places = Math.min(6, Math.max(2, h?.people.length ?? 2));
        const round = roll % 3 === 0 && places < 5;
        const w = round ? 1.2 : 0.75 + Math.ceil(places / 2) * 0.4;
        const [x, , z] = n.at ?? [0, 0, 0];
        const out: RoomUse[] = [
          {
            p: 'in_table',
            at: [x, 0, z],
            deg: n.deg,
            o: { w, d: 0.85, round, cloth: roll % 2 === 0, places, laid: h ? meal(h.hour) : 'tea' },
          },
        ];
        const a = ((n.deg ?? 0) * Math.PI) / 180;
        for (let i = 0; i < places; i++) {
          // (As the table lays them: round it, or along its two long sides.)
          const t = (i / places) * Math.PI * 2 + Math.PI / 2;
          const side = i % 2 ? 1 : -1;
          const row = Math.ceil(places / 2);
          const [px, pz, face] = round
            ? [cos(t) * 0.88, sin(t) * 0.88, 90 - (t * 180) / Math.PI]
            : [((Math.floor(i / 2) + 0.5) / row - 0.5) * w * 0.9, side * 0.72, side > 0 ? 0 : 180];
          const [c, s] = [cos(a), sin(a)];
          const q = (v: number) => Math.round(v * 100) / 100;
          out.push({
            p: 'in_chair',
            at: [q(x + px * c + pz * s), 0, q(z - px * s + pz * c)],
            deg: Math.round(face + (n.deg ?? 0)),
            o: { back: ['slats', 'round', 'heart', 'plain'][roll % 4]!, seat: i % 2 ? 'two' : 'one' },
          });
        }
        return out;
      }
      case 'picture':
        pictures++;
        return [
          {
            p: 'in_picture',
            ...at,
            o: {
              of: PICTURES[Math.floor(speck(roll, pictures) * PICTURES.length)]!,
              w: 0.5 + (roll % 3) * 0.12,
              h: 0.45 + (roll % 2) * 0.15,
              wonky: roll % 5 === 0,
            },
          },
        ];
      case 'small':
        small++;
        return [
          {
            p: 'in_side_table',
            ...at,
            o: { on: ['lamp', 'flowers', 'books', 'phone', 'clock', 'tea'][(roll + small) % 6]! },
          },
        ];
      case 'pet': {
        const k = roll % 9;
        if (k < 3)
          return [
            {
              p: 'in_cat',
              ...at,
              o: {
                skin: ['ginger', 'black', 'tabby', 'snow'][roll % 4]!,
                pose: ['asleep', 'sitting', 'stretched'][k]!,
              },
            },
          ];
        if (k < 5)
          return [
            {
              p: 'in_dog',
              ...at,
              o: {
                skin: ['oak', 'larch', 'dalmatian'][roll % 3]!,
                spots: roll % 3 === 2,
                basket: true,
                pose: k === 3 ? 'sitting' : 'asleep',
              },
            },
          ];
        return [];
      }
      case 'two':
        return [{ ...at, ...twoOf(h?.along ?? roll) }];
    }
  }
}

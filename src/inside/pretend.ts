import { residentAt, seedOf, type Person } from '../client/peopleWho';
import { linesFor, stageOf } from '../client/peopleLife';
import { JOBS, MIND_ANY, type JobPlace } from '../data/people';
import { rollFrom, type Coat } from './paint';
import { asleepAt, guestOf, nightGuest, openAt, wearFor, type Site } from './site';
import type { When } from './sky';
import type { Guest } from './who';
import type { House } from './household';

/**
 * A door in no city: a made-up household or made-up customers, by a number. For pictures, for tests and for
 * `?room=<design>`; the people are made as City Life makes them.
 */
export interface Pretend {
  design: string;
  name?: string;
  coat?: Coat;
  when: When;
  /** Which of all the households and customers there could be. */
  seed?: number;
  high?: number;
  /** Which house of its street (`House.along`): the next one, if it isn't said. */
  along?: number;
}

const CITY = 'pretend';
const TICK = 20_000;

export const kindOf = (design: string): Site['kind'] =>
  /^[RCI]\d\d\d/.test(design) ? (design[0] as 'R' | 'C' | 'I') : 'civic';

const place = (design: string, kind: Site['kind']): JobPlace => {
  if (kind === 'C') return design[1] === '0' ? 'shop' : design[1] === '1' ? 'store' : 'office';
  if (kind === 'I') return design[2] === '2' ? 'lab' : design[1] === '0' ? 'workshop' : 'factory';
  const by: Record<string, JobPlace> = {
    firestation: 'fire',
    police: 'police',
    clinic: 'clinic',
    hospital: 'clinic',
    primary: 'school',
    highschool: 'school',
    university: 'university',
    library: 'library',
    hotel: 'hotel',
    airport: 'airport',
    stadium: 'stadium',
    seaport: 'seaport',
  };
  return by[design] ?? 'works';
};

const says = (p: Person, n: number): string => {
  const lines = MIND_ANY[stageOf(p.age)];
  return linesFor(lines, stageOf(p.age))[n % lines.length]!.say;
};

export function pretend(o: Pretend): Site {
  const seed = o.seed ?? 1;
  const kind = kindOf(o.design);
  const { hour, season } = o.when;
  const someone = (n: number, ok: (p: Person) => boolean): Person => {
    for (let k = 0; ; k++) {
      const p = residentAt(CITY, { id: 7000 + seed * 100 + n * 13 + k, born: 0 }, k % 4, TICK);
      if (ok(p) || k > 400) return p;
    }
  };
  // (Two designs with the same household: two rooms, all the same.)
  const roll = Math.floor(rollFrom(seed, seedOf(o.design) % 9973) % 5000);
  let house: House | null = null;
  const guests: Guest[] = [];
  if (kind === 'R') {
    const first = residentAt(CITY, { id: seed, born: 0 }, 0, TICK);
    const people = first.household.map((slot) => residentAt(CITY, { id: seed, born: 0 }, slot, TICK));
    house = {
      seed: CITY,
      people,
      wealth: Number(o.design[2]) - 1 || 0,
      season,
      hour,
      roll,
      along: o.along ?? seed + (seedOf(o.design) % 36),
      christmas: false,
    };
    people.forEach((p, n) => {
      const asleep = asleepAt(p.age, hour);
      guests.push(guestOf(p, 'home', asleep ? 'Zzz.' : says(p, seed + n), { asleep }));
    });
  } else if (openAt({ design: o.design, kind }, hour)) {
    const jobs = JOBS[place(o.design, kind)].filter((j) => !/cook|caretaker/.test(j));
    const staff = kind === 'I' || o.design === 'firestation' ? 3 : 2;
    const school = /^(primary|highschool|annex-classrooms)$/.test(o.design);
    for (let n = 0; n < (school ? 1 : staff); n++) {
      const p = someone(n, (q) => q.age > 21 && q.age < 66);
      const role = jobs[(seed + n) % jobs.length]!;
      guests.push(
        guestOf(p, school ? 'teacher' : 'work', says(p, n), { role, wear: wearFor(o.design, role) }),
      );
    }
    if (school)
      for (let n = 0; n < 7; n++) {
        const p = someone(20 + n, (q) =>
          o.design === 'highschool' ? q.age > 11 && q.age < 18 : q.age > 4 && q.age < 12,
        );
        guests.push(guestOf(p, 'pupil', says(p, n)));
      }
    if (
      kind === 'C' ||
      /^(library|clinic|hospital|hotel|police|station|airport|stadium|university)$/.test(o.design)
    )
      for (let n = 0; n < 3; n++) {
        const p = someone(40 + n, (q) => q.age > 7);
        guests.push(guestOf(p, /clinic|hospital/.test(o.design) ? 'patient' : 'shop', says(p, n)));
      }
  } else
    guests.push(
      nightGuest(
        someone(80, (q) => q.age > 23 && q.age < 66),
        roll,
      ),
    );
  return {
    design: o.design,
    def: o.design.replace(/-\d+$/, ''),
    kind,
    name: o.name ?? o.design,
    coat: o.coat ?? {},
    roll,
    house,
    guests,
    when: { ...o.when, ...(o.high === undefined ? {} : { high: o.high }) },
    door: 0,
    doors: 1,
  };
}

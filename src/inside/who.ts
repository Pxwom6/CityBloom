import type { Person } from '../client/peopleWho';
import { personKey } from '../client/peopleWho';
import type { Wear } from './figure';
import { floorUnder, blocked, reach, type RoomGround, type Spots } from './ground';
import type { Place, PlaceFor, Pose } from './maker';
import { speck } from './shell';
import type { Shown } from './view';

/** Somebody who is in the room at this hour, before they have been given a place in it. */
export interface Guest {
  person: Person;
  /** Why they are here, and so where they'd be. */
  as: 'home' | 'work' | 'shop' | 'pupil' | 'teacher' | 'patient' | 'visit' | 'night';
  asleep?: boolean;
  /** What they do, under their name ("baker"). */
  role?: string;
  says: string;
  wear?: Wear;
}

/** Somebody with a place. */
export interface InRoom extends Shown {
  guest: Guest;
}

const LIKES: Record<Guest['as'], readonly PlaceFor[]> = {
  home: ['eat', 'rest', 'play', 'cook', 'watch', 'desk', 'work'],
  work: ['serve', 'cook', 'work', 'desk', 'teach', 'rest', 'watch'],
  shop: ['shop', 'eat', 'play', 'watch', 'rest'],
  pupil: ['learn', 'play', 'watch', 'rest', 'eat'],
  teacher: ['teach', 'work', 'desk', 'serve'],
  patient: ['rest', 'sleep', 'watch', 'eat'],
  visit: ['watch', 'rest', 'play', 'eat', 'shop'],
  // (On their round: wherever there is floor.)
  night: [],
};
/** Where somebody who was only going to finish this one thing has nodded off. */
const NODS: readonly PlaceFor[] = ['desk', 'work', 'rest', 'serve', 'learn', 'eat', 'watch'];

export const mealtimeAt = (hour: number): boolean =>
  (hour >= 6.5 && hour < 9) || (hour >= 12 && hour < 13.5) || (hour >= 17.5 && hour < 20);

/** Everybody to a place: the table at mealtimes, their bed at night, behind the counter or before it. */
export function placeAll(g: RoomGround, guests: readonly Guest[], hour: number, roll: number): InRoom[] {
  const free = new Map(g.places.map((p, i) => [i, p]));
  const out: InRoom[] = [];
  const mealtime = mealtimeAt(hour);
  const spare = spotsOf(g, roll);
  guests.forEach((guest, n) => {
    const p = guest.person;
    let likes = [...LIKES[guest.as]];
    if (guest.as === 'night') likes = guest.asleep ? [...NODS] : [];
    else if (guest.asleep) likes = p.age < 3 ? ['baby', 'sleep', 'rest'] : ['sleep', 'rest'];
    else if (guest.as === 'home') {
      if (p.age < 3) likes = ['baby', 'play', 'rest'];
      else if (!mealtime)
        likes =
          p.age < 18
            ? ['play', 'rest', 'desk', 'eat']
            : speck(roll, n) < 0.4
              ? ['cook', 'rest', 'play', 'desk', 'eat']
              : ['rest', 'play', 'eat', 'desk', 'cook'];
    }
    let found: [number, Place] | null = null;
    for (const use of likes) {
      const of = [...free].filter(([, q]) => q.use === use && (guest.as !== 'night' || q.pose === 'sit'));
      if (!of.length) continue;
      found = of[Math.floor(speck(roll + n * 3, use.length) * of.length)]!;
      break;
    }
    const key = personKey(p.id);
    const build = { face: p.face, age: p.age, wear: guest.wear, ...(guest.asleep ? { asleep: true } : {}) };
    if (found) {
      free.delete(found[0]);
      const q = found[1];
      const pose: Pose = guest.asleep && q.pose === 'sit' ? 'doze' : q.pose;
      out.push({ key, build, guest, at: q.at, face: q.face, pose });
      return;
    }
    const s = spare.next(out);
    // (Nowhere to nod off but the floor: down they sit, for just the one minute.)
    if (s) out.push({ key, build, guest, at: s.at, face: s.face, pose: guest.asleep ? 'doze' : 'stand' });
  });
  return out;
}

export interface Spot {
  at: [number, number, number];
  face: number;
}
/** Bare floor to stand on, away from the door, from everybody else, and from where somebody would sit. */
export function spotsOf(g: RoomGround, roll: number) {
  const [dx, dz] = [g.door.x, g.door.z];
  // (Looked for when first wanted: most rooms have a place for everybody.)
  const look = () =>
    (g.spots ?? reach(g).spots).filter(([x, z, y]) => {
      if ((x - dx) ** 2 + (z - dz) ** 2 < 2.2) return false;
      return !blocked(g, x, z, floorUnder(g, x, z, y), 0.42);
    });
  let good: Spots | null = null;
  let n = 0;
  return {
    next(taken: readonly Shown[]): Spot | null {
      good ??= look();
      for (let k = 0; k < 40 && good.length; k++) {
        const [x, z, y] = good[Math.floor(speck(roll + n++, 77) * good.length)]!;
        if (taken.some((t) => (t.at[0] - x) ** 2 + (t.at[2] - z) ** 2 < 0.7)) continue;
        return { at: [x, y, z], face: Math.round((speck(n, roll) - 0.5) * 120) };
      }
      return null;
    },
  };
}

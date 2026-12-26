import { Sewing, type Part } from './sewing';
import type { V3 } from '../models/kit/rounded';
import { ROOM_BODY, STREET_BODY, Trunk, type Body, type Joint } from './body';
import { BACK, both, LEG, SHOE, TOP, type Fit, type Moves } from './clothes';
import { FACE, HAIR, HAT, head, PUFF, whirl } from './heads';
import { dyeOf, type Look } from './look';
import { SUIT, type Costume } from './suits';
import {
  BACKS,
  FACES,
  HAIR_DYES,
  HAIRS,
  HATS,
  LEGS,
  OPEN_HATS,
  SHOES,
  SKINS,
  SUITS,
  TOPS,
  type HatId,
} from './wardrobe';

/** Somebody with everything on: plain parts, each on its joint, for whoever draws them. */
export interface Dressed {
  parts: { joint: Joint; part: Part }[];
  /** Where each joint turns. */
  pivots: Readonly<Record<Joint, V3>>;
  /** What the things on their back do by themselves. */
  wings: Moves | null;
  tail: Moves | null;
  spins: boolean;
  /** How high they reach (m), and how high their head and what is on it do. */
  top: number;
  crown: number;
}

/** Everything but the head left out: for a hat's card; or everything but the legs, as they see themselves on a ride. */
export type Only = 'all' | 'head' | 'legs';

/** Somebody in `look` on `body`, their own colour `mine` (#rrggbb). They stand at 0 and face −z. */
export function dressed(look: Look, body: Body, mine: string, only: Only = 'all'): Dressed {
  const parts: Dressed['parts'] = [];
  const on = (joint: Joint, make: (m: Sewing) => void) => {
    if (only === 'head' && joint !== 'head' && joint !== 'spin') return;
    if (only === 'legs' && joint !== 'legL' && joint !== 'legR') return;
    const m = new Sewing();
    if (joint === 'head' || joint === 'spin')
      m.at({ at: [0, body.head.y, 0], scale: body.head.r }, () => make(m));
    else make(m);
    for (const part of m.parts) parts.push({ joint, part });
  };
  const skin = SKINS[look.skin]!;
  const hairDye = HAIR_DYES[look.hairDye]!;
  const [hair] = HAIRS[look.hair]!;
  const [hat] = HATS[look.hat]!;
  const [back] = BACKS[look.back]!;
  const [suit] = SUITS[look.suit]!;
  const chest = new Trunk(body.chest, body.square);
  const fit = (c: string, trim = '#f4f4f0'): Fit => ({
    ...{ b: body, chest, hips: new Trunk(body.hips, body.square), skin, on, c, trim },
  });

  on('head', (m) => {
    head(m, skin);
    FACE[FACES[look.face]![0]](m, hairDye, skin);
  });

  let costume: Costume | null = null;
  if (suit !== 'none') {
    const cloth = hair === 'none' ? null : hairDye;
    costume = SUIT[suit](fit(dyeOf(look.suitDye, suit, mine)), hat !== 'none', cloth);
  } else {
    const [top] = TOPS[look.top]!;
    const [low] = LEGS[look.legs]!;
    const [shoes] = SHOES[look.shoes]!;
    TOP[top](fit(dyeOf(look.topDye, top, mine), dyeOf(look.trim, '', mine)));
    LEG[low](fit(dyeOf(look.legsDye, '', mine)), top);
    const feet = fit(dyeOf(look.shoeDye, shoes, mine));
    for (const s of both) on(s > 0 ? 'legL' : 'legR', (m) => SHOE[shoes](m, feet, s * body.leg.x, s));
  }

  const open = OPEN_HATS.has(hat);
  if (!costume || costume.hair) {
    const under = !open || (!!costume?.hat && hat === 'none');
    on('head', (m) => HAIR[hair]({ m, c: hairDye, trim: hairDye }, under));
  }
  let spins = false;
  if (hat !== 'none') {
    const c = dyeOf(look.hatDye, hat, mine);
    // On top of the hair, if it is one that lets that be; on top of a costume's own head.
    const puff = open && !costume ? (PUFF[hair] ?? 0) : 0;
    const wide = open && !costume ? 1 + puff * 0.45 : 1;
    // (What comes down over the head is worn a little back, clear of their eyes.)
    const [lift, k] = costume?.crown ?? [
      hat === 'phones' ? 0 : open ? puff * (hat === 'egg' ? 1 : 0.62) : (LOW[hat] ?? 0),
      wide,
    ];
    const set = { at: [0, lift, 0] as V3, scale: k };
    on('head', (m) => m.at(set, () => HAT[hat]({ m, c, trim: c })));
    if (hat === 'whirl') {
      spins = true;
      on('spin', (m) => m.at(set, () => whirl(m)));
    }
  }
  const y = chest.up(0.52);
  const z = chest.size(y)[1] + (costume?.deep ?? (back !== 'none' && look.top === HOODIE ? 0.01 : 0));
  const moves = BACK[back](fit(dyeOf(look.backDye, back, mine)), { y, z, tall: chest.high - chest.low });
  let top = 0;
  let crown = 0;
  for (const { joint, part } of parts)
    for (let i = 1; i < part.t.length; i += 3) {
      top = Math.max(top, part.t[i]!);
      if (joint === 'head' || joint === 'spin') crown = Math.max(crown, part.t[i]!);
    }

  const { arm, leg } = body;
  const wings = moves.wings ?? costume?.wings ?? null;
  const tail = moves.tail ?? costume?.tail ?? null;
  return {
    parts,
    pivots: {
      ...{ body: [0, leg.y, 0], head: [0, body.head.y - body.head.r, 0] },
      ...{ armL: [arm.x, arm.y, 0], armR: [-arm.x, arm.y, 0] },
      ...{ legL: [leg.x, leg.y, 0], legR: [-leg.x, leg.y, 0] },
      ...{ wingL: [0.03, y, z], wingR: [-0.03, y, z] },
      tail:
        tail === 'cape'
          ? [0, chest.high, z]
          : tail === 'jet'
            ? [0, y - (chest.high - chest.low) * 0.36, z + 0.1]
            : [0, y, z],
      spin: [0, body.head.y, 0],
    },
    ...{ wings, tail, spins, top, crown },
  };
}

const LOW: Partial<Record<HatId, number>> = {
  cap: 0.1,
  back: 0.1,
  beanie: 0.17,
  bucket: 0.2,
  winter: 0.2,
  hard: 0.13,
  horns: 0.14,
  whirl: 0.1,
  ranch: 0.06,
  ice: 0.08,
  wizard: 0.04,
};
const HOODIE = TOPS.findIndex(([id]) => id === 'hoodie');

export { ROOM_BODY, STREET_BODY };

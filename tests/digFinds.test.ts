import { PerspectiveCamera } from 'three';
import { describe, expect, it, vi } from 'vitest';
import type { StreetMsg, StreetNews } from '../relay/street';
import { cleanStreet, HANDS } from '../relay/street';
import { DIG, DRAWN, FIND_IDS, FINDS, PIT_STATES, type FindId } from '../src/data/dig';
import { FIND_WORDS } from '../src/data/digs/all';
import { STORIES } from '../src/data/paperStories';
import { KINDS } from '../src/render/dig/finds';
import type { Seat } from '../src/render/dig/hole';
import { DEEPEST, FLOORS, floorAt, pitModel } from '../src/render/dig/pit';
import type { DigEffects } from '../src/render/dig/show';
import { standBy } from '../src/render/dig/where';
import type { CivicData } from '../src/sim/protocol';
import { DOINGS } from '../src/street/dig/finds';
import { Friend } from '../src/street/mates/friend';
import { Teller, type Watcher } from '../src/street/mates/teller';
import type { Pose } from '../src/street/mates/track';
import type { StreetHost } from '../src/street/parts';

/**
 * What holds for whatever is under the hill (docs/plans/the-dig.md, `src/render/dig/find.ts`): that each of its pieces can
 * be got at and freed in every state, on a phone either way up, that it costs what a phone has, and that enough is said.
 */

const AT: Seat = { x: 412, y: 12, z: 233, yaw: 0.7 };
const STATES = [1, 2, 3, 4] as const;
const all = (find: FindId, state: number) => (1 << FINDS[find].pieces[state - 1]!) - 1;

describe.each(DRAWN.map((f) => [f] as const))('%s', (find) => {
  const kind = KINDS[find];
  const words = FIND_WORDS[find];

  it('has a place in the hole for every piece, and for whoever comes for it', () => {
    for (const state of STATES)
      for (let k = 0; k < FINDS[find].pieces[state - 1]!; k++) {
        const o = kind.dugAt(state, k);
        expect(o, `state ${state}, piece ${k}`).not.toBeNull();
        expect(floorAt(state, o!.x, o!.z, find), `state ${state}, piece ${k}`).not.toBeNull();
        const [u, v] = kind.standBy(state, k);
        expect(floorAt(state, u, v, find), `state ${state}, by piece ${k}`).not.toBeNull();
        expect(Math.hypot(u - o!.x, v - o!.z), `state ${state}, by piece ${k}`).toBeLessThan(kind.near);
      }
    for (const state of STATES) {
      const [u, v] = kind.standBy(state, null);
      expect(floorAt(state, u, v, find)).not.toBeNull();
    }
  });

  it('costs a phone what it has to spare, from the map and on foot, with its earth on and without', () => {
    const camera = new PerspectiveCamera();
    for (const state of STATES)
      for (const free of [0, all(find, state)]) {
        const show = kind.show(state, free, 'phone');
        const at = (z: number, me: { x: number; z: number } | null) => {
          camera.position.set(0, 0, z);
          show.lookFrom(me);
          show.update(0.05, camera);
          return show.triangles;
        };
        const what = `state ${state}, free ${free}`;
        expect(at(250, null), what).toBeLessThan(3_800);
        expect(at(40, null), what).toBeLessThan(7_400);
        // (Right in the middle of it, with all its earth on: the gnomes take 10,600.)
        expect(at(20, { x: 2, z: 6 }), what).toBeLessThan(11_000);
        show.dispose();
      }
  });

  it('shows nothing over the lawn before the first hole, and something in every one', () => {
    for (const state of STATES) {
      const show = kind.show(state, all(find, state), 'high');
      expect(show.triangles, `state ${state}`).toBeGreaterThan(20);
      for (const p of show.posts()) expect(p.y1, `state ${state}`).toBeGreaterThan(FLOORS[state - 1]!);
      show.dispose();
    }
  });

  it('has a hall in its scaffold: bones, and no more of them than a phone draws from afar', () => {
    const [bare, hall] = [pitModel(5, () => undefined, find), pitModel(5, kind.bones, find)];
    expect(hall.pos.length).toBeGreaterThan(bare.pos.length);
    expect(hall.far!.pos.length / 9).toBeLessThan(2_600);
  });

  it('is freed with a finger or the space bar, in every state and both ways up, and tells the city', () => {
    for (const [aspect, fov] of [
      [390 / 844, 70],
      [844 / 390, 54],
    ] as const)
      for (const state of STATES) {
        const pit = { id: 7, def: 'dig', ...AT, angle: -AT.yaw, side: -1, dig: { find, state, free: 0 } } as unknown as CivicData; // prettier-ignore
        const show = kind.show(state, 0, 'phone');
        show.group.position.set(AT.x, AT.y, AT.z);
        show.group.rotation.y = AT.yaw;
        show.group.updateMatrixWorld(true);
        const sent: number[] = [];
        const street = {
          lens: null as unknown,
          sounds: { play: vi.fn() },
          sound: () => null,
          game: {
            lessMotion: false,
            drawNow: vi.fn(),
            dispatch: (c: { piece: number }) => {
              sent.push(c.piece);
              pit.dig!.free |= 1 << c.piece;
              return Promise.resolve({ ok: true });
            },
          },
        };
        const effects = { pit, find: show, at: AT } as unknown as DigEffects;
        const lens = DOINGS[find].free(street as unknown as StreetHost, effects, () => null);
        street.lens = lens;
        lens.aspect = aspect;
        lens.held = true;
        const camera = new PerspectiveCamera(fov, aspect, 0.1, 500);
        let s = 0;
        for (; s < 90 && !lens.over; s += 1 / 30) {
          lens.frame(1 / 30);
          const by = standBy(pit);
          camera.position.set(by.x, AT.y + DEEPEST + 1.6, by.z);
          camera.lookAt(by.x + Math.cos(by.facing), AT.y + DEEPEST + 1.4, by.z + Math.sin(by.facing));
          lens.aim(camera, 1 / 30);
          show.update(1 / 30, camera);
        }
        expect(lens.over, `state ${state}: ${sent.length} out`).toBe(true);
        expect([...sent].sort((a, b) => a - b)).toEqual(FINDS[find].pieces.slice(state - 1, state).flatMap((n) => Array.from({ length: n }, (_, k) => k))); // prettier-ignore
        expect(lens.said).toBe(words.states[state - 1]!.done);
        // (Bent over the last of them: a minute at the most for all of a state.)
        expect(s, `state ${state}`).toBeLessThan(60);
        lens.dispose();
        show.dispose();
      }
  });

  it('is told of in every state: the card, the notices, down there and in the paper', () => {
    for (const s of words.states) for (const t of [s.title, s.digging, s.done]) expect(t).toMatch(/^[A-Z“]/);
    for (const t of [...words.done, words.open]) expect(t, t).toMatch(/^.{8,110}[.!?]$/);
    for (const t of [words.hall, words.down, words.doing.label, words.doing.note, words.doing.how])
      expect(t, t).toMatch(/^.{3,28}[^.]$/);
    words.pieces.forEach((list, k) => {
      expect(list, `state ${k + 1}`).toHaveLength(FINDS[find].pieces[k]!);
      for (const w of list) expect(w, w).toMatch(/^.{3,48}[.!?]$/);
    });
    const told = STORIES.filter((t) => t.kind === 'dig' && t.when?.includes(find));
    expect(told.map((t) => t.when![1])).toEqual(['s1', 's2', 's3', 's4', 'open']);
    // Each carries on from the one before.
    told.slice(1).forEach((t, k) => expect(t.follows).toBe(told[k]!.id));
  });
});

describe('what there may be', () => {
  it('is known by an id, and its hall by another', () => {
    expect(new Set(FIND_IDS.map((f) => FINDS[f].hall)).size).toBe(FIND_IDS.length);
    expect(DRAWN.length).toBeGreaterThan(0);
    for (const f of FIND_IDS) for (const n of FINDS[f].pieces) expect(n).toBeLessThanOrEqual(12);
    expect(DIG.hours * 60).toBeGreaterThan(12);
    expect(PIT_STATES).toBe(4);
  });
});

describe('what friends’ hands do down there', () => {
  const pose: Pose = { x: 0, y: 0, z: 0, heading: 0, speed: 0, doing: 'stand' };
  const near: Watcher[] = [{ x: 3, z: 0, reach: 0 }];
  const LOOK = { cap: '#d8433b', car: null };
  type Place = Extract<StreetMsg, { s: unknown }>;

  it('goes with the next word, the last few of a quick hand in one, and nowhere once it is old', () => {
    const t = new Teller();
    t.next(pose, LOOK, near, 0);
    t.next(pose, LOOK, near, 4000);
    t.did(3, 5000);
    expect(t.next(pose, LOOK, near, 5010)).toMatchObject({ g: [1, 3] });
    for (let k = 0; k < 6; k++) t.did(10 + k, 5020 + k * 10);
    expect(t.next(pose, LOOK, near, 5100)).toBeNull();
    expect(t.next(pose, LOOK, near, 5215)).toMatchObject({ g: [7, 12, 13, 14, 15] });
    const later = t.next({ ...pose, x: 4 }, LOOK, near, 9000) as Place;
    expect(later.g).toBeUndefined();
  });

  it('is believed only as a few small whole numbers, and only out of doors', () => {
    const s = [1, 2, 3, 4, 5, 6, 0];
    expect(cleanStreet({ t: 'st', s, g: [9, 1, 63] })).toEqual({ t: 'st', s, g: [9, 1, 63] });
    for (const g of [[9], [9, 64], [9, 0], [0, 1], [9, 'x'], 'x', {}, [9, 1, 2, 3, 4, 5], [2e6, 1], [9, NaN]])
      expect(cleanStreet({ t: 'st', s, g }), JSON.stringify(g)).toEqual({ t: 'st', s });
    // (`d` is how somebody drives a dodgem: not this.)
    expect(cleanStreet({ t: 'st', s, d: [9, 1] })).toEqual({ t: 'st', s });
    const inside = [1, 2, 3, 4, 5, 6, 6];
    expect(cleanStreet({ t: 'st', s: inside, g: [9, 1] })).toEqual({ t: 'st', s: inside });
  });

  it('is heard once each, not from before one came, and at most the last few', () => {
    const f = new Friend(2, '#d8433b');
    const hear = (g?: number[]) => {
      f.hear({ t: 'st', from: 2, s: [1, 0, 0, 0, 0, 0, 0], ...(g ? { g } : {}) } as Extract<StreetNews, { s: unknown }>, 100); // prettier-ignore
      return f.done.splice(0);
    };
    // What they did before we came is over.
    expect(hear([40, 1, 2, 3, 4])).toEqual([]);
    expect(hear([41, 2, 3, 4, 5])).toEqual([5]);
    expect(hear([41, 2, 3, 4, 5])).toEqual([]);
    expect(hear()).toEqual([]);
    expect(hear([43, 4, 5, 6, 7])).toEqual([6, 7]);
    expect(hear([90, 1, 1, 1, 9])).toHaveLength(HANDS.last);
    // (Their page has been loaded again: it counts from the start.)
    expect(hear([1, 8])).toEqual([8]);
  });
});

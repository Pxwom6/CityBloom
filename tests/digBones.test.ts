import { PerspectiveCamera, Vector3, type Group, type Mesh } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { FINDS, PIT_STATES } from '../src/data/dig';
import { RIB_WORDS } from '../src/data/digs/bones';
import { BonesShow, pieceAt } from '../src/render/dig/bones';
import { bonesEarth, digger, LITTLE, RIBS, SNAIL, snailAt } from '../src/render/dig/bonesShape';
import { FLOORS, floorAt } from '../src/render/dig/pit';
import type { DigEffects } from '../src/render/dig/show';
import { bones, Knocking, Playing } from '../src/street/dig/bones';
import type { FindPlay } from '../src/street/dig/find';
import { pitchOf } from '../src/street/dig/noises';
import type { StreetHost } from '../src/street/parts';

/** The digger under the hill (docs/plans/the-dig.md): knocked free note by note, played by one or by two, and set to work by it. */

const camera = new PerspectiveCamera();
const AT = { x: 0, y: 0, z: 0, yaw: 0 };
const ALL = (1 << FINDS.bones.pieces[3]) - 1;

describe('the digger', () => {
  it('shows nothing of itself but what the hole has room for: no legs on a bath, and nothing over the way down', () => {
    for (const state of [1, 2, 3, 4]) {
      const { pos } = digger(state, 2);
      for (let k = 0; k < pos.length; k += 9) {
        const [x, y, z] = [0, 1, 2].map((a) => (pos[k + a]! + pos[k + a + 3]! + pos[k + a + 6]!) / 3) as [number, number, number]; // prettier-ignore
        expect(y - 4, `state ${state} at ${x}, ${z}`).toBeLessThan(0.05);
        if (state < 3) expect(z).toBeGreaterThan(state === 1 ? 8 : 1);
      }
      // (A knee sticks out to the right of its hips: only from the third hole on.)
      const knee = Array.from({ length: pos.length / 3 }, (_, k) => pos.slice(k * 3, k * 3 + 3)).some(
        ([x, , z]) => Math.hypot(x! - 7.7, z! - 7.6) < 0.6,
      );
      expect(knee, `state ${state}`).toBe(state > 2);
    }
  });

  it('has all of its earth in the hole, and a bit of it under every finger that asks', () => {
    for (let state = 1; state <= PIT_STATES; state++) {
      for (const l of bonesEarth(state)) expect(floorAt(state, l.at[0], l.at[2]), `state ${state}, ${l.piece}`).not.toBeNull(); // prettier-ignore
      const show = new BonesShow(state, 0, 'phone');
      for (let piece = 0; piece < FINDS.bones.pieces[state - 1]!; piece++) {
        const { at, to } = pieceAt(state, piece);
        const toward = new Vector3(to[0], 0.3, to[1]).normalize();
        const crust = show.open(piece, toward)!;
        expect(crust.left).toBe(crust.all);
        // From in front of it, straight at its middle.
        const mid = new Vector3(...at);
        const first = crust.under(mid.clone().addScaledVector(toward, 5), toward.clone().negate());
        expect(first, `state ${state}, piece ${piece}`).not.toBeNull();
        const before = crust.triangles;
        show.knock(first!);
        expect(crust.left).toBe(crust.all - 1);
        expect(crust.triangles).toBeLessThan(before);
        expect(show.clods.count).toBeGreaterThan(0);
        // Every bit has some of it, and all of them together are all there is.
        while (crust.first !== null) show.knock(crust.first);
        expect(crust.triangles).toBe(0);
        // Given up: it is as it was.
        show.close();
        expect(show.crust).toBeNull();
      }
      show.dispose();
    }
  });

  it('has every bit of its earth where a thumb goes to, on a phone either way up and on a laptop', () => {
    const missed: string[] = [];
    for (const [aspect, fov] of [
      [390 / 844, 70],
      [844 / 390, 54],
      [1280 / 800, 54],
    ] as const)
      for (let state = 1; state <= PIT_STATES; state++)
        for (let piece = 0; piece < FINDS.bones.pieces[state - 1]!; piece++) {
          const show = new BonesShow(state, (1 << piece) - 1, 'phone');
          const street = {
            ...{ lens: null, sound: () => null, sounds: { play: vi.fn() }, say: vi.fn() },
            game: { lessMotion: true, drawNow: vi.fn(), dispatch: () => Promise.resolve({ ok: true }) },
          };
          const pit = { id: 1, dig: { find: 'bones', state, free: (1 << piece) - 1 } };
          const effects = { find: show, at: AT, pit } as unknown as DigEffects;
          const lens = new Knocking(street as unknown as StreetHost, effects, () => null);
          const cam = new PerspectiveCamera(fov, aspect, 0.1, 200);
          for (let t = 0; t < 2; t += 0.05) lens.aim(cam, 0.05);
          // The middle of the picture: clear of the button under it, and of the words at its top corner.
          let taps = 0;
          for (let y = 0.7; y > -0.5; y -= 0.1)
            for (let x = -0.7; x < 0.71; x += 0.1, taps++) if (show.crust?.left) lens.press(x, y);
          const { left } = show.crust ?? { left: 0 };
          // (The last of it can't hold on by itself.)
          for (let t = 0; t < 0.6; t += 0.05) lens.frame(0.05);
          if (!lens.said) missed.push(`${aspect.toFixed(2)}, state ${state}, piece ${piece}: ${left} of ${show.crust!.all} left`); // prettier-ignore
          expect(taps).toBeGreaterThan(100);
          show.dispose();
        }
    expect(missed).toEqual([]);
  });

  it('rings from the left to the right, five notes to the octave', () => {
    const notes = Array.from({ length: 11 }, (_, k) => pitchOf(k));
    notes.slice(1).forEach((f, k) => expect(f).toBeGreaterThan(notes[k]!));
    expect(notes[5]! / notes[0]!).toBeCloseTo(2);
    expect(notes[10]! / notes[0]!).toBeCloseTo(4);
    expect(pitchOf(3, 0.4)).toBeLessThan(pitchOf(3));
  });

  const band = (show: BonesShow) => {
    const said: string[] = [];
    const did: number[] = [];
    const street = {
      say: (t: string) => said.push(t),
      lens: null as unknown,
      sound: () => null,
      sounds: { play: vi.fn() },
      game: { mates: { here: { did: (p: number) => did.push(p) } }, drawNow: vi.fn(), lessMotion: true },
    };
    const effects = {
      find: show,
      at: AT,
      pit: { id: 1, dig: { find: 'bones', state: show.state, free: 0 } },
    };
    const it = bones.play!(
      street as unknown as StreetHost,
      effects as unknown as DigEffects,
      () => null,
    ) as FindPlay;
    const me = { x: -7, y: 0, z: 8 };
    const frame = (dt = 0.05) => {
      show.update(dt, camera);
      it.frame(dt, { show, at: AT, camera, me, friends: [], busy: false });
    };
    frame();
    return { it, said, did, frame, street, me, effects };
  };
  const arms = (show: BonesShow) => {
    const out: number[] = [];
    show.group.traverse((o) => o.type === 'Group' && o.rotation.y && out.push(o.rotation.y));
    return out.length;
  };

  it('is played once its ribs are bare: a tap on any of them, a tune for the space bar, and friends hear it', () => {
    expect(band(new BonesShow(2, 7, 'phone')).it.offer!({ x: -7, z: 8 })).toBeNull();
    for (const aspect of [390 / 844, 4 / 3, 16 / 9, 844 / 390]) {
      const show = new BonesShow(3, 0, 'phone');
      const { it: b, did, street, me, frame } = band(show);
      const o = b.offer!(me)!;
      expect(o.label).toBe(RIB_WORDS.label);
      o.go();
      const lens = street.lens as Playing;
      expect(lens).toBeInstanceOf(Playing);
      const cam = new PerspectiveCamera(aspect < 1 ? 70 : 54, aspect, 0.1, 200);
      cam.position.set(-7, -2, 8);
      for (let t = 0; t < 2; t += 0.05) lens.aim(cam, 0.05);
      expect(lens.hint).toBe(RIB_WORDS.how);
      expect(lens.count).toEqual({ out: 0, all: 0 });
      // Each of the eight is in the picture, and is the one that sounds when it is touched.
      const ys: number[] = [];
      RIBS.forEach((r) => {
        const p = new Vector3(r.at[0], r.at[1] - 4, r.at[2]).project(cam);
        expect(Math.max(Math.abs(p.x), Math.abs(p.y)), `rib ${r.k}, ${aspect}`).toBeLessThan(0.92);
        ys.push(aspect < 1 ? p.y : p.x);
        lens.press(p.x, p.y);
        expect(did.at(-1)).toBe(r.k + 1);
      });
      // (Held upright there is room over them for the head of the big one, who works to it.)
      const at = ([x, y, z]: readonly number[]) => new Vector3(x, y! - 4, z).project(cam);
      if (aspect < 1) {
        const p = at(pieceAt(4, 0).at);
        expect(Math.max(Math.abs(p.x), Math.abs(p.y))).toBeLessThan(0.85);
        expect(p.y).toBeGreaterThan(Math.max(...ys));
      } else {
        // (And sideways all three of them are at it to the right of the ribs, a finger's breadth clear of them.)
        const band = [pieceAt(4, 0).at, ...LITTLE.map((o) => [o.at[0], o.size, o.at[2]])];
        band.forEach((o, k) => {
          const p = at(o);
          expect(p.x, `${k} of them, ${aspect}`).toBeGreaterThan(0.4);
          expect(p.x, `${k} of them, ${aspect}`).toBeLessThan(0.95);
          expect(Math.abs(p.y), `${k} of them, ${aspect}`).toBeLessThan(0.9);
        });
      }
      // (Low to high: from the bottom up, or from the left to the right.)
      ys.slice(1).forEach((y, k) => expect(y).toBeGreaterThan(ys[k]!));
      expect(lens.hint).toBeNull();
      const n = did.length;
      lens.held = true;
      for (let t = 0; t < 2; t += 0.05) {
        lens.frame(0.05);
        frame();
      }
      expect(did.length - n).toBeGreaterThan(6);
      show.dispose();
    }
  });

  it('is over for whoever plays it when a friend digs on: those ribs are gone, and nobody plays on nothing', () => {
    const show = new BonesShow(3, 31, 'phone');
    const { it: b, did, street, me, frame, effects } = band(show);
    b.offer!(me)!.go();
    const lens = street.lens as Playing;
    const cam = new PerspectiveCamera(54, 844 / 390, 0.1, 200);
    const wait = () => {
      for (let t = 0; t < 1; t += 0.05) {
        lens.frame(0.05);
        frame();
        lens.aim(cam, 0.05);
      }
    };
    wait();
    expect(street.lens).toBe(lens);
    effects.find = new BonesShow(4, 0, 'phone');
    wait();
    expect(street.lens).toBeNull();
    lens.press(0, 0);
    expect(did).toEqual([]);
    effects.find.dispose();
    show.dispose();
  });

  it('works to music, all three of them, a stroke a note, and stops with it; the snail does not', () => {
    const show = new BonesShow(4, ALL, 'high');
    const { it: b, said, frame } = band(show);
    for (let t = 0; t < 2; t += 0.05) frame();
    expect(arms(show)).toBe(0);
    for (let k = 0; k < 5; k++) {
      b.heard!({ id: 3, x: -6, z: 8, way: 0 }, 1 + k);
      for (let t = 0; t < 0.3; t += 0.05) frame();
    }
    expect(said).toEqual([RIB_WORDS.first]);
    expect(arms(show)).toBe(3);
    for (let t = 0; t < 3; t += 0.05) frame();
    const still = () => {
      const l: number[] = [];
      show.group.traverse((o) => o.type === 'Group' && l.push(o.rotation.y));
      return l;
    };
    const was = still();
    for (let t = 0; t < 2; t += 0.05) frame();
    expect(still()).toEqual(was);
    const [a, z] = [snailAt(10), snailAt(20)];
    expect(z.x).toBeGreaterThan(a.x);
    for (let t = 0; t < 3000; t += 37) {
      const { x } = snailAt(t);
      expect(floorAt(4, x, SNAIL.z)).toBe(FLOORS[3]);
    }
    show.dispose();
  });

  it('is a duet when two play within a few seconds of each other', () => {
    const show = new BonesShow(4, ALL, 'high');
    const { it: b, said, frame } = band(show);
    b.heard!({ id: 3, x: -6, z: 8, way: 0 }, 2);
    frame();
    b.heard!({ id: 3, x: -6, z: 8, way: 0 }, 3);
    frame();
    expect(said).not.toContain(RIB_WORDS.two);
    b.heard!({ id: 4, x: -6, z: 8, way: 0 }, 5);
    expect(said).toContain(RIB_WORDS.two);
    // (A rib nobody has is nobody's.)
    b.heard!({ id: 4, x: -6, z: 8, way: 0 }, 40);
    // They hop to it.
    let up = 0;
    const small = show.group.children[0]!.children[0] as Group;
    for (let t = 0; t < 0.3; t += 0.02) {
      frame(0.02);
      up = Math.max(up, ...small.children.filter((o) => !(o as Mesh).isMesh).map((o) => o.position.y));
    }
    expect(up).toBeGreaterThan(0.05);
    show.dispose();
  });
});

/** What a ride costs a phone: gears of its own, and only what can be seen from the seat (docs/plans/light-feet.md). */
import { Box3, type InstancedMesh, type Mesh, PerspectiveCamera, Sphere, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import type { Game } from '../src/game';
import { SCENERY_RES } from '../src/client/drawnGround';
import { frameDue, frameTurn } from '../src/client/frameCap';
import { View } from '../src/render/lodChunks';
import { TerrainRenderer } from '../src/render/terrain';
import { RIDE, RideGears } from '../src/seat/gears';
import { GEARS, Pace, THIRTY } from '../src/street/pace';
import { worldOf } from './drawn';
import { newSim } from './helpers';
import { streets } from './streets';

/** As much of the game as the gears ask for. */
function page(street: number | null, settings: Partial<Game['settings']> = {}) {
  const drawn = { sharp: 0, shade: false, back: 0 };
  const game = {
    settings: { shadows: false, batterySaver: false, fpsCap: 60, ...settings },
    street: street === null ? null : { gear: street, offRide: () => drawn.back++ },
    renderer: {
      sharpness: (s: number) => (drawn.sharp = s),
      setShadows: (on: boolean) => (drawn.shade = on),
    },
  };
  return { game: game as unknown as Game, drawn };
}
/**
 * So many seconds on a screen that offers a frame every so often (ms), and a chip that takes so long over each (`cost`):
 * the next is offered once the last is done. Gives back how often one was drawn over the last second.
 */
const ride = (
  g: RideGears,
  cost: (sharp: number, shade: boolean) => number,
  screen = 1000 / 60,
  long = 30,
) => {
  let [turn, last, drawn] = [-Infinity, 0, 0];
  for (let t = 0, busy = 0; t < long * 1000; t += screen) {
    if (t < busy - 0.01) continue;
    g.offered(t);
    if (!frameDue(t, turn, g.fps)) continue;
    turn = frameTurn(t, turn, g.fps);
    const { sharp, shade } = RIDE[g.gear]!;
    busy = t + cost(sharp, shade);
    if (last) g.timed(t - last, 4);
    last = t;
    if (t > (long - 1) * 1000) drawn++;
  }
  return drawn;
};

describe('a ride on a phone', () => {
  it('goes at sixty, though the street had got stuck at thirty', () => {
    const { game, drawn } = page(THIRTY);
    const g = new RideGears(game);
    expect(g.fps).toBe(60);
    expect(ride(g, () => 9)).toBeGreaterThan(56);
    expect([g.fps, drawn.sharp, drawn.shade]).toEqual([60, GEARS[0]!.sharp, true]);
    g.dispose();
    expect(drawn.back, 'the street has its own picture back').toBe(1);
  });

  it('is drawn coarser before it is drawn less often, and is tried finer the next time round', () => {
    const { game, drawn } = page(null);
    const g = new RideGears(game);
    // (Too much for this phone, but for the last gear at sixty.)
    expect(ride(g, (sharp, shade) => 6 + 9 * sharp + (shade ? 5 : 0))).toBeGreaterThan(56);
    expect([g.fps, drawn.sharp, drawn.shade]).toEqual([60, 1, false]);
    const { gear } = g;
    g.again();
    expect(g.gear).toBe(gear - 1);
    // A phone that can't do it at all still gets there, at thirty.
    ride(g, () => 25);
    expect(g.fps).toBe(30);
    expect(ride(g, () => 25)).toBeGreaterThan(27);
    g.dispose();
    expect(drawn.shade).toBe(false);
  });

  it('is as sharp as ever on a screen that offers thirty and no more', () => {
    const { game, drawn } = page(null);
    const g = new RideGears(game);
    expect(ride(g, () => 9, 1000 / 30)).toBeGreaterThan(27);
    expect([g.fps, drawn.sharp, drawn.shade]).toEqual([30, GEARS[0]!.sharp, true]);
  });

  it('takes a busy chip for what it is, not for a screen that offers thirty', () => {
    // (As noted on a Mac made slow: what the screen offered from when nothing more was drawn, ms apart.)
    for (const offers of [
      [17, 50, 33, 17, 17],
      [50, 17, 33, 17, 17],
      [33, 33, 33, 17, 17],
      [33, 17, 17],
    ]) {
      const g = new Pace(0, 0, RIDE, true);
      let t = 0;
      const drawn = () => {
        g.offered(t);
        g.note(1000 / 30, 7);
      };
      // Every frame a hair too long, and so at thirty, until the screen is asked.
      for (let k = 0; g.fps > 20 && k < 200; k++, t += 1000 / 30) drawn();
      expect(g.fps, 'asked').toBeLessThan(20);
      let [turn, n] = [t, 0];
      while (g.fps < 20 && n < offers.length) {
        t += offers[n++]!;
        g.offered(t);
        if (frameDue(t, turn, g.fps)) turn = t;
      }
      expect(turn, `drawn again once it is clear (${offers})`).toBe(t);
      g.note(100, 7);
      expect([g.gear, g.fps], offers.join()).toEqual([1, 60]);
    }
  });

  it('stays at sixty while most of its frames come on time, and gives it up when they don’t', () => {
    const g = new RideGears(page(null).game);
    // Every third frame of three seconds waits for the screen's next, whatever is drawn.
    const some = (every: number, seconds: number) => {
      for (let k = 0; k < seconds * 60; k++) g.timed(k % every ? 1000 / 60 : 1000 / 30, 7);
    };
    some(3, 30);
    expect(RIDE[g.gear]).toEqual({ fps: 60, sharp: 1, shade: false });
    some(1, 5);
    expect(g.fps).toBe(30);
  });

  it('is at thirty for whoever saves battery or asked for thirty', () => {
    for (const o of [{ batterySaver: true }, { fpsCap: 30 as const }]) {
      const g = new RideGears(page(0, o).game);
      expect(ride(g, () => 9)).toBeGreaterThan(27);
      expect(RIDE[g.gear]).toEqual({ fps: 30, sharp: GEARS[0]!.sharp, shade: true });
    }
    expect(new RideGears(page(null, { batterySaver: true }).game).fps).toBe(30);
    expect(new RideGears(page(0, { fpsCap: 30 }).game).fps).toBe(30);
  });
});

describe('from down there', () => {
  it('cars are drawn where they can be seen, whole when they are near and plain from afar', () => {
    const s = streets('Saves/Town20k.citybloom');
    // (Into the morning, when people drive to work.)
    for (let k = 0; k < 240; k++) s.step(1);
    const { traffic } = s;
    const count = (afar: boolean) =>
      (traffic.group.children as InstancedMesh[])
        .filter((m) => m.name.endsWith('-afar') === afar)
        .reduce((n, m) => n + m.count, 0);
    const all = count(false);
    expect(all).toBeGreaterThan(20);
    const eye = new PerspectiveCamera(60, 2, 0.1, 9000);
    const c = traffic.cars[0]!;
    eye.position.set(c.x + 30, c.y + 2, c.z);
    eye.lookAt(c.x, c.y, c.z);
    const view = new View().from(eye);
    const shape = (traffic.group.children[0] as Mesh).geometry;
    const shapes = { sedan: shape.clone(), hatch: shape.clone(), van: shape.clone(), truck: shape.clone() };
    const { material } = traffic.group.children[0] as Mesh;
    traffic.dress({ shapes, paint: material as never, near: 90 });
    traffic.view = { eye: eye.position, sees: (x, y, z, r) => view.sees(x, y, z, r) };
    traffic.update(s.tick);
    const [near, afar] = [count(false), count(true)];
    const seen = traffic.cars.filter((o) => view.sees(o.x, o.y, o.z, o.half));
    expect(near + afar).toBe(seen.length);
    expect(near).toBe(seen.filter((o) => Math.hypot(o.x - eye.position.x, o.y - eye.position.y, o.z - eye.position.z) <= 90).length); // prettier-ignore
    expect(near).toBeGreaterThan(0);
    expect(near + afar).toBeLessThan(all);
    // Back on the map: every one of them, as it was.
    traffic.dress(null);
    traffic.view = null;
    traffic.update(s.tick);
    expect([count(false), count(true)]).toEqual([traffic.cars.length, 0]);
    expect((traffic.group.children[0] as Mesh).geometry).toBe(shape);
  });

  it('from the ground the country is in squares, each known by where it is; from above it is one', () => {
    const t = new TerrainRenderer(worldOf(newSim({ seed: 'hill', preset: 'highlands' })));
    const country = () => (t.group.children as Mesh[]).filter((o) => o.name === 'terrain-scenery');
    const [whole, ...more] = country();
    expect(more).toEqual([]);
    const others = t.group.children.length - 1;
    t.inSquares(true);
    const parts = country();
    expect(parts.length).toBeGreaterThan(8);
    expect(t.group.children.length).toBe(others + parts.length);
    const idx = whole!.geometry.getIndex()!;
    const pos = whole!.geometry.getAttribute('position');
    const at = new Vector3();
    let next = 0;
    for (const { geometry: g } of parts) {
      // (One set of corners and triangles on the graphics chip for all of them.)
      expect([g.getIndex(), g.getAttribute('position')]).toEqual([idx, pos]);
      expect(g.getIndex()).toBe(idx);
      const { start, count } = g.drawRange;
      expect(start, 'each goes on where the last ended').toBe(next);
      next += count;
      const box = new Box3();
      for (let k = start; k < next; k++) box.expandByPoint(at.fromBufferAttribute(pos as never, idx.getX(k)));
      const ball = box.getBoundingSphere(new Sphere());
      expect(g.boundingSphere!.radius).toBeCloseTo(ball.radius, 3);
      expect(g.boundingSphere!.center.distanceTo(ball.center)).toBeLessThan(1e-3);
    }
    expect(next, 'and together they are all of it').toBe(idx.count);
    expect(idx.count / 3).toBeGreaterThan(SCENERY_RES * SCENERY_RES);
    t.inSquares(false);
    expect(country()).toEqual([whole]);
  });
});

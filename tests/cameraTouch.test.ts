import { PerspectiveCamera } from 'three';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CameraController, TOUCH } from '../src/render/camera';

/**
 * Fingers on the map, without a browser: the camera's listeners are caught from a stand-in canvas
 * and window and called with pointer events made by hand (a real phone's, in order and in time).
 */
type Listener = (e: unknown) => void;
const onWindow = new Map<string, Listener[]>();
const savedWindow = (globalThis as { window?: unknown }).window;

beforeAll(() => {
  (globalThis as { window?: unknown }).window = {
    addEventListener: (type: string, on: Listener) => onWindow.set(type, [...(onWindow.get(type) ?? []), on]),
  };
});
afterAll(() => {
  (globalThis as { window?: unknown }).window = savedWindow;
});

const W = 390;
const H = 664;

function phone() {
  onWindow.clear();
  const onCanvas = new Map<string, Listener[]>();
  const canvas = {
    addEventListener: (type: string, on: Listener) => onCanvas.set(type, [...(onCanvas.get(type) ?? []), on]),
    getBoundingClientRect: () => ({ left: 0, top: 0, width: W, height: H }),
    setPointerCapture: () => {},
  };
  const camera = new PerspectiveCamera(45, W / H, 1, 20000);
  const cam = new CameraController(camera, canvas as unknown as HTMLElement, () => 0);
  cam.setPose({ x: 2000, z: 2000, distance: 600, yaw: 0, tilt: 0.6 }, true);
  camera.updateMatrixWorld(true);
  const send = (type: string, id: number, x: number, y: number, t: number, first = id === 1) => {
    const e = {
      type,
      pointerType: 'touch',
      pointerId: id,
      clientX: x,
      clientY: y,
      button: 0,
      isPrimary: first,
      timeStamp: t,
      preventDefault: () => {},
    };
    const on = type === 'pointerdown' ? onCanvas.get(type) : onWindow.get(type);
    for (const f of on ?? []) f(e);
    // As the renderer does each frame.
    camera.updateMatrixWorld(true);
  };
  /** Frames of `ms` each until `until` ms have gone by. */
  const run = (until: number, ms = 16) => {
    for (let t = 0; t < until; t += ms) {
      cam.update(ms / 1000);
      camera.updateMatrixWorld(true);
    }
  };
  return { cam, send, run };
}

type Pt = { x: number; y: number };
const C = { x: W / 2, y: H / 2 };
const around = (deg: number, r: number): Pt => ({
  x: C.x + r * Math.cos((deg * Math.PI) / 180),
  y: C.y + r * Math.sin((deg * Math.PI) / 180),
});

/** Two fingers from a0, b0 to a1, b1 in `steps` moves 16 ms apart, then both lift. */
function two(p: ReturnType<typeof phone>, a0: Pt, b0: Pt, a1: Pt, b1: Pt, steps = 10): void {
  const at = (a: Pt, b: Pt, k: number) => ({
    x: a.x + ((b.x - a.x) * k) / steps,
    y: a.y + ((b.y - a.y) * k) / steps,
  });
  p.send('pointerdown', 1, a0.x, a0.y, 0);
  p.send('pointerdown', 2, b0.x, b0.y, 0);
  for (let k = 1; k <= steps; k++) {
    const a = at(a0, a1, k);
    const b = at(b0, b1, k);
    p.send('pointermove', 1, a.x, a.y, k * 16);
    p.send('pointermove', 2, b.x, b.y, k * 16);
  }
  p.send('pointerup', 2, b1.x, b1.y, steps * 16 + 4);
  p.send('pointerup', 1, a1.x, a1.y, steps * 16 + 6);
}

describe('two fingers on the map', () => {
  it('a pinch by a hand that turns a little zooms and does not turn the map', () => {
    const p = phone();
    // Fingers 80 px apart spread to 240 while the hand turns 8 degrees.
    two(p, around(180, 40), around(0, 40), around(188, 120), around(8, 120));
    expect(p.cam.goal.distance).toBeCloseTo(200, 0);
    expect(p.cam.goal.yaw, 'no turn under the threshold').toBe(0);
  });

  it('a clear twist turns it, from where the fingers passed the threshold (no jump)', () => {
    const p = phone();
    const turn = 40;
    two(p, around(180, 80), around(0, 80), around(180 + turn, 80), around(turn, 80), 20);
    // Each step is 2 degrees: the threshold (12 degrees) is passed at the sixth, and the view
    // follows from there.
    const followed = ((turn - 12) * Math.PI) / 180;
    // (Within a degree or so: the fingers' moves arrive one at a time.)
    expect(Math.abs(p.cam.goal.yaw - followed)).toBeLessThan(0.03);
    expect(Math.abs(p.cam.goal.yaw)).toBeLessThan((turn * Math.PI) / 180);
    expect(TOUCH.twist).toBeCloseTo((12 * Math.PI) / 180, 2);
    expect(p.cam.goal.distance, 'and it does not zoom').toBeCloseTo(600, 0);
  });

  it('does not glide when the fingers lift from a pinch', () => {
    const p = phone();
    two(p, around(180, 40), around(0, 40), around(180, 120), around(0, 120));
    expect(p.cam.gliding).toBe(false);
  });
});

describe('one finger flicks the map', () => {
  /** A finger from x0 to x1 across the screen's middle in `steps` moves 16 ms apart; lifts `rest` ms after the last. */
  function swipe(p: ReturnType<typeof phone>, x0: number, x1: number, steps: number, rest = 8): void {
    p.send('pointerdown', 1, x0, C.y, 0);
    for (let k = 1; k <= steps; k++) p.send('pointermove', 1, x0 + ((x1 - x0) * k) / steps, C.y, k * 16);
    p.send('pointerup', 1, x1, C.y, steps * 16 + rest);
  }

  it('the map glides on the way it was going, and comes to rest', () => {
    const p = phone();
    const x0 = p.cam.goal.x;
    swipe(p, 100, 300, 8);
    const dragged = p.cam.goal.x - x0;
    expect(dragged, 'the finger pulled the map with it').toBeLessThan(-50);
    expect(p.cam.gliding).toBe(true);
    p.run(160);
    const early = p.cam.goal.x - x0;
    expect(early, 'it carries on the same way').toBeLessThan(dragged - 10);
    // The view is with the goal (no easing lag as the glide takes over from the finger).
    expect(p.cam.current.x).toBeCloseTo(p.cam.goal.x, 6);
    p.run(4000);
    expect(p.cam.gliding, 'and stops by itself').toBe(false);
    const total = p.cam.goal.x - x0;
    expect(total).toBeLessThan(early);
    // About the flick's speed times the time it takes to die away, no more.
    const speed = dragged / (8 * 0.016);
    expect(Math.abs(total - dragged)).toBeLessThan(Math.abs(speed) * TOUCH.glide.tau * 1.1);
    expect(Math.abs(p.cam.goal.z - 2000), 'straight on').toBeLessThan(1);
    expect(p.cam.settled()).toBe(true);
  });

  it('a finger that came to rest before lifting leaves the map where it is', () => {
    const p = phone();
    swipe(p, 100, 300, 8, 200);
    expect(p.cam.gliding).toBe(false);
  });

  it('a slow drag does not glide', () => {
    const p = phone();
    swipe(p, 190, 196, 20);
    expect(p.cam.gliding).toBe(false);
  });

  it('a touch catches a gliding map, and so does moving the camera from the game', () => {
    const p = phone();
    swipe(p, 100, 300, 8);
    expect(p.cam.gliding).toBe(true);
    p.send('pointerdown', 1, 200, 300, 500);
    expect(p.cam.gliding).toBe(false);
    p.send('pointerup', 1, 200, 300, 900);
    swipe(p, 100, 300, 8);
    expect(p.cam.gliding).toBe(true);
    p.cam.setPose({ x: 1000 });
    expect(p.cam.gliding).toBe(false);
  });

  it('no glide with reduced motion, or while a menu holds the camera', () => {
    const p = phone();
    p.cam.glide = false;
    swipe(p, 100, 300, 8);
    expect(p.cam.gliding).toBe(false);
    const q = phone();
    swipe(q, 100, 300, 8);
    q.cam.inputEnabled = false;
    q.run(32);
    expect(q.cam.gliding).toBe(false);
  });

  it('a finger the phone took away without a word is forgotten: the next one alone moves the map', () => {
    const p = phone();
    p.send('pointerdown', 1, 100, C.y, 0);
    p.send('pointermove', 1, 120, C.y, 16);
    // (Its share sheet, a call, the way home: no release ever comes.)
    const was = { ...p.cam.goal };
    p.send('pointerdown', 9, 300, C.y, 3000, true);
    for (let k = 1; k <= 8; k++) p.send('pointermove', 9, 300 - 15 * k, C.y, 3000 + k * 16, true);
    expect(p.cam.goal.distance, 'it pinches with nobody').toBe(was.distance);
    expect(Math.hypot(p.cam.goal.x - was.x, p.cam.goal.z - was.z)).toBeGreaterThan(20);
  });

  it('a touch the browser took back (cancelled) glides nowhere', () => {
    const p = phone();
    p.send('pointerdown', 1, 100, C.y, 0);
    for (let k = 1; k <= 8; k++) p.send('pointermove', 1, 100 + 25 * k, C.y, k * 16);
    p.send('pointercancel', 1, 300, C.y, 8 * 16 + 8);
    expect(p.cam.gliding).toBe(false);
  });
});

describe('moving a spot of the ground on the screen (a phone: out from under its card)', () => {
  it('eases until the spot stands where it was asked to', () => {
    const p = phone();
    const from = p.cam.groundToScreen(2040, 2110);
    expect(from.y).toBeGreaterThan(H / 2);
    p.cam.moveSpot(2040, 2110, { x: 200, y: 230 });
    // It eases there: nothing has jumped yet.
    expect(p.cam.groundToScreen(2040, 2110).y).toBeCloseTo(from.y, 0);
    p.run(1500);
    const to = p.cam.groundToScreen(2040, 2110);
    expect(to.x).toBeCloseTo(200, 0);
    expect(to.y).toBeCloseTo(230, 0);
  });

  it('says a spot behind the camera is nowhere on the screen', () => {
    const p = phone();
    expect(p.cam.groundToScreen(2000, 9000).x).toBeLessThan(0);
  });
});

describe('keys on a laptop', () => {
  const key = (type: string, code: string, o: object = {}) => {
    for (const f of onWindow.get(type) ?? []) f({ type, code, key: code, target: null, ...o });
  };
  const still = (cam: CameraController) => ({ ...cam.goal });

  it('W, A, S and D move the map while they are held', () => {
    const { cam, run } = phone();
    const at = still(cam);
    key('keydown', 'KeyA');
    run(300);
    expect(cam.goal.x).toBeLessThan(at.x - 50);
    key('keyup', 'KeyA');
    const there = still(cam);
    run(300);
    expect(still(cam)).toEqual(there);
  });

  it('a key with Cmd or Ctrl is the browser’s: the view stays where it is', () => {
    const { cam, run } = phone();
    const at = still(cam);
    // On a Mac no word comes of a key let go while Cmd is down (⌘= makes the page bigger).
    key('keydown', 'MetaLeft', { metaKey: true });
    key('keydown', 'Equal', { metaKey: true });
    key('keyup', 'MetaLeft');
    run(1500);
    expect(still(cam)).toEqual(at);
    key('keydown', 'ControlLeft', { ctrlKey: true });
    key('keydown', 'Minus', { ctrlKey: true });
    run(300);
    expect(still(cam)).toEqual(at);
  });

  it('a key let go while Cmd is down no longer moves the map', () => {
    const { cam, run } = phone();
    key('keydown', 'KeyD');
    run(100);
    key('keydown', 'MetaLeft', { metaKey: true });
    key('keyup', 'MetaLeft');
    const at = still(cam);
    run(1500);
    expect(still(cam)).toEqual(at);
  });
});

/**
 * The tutorial flew the view to the end of the highway, and a finger quick to draw from there drew on a map that slid
 * away under it: "outside the city limits", or a road a fifth as long as the stroke, and once, in a test, no question.
 */
describe('a finger that draws while the view is on its way somewhere', () => {
  const pose = (cam: CameraController) => ({ ...cam.current });
  const flying = () => {
    const p = phone();
    p.cam.leftDragPans = false;
    p.cam.setPose({ x: 2300, z: 1900 });
    p.run(60);
    expect(p.cam.current.x).toBeGreaterThan(2010);
    expect(p.cam.current.x).toBeLessThan(2250);
    return p;
  };

  it('has the map still under it, and where it was drawn when it lifts', () => {
    const { cam, send, run } = flying();
    const there = pose(cam);
    send('pointerdown', 1, 100, 300, 0);
    run(300);
    expect(pose(cam)).toEqual(there);
    send('pointermove', 1, 180, 320, 300);
    run(300);
    expect(pose(cam)).toEqual(there);
    send('pointerup', 1, 180, 320, 600);
    run(1500);
    expect(pose(cam)).toEqual(there);
  });

  it('that only tapped lets the view go on to where it was going', () => {
    const { cam, send, run } = flying();
    send('pointerdown', 1, 100, 300, 0);
    send('pointermove', 1, 103, 301, 40);
    send('pointerup', 1, 103, 301, 80);
    run(2000);
    expect(cam.current.x).toBeCloseTo(2300, 0);
    expect(cam.current.z).toBeCloseTo(1900, 0);
  });

  it('gets no new view while it is down: a view asked for meanwhile comes once it has lifted', () => {
    const { cam, send, run } = phone();
    cam.leftDragPans = false;
    const there = pose(cam);
    send('pointerdown', 1, 100, 300, 0);
    send('pointermove', 1, 180, 320, 40);
    cam.setPose({ x: 1500, z: 1500, distance: 300 });
    run(500);
    expect(pose(cam)).toEqual(there);
    send('pointerup', 1, 180, 320, 540);
    run(2500);
    expect(cam.current.x).toBeCloseTo(1500, 0);
  });

  it('and a second one: the two move the map from where it stands', () => {
    const { cam, send, run } = flying();
    const there = pose(cam);
    send('pointerdown', 1, 100, 300, 0);
    send('pointerdown', 2, 250, 300, 20);
    run(500);
    expect(cam.current.x).toBeCloseTo(there.x, 3);
    expect(cam.current.distance).toBeCloseTo(there.distance, 3);
  });

  it('and that the phone took away without a word holds nothing still any more once another comes down', () => {
    const { cam, send, run } = flying();
    send('pointerdown', 1, 100, 300, 0);
    send('pointermove', 1, 180, 320, 40);
    expect(cam.drawnOn).toBe(true);
    // (A call came: no release. The tool is put down meanwhile, and the next finger moves the map.)
    cam.leftDragPans = true;
    send('pointerdown', 9, 300, C.y, 3000, true);
    expect(cam.drawnOn).toBe(false);
    send('pointerup', 9, 300, C.y, 3050, true);
    cam.setPose({ x: 1500, z: 1500 });
    run(2500);
    expect(cam.current.x).toBeCloseTo(1500, 0);
  });

  it('is no matter where one finger moves the map: it goes along as ever', () => {
    const p = phone();
    p.cam.setPose({ x: 2300, z: 1900 });
    p.send('pointerdown', 1, 100, 300, 0);
    p.run(1500);
    expect(p.cam.current.x).toBeCloseTo(2300, 0);
  });
});

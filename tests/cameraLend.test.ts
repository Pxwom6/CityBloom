import { PerspectiveCamera } from 'three';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CameraController, type CameraPose } from '../src/render/camera';

/**
 * The timelapse and the newspaper borrow the player's camera for a picture from somewhere else, between two frames.
 * The player must never see that they did: the view used to hop, every three hours of the game, wherever the ground
 * was higher or lower than where the picture was taken from.
 */
const savedWindow = (globalThis as { window?: unknown }).window;
beforeAll(() => {
  (globalThis as { window?: unknown }).window = { addEventListener: () => {} };
});
afterAll(() => {
  (globalThis as { window?: unknown }).window = savedWindow;
});

/** A hillside: a metre up for every twenty to the east. */
const hillside = (x: number) => x / 20;
const AT: CameraPose = { x: 2000, z: 1500, distance: 300, yaw: 0.4, tilt: 0.3 };
const PICTURE: CameraPose = { x: 400, z: 3000, distance: 1800, yaw: 2, tilt: 0.1 };

function view() {
  const camera = new PerspectiveCamera(45, 1.6, 1, 20000);
  const canvas = {
    addEventListener: () => {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 500 }),
  };
  const cam = new CameraController(camera, canvas as unknown as HTMLElement, hillside);
  const stands = () =>
    [...camera.position.toArray(), ...camera.quaternion.toArray()].map((v) => +v.toFixed(6));
  /** A picture taken between two frames, as `GameRenderer.captureView` does. */
  const picture = () => {
    const back = cam.lend(PICTURE);
    cam.update(0);
    const taken = stands();
    back();
    return taken;
  };
  return { cam, stands, picture };
}

describe('a camera lent for a picture', () => {
  it('takes it from where it was asked to, and stands as it stood after', () => {
    const { cam, stands, picture } = view();
    cam.setPose(AT, true);
    const before = stands();
    const taken = picture();
    expect(Math.abs(taken[0]! - before[0]!)).toBeGreaterThan(500);
    expect(stands()).toEqual(before);
    // And in the frames that follow: it hopped here, and eased back in half a second.
    for (let k = 0; k < 30; k++) {
      cam.update(1 / 60);
      expect(stands()).toEqual(before);
    }
  });

  it('goes on with the move the player had begun', () => {
    const [one, other] = [view(), view()];
    for (const v of [one, other]) {
      v.cam.setPose(AT, true);
      v.cam.setPose({ x: 2400, distance: 500 });
      for (let k = 0; k < 6; k++) v.cam.update(1 / 60);
    }
    one.picture();
    for (let k = 0; k < 60; k++) {
      for (const v of [one, other]) v.cam.update(1 / 60);
      expect(one.stands()).toEqual(other.stands());
    }
  });

  it('leaves whoever is followed for the picture, and follows them again after', () => {
    const [one, other] = [view(), view()];
    const bus = { x: 1800, y: 90, z: 1200, yaw: 1 };
    for (const v of [one, other]) {
      v.cam.setPose(AT, true);
      v.cam.follow = { ...bus };
      v.cam.update(1 / 60);
    }
    const taken = one.picture();
    expect(Math.abs(taken[0]! - one.stands()[0]!)).toBeGreaterThan(500);
    for (let k = 1; k < 20; k++) {
      for (const v of [one, other]) {
        v.cam.follow = { ...bus, x: bus.x + k };
        v.cam.update(1 / 60);
      }
      expect(one.stands()).toEqual(other.stands());
    }
  });
});

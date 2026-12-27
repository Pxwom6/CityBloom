import { PerspectiveCamera } from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TUTORIAL } from '../src/client/tutorial';
import type { Game } from '../src/game';
import { CameraController, type CameraPose } from '../src/render/camera';

/**
 * The first thing the tutorial asks for (December 2026): "drag out from the end of the highway". On an upright phone
 * that end lay to the left of the glass, and the only loose end in sight was a railway's.
 */
const END = { x: 24, z: 850 };
const game = {
  world: { netState: { nodes: new Map([[7, { id: 7, ...END }]]) }, highway: { connect: 7 } },
} as unknown as Game;

/** Where the highway's end is on a screen of this size, once the card has turned the camera to it. */
function endOn(width: number, height: number, phone: boolean, id: string) {
  vi.stubGlobal('window', { addEventListener: () => {} });
  vi.stubGlobal('document', { getElementById: () => ({ dataset: phone ? { phone: '' } : {} }) });
  const canvas = {
    addEventListener: () => {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width, height }),
  };
  const camera = new PerspectiveCamera(45, width / height, 1, 20000);
  const cam = new CameraController(camera, canvas as unknown as HTMLElement, () => 0);
  const pose = TUTORIAL.find((s) => s.id === id)!.camera!(game)!;
  cam.setPose(pose as CameraPose, true);
  camera.updateMatrixWorld(true);
  return cam.groundToScreen(END.x, END.z);
}
afterEach(() => vi.unstubAllGlobals());

describe('the end of the highway, when the first road is asked for', () => {
  // (The card as it stands open: under the top bar upright, beside the tools sideways.)
  for (const [w, h, card] of [
    [390, 844, { right: 328, bottom: 250 }],
    [402, 714, { right: 328, bottom: 250 }],
    [844, 390, { right: 370, bottom: 190 }],
    [874, 340, { right: 370, bottom: 190 }],
  ] as const)
    it(`is on the screen of a phone, clear of the card (${w} by ${h})`, () => {
      for (const id of ['welcome', 'road']) {
        const at = endOn(w, h, true, id);
        const beside = at.x > card.right + 12 || at.y > card.bottom + 12;
        expect(beside, `${id}: under the card at ${Math.round(at.x)}, ${Math.round(at.y)}`).toBe(true);
        // With room for a finger on every side, and for a road to be drawn from it.
        expect(at.x).toBeGreaterThan(60);
        expect(at.x).toBeLessThan(w * 0.65);
        expect(at.y).toBeGreaterThan(120);
        expect(at.y).toBeLessThan(h * 0.6);
      }
    });

  it('and of a small phone and a laptop', () => {
    for (const [w, h, phone] of [
      [320, 568, true],
      [1280, 800, false],
      [1024, 768, false],
    ] as const) {
      const at = endOn(w, h, phone, 'road');
      expect(at.x, `${w} by ${h}`).toBeGreaterThan(60);
      expect(at.x).toBeLessThan(w * 0.65);
      expect(at.y).toBeGreaterThan(120);
      expect(at.y).toBeLessThan(h * 0.6);
    }
  });

  it('is what the road step points at on the map, and no other step points there', () => {
    const step = TUTORIAL.find((s) => s.id === 'road')!;
    expect(step.spot?.(game)).toEqual(END);
    expect(TUTORIAL.filter((s) => s.spot).map((s) => s.id)).toEqual(['road']);
  });
});

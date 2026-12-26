import { Mesh, type Object3D } from 'three';
import type { Person } from '../look/person';
import { byLamps } from '../render/parkTrain';
import type { GameRenderer } from '../render/renderer';
import { oneOfEach, Shaders, wearing, type Drawn } from '../render/shaders';
import { ToyPaint, unmade } from './rides/machine';
import { GLOW } from './sit';

/**
 * What a ride is drawn with, asked of the graphics chip while the camera is on its way there and before any of it is there to
 * be drawn: three makes a program at the first picture that needs it, and the page stands still until the chip has it.
 */
export class Paints {
  /** The chip has them all. */
  ready = false;
  /** One toy without a shape stands for all that are still to be made. */
  private readonly toys = new ToyPaint();

  constructor(r: GameRenderer, ride: Object3D, me: Person) {
    const list: Drawn[] = [this.toys.lit, this.toys.lamp].map((paint) => new Mesh(unmade(), paint));
    ride.traverse((o) => list.push(o as Drawn));
    // (After dark everybody on it is lit by its lamps.)
    if (byLamps.value) {
      me.glow(byLamps.value * GLOW);
      list.push(wearing(me.mesh, me.mesh.material, me.mesh.customDepthMaterial));
      me.glow(0);
    }
    const done = () => void (this.ready = true);
    const asItIs = () => () => undefined;
    void new Shaders(r.renderer, r.scene, r.camera)
      .make(oneOfEach(list), r.post.into, asItIs)
      .then(done, done);
  }

  dispose(): void {
    this.toys.dispose();
  }
}

/** Has the chip everything that was asked of it? */
export const chipReady = (r: GameRenderer): boolean =>
  ((r.renderer.info.programs ?? []) as { isReady?: () => boolean }[]).every((p) => p.isReady?.() !== false);

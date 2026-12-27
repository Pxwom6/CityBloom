import { Vector3, type PerspectiveCamera } from 'three';
import { DEEPEST } from '../../render/dig/pit';
import type { DigEffects } from '../../render/dig/show';
import { RIM } from '../../render/dig/teapotBody';
import { POT } from '../../render/dig/teapotPieces';
import { TeapotShow } from '../../render/dig/teapotShow';
import { useGameUpdates } from '../../ui/hooks';
import type { StreetHost } from '../parts';
import { Bent, type Sight } from './bent';

/**
 * Whoever has the lid off has a look in (docs/plans/the-dig.md): the pot is three floors high, and from beside it one would
 * hear of moles and never see one. Over its rim, for as long as it takes them to notice; then one stands where one stood.
 */

/** So long, unless one has seen enough (s). */
export const PEEKS = 3.9;
/** From so high over its rim, and so far out toward the road; upright from further off, for all of them to fit (m). */
const FROM = { up: 2.3, out: 6.4, tall: 9.5 } as const;

export class Peek extends Bent {
  private seen = 0;
  constructor(street: StreetHost, effects: DigEffects, said: string) {
    super(street, effects, PeekView);
    // (There is nothing to free here, and no next one.)
    this.over = true;
    this.said = said;
  }
  protected begin(): void {}
  protected end(): void {}
  protected byItself(): void {}
  override get count(): { out: number; all: number } {
    return { out: 0, all: 0 };
  }
  press(): void {
    this.leave();
  }
  drag(): void {}

  /** Where one looks from, on the lot: they have an eye on that as well. */
  get from(): Vector3 {
    const out = this.aspect < 1 ? FROM.tall : FROM.out;
    return new Vector3(POT.x + out * 0.28, DEEPEST + RIM.y + FROM.up, POT.z - out);
  }
  protected sight(_cam: PerspectiveCamera): Sight {
    return { eye: this.from, at: new Vector3(POT.x, DEEPEST + RIM.y + 0.9, POT.z) };
  }
  override frame(dt: number): void {
    const { find } = this.effects;
    this.seen += dt;
    if (!(find instanceof TeapotShow) || !find.stands || this.seen > PEEKS) this.leave();
  }
}

/** The picture, and what they have to say about it. A finger anywhere, and one has seen enough. */
function PeekView({ street }: { street: StreetHost }) {
  useGameUpdates(100);
  const { lens } = street;
  if (!(lens instanceof Peek)) return null;
  return (
    <div class="brush-view" data-testid="peek">
      <div class="brush-pad" onPointerDown={() => lens.press()} />
      {/* (Under the picture, as in a film: over it hangs the lid, and in a room the friends' button.) */}
      <div class="brush-foot">
        <div class="brush-said" role="status">
          {lens.said}
        </div>
      </div>
    </div>
  );
}

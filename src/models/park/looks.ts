import type { CoasterLook } from './coaster';
import type { TrainLook } from './train';

/** What the three ready-made coasters wear; one drawn with a finger may take any of them. */
export const COASTER_LOOKS: Record<string, CoasterLook & { train: TrainLook }> = {
  /** A green caterpillar on candyfloss rails, so that neither is lost on the grass. */
  caterpillar: {
    style: 'steel',
    train: 'caterpillar',
    paint: { sign: 'flamingo', awning: 'salmon', door: 'blue', accent: 'slime' },
  },
  /** White beams, red cars and gold: the one Grandad rode. */
  dipper: { style: 'wood', train: 'dipper', paint: { sign: 'poppy', wood: 'larch', metal: 'snow' } },
  /** A yellow noodle in the air, on blue. */
  noodle: { style: 'steel', train: 'noodle', paint: { sign: 'lemon', awning: 'blue', door: 'flamingo' } },
};

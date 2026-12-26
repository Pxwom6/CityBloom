import type { RoomMaker } from '../../../inside/maker';
import { ball, lathe, p, pipe, v } from '../../../inside/shapes';

/**
 * A cord with a knob on it, for what hangs too high for a hand: the cord is only drawn (it is not the toy's, or the
 * two would be one tall thing to whoever reaches for them), and the knob belongs to the toy it is made in.
 */
export const cord = (m: RoomMaker, x: number, z: number, top: number, knob: number): void =>
  m.part('snow', (t) => pipe(t, [v(x, top, z), v(x, knob, z)], 0.008, 4), { casts: false });

export function knob(m: RoomMaker, x: number, z: number, y: number, skin = 'tomato'): void {
  m.part(
    skin,
    (t) => {
      lathe(
        t,
        [p(0, y - 0.09), p(0.045, y - 0.08), p(0.052, y - 0.03), p(0.018, y + 0.05), p(0, y + 0.06)],
        10,
        x,
        z,
      );
      ball(t, x, y - 0.1, z, 0.024, 1, 7, 4);
    },
    { gloss: 0.8 },
  );
}

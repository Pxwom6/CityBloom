import type { V3 } from '../kit/geometry';
import { ball, rod } from '../kit/parkToys';
import { Maker } from '../kit/piece';
import type { Role } from '../roles';
import { FAIR } from './colours';
import { aloft, coloured, type Coloured } from './train';

/**
 * A bunch of balloons, for whoever comes to a ride that is up in the air already (docs/plans/theme-park.md, "The other
 * rides, sat in"): their strings meet in a hand, which is the middle of it (m).
 */
export function balloonsShape(): Coloured {
  const m = new Maker(true);
  const all: readonly (readonly [V3, Role])[] = [
    [[-0.17, 0.98, 0.1], 'awning'],
    [[0.2, 1.08, 0.12], 'sign'],
    [[0.02, 1.32, -0.12], 'door'],
    [[-0.02, 0.84, -0.22], 'accent'],
  ];
  m.part('string', 'trim', (t) => {
    for (const [[x, y, z]] of all) rod(t, [0, -0.1, 0], [x, y - 0.24, z], 0.008, 3);
  });
  for (const [[x, y, z], role] of all)
    m.part('balloon', role, (t) => {
      ball(t, [x, y, z], 0.2, 10, 0.25);
      rod(t, [x, y - 0.285, z], [x, y - 0.24, z], 0.035, 5, 0.012);
    });
  return coloured(aloft(m), FAIR);
}

import { box } from '../geometry';
import { pick, piece, size } from '../piece';

const WALLS = ['wall', 'wall_alt', 'trim', 'accent', 'metal', 'wood', 'awning', 'sign'] as const;

/** A plain square post, for whatever wants holding up. (One of `transport.ts`'s.) */
export const post = piece({
  id: 'move_post',
  name: 'Plain post',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Thickness', 0.5, 0.25, 4),
    h: size('Height', 4, 0.5, 40),
    skin: pick('Colour', WALLS, 'trim'),
  },
  build: (o, m) =>
    m.part('post', o.skin, (t) => box(t, -o.w / 2, o.w / 2, 0, o.h, -o.w / 2, o.w / 2, ['y-'])),
});

import { piece, size } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, bend, cos, dome, drum, facing, lathe, p, pipe, sin, soft, v } from '../../../../inside/shapes';
import { bx, half, rod, shiny } from './_town';
import { beast, giraffeBody, giraffeNeck, HEAD, mane, SIDES } from './_zoo';

/** Behind the lions: the hairdresser's. It takes all day, and then it takes one second. */
export const dryer = piece({
  id: 'in_zoogate_dryer',
  name: 'Lion, under the dryer',
  shelf: 'show',
  zero: 'middle',
  params: { s: size('How big he is', 1.5, 1, 2, 0.05) },
  build(o, m) {
    m.part(
      'tomato',
      (t) => {
        soft(t, -0.42, 0.42, 0.3, 0.46, -0.36, 0.4, 0.07);
        soft(t, -0.42, 0.42, 0.4, 1.1, 0.26, 0.46, 0.08);
      },
      half,
    );
    m.part(
      'chrome',
      (t) => {
        drum(t, 0, 0.02, 0, 0.05, 0.36, 18, 0.02);
        drum(t, 0, 0.02, 0.05, 0.32, 0.07, 10);
        pipe(t, [v(0.62, 0, 0.42), v(0.62, 2.3, 0.42), v(0.5, 2.62, 0.35), v(0.16, 2.72, 0.12)], 0.035, 7);
        drum(t, 0.62, 0.42, 0, 0.05, 0.24, 14, 0.02);
      },
      shiny,
    );
    const at = (make: () => void) => m.at({ at: [0, 0.46, 0], scale: o.s }, make);
    m.toy(
      {
        name: 'dryer',
        kind: 'once',
        secs: 8.4,
        sound: 'click',
        then: [
          ['whirr', 0.3],
          ['whirr', 1.6, 4],
          ['pop', 2.9, -4],
          ['roar', 3.3, 10],
          ['giggle', 4.4],
          ['cheer', 5.2],
        ],
        says: [
          'Just a little off the… oh.',
          'That’s called volume. We’ve found all of it.',
          'He’s got a wedding on Saturday. He’s bringing the hair.',
          'He’s very happy with it. You can tell: he’s roaring in tune.',
        ],
      },
      () => {
        at(() => beast(m, 'lion', { sit: true, bare: true, arms: 'down' }));
        const hair = (k: number) => at(() => m.at({ at: HEAD }, () => mane(m, k)));
        m.vanish([0, 1.5, 0], () => hair(1), { after: 2.9, lasts: 4.4, flat: true });
        m.appear([0, 1.5, 0.1], () => hair(2.7), { after: 2.9, lasts: 4.4 });
        // The hood: down it comes, up it goes in a hurry.
        m.cue({ after: 0, lasts: 2.9 }, () =>
          m.move({ k: 'open', way: [0, -0.34, 0], time: 0.3 }, () =>
            m.move({ k: 'bob', way: [0, 0.015, 0], every: 0.12 }, () => {
              m.part('mint', (t) => dome(t, 0, 2.28, 0.02, 0.46, 0.5, 18, 6), shiny);
              m.part(
                'snow',
                (t) => {
                  for (const s of SIDES) ball(t, s * 0.28, 2.62, -0.2, 0.05, 1, 8, 5);
                },
                shiny,
              );
            }),
          ),
        );
        m.far(() => {
          for (let i = 0; i < 9; i++)
            m.passes(
              [cos(i * 0.7) * 1.1, 0.5 * sin(i * 2), -0.5],
              () => m.part('rust', (t) => ball(t, 0, 1.55, 0, 0.05, 1, 6, 4)),
              { after: 2.92, lasts: 0.7, up: 0.3 },
            );
        });
      },
    );
    // What it cost: a comb with a tooth or two left in it.
    m.part(
      'pool',
      (t) => {
        soft(t, 0.72, 1.22, 0, 0.045, -0.5, -0.4, 0.012);
        for (const i of [0, 1, 3, 7, 8])
          rod(t, v(0.75 + i * 0.055, 0.02, -0.5), v(0.75 + i * 0.055, 0.02, -0.68), 0.012, 4);
      },
      shiny,
    );
    m.solid(-0.46, 0.72, -0.45, 0.5, 1.6);
    m.place([-0.95, 0, 0.1], 'work', 'work', -80);
  },
});

/** The ticket office. See nothing, hear nothing, say nothing: it holds until somebody pays. A ticket is a banana. */
export const wise = piece({
  id: 'in_zoogate_tickets',
  name: 'Ticket office, three wise monkeys',
  shelf: 'show',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part('oak', (t) => pipe(t, [v(-1.7, 0.3, 0), v(1.7, 0.3, 0)], 0.3, 12), { gloss: 0.15 });
    m.part('birch', (t) => {
      for (const s of SIDES) pipe(t, [v(s * 1.69, 0.3, 0), v(s * 1.72, 0.3, 0)], 0.27, 12);
    });
    const S = 1.35;
    const X = [-1.1, 0, 1.1] as const;
    /** Hands over: 0 the eyes, 1 the ears, 2 the mouth. */
    const hands = (what: number) =>
      m.part('walnut', (t) => {
        const y = HEAD[1] + [0.05, 0.02, -0.09][what]!;
        for (const s of SIDES) {
          const to = what === 1 ? v(s * 0.225, y, -0.03) : v(s * (what ? 0.045 : 0.09), y, -0.225);
          pipe(t, bend([s * 0.13, 0.44, 0], [s * 0.36, 0.42, -0.14], to, 5), 0.05, 7);
          ball(t, to[0], to[1], to[2], 0.075, 0.9, 9, 5);
        }
      });
    const banana = () => {
      m.part(
        'sunflower',
        (t) =>
          pipe(
            t,
            bend([-0.14, 0.05, 0], [0, -0.09, 0], [0.15, 0.06, 0], 6),
            [0.02, 0.045, 0.055, 0.055, 0.05, 0.035, 0.015],
            7,
          ),
        half,
      );
      m.part('bark', (t) => ball(t, 0.155, 0.065, 0, 0.018, 1, 5, 3));
    };
    const LUNCH = 1.5;
    const SHAME = 4.9;
    m.toy(
      {
        name: 'ticket office',
        kind: 'once',
        secs: 7.4,
        sound: 'gong',
        then: [
          ['pop', LUNCH - 0.2],
          ['squeak', LUNCH + 0.1, 4],
          ['squeak', LUNCH + 0.3, 7],
          ['squeak', LUNCH + 0.5, 9],
          ['cheer', LUNCH + 0.8],
          ['honk', SHAME - 0.35],
          ['gong', SHAME + 0.4],
        ],
        says: [
          'One child, one ban— BANANAS!',
          'You saw nothing.',
          'Groups of ten pay by the bunch.',
          'Who had the fourth banana? Nobody saw. Nobody heard.',
        ],
      },
      () => {
        X.forEach((x, i) => {
          const at = (make: () => void) => m.at({ at: [x, 0.52, -0.02], scale: S }, make);
          // Wise.
          m.vanish([x, 0.6, 0], () => at(() => (beast(m, 'monkey', { sit: true, arms: 'none' }), hands(i))), {
            after: LUNCH + i * 0.12,
            lasts: SHAME - LUNCH,
            flat: true,
          });
          // Not wise.
          m.cue({ after: LUNCH + i * 0.12, lasts: SHAME - LUNCH }, () =>
            m.move({ k: 'show', at: [x, 0.6, 0], flat: true }, () =>
              m.move({ k: 'bob', way: [0, 0.3, 0], every: 0.42, phase: i * 0.3 }, () =>
                at(() => {
                  beast(m, 'monkey', { sit: true, arms: 'up' });
                  m.at({ at: [0.33, 0.8, -0.06], deg: 20 }, banana);
                }),
              ),
            ),
          );
          m.far(() =>
            m.passes([0, -1.9, 0], () => m.at({ at: [x + 0.45, 3.35, -0.1], deg: 20, scale: S }, banana), {
              after: LUNCH - 0.3 + i * 0.12,
              lasts: 0.3,
            }),
          );
        });
        // The skins. They were never here.
        m.far(() => {
          for (let i = 0; i < 6; i++) {
            const [px, pz] = [X[i % 3]! + 0.5 * cos(i * 2), -0.9 - 0.25 * (i % 2)];
            const peel = () =>
              m.part(
                'sunflower',
                (t) => {
                  for (let k = 0; k < 4; k++)
                    facing(
                      t,
                      [
                        v(-0.03, 0.05, 0),
                        v(0.03, 0.05, 0),
                        v(0.17 * cos(k * 1.57 + i), 0.02, 0.17 * sin(k * 1.57 + i)),
                      ],
                      [0, 1, 0],
                    );
                  ball(t, 0, 0.05, 0, 0.035, 1, 5, 3);
                },
                { gloss: 0.2 },
              );
            const after = LUNCH + 1 + i * 0.35;
            m.passes([px - X[i % 3]!, -1.5, pz], () => m.at({ at: [X[i % 3]!, 1.52, 0] }, peel), {
              after,
              lasts: 0.45,
              up: 0.5,
            });
            m.appear([px, 0.02, pz], () => m.at({ at: [px, 0.02, pz] }, peel), {
              after: after + 0.45,
              lasts: 7.3 - after - 0.45,
              flat: true,
            });
          }
        });
      },
    );
    // A sign with one banana on it, for the visitors.
    m.part('snow', (t) => bx(t, 0, 0.12, -0.335, 0.62, 0.32, 0.03, 0.01), half);
    m.at({ at: [0, 0.28, -0.37], scale: 1.2 }, banana);
    m.part(
      'gunmetal',
      (t) => {
        for (const s of SIDES) rod(t, v(s * 0.26, 0.4, -0.36), v(s * 0.26, 0.4, -0.3), 0.015, 5);
        drum(t, 0, 0, 0, 0.02, 0.1, 6);
      },
      shiny,
    );
    m.solid(-1.72, 1.72, -0.36, 0.36, 1.6);
    for (const [i, x] of [0.35, -0.75].entries()) m.place([x, 0, -1.55 - i * 0.25], 'shop', 'stand', 180);
  },
});

/** The lookout. He can see your house from here. */
export const tall = piece({
  id: 'in_zoogate_lookout',
  name: 'Giraffe, having a look',
  shelf: 'show',
  zero: 'middle',
  params: {},
  build(_o, m) {
    const S = 1.5;
    m.part(
      'leaf',
      (t) => {
        soft(t, -0.5, 0.5, 0.1, 0.42, -0.42, 0.42, 0.08);
        soft(t, -0.5, 0.5, 0.3, 1.02, 0.28, 0.5, 0.09);
        for (const s of SIDES) soft(t, s * 0.52 - 0.1, s * 0.52 + 0.1, 0.1, 0.64, -0.44, 0.42, 0.07);
      },
      { gloss: 0.08 },
    );
    const at = (make: () => void) => m.at({ at: [0, 0.4, 0.02], scale: S }, make);
    at(() => giraffeBody(m, true));
    const TOP = 2.5;
    const DOWN = 6.2;
    m.toy(
      {
        name: 'giraffe',
        kind: 'once',
        secs: 10.4,
        sound: 'creak',
        note: 4,
        then: [
          ['whirr', 0.4, 3],
          ['pop', 1.5, 5],
          ['tweet', TOP + 0.4],
          ['tweet', TOP + 1.4, 3],
          ['whirr', DOWN, -3],
          ['thump', DOWN + 0.9],
          ['tweet', DOWN + 1.6, 5],
          ['giggle', DOWN + 2.4],
        ],
        says: [
          '“Anybody coming?” “Wednesday.”',
          'It’s raining on the top half. It’s lovely down here.',
          'There’s a school on its way. They’ve got sandwiches.',
          'He’s brought somebody back. Has it got a ticket?',
        ],
      },
      () => {
        // Up in three goes, out at the top, and down with a lodger.
        const goes: [number, number][] = [
          [0.3, 0.5],
          [1.4, 0.8],
          [2.2, 1.3],
        ];
        let head = () => {
          at(() => giraffeNeck(m, 1.75));
          // A scarf, which was supposed to be long enough.
          m.part('tomato', (t) => {
            for (const y of [1.55, 1.68, 1.81])
              lathe(
                t,
                [p(0.15, y), p(0.19, y + 0.06), p(0.15, y + 0.12), p(0.09, y + 0.06), p(0.15, y)],
                12,
                0,
                0.03,
              );
            bx(t, 0.16, 1.02, -0.08, 0.15, 0.55, 0.05, 0.02);
          });
        };
        for (const [after, up] of goes) {
          const inner = head;
          head = () =>
            m.cue({ after, lasts: DOWN + (2.2 - after) * 0.25 - after }, () =>
              m.move({ k: 'open', way: [0, up, 0], time: 0.35 }, inner),
            );
        }
        m.far(head);
        m.part('sunflower', (t) => pipe(t, [v(0, 1.0, 0.05), v(0, 1.3, 0.05)], [0.16, 0.13], 10), {
          gloss: 0.15,
        });
        // The nest, and who is in it.
        const nest = () => {
          m.part('crust', (t) => {
            lathe(t, [p(0, 2.86), p(0.2, 2.88), p(0.3, 3.04), p(0.22, 3.05), p(0, 2.95)], 13, 0, 0.0);
            for (let i = 0; i < 14; i++)
              rod(
                t,
                v(cos(i) * 0.26, 2.95 + (i % 3) * 0.03, sin(i) * 0.26),
                v(cos(i + 0.9) * 0.36, 3.0 + (i % 2) * 0.05, sin(i + 0.9) * 0.36),
                0.012,
                3,
              );
          });
          m.part(
            'pool',
            (t) => {
              ball(t, 0, 3.12, 0, 0.13, 0.95, 10, 6);
              ball(t, 0, 3.27, -0.06, 0.09, 1, 9, 6);
            },
            half,
          );
          m.part('marigold', (t) => lathe(t, [p(0.03, 0), p(0, 0.08)], 5, 0, 0));
          m.part('ink', (t) => {
            for (const s of SIDES) ball(t, s * 0.04, 3.3, -0.135, 0.014, 1.1, 5, 3);
          });
        };
        m.far(() => {
          m.cue({ after: DOWN + 0.35, lasts: 3.6 }, () =>
            m.move({ k: 'show', at: [0, 2.9, 0], flat: true }, () =>
              m.move({ k: 'bob', way: [0, 0.03, 0], every: 0.6 }, nest),
            ),
          );
          // What it is like up there.
          for (let i = 0; i < 6; i++)
            m.passes(
              [0.5 * cos(i * 1.05), -0.9, 0.4 * sin(i * 1.05)],
              () =>
                m.part('snow', (t) => ball(t, 0.5 * cos(i * 2), 3.7, 0.3 * sin(i * 2), 0.09, 0.7, 6, 4), {
                  gloss: 0,
                  casts: false,
                }),
              { after: 2.5 + i * 0.35, lasts: 1.4 },
            );
        });
      },
    );
    m.solid(-0.62, 0.62, -0.45, 0.52, 1.6);
  },
});

/** Behind the gate, ten minutes before it opens: everybody is getting ready to look as if they hadn't. */
const room: RoomRecipe = {
  v: 1,
  id: 'zoogate',
  name: 'Ten minutes before we open',
  w: 10.6,
  d: 6.8,
  h: 3.5,
  floor: 'check',
  paper: 'dado',
  paint: {
    ...{ floor: 'butter', floor2: 'cream', wall: 'mint', wall2: 'leaf', trim: 'snow' },
    ...{ one: 'teal', two: 'tomato', three: 'sunflower', wood: 'walnut', metal: 'gold' },
  },
  says: [
    'We’re not open yet! …Oh, you’re people. You’re early.',
    'Act natural, everybody. NATURAL. Not that natural.',
    'The lion’s on at ten. The hair’s on at quarter to.',
    'They come to see us, we come to see them. Everybody’s happy.',
    'Two hundred sandwiches went past here yesterday. We counted.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.2, w: 1.8, h: 2.4, top: 'arch', c: 'two' },
    { kind: 'window', wall: 'back', along: 0.6, w: 2.2, h: 1.4, up: 1.5, top: 'arch', bars: 'middle' },
    { kind: 'window', wall: 'front', along: -3.4, w: 1.6, h: 1.4, up: 1.1 },
    { kind: 'window', wall: 'front', along: 3.6, w: 1.6, h: 1.4, up: 1.1 },
  ],
  pieces: [
    { p: 'in_zoogate_tickets', at: [2.9, 0, 1.9], deg: -10 },
    { p: 'in_zoogate_lookout', at: [-3.9, 0, 1.9], deg: 14 },
    { p: 'in_rug', at: [-0.9, 0, 1.2], o: { w: 2.5, d: 2.1, round: true, a: 'teal', b: 'snow' } },
    { p: 'in_zoogate_dryer', at: [-0.9, 0, 1.6], deg: 4 },
    { p: 'in_giant', at: [4.4, 0, -1.8], deg: 24, o: { of: 'hats', s: 2.6, i: 0 } },
    { p: 'in_giant', at: [-4.4, 0, -1.6], deg: 24, o: { of: 'apples', s: 3.4, i: 0 } },
    { p: 'in_pendant', at: [2.2, 0, -0.9], o: { skin: 'three', drop: 0.7 } },
    { p: 'in_pendant', at: [-2.4, 0, -0.9], o: { skin: 'three', drop: 0.7 } },
    { p: 'in_doormat', at: [0.2, 0, -3.0], o: { w: 1.5 } },
  ],
};
export default room;

# Your own person (Step Inside)

Until now everybody down in the street was the same one: red cap, blue shirt, yellow backpack. Now there is a wardrobe.
It is on the device, it is all free from the start, and nobody types a word in it.

## What there is

- **Skin**: twelve tones from the lightest to the deepest, first on the first shelf; and green, blue and lilac.
- **Hair**: eighteen ways to have it (curls, an afro, puffs, locs, plaits, a headscarf and a turban among them), in
  sixteen colours. Each has a second cut for under a hat, so it never comes through one.
- **Faces**: glasses, freckles, a beard, a red nose, a snorkel.
- **Hats**: twenty-six, from a cap to a traffic cone, a duck, a pumpkin and a dropped ice cream.
- **Tops** (seventeen, twelve of them with a pattern in a second colour), **legs** (seven), **shoes** (eight).
- **On the back** (eleven): backpack, a teddy along, wings, a cape, a guitar, a small dragon, a jet pack, a balloon.
- **Costumes** (seven): astronaut, dinosaur, robber, penguin, banana, bee, robot. A hat goes on top all the same.

## Where it is

The shirt beside the camera in the street (or C), "Change clothes" at any wardrobe or mirror in a room, and "Choose
your look" under one's name and colour in Play with friends. It is one screen over whatever was there: shelves, the
player turning round, the shelf's cards. Done, Escape and the phone's Back all lead back to where one was.

## How it is made

| | |
|---|---|
| `src/look/wardrobe.ts` | every thing and colour there is, by name; lists only grow at their ends |
| `src/look/look.ts` | a look: 17 small numbers (`SLOTS`); reading one from outside, keeping it, the dice, `put` |
| `src/look/body.ts` | the two bodies (the street's, the rooms') and surfaces round them |
| `heads.ts`, `clothes.ts`, `suits.ts` | the things themselves, made on either body |
| `dressed.ts` | somebody with it all on, as parts on ten joints |
| `sewing.ts` | gathers those parts: a room's maker without the toys, lamps and seats |
| `person.ts` | that as one three.js mesh, its joints a table on the graphics chip |
| `src/ui/look/` | the wardrobe (`Wardrobe.tsx`), its figure and card pictures (`dressing.ts`), the way in (`open.ts`) |
| `src/late/wardrobe.ts` | the part of the game it is: fetched the first time it is opened |

`Figure` in `src/street/people.ts` keeps its name and wears a `Person`; rooms ask `figureParts` for the same look on
their own round body. `sits()` in `src/street/cars.ts` seats a hat. `Game.cover` is whatever lies over everything and
its way out.

A new thing: add it at the END of its list in `wardrobe.ts`, make it in the file for its kind, and run
`npx vitest run tests/streetLooks.test.ts` (it looks at it from fourteen sides on both bodies for holes) and
`node scripts/dev/looksheet.mjs <out> --only hats` (a sheet of the whole shelf, in seconds, without a build).

## What friends are sent

`l` in the street's message about how somebody looks (`relay/street.ts`): at most 24 whole numbers from 0 to 99, or it
is left out. The room checks that much; the page that gets it reads each number against its own wardrobe (`readLook`),
and what it doesn't know is the plain person's. Nobody's words, links or pictures are in it. The plain person sends
nothing at all. It is a new, optional field of protocol 12, which isn't out yet.

## What it costs

Ten friends walking before the player, all in the picture (`matesshot.mjs --only walkers`, in Chromium on the Mac's own
graphics; **not measured on an iPhone**). What the ten add to the frame:

| | before | after, all plain | after, each in their own |
|---|---|---|---|
| draw calls, phone quality | 180 | 26 | 26 |
| triangles, phone quality | 58,000 | 66,000 | 93,000 |
| draw calls, High | 196 | 23 | 23 |
| triangles, High | 63,000 | 72,000 | 103,000 |
| the page's own work a frame | 0.05 to 0.08 ms | 0.12 ms | 0.10 ms |

One person was nine drawings and nine more in the shadows, and is one and one. So: far fewer drawings, up to 60 % more
triangles, and a little more work moving them. (The city around them streams in as the picture is taken, so the last
column is reckoned from the plain ten beside it: the same frame but for their clothes.)

The first download (`scripts/dev/download.mjs`) goes from 1,577.6 to 1,578.2 KB: the names of the new part's files, and
one small file that is now two. The wardrobe itself is fetched the first time it is opened. `person.ts` has a small mesh
on joints of its own because three's `SkinnedMesh` would have been in everybody's first download; a test holds it to
three's own numbers.

Pictures: `docs/screenshots/street-looks/`. By thumb and with two players: `e2e/street-looks.spec.ts`.

## Decided on the way

- **One look, two bodies.** The street's person has legs, the rooms' is round: everything is made on the surface of
  either, so nobody changes at a door.
- **Numbers, not names, in a look.** Short to send, nothing to read, and an older page can't be broken by a new hat.
- **The dice never touch the skin**, and leave the hair be about half the time: they change what one wears more than
  who one is.
- **Hair is black on the deeper skins until its colour is chosen**: the usual brown could hardly be seen there.
- **Townspeople keep their own looks**: a friend should be the odd one out.
- **A thing comes in its own colour** (the duck is yellow) until another is picked; what has none takes the player's
  room colour, so two friends in the same jumper still differ. The name tag's colour differs whatever they wear.
- **Putting on a costume takes the hat and the backpack off**, and taking it off gives them back: the astronaut is
  seen as an astronaut first.
- **Hair is chosen with the hat off**: on that shelf only, the hat is back at the next one.
- **Tall hats in cars.** One that fits, fits; one a little too tall, they slump; one that never would sticks out
  through the roof by ten centimetres or more. A top hat on a hatchback is the joke, a brim inside a roof is a bug.
- **Everything is free and there from the start.** Nothing to unlock: it is for looking like oneself.
- **No names for looks and no sharing codes**: that would be words, or work, for little.
- **The page's own picture is one more WebGL canvas** for as long as the wardrobe is open; the city rests meanwhile.
- **With less motion asked for** nobody turns by themselves, and wings, capes and propellers are still.
- **The rooms still keep to themselves.** A test holds that only a late part brings `src/inside` in. The figures needed
  its rounded shapes, so those moved to the kit both share (`src/models/kit/rounded.ts`; `inside/shapes.ts` passes them
  on), and the wardrobe has a small maker of its own, held by a test to put every corner where a room's would.
- **In rooms capes and wings don't move.** A room's people have six joints each; two more for every guest was too much
  for that.

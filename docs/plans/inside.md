# Inside: the rooms behind the doors

Part of the update "Step Inside". Every building in town can be gone into. This says how it is built and why, and it is
the guide for whoever makes rooms. The rooms still to make, with an idea for each, are in `inside-rooms.md`.

## How it works

**A room is a scene of its own.** Going in puts a small theatre over the street (`src/inside/view.ts`, a canvas of its
own, as the builder has). The city goes on behind it but is hardly drawn, so a room can be full and still cost less
than the street. All rooms share one canvas, kept for the next door (Safari counts closed ones, and after sixteen takes the
oldest away); leaving gives back everything in it.

**It is looked at like a doll's house**: from the street side, a little from above and from the right, all of it in one
picture. A wall between you and the room folds down to its skirting board, and whatever hangs on it goes with it.

**From a door to a room** (all plain data until the last step):

| | |
| --- | --- |
| `site.ts` `Site` | a door: which design the building wears, its colours, who is in, the hour, the season, the weather |
| `rooms.ts` | the design's own recipe, a file for each room, fetched as somebody comes up to its door |
| `dress.ts`, `trades.ts` | no recipe yet: one of two dozen plain layouts, dressed for the building's trade. So every door has opened from the first day |
| `household.ts` | a home's nooks are filled by who lives there: beds for its children, the thing each of them is fond of, the table laid for as many as they are |
| `paint.ts` | the pots of paint the recipe leaves open are filled from the building's own colours (a flat: from whoever lives in it) |
| `recipe.ts` `buildRoom` | triangles, movers, lamps, toys, places for people, what is in the way |
| `who.ts` | City Life's own people, each to a place that suits them and the hour |
| `ground.ts` `RoomGround` | floor, steps, walls, solids, door, and where to stand to reach each toy: plain numbers, for whoever does the walking |

Nothing of it is in the sim, a save or a message: it is a picture of the city, never a hand on it. The same building
gives the same room to everybody, because everything that varies comes from a hash of the building and the door.

## Going in, about and out

`game.goInside({ door: { building: id } | { civic: id }, n? })` opens the screen `inside` (a late part, `src/late/inside.ts`:
`src/ui/inside/Room.tsx`, its hands `hands.ts` and its working half `stage.ts`); `game.comeOut()`, the Out button,
Escape, the phone's Back and walking out of the door all come out again. In the city the button is "Go inside", at the
top of a building's panel. While you are in, the city goes on at 1× (or stays paused) and is drawn once a second.

- **Who is in** (`census.ts`): a home has those of its household City Life has at home at that hour; a workplace those of
  the nearest twenty homes who work or learn there, made up to two or three with somebody from out of town; a shop
  whoever's shopping trip is there now. Nobody is ever in two places: at the shops, on the street or at work, they are
  missing from their own sofa. It asks the sim its read-only `home` question and nothing else.
- **As the hours go by** (`crowd.ts`) people get up and walk round the furniture to where they are next, out by the door to
  work and in by it at five.
- **Hands**: a thumb down on the walking side is a stick wherever it lands (`Other hand` swaps the sides, and it is
  remembered); a finger on the other side turns the room, two come closer, a tap uses a thing, talks to somebody or walks
  to that spot. A mouse drags, scrolls and clicks; W A S D or the arrows walk, E uses, Q and R turn.
- **What is in hand** (`hand.ts`): the button by the thumb, and E, offer what somebody is *facing*, within 1.2 m, and not
  simply what is nearest: a cup on a table wins over the table it stands on. It stays with the thing it is on until
  another is 0.3 m better, so it never flickers between two, and what was just used is kept until they turn or step away.
  A tap on the thing itself works from further off (1.7 m), as it always did.
- **What is said** (`src/ui/inside/bubble.ts`, `words.ts`) stands beside what it is about and never over it: the first bubbles
  hung over the toy, and hid the joke as it happened. When something is said the toys in use are watched through the five seconds
  to come without drawing them (`stir.ts`), and the words take the nearest place that is clear of all of that and of the buttons:
  above, else at a side, else below, in a narrower shape if that helps; people and the furniture the toy is part of are kept clear of as
  far as can be. The name of whoever sits behind it steps aside too (a friend's stays). They stay put while they are read, go with the thing as the room is turned, and move only if something comes under
  them. It takes about a millisecond a line. `tests/inside/bubble.test.ts` looks through the words at every toy in every room, on a
  phone either way up and on a laptop; `e2e/inside-words.spec.ts` does the same on the page.
- **Nobody answers** a door that is still being built, stands empty, is under water or has gone: it says so, kindly.

**For the street's walker.** What a room hands over is `RoomGround` (`ground.ts`), plain numbers in metres: `walls` (a line
and the way in from it), `solids` (boxes turned by an angle, and round ones, each from one height to another), `steps`
(floors, stairs, pits: `floorUnder` says how high the floor is), `door`, and `start` with the heading to come in at. What
the walker hands back is one small record: `x, z, y`, which way it faces, how fast it goes and how far it has come
(`walk.ts` `Walker`), and its looks (`Build`: a face, an age). Put the street's own in `YOU` in `stage.ts`, and its step in
place of `walk.ts`'s `step`; nothing else knows who is walking. `goInside({ …, left })` is told when they
are out on the pavement again.

## Making a room

One file, `src/models/recipes/inside/<zone>/<design>.ts`; the zone is `homes` (R…), `shops` (C…), `works` (I…), `town`
or `forces`. There is no list to add it to. A home, whole:

```ts
import type { RoomRecipe } from '../../../../inside/recipe';

/** The storybook cottage: its chimney has leant a bit in here too, and there is always cake. */
const room: RoomRecipe = {
  v: 1,
  id: 'R001',
  name: 'Storybook cottage',
  w: 7.2, // across, back from the street, and up (m)
  d: 5.2,
  h: 2.8,
  floor: 'boards',
  paper: 'dado',
  openings: [
    { kind: 'door', wall: 'front', along: 1, top: 'arch', c: 'sunflower' }, // where the building's own door is
    { kind: 'window', wall: 'back', along: 2.35, w: 1.35, h: 1.2, up: 1.1 },
  ],
  pieces: [
    { p: 'in_fireplace', wall: ['back', -0.45], o: { bent: true, on: 'clock' } }, // on a wall: which, how far along, how high
    { p: 'in_armchair', at: [-0.95, 0, 1.05], deg: 58, o: { skin: 'two' } }, // on the floor: x, height, z
    { p: 'in_cat', at: [0.5, 0.02, 0.8], deg: 30 },
    { nook: 'fond', at: [2.4, 0, -1.4] }, // whatever whoever lives here is fond of
    { p: 'in_plant', at: [3.2, 0, 2.2], o: { h: 0.5 }, when: ['!tiny'] },
  ],
};
export default room;
```

**Where things are.** Metres, with 0 in the middle of the floor. The street is at −z, so `z: -2` is near you and
`z: 2` is at the back. **+x is on the left of the picture.** `deg: 0` faces the street (you), 90 the right-hand wall, 180
into the room, −90 the left-hand wall. On a wall, `along` is to the *right as you stand looking at that wall*: on the back
wall +along is −x; on the left wall +along is towards the back; on the right wall +along is towards the street.
On the **front wall +along is +x**, the picture's left (you stand inside, looking out), as in the building's own recipe: a
door at `x: 1` there is `along: 1` here, and its doormat is at `[1, 0, −d/2 + 0.4]`. `roomcheck` says so if the mat isn't
at the door.
What hangs from the ceiling hangs at height 0; give it a height to hang it from under something (a lamp under an upstairs).

**What a recipe may say.** `shape`: `'square'`, `'cut'` (the two far corners off), `'eight'`, `'round'` (walls are numbered from
the front one, to the right). `floor`: boards, check, tiles, carpet, stone, concrete, parquet.
`paper`: plain, stripes, dado, tiles, brick, planks, dots, half.
`openings`: `window`, `door` (`glass: true` for a shop's), `gap`, each with `along`, `w`, `h`, `up`, `top` (flat, arch,
round), `bars` (none, cross, middle, grid). `dim`: 0 to 1, for a cinema. `yaw`: 0.22 unless told; −0.22 looks from
the left, so that the *right* wall is the one seen. `says`: up to 12 lines (90 letters at most) for those who work there.
`also`: other designs that have this very room. `row: [n, apart]` on a piece: copies side by side.

**Colours.** A piece wears a *pot* or a colour. The pots are `wall wall2 floor floor2 trim wood metal one two three`.
Leave `wall`, `wall2`, `one`, `two` and `three` out of `paint` unless the idea needs them: the building fills them with
its own paint, which is why the blue house is blue inside. `+` and `-` after a colour are lighter and darker. All the
names are in `src/inside/colours.ts` and `src/models/kit/colours.ts`.

**Homes** have *nooks*, filled by the household: `bed` (one for each child or two; none left, a chest of drawers),
`table` (laid, with a chair each), `fond` (a hobby: a railway, a telescope, forty clocks), `picture`, `small` (a side
table), `pet`, `two` (a toy for two friends, a mat each: which one goes by the house's place in its street). Give every home a
grown-ups' bed, a table nook, a bed nook or two, a fond nook or two and a pet, and a `two` if it has no pair of its own. `when`
puts a piece there only if it holds: `tiny child teen old couple alone many rich poor winter christmas even`, or `!old`.

**Work places** need places for people: a till, a belt, a desk each bring their own (a piece's `m.place`). City Life
sends the workers, customers and pupils; two or three places to work and three to look round are enough.

**Furniture of your own.** When the shelves haven't got it, make it: put it in a file whose name begins with `_` in the
same folder (`works/_kettles.ts`), or in the room's own file, and export it. Every exported piece is found by itself. Its id
is `in_<design>_<thing>` (`in_i003_3_spout`), so that no two makers use one name. Nothing else needs changing.

```ts
import { pick, piece, size, skin } from '../../../../inside/furniture';
import { ball, drum, lathe, p, pipe, soft, v } from '../../../../inside/shapes';

/** The kettle's own spout, seen from inside, big enough to look out of: tapped, it pours. */
export const spout = piece({
  id: 'in_i003_3_spout',
  name: 'Spout',
  shelf: 'show',
  zero: 'wall', // back: stands against a wall; middle; wall: hangs; ceiling
  params: { skin: skin('two'), r: size('How big', 0.3, 0.15, 0.6, 0.05) },
  build(o, m) {
    m.part(o.skin, (t) => pipe(t, [v(0, 0, 0), v(0, 0.1, -0.5), v(0, -0.1, -0.8)], [o.r, o.r * 0.7, o.r * 0.5], 10), {
      gloss: 1, // 0 cloth to 1 china; glow: its own light; clear: glass; casts: false for what is flat or a flame
    });
    m.toy({ name: 'spout', kind: 'once', secs: 4, sound: 'glug', says: ['Say when.'] }, () => {
      // Whatever is made in here answers the tap; `move` things move, lamps light and `glow` glows while it is on.
      m.move({ k: 'flicker', at: [0, -0.1, -0.8], by: 0.2, rate: 6 }, () =>
        m.part('coffee', (t) => pipe(t, [v(0, -0.1, -0.8), v(0, -1.2, -0.85)], 0.05, 8), { gloss: 1 }),
      );
    });
    m.place([0, 0, -1.4], 'watch', 'stand', 180);
  },
});
```

A piece faces −z, its feet at y 0; at a wall it reaches from z 0 towards −z. In `src/inside/shapes.ts`: `soft` (a box
with its edges off: use it for nearly everything), `box`, `drum`, `lathe` (a profile turned round), `ball`, `dome`,
`pipe`, `bend`, `hoop`, `board` (a flat outline given a thickness), `star`, `heart`, `round`. Ready-made bits:
`good(m, 'teddies', i)`, `books`, `flowersOn`, `lampOn`, `candle`, `fire`, `steam`, `catSitting`, `teddy`, `penguin`,
`wheel`, `cog`, `boots`, `paintPicture`. Motions (`src/inside/maker.ts`): `spin`, `swing`, `bob`, `ride` (along a belt),
`flicker`, `hand` (of a clock: the city's own time), `open` (a door, a lid, a drawer). `tread: true` on a toy sets it off
when it is walked on (all of it, or only the parts made with `pad: true`: the pedal, and not the hill it sends up); `note: 7` puts its sound up seven semitones, so that a row of toys plays a tune. `m.solid`,
`m.solidRound` and `m.step` say what is in the way and what can be climbed; without them a piece's own box is in the way
(and one with a setting called `over` may stand over a belt).
No `Math.sin`, `Math.cos` or `**` (engines differ in the last digit): use `sin` and `cos` from `shapes`. The sounds a toy can make are in `src/inside/sounds.ts`: choose from those.

**A toy that tells a story** (`src/inside/motion.ts` works it out). A tap can start a scene, up to a dozen seconds long
(`kind: 'once', secs: 9`), with its turns in it. Times are in seconds from the tap:

```ts
m.toy({ name: 'pie', kind: 'once', secs: 8, sound: 'chime', then: [['pop', 1], ['cheer', 6, 3]], hush: 0.8, says: [] }, () => {
  m.vanish([0, 1, 0], () => pie(), { after: 1, lasts: 6 });          // there until then, and again afterwards
  m.appear([0, 1, 0], () => crumbs(), { after: 1 });                 // not there until then (`flat: true`: in a blink)
  m.passes([2, 0, 0], () => fork(), { after: 0.5, lasts: 0.5, up: 1 }); // seen only on its way, in an arc `up` high
  m.cue({ after: 6, lasts: 1 }, () => m.move({ k: 'open', way: [0, 1, 0] }, () => mouse())); // any motion, in its turn
  m.far(() => puddle());                                             // too far off to be where a finger finds the toy
});
```

**Two toys that come to something.** `m.toy` gives back its number, and two numbers make a pair:

```ts
const [a, b] = [1, -1].map((s) =>
  m.toy({ name: s > 0 ? 'a huff' : 'a puff', kind: 'once', secs: 7, tread: true, says: ['It wants a puff as well.'] }, () => {
    mat(m, s * 0.9, -1.2, s > 0 ? 'tomato' : 'blue'); // homes/_pair.ts: where the feet go
    half(s); // what one of you can do alone
  }),
) as [number, number];
m.pair(a, b, { at: [0, 1, 0], after: 0.4, then: [['cheer', 0.6]], says: ['Both!'] }, () => theRest());
m.of(a, () => m.move(up, () => m.of(b, () => m.move(up, () => turnip()), true)));
```

What is made in `pair` is there only while both are on; `says` and `then` are said and heard, on both pages, when the second of
them goes on. `m.of(toy, make)` makes something that goes with a toy that is made already: one inside the other, a move of each,
and what is in both goes as far as the two of them take it (half way for one, all the way for two; or round one way, round the
other, and not at all). It is no place for a finger unless the last word is `true`. Give both the same `secs`, six or more, so that
the second has time to get there. `tests/inside/pair.test.ts` sees to it that the two agree and that their mats stand apart.

**A toy for two off the shelf** (`src/models/kit/shelves/insideTwo.ts`): `{ nook: 'two', at: [0.6, 0, -0.9] }`. All six toys keep to
the same ground, 0.94 m either side of `at`, 0.93 in front and 0.55 behind, and to 2,800 triangles, so a room that has a place for
one has a place for all; `roomcheck` tries every one of them in every room. A new toy goes in `FOR_TWO` there, and its endings in
the ring in `household.ts`, whose length must stay a prime. Both mats have to be in sight from where
the room is first looked at, whoever lives there: `roomcheck` says if an arcade machine or a table is in the way. Look at one alone with
`roomshot.mjs out.jpg --furniture in_two_tug:who=goose --tap`.

`then` is what is heard later, each with a note if you like; `hush` puts the rest of the room's lamps down (1 is dark). A
lamp made inside a cue is lit only then. A lamp of a toy with `off: true` in its cue goes out instead. The best ones have three
beats: something starts, something goes wrong, and somebody small turns out to be behind it. A toy that moves less
than 11 cm, or lights up no more than the glint in an eye, hops when it is tapped (14 to 26 cm), so that every tap is
answered where it can be seen from a phone. A finger is on what it really touches (`src/inside/touch.ts`: the swing, not
whoever sits on it), unless something small stands close by; round that it finds a toy by its *things*, a box for each, so
a wide toy doesn't swallow what stands between its parts. `coins(m)` (`insideGoods.ts`) is a till's change, all at once.

**Which way out.** `lathe` turns a closed outline the right way out by itself; for a shape bent by hand (`warp`, a mirror
image) wrap it in `outward(t, (q) => …)`. `roomcheck` finds what is inside out.

**People and animals by themselves**: `in_somebody` and `in_animal` stand, sit, wave and wear hats; `person` and `folk`
(`src/models/kit/shelves/insideFolk.ts`) are the same without a toy, for a story of your own. `in_curved_sofa`,
`in_steps`, `in_arch`, `in_awning` and `in_column` build corners a box can't.

**At night** an office, a works or a hall that is shut has one or two in it all the same: a guard on a round with a torch,
a cleaner, or somebody asleep at a desk (`who.ts`, `crowd.ts`). A room needs nothing for it but floor to walk on.

## What a good room has

1. **The building's idea, carried on inside, big.** Not a workshop in a building shaped like a kettle: the *inside of a
   kettle*, round walls, steam under the lid, the spout for a window. If you can't tell which building you are in, start again.
2. **One thing bigger than you.** A biscuit to sit on. A record that goes round with you on it.
3. **One joke that isn't explained.** A penguin in the fridge. One wrong clock among forty right ones. The jokes are
   about things, never about people, and nobody is ever hurt, cross or sad.
4. **Three to six things that answer a tap, near the way in**, of different sorts: one that lights, one that moves, one
   that surprises. What they say is short, kindly and a little odd ("It's resting.").
5. **Somebody's life going on**: a mug left on the pallet, a jumper on a chair, homework.
6. **Floor to walk on.** About half of it, with a way from the door to everything.
7. **Something at each height**: rug, table, wall, and one thing hanging down.
8. **A window** with the town in it, so that the hour and the weather come in; none in a cinema or a bunker.
9. **Something for two.** Two pedals a step too far apart for one pair of feet, each doing half: `m.toy` in `m.toy`, each a
   `tread` with a `move` round what is inside it, so that both at once add up (the barbell in `R222-2`, the straws in
   `C202-2`), or each with its own half of a picture (`R112-2`), or a pair (`m.pair`) that comes to something neither does
   alone (`R001`, `R022-3`). One person gets the joke; two get the whole of it.
10. **It is good at night.** Two to five lamps, and not all of them on the ceiling. The room's own light is
   low after dark, so a lamp makes a pool: put one by whatever you want looked at.

**Sizes.** A home 6.5–9 m by 5–6; a shop 7–11 by 5–7; a works 11–14 by 7–8; never over 14 by 9, for a small room fills a
phone and a large one shrinks everything in it. Walls 2.7 to 3.8 m. People are 1.5 m tall with large heads: a seat is at
0.45, a table at 0.72, a worktop at 0.88, and everything is a good deal fatter than life.

**Budget.** 26,000 triangles at the very most, everything in; aim at 12,000 to 20,000. About ten draw calls whatever you
do, since a room is one mesh. What costs: balls, long `pipe`s with many sides, goods in crates. Any number of lamps will glow, but only
eight at a time throw light on the room: the strongest that are on. Never a texture, a letter or a brand: shapes say it.

## Mistakes made so far

- **Tall things on the right-hand wall** are seen from behind and hide the room. Keep that wall under 1.3 m high (a bed, a
  chest of drawers, a bench), put tall things at the back and on the left, or turn the view round with `yaw: -0.22`.
- **Things on the front wall** are never seen: it is always folded. Windows there are good (they light the floor), pictures aren't.
- **Something tall near the front** covers what is behind it. Low in front, high at the back.
- **Too much in the middle.** The first cottage had a table there, and there was nowhere to go.
- **Loud floors.** Stripes and checks underneath everything make the furniture vanish. Quiet floor, loud rug.
- **All one colour**: a pink room with pink furniture in it is a pink picture. Leave the pots to the building and set one
  big piece in the opposite colour.
- **Flat black** (`ink`) in large pieces is a hole in the picture at night: give it `gloss: 1`, or use `slate`, `navy`.
- **White tops and lids** seen from above hide what is on the shelf below them.
- **A chair's back at a table** faces away from the table: `deg` is where the sitter looks.
- **All the furniture against the walls and a bare middle**, or every room the same rectangle: a round room, a step up, a
  counter across the corner make it a place.
- **A floor of its own colour that is the furniture's.** Wood on wood vanishes. Say `paint: { floor, floor2 }`.
- **The door on the other side from its mat.** On the front wall `along` goes the other way from the back wall (see above).
  Three of the first eight had it wrong, and half of the plain layouts.
- **A lamp in front of what glows** bleaches it: a strong `m.lamp` just before a coloured bulb or a neon makes it white. Put
  the lamp inside the glowing part or behind it, or turn it down.
- **A stage with nobody's box.** What flies off, spills or comes in from the side goes in `m.far`, or the whole floor is the toy.
- **Custard on a yellow floor.** What a toy throws about has to be another colour than what it lands on.
- **Stairs that go up the wrong way.** `m.step(x0, x1, z0, z1, from, to)` rises towards +z: under a `deg` of 90 its top is at +x, under
  −90 at −x. Two rooms had it the other way about, with stairs to be seen and a wall to be felt. No steeper than 1.8 up to 1 along,
  0.3 m clear in front of its foot, and nothing standing where it comes out. The check says which floor nobody can get up to.
- **Too high for a hand.** A toy over 1.9 m can be tapped but never reached on foot. Hang a cord from it with a knob at
  1.2 m (`cord` and `knob` in `src/models/kit/shelves/insidePull.ts`). The check walks to every toy and says which it can't have.
- **A toy hidden behind a toy.** One close behind another is never the one in hand: 40 cm apart, or a side each.
- **Too small.** From where the player is, a cup is six pixels. Goods are half as big again as life, jokes three times.

## Looking at it

All heavy commands go through the Mac's queue while others are working.

```
npx tsx scripts/dev/roomcheck.ts I003-3                        what is wrong with it, in words (a few seconds)
node scripts/dev/roomshot.mjs out.jpg I003-3 --hours 15,21     by day and by night, no build needed
node scripts/dev/roomshot.mjs out.jpg I003-3 --phone           as an iPhone held sideways shows it
node scripts/dev/roomshot.mjs out.jpg R112-2 --seeds 1,2,3,4   the same home with four different households
node scripts/dev/roomshot.mjs out.jpg I003-3 --near 2 --yaw 0.6    closer, and from further round
node scripts/dev/roomshot.mjs out.jpg --furniture in_i003_3_spout,pets     furniture by itself, or a whole shelf
node scripts/dev/roomshot.mjs out.jpg I003-3 --tap=spout --after 1.2      with a toy tapped, so long ago (`--tap` alone: them all)
node scripts/dev/roomwalk.mjs --rooms I003-3                   in the game, by touch: a finger on every toy, a walk in from the mat
```

`--season winter`, `--weather rain`, `--high 0.8` (how far up its tower it is: the town below), `--empty` (nobody in),
`--dressed` (what the plain one looked like: yours must beat it). In a test build `?room=I003-3&hour=21` walks about in it.

**The checklist**, for every room, before it is committed:

- [ ] `roomcheck` says ok, for all eight households if it is a home.
- [ ] You have looked at it by day, by night and on the phone, and said what is wrong with it as you would of somebody else's.
- [ ] Somebody who has only seen the building knows it is this one.
- [ ] Its three toys do something you would show a friend.
- [ ] It is clearly better than `--dressed`, and different from its neighbours in the batch.
- [ ] `npx tsc --noEmit -p tsconfig.json`, `npx eslint` and `npx prettier --check` on your files, and `npx vitest run tests/inside`.

A batch ends with a sheet of all its rooms (`--hours 15,21`), the weakest three made again.

## Decided, and why

- **A doll's house, not a first-person room.** On a phone the whole room and everybody in it are seen at once, no wall or
  low ceiling is ever in the way, and it looks like the game's own buildings opened up.
- **Not cut into the city's model.** The city would have to be drawn too, windows would have to match to the centimetre, and
  every building's near model would grow.
- **Plain layouts first, then rooms by hand.** Every door opens from the first day, and each room made by hand replaces
  one plain one without a line changed anywhere else.
- **A home's furniture comes from its people**, so 88 recipes give thousands of flats, and the flat next door is another.
- **Every room is a file of its own** (it was five, one a kind of building: as much as 350 KB for one door), fetched as
  somebody comes up to its door, and there without a connection from then on (docs/plans/light-feet.md).
- **Its own figures**, with City Life's faces: a room's people sit, lie, cook and dance, which the street's walkers don't.
- **Extra wings (`annex-…`) have no rooms of their own**: a door of the hospital's new ward is the hospital's.
- **The city goes on at 1× at the most while you are inside** (a shared one at its own speed): an hour is seven seconds, long
  enough to say hello, and people come home before your eyes.
- **A workplace asks its twenty nearest homes, not the whole city**, so that a door opens in a moment on a phone in a town of
  a hundred thousand; whoever is missing comes in from out of town. So a neighbour is met at work, a stranger now and then.
- **Out by the button or by the door**: walking back through the door you came in at leaves, as it should.
- **Nights are dark enough for lamps.** At first a room lit itself as well at night as by day; now the lamps do it, and dusk
  has colours of its own, lilac over rose.
- **By facing, not by nearest.** With the nearest thing in hand, 524 of 3,482 toys were never offered to anybody on foot
  (390 of them hung overhead). By facing, and with the last 27 moved or given a cord, all 3,482 are, and
  `tests/inside/rooms.test.ts` walks to every one of them in every room, as every household has it.
- **Something can vanish for as long as a switch is on** (`m.vanish` with no `after`): the see-through lamp
  (`insideHide.ts`), under which a dog leaves his collar and your homework. In one room of each sort, so it stays a surprise.
- **Whoever nods off at night sits down for it**, on the floor if there is no chair: in a hundred rooms they slept standing up.
- **The zoo's animals come in to us.** Nobody goes in to theirs (see `join-inside.md`), so they are behind the gate getting
  ready, helping out the back of the snack stall, and at the keeper's, watching people on the telly. The other animals' toys
  (a turtle with jets, flamingos at the barre, a panda off its tyre, an echidna's balloons) are in the history: 747111b6.
- **Every floor can be got up to.** Ten rooms had one that couldn't, or not by a tap: stairs laid the wrong way round
  (`R022-2`, `R023-2`), a sofa, a globe or a rail across the way (`R002`, `R013-3`, `C113-2`), two centimetres of nothing between
  two floors (`C101`), a way up that came out in a wall (`R003-2`), ladders too steep for feet that look 20 cm ahead (`R202-2`,
  `R202-3`), and 0.6 + 0.3 being a whisker less than 0.9 (`R112-2`). The side of a flight is a wall now, a ladder is gone up from
  its foot, and whoever goes up keeps 20 cm from the edge. `roomcheck` says which floor nobody gets up to, and a test climbs them all.
- **Said once for both.** When two things come to something, what they say together takes the place of what the second would have
  said by itself: two bubbles at once were one too many. It isn't sent: each page works it out from which toys are on, so whoever
  comes in late sees it as well.
- **A floor is walked once.** Opening a room took a phone a sine for every chair at every square of the floor, twice over; now
  the walk is kept (`RoomGround.spots`), turns are remembered, and corners are matched in a table of plain numbers. The same
  rooms to the last digit, in about two thirds of the time.
- **Players' own buildings** open on the plain lodge for now. A recipe is data that is read as a stranger's (`readRoom`),
  so the builder can furnish one later; `says` from anybody but us is never shown.

## The furniture there is

`npx tsx scripts/dev/roomcheck.ts --pieces` prints this again. After the name, where its zero is. "Goods" are any of the
hundred kinds in `insideGoods.ts`; "colour" is any pot or colour. The usual setting is in brackets or bold.

**pets**

- `in_aquarium` Fish tank, back. w: 0.6–3 (1.1); stand: yes; skin: colour (wood)
- `in_birdcage` Birdcage, middle. skin: colour (sunflower)
- `in_cat` Cat, middle. skin: colour (ginger); pose: **asleep**/sitting/stretched
- `in_dog` Dog, middle. skin: colour (oak); spots: no; pose: **sitting**/asleep; basket: no

**seats**

- `in_armchair` Armchair, middle. skin: colour (two); pillow: colour (three); wings: yes
- `in_beanbag` Bean bag, middle. skin: colour (three)
- `in_chair` Chair, middle. skin: colour (wood); seat: colour (one); back: **slats**/round/heart/plain
- `in_rocker` Rocking chair, middle. skin: colour (wood); pillow: colour (two)
- `in_sofa` Sofa, back. w: 1.4–3.2 (2); skin: colour (one); pillow: colour (two); throw: no
- `in_stool` Stool, middle. h: 0.35–0.85 (0.5); skin: colour (one); leg: colour (metal); kind: **pad**/wood/spin
- `in_booth` Café booth, back. skin: colour (two); laid: **cups**/burger/pizza/ice/noodles/none; w: 0.9–1.8 (1.1)
- `in_office_chair` Swivel chair, middle. skin: colour (one)
- `in_bench` Bench, middle. w: 0.8–4 (1.5); skin: colour (wood); back: no
- `in_seats` Rows of seats, middle. n: 1–14 (5); rows: 1–6 (2); skin: colour (two); kind: **cinema**/pews/bleachers/waiting/bus; rise: 0–0.5 (0)
- `in_curved_sofa` Seat that goes round, middle. r: 0.9–3.5 (1.5); deg: 40–300 (110); skin: colour (one); pillow: colour (two); kind: **sofa**/bench; use: **rest**/eat/watch

**beds**

- `in_bed` Bed, back. w: 0.8–2 (1.5); l: 1.2–2.1 (1.9); skin: colour (wood); quilt: colour (one); pattern: plain/**patch**/stripes/dots; head: **round**/square/bars/cushion
- `in_bunk` Bunk bed, back. skin: colour (wood); quilt: colour (one); quilt2: colour (three); l: 1.5–2 (1.8)
- `in_cot` Cot, back. skin: colour (trim); quilt: colour (three)

**storage**

- `in_bookcase` Bookcase, back. w: 0.5–2.6 (1.2); h: 0.6–2.8 (1.9); skin: colour (wood); things: yes
- `in_drawers` Chest of drawers, back. w: 0.5–2 (1); h: 0.45–1.3 (0.85); rows: 1–5 (3); skin: colour (wood); on: nothing/**things**/lamp/flowers/mirror
- `in_dresser` Kitchen dresser, back. w: 0.9–2.2 (1.4); skin: colour (one)
- `in_pegs` Coat pegs, wall. n: 2–8 (4); of: **coats**/hats/fire/aprons/bags; skin: colour (wood); boots: yes
- `in_shelf` Shelf, wall. w: 0.4–3 (1); skin: colour (wood); of: books/**things**/plants/jars/plates/cups; n: 1–3 (1)
- `in_wardrobe` Wardrobe, back. skin: colour (wood); who: **coats**/cat/snow
- `in_lockers` Lockers, back. n: 1–12 (4); skin: colour (one); high: 0.8–1.9 (1.3)
- `in_files` Filing cabinet, back. n: 1–6 (2); skin: colour (metal)
- `in_trophy` Trophies, wall. w: 0.6–3 (1.4); n: 1–3 (2)

**walls**

- `in_clock` Clock, wall. r: 0.14–1.1 (0.24); kind: **round**/cuckoo/cat; skin: colour (two)
- `in_curtains` Curtains, wall. w: 0.8–5 (1.7); h: 0.8–4 (1.6); skin: colour (two); kind: **drawn back**/half/pelmet
- `in_doormat` Doormat, middle. w: 0.6–2.4 (0.95); skin: colour (crust)
- `in_partition` Low wall, middle. w: 0.4–12 (3); h: 0.3–2.4 (1); gap: 0–4 (0); along: -5–5 (0); skin: colour (wall2); top: colour (trim)
- `in_picture` Picture, wall. w: 0.3–2.4 (0.6); h: 0.3–1.8 (0.5); of: sea/**boat**/flowers/cat/moon/mountain/heart/fish/rocket/hen/star/fruit; frame: colour (wood); wonky: no
- `in_rug` Rug, middle. w: 0.6–9 (2.2); d: 0.5–7 (1.5); kind: **border**/stripes/rings/check/dots/heart/plain/star; round: no; a: colour (two); b: colour (trim)
- `in_screen` Big screen, wall. w: 0.5–6 (1.4); h: 0.3–3 (0.8); of: sea/**boat**/flowers/cat/moon/mountain/heart/fish/rocket/hen/star/fruit/chart/map; stand: no
- `in_flag` Flags, wall. w: 0.8–10 (3); kind: **bunting**/banners
- `in_arch` Arch, middle. w: 0.7–6 (1.4); h: 1.2–5 (2.4); thick: 0.1–0.8 (0.26); deep: 0.1–1.4 (0.34); skin: colour (one); and: colour (trim); kind: **stones**/plain/balloons/lights
- `in_awning` Awning, wall. w: 0.8–12 (2.4); out: 0.3–2 (0.8); a: colour (one); b: colour (snow)
- `in_column` Column, middle. h: 0.6–5.5 (3); r: 0.08–0.5 (0.17); skin: colour (ivory); n: 6–20 (14)

**kitchen**

- `in_counter` Kitchen worktop, back. w: 0.6–4 (1.8); skin: colour (one); top: colour (wood); has: sink/hob/plain/**both**; on: yes
- `in_fridge` Fridge, back. skin: colour (three); who: food/**cat**/penguin
- `in_cupboards` Wall cupboards, wall. w: 0.5–4 (1.6); skin: colour (one)
- `in_washer` Washing machine, back. skin: colour (snow); n: 1–8 (1); who: **socks**/teddy/fish

**lights**

- `in_fairy_lights` Fairy lights, wall. w: 0.8–9 (3); skin: **warm**/party
- `in_floor_lamp` Standard lamp, middle. skin: colour (three); kind: **shade**/arc/globe
- `in_pendant` Hanging lamp, ceiling. drop: 0.2–2.4 (0.9); skin: colour (two); kind: **cone**/ball/paper/star/teacup; power: 0.2–1.6 (1)
- `in_mirror_ball` Mirror ball, ceiling. r: 0.15–0.9 (0.32); drop: 0.3–2.4 (0.8)
- `in_neon` Neon sign, wall. of: **star**/heart/cup/arrow/note/fish/ring/bolt; s: 0.3–2.6 (0.9); c: **neonpink**/neonblue/neonyellow/neongreen; c2: neonpink/neonblue/**neonyellow**/neongreen

**fun**

- `in_fireplace` Fireplace, back. skin: colour (brick); top: colour (wood); bent: no; on: **clock**/things/candles
- `in_plant` Pot plant, middle. h: 0.2–2.2 (0.9); kind: 0–19 (0)
- `in_arcade` Arcade machine, back. skin: colour (one); game: maze/**space**/race/bricks/pong
- `in_claw` Claw machine, back. skin: colour (two); of: goods (teddies)
- `in_dance_floor` Dance floor, middle. n: 3–9 (5); m: 2–8 (4); t: 0.4–1 (0.62)
- `in_jukebox` Jukebox, back. skin: colour (two); s: 0.8–2.6 (1)
- `in_parasol` Parasol, middle. skin: colour (two); h: 1.4–3 (2); r: 0.5–1.8 (0.9)
- `in_piano` Piano, middle. kind: **grand**/upright; skin: colour (ink); s: 0.6–2.5 (1); stool: yes
- `in_pinball` Pinball table, back. skin: colour (three)
- `in_toy_train` Toy railway, middle. w: 1–6 (2.2); d: 0.8–4 (1.4); skin: colour (two)
- `in_book_pile` Pile of books, middle. n: 2–24 (7); s: 0.6–4 (1)
- `in_easel` Easel, middle. c: colour (two); c2: colour (three)
- `in_pond` Water with somebody in it, middle. w: 0.8–9 (2); d: 0.6–7 (1.4); who: **duck**/fish/seal/boat/nobody; edge: colour (stone); square: no; n: 1–8 (3)
- `in_tree` A tree, indoors, middle. h: 0.8–5 (2.4); kind: **round**/pine/palm/blossom/christmas; tub: yes; skin: colour (two)
- `in_flowers` Vase of flowers, middle. s: 0.6–5 (1); c: colour (two)

**tables**

- `in_side_table` Side table, middle. skin: colour (wood); on: nothing/**lamp**/flowers/books/clock/tea/phone
- `in_table` Table, middle. w: 0.7–3.2 (1.4); d: 0.6–1.4 (0.8); round: no; skin: colour (wood); cloth: no; laid: none/**tea**/cake/dinner/breakfast; places: 0–8 (4); h: 0.4–1.05 (0.72)

**show**

- `in_giant` A giant one, middle. of: goods (ducks); s: 1–14 (5); i: 0–8 (0); turn: yes; on: no
- `in_record` Giant record, middle. r: 0.6–3.4 (1.4); skin: colour (two); arm: yes; ride: yes
- `in_stage` Stage, back. w: 1.4–9 (3); d: 0.8–4 (1.4); skin: colour (wood); curtain: yes; c: colour (two); h: 1.6–5 (2.4)
- `in_dinosaur` Dinosaur bones, middle. s: 0.5–2 (1); hat: yes
- `in_platform` Upstairs, back. w: 1.4–12 (3); d: 0.9–5 (1.8); h: 0.6–3 (1.7); skin: colour (wood); up: stairs left/**stairs right**/nothing; hole: no; rails: yes; fence: colour (trim)
- `in_telescope` Telescope, middle. s: 0.6–3 (1); skin: colour (brass)
- `in_animal` Animal on its hind legs, middle. kind: **bear**/panda/rabbit/cat/fox/dog/mouse/pig; s: 0.3–3 (1); arms: **down**/front/up/wave; hat: **nothing**/top hat/chef/crown/cap/glasses; bow: no; skin: colour (two); sit: no; asleep: no
- `in_somebody` Somebody standing, middle. who: 0–23 (0); pose: **stand**/wave/cheer/point/hold/shrug; wear: **none**/apron/overalls/fire/chef/coat/gown/guard/cleaner; age: 5–80 (34); s: 0.3–3 (1); taps: yes
- `in_steps` Steps, middle. w: 0.6–5 (1.4); h: 0.2–2.8 (0.6); d: 0.3–4 (0.9); top: 0–4 (0.8); skin: colour (wood); carpet: colour (two); laid: yes; rails: no

**shop**

- `in_glass_case` Glass counter, middle. w: 0.8–4 (1.8); of: goods (cake); and: goods (none); skin: colour (one); top: colour (snow)
- `in_island` Display table, middle. w: 0.7–3 (1.4); d: 0.5–1.6 (0.8); of: goods (gifts); and: goods (none); skin: colour (wood); kind: **table**/steps/crates/barrel; big: 0.8–2.4 (1.35)
- `in_shelves` Shop shelves, back. w: 0.8–4 (1.8); h: 0.7–2.6 (1.8); of: goods (boxes); and: goods (none); skin: colour (wood); n: 1–5 (3); big: 0.8–2 (1.25)
- `in_till` Counter and till, middle. w: 0.8–4 (1.5); skin: colour (one); top: colour (wood); kind: **old**/plain/none; front: plain/**planks**/dots/star
- `in_checkout` Checkout, middle. skin: colour (one); of: goods (boxes); n: 2–8 (5)
- `in_chiller` Shop fridge, back. w: 0.8–4 (1.8); of: goods (milk); and: goods (cheese); skin: colour (one); who: no
- `in_coffee_machine` Coffee machine, middle. skin: colour (two); w: 0.6–1.4 (0.9)
- `in_mannequin` Dummy, middle. skin: colour (two); kind: **dress**/coat/crown
- `in_menu` Chalk menu, wall. w: 0.6–3 (1.6); h: 0.5–1.6 (0.9); of: goods (cups)
- `in_rail` Clothes rail, middle. w: 0.8–3 (1.6); of: **coats**/dresses/shirts/suits
- `in_trolley` Trolley, middle. skin: colour (two); full: yes

**work**

- `in_pallet` Stack of boxes, middle. n: 1–14 (6); of: goods (none); skin: colour (crust); shape: **boxes**/sacks/barrels
- `in_belt` Conveyor belt, middle. w: 1.2–12 (4); h: 0.3–1.6 (0.72); of: goods (biscuits); n: 2–18 (7); skin: colour (one); big: 0.8–3 (1.7); slow: 3–30 (9)
- `in_chart` Chart on legs, middle. of: **up**/pie/plan/map
- `in_desk` Desk, middle. w: 0.9–2.6 (1.4); skin: colour (wood); on: **computer**/papers/plans/typewriter/nothing; mug: yes; chair: yes; seat: colour (one)
- `in_forklift` Forklift, middle. skin: colour (sunflower); of: goods (parcels)
- `in_lab_bench` Laboratory bench, middle. w: 1–4 (1.8); skin: colour (snow); top: colour (one)
- `in_machine` Machine, middle. kind: oven/**press**/mixer/boiler/wrapper/saw/loom/printer/arm; w: 0.8–2.6 (1.2); skin: colour (two); h: 0.8–2.8 (1.5); over: 0–1.2 (0); of: goods (gears)
- `in_meeting` Meeting table, middle. w: 1.4–4.4 (2.4); skin: colour (wood); seat: colour (one); on: **cake**/tea/dinner/none
- `in_panel` Control desk, middle. w: 0.8–4 (1.6); skin: colour (one); kind: **levers**/screens/one red button
- `in_pipes` Pipes on the wall, wall. w: 1–8 (3); a: colour (one); b: colour (three); cogs: yes
- `in_vat` Vat, middle. r: 0.35–1.6 (0.7); h: 0.6–3 (1.4); skin: colour (metal); of: colour (jam); open: yes
- `in_water_cooler` Water cooler, back. skin: colour (snow)
- `in_workbench` Workbench, back. w: 1–4 (1.8); of: goods (clocks); skin: colour (wood); tools: yes
- `in_turbine` Turbine, middle. l: 1.4–7 (3); r: 0.4–1.4 (0.7); skin: colour (one)

**civic**

- `in_bell` Bell on a rope, ceiling. r: 0.12–0.8 (0.24); drop: 0.2–2 (0.5); rope: 0–3 (1.1)
- `in_carriage` Train carriage, back. l: 2.4–12 (5); skin: colour (one); kind: **train**/tram/bus/boat/plane
- `in_cell` A very comfortable cell, back. w: 1.8–4 (2.4); d: 1.6–3 (2)
- `in_fire_engine` Fire engine, middle. l: 3–5.6 (4.2); skin: colour (tomato); of: **ladder**/ambulance/police/bus
- `in_hose` Hose reel, wall. skin: colour (tomato)
- `in_hospital_bed` Hospital bed, back. skin: colour (one); who: nobody/**teddy**/robot
- `in_pole` Fire pole, middle. h: 1.8–5.5 (2.9); who: yes

**school**

- `in_blackboard` Blackboard, wall. w: 1–6 (2.6); h: 0.6–2.2 (1.1); of: sums/**dinosaur**/solar system/music/boat
- `in_globe` Globe, middle. r: 0.12–1.4 (0.3); floor: yes
- `in_school_desk` School desk, middle. skin: colour (wood); seat: colour (one); on: goods (drawing)

**Goods**

accordions, anchors, apples, balloons, balls, bars, batteries, bells, biscuits, blocks, boats, books, bottles, boxes,
bread, bricks, buns, burger, buttons, cake, cameras, candles, carrots, cars, chairs, cheese, chips, choc, clocks,
coins, crowns, cups, dice, dough, doughnuts, drones, drums, ducks, eggs, fish, flasks, flowers, gears, gems, gifts,
greens, guitars, gum, hats, headphones, hens, honey, horns, hourglasses, ice, jumpers, lamps, logs, magnets, matches,
medicine, melons, milk, noodles, nuts, paint, papers, parcels, pencils, phones, pizza, planes, planks, plants,
pumpkins, radios, records, robots, rockets, scopes, screens, shoes, soap, specs, spools, strawberries, suitcases,
sweets, teapots, teddies, tiles, tins, tools, toothpaste, tyres, umbrellas, vases, wheels, wool (and none).

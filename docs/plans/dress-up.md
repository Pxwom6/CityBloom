# Dressing up: buildings for the seasons and festivals

The second step of the skins (the first: `paints.md`). A player gives the whole city, or one district, something to put up:
**Winter lights, Spooky, Spring blossom, Summer fête or Harvest lanterns**, or **By the season**, which changes by itself
through the year. It goes on over any paint. Pictures: `docs/screenshots/dress-up/`.

**Shipping:** the command `setDress` travels in shared cities, so it needs protocol **11**, the number the paints and the
builder took. The three must ship together, as one version 11. The save version stays 35.

## What goes up

Along the roofs means along the eaves and gables, and a third of it along the ridges: a player looks down on the town, and
from there the eaves on a roof's far side can't be seen.

| Set | Along the roofs | At the door | In the yard | After dark |
| --- | --- | --- | --- | --- |
| Winter lights | Strings of bulbs, five colour mixes | A wreath; a small fir on the step | A snowman, or a fir | Bulbs shine in their own colours |
| Spooky | Paper ghosts and bats on the lowest string, bulbs above | A cobweb in the corner, pumpkins | A big pumpkin | Ghosts, bulbs and the pumpkins' grins |
| Spring blossom | A garland of flowers and leaves | A garland over it, tubs | A tub; boxes under the windows | Nothing |
| Summer fête | Bunting | Tubs of flowers, where there is no room in the yard | A parasol; a paddling pool with a duck | Nothing |
| Harvest lanterns | Paper lanterns | A bale of hay, a pumpkin | A bale with a pumpkin on it | The lanterns |

- **Homes, shops, offices and works** dress up. Services, landmarks, big projects, stations, war buildings and what players
  built don't, as with paints: a fire station is found by its look.
- **Empty, burning, burnt and unfinished buildings have nothing up.** Lights on a burnt house would be sad.
- **Friendly, never scary**: the ghosts smile and have pink cheeks, the bats smile, no skulls, no graves.
- **The lights are steady.** Twinkling would need a clock per bulb and would bother players who turned flashes down.
- **Neighbours differ**: the mix of colours, which strings, and what stands in the yard go by the design and its look. So
  everybody in a shared city sees the same.

## By the season

By the city's own calendar (`seasonDress` in `src/data/dress.ts`): December to February winter, March to May blossom, June to
August fête, September lanterns, October spooky, November lanterns. While a festival is held its own set is up: the blossom,
midsummer, harvest and lights festivals. The calendar is the same in every climate, as the game's months are, so an
island town has its lights in December too, without the snow.

## Where things hang (`src/render/dress/hooks.ts`)

Every place is read off the made building, on the page, the first time a dressed building of that design is drawn:

- **Lines**: edges between a face that looks up and one that looks out (eaves, gables, cornices, awnings), and between two
  slopes (ridges), chained corner to corner. Only the stretches with free air in front, at least 2.1 m up and on the lot.
  For each quarter metre it notes how far something may hang down before it meets anything, and an eave without room under
  most of it is no line. A ridge stops 45 cm short at both ends, since many run on into a taller part's wall.
- **Doors**: a patch of door a person could walk up to; how far its knocker stands out; the ground on either side.
- **Sills**: the foot of a window with a wall behind it and room for a box in front.
- **Yard**: ground with nothing on it and open sky over it, away from the door and the game's own tree.

*Why from the shape and not written into the 318 recipes:* nothing to download, nothing for whoever makes the next building
to remember, and a player's own building could be dressed the same way later. It takes about 3.5 ms a design (worst 12 ms, on
a busy Mac), once, and only in a dressed town.

**The test looks another way** (`tests/dress.test.ts`, `scripts/lib/dressCheck.ts`). The finder asks what stands over a
point; the test adds up how much of the building is seen all round from it. Every single thing on every zoned design, in
every set: it touches what it hangs on (10 cm at most) or stands on the ground, no corner is deeper in a wall than a nail
(7 cm), and nothing leaves the lot but over the pavement.

## How it is drawn

- Close up, what a look wears is a model of its own (`dressing` in `sets.ts`), appended after the building in the **same
  block's mesh**: no draw call more, no new vertex data, and the three small loops Safari needs are as they were. It is
  made when a block near the camera asks for it, and the 200 asked for last are kept.
- A bulb is two faces, a pennant one. A building wears at most `DRESS_MOST` (330) faces: a long string hangs its things
  further apart sooner than it has more of them.
- **From further off** (it comes up from 43 to 74 m on a small phone, from 94 to 162 m on a laptop at High, while the bulbs
  themselves are still there) it is no faces at all but eight numbers for each stretch of string and each thing in a yard: where it runs, its
  colours, how thick (`fromAfar`, `src/render/dress/afar.ts`). A block of 512 m of them is **one draw call**, one flat
  strip drawn over and over, whose shader puts the lights or the flags on it. It is never thinner than a pixel and three
  quarters, its lights go twice as far apart as they get too close to tell apart (one spacing fades into the next), after
  dark each has a soft halo, and by day, when nothing shines, a ribbon of the set's own colour joins them: snow white,
  purple, pink, cream, gold. It goes faint under the data maps. Nothing in it knows the time, so nothing can flash.
  *Why not faces:* the first version had dashes and strokes in the far and skyline blocks. At 230 m they were specks, a
  town with its lights up could hardly be told from one without, and they were a third of the memory.
- One model per design, look and set, for all paints; let go when nothing wears it.
- The painter that changes paints a block at a time changes these too (`paintwork.ts`).
- The code is a part of its own (`src/late/dress.ts`), fetched when a town that is dressed opens or somebody looks at the
  cards, and kept for offline play from then on, as the builder is. A dressed city waits for it on the loading screen.

## Where it is chosen

City panel, Paint, then **Dressing up** beside **Colours**; and the same in a district's *Paint it*. Cards show one home and
its garden in each set (a street of three was too small to see a bulb on), the ones that shine by night. *By the season* is that home with a quarter of the picture in each season. A press
tries it on, on this page alone; a second press or *Keep* makes it the city's; *Put it back*, Escape or leaving takes it
down. A tip tells of it once a town has 2,000 people.

*Why two halves and not one long list:* a colour and something to put up are chosen separately, and a phone held sideways
shows two cards at a time.

## What it costs

Measured on the MacBook on 25 December, the same build dressed against undressed, with other work on the Mac (so the
times are rough; the memory isn't). *Before* is the version with faces from afar as well:

| City and set | On the graphics chip, before | Now | Arrays now | Heap now |
| --- | --- | --- | --- | --- |
| Town20k at a phone's quality, winter | 121.4 → 127.3 MB (+4.9 %) | 125.9 MB (+3.7 %) | +1.9 % | +1.5 MB |
| Town20k at a phone's quality, fête | +4.0 % | +3.2 % | +3.1 % | +1.5 MB |
| Town20k at High, winter | 143.9 → 151.3 MB (+5.1 %) | 149.5 MB (+3.9 %) | +4.0 % | +1.7 MB |
| Town20k at High, spooky | +4.6 % | +3.8 % | +4.0 % | +1.7 MB |
| Town20k at High, blossom | +4.5 % | +3.8 % | +4.2 % | +1.7 MB |
| Town20k at High, fête | +4.3 % | +3.4 % | +3.4 % | +1.7 MB |
| Town20k at High, lanterns | +4.2 % | +3.4 % | +3.7 % | +1.7 MB |
| The 100k city at High, winter | 331.4 → 340.9 MB (+2.9 %) | 338.1 MB (+2.0 %) | +2.2 % | +2.7 MB |

- *An earlier table here was wrong* (59.1 → 63.1 MB, +6.8 %): the test API counted the chip's memory by arrays the page
  had already let go of. It counts what was uploaded now (`memoryBreakdown`).
- Nearly all of what is left is the faces close up (110 to 180 a building). From afar a building is 6 to 9 records of 32
  bytes, 180 to 290 in all, less than three and a half faces.
- Draw calls: one more for each 512 m block on show, 6 for the whole of Town20k and for the 100k city.
- Time to draw, uncapped, winter against nothing, eight turns each: a phone's picture of Town20k 3.2–3.5 → 3.5–4.1 ms
  (overview) and 5.4 → 5.5 ms (city) at night, taken just before the ribbons were added. A laptop at High, three turns each: 27 → 28 and 64 → 67 ms with the Mac busy. The
  100k city's night view gave 42 → 51 ms once and its day view 50 → 50, which is more noise than answer: worth another
  look on an idle Mac.
- Steady: a still town dressed changes no more from one picture to the next than undressed, and zooming slowly from 90 to
  700 m has no step in its brightness that the undressed town hasn't.
- Opening a dressed city takes 0.1 to 0.4 s longer.
- Putting it up on a phone (the processor slowed to a quarter) takes 1 to 2 s, block by block from the middle of the view.
  The worst frames are 50 ms in winter, 33 ms in blossom.
- **Undressed: as good as nothing.** The first download stays 2.2 MB (half a kilobyte more of it), and nothing else is
  fetched. The part itself is 18 kB, packed.

## Where it is kept

- `SimState.dress` and `District.dress`, neither there until used, and gone again when taken back. A district has no key (it
  does as the city does), `'none'`, a set or `'season'`.
- Something this version doesn't know is dropped on load, and that place is undressed.
- Permission `policies`, free, undone like other work, refused in weekly challenges before week 56: all as for paints.
- Nothing in the rules reads it. A dressed town and its twin grow to the same hash.

## What comes next

- **Services and landmarks** could wear one thing each (a wreath on the fire station), never strings: they are found by
  their look.
- **Players' own buildings**: the places can be found on them as they are; it wants a switch on the building, not a city's
  choice.
- **A festival's own set**: a midsummer or lights festival already brings its season's set; a duck festival could bring
  its own.
- **Bulbs that twinkle slowly**, for players who like it: one more uniform and no more geometry.

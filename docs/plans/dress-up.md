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

- What a look wears is a model of its own (`dressing` in `sets.ts`), appended after the building in the **same block's
  mesh**: no draw call more, no new vertex data, and the three small loops Safari needs are as they were.
- Three versions: everything close up; from afar a dash of colour every few steps along the strings, and a simple shape
  (two to four faces) for what stands in the yard; two strokes of light on the skyline, and nothing there for the sets
  that don't shine. *Why dashes:* the first try had dots, one face each. From 230 m, where a phone's player mostly looks from, a town with its winter lights up looked like one without. Dashes
  have two faces, so the test's limits went from 26 to 40 faces from afar and from 3 to 4 on the skyline.
- A bulb is two faces, a pennant one. A building wears at most `DRESS_MOST` (330) faces: a long string hangs its things
  further apart sooner than it has more of them.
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

Measured on the MacBook on 25 December, the same build dressed against undressed, one after the other, with other work on
the Mac (so the times are rough; the memory isn't):

| City and set | On the graphics chip | Arrays | Heap | A frame's work |
| --- | --- | --- | --- | --- |
| Town20k, winter | 59.1 → 63.1 MB (+6.8 %) | +5.6 % | +1.8 MB | 1.7 → 1.7 ms |
| Town20k, spooky | +6.1 % | +5.2 % | +1.8 MB | 1.7 → 1.3 ms |
| Town20k, blossom | +6.6 % | +5.6 % | +1.7 MB | 1.7 → 1.6 ms |
| Town20k, fête | +5.6 % | +4.6 % | +1.8 MB | 1.7 → 1.9 ms |
| Town20k, lanterns | +5.6 % | +4.8 % | +1.8 MB | 1.7 → 2.2 ms |
| Town20k at a phone's quality, winter | 58.6 → 62.1 MB (+6.0 %) | +3.8 % | +1.8 MB | 0.9 → 1.0 ms |
| The 100k city, winter | 113.4 → 118.3 MB (+4.3 %) | +4.4 % | +3.2 MB | 1.5 → 1.6 ms |

- A frame's work goes up and down by as much between two runs of the same thing, so no difference shows.
- Memory is a little over the few per cent hoped for. The near version holds it: about 190 faces a building in winter
  beside the 1,230 of the building itself. Fewer would be seen: the strings are what makes it.
- Opening a dressed city takes 0.1 to 0.7 s longer.
- Putting it up on a phone (the processor slowed to a quarter) takes 1 to 2 s, block by block from the middle of the view.
  The worst frames are 50 ms in winter, 33 ms in blossom.
- **Undressed: as good as nothing.** The first download stays 2.2 MB (half a kilobyte more of it), and nothing else is
  fetched. The part itself is 13 kB.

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

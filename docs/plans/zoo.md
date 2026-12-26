# The zoo

A zoo the player lays out: a gate on a road, then enclosures set side by side behind and beside it, a keeper's house and
snack stalls. Friendly, green and well looked after. Part of the update after City Life; branch `zoo`.

## What a player does

1. Parks → **Zoo** (on a phone, Build → Zoo). The gate goes beside a road, as any building does.
2. Pick an animal. The enclosure snaps to the nearest free place beside the zoo, wherever it is tapped, so there is
   nothing to line up. By touch the place is offered at once: pick, "Build it", pick the next.
3. Press an enclosure: who lives there, the star's name (chosen from a list), how many come to see them, what is missing.

Every piece has a paved rim of its own, 2 m wide, inside its 32 × 32 m. Two side by side make a path 4 m wide, so a zoo has
its paths without anybody laying one, visitors have somewhere to walk, and so will a player who walks about in it later.

## The pieces

| Piece | Site | Opens at | What it does |
| --- | --- | --- | --- |
| Zoo gate | 32 × 16 | 2,000 | One a city. The zoo is what joins on to it. Has one keeper of its own: two enclosures. |
| Twelve enclosures | 32 × 32 | 2,000 to 20,000 | One kind each. All one size, so another kind can move in. |
| Keeper's house | 16 × 16 | 2,000 | Looks after four enclosures. |
| Snack stall | 16 × 16 | 2,000 | Visitors stay longer and spend more; one for four enclosures. |

Elephants, giraffes, penguins, lions, monkeys, flamingos, turtles, a panda, red kangaroos, an echidna; and two more a teenager
in Australia would miss: koalas and capybaras (in a hot bath, with an orange on somebody's head).

## Rules, and why

- **Each kind of animal is a building of its own** (`zoo_lion`), not one enclosure with a setting. Price, unlock, model, picture,
  undo, the move tool and a shared city's checks then need nothing new.
- **A piece needs no road.** It must touch the zoo (`joins`, `src/sim/world/zooPlan.ts`). What is no longer joined to the gate
  stays as it is, closed to visitors, and says so.
- **Nothing sad can happen.** Too few keepers, a power cut in the budget or no gate: an enclosure has a quiet day, with
  nobody at the fence. The animals are always fed. After a storm or a quake they are "indoors with their keeper" until the
  repairs are done. Taken away, they "move to a friend's zoo".
- **Names come from a list** (`ZOO_NAMES`): nobody can write anything another player reads.
- **More kinds beat more of the same**: each new kind makes the whole zoo draw better; a second pen of one kind counts a quarter.
- **Weekly challenges are played without it** (as City Life's buildings before week 56), so no recorded run or score moves.

## The sums

A piece must be joined to the gate, and an enclosure must have a keeper, to be open (`zooLook`, `src/sim/systems/zoo.ts`,
worked out once a game hour).

- What the zoo has to show: the sum of `draw` over its kinds (a second enclosure of a kind counts a quarter), times
  1 + 5 % for each kind beyond the first (55 % at most).
- Who could come: 160 from outside and 7 % of the residents a day. Visitors on a fine day are
  `reach × draw / (reach + draw)`: a grand zoo in a village fills no faster than a small one, and the other way round.
- Rain keeps a quarter to a half of them away, a storm most. Snack stalls (one for four enclosures) bring a tenth more.
- Each pays $4, and $2 at a stall if there are stalls enough. Three in five are from out of town, and count among the city's
  visitors (`tourism`), so shops and hotels feel them.
- Homes within 620 m of the gate are happier for it: 7 points at the gate with six kinds, fading with the walk.

## The models

Fifteen recipes (`src/models/recipes/zoo*.ts`) from a shelf of new pieces (`src/models/kit/shelves/zoo.ts`: fences, rocks,
igloos, a giant ball of wool, climbing frames, gum trees with seats…), all of them in the builder for players too. What every
enclosure has alike (path, fence, board with a paw, lanterns, a bench) is `plot()` in `src/models/zooPlot.ts`. Budgets are in
`docs/models/PROMPTS-6.md`; they use a third to a half of them.

## The animals

`src/render/zooAnimals.ts` models them in code (420 to 1,360 triangles close up, about half that further off);
`src/render/zooHerd.ts` draws every animal of a kind in one call and moves legs, heads, ears, tails and trunks on the graphics
card. `src/render/zooPens.ts` says where they walk, sit and sleep in each enclosure, and `tests/zooPens.test.ts` holds that to
the recipes: nothing stands in a way, every seat has something under it. `src/render/zoo.ts` plays the day: a stroll, a stop,
a drink, penguins in a queue up the steps and down the slide, a lion in a cardboard box, everybody asleep by nine with a z or two
over them; and the visitors on the paths while it is open.

- They come with a part of the game of their own (`src/late/zoo.ts`), fetched once a city has a piece of a zoo.
- Beyond half the distance they are drawn to, they stand still; beyond it they aren't drawn; close up they cast a shadow
  (not on a phone or Low).
- What they do is the page's own: two friends in one city see the same animals, not the same hop.

## Decided on the way

- One zoo a city (`unique` gate): one place to be proud of, and one set of sums.
- 24 enclosures at most: past that another adds only work for the graphics card.
- The gate can't be moved while pieces are joined to it: the whole zoo would have to follow. Undo and bulldozing work.
- Every piece is levelled to the gate's height, so paths meet; that is why a zoo on a steep hill is refused as too steep.
- Zoo pieces are never a target in a battle, nor hit by a stray one: nobody and nothing in a zoo is ever hurt.
- No zoo in a scenario or a weekly challenge being played: their goals and boards were made without it. The button isn't
  shown there.
- An animal picked before there is a gate puts the gate in hand and says so, rather than being greyed out.
- By touch the place is offered as soon as an animal is picked, and the map moves to it if it is off the screen.
- A swap costs what the new animals do less what the old ones would refund; undo gives the old ones back, name and all.
- In a shared city, whoever may only build can add pieces and name stars; changing who lives in an enclosure somebody else built
  needs the right to bulldoze.
- A page of its own in the sticker book, with five on it (the other pages are full at six): the first visitors, three
  kinds, a star given a name, 500 visitors a day, and all twelve kinds, gold-edged.
- An enclosure takes no model of a player's own: its animals walk round what is in it. The gate, the keeper's house and the
  stall do. "Make it mine" on an enclosure opens a copy in the builder, as a landmark.
- The gate says ZOO on both sides: half of all gates are first seen from inside, because the camera looks north.
- New buildings with no model before them may have on the skyline what one their size had (`FIRST_OF_THEIR_KIND` in
  `scripts/lib/designPipeline.ts`).

## Numbers (25 December, with everything of 3c3dc3f1 in it)

**Balance**, four months in a town of 21,000 (`scripts/dev/zoo.ts Saves/Town20k.citybloom 4`), a month against the same town
left alone:

| Built | Price | Money a month | Zoo's visitors a day | Mood, points | Pays back |
| --- | --- | --- | --- | --- | --- |
| Zoo, 3 kinds | $41,000 | +$1,401 | 238 | +1.2 | 2.4 years |
| Zoo, 6 kinds | $77,000 | +$2,182 | 491 | +1.0 | 2.9 years |
| Zoo, 12 kinds | $166,000 | +$3,289 | 863 | +0.9 | 4.2 years |
| Zoo, 6 kinds, no keeper or snacks | $65,000 | +$194 | 165 | +1.7 | 28 years |
| 14 large parks, what 12 kinds cost | $166,000 | +$1,500 | | +8.3 | |
| Stadium | $1,600,000 | +$15,192 | | −1.3 | 8.8 years |

So: a zoo pays a little and is there to be looked at, parks are the better buy for mood, a stadium for money. In a town of
1,300 three kinds bring $238 a month, six break even, and twelve lose $1,484: a small town wants a small zoo.

**A zoo of 24 in the city of 100,000**: 1,761 visitors a day. Its hour in the sim takes 0.16 to 0.23 ms. A tick was 1.19 ms with
it and 1.38 without on the iMac when that was half busy, 10.8 and 10.5 ms when it was swamped: no difference that can be told
from the noise. Drawing it, on a MacBook that was doing other things too: the whole zoo in view took 10.35 ms a frame at High
against 10.13 with the animals and visitors hidden (phone quality: 2.23 against 2.10), and one enclosure close up made no
difference. That is 11 to 14 draws and 16,000 to 37,000 triangles for up to 91 animals and 70 visitors.

**Download**, gzipped: 21 KB more before the menu (1,558 to 1,579) and 6 KB more behind the city. 9 KB of it are the new kit
pieces, which the design worker and the workshop both carry, 4 the rules in the sim, 3 the fifteen recipes, 2 the placing.
The animals, the visitors and the enclosure's card are late parts.

## Tools

- `npx tsx scripts/dev/zoo.ts <save> [months]`: the table above. `npx tsx scripts/dev/zoobench.ts city.gz [days] [rounds]`: the sim's time.
- `npx tsx scripts/dev/zootown.ts <out.citybloom> [--in save] [--pens n]`: a town with a zoo laid out in it.
- `npx vite build --mode test --outDir dist-zoo`, then `node scripts/dev/zooshot.mjs <save> <out>`: pictures (`ONLY=gate,above,row,card,
  swap,night,<animal>,cost`, `DEVICE=iphone-landscape`, `QUALITY`, `HOUR`, `BARE=1`). `cost` times frames with the zoo's show and without.

## The weakest things

- Down in the street the lion, elephant, monkeys, penguins, panda, koala and flamingos call out (`CALLS` in
  `src/street/ear.ts`); the other five say nothing, and from up over the city none does.
- Every piece is level with the gate, so a zoo on a hillside is refused; the player has to level the ground first.
- What the animals do is each page's own: "look, he's on the slide" isn't true on a friend's phone.

# Something under the hill

Between 2,000 and 5,000 residents a town makes money and finds nothing new to do with it (`first-ride.md`, the end). One
morning a spade goes *clonk*. There is a flag on the map, and something is down there. Digging it up wants money in five
bites, shows a bit more after each, can be done by hand with a thumb, and ends in a hall with whatever it was in it.
Branch `the-dig`; for the update after `next-update-3`. Why each thing is as it is stands in *slanted* letters.

## What a player does

1. **Clonk.** At 2,000 residents: "Clonk! Something is down there, near Otter Street. It isn't a pipe." A flag stands there.
2. **Dig?** The flag's card: what it costs ($5,000), "Dig" and nothing to say no to. *A flag that is left alone just stands
   there; it never asks twice.*
3. **A month of digging**, and piece by piece it comes out of the earth, to be seen from the map. The paper says what it is,
   and is wrong. Then the diggers sit on the edge with their sandwiches, and wait for the next bite of money.
4. **Or go down and do it yourself.** "Go down and brush" on the card, or walk down the ramp: rub a piece with a thumb and
   the earth falls off it. A month of digging is a minute's brushing, and it is more fun with a friend.
   Whoever has the last piece of a hole out finds "Dig on $8,000" beside "Get up": the floor goes down under them, and they stand before the next
   piece. *Going up, finding the pit, its card and its button, and coming down again were four taps a hole, three times over.* The notice, and
   "Show me", open the flag's card; whoever comes up out of the pit finds the pit's card open.
5. **After the fourth bite it is all there.** The fifth builds a hall over it, with a door like every other, and people come.

## The five states

| | Costs | What is seen from the map | Time |
| --- | --- | --- | --- |
| the flag | nothing | a flag on a cane, a spade beside it | as long as they like |
| 1 the first hole | $5,000 | a small square hole, a heap, a bucket; the tip of something | a month (3 minutes at 1×) |
| 2 wider | $8,000 | twice the hole, a ramp, strings on pegs; several tips, in a row | a month |
| 3 deeper | $12,000 | a pit with a step all round, a tent, planks; enough to be quite wrong about it | a month |
| 4 all of it | $15,000 | the whole plot, and the whole of it | a month |
| 5 the hall | $20,000 | a scaffold for a month, then a building like no other in town | a month |

$60,000 in all, in about a quarter of an hour of play. *The towns measured for `first-ride.md` had $110,000 to $330,000 lying
idle by 3,000 to 4,300 residents, and none missed $5,000 at 2,000.* Each bite is paid when the last is done and the
player says so; nothing is ever taken by itself.

## Where the flag stands

A plot of 48 × 40 m beside a road that reaches the highway, dry (5 m above the water, or the pit would be a pond), fairly
level, with nothing on it, 80 to 600 m from the middle of the town. Of all such places the city's seed picks one, always the
same one as long as it is free. The first of these that a city has:

1. **Free land by a road**, zoned for nothing. *Ground nobody has asked for: the edge of town, in sight.*
2. **An empty lot that is zoned.** The card says so ("You zoned this lot, and it is empty. A hole here takes its place."), and the zone gives way when the
   first hole is dug, as under any building. *Somebody who zones everything at once would never have had a flag; and an empty lot is
   waiting for somebody anyway.*
3. **A field behind the houses**, up to five plots deep, with a trodden path from the road to it, through nobody's kitchen if that can be.
   *A city built up to the last lot still has an edge. The path is there because a hall wants visitors, and visitors want a road.*

Then the same three again, further out and on steeper ground. **Never under a house, a park or a road: nothing is pulled down for
it.** Fourteen saved cities were tried (`scripts/dev/digspots.ts`): five have free land by a road, nine have their flag on an empty lot, and with every
lot zoned all fourteen have it on one. Looking for it takes the city 1 to 28 ms (23 with 100,000 residents), once a day. Only an island built up
to the shore has none.

**Nothing is in its way, and it is in nobody's.** The flag is a word, not a building: it takes no ground. Whoever zones,
builds or lays a road there does so, unasked, and the flag is somewhere else next morning ("It goes on further than we
thought.").

| | |
| --- | --- |
| **A road or a zone across the pit** | Refused or asked about like any building in the way. |
| **Bulldozed** | It asks first. The hole is filled in, no money comes back ("Nobody buys a hole"), and what is down there stays down there: the flag is up again at once, and digging begins from the start. |
| **Undo** | Takes back the digging and the money, as long as nothing has come out of the ground since (a minute and a half at 1×, less as it goes on). After that: "That building has changed since." |
| **Moved** | "You can't move a hole. We tried." The hall can be moved, like any building. |
| **Rain, a flood, a quake** | It waits until it is dry and mended. |
| **No money** | It waits. It costs nothing to keep. |

## What is down there

One thing a city, chosen by its seed: *friends' cities have different ones, and one goes to look*. Nobody is told what it is
before the fourth state, and every guess in the paper is wrong.

**1. The gnomes** (first to be made). An army of them, forty, in ranks, life-size for a garden gnome's idea of himself:
the size of a person. Made of clay, a different hat, beard and hobby each, and one of them faces the wrong way.
- *What comes out:* the tip of something red; a row of red tips; noses and beards; the army, with a general twice as tall.
- *The paper:* "Giant carrot found under the hill" · "It is a whole field of carrots" · "The carrots have beards" · "It was
  never carrots, says this paper, which never said it was".
- *The joke that does something:* **they only move when nobody is looking.** Turn your back on them down in the pit and they
  have turned to look at you; walk off and there is one a step behind you, quite still. Two friends back to back can hold them.
- *The hall:* a gnome's own head as big as a house: his hat is the roof, one goes in through his beard, and his eyes light up at
  night. A guard of honour along the path, and the paper's carrot on a plinth. *Inside:* forty in ranks and a switch for the light.
  Put it out: forty pairs of eyes. A click, and it is on again: four of them are right behind you, one stands on another's hat, one
  lies down, and the rest have turned to look. Another click, and nobody has moved. *For two:* a rope either side of the general.
  One lifts his hat a hand's breadth, and something looks out; two lift it right off, and there is another general in there.
  *(One picture that everybody in the room sees at the same moment, and it ends as it began: so it needs no state.)*

**2. The digger** (made). The bones of a very large dinosaur, who was digging.
- *What comes out:* its hips, as big as a bath and as good to sit in; eight ribs a side, like a boat; a long tail with a bow on it; and then an
  arm with a brush in its hand, and a hard hat with the lamp on. It had found a smaller dinosaur, who had found a smaller one, who had found a
  snail. The snail is still going, and is not to be helped.
- *The paper:* "Bath found" · "Bath is a boat" · "Boat had a tail" · "Somebody was here first".
- *With a thumb:* **knock.** The crust is baked on. Each tap has a chip off it, and every chip is a note, from low on the left to high on the
  right; the last one plays them all back as a chord run up. A drag doesn't do it: it is a different thing to do than rubbing.
- *Afterwards, and for two:* "Play" stands one over the ribs, a xylophone of eight. One of them has always been a bit flat. As long as there is
  music **the three of them work to it**, a stroke a note; when two play within a few seconds of each other it is a duet, and they hop.
- *The hall:* a hard hat as big as a roof with its lamp over the door, the way in through some ribs, the tail out at the side with its bow.
  *Many of its pieces are two lumps side by side*, so the view stands between them and as far off as it takes to have every bit where a thumb gets to, and
  held upright it looks more along them; the last two bits fall by themselves. (Held upright a third of the tail's bits were outside the picture, and the
  hole could not be finished by hand: found by playing it with a finger from end to end.)
  *Inside:* the big one brushes the small one, who brushes the smaller one, who brushes whoever stands on the spot. *For two:* one turns the
  handle and one is on the spot: a whole one has been found, with shoes on, and gets a rope, an arch and a label.

**3. The teapot** (made). A giant's, blue and white, three floors high, and still warm. So whose is it, and when are they back?
- *What comes out:* a warm trunk with a gold ring round it, a lump of sugar, and in it a spoon as tall as a lamp post; one large ear, a biscuit
  with a bite out of it, a teabag, a rubber duck; something round that has landed and won't lie down, a cup with room for five, its saucer, a
  brush for a very itchy back; and then a jug that is a cow, a shower cap (size: mole), and nothing but pot. When the last of the steam is let
  go **it comes up on its own steam**, one hop after another, and its lid flies once round it like what it was taken for, and sits down on top.
- *The picture on it* is of the player's own town: twenty places of it painted on in blue, houses, works and towers as it has them, and a
  tree now and then. A dig in another town has another pot.
- *The paper:* "Elephant's trunk found" · "Elephant has one large ear" · "Elephant is a flying saucer" · "Milk?"
- *With a thumb:* **hold it in, and let go.** The heaps steam. A thumb on a hole and the lump swells, hums and begins to whistle; let go, and it
  flies. Too soon and it says pff. At the very last moment two go at once. Whoever can't let go at all has it go off under the thumb. A friend
  by the same heap holds another hole shut, and it fills nearly twice as fast.
- *Afterwards, and for two:* the lid has two ropes, six steps apart. One opens a chink ("Occupied!"); two, or one with quick legs, lift it right
  off, and whoever helped has a look in over the rim: four moles are having a bath, and splash whoever let the draught in. Pull at the spout and it bows and pours, a bit more into the cup each
  time; one gets into that cup by way of the biscuit, and is tea. When it is full somebody very big drinks it. "Bit weak."
- *The hall:* the pot in a cosy, knitted by all the grandmothers in town, its spout pouring into a cup, with a queue of cups to the door.
  *Inside* the cosy the walls are knitted. There is a loose thread, and a whole stripe of the wall comes off with it; under it is the pot. A machine
  that dunks a biscuit and has half of it left; a small teapot that is taken; a portrait of the owner as far as the knees, which goes on
  upstairs. *For two:* one has the tap, and one holds the cup straight. "Say when." "When!" And a straw comes down that isn't theirs.

**4. The 8:14** (made). A tram from 1911, polished, with the driver's lunch in it.
- *What comes out:* two lamps, one of them on; a roof with a row of windows; seats and a bell with a note on it; all of it, with a bite out of
  the sandwich, at a stop whose clock says 8:13.
- *The paper:* "Lamp post is taller than thought" · "Greenhouse found" · "Greenhouse has a bell" · "8:14 is running late".
- *With a thumb:* **wind.** A rope is on it, and a winch stands in the lower half of the picture: round and round, either way, three times for a
  piece, and the wheel clicks as it goes. In the last hole it is the tram itself that comes up, one corner at a time, and leans.
- *Afterwards, and for two:* ring for it to stop (it has); have a bite of the driver's sandwich (it is never finished); push at either end. One
  rocks it a little. Two in turn have it rocking, and out of the back fall umbrellas, one after another, and lie about.
- *The hall:* the tram as big as a house, at its stop. *Inside:* pull the cord and the street goes past the windows, painted on a cloth that two
  mice in caps wind. There is a sandwich with somebody in it, and every umbrella anybody ever left. *For two:* one rings and one drives, and the
  board, which has said 8:13 since 1911, says 8:14.

**5. The ship** (made). A pirate ship, a long way from the sea. They were on holiday, and they turned left at the island.
- *What comes out:* a pole with a barrel and a smiling flag; a washing line with socks that don't match and the captain's bloomers; a wheel, a bell,
  a cannon, a deck chair and a blow-up flamingo; and then an anchor, a parasol, a beach ball, a plank and a rudder that is stuck on left. When
  nothing holds her any more **she comes up like a cork**: she shakes, the earth flies, her masts shoot out one after another, her sails fall
  open, and the parrot asks whether they are there yet. Whoever stands on her comes up with her.
- *The paper:* "Very old tree found" · "Tree has socks" · "Tree could be steered" · "Ship turned left at the island".
- *With a thumb:* **haul.** A rope is tied to it. Pull down, and again, hand over hand; it creaks, comes a bit with every pull, slips back a
  little if nobody holds on, and lets go with a plop. A friend by the same heap has a hand on the rope, and it comes nearly twice as fast.
- *Afterwards, and for two:* one walks up the plank. The cannon fires **one sock at a time**: at the nearest friend, who then wears it, up to three
  one on another, or into the washing basket. The wheel turns left. The parrot has a list.
- *The hall:* the ship on the lawn, her bow in the air, before a sea sawn out of board that rocks; palms, parasols, an anchor and her washing,
  and lamps on a string from mast to mast at night.
  *Inside:* turn her wheel, and **the whole room leans**: the soup slides down the table, a barrel rolls past the windows, the oranges
  after it, and the lanterns hang straight down all the while. A sock cannon that always hits the flamingo; a map that is only the other way up;
  a mole in goggles at the porthole. *For two:* the captain's chest has two keys, too far apart for one; in it are a bucket, a spade and a
  map to exactly here.

*Nothing of it was ever alive or is sad: bones that were at work, clay, china, a tram, socks.* A sixth can be added later without touching
a city that has begun.

## Down in the pit

One walks in by the ramp, or is set down at the edge of it from the card. The pit is really there: the lawn is cut out where it is, and
its steps, planks and pieces are walked on and round like any building.

**With a thumb, alone.** By a piece with earth on it the button says what one does to this find: "Brush", "Knock", "Wind", "Haul", "Hold". The view leans in over
it, the stick is gone, and the whole picture is the finger's. Three to eight seconds a piece, five pieces or so in a state. A gleam, a *pling*,
a word about what it is; "Next" goes to the next one, "Get up" stands up again. By mouse the same, by keys Space held.
*Each find has a movement of its own (rub, tap, round and round, pull down, hold and let go), so that a friend's city is worth going down in. A button to
hold down was the other idea, and no fun after two: what makes the teapot's worth holding is the moment one lets go.*

**With friends.** Whatever one brushes free is free for all of them at that moment; each takes another piece, and a state goes twice as fast.
The largest piece of each find has two sides, a brush for each; alone one does one side after the other. And then each find has its own thing for
two, above.

**It is the city's work, not a picture of it.** A piece brushed free is a command (`digBrush`) like any other: it goes to the room, is in
everybody's city, in the save, and there for whoever joins later. So there is no new message in the street, and `STREET_PROTOCOL` stays 13.
The diggers clear the pieces too, from the last one on, until the month is over (whoever comes down begins with the first, so nobody is in
anybody's way); brushing only gets there first, and costs and earns nothing.
*Whoever never goes down misses no money and no piece.*

## The hall, and what the city gets

The hall stands on the pit's own plot, in the find's own shape, with its room behind its door (`docs/plans/inside.md`): each find's joke is
the thing in that room that answers a tap, and has a half for each of two.

- **Visitors:** 500 a day, as the clock tower, which costs $30,000 and comes at 10,000 residents; upkeep $200 a month, land worth a little
  more round about. *Worth having, and no business: it is there to be shown.*
- **The front page** when each state is done, and when it opens; an entry in the city's history.
- **A picture to send:** the paper's own, and photo mode from the edge of the pit.
- Not yet: a sticker for each kind of find, for having seen it, in a friend's city as well. *It would be the reason to visit; the book's
  pages are full, so it wants a page of its own, once there are five.*

## Rules of the city

| | |
| --- | --- |
| **State** | None until somebody digs. The flag is worked out from the city as it is (`digSpot`), when the page asks, never in a tick. The pit is a civic building (`dig`, later `dighall`) with `Civic.dig`: which find, the state, which pieces are free, the hour the next one comes. *So a city that doesn't dig hashes, saves and plays to the bit as before, whatever its size, and no golden moves.* |
| **Dice** | The find and the place come from the seed and a word (`Rng.fromSeed`), and draw on nobody else's. |
| **Commands** | `placeBuilding` with `dig` (one a city, from 2,000 residents), `digOn` (pay for the next state), `digBrush` (a piece is free). The first two want the right to begin projects in a shared city; the third is for everybody in it. |
| **Save** | Version 36: an older game would meet a building it has never heard of, and says "newer version" instead. The migration adds nothing: a city without a dig has none. `Civic.dig` is checked on loading, and a pit without a sound one is a pit in its first state. The challenges' runs are hashed as at 33, whatever the save's version. |
| **Protocol** | 17: two commands and two buildings an older page doesn't know. |
| **Challenges, matches, scenarios** | None in any of them while they are played, in any week, as with the theme park: their goals and boards were made without. A match's city kept, and a scenario's played on, are cities like any other. |
| **Sandbox** | The flag comes, and digging is free. |
| **The map editor** | Nothing down there. |
| **War** | A raid can hit it as any building. The atom bomb too. The clay ones don't mind. |

## How it is drawn

- **The hole.** The lawn's triangles are cut along the pit's edge (`TerrainRenderer`), only in the cells it crosses and only while there is a pit.
  *Tried on paper: lowering the ground gives a bowl with 8 m corners, not a dig; cutting it in the shader costs every phone a little on every
  frame in every city.* `DrawnGround` knows the hole, so whoever walks, and whatever is laid on the ground, goes down in it.
- **The pit** is made in code for each state: steps, ramp, planks, strings, a tent, the heap. It is the building's model, so the map, the
  shadows, a walker's feet and walls have it for nothing. The tram has a shorter one from the third hole on (`longPit` in `pit.ts`): as long as
  the others, and only as far toward the road as anybody needs who walks round it. On the lawn before it stand, in turn, those who have read of a
  greenhouse, with their tomato plants, and then the queue for the 8:14. *In the pit they all have it lay at the back wall of a brown square;
  turned a little it lay there turned.*
- **The find** is a list of pieces, each with its place, its state and its earth (`src/data/dig.ts` says how many, `src/render/dig/` how
  they look). The same pieces from the map and from down there; the earth on them is one mesh more, and falls off piece by piece.
- **A late part** (`src/late/dig.ts`), fetched by a city with a flag or a pit. Nothing in the first download.
- **The flag** grows with the distance and turns to whoever looks, so it is seen from as high as one plays. *At its own size it was a red dot.*
- **A tap means what it is on.** Right on the flag's pole or cloth it is the flag's, unless a house stands before it; beside it, by 40 px for
  a finger and 20 for a mouse, only bare ground is. A pit and its hall are pointed at by what stands on each bit of their lot (`tops.ts`), not by
  a box over their whole lawn. *A finger squarely on the factory next to a flag opened the flag, every time.*
- **After dark** there are lamps on the corners, as on any building site, and their light is on the floor, on the walls, on whatever has come out
  and on whoever is down there, friends as well (`lamplight.ts`: one more mesh that is only there at night, and no light of three.js's, which every
  surface in the city would have to reckon with).
- **The first hole is a place of work**: a cart with planks and a lantern, a watchman's striped hut with a kettle on, the next hole chalked out on the
  grass, and two or three people who look in, one with a sandwich. *A square hole alone said nothing from the map.*
- **The scaffold** in the fifth state is the hat's bones, with the first red cloth on it. *Planks alone said "building site"; this says "what?".*

**What a find is made of**, so that another can be added without touching the rest:

| | |
| --- | --- |
| `src/data/digs/<find>.ts` | its words: the five states, the pieces, the paper, what the button says |
| `src/data/dig.ts` | one line: how many pieces a state has, what they weigh in time, its hall, `drawn` |
| `src/render/dig/<find>.ts` | a `FindKind`: what is seen of it in each state, its earth, its solids (`FindShow`), and what the scaffold hides |
| `src/street/dig/<find>.ts` | a `FindDoing`: the lens one frees a piece with (`Bent`), and what there is to do afterwards (`FindPlay`) |
| `src/models/recipes/dig<find>.ts`, `inside/town/dig<find>.ts` | the hall and its room; pieces of its own in `kit/shelves/dig<Find>.ts` |
| `finds.ts` in `render/dig` and `street/dig`, `digs/all.ts` | a line each |

**What it costs a phone** (its own quality, against the same view with the gnomes taken away, 27 December 2026):

| | Draw calls | Triangles |
| --- | --- | --- |
| from the map, near (60 m), all out | 2 | 5,600 |
| the same with the earth still on them | 2 | 7,200 |
| middle distance and far (90 to 420 m), all out | 1 | 2,050 |
| the same with the earth still on them | 2 | 3,600 |
| on foot among them | 8 to 10 | 6,700 to 8,900 (10,600 in the middle of them with all the earth still on) |

The same for the other two, in the last hole:

| | Draw calls | Triangles |
| --- | --- | --- |
| the 8:14 from the map, near (60 m) | 4 to 5 | 5,500 to 6,000 |
| the same from 130 m and more | 2 to 3 | 1,600 to 1,900 |
| on foot beside it | 4 | 6,000 |
| the digger from the map, near or far | 1 to 2 | 3,600 to 3,800 |
| on foot under its nose, and by its ribs | 2 to 9 | 6,900 to 10,100 |

The whole picture is 730,000 to 870,000 triangles in 67 to 117 calls, so the army is about one part in a hundred. On foot the two nearest have every
button, the next six what a computer draws of the crowd, and the rest what the map has; on a phone the gnomes cast no shadows.

The ship, against the same pit without her: one call and 440 to 3,540 triangles more from 90 m, by state, 3,130 all out (1,480 from 200 m); on foot
two calls and 3,770. Her hall is 6,997 triangles near (of 7,000), 3,780 from further off and 820 on the skyline; her room 22,300.

The teapot, against the same pit without it: two calls and 5,900 triangles more from 60 and 90 m with all of it out (6,900 with the earth on), one call and
3,000 from 200 m on; on foot two calls and 6,400. The twenty sights painted on it are no mesh of their own. Its hall is 6,300 triangles near; its room 24,200.

## The order

1. The rules, with their tests: place, commands, states, save 36, protocol 17.
2. The gnomes from end to end: flag, four states, brush, hall, room. **Then pictures, before anything else is made.**
3. The paper, the notices, by phone both ways up and by mouse; two friends.
4. The other four: the tram, the digger, the ship and the teapot. All five are made.

## In a shared city

`digOn` and `digBrush` are commands like any other (protocol 17). What somebody's hands do down there afterwards, a rib, a pull at the tram, goes
in the street's word as `g`: how often in all, and which parts the last four times (`cleanHands` in `relay/street.ts`; 63 parts at most, whole
numbers, and nothing at all from somebody behind a door, in a train or in a friend's car). *It has a letter of its own because the dodgems had `d`
first*, and those come out one update earlier: a page that knows only them must not take a rib for a turn of the wheel.

## What the browsers showed

On the iMac, 27 December 2026 (evening), with all five finds, `next-update-3` (125bea22) and `burning-undo` (5664f6ca) in it:

1. **The dig's four specs in Chromium and in WebKit**: 16 of 16 in each, twice. The teapot's put its thumb down in a way only Chromium knows; it goes by
   `touches(page)` now, as the others do.
2. **What both sides had changed**: `lost-tap`, `mates-toys`, `two-in-a-car`, `park-dodgems`, `street-mates` (8 of 8), `step-inside`, `mates-inside`,
   `street-thumb` and `street-jobs` (10 of 10), in each of the two.
3. **Two in a car by a dig**, day and night: nobody in it is offered anything of the dig's, and the pit's lamps leave it alone.
4. **Pictures**: `the-tram.jpg` and `the-digger.jpg` made anew, and the ship's hall in `the-ship.jpg`. The lump of sugar still looks like the way out, but
   a corner of it came out at the side of the cup: it is narrower down there.
5. **Loudness**: bones −24.8, bell −24.9, ship's bang −25.3, teapot's toot −25.4, beside a bus's horn at −25.0.
6. **The whole unit suite**, types, lint, `npm run xbrowser` (Chromium and WebKit; Firefox's engine is `xbrowser.yml`'s) and the relay's live tests: all green.

**Each find by a finger, sideways, from the flag to the hall.** The ship and the teapot had never been played so, and that showed:

- *Nobody could get to the ship's wheel*: the step to her poop was too high to walk up, and she leans. Two lower ones now, and the wheel is offered from
  before it as well. A test walks her from the plank to the wheel and off again (`tests/digShip.test.ts`).
- *An empty hole of the teapot's was a view of bare earth*, as its things go to their places while one looks: the view goes up over the edge and
  has the lot of them in it (`ALL_OUT` in `teapotSteam.ts`; sideways and upright).
- "Get up" went over two lines beside "Dig on" on a phone held upright.

The full browser round (every spec, both engines) hasn't been run on this branch.

*The digger's test that failed once* (and passed three times after it) had tapped a "Play" that was only left over from the hole before: `street.put` took the
offer away and left its button on the page for a moment. It goes at once now (`src/street/testStreet.ts`), and the test waits for the new hole to be drawn. It
had nothing to do with the crust outside the picture. No player could meet it; but whoever plays the ribs while a friend digs on played on ones that were
gone, and gets up now (`Playing.frame`).

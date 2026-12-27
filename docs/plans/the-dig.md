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

**3. The teapot.** A giant's, blue and white, and still warm.
- A spout; a handle; a lid with a knob; all of it, and steam comes out.
- *The paper:* "Elephant's trunk found" · "Elephant has one large ear" · "Elephant is a flying saucer" · "Milk?"
- *Down there:* rub it and the picture on it comes out, a little at a time, and it is a picture of your own town. The lid takes two
  to lift, or one and the diggers' winch: in there a family of moles is having a bath.
- *The hall:* a cosy, knitted. A tap at the spout, a queue with cups, and once an hour somebody very big says "Ah" outside.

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

**5. The ship.** A pirate ship, a long way from the sea.
- A pole; a rope with washing on it; a wheel; the ship, and a parrot who is still on duty.
- *The paper:* "Very old tree found" · "Tree has socks" · "Tree could be steered" · "Ship turned left at the island".
- *Down there:* a cannon that fires one sock at a time, at a friend. The chest under the captain's bunk wants two keys; in it are a bucket,
  a spade and a map to exactly here.
- *The hall:* it still leans. Turn the wheel, and it leans the other way, with everybody in it. "Are we there yet?" says the parrot.

*Nothing of it was ever alive or is sad: bones that were at work, clay, china, a tram, socks.* A sixth can be added later without touching
a city that has begun.

## Down in the pit

One walks in by the ramp, or is set down at the edge of it from the card. The pit is really there: the lawn is cut out where it is, and
its steps, planks and pieces are walked on and round like any building.

**With a thumb, alone.** By a piece with earth on it the button says what one does to this find: "Brush", "Knock", "Wind". The view leans in over
it, the stick is gone, and the whole picture is the finger's. Three to eight seconds a piece, five pieces or so in a state. A gleam, a *pling*,
a word about what it is; "Next" goes to the next one, "Get up" stands up again. By mouse the same, by keys Space held.
*Each find has a movement of its own (rub, tap, round and round), so that a friend's city is worth going down in. A button to hold down was the
other idea, and no fun after two.*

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

## The order

1. The rules, with their tests: place, commands, states, save 36, protocol 17.
2. The gnomes from end to end: flag, four states, brush, hall, room. **Then pictures, before anything else is made.**
3. The paper, the notices, by phone both ways up and by mouse; two friends.
4. The other four: the tram and the digger here, the ship and the teapot on `the-dig-2`.

## In a shared city

`digOn` and `digBrush` are commands like any other (protocol 17). What somebody's hands do down there afterwards, a rib, a pull at the tram, goes
in the street's word as `g`: how often in all, and which parts the last four times (`cleanHands` in `relay/street.ts`; 63 parts at most, whole
numbers, and nothing at all from somebody behind a door, in a train or in a friend's car). *It has a letter of its own because the dodgems had `d`
first*, and those come out one update earlier: a page that knows only them must not take a rib for a turn of the wheel.

## What waits for browsers

Since the last play-through (27 December 2026) nothing here has been seen in a browser: the iMac has the full round of the update before. In this order:

1. `e2e/the-dig.spec.ts` and `e2e/the-dig-two.spec.ts` in Chromium and in WebKit. New since they last ran: the digger's view in the last hole, the
   aim "beside the flag" at a whole pixel, two taps that are looked for first and then both made (450 ms apart at most, as in `mates-toys`), and
   everything `next-update-3` brought along. Of its own specs `two-in-a-car`, `park-dodgems` and `street-mates` as well, for the letter `g`.
2. Two in a car by a dig: no "Dig" for whoever sits in it, and the lamps of the pit leave whoever drives past alone.
3. Pictures: the digger's pieces both ways up; the sheets `the-tram.jpg` (its shorter pit) and `the-digger.jpg` (the ribs from the side) made anew.
4. The bell's and the bones' loudness measured again: both are about 3 dB quieter than when they were (−24.9 and −22.1 then, a bus's horn −25).
5. The whole unit suite, and `npm run xbrowser`.
6. With `the-dig-2` in it all of this once more, its two specs, and the ship's and the teapot's halls in `e2e/the-dig-two.spec.ts`.

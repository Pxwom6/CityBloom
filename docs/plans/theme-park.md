# The theme park

The last part of the Step Inside update: the player lays out a rollercoaster, rides and stalls, sets the ticket price,
and rides it from the front seat. Written on 24 December 2026. **Made by 25 December: steps 1 and 2, and most of step 3**
("The order"): a park with rides, stalls, paths, guests and prices can be built in any city, by touch or by mouse, and one
can draw a coaster of one's own in it. The front seat is not in the game yet.

**Who it is for:** somebody of about fourteen who plays with mates from school, mostly on an iPhone held sideways
(844 × 390 points, two thumbs, a notch on one side and the home bar below). Two minutes from "ooh" to screaming down
their own first drop. That is what every choice below is weighed by.

## 1. Laying out a coaster with a thumb

This is the hard part. Three ways, each thought through on that phone:

| | How it goes | For | Against |
| --- | --- | --- | --- |
| **A. Piece by piece**, as the old theme park games do it | Tap *left*, *left*, *up*, *up*, *loop* …; each piece sits on the end of the last | Every coaster there is can be built | 40 to 60 taps for a short one; the end never meets the start, which is where most people give up; needs angles, lengths, a wide palette and a ghost that the hand is lying on |
| **B. Draw it**: one line with a finger | Round and back to where it began; the game makes the hills | Three seconds, and it is yours | A finger has no height and hides what it draws; if that is all there is, you can't say "loop *here*" |
| **C. Ready-made, and stretchy** | Put one down, pull it about | Always works, looks good at once | Somebody else's coaster |

**Chosen: B to begin, C to bend it, and A only for the thrills.** *Draw the loop, pull it into shape, tap in the
tricks.* In that order, each on its own is already a coaster that runs, so one can stop after any of them.

1. **Draw it.** The camera goes up over the park and looks nearly straight down, so the finger reaches everything. A fat
   chalk line follows it, a ring round the start lights up when the finger is near it again, and lines may cross. Let go:
   the line becomes a coaster, which grows out of the ground along the way it was drawn, and a train sets out on it at
   once. Three words by the left thumb, **Gentle · Classic · Wild**, dress the same line again. The view keeps the whole
   coaster between those and the card on the right, so that no corner is ever under a button.
2. **Pull it into shape.** Each corner is a bead, 30 points wide to look at and 56 to touch. Dragged, the bead goes
   along with its two runs and the track is laid afresh at every move (about a millisecond), so it always shows what would be built.
   Hold two beads' run in the middle to add a corner; drop a bead on its neighbour to lose one.
3. **Tap in the tricks.** Tap a run: the camera comes down beside it, so that height can be seen, and six cards as big
   as a thumb come up: **Hill, Drop, Loop, Corkscrew, Brakes, Smooth**. Nobody is asked for metres: a trick goes in as
   large as fits there and still gets the train home, and where the stretch is full the hills on it make room (`withTrick`,
   5 ms a card). Each says what it would do to the score (+1.1), and one that can't go there is grey and says why. Two fat
   arrows on whatever is picked make it taller or lower by a metre.
4. **Build it.** A card at the side shows the name, the score, the biggest drop, the top speed and the price all along;
   its button is *Build $75,000*, and when something is wrong it is grey, with the one thing to mend in words.

**Why it can always be mended:** what is kept is not pieces but a **ring**: corners on the ground, and what there is on
the run from each to the next (`src/sim/park/ring.ts`). Bends, lengths, level bits between and the way down into the
station are worked out from that. A ring has no ends, so there is nothing to close: 1,500 random ones are laid by a
test, and every one with room for its things meets itself to the millimetre. What can still be wrong is short and can be
said kindly: no room for all this here, a corner too sharp, the hill too high for the train, into itself, through the
carousel, outside the park.

**The first line anybody draws is too small** for a train (it wants a ring some 70 m wide). So it isn't sent back: it is
made larger about its middle until a good one can go round it, at most two and a half times (`grown`), and a line of words
says so: _"Made it a bit bigger, so the train can get round."_ Only a dab, or a ring that would grow over the fence, is asked
for again.

**A line that crosses itself** goes over itself: when the way it is dressed bumps, the train is kept up on high a run or
two longer before it drops.

**Rides, stalls and paths** are the easy part and work as the rest of the game does by touch. A row of pictures at the
bottom; drag one out on to the grass (it hangs a thumb's height above the finger, green or red, on a 4 m grid) or tap it
and then tap a place; then ✓, turn, or ✗ beside it. **Paths** are drawn with a finger, 4 m wide, and a ride within 12 m
of one joins it by itself, so that nobody has to learn what an entrance is.

**The park itself:** tap *Theme park* in the Build sheet, then a road: the gate goes there with a field of 96 × 80 m
behind it, enough for four rides and the small coaster. Make it bigger by painting, as a district or a beach is painted
(16 m squares, at most 288 of them: 270 × 270 m). A fence goes round by itself. One park to a city: one gate, one price
and one crowd are easier to understand than three.

### The front seat and the best spot

*Ride it!* on a coaster's card: the camera sits down in the front row (`src/seat`, a late part of its own, 9 kB gzipped).
One big button puts both hands up, a finger anywhere else turns the head, *Get off* is always there (Escape and the browser's
Back do the same). At the best spot the park's camera flashes, and the photo waits at the end with *Again!* and *Keep the
photo*. On foot, the same button comes up by a coaster's station, in through the gate.

- **It is the player's own train:** it takes the place of the park's while they ride, on a clock of its own. So it sets out
  the moment they sit down, in a paused city and a shut park too, and nobody else in a shared city waits for it or sees it.
- **A tap keeps the hands up, a hold only as long as it lasts:** whichever a thumb tries first is right. (*Hold anywhere* was
  the plan; looking round needed that finger more.)
- **The front car is empty but for them,** and the camera by the track takes them in what they wear in the street.
- **Everybody shouts "Wheee!"** a moment before each drop, more of them the further it falls; the player too, with their
  hands up. Nobody screams: they are having the time of their lives.
- **With less movement asked for** the horizon stays level through bends and loops, the view turns softly, nothing trembles or
  widens, and one is there and back at once, without the flight. With flashes softened the photo only glows.
- **If a friend changes the coaster under them,** they are off it, with a word of why.
- **From the street nobody queues yet:** the button takes them from where they stand straight into the seat, and they get out
  on the same spot. Walking the rails behind the others, and waiting for the train, needs people who move up one by one: that
  is step 6, with a friend in the next seat. A minute's wait before a minute's ride would be no better until then.
- **Its picture comes first:** a phone starts at sixty frames a second and shifts down as in the street (`Pace`).

## 2. What it earns and costs

(A city's first park costs less, and its first helter-skelter nothing: first-ride.md.)

A mayor should build it for fun and be glad of it in the books. Numbers to begin with; the balance mayors tune them.

| | Price | A month | Fun |
| --- | --- | --- | --- |
| Gate and the first field (from 1,000 residents; at once in a sandbox) | 12,000 | 90 | |
| Helter-skelter, teacups, carousel | 12,000, 16,000, 18,000 | 90 to 130 | 12, 14, 16 |
| Dodgems, ghost house, swing ship, sunflower wheel | 22,000 to 28,000 | 160 to 210 | 20 to 24 |
| Drop tower | 34,000 | 260 | 28 |
| A coaster | 9,000 for its station and train, 90 a metre and 6 more for every metre it is high, 2,500 a loop or corkscrew | 0.8 % of that | 10 and 9 for each point of its score |
| Popcorn, ice cream, balloons | 3,000 each | 25 | 3 each, and what people spend |
| Bench and lamp, queue rails | 200, 300 | 1 | people wait longer |

So the Grub costs 28,000 (fun 36), Grandad's Dipper 75,000 (70), the Mighty Noodle 100,000 (95).

- **How many come** a day: the fun of all that is open (the second of a kind counts half, the third a quarter) × 3 ×
  how many could come (0.35 for a village up to 1 at 25,000 residents, with the city's visitors on top) × the weather
  (an ice cream day is 1.15, rain 0.5, snow 0.3 with the lights on) × the price.
- **The price** is one slider, 0 to 30. What a park is worth to people is 4 and a twentieth of its fun; asked for that,
  most come; for half of it, a few more; for twice as much, hardly anyone, and the paper says so. The card shows a row of
  little faces and the takings to expect, live. Best is a little under what it is worth, and it is found by trying.
- **Stalls** bring 3 a guest, spread over the three kinds. Balloons sell when it is sunny.
- **An example**, a city of 20,000 with one of each and the Dipper (fun 238): 620 guests a day at 13, and 3 at the stalls,
  is 9,900 a month (a day is a month in the books), 2,200 to run, 7,700 left. It cost 290,000: three years. Beside it, the landmark wheel costs 60,000
  and brings 2,500: the park is better money and more to look after.
- **On the city:** out-of-town guests (four in ten) are visitors like any others: they come by road, rail, air and sea,
  sleep in hotels and shop. Homes within 200 m get happier, and those within 60 m of a coaster hear it (`noise.ts`).
  Ledger line *Theme park*, both ways.
- **Not a trap:** a park nobody visits costs its upkeep and no more; *Close for the winter* halves that. Everything sells
  back at half price, a coaster just built at full price until the month closes (and undo gives it all back).

## 3. Queues, excitement and tickets

- **Every ride has one number in the sim: how many of an hour's guests want it, against how many it takes** (seats ×
  rounds). Over 1, a queue: its length is that number, drawn by the page as people between the rails, up to 24. People
  wait 15 minutes gladly, 30 with a stall in sight, then they go and tell their friends. The ride's card says "20 minute
  queue: a second one would help" or "Nobody is on it: too wobbly for the little ones?".
- **Excitement is worked out from the ride itself** (`thrillOf`), never by a hidden table: the biggest drop and all of
  them (up to 2.8), speed (1.6), seconds off the seat (1.3), bends taken fast (1.1), times upside down (1.9), near misses
  with itself (0.9), length (0.9); out of ten, in words *gentle* under 3, *fun* under 5.5, *exciting* under 7.5, *wild*
  over that. **Wobble** is the other number: being pushed sideways or flat into the seat. Bends that lean cure it.
- **Who rides what:** small children and grandparents like gentle and mind wobble, teenagers the other way round. A park
  with one of each word fills best, which is why the ready-made ones are three.
- **One ticket at the gate**, then everything is free inside. Tickets for each ride would be a price list to keep, and
  one slider is a decision.
- **Nobody is ever hurt or stuck.** Coasters don't break down with people on them, a train that can't make it is never
  opened, and the ghost has a bobble hat on.

## 4. What goes into the save

One optional key, `s.park`, absent in every city without one: such a city plays, saves and hashes to the byte as before
(as `s.beach` does: a repair in `src/sim/save.ts`, hashed in `sync.ts` only if there). Save 35 stays 35: an old game that
opens a newer save drops a key it doesn't know, which is what the beach did.

| | What | Size |
| --- | --- | --- |
| `cells` | the field, a bit for each 16 m square | 512 bytes at most as kept |
| `gate`, `price`, `open` | where the way in is, and what it says | 20 |
| `paths` | a bit for each 4 m square of the field | 580 at most |
| `items` | up to 60: kind, place on the 4 m grid, which way it looks | 10 each |
| `coasters` | up to 3: the ring, a train and colours by number, a name by number, `rev` | 300 to 900 each |
| `day` | yesterday's guests, takings, how full each ride was | 200 |

- **Names are picked, not typed**: two short lists ("The Mighty", "Grandad's", "The Peckish" … "Noodle", "Dipper",
  "Grub"), kept as two numbers. A friend's typed name must not reach another player's screen; and these are funnier.
- **The track is never saved**, only its ring. So once this ships **the sums in `track.ts` and `ring.ts` may not change for
  old rings**: a different bend radius would drive somebody's coaster through their carousel. A ring gets a `v`, and a new
  way of laying keeps the old one for old rings (as `SERVICES.emergencyChallengeWeek` does for old weeks).
- **Weekly challenges and quick matches** have no park until a week is named for it.

## 5. Who decides what

| The sim | The page |
| --- | --- |
| Is this ring in range, does it fit the ground, the fence and what stands there (`readRing`, `checkTrack`) | The line under the finger, the beads, the cards, the camera |
| Its score and wobble, so its fun and its price | A coaster from a drawn line (`ringFromLine`, in a worker): only its ring is sent |
| Guests, queues, takings, once an hour | The people, the queue between the rails, balloons |
| Whether a ride is open and has power | Everything that turns, the trains, arms in the air, screams, music, lamps |

The trains run on the city's display clock and the ride's own timetable (`placeAt(track, ride, seconds)`), so friends see
the same train at the same place and not one message is sent for it. A paused city stops them, in the air if need be.
Rides are `power` turns, so shut or without power they wind down to a stand in six seconds, as every machine in the city
does, and stand without people (`riders: false`). A coaster lets its train come home first and keeps it in the station; when
it opens again the train sets out with the clock's next round, so it is at the same place on every screen (`roundAt`).

**Cost in the sim:** a coaster is laid and checked when it changes and when a city loads, and never again: 0.5 to 1.2 ms on this Mac while it was busy.
The hourly sums are a few dozen multiplications.

## 6. Building one together

- **A draft belongs to whoever draws it.** The others see it as a ghost of its line, through `presence`, as they see any
  road being planned, and hear a hammer. Nothing is in the city until *Build*.
- **One command sets a whole coaster**, `setCoaster {id, rev, ring, look}`, with the `rev` it was begun from. If somebody
  else changed it in between: *"Sam has just changed this one. Look at theirs, or build yours beside it."* No merging of
  tracks: two halves of a good coaster are not a good coaster.
- Rides, paths and the price are commands of their own (`placeRide`, `moveRide`, `removeRide`, `paintPark`, `paintPath`,
  `setPark`), checked by every sim, undone by undo (a `park` scope), and allowed by the room's `build`, `bulldoze` and
  `money` permissions.
- **Anything from a page is a stranger's:** `readRing` brings every number into range, keeps 14 corners, 6 things a run,
  32 in all and one station, and drops what it doesn't know. A ring is under 2.5 KB whatever it says.
- **Riding together** needs nothing from the room but who sits in which seat; it comes with Step Inside's step 3.
- **A coaster as a code** to send to a mate (its ring, packed: about 200 characters) goes with "maps shared with a code".

## 7. What there is

| | |
| --- | --- |
| `src/sim/park/track.ts` | Nine pieces joined end to end; the line through the air; the train's speed from its height, with friction; the push its riders feel; twelve things that can be wrong, each in words; the score |
| `src/sim/park/ring.ts` | The ring, laid in pieces; one from a stranger brought into range; one from a drawn line; a trick tapped on to a run |
| `src/data/park.ts` | Three ready-made coasters, and what the park's things may cost to draw |
| `src/models/kit/parkToys.ts`, `shelves/park.ts`, `shelves/parkFair.ts`, `parkPieces.ts` | The park's shelf of the kit: 13 pieces, all with settings. Kept apart: the city's buildings, the first download and the building maker know nothing of it |
| `src/models/recipes/park/` | 14 recipes, 3 to 5 lines each |
| `src/models/park/` | Colours; a coaster drawn along any track, steel or wooden; its three trains; the three looks |
| `src/render/parkTrain.ts` | A train on its track, arms and all, and the front seat's camera |
| `src/sim/park/plan.ts`, `src/sim/systems/themePark.ts` | The park in the city: field, paths, what stands where, who comes, what it earns |
| `src/client/parkSketch.ts` | Between a finger's line and the order to build: the moods, the dots, the tricks and what each would do |
| `src/client/parkPlaces.ts`, `openView.ts` | The best place for a thing just picked; the way to look so that no tower hides the park |
| `src/tools/parkHands.ts`, `src/ui/Park.tsx` | The hands and the row |
| `src/render/parkPicture.ts` and the `park*.ts` beside it | The park as it is drawn: a late part (`src/late/park.ts`), fetched when a city has a park or one is begun |
| `tests/park/`, and the `park` section of the cross-browser test | |
| `scripts/dev/parkshot.mjs` (rides), `coastershot.mjs`, `linesshot.mjs` (lines and what becomes of them), `parkscene.mjs` (a whole park, and its cost), `thumbsketch.mjs` (the three thumb steps), `scripts/dev/park/` | The pictures, in the game's own light, on port 4270 |

Pictures are in `docs/screenshots/theme-park/`: `rides.jpg`, `coasters-day.jpg`, `coasters-night.jpg`, `front-seat.jpg` (an
iPhone's size), `lines.jpg`, `thumb.jpg`, `park.jpg` and `park-phone.jpg` (by day and by night).

**The three:** _The Peckish Grub_ (gentle), _Grandad's Dipper_ (wooden, exciting) and _The Mighty Noodle_ (wild:
two loops and a dive under its own first climb). They were found by trying some thousands of small changes to a sketch and
keeping what scored best without wobbling.

### Decided on the way

- **The chain's little wheels push the train along the top** until the first drop. Real ones do too, and without it a
  bend after the lift is a trap nobody of fourteen would see through.
- **Every piece begins and ends level**, slopes included. That gives up a few shapes, and in return anything fits after
  anything and a run can be shuffled about.
- **A loop steps 3.2 m aside** as it goes round, so that it clears itself; its run sets off a little askew to make up for it.
- **Hills are as long as the train is fast there:** riders are lifted off the seat, and not thrown or flattened.
- **Bends lean by the speed they are taken at**, eased in five metres before; flat where the train only creeps.
- **Brakes are strong** (a bit over a weight, as no real ride's are): eight metres stop anything a drawn line can make. With
  gentler ones half the lines drawn "came home too fast", which is no mistake a player could see coming.
- **A line is read four ways, closely to freely,** and dressed in some fifty for each; the best that runs is kept. An oval
  the size of a football pitch is 2.8 gentle, 5.6 classic and 8 wild with three loops (30 to 450 ms on this Mac while it was busy, so in a worker).
- **People from afar are a body and a head**, two dabs of colour, and never a shirt with nobody in it.
- **Without power a train comes home first** and waits, so nobody ever hangs upside down in a blackout.
- **No ride is scary.** The ghost house smiles, has a tongue for a carpet, and is toured in a bed.
- **The sunflower wheel is a third of the landmark wheel's size** and nothing like it: flower pots for cabins, and a face
  that looks at you whatever goes round it.

### Decided while it went into the game (steps 2 and 3)

- **A new park is a place at once:** a paved square inside the gate, a mown lawn, hedges, flags and bunting with lamps, flower
  tubs along the paths. An empty lawn with a gate read as nothing at all from a phone's height.
- **Coasters stand on a bed of pale gravel** with bold rails and pale legs: thin green rails on green grass were lost.
- **A coaster has no leg where something stands under it** (`standsOver`): it is drawn again whenever that changes, and stays as it was
  till then. A ride may be built below a coaster where that is high enough, and one leg came down in the middle of the dodgems.
- **What is picked from the row stands somewhere good at once** (`parkPlaces.ts`): near the gate and on a path, coasters at
  the back. So *pick, Build* is a whole park; dragging is for those who care where.
- **It says what a placement would cut off** ("It would cut off the Teacups") before it is paid for, and refuses only what
  would leave the way in blocked.
- **The camera turns so that no tower hides the park** when the park is opened, instead of making towers see-through.
- **After dark a ride is seen by its own lamps** (every unlit face shines a little in its own colour) with pools of warm light on
  the ground: a street lamp's cold light made toys grey.
- **How high the sim says a ride is, is how high its model is,** held to that by a test (seven were wrong).
- **Drawing goes in the same row as all the rest,** and not on a card at the right: sideways the row is where the thumb is
  already, and the park keeps the whole width.
- **One line, three moods, half a second.** The line is kept while the coaster is in hand, so *Wild* dresses the very same line
  again, moved along with it if it has been dragged. Pulling a dot or adding a trick lets go of the line: from then on it is
  the coaster that counts, and the moods go away.
- **A drawn coaster steps aside by itself,** at most 24 m, when it lies on the way in or on a ride.
- **Outside the fence it offers *Bigger park $…*,** exactly the squares it needs, and asks first if a building would have to go.
- **Tricks that can't go on a stretch are grey, and say why when tapped;** where none can, the row says so instead of six grey cards.
- **Bent from its card (*Bend it*), a coaster keeps its place, name and tickets,** and costs or pays back only the difference. If a
  friend changes it meanwhile, theirs stands and the bending is let go.
- **A pulled coaster always runs when it is let go.** Four pulls in ten broke it at first, with a riddle in words of how to put it
  right. Now it takes the least off that makes it run again, or makes one dot of two that are together, or goes as far as it can.
- **One more dot** is a card among the tricks of a stretch; dropping a dot on its neighbour loses it.
- **On a small ring the moods part ways too.** From 50 to 70 m wide, Classic and Wild came out as the same tame coaster, scoring
  under 3: there was no room for more. One that is no better than that is now tried 1.25 and 1.6 times as large, and kept if
  it is clearly better: Wild then has a loop or a corkscrew and at least 5 points, Classic about 4.
- **In a shared city all of it shows at the press** (`ahead.ts`, `foresee.ts`), as roads and buildings do: gate, field, paths,
  rides and coasters are tried on a piece of the city, and taken back with a word if the room says no.
- **The park is part of protocol 13 and save 35,** which had not gone out yet: raising them again would have told nobody
  anything. Test builds of 12 from before it must not meet newer ones.
- **Not made of what is planned above:** the two arrows for a metre taller or lower, and the camera that comes down beside a
  stretch.

### What it costs to draw

Triangles close up, from afar and on the skyline (`PARK_BUDGETS` in `src/data/park.ts` holds them to it, with a test):

| | Near | Far | Skyline |
| --- | --- | --- | --- |
| Teacups, carousel, dodgems, sunflower wheel | 3,786, 3,464, 3,292, 3,008 | 2,176, 2,020, 1,555, 2,000 | 410, 154, 112, 164 |
| Ghost house, swing ship, drop tower, helter-skelter | 2,322, 1,744, 1,690, 1,636 | 1,346, 833, 970, 738 | 254, 208, 176, 118 |
| Queue, gate, stalls, bench and lamp | 1,772, 1,426, about 720, 414 | 318, 722, 310 to 560, 140 | 0, 156, 70 to 160, 0 |
| The Peckish Grub, 170 m | 6,103 | 2,039 | 290 |
| Grandad's Dipper, 505 m | 18,854 | 4,588 | 579 |
| The Mighty Noodle, 634 m | 16,719 | 4,941 | 736 |
| A train of five cars with ten people | 2,500 to 4,300 | 700 | none |

Rides and coasters are drawn as the city's buildings are, many to a call, so they add triangles and hardly any calls. A train
is one mesh for its cars, people and arms, and one for its lamps; far away it is a quarter as many triangles.

**A whole park** (three coasters, eight rides, three stalls, gate, queues, benches) against the same field without it:

| | Calls | Triangles, shadows and all |
| --- | --- | --- |
| Laptop, High: the whole park from above, at the gate, inside it | 31, 28, 33 more | 166,000, 143,000, 163,000 more |
| Phone, its own graphics, the same places | 33, 35, 35 more | 127,000, 169,000, 169,000 more |

A phone may use 250 calls and 2.5 million triangles in all, and with nothing else round it this field takes 77 and 617,000 at
most, so a park has room beside a town. What it does to a phone's frame time has not been measured yet: that belongs to step
2, in a real city, on the owner's phone.

**In a real city** (the 20,000 town, an iPhone's size at High on a MacBook's graphics card, a park of eight things with a train and
some sixty people, shown and hidden in turn): 0.3 to 0.6 ms more of the game's own work a frame, 22 to 24 calls and 41,000 to
64,000 triangles. The park's own sums take 0.07 ms of that. On a phone in the hand it has not been measured.

Making a coaster's model takes 20 to 40 ms and packing it 50 to 100 (on this Mac, busy): in a worker, once, when it is built
or a city loads. While somebody bends one, only the rails and legs are drawn again.

## 8. The order

Each step ends playable and is worth keeping by itself.

1. **The plan, the track, the models.** Made.
2. **A park with rides.** Made. (The sim and the save first, then the page): the gate, painting the field, the fence, rides,
   stalls and paths by touch, guests, the price, the ledger, undo, a shared city, old saves tested. Ready-made coasters
   can be put down whole. The models come as a late part (`src/late`), fetched when a city has a park or one is begun.)
3. **Draw your own:** the line, the beads, the cards: made, except what is listed above. The one to try with real people early: does a new player get a
   coaster they like in two minutes, on their own phone, without being told?
4. **The front seat:** made: the camera, sounds (the chain, the wheels, the wind, "wheee"), arms, the photo; from the card
   and from the street.
5. **Queues and wobble people can see**, the paper's stories, festivals in the park, lights at night, a lesson in Learn.
6. **On foot:** in at the gate, along the queue and into a seat; beside a friend: made (section 9).

**Weak spots to watch:** points are rounded off, as a train can't turn on one, so a star comes out as a
pebble and a heart keeps only its bottom tip; a park on a slope (`ground` is checked, but nothing levels it yet: the plan
is to let the legs do it, 8 m of difference at most); and three wild coasters side by side on a phone.

## 9. Riding together

In a shared city friends on the same coaster sit in the same train, side by side and then row by row, in what they wear,
arms up when they put them up. `src/seat/together.ts` holds the rules (pure, tested with five made-up phones on poor
lines against the room's own desk), `crew.ts` seats people, `riders.ts` draws the trains friends are in for everybody who
isn't, and `Mates` is the line between them.

**What is said.** One optional word beside the ones the street has: which coaster, which seat, when it leaves (or left),
whether they wait, are gone or are back, and whether their arms are up (`k` in `relay/street.ts`; five small whole
numbers, cleaned and capped, dropped if the moment is far off). Nothing is said while nobody else is in the city; arms are
told only to whoever sits there too; no page ever says where a train is. A page without this passes it by, so protocol 13
stays as it is.

**Decisions, and why**

- **The time is the room's clock** (`RoomClock`, from friends in one room), not the city's ticks: two pages may show ticks
  up to four seconds apart, a city can stand still, and at three times the speed nobody wants a coaster three times as
  fast. Pages agree within some 50 ms, so all of them go over the top at one moment. The park's own trains go by it too.
- **Nobody runs the train.** Everybody says when *they* are ready; whoever is ready within twelve seconds of the first goes
  with them, and it leaves with the last of those. Each page works that out for itself and comes to the same. So nobody
  can hold a train, and there is no player whose lost line would stop it.
- **How long it waits:** 7½ seconds for a friend to say yes, 4½ once one is there, 1.2 as soon as nobody is left who could
  come; "Go!" for whoever won't wait. Alone in the city it goes as it always did. Back in the station it waits 8 seconds
  for the others' "Again!", and their card says who wants to and how long there is.
- **A friend on the way round** can be waited for in the station: ten seconds after they are home it goes, with them or without.
- **Lost line, off, or the page closed:** an empty seat. A friend whose word comes late hops on while it still rolls (3 s).
  Where hands decide something, whoever is gone is reckoned with to the end of the round as they left it (their mat slides on
  without them): so a line that is back in a second or two has taken nothing from anybody. What friends did in the gap that page
  never hears, and one who opens the city in the middle of a round knows none of what came before: the cups bubble over at
  another moment there, till the next round.
- **A phone put away:** in the station an empty seat, and nobody waits for them. In the middle of a round they stay where they
  sit till it is over (`Friend.rode`), as they do on their own page: an empty seat that fills again is the odder sight, and
  with their hands forgotten meanwhile the race came down in another order on each phone (13 of 20). Nobody is asked along
  by them, and for the next round their seat is free. `tests/park/pagesAway.test.ts` plays all this with `Mates` itself.
- **Clocks that stand still or drift:** when somebody's hands went up is told by their page's clock, which stands still
  while the device sleeps (everywhere but on Windows) and goes its own way by some tenths of a second an hour. `Heard`
  takes it anew after a sleep, and lets the quickest word count for a little less all the time.
- **A slow page** never makes the others wait: its own train catches up, a little quicker than it should, or in one step.
- **Hide and seek:** a hidden player's seat isn't given away.
- **The photo** is taken from each player's own side, so that they are in front and their friend isn't hidden.

**Measured** (`npx tsx scripts/dev/streetbudget.ts`, an hour of rounds with arms up at three drops in each): words from each
player a round: none alone, 5 with somebody in the city who doesn't ride, 15 when two or eight ride together. A player on a
coaster says nothing of their map meanwhile, so four who ride send the room 26,200 messages an hour with everything else,
against 45,600 when the same four only look at the map.

**Whoever sits beside a player** is drawn for that player's eyes only: leaning a little ahead, or they would be out of
sight, and their near arm goes up straighter than the other. The player's own eyes sit a hand further to their own side
and look a touch outwards (`src/seat/eyes.ts`). The middle half of the picture belongs to the track, whatever a
friend has on: a test dresses one in every hat, costume and back the wardrobe has, and measures. Only a brim wider than a
straw hat's leans in less. On the map, friends' names step out from under a card: beside it, or else below it.

## 10. The other rides, sat in

**The seat and the ride it is on are two things** (`src/seat/seat.ts`; `src/seat/ridden.ts`). The seat has the player: the
way in and out, the head that a finger turns, the button, the friends and their clock, the photo and the card at the end.
What it sits on says how long a round is, where everybody is at a moment of it, what there is to hear, where the camera for
the photo hangs and what the card says. A coaster is one of those (`coaster.ts`), the wheel is the next (`rides/wheel.ts`).
`carrierOf` gives the same ride to somebody who only watches (`Riders`).

**What turns is drawn by hand while somebody is on it.** In the city a wheel goes round in the graphics card, by a clock that
nobody can stop, and no two pages have it at the same angle. With a player on it, it goes by the ride's own time, from
standing to standing. So its moving parts are drawn apart (`rides/machine.ts`: one mesh for each turn, out of the same model),
and the city's own are put away meanwhile (`TurnTable.away`): four numbers a part in the table, and no block of the city is
built again. When the last of them is off, the city's wheel goes on from where theirs stood (`back`).

### The Sunflower wheel

Once up is a view, so it is slow: as fast at the rim as somebody strolls. It goes over the top once without a stop, down past
the queue, up again and stands a while at the very top, where the photo is taken; 69 seconds in all (`WHEEL` in `rides/way.ts`).

- **Two to a pot, opposite each other,** each a little to the side, so that there is a face on the right and the town on the
  left. They sit across the wheel, not along it, and look out past its rims: along it, one of the two always had a wall of
  petals before them (more than half of the picture for a third of the way; now a third of it at the worst moment). The next two get the pot behind, and so on: ten in five pots. Whoever sits down has the pot that comes round next.
- **A pot of one's own has one better: they slide round the bench** as it goes over the top and at the foot, and so look out
  of the wheel up the one side and down the other. (Straight on, half the way is a look into the back of the petals.)
- **The button rocks it.** Leaning moves where the pot would hang still, so leaning in time makes it swing further, and out of
  time stops it (`rides/pendulum.ts`). Nobody is told about time: the button hops when it is the moment to press it, for
  leaning and for sitting back alike. Two opposite each other lean opposite ways, so they take turns, and get further than one.
  The air gets thick at about 23 degrees: it never turns over, whoever pushes. The eyes take half of the tilt; all of it
  is taken away from whoever asked for less movement.
- **Every page reckons the swing for itself,** from who leans: nothing more is said than the hands of a coaster (section 9),
  and two friends' pots may be a degree apart, which nobody can see.
- **There is only one wheel,** where a coaster sends out a train for each lot. So whoever comes while it goes gets on then and
  there, into the pot their friend is in; the last 14 seconds are left out, they wait for the next. Whoever still looks at
  their photo when the others go again is taken along (`Together`, `one`).
- **The pot is its own model** (`src/models/park/pot.ts`): the wheel's are made to be seen from the path, with toy people
  whose heads touch the roof. This one has a floor, a bench, a little table, a lantern, and petals for a roof with room for a
  top hat. The toy pot in its place, and who sits in it, is out of sight meanwhile.
- **Opposite a friend** the player sits further back and a little higher, more so on a phone held upright, so that a friend is
  never a third of the picture whatever they have on; and keeps their right arm out past the table: it neither goes through
  that nor across the friend's face. The pot hangs on ropes, not posts: a post stood in the middle of the view. Pictures: `docs/screenshots/park-rides/first.jpg`.
- **On the photo** nothing nearer than the pot is drawn, or the wheel's own rim and petals would be all there is of it; both
  turn their heads to the camera, whose side is the one away from the town; and an arm in the air stays out of a face's way.
- **To hear:** an organ at its foot, a waltz of the park's own (`src/audio/fairTune.ts`), fainter the higher one is; a
  breeze up there; and the bar, which creaks where the pot turns back.
- **What it costs:** nothing in the save, the protocol or the sim. A wheel with somebody on it is nine meshes and one more for
  each pot in use, instead of none.

### The Drop tower

Slowly up, once round for a look at everything, a held breath at the very top, a clunk and a hand's breadth down that isn't it
yet; and then it is. 14.4 metres in 1.7 seconds, a cushion of air that throws the ring up again by four metres and then by one,
and let down to where it began: 35 seconds in all (`rides/drop.ts`, pure, so every page has it at the same height).

- **Four abreast on a bench, nothing under their feet.** The tower's own ring is made to be seen from the path; this one is
  square (`src/models/park/gondola.ts`), so that friends sit in one line and see each other. The first two are side by side in
  the middle. Ten players fill three benches; on the others sit the park's own guests, who make room a bench at a time.
- **It begins and ends facing the town,** and stands still as it falls: whatever turns then turns a stomach.
- **Their legs fly up,** and one's own are to be seen, in the shoes one has on (`Person` with only its legs). In the air that
  catches them they are pressed down again.
- **Up there friends look at each other** for a second and a half, by themselves, before it so much as clunks: that is the
  moment one remembers. A finger on the screen has the say as ever. The arm that would be across a face comes down for it.
  Whatever the friend has on, they are less than a third of that picture. On the way up a player looks a little towards their
  friend (on a phone held upright the friend also leans on the bar), so they are in sight all the way: 9 to 16 % of it upright.
- **Whoever asked for less movement** goes up without the turn, looks straight ahead and isn't moved about in the seat. The
  fall is the ride, and nobody is on it who didn't press "Ride it!".
- **Friends hop on while it stands** (seven seconds and a half, or until somebody presses "Go!"), and after that for as long as
  it climbs: there is only one tower, and nobody likes to be left behind at its foot. Just before the clunk at the top it is too late.
- **Nobody appears out of thin air** (`src/seat/arrive.ts`, on every ride with friends in it). While a ride stands friends hop
  into their seat and out of it. Once it is on its way under the open sky they come down into it by a bunch of balloons, which
  then goes its own way, and by balloons they leave it: "Sam floated in!".
- **The photo** is taken well into the fall, from under everybody's feet.
- **To hear:** the clack of the climb, the wind, "ooh" at the clunk, everybody at the drop, and a spring at each bounce.
- **What it costs:** nothing in the save, the protocol or the sim. Pictures: `docs/screenshots/park-rides/tower.jpg`.

### The Swing ship

HMS Quack, to and fro and a bit higher every time, until whoever sits at an end is up at 8 metres and weighs an eighth of
what they do; six times as high as that, and then slower and lower: 52 seconds (`rides/sway.ts`, pure). As something swings
that hangs seven metres down: 5.4 seconds to and fro, 31 km/h through the middle.

- **Friends sit at opposite ends and look at each other.** That is what only this ride has: the one is up in the sky as the
  other is down by the grass, and they swap. The third sits beside the first, the fourth beside the second; five at each end.
- **She is a boat one sits down in** (`src/models/park/boat.ts`). The city's own is shut at the rail, with toys standing on its
  lid; this one has a deck, benches and rails, and the same outline, axle and duck, so nothing leaps as somebody gets on. Only
  her arms go up from between the front benches and not beside the back ones, or they would be before everybody's face.
- **The park's guests on the free back places are real people** (`src/seat/guests.ts`): one looks them in the face all the
  way, and a toy's head without a face was no company. In holiday clothes and never in a costume, so that nobody takes them for
  a friend; the same ones on every page. Whichever end goes up throws its hands in the air. They make room for players.
- **Everybody has a little ship's wheel** to hold on to. It steers nothing, goes round by itself, and spins as they let go.
- **Their neck takes back a third to two fifths of what she pitches,** so that from up there one sees the park over the duck's hat, and
  from down there the friend and the sky. Whoever asked for less movement has half of it taken back, and nothing else moves them.
- **The photo is two in one** when there are friends at both ends, torn down the middle: from any one place there would only be
  backs of heads in it. One's own end is at its highest, theirs at its lowest, and every face is in it. Alone it is one picture.
- **To hear:** she creaks where she turns back, whoever is up there cheers (the far end from further off), Quack has a word to
  say now and then when she is as high as she goes, and there is wind in the middle.
- **What it costs:** nothing in the save, the protocol or the sim. Up to five guests and the boat are drawn while somebody is on
  her. Pictures: `docs/screenshots/park-rides/ship.jpg`.

### The carousel

Everybody sits on a horse of their own and has a carrot on a stick. Hold it before the horse's nose, and the horse runs; its
neck grows longer and longer after the carrot; and the more of them run, the faster the whole thing turns, organ and all.
A minute, 8 km/h by itself, 15 alone, 18 with friends (`rides/gallop.ts`, pure).

- **The one game in it: how long do you dare?** Left there too long the carrot is gone, and the horse stands and chews. No two
  carrots take equally long, but the horse gives itself away: its ears go flat half a second before it snaps ("Watch those
  ears!"). Losing it is as funny as saving it, so there is a line for either at the end, and no score.
- **Friends face each other.** On a real carousel one looks at a friend's back. Here the second one's horse turns round on its
  pole to look at the first one's, nose to nose; the next two do the same on the inner horses beside them, so that four friends
  are one group. **Both carrots out at once, and the horses forget them and kiss.** The first one waits for the second, so it
  works for whoever is a second late or has a slow line.
- **The same bites and kisses on every page,** and still nothing new is said between them: see "The same on every page".
- **Alone there is somebody opposite too,** one of the park's guests, who holds a carrot out now and then and once for too long.
- **The horses are the city's, seen from near** (`src/models/park/galloper.ts`): they stand where the city has them, in its
  colours, and go up and down as it has them do. They have faces, names (Biscuit and Noodle are the first two), necks and jaws
  that move; those nobody rides are one mesh each. The pole is behind their rider's back and not before their nose.
- **Under the tent** there are lamps, lit by day as well, stripes, a painted floor and an organ with its pipes in the middle,
  on panels of cream and pink: the city's own has none of it, and from in there it was brown and grey. Whoever is on an inner
  horse, right beside it, looks a little further out.
- **The photo** is taken from the paving before the pair, both faces to the camera; from a little further round if somebody is
  on the inner horses, where no pole stands before anybody (looked for by reckoning, `tests/park/carousel.test.ts`).
- **For whoever asked for less movement** the horse goes up and down by two fifths and doesn't rock.
- **What it costs:** nothing in the save, the protocol or the sim. Pictures: `docs/screenshots/park-rides/carousel.jpg`.

### The teacups

Four to a cup, on lumps of sugar, feet in the tea. In the middle is the wheel, a doughnut on a bendy straw, and whoever holds
it turns the cup. The faster it goes, the more bubbles there are in the tea, until it all comes over the rim: everybody's
hands fly off the wheel and into the air, and there is a surprise for everybody in it. Then the teapot, whose spout is its nose, sneezes
them a new cup, and it begins again. Just under a minute (`rides/stir.ts`, pure; `rides/teacups.ts`).

- **More hands, more bubbles.** One player with the park's guests gets it over the rim three times in a round, friends who all
  go at it four or five times. One whose friends only sit there gets there as well, a little later. The number in the corner is how
  full of bubbles it is; there is no score.
- **Another surprise every time** (`surpriseOf`): foam hats, then foam beards, then a rubber duck on every head and more of
  them in the tea, and the fourth time all of it. Only friends get to see that one.
- **The pot is in sight over everybody's hat.** On a phone held sideways a top hat beside one hid it, so one's own eyes are a
  little higher and the two at one's sides are drawn 15 cm lower, on one's own page alone.
- **It is bubble tea.** Hot tea that boils over on people wouldn't be funny. This is pink, cold and full of bubbles.
- **Kind to the stomach.** The cup never goes round faster than once in three seconds, gets there and back over a second or
  more, and is fastest while foam stands along its rim and hides most of what flies past. The camera never sways, tips or
  zooms, and what is nearest, the cup and the friends in it, stays where it is in the picture.
- **"Dizzy?"** is a button on this ride, across from the big one. With it on ("Steady") their own page has the cup stand still
  on the floor, with the pot beside the friend opposite; the world goes by as slowly as the floor turns, once in 37 seconds.
  The wheel, the tea, the foam and the hats are as wild as ever, and for their friends nothing changes. It is remembered
  (`settings.steadySeat`), eases in and out within a second or so, and is always on for whoever asked for less movement.
- **The teapot has been here longer than anybody:** spectacles, a moustache, and eyes that follow whichever cup makes the
  biggest mess. The first two cups with players are those on either side of its nose, so it looks at them.
- **Three of the six cups have an inside** (`src/models/park/teacup.ts`), for twelve players; the others stay the city's own.
- **The photo** is taken from above, a second after it first bubbles over, so everybody in it has a hat and both arms up; from
  between two of them, or one would show only the back of their head.
- **What it costs:** nothing in the save, the protocol or the sim. The foam is one mesh, whatever it is made into. Pictures:
  `docs/screenshots/park-rides/teacups.jpg`.

### The haunted house

A brass bed with rabbit slippers on its feet, two at either end, everybody's feet under one quilt, and it walks. In at the
mouth, through a hall, a bathroom and somebody's tea to a bedroom where a monster is asleep; it wakes, screams, hides under its
blanket and is sorry; and out under the cat flap. 57 seconds (`rides/bedway.ts`, `rides/ghosts.ts`, both pure;
`rides/haunted.ts`, `rides/house.ts`, `rides/bed.ts`; shapes in `src/models/park/haunted`).

- **Nothing in it wants to hurt anybody.** Everybody who lives there is at home and in the middle of something: a skeleton in
  the bath with its ducks, a mummy on the loo with the newspaper ("Occupied!"), three ghosts whose tea goes straight through
  them, a spider in roller skates that lifts its hat. No blood, no dead people, nothing that reaches for anybody, and the
  monster is far more frightened than they are.
- **The boo is what friends do to each other.** Over the bed hangs a box, and every seat has a cord with a bobble. Pull it, and
  the ghost comes out on its spring in front of somebody else: another hat each time. It goes to whoever has had the fewest
  so far, so nobody is picked on and nobody is left out, and the box takes 2.6 s to wind up again. With no friend in the bed the
  park's guests do it to the player, three times, and are done by in turn.
- **It comes near, not at them:** the ghost stops more than half a metre off, and has a friendly face.
- **Its inside is a place of its own.** The house on the map is 8 m wide and the rooms are 20. So the picture changes over
  as the bed goes through the mouth (`Stage` in `ridden.ts`): what is drawn from then on is the inside, and the city isn't.
  That makes it cheaper than a ride out of doors. On the map the mouth is painted on, and a bed that went in stuck out of a
  wall for most of a second. So the inside has the house's own front and side as well, with holes in them, and the change
  comes a moment earlier (`src/models/park/haunted/outside.ts`).
- **What there is to see turns their head** a little, whichever way they sit, as a friend would nudge them. Whoever has a
  neighbour in the way leans forward to look past them. A finger always goes before it.
- **Dark, but not black, and no flash.** Every room is lit in its own colour, lamps take a third of a second at the very
  least to come up or go down, and none comes and goes more than three times in a second (a test holds them to it).
- **"Dizzy?"** stops the waddle, halves the turns, and the ghost floats up instead of springing; for the friends nothing
  changes. The same goes for whoever asked for less movement anywhere.
- **The photo is one the monster takes,** at arm's length, while everybody screams. It is of that very moment, even for a page
  that was put away meanwhile and comes back too late for it.
- **From the street** the house's eyes follow the bed, a ghost shoots out of the chimney with every boo in there, and
  names wait over the way in. The bed is there all
  day, whether anybody rides or not (since the helter-skelter's round): in the city's own model it walks round a ring that
  goes in at the mouth and out at a cat flap in the side (`BED_RING` in `src/models/park/bedSizes.ts`; the ring leans, for the
  floor is higher at the doors), its legs going up and down two and two, four of the park's guests in it. It took the
  place of three bathtubs on rails and is cheaper than they were: 1,868 triangles close up in place of 2,322, 852 from afar
  in place of 1,346. For whoever sits down it comes running from wherever it is just then, and walks on from where they
  leave it.
- **More than four** take a second bed that follows the first; it is only there when somebody sits in it.
- **What it costs:** nothing in the save, the protocol or the sim. The rooms (77,500 triangles, 7.5 MB) are made while they
  get on, in about 300 pieces ("Made while they get on"), and given back when they get off. 1.4 to 1.9 ms of work a frame in there, 2.5 outside.
  Pictures: `docs/screenshots/park-rides/haunted.jpg`.

### The helter-skelter

Up the stairs inside with a mat over one's head, which is just the thing to bop whoever goes before; out at the top onto the
mat, two and two; and a race down, three times round the tower, into a heap of cushions. Whoever is there first gets a crown.
37 seconds, the shortest of them all, because one more go is the point of it (`rides/race.ts` and `rides/climb.ts`, pure;
`rides/helter.ts`).

- **One button, three uses, and it says which:** "Bop!" on the stairs, "Lean in!" on the slide, "Cheer!" in the cushions. A
  press is one bop, and if it comes too soon after the last one, it is kept for as soon as the arms are back.
- **How one steers.** There are two lines on the chute. Whoever leans in has the inner one; whoever doesn't has the outer
  one. White is soap and quick, red is jam and sticky, and where there is soap in the one there is mostly jam in the other.
  Arrows on the floor show the way to the soap, and the button jumps when it is time to change over. Each tower has one of
  three courses, always the same one: it can be learnt.
- **Who is fastest:** whoever looks ahead. With the soap every time it takes 14 seconds, with one mistake in three 15 to 16, and without
  ever pressing anything 16 to 17. A place in the front row is worth a quarter of a second.
- **Mats bump.** Whoever runs into the one before them loses their speed to them: "Bump! Off you go!" So nobody is shut in
  behind somebody slow, and the one in front is glad of it. Mats beside each other nudge and stay apart.
- **The cat sleeps on the slide**, always at the same spot. Whoever comes that way has it on their head, and it slows them down a little;
  it goes over to the first one they bump. It never wakes up.
- **Friends go up one behind the other**, and bop whoever is next to them: first the one who bopped them last, then the one in
  front. Whoever goes first turns round for it. The first who sits down goes up behind the second, and alone behind three of the park's
  guests, so there is always somebody before them to bop and to overtake.
- **The same race on every page.** What everybody does is hands up or down, counted from the next beat, as on the carousel;
  40 rounds of two to five friends with bad lines come down in the same order to the hundredth of a second on all of their pages
  (`tests/park/sameEverywhere.test.ts`). No new word goes over the line.
- **The tower on the map changed for it:** the slide is as broad as two mats and goes round three times instead of two and a bit,
  the queue stands under it, and the mat at the end became the heap of cushions. One shape for the model, the race and the
  eyes (`src/models/park/chute.ts`). 2,828 triangles close up, where it had 1,636 (a ride may have 6,000), and 884 from afar (738).
- **Inside it is a rainbow:** another colour every two metres, lamps along the wall and pictures of former winners. It is only drawn
  for whoever is on the stairs.
- **The photo** is taken in the air over the cushions, with everybody who is down already looking at the camera.
- **Less movement** (the system's own setting): no bob on the stairs, no jolt from a bump, and one doesn't turn round to bop. It goes round all the same.
- **"Dizzy?"** does the same for whoever asks for it with the button, and more: there is no way to hold a slide still that goes
  round a tower, but what makes one dizzy is the town that flies past. So with it on they look down at the slide before them, that goes
  along with them, and see less at the edges; no lean into the bends, no rush as it gets quicker, and slowly round to the others at
  the end. The soap ahead is as easy to see. It comes and goes within a little over half a second; for the friends nothing changes.
- **What it costs:** nothing in the save, the protocol or the sim. The longest picture on the way in is told above ("Made while they get on"), and
  from the queue to the cushions there is none over 30 ms. Pictures: `docs/screenshots/park-rides/helter.jpg`.

### The dodgems

The one ride that is a game: eight cars for players (as many as a room holds), a park's guest in each that is free, and a ninth
driven by the hen, who can't drive. **Everybody has a pile of hats on their head, and a bump takes the top one off somebody
else's.** The score is the pile: no table, no number to look for, and the leader can be seen from across the floor.
The rule is `rides/bump.ts` (pure), the way it agrees `rides/wheels.ts`, the drawing `rides/dodgems.ts`.

- **A round is 90 seconds.** Three to count down with the lights coming on, 75 to drive, then the bell: the power goes, everybody
  rolls to a stop, and the hen, who has been looking for a nest all along, flutters over and sits down on the tallest pile. Photo.
  Of two piles as high she takes a player's before a guest's, and of two players' the one that has been that high for longer.
- **One thumb.** Put it down anywhere (a ring comes up under it) and push the way you want to go, as you see it; the car turns that way and drives. Further
  out is no faster, pulling back turns it round, and the thumb may stay where it is. Let go and it rolls on by itself at half its speed.
  On a computer the arrow keys or W, A, S, D, or the mouse held down.
- **Two rules, each to be said in one breath.** *Nose into somebody's side or back: their top hat is yours. Nose to nose: you swap
  piles.* So whoever has nine hats is afraid of whoever has one, and nobody is ever out of it before the bell. That second rule is
  the ride's own joke for two.
- **Whose hat is it?** Everybody comes in with their own hat at the very bottom of the pile and two of the park's on top. It is
  the last to go: "Sam has YOUR hat!", and the photo says so. Without a hat of one's own it is a traffic cone.
- **One button, for whoever has a second thumb: "Hats on!"** One hand on the pile, and nobody gets a hat from there; whoever tries bounces
  off twice as far. But one drives at half speed like that, and the arm gets tired after two seconds and needs four to rest.
- **Nobody is shut in or picked on.** Whoever has just lost a hat can't lose another for a second and a half; a small pile is light and
  quick, a tall one slow; and a car against the kerb turns away from it by itself.
- **The guests** each drive in their own way: two of them round and round, two straight ahead until something is in the way, two who
  keep out of it, one after whoever is nearest, and one after the tallest pile, as the hen is (she looks to one side, then to the other).
  They are a fifth slower than a player. Somebody who plays alone and only pushes about wins one round in four, somebody with a plan
  up to two in five (`scripts/dev/park/dodgewins.ts`); there are eight heads the hen can choose from.
- **They see themselves,** from behind and above, as down in the street. A pile on one's own head is only half as funny
  when one can't see it; and in a game one wants to know who is coming from the side.
- **One's own car is the plainest thing there.** It is always in the same place of the picture, in the middle and a little low,
  and so near that it is the largest car there four times out of five. There is a broad yellow ring on the floor round it, and a
  yellow arrow over its hats for the first six seconds and after every swap (looking on from the side: all the time). The view steps
  aside for a post of the roof and for whoever comes between with a pile of hats, no faster than one can look. Everybody
  drives in the colour their name has, and no guest in one like it; a friend's name is over their hats.
- **And the hen is seen to sit down.** As the cars roll out the view goes round to the winner's face, to where no post and nobody's
  pile is before them, with all of the pile and the hen in the picture; for a moment nobody asks whose car is whose. (Round, and
  not straight: whoever won themselves was looked at from right above on the way.) "Hats on!" is gone by then, there is nothing to hold on to, and so
  are the friends' names, one of which would lie before the hen.
- **"Dizzy?"** The camera follows where the car *goes*, never how it spins from a bump. With "Steady" it doesn't turn at all: it
  looks at the floor from one side and above, where one sees nearly all of it, and the thumb still pushes the way one sees.

**A bump that is the same for everybody.** Nobody is asked who was right, and nobody's car is where their own page alone says.
Every page reckons all nine cars by one rule, in steps of a fortieth of a second, from the only thing that is anybody's own: which way each
thumb pushed in each tenth of a second. It is the way of the carousel ("The same on every page"), with more to say:

- **What is said:** those tenths, one letter each, numbered from the start of the round (`d` in `relay/street.ts`): the last two and
  a half seconds with every word, so a word that is lost costs nothing. A word goes when the thumb has moved, six times a second at the most and fewer
  the more there are, and once a second otherwise.
- **It feels good first.** One's own car answers in the next tenth, and a bump is a bump at once. A friend's thumb is thought to
  stay as it was until their word comes; then the tenths it was wrong about are reckoned again, and the cars slide to where they
  are within a fifth of a second.
- **It agrees within a moment.** Bouncing is for at once, hats are for a quarter of a second later: they are in the air for that long
  anyway, and by then a word on an ordinary line has come. A hat always flies to where the rule has it *now*, so nothing is ever taken back by a jump.
  (Even with no delay at all a hat sets out for the wrong head about once in two rounds: a thumb is said six times a second, and till
  the next word it is thought to push as it did. It is put right in one to four tenths, with the hat still in the air.)
- **The same score at the end.** After the bell every page says its whole round once more, 750 letters in three words (a region's
  street reads no word of 600 characters, and closes the line on one). Whatever a page missed on the way, it has then, and reckons the round once more before the hen has sat down.
- **A thumb nobody has heard of for two seconds** (a line that dropped, a phone put away) has no one at the wheel: a guest drives the
  car on, on every page from the same tenth. When they are back their page says all it has, tenths nobody drove included.
- **Whoever comes in the middle** takes over the car a guest had, with that guest's pile. The others tell them their whole round.
- **The same number in every browser.** A page that hangs a bump on `Math.sin` has another last digit in Safari than in Chrome, and
  half a minute later another score. The rule knows plus, minus, times, divided by and square roots, the ways to push are a table
  made with `DMath`, and it goes in whole steps, never by a frame's length or the clock. One round from the same thumbs comes to the same
  number of the whole state in Node, Chromium and WebKit
  (`e2e-xb/dodgems.spec.ts`, and the `park` section of the cross-browser run; Firefox runs both on GitHub).
- **Seen from outside.** Everybody else in the city hears the same words, so in the street and on the map the cars go as they really go,
  hats and all, for the price of the same reckoning: no word more is sent for them.
- **What it costs:** nothing in the save or the sim. Cars, hats and hen are 21,000 triangles in two draws; reckoning a whole round takes
  12 ms, and whoever looks on 0.02 ms a picture. Getting on, the longest wait with the processor five times slower was 218, 285 and 299 ms,
  turn about with the teacups' 315 and the carousel's 480 (on the iMac, others at work beside it: the order counts, not the numbers).
  After eight rounds in a row the page holds what it held after the fourth. The first download is the same to the kilobyte.
  Pictures: `docs/screenshots/park-rides/dodgems.jpg`.

### All eight, one after another

One look at all of them as somebody has who tries one after the other (26 December 2026). What a ride has to keep to so
that it is one of them is in `tests/park/oneAfterAnother.test.ts`, which goes a round on each; a new ride goes on its list.

- **One place for everything,** since the seat draws it and not the ride: "Get off" top left, the number top right, the one
  big button under the right thumb, a hint in the middle at the bottom, "Dizzy?" across from the button where a ride goes round (three of them).
- **The button says what it does, with an exclamation mark, and what stops it without one:** "Hands up!" and "Hold on",
  "Rock it!" and "Sit back", "Spin!" and "Let go". Twelve letters at the most. "Hands up!" is the same thing wherever it stands.
- **Everybody is told once what there is to do.** The coaster was the only one that said nothing.
- **A photo says a fact, a dot and something about them;** on two of the rides there was only the fact when nobody did anything.
- **The wait is the same everywhere** (3 s alone, 7½ for a friend, 8 for "Again!"), because all of it is `Together`.
  A round is between 26 and 69 seconds: the coaster 26 to 68, the helter-skelter 37, the tower 35, the ship 52, the haunted house 57,
  the teacups 58, the carousel 62, the wheel 69. (Only the dodgems are longer, 88: they are a game.)
- **As loud as each other:** `node scripts/dev/park/ridesound.mjs` plays a whole round of every ride into a file and
  measures it. Seven lie between -29.4 and -31.8 dB; the wheel is the quiet one on purpose (-34). Three things came out:
  the first note of the organ was struck thirty times over in the first half a second on the carousel and the teacups (-19 dB); the
  coaster's wind was hardly there in a phone's speaker, which plays nothing of its rumble, below 40 km/h (more than twice as strong now, and the wheels rattle over the
  joints of the rails between 300 Hz and 2 kHz, where it has 2.6 dB more over the whole round and about 5 at speed, and is
  as loud as before all in all: -30 dB, on a phone -33 instead of -35); and the landing in
  the cushions was twice as loud as anything else.
- **What friends do to each other.** On five of them there was something; on the three with "Hands up!" they only
  sat together. So those have a hen now (`src/seat/hens.ts`): **whoever holds on as it falls away, while a friend has both hands up, gets a
  hen on their head.** It leans over their forehead to look them in the eye, is on the photo and stays till they are home. If all
  hands are up it has nowhere to sit. It goes by what the room heard of everybody's hands, as on the carousel, so it is on the same
  head on every page (40 rounds of two to five friends with poor lines). Alone there is no hen.

| Ride | What two friends do to each other |
| --- | --- |
| Coaster | Hands up side by side as it falls away; whoever holds on gets the hen |
| Sunflower wheel | Lean in turns, opposite each other, until their pot swings further than one could make it |
| Drop tower | Look at each other at the very top; then hands up, or the hen |
| Swing ship | Up in the sky while the other is down by the grass; hands up, or the hen; both ends on one photo |
| Carousel | Hold their carrots out at once, and the horses kiss; or dare each other to wait until one is gone |
| Teacups | Turn the wheel together until it bubbles over, and put a new thing on each other's heads |
| Haunted house | Pull the cord: "Boo!", the ghost jumps out before the other |
| Helter-skelter | Bop each other with the mat, bump each other down the chute, pass the cat on, and race for the crown |
| Dodgems (after this look) | Take the hats off each other's heads, one's own among them; nose to nose they swap piles |

A picture of each: `docs/screenshots/park-rides/all-eight.jpg`.

### Made while they get on

A ride with a place of its own (`Stage`) isn't made at the press of "Ride it!", nor at its door, but a little with every
picture on the way into the seat (`ParkSeat.warm`): so many pieces as fit into 2.5 ms (`Stage.ready`; the haunted house has
about 300, for a `SlowCrayon` notes what a room is drawn with and draws it one piece at a time), then one paint a picture for
the graphics card to make a program for, then every mesh drawn once into one dot of a corner. Whoever comes to friends who
are in there already gets the rest at once. For every ride: guests are dressed one after another (`dressing` in `crew.ts`),
and so is the player as the camera by the track sees them; toys of one shape share it (`Toy`), and rounding their edges takes
two fifths of the time it did.

For all eight (`making` in `machine.ts`, `src/seat/paints.ts`): **one thing for one picture.** The card goes away in the first, the
seat is there in the second, with nothing of its own but what goes round; then the graphics chip is asked for its programs, and
only when it has them comes the first toy: a shape or two with every picture, their own hands, their legs, and then the others,
one of them at a time. Until its boat, ring, cup, horses or bed is made the city's own stands there, so nothing is ever gone.
All of it is there after about a second, and the camera takes 1.7 to get there.

Measured with `seatshot.mjs --hitch 5` (the phone's picture, the processor five times slower than this laptop's), the longest
frame of the haunted house from "Ride it!" on went from 726 and 748 ms to 240 and 289, and the one at its door from 35 to 47
ms to one like any other (under 32). The teacups' went from 439 to 253 by the way, the carousel's from 369 to 258.

With one thing for one picture (old and new turn about on the iMac while others were at work there, its processor slowed down till it was as slow as
the laptop's at five times; the least of three or four): coaster 137 to 73 ms, wheel 187 to 81, tower 198 to 71, ship 288 to 82,
carousel 383 to 83, teacups 347 to 81, haunted house 377 to 78, helter-skelter 337 to 85. What is left is one person being
dressed, and the picture itself (18 to 25).

### One ride after another

`scripts/dev/park/ridemem.mjs` rides all eight three times over in a town of 20,000, with the city standing still, and counts what
the page holds after each, once the rubbish has gone (phone's picture; then the laptop's):

- The first time round it takes about 30 MB on the graphics chip (21 on the laptop), 7 MB of the page's memory and nine or ten
  programs, for the rides are made for the first time then and what they share is kept.
- After that it is all but level: from the ninth ride to the twenty-fourth 35 to 37 MB (36 to 38), 101 to 102 MB on the chip (234.5
  all the while), the same 60 programs (65), and not one element or listener more. The page's memory still creeps up by less than a
  tenth of a megabyte a ride; two heap snapshots, sixteen rides apart, have 0.6 MB between them, and 0.5 of that is the
  browser's own compiled code.
- What it found: every ride left the small thing behind that shadows are made ready in. Now there is one for all.

### The same on every page

On the carousel, the teacups and in the haunted house it matters when somebody does something with their hands: which nose is
there first, how far round the cup is by now, whose ghost it was. Every page works that out for itself, and nobody is asked who is right (`src/seat/turns.ts`,
`rides/replay.ts`; `tests/park/sameEverywhere.test.ts`).

- **What was shared already is enough:** when the ride set out, and in every word of a friend's whether their hands are out.
  A press counts from the next beat of the ride (0.4 s), and is said in the part of a beat where a clock that is a little out
  still puts it in the same one. What a page hears later than it happened is put where it belongs, by the time their own word
  gives, and everything since then is reckoned again, in steps of a sixtieth of a second whatever the page's frames are.
- **Your own hands move at once;** what comes of it does up to 0.7 s later in company, and at once when you are alone.
- **Whose carrot is it?** The page of whoever holds it knows best when they let go. So the others leave a bite open for half
  a second: a carrot that was let go at the very last moment was saved, on every page.
- **Whoever still looks at their photo as the others set out** sits there and is carried along. So they have been in it from
  the start of that round when they say "Again!" in the middle of it, on their own page as on all others.
- **How far it holds:** rounds with two to five players, clocks that are out, and lines of up to 120 ms each way come out the
  same to the step, a hundred of them. At 170 ms one round in sixty differs in a bite; at 250 ms it begins to come apart, and
  then a friend's horse may still have a carrot that is gone on their own page. The next beat both know better.
- Somebody who floats in halfway knows what is held out from then on, not what happened before they came.

### A city nobody goes down into

"Step inside" is a switch on the new-city screen (`game.walks`). With it off nobody is a person there, so no ride asks anybody
aboard: not on its card, not in the row, not in a friend's card on the map. The rides go round for the park's guests as ever.

### On foot

The gate can be walked through, a coaster's station and the foot of every other ride offer "Ride it!" (or "Ride with Sam"), and
getting off puts the player back beside it.

- **A signpost just inside the gate** (`src/render/parkSign.ts`, `src/models/park/signpost.ts`) has a plank for every ride one
  can sit in, the six nearest, with its name and an arrow. All planks face whoever comes in: on the first try each was an arm
  that pointed at its ride, and most of a park is straight on, so most of them were seen end on and couldn't be read. On the
  back the arrows are for whoever is on the way out. It stands on the way in, where nothing can be built, and is made anew
  when the park changes. Nothing of it is saved.
- **A coaster's platform** has steps up on the side where people wait and steps down where they get off.

### Next

- Every ride has a seat now.

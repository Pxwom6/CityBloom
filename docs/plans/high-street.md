# The High Street

A town of 3,000 has money lying about, and no middle (`first-ride.md`, the end). So its mayor points at a street, and it
becomes the High Street, in five steps paid for one at a time. From the second on no car drives along it. Branch
`high-street`, for a later update. **The rules stand and are measured. How it looks, its card and what one does there on
foot are written and wait for their first run; what the town gains by it is written too, and hasn't been weighed.** Why each thing is as it
is stands in *slanted* letters.

## The five steps

| | Costs | From the map | On foot |
| --- | --- | --- | --- |
| 1 lanterns and bunting | $8,000 | strings of flags across, poles with a lantern each, benches; cars still | after dark each lantern comes on as one walks under it, with a note of its own; sit on a bench |
| 2 tables and a fountain | $14,000 | paving where the road was, a round fountain, cafe tables; **no cars** | sit down and be brought something nobody ordered; jump in the fountain and splash |
| 3 the market | $20,000 | striped roofs all the way along | a stall one can stand behind: find out what the customer wants |
| 4 the busker | $28,000 | a ring of people round a dog with an accordion | which plays better the more people listen; join in with a triangle or a drum |
| 5 the clock | $40,000 | a big crooked clock astride the street | at noon a door opens, and something comes out that shouldn't have been let in there |

$110,000 in all, from 3,000 residents. *The towns measured for `first-ride.md` had $110,000 to $330,000 idle at that size.
The first step is worth having by itself, and costs nobody their way to work.* Given back to the cars, a quarter comes back.

## What it is for

- **The town**: little (`src/sim/systems/highGains.ts`, figures in `HIGH.gain`). With all five steps its shops have a fifth more customers, land up to 130 m
  away is worth up to 0.07 more (a beach: 0.09), homes within a short walk are up to 4 points in a hundred more cheerful (a park: 10), and 120 people a
  day come only to look, who leave some $360 a month. The first step brings a quarter of that, and so does the whole street while the cars are back on it. *If it
  paid well, everybody would have to have one, and in the same week.*
- **The player**: the first big thing that isn't a building on a plot of its own. It is their street, by the name it had.
- **Two friends**: serve behind one stall together, one takes the order and one hands it over; a busker's band sounds right
  only with two or more in it; and in a friend's city there is another street, with another thing in its clock (the
  city's seed picks it, as with the dig).

## A street closed to cars

This was the risk, and is what has been built: `src/sim/systems/highStreet.ts` (which street, its steps),
`highWays.ts` (what closing it does to the roads), `kerbs.ts` (where a car is left), figures in `src/data/highStreet.ts`.

**Which street.** The piece somebody points at, and what goes on from it by the same name, 60 to 260 m in all: a street, avenue or
boulevard on the ground, joined to the highway, with three shops on it. Every "no" says why, and most say what to do:

| | |
| --- | --- |
| The only way to anything | "Cars have no other way round: build a road behind it first." Asked from each of its corners to each other, by the arrows, so a way round that runs one way only is half of one. |
| Too many cars for the way round | "That one would jam Bramble Way: 3,900 cars a day would go round by it. Make it wider first." |
| A way round of more than a minute and a half | "That one would send 400 cars a day a long way round: build them a shorter one behind it first." |
| Fewer than three shops | "Only one shop here: a High Street has at least 3." |
| A bridge, the highway, a dirt road, a level crossing | Not these. |
| A tram, a bus stop | "The tram runs here." "Move the stop round the corner first." *Moving them for the player would move the houses' way to work without a word.* |
| A fire station, clinic, depot, landfill, port or base with its gate on it | "The fire station needs this road." |
| The first piece in from the highway | "Everybody drives in here." |

**A dead end will do**, and its card says: "It is a dead end: the last bit stays empty, so a fire engine can turn round." The last 15 m of it have nothing on them, and an
engine drives as far as there and turns (`leadsNowhere` in `highWays.ts`, `HIGH.turn`, `onward` in `vehicles.ts`). *Refusing it was tried first: of 23 saved towns with 1,000 residents or more
2 then had a street that would do; this way 17 have one. And "join its far end to a road first" is much to ask of somebody who only wants a table in the sun.*
It is worked out afresh with the roads: joined to another road later its end fills up, and the other way about.

**Who goes where, once it is closed.**

- **Cars** go round. Whoever lives, works or shops there leaves the car at the nearest corner one can also drive home from, and
  walks; the walk is part of their way to work. **Lorries** unload there too.
- **Buses** go round, and no stop can be put on it.
- **Fire engines, ambulances, patrol cars and dustcarts drive in**, to every door, as fast as ever; the tables hop aside.
  *Kept out, there would be houses that nobody comes to. At a walk, as first built, whoever lived there was as good as
  further from the fire station and the clinic, and in 23 small towns their mood was about two points in a hundred lower for it; so
  the walk went.* A dustcart doesn't take it for a short cut; an engine on a call may.
- **Children and dogs** walk along it as fast as ever.

**It can't trap anybody.** Whether it is closed is worked out afresh whenever a road changes. If somebody bulldozes the road
behind it, turns an arrow, or a flood takes it, cars drive along the High Street again until there is another way
round, and then it closes by itself. *A rule that forbade each of those would have had to forbid a flood.*

**Undo, bulldozer, friends.** Every step can be undone and redone. A piece bulldozed is gone from it, all of them and the
town has none. A road built across, or a piece gone from the middle, leaves two halves of it, each with corners of its own. Two friends who press at the same moment pay once ("That is
paid for already"), and a step can't be undone from under the next one that a friend has paid for. Big projects is the permission.
None in challenges, in scenarios while they are played, in matches or on a map. Saves 38, protocol 19 (37 and 18 are the
mayor's house's: whichever goes out first renumbers the other); a town without one saves, hashes and plays as before.

## What it does to a town, measured

`npx tsx scripts/dev/highstreet.ts <saves> --all` closes each street that could be one, on its own.

Every street that could be one, closed on its own, and the town's journeys worked out afresh with everybody going round:

| | A river town, 2,178 (`v21-river`) | Town20k, 21,134 | Legacy without rail, 24,780 |
| --- | --- | --- | --- |
| Streets that could be one | 2 | 3 | 53 |
| Houses cut off, without an engine, a dustcart or cover | 0 | 0 | 0 |
| People out of work for it, cars left on the street | 0 | 0 | 0 |
| To work, on average | 99 s, +4 to +15 | 175 s, +2 to +9 | 761 s, -3 to +26, +6 on average |
| A lorry to anywhere | 78 s, +1 to +16 | 134 s, -18 to +6 | 917 s, -18 to +7 |
| A lorry to that street | +18 to +55 s | +1 to +60 s | +6 to +68 s |
| An engine to that street | the same | the same | the same |
| Buses, once round | none there | none there | 948 s, +2 to +73 |
| A year played on, residents (open, closed) | 2,228, 2,263 | 21,630, 21,551 | 25,044, 25,082 |

A big town swings by itself: Town20k, measured four times over with nothing closed, had 165 to 203 s to work. What a closed street adds is
mostly less than that.

**Nine months in 23 small towns** (1,500 to 3,100 residents; the same town open and closed, `Saves/legacy`, lessons, scenarios): people
-0.1 % (give or take 0.3), mood the same, mood of whoever lives on the street the same, to work 5 % longer (0 to 22 %). In these every plant gave five times its power and water, as if a mayor had kept up; left to themselves they
had 0.5 % fewer people (give or take 0.6). A street with two shops would do here.

**With what it brings** (`HIGH.gain`, all five steps, the same 23 towns and nine months, all power and water there): people +0.4 % (give or take 0.5) where
closing alone gives -0.1 %, mood +1.6 points in 100 in the town and +2.8 on the street, land +1.2 points, about $470 a month. That is small, and was meant to
be. Six mayors' cities of six years (careful, greedy, neglectful, two seeds) with no High Street in them are to the bit what they were before there was such a thing.

**How long the page waits** for which streets would do: 4 to 27 ms in Town20k and the demo town (27,426) on a busy iMac.

**One thing to know.** One town, whose only power plant was at its limit already, had longer power cuts with the street closed, and one person
in eight left (the "money" lesson, six games out of six). Its works had grown a level more than with the street open and drew more power, and
in these games nobody builds a second plant. With power enough the same town is as big either way (2,513 and 2,506).

**Where the rule says no.** Closed all the same, the streets it refuses for the way round made the way to work 10 to 190 % longer. It hardly
says so in a town under 15,000; in Town20k it says so of 39 pieces of street in 88. There a mayor widens the road behind first, as the "no" says
(in the demo town that was two avenue pieces and $3,211). Of 15 saved towns with the 3,000 residents it takes, 14 have a street for it;
the other has no street with three shops on it.

**Is it worth it?** Yes. The fallback was a street that only looks like one, with the cars still on it. It isn't needed: nobody can be cut off
by it, nobody has to look after it, and people hardly drive further.

## A "no" that helps

*In Town20k 39 pieces of street in 88 are refused, and a plain no is a riddle.* So "Our High Street?" on a road's card asks about this street
and about all the others at once (the `highStreets` query, `highChoices` in the sim):

- It would do: its whole stretch lights up on the map, with the price of the first step.
- It wouldn't: why, in a sentence, with the road that is in the way (the one to be widened) lit up red, and **the three
  best streets that would do lit up green, each a button that takes the view there**. *The best are those with
  the most shops.*
- None in town would do: that is said, with what it takes.

## How it looks

From above and from the pavement it is the same things: `src/render/high/plan.ts` says where each stands (sums alone, so every
page of a room and whoever walks there has the same street), `models.ts` and `clockThings.ts` what they are made of, `show.ts` draws them.

- Across the street from the middle: a way kept clear for an engine, tables and stalls by the kerb, the pavement, and the poles
  at the back of it. What one step brings stays where it is with the next.
- **An engine comes**: bollards and the fountain go down into the street, tables hop aside with whoever sits at them, the
  dog's listeners step to the kerb, and strollers step away from it, to whichever side of it they are on. It drives on to the street's next corner
  and turns there: an engine that turns round between the tables sweeps them all. When it has gone everything comes back. It is what one shows a friend.
- Strings of lights and lanterns by night, from above one after another from one end to the other; on foot they are low until somebody
  walks under them. Less motion: no swaying, no hopping, flags hang.
- Fairs and match stalls keep off it (`freeStreetOf`), and it has no street lamps or benches but its own.
- The clock's thing goes by the street's name: a goose in a bow tie, a cow, a bath with somebody in it, a washing machine, a snowman with
  a fan. *By the name and not by dice, so that it is one's own street's, and a friend's street has another.*

## On foot

`src/street/high/`, a late part of its own (`highDown`), fetched once somebody is down in a city that has one. Everything is offered on
the one button there is for that; nothing has a menu. One walks off, or jumps, and is done.

- **Lanterns**: a scale without a wrong note in it (C D E G A), up the street and down again. Two friends make a tune of it.
- **A table**: one sits down, and after a moment something comes: a tower of pancakes, five doughnuts, somebody's birthday cake. A press is a bite, and
  one sees it get less. **With a friend on the other chair it is one sundae as high as they are, and two spoons.** Who had how many is said at the end.
- **The fountain**: in one goes, up to the middle. "Splash" hits the nearest friend within 4.5 m. When a siren comes everybody is put out before it
  goes down.
- **What lies on a stall** (`src/render/high/goods.ts`): the four things its buttons name, in the order of the buttons and right above them: pancakes with butter,
  soup with a loaf, a jug with a slice on its rim, cocoa with something white swimming in it, a pineapple. They shine a little of themselves (`LIT`), because it is
  dark under an awning at noon, and what is handed over is the thing itself. 286 to 387 triangles a stall, and only from close to (11 m on a phone).
- **A stall**: a customer comes up and says what they want without saying it ("Something with a lid.", "I never water anything."); four big buttons.
  A wrong one gets a funny look and another try. **With a friend there, one hears what is said and can only point; the
  other hears "Mmf mm mmmf?", sees the pointing, and has the things.** They change about after every second customer. *Pointing
  and not only talking, because not everybody is on a call.*
- **The band**: the dog plays a polka by the clock the room shares, so it is at the same bar on every phone, with fewer wrong notes the
  more listen. One takes the triangle, the next one the drum; a ring round one's feet closes on the beat. A friend's hit
  sounds on the next beat here, however late its word came.
- **A bench**, for two. **Noon**: three strikes, a creak, and then the goose.

**Two who press in the same moment** both took one place, for each page knows of the other a moment late: two people in one chair, each with a cake of their own, or both
alone behind one counter for good. Whoever came into the room later moves over to the next place there by itself (`MakesWay` in `play.ts`), at a stall, a table, a bench and in the band.

**Under an awning** the camera had cloth in the upper half of its picture. What hangs 1.7 to 3.4 m over the player and between them and the camera fades in dots, as a car does that
draws up there (`seeUnder` in `src/street/seeThrough.ts`); not from behind a counter.

**Its noises** were measured beside the street's own (`streetCheck.ts`: loudest fifth of a second as an ear weighs it) and brought to where those lie, -25 to -36 dB (`HIGH_TRIM`). Applause
had been 17 dB too quiet to be heard and a bite 10, the till and the triangle were the loudest things about, and of the drum a phone's speaker played next to nothing. The clock
strikes loudest, -20. Nobody has heard them yet; these are numbers.

Friends' pages are told with the codes the dig uses (`Hands.did`, 1 to 63) and one word more of what they are doing (`sit`, which
rooms had already): no new protocol. Of a stall's customers nothing is sent but which thing went to which: both pages work them out
from who the two are. A word lost on its way puts nobody out for more than a customer.

In a city founded without "Step inside" none of this is offered, as nothing of the street is.

## What a phone pays

Measured on a phone's quality (`hunt-tmp`'s pictures, a street of 192 m with everything on it, 1,500 residents round it):

| | As first built | Now |
| --- | --- | --- |
| From the map by day | 41,600 triangles, 11 calls | 7,300 to 7,700, 4 to 7 |
| From the map by night | 41,600, 13 | 8,400, 9 |
| On foot, along it | 41,700, 18 | 11,900 to 12,200, 4 to 6, and 23 to 33 round people the street draws, the city's own among them |

Whatever stands still is one mesh (`Standing`) that draws each thing thin until one is near it (15 m on a phone); tables, bollards and the fountain are
drawn by themselves only while an engine makes them move; nobody has arms from far off. At most 54 people (150 on a good computer), each kind with its share: round
the dog, behind the stalls, at the tables, and whoever is left strolls. Nothing is drawn beyond 2.6 km, and nobody beyond 820 m.

**The people** were what a phone felt: 23 to 33 round ones at 2,200 triangles, five times the street itself. There is one crowd now, for passers-by, zoo,
park, dig and High Street alike (`Townsfolk`, `src/street/people.ts`):

| | Each | On a phone | On a good computer |
| --- | --- | --- | --- |
| Round, with a face that has eyes, hands and a neck | 1,680 triangles (was 2,224) | the nearest 6 to the camera of those in the picture, within 12 m | the nearest 60, within 40 m |
| The same body, plainer (`src/street/plain.ts`): as tall and as wide, square eyes, it walks, sits and waves | 328 | everybody else who is handed over: 40 within 26 m | whoever is left |
| The city's boxes | 40 to 70 | from there on | from there on |

By the dog, 33 people: 73,400 triangles before, 18,900 now. At the most, 40 of them: 89,000 before, 21,300 now. Everybody else in the street up to 85 m off costs a
seventh as well, in the whole of "Step inside". For one draw call more. Seen in Chromium by day and by night: from 4 m on one has to look for the
difference (pointed hands, square eyes). In WebKit it runs without an error, and nobody has looked at it there yet.

**Pictures a second**, on a phone's screen and quality (874 by 402, three dots to each, no shadows), on the iMac's graphics with no cap, one after another in the same town, twice over:

| | With it | Without it |
| --- | --- | --- |
| From the map, 60 m away | 436 and 437 a second; 585,500 triangles, 67 calls | 439 and 442; 576,500, 60 |
| From the map, 200 m | 419 and 417; 564,600, 69 | 426 and 425; 557,800, 65 |
| On foot by the band | 60 and 60 (the walk's own cap), 2.6 and 2.5 ms of the game's work a frame; 584,900 to 586,400, 103 | 60 and 60, 2.0 and 2.0 ms; 553,800, 89 |

So 7,000 to 9,000 triangles more from the map, and 32,000 on foot, two thirds of them people. That is a big graphics card; a phone has yet to say what it makes of it.

A meal, a splash and the ring are a call each while they are there. The first download gets some words and a button; the looks come with the first High Street,
and what there is to do there with the first walk.

## What the page knows of a closed street

Which pieces are closed it works out from its own copy of the roads (`ClientWorld.closedToCars()`), as the sim does. It draws no car and no bus there
and nobody calls one down there; people who live there walk on from the corner to their door (`toTheDoor.ts`); it is paved from kerb
to kerb without lines, and a wide road's planted middle goes; the guide, the rescue jobs and the taxi's map of the city go round. On the traffic
map it has no colour, as nothing drives there. The road tool says the sim's own words for what can't be done to it (an arrow, a tram, a stop, a
narrower or wider kind without pavements), and the bulldozer asks first, by mouse as well. Bollards stand at both ends for whoever drives themselves,
and go down for an engine.

## Not in the first version

- More than one a town, or a street longer than 260 m.
- Shops that grow taller for it. *Growth is the balance of the whole game; a fifth more customers is felt and moves nothing else.*
- Choosing the paving, the colours, the tune.
- Trams down the middle. *Pretty, and every rule above would need a second half.*

## In what order

1. The rules, measured. Done.
2. What the page knows, how it looks, its card. Done.
3. On foot. Done.
4. A look at all of it on a phone held sideways, with a fire engine coming through, by day and by night, and two friends at one stall; then what it costs, measured. Done.
5. One crowd, goods with a shape, an engine that runs nobody over, a browser test (`e2e/high-street.spec.ts`, in Chromium and WebKit). Done.
6. What the town gains. Weighed (above): small, so the figures in `HIGH.gain` stay.

## Later, if anybody misses it

- A real phone, in the hand: how smooth it is there, and how it sounds.
- At noon the clock is out of the picture from right under it.
- A bench beside a stall: the button offers the stall.
- The posts of an awning that has faded end in the air at 1.7 m.
- An engine turning at a dead end has been seen by tests only (`tests/highStreetEngine.test.ts`), not in a picture.
- From above, a dead end's empty bit could say what it is for (a painted circle).

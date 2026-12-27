# The High Street

A town of 3,000 has money lying about, and no middle (`first-ride.md`, the end). So its mayor points at a street, and it
becomes the High Street, in five steps paid for one at a time. From the second on no car drives along it. Branch
`high-street`, for a later update. **The rules stand and are measured; nothing is drawn yet.** Why each thing is as it is
stands in *slanted* letters.

## The five steps

| | Costs | From the map | On foot |
| --- | --- | --- | --- |
| 1 lanterns and bunting | $8,000 | strings of flags across, a lantern at every door; cars still | the lanterns come on one after another as one walks under them at dusk |
| 2 tables and a fountain | $14,000 | paving where the road was, a round fountain, cafe tables; **no cars** | sit down anywhere and be brought something; jump in the fountain |
| 3 Saturday market | $20,000 | two rows of striped roofs, one day a week | a stall one can stand behind: hold up what the customer points at |
| 4 buskers | $28,000 | a ring of people round somebody small | who play better the more people listen; pick up the triangle and join in |
| 5 the clock | $40,000 | a big silly clock over the middle | at noon a door opens, and something comes out that shouldn't have been let in there |

$110,000 in all, from 3,000 residents. *The towns measured for `first-ride.md` had $110,000 to $330,000 idle at that size.
The first step is worth having by itself, and costs nobody their way to work.* Given back to the cars, a quarter comes back.

## What it is for

- **The town**: little. Shops along it have a fifth more customers and their land is worth a bit more, homes within a
  short walk are a bit more cheerful, a few visitors a day come to look. A festival, a market and a match crowd go there. *If it paid well,
  everybody would have to have one, and in the same week.*
- **The player**: the first big thing that isn't a building on a plot of its own. It is their street, by the name it had.
- **Two friends**: serve behind one stall together, one takes the order and one hands it over; a busker's band sounds right
  only with two or more in it; and in a friend's city there is another street, with another thing in its clock (the
  city's seed picks it, as with the dig).

## A street closed to cars

This was the risk, and is what has been built: `src/sim/systems/highStreet.ts` (which street, its steps),
`highWays.ts` (what closing it does), figures in `src/data/highStreet.ts`.

**Which street.** The piece somebody points at, and what goes on from it by the same name, 60 to 260 m in all: a street, avenue or
boulevard on the ground, joined to the highway, with three shops on it. Every "no" says why, and most say what to do:

| | |
| --- | --- |
| The only way to anything | "Cars have no other way round: build a road behind it first." Asked from each of its corners to each other, by the arrows, so a way round that runs one way only is half of one. |
| Too many cars for the way round | "3,900 cars a day would go round by Bramble Way, and it can’t take them: widen it, or build another road." |
| A way round of more than a minute and a half | "400 cars a day would drive a long way round: build them a shorter one behind it first." |
| A bridge, the highway, a dirt road, a level crossing | Not these. |
| A tram, a bus stop | "The tram runs here." "Move the stop round the corner first." *Moving them for the player would move the houses' way to work without a word.* |
| A fire station, clinic, depot, landfill, port or base with its gate on it | "The fire station needs this road." |
| The first piece in from the highway | "Everybody drives in here." |

**Who goes where, once it is closed.**

- **Cars** go round. Whoever lives, works or shops there leaves the car at the nearest corner one can also drive home from, and
  walks; the walk is part of their way to work. **Lorries** unload there too.
- **Buses** go round, and no stop can be put on it.
- **Fire engines, ambulances, patrol cars and dustcarts drive in**, to every door, as fast as ever; the tables hop aside.
  *Kept out, there would be houses that nobody comes to. At a walk, as first built, whoever lived there was as good as
  further from the fire station and the clinic, and in 23 small towns they were gloomier for it, about two in a hundred; so
  the walk went.* A dustcart doesn't take it for a short cut; an engine on a call may.
- **Children and dogs** walk along it as fast as ever.

**It can't trap anybody.** Whether it is closed is worked out afresh whenever a road changes. If somebody bulldozes the road
behind it, turns an arrow, or a flood takes it, cars drive along the High Street again until there is another way
round, and then it closes by itself. *A rule that forbade each of those would have had to forbid a flood.*

**Undo, bulldozer, friends.** Every step can be undone and redone. A piece bulldozed is gone from it, all of them and the
town has none. A road built across leaves two halves of it. Two friends who press at the same moment pay once ("That is
paid for already"), and a step can't be undone from under the next one that a friend has paid for. Big projects is the permission.
None in challenges, in scenarios while they are played, in matches or on a map. Saves 38, protocol 19 (37 and 18 are the
mayor's house's: whichever goes out first renumbers the other); a town without one saves, hashes and plays as before.

## What it does to a town, measured

`npx tsx scripts/dev/highstreet.ts <saves> --all` closes each street that could be one, on its own.

RESULTS

## What a phone pays

Nothing yet. For the looks: one set of things a step, merged into one mesh along the street and drawn with the street's
own chunk, so one or two draw calls; people as the crowds of a festival are, inside their cap. Down there they come with a late part, as the
dig does. The first download: some words and the button.

## What the page still has to learn

A closed street is so far only true in the sim. Drawing and walking read one-way roads in `src/render/{traffic,roadShape,roadFlow,roads,roadMesh,turnRound}.ts`,
`src/street/{street,rescue,guide}.ts`, `src/street/jobs/{cityMap,chase}.ts`, `src/tools/roadTool.ts`, `src/ui/Inspector.tsx` and
`src/client/{world,overlay}.ts`; each needs the same look at `RoadSegment.high`. The page knows the marks already.
Whoever drives a car themselves in the street: bollards at both ends, which fold away for a fire engine.

## Not in the first version

- More than one a town, or a street longer than 260 m.
- Shops that grow taller for it. *Growth is the balance of the whole game; a fifth more customers is felt and moves nothing else.*
- Choosing the paving, the colours, the tune.
- Trams down the middle. *Pretty, and every rule above would need a second half.*

## In what order

1. The button on a road's card, the stretch shown before it is paid, its price and its "no" with the place pointed at. Steps 1 and 2 drawn.
2. The market and the stall. 3. The buskers. 4. The clock. Then what the town gains, last, when it can be weighed.

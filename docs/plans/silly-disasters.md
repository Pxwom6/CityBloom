# Silly disasters

A flying saucer and a giant rubber duck (the owner's go-ahead: 24 December 2026). Real disasters in the game's terms:
a warning, something a mayor can do, damage that is repaired and paid for, and a small gain. Nobody is ever hurt.

## The two visits

**The flying saucer** is seen at one in the afternoon and comes at eight in the evening. It drops in, goes once round the
town, then lifts one of each: a clump of trees, a service building's roof (shut for 10 hours), a house for good, a parked
car, a garden shed, and a house that comes back in other colours. The car is put back on the grandest of a few roofs, the
shed in a park or in the road. It presses a crop circle in the nearest open field and leaves. About 70 seconds at 1×.
- *What can be done:* **Lights out** (on its card). Every window and street lamp goes dark, it finds nothing to look at,
  gives back what it has and goes, leaving a small circle. The shops lose $1 an hour for every ten residents.
- *What it leaves:* people come to see the circle for six months (tourism): four times as many for a full one.

**The giant duck** is seen before dawn and comes at eight in the morning: out of the nearest water within a kilometre, or
under a parachute where there is none. It waddles to the nearest park, treading on whatever is under its feet (at most 3
in 100 of the town's buildings, never more than 12; a road is shut for 5 hours, a service building for 8), eats, and goes
back for a swim, or up again by parachute, leaving an egg. About a minute at 1×.
- *What can be done:* **Put out bread** ($1,500, three spreads at most). It goes to the nearest bread there is, also when
  it is already walking. Bread by the shore keeps it out of town; a park near the water does the same for nothing.
- *What it leaves:* footprints and puddles for five months, and itself afloat (or the egg) for four, with visitors.

**No third one.** A yeti, a runaway snowball and a sneezing giant were thought of. Each needed as much work as these two
and was a weaker joke, so the time went into making these two better.

## When they come

- By themselves: disasters on, 2,500 residents, two game years old, 30 months since the last, then one month in 70 for
  each of the two: a visit about every five game years (`npx tsx scripts/dev/silly.ts odds`).
- Never by themselves in a scenario, a weekly challenge, a quick match or the map editor, nor in a city at war or with
  any other disaster going on. Set loose from the menu they are refused in a scenario, a challenge, a match and a raid.
  So nothing that is scored plays otherwise than before, and no older week needs a rule of its own.
- In a co-op city the visit is the city's: everybody sees the same one. Bread is anybody's to put out, against the host's
  spending limit; the lights go with the policies.

## How it is done

- **State.** `SimState.silly` (absent until the first is seen): `coming`, `bread`, `dark`, `last` and the `marks` they
  leave (140 at most). While one is here it is a `Disaster` like the rest, with a `visit`: one act at a time, each with
  its way and its end, so where it is at any tick is a pure function (`sillyAt`) for the sim and the page alike.
- **Dice.** Every roll is a fresh `Rng.fromSeed(seed + what)`; no other system's dice move.
- **Code.** Numbers `src/data/silly.ts`; sim `src/sim/systems/silly.ts`, the duck's way `sillyWays.ts`; commands
  `layBread` and `lightsOut`. Bread is a few stalls that the duck eats, not a building: a plaza that stayed would be
  cheaper than a real one and would outlive its joke.
- **Save.** Still 35: only keys that are absent until used were added (`repairSilly` checks them on load).
- **Protocol.** 11, the same 11 as the builder's and the paints' branches.
- **Drawing.** `src/render/silly.ts` and `sillyModels.ts`, in a late part (`src/late/silly.ts`): the first download stays
  as it was. Every shape is made in code. Moved by the display clock; with less movement asked for they sway and bob
  less, and the lamps and the beam keep still. The view that "Watch it" keeps is `src/client/sillyFollow.ts`: it stands
  far enough off for the whole visitor to fit beside the bars and the card (upright a phone is narrower than the duck is
  long), turns with the duck and lets go when the player moves the map.
- **Card.** `src/ui/Silly.tsx`, one of the cards under the top bar; its words are `src/client/sillyWords.ts`. What the
  card already says isn't said again in a notice.
- **Paper and stickers.** Thirteen stories (`paperStories.ts`), told by what happened (dark, bread, squashed, afloat …). *Mind the duck* is
  on the Disasters page and *Foreign exchange* on the Trade page (the Silly page is full at six). Neither counts for the stickers for real disasters.

## Tools and tests

- `npx tsx scripts/dev/silly.ts <save> ufo|duck [x,z] [--bread x,z] [--dark]`: a whole visit act by act, no screen.
- `npm run build:test && node scripts/dev/sillyshot.mjs <save> <out> ufo|duck act@k …`: pictures of any moment (its head
  comment lists the rest: hour, season, phone, card, bread, dark, calm).
- `tests/silly.test.ts` (whole visits, both levers, repairs, a save in every act, undo, refusals, words), the `silly`
  part of the cross-browser section, `e2e/silly.spec.ts` (from the tool to the end, by mouse and by touch).

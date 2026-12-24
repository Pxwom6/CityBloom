# Paints: colours for a city or a district

A player gives the whole city, or one district, a set of colours: Seaside, Sweet shop, Rainbow, Autumn, Forest, Old Town,
Paper or Neon Night. "As built" is the mix there always was, to the pixel, and what every city starts in (Ashton, drawn by the build before and by this one, by day and by night:
not a pixel different but for the chimneys' smoke). Pictures:
`docs/screenshots/new-buildings/paints-*.jpg`.

**Shipping:** the command `setPaint` takes the multiplayer protocol to **11**. The branch `builder` takes 11 as well, for
its recipes: the two must ship together, as one version 11. (Merging: keep both lines of the comment above
`PROTOCOL_VERSION`; the three tests that name the number want 11 either way.) A shared city needs both players on 11. A
region still takes 5 to 11, and an older page visiting a painted city sees it as built.

## What a paint does

- **Colours only.** A building keeps its shape, its place and which way round it stands. No money, no rule, no effect on
  growth (tested: a painted town and its twin grow to the same hash).
- **Homes, shops, offices and works** take it, each with colours of its own where the set gives them, so a street still
  says what it is. **Services, landmarks, big projects, war buildings, stations and players' own keep theirs.** A fire
  station is found by its red, a landmark is known by its colours, and what somebody built is theirs.
- **Showpieces** change only where the game repaints them already. A giant apple stays red in every town.
- **Which parts**: walls, second walls, roofs, awnings and signs (what the game repaints for each copy anyway), doors, and
  plain white trim in Neon Night (Old Town warms it a little). Glass, lit windows, frames, wood, metal, accents and
  gardens stay.
- **Walls keep their tone.** The buildings are designed in pale, sunny or brick; a set gives colours for each, so a tall
  tower meant to be pale stays pale. Painting every wall from one list made towers shout.
- **Neon Night shines.** Its trim, signs, awnings and doors glow in their own colours once it is dark. No other set does.

## How it stays readable (tests, not opinion)

`tests/paints.test.ts` goes over every look of every lot a zoned building can stand on, in every set:

- Roof, door, awning and sign stand clear of the wall behind them by a sum over the two colours (`apart`, whole numbers).
- Every wall stands clear of its windows' glass, by more than some do as built. This caught blue walls in Neon Night
  that hid their windows.
- Two looks that differ as built differ in every paint, and no look in one paint is the same as one in another. So
  touching neighbours stay different, also where two districts meet. Where the wheels came round to the same colours, a
  design's later look is moved on until it is new.
- An empty building is still grey and dark, a burnt one darker, in all eight.

## Where it is chosen

- **The city: City panel, Paint** (the skyline button, or P). It is the panel about the whole city, one press from the
  map. A tip says so once a town has 800 people. To fit six tabs on a phone, *Achievements* is now *Awards*.
- **A district: the Districts panel, Paint it.** The panel then shows the colours alone, moves the district into view and
  takes the tint off the ground, because the tint hid the very thing being chosen.
- **A card is a small block of real buildings in that paint** (`toyScenes.ts`, drawn once, when first asked for).
- **A press tries it on**, on this page alone: nobody else in a shared city sees it, and nothing is saved. A second press on
  the card, or *Keep*, makes it the city's. *Put it back*, Escape, another tab or closing the panel takes it off.
- Arrow keys go from card to card and try each. Undo and redo work as for other work.

## Where it is kept

- `SimState.paint` for the city and `District.paint` for a district. Neither key is there until it is used, and a choice
  taken back leaves none. So the **save version stays 35** and no golden moved.
- A district has three states: no key (it wears the city's), `'built'` (as built inside a painted city), or a set.
- **Read like a stranger's data**: a paint this version doesn't know is dropped on load, and that place is as built.
  Saved again here, it is gone. The other way, refusing the save, would cost a player the city for a colour.
- **An id is never used again** for another set: it is written in saves.
- **Permission**: the same as a district's rules (`policies`).
- **Weekly challenges before week 56 refuse it**: pages from before would throw such a run off the board.

## How it is drawn

- `src/data/paints.ts` names the sets; `src/render/paints.ts` holds their colours and picks for each copy, in whole
  numbers, so every browser gives the same (`tests/lockstep/paintSection.ts`, in the cross-browser test).
- Looks are cached per design and paint. All paints of a look share every array but the colours (`share` in
  `handmade.ts`), and paints nothing wears any more are let go (`keepPaints`).
- `src/render/paintwork.ts` paints a 128 m block at a time, nearest first, 4 ms a frame at most. A building wears the old
  paint until its block's turn comes.

## What it costs

`npx tsx scripts/dev/paintcost.ts <city>` (24 December 2026, the owner's Mac, medians of three, as built against painted):

| City | Time to open | JavaScript heap | Arrays | On the GPU |
| --- | --- | --- | --- | --- |
| Town20k | no slower | +0.8 to +1.5 % | the same | the same |
| 100k bench city | -2 to +3 % | +0.7 % | the same | the same |

A frame's own work is 1.2 to 1.7 ms either way, which is within the noise. With `--repaint`, on a phone's screen with the
processor slowed four times: Town20k is painted in 1 s and the 100k city in 2.6 s, and no frame took longer than 33 ms. The
first download grew by 6 KB of 1,279.

## What comes next

- **Dressing up for seasons** (lights in December, pumpkins in October): shapes, not colours, so it wants small extra
  pieces per design, placed from the kit's own anchors (doors, eaves), and a switch for calm players. The calendar is in
  the sim. The block-by-block painter can put them up and take them down.
- **A paint of the player's own**: a set is eight short lists of colours. A screen could let a player pick five and work
  out the rest, passing each through the same sums. It would be kept in the city as its colours, not as an id, checked on
  load like a recipe, and would need a protocol of its own. Friends would see it; a few colours need nobody's approval first.
- **Services in a paint** (a seaside fire station) would need each one looked at by hand.

## A note for CLAUDE.md

Not added there from this branch, to keep it out of the way of the others. One bullet would do:

> **Paints:** sets in `src/data/paints.ts` (ids are for ever), colours in `src/render/paints.ts`, painting in
> `src/render/paintwork.ts`; the command is `setPaint` (absent state until used, save v35, protocol 11 shared with the
> builder). A new set or colour must pass `tests/paints.test.ts`. Pictures: `scripts/dev/paintshot.mjs` (a view in each
> paint) and `paintuishot.mjs` (choosing one); costs: `paintcost.ts`. Test API `getPaint()`, `tryPaint()`. E2E
> `e2e/paints.spec.ts`. Plan and reasons: `docs/plans/paints.md`.

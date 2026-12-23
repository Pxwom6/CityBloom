# New buildings: every model made again

The first four are done: a house, a shop, a tower of flats and a factory. Old and new, side by side:
`docs/screenshots/new-buildings/sheet.jpg`. **No building in the game has changed yet**: the new models wait in
`assets/models/next/`, and only a build made with `MODELS_NEXT=1` shows them.

## What was weak, and what changed

The old models are plain boxes with small windows stuck on, one colour from top to bottom, thin flat roofs and dull
reds and beiges, so a row of them looks the same. The new ones have an outline of their own, a foot, a middle and a
top, windows set in deep frames, tiled roofs with thickness, and one thing to remember each: a corner turret, a giant
apple, iced tiers with a pointed hat, a banded chimney and a cog.

**Colour did as much as shape.** The game repaints walls for each copy, but its pastels turn grey in daylight. There is
now a sixth, sunny set (rose, honey, lagoon, periwinkle, pistachio, apricot). No earlier building takes it (tested).

## The kit

`src/models/kit/`: 57 pieces on nine shelves.

| Shelf | Pieces |
| --- | --- |
| Walls | wall block (square, cut or round corners), gable, stepped gable, band, pier, panel, icing drips, column, round tower, clock |
| Windows | window (3 tops, 5 frames, 5 kinds of bars), round window, long window, bay, flower box |
| Doors | door, porch, canopy, roller door, steps |
| Shopfronts | shopfront, awning, sign board, giant sign (fruit, cup, cog, loaf, star), fruit and vegetables |
| Roofs | pitched, hipped (bell and mansard too), lean-to, saw-tooth, tower roof, dome, flat with parapet, dormer, chimney |
| Rooftop | hedge, water tank, air unit, vent, solar panel, roof light |
| Balconies, garden, industry | balcony; ground, hedge, fence, low wall, planter, flower bed, parasol, tree; chimney, tank, duct, dock, crates, barrels, heap |

A building is a **recipe**: a list of pieces with places and settings, 2 to 10 KB of plain data. `readRecipe` takes one
from anybody and brings every value into range, so the building maker can save and share the same thing.

- `npx tsx scripts/kit/build.ts [ids]` writes the models; `npm run models:check -- assets/models/next --strict` checks them.
- `kitshot.mjs`, `kitstreet.mjs` and `kitsheet.mjs` in `scripts/dev/` take the pictures, old and new from one camera.
  Keep the two builds they compare outside iCloud: it makes copies of files as they change.

## Rules for good looks

1. **One idea a building**, seen in its outline from far above. If it can't be named in three words, start again.
2. **A foot, a middle and a top**: plinth or shopfront, then walls, then a cornice or eaves that stand out.
3. **Break the box once**: a turret, a stepped front, a lean-to, a tier. Twice is clutter.
4. **One sunny colour, one calm one, white trim**, and a roof that never matches the walls.
5. **Fewer, larger windows** in deep frames. Towers use flat frames and get their depth from piers.
6. **Spend triangles where people look**: front, roof and corner first; the back gets a door and a window.
7. **Look at six paints, the back, the night and the skyline** before calling it done, then stand it in the street.

## The download: ship recipes, not meshes

The models file is **527 KB** as it travels (gzipped). Fifteen per cent more is 606 KB.

| | Now | The new way |
| --- | --- | --- |
| The four samples as meshes | 6.6 KB | 13.5 KB |
| The four samples as recipes | | **2.6 KB** |

- **As meshes, about 45 new buildings reach the limit.** Packing the file more tightly (1 cm steps; measured, today's
  file falls to 376 KB) makes room for about 120. Neither reaches 300.
- **As recipes, all 318 should come to about 250 KB**, the kit's 29 KB of code included: half of today. That is an
  estimate from four; measure it again after the first batch.
- The game would build each design the first time a city needs it, in a worker, and keep it on the device. Players' own
  models already go through that check and conversion in the browser. It takes 11 to 24 ms a design on this Mac. **A
  phone has not been measured**, and must be before this is settled.

So the first job, before any batch, is that loader. If it disappoints, use the tighter packing and remake the 120
buildings seen most.

## Triangles

| The four together | Old | New |
| --- | --- | --- |
| In the file (budget 5,000) | 2,742 | 4,940 |
| Close up | 3,024 | 4,924 |
| Far | 2,638 | 3,565 |
| Skyline | 1,090 | 2,543 |

In the 100,000-people city the four add 3 % to the buildings on the skyline (832,000 to 858,000 triangles). All 300 made
this way could **double** it, which phones would feel. So, also before the batches, the conversion should leave piers,
icing and roof hedges out of the skyline (the tower falls from 1,346 to about 760), and every building keep to 1.3 times
its old skyline. It should also draw a frame round far windows as one flat card: today white frames vanish at about
200 m, in old and new alike. Frame times have not been measured yet.

## The batches

One file a building, named as its model, so nobody shares a file: `src/models/recipes/<id>.ts` and its `.glb`.

| Batch | Buildings | | Batch | Buildings |
| --- | --- | --- | --- | --- |
| 1 Houses | 26 | | 6 Shopping and office towers | 33 |
| 2 Terraces and flats | 27 | | 7 Small works and farms | 29 |
| 3 Towers of flats | 32 | | 8 Factories | 35 |
| 4 Small shops | 24 | | 9 High-tech | 27 |
| 5 High streets | 27 | | 10 City buildings and add-ons | 54 |

The 21 war buildings come last, in their own file as now. Batches 1, 4, 5 and 8 first: they are what towns are made of.

The kit stays still while batches run. Whoever needs a new piece adds it to their batch's own shelf file, made empty
beforehand; the pieces worth keeping move into the kit between rounds. Each batch ends with a sheet like the first, and
one person looks at all of them side by side so that no two buildings share an idea.

### Batch 1, the houses, as made

All 27 are in `src/models/recipes/`, on their own shelf of pieces (`src/models/kit/shelves/houses.ts`: whole roofs, an
upturned boat, windmill sails, a lantern, an observatory dome, battlements, arches, a curly gable, timber beams, verandas,
a glasshouse, a framed window wall, pillars and garden bits). Pictures: `houses-sheet.jpg`, `houses-street.jpg`,
`houses-above.jpg` and `houses-night.jpg` in `docs/screenshots/new-buildings/`.

| The houses together | Old | New |
| --- | --- | --- |
| In the file (budgets 22,800) | 12,356 | 19,187 |
| Close up | 10,722 | 19,109 |
| Far | 6,406 | 10,127 |
| Skyline | 3,138 | 3,478 |

- **Six designs fill the towns** (R001 to R001-3, R003-2 to R003-4 in poor ones, R013-2 to R013-4 in middling ones), and
  the 16 m wide and rich ones hardly ever stand. So the plain houses have the common names and the showpieces the rare
  ones. Count a batch's designs in real cities (`modelcensus.mjs`) before giving out the ideas.
- On the skyline a part is kept whole or left out whole. Split what may go (a pillar's foot and head, a gable's rim, each
  tooth of a battlement) from what must stay, and give a dormer or attic gable at least 3.25 m by 2.25 m, or its roof is
  left standing over a hole.
- `scripts/dev/housestreet.mjs` stands streets mixed as real towns mix them (`--mix poor`, `middling`, or by hand), and
  `scripts/dev/housesheet.mjs` makes a sheet of old beside new for any list of designs.

### Batch 8, the factories, as made

All 36 are in `src/models/recipes/`, on their own shelf of 51 pieces (`src/models/kit/shelves/factories.ts`: sheet roofs
in three shapes, bottle ovens, a fire mouth, vats, coppers, bells, a gantry, a race track, a robot, an airship and a
giant one of most things a factory makes). Pictures: `factories-sheet.jpg`, `factories-street.jpg`,
`factories-above.jpg` and `factories-night.jpg` in `docs/screenshots/new-buildings/`.

| The factories together | Old | New |
| --- | --- | --- |
| In the file (budgets 69,000) | 31,837 | 44,856 |
| Close up | 27,297 | 44,778 |
| Far | 21,452 | 28,656 |
| Skyline | 12,862 | 13,863 |

- **Every works makes one thing, and shows it from above**: a reel on the thread mill, pencils along the pencil mill, a
  race track round the car works' roof. Heavy works smoke, light works are bright and sheeted, high-tech ones are white
  with glass, lawns and solar panels.
- **Eight designs are nine in ten of the factories in ordinary cities** (I101 to I101-3, I111 to I111-3, I113-2 and I113-3), so
  those are the calm ones. No high-tech design but two copies turned up in 22 saved cities: they carry the showpieces.
- **On the skyline the saved cities' factories cost 1.4 times what they do now**, most of it the old brickworks, the
  sample (685 against 236), which is also the one worn most. It is the first to simplify if skylines need the room.
- A part too fine for the distance is called `tile` (`FINE` in the shelf): the far and skyline versions leave it out
  whatever its size. Seams, drips and rims are.
- The game repaints walls, roofs, awnings and signs from palettes. A colour that means something (copper, chocolate, a
  red magnet) goes in `accent`, `wood` or `metal`, which stay as given, or in a colour no palette is near.
- `scripts/dev/kitreview.ts` photographs any designs from the front, above, behind, at night and on the skyline, in any of
  their paints. `housestreet.mjs` takes `--mix works` and `--mix allworks`, and says when the game gave a building
  another look than the one asked for.

## Three ideas for skins

| Skin | What it is | Cost |
| --- | --- | --- |
| **Paints** | A city or district picks a set: Seaside, Sweets, Brick and slate. | Next to nothing: a small table for all buildings, no more triangles. The game already paints each copy. |
| **Dressing up** | Snow on roofs, lights along eaves, pumpkins by doors, for a season. | Pieces added by rule, since the kit knows where eaves and doors are. Perhaps 50 to 150 triangles a building, close up only, and a rebuild of the designs on show when the season turns. |
| **Styles** | The same building in Old Town, Modern or Seaside: gables, windows and roofs swapped for others. | About 1 KB a style, but memory for each style in use, and somebody has to look at every building in every style. |

Paints first: cheapest, and it shows at once.

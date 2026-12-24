# New buildings: every model made again

All 318, and the 21 war buildings, are made again and are the game's own since 24 December 2026. Old and new, side by
side: the sheets in `docs/screenshots/new-buildings/`. A build made with `MODELS_NEXT=0` still shows the old ones, whose
files stay in `assets/models/`.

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
  The war buildings' are in `assets/models/next/war`, which plain `npm run models:check` covers too.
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
| 3 Towers of flats | 33 | | 8 Factories | 35 |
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

### Batch 5, the high streets, as made

All 27 are in `src/models/recipes/` (C101 to C123-4), on a shelf of their own (`src/models/kit/shelves/highstreet.ts`, 25
pieces, each with an id starting `hs_`). Pictures: `highstreet-sheet.jpg`, `highstreet-street.jpg`, `highstreet-night.jpg`
and `highstreet-above.jpg` in `docs/screenshots/new-buildings/`.

| The high streets together | Old | New |
| --- | --- | --- |
| In the file (budgets 43,300) | 24,645 | 30,464 |
| Close up | 22,903 | 30,404 |
| Far | 16,825 | 20,706 |
| Skyline | 10,243 | 11,268 |

- **Quiet ones where they stand most.** Of the 27, only those on 16 by 16 m lots stand in ordinary cities, and two stores
  (C113-2 and C113-3) are most of what a city of 100,000 has. They are the three-arch emporium and the mansard-roofed store:
  handsome, and happy to be repeated. The strongbox, the theatre, the bottle, the dome and the music hall have the names that
  only a rich town, or a big lot, ever sees.
- **A street has shared lines**: shop windows end and awnings start at 4 m in every one of them, terraces stop at about
  11 m, offices at 14.5 m and stores at 19 to 21 m, and fronts stand 1.75 m back from the pavement's edge. The terraces fill
  their 16 m and keep plain side walls, so that they join up.
- Ten of them use more than 1.3 times the old one's triangles on the skyline (1.32 to 2.3 times: `HEAVIER` in
  `tests/kitHighStreets.test.ts`). The old ones there were boxes of 150 to 270 triangles. All 27 together use 1.1 times.
- A part that reaches to within 0.4 m under one the skyline keeps is taken for what holds it up, and is kept too: an awning
  just under a bay window brought all its stripes along. Leave a gap, or start the upper one higher.
- Two flat faces in one plane flicker. Places snap to 5 cm, so a wall meant to end at 6.225 m ends at 6.25 and swallows the
  window frames on it: keep a block's middle and half its depth on whole steps, and stand a tower 10 cm proud of its corner.
- `housestreet.mjs` now takes any building in `--rows`, and both it and `housesheet.mjs` take `--far` for tall ones.

### Batch 2, the terraces and flats, as made

All 27 are in `src/models/recipes/`, with a shelf of 27 pieces (`src/models/kit/shelves/flats.ts`: balconies with a
floor, a front and a door behind, tea cups, drawers, a paper-fan front, curved fronts, a zigzag stair, stoops, an archway,
a bridge, a hoist, shipping boxes, pointed lace windows, cornices, rims, a stepped gable, a mansard for a row, chimney
stacks, shutters and hanging plants). Pictures: `flats-sheet.jpg`, `flats-street.jpg`, `flats-above.jpg` and
`flats-night.jpg` in `docs/screenshots/new-buildings/`.

| The terraces and flats together | Old | New |
| --- | --- | --- |
| In the file (budgets 40,600) | 26,342 | 37,284 |
| Close up | 22,729 | 37,176 |
| Far | 12,849 | 19,616 |
| Skyline | 5,383 | 5,704 |

- **Three designs fill the towns**: R113-2, R113-3 and R113-4 stand on some 460 lots in the five cities counted, always two
  abreast, then R103, R103-3 and R103-4, then the three R101s. They are the quiet, handsome ones. The rich ones (R12x) never
  stood once.
- Eight need more than 1.3 times the old skyline (`HEAVIER` in `tests/kitFlats.test.ts`): R102-2 and R123-3 by a good way,
  for their drawers and their balconies, and neither is common; the other six by at most a tenth.
- Narrow flats stand wall to wall, so the walls between are plain, 8 m wide only in a slab 1 m deep at the front, and the
  body behind is 7.5 m, which leaves room for side windows. The back steps down to a lower wing: from above, half of every
  street is backs.
- A colour the game never repaints (`accent`, `door`) is the same on every copy. Keep it to doors and small things on a
  common design: teal shutters and teal cornices ran through the whole town until they took the awnings' colour and white.
- `scripts/dev/housestreet.mjs --mix flats` mixes them with houses and corner shops; `--far` and `--aim` fit tall ones
  in the picture. `housesheet.mjs --tall 1.2` makes taller pictures.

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

### Batch 3, the towers of flats, as made

All 33 (the sample tower among them, its balconies now built in) are in `src/models/recipes/`, on their own shelf of
pieces (`src/models/kit/shelves/towers.ts`, ids starting `tow_`). Pictures: `towers-sheet.jpg`, `towers-street.jpg`,
`towers-night.jpg`, `towers-above.jpg` and `towers-above-night.jpg` in `docs/screenshots/new-buildings/`.

| The towers together | Old | New |
| --- | --- | --- |
| In the file (budgets 81,000) | 70,176 | 68,097 |
| Close up | 67,178 | 68,131 |
| Far | 52,988 | 54,893 |
| Skyline | 28,751 | 30,243 |

- **Five designs fill big cities** (R213 to R213-5: a garden staircase, a slanting glass top, a tall old roof, two slipped
  slabs, a lantern). They are the quiet ones, and together weigh less on the skyline than the five before (4,618 against
  5,476). The showpieces (bookshelf, green hill, twist, planet, tulip, moon gate, pool, trays) wear the names that hardly
  ever stand.
- Twelve pass 1.3 times their old skyline, up to twice for the simplest: the old ones had few windows at the back. They
  are listed with their limits in `tests/kitTowers.test.ts`.
- `tow_floors` is walls and all their windows in one piece: any plan, a window every so far, and frames, bars, piers or
  strips. A window 1.75 m high leaves its frame off the skyline; at 2 m it keeps it and costs twice as much.
- Glass named `sky_lobby` lights as one lamp nearly every night, which suits a crown.
- What should vary from copy to copy (a tulip, a planet, a tall roof) takes a colour the game repaints (`wall_alt`, `sign`,
  `roof`); an `accent` is the same on every copy, and a street of them shows it.
- `scripts/dev/towerstreet.mjs` stands a district: towers mixed as cities mix them (`--mix city`, `poor`, `rich`, `show`)
  with the houses and small shops. `scripts/dev/towersheet.mjs --tall 1.5` frames towers.

### Batch 6, the shopping and office towers, as made

All 33 are in `src/models/recipes/`, on their own shelf of pieces (`src/models/kit/shelves/offices.ts`, 41 of them, ids
starting `off_`). Pictures: `offices-sheet.jpg`, `offices-street.jpg`, `offices-night.jpg` and `offices-above.jpg` in
`docs/screenshots/new-buildings/`.

| The towers together | Old | New |
| --- | --- | --- |
| In the file (budgets 80,400) | 57,238 | 37,136 |
| Close up | 57,178 | 37,896 |
| Far | 39,949 | 37,190 |
| Skyline | 31,251 | 24,040 |

- **Five designs fill ordinary cities** (C213 to C213-5: a tuning fork, a butterfly roof, a comb of white blades, a page
  with its corner turned down, a crown). Together they weigh 4,924 on the skyline against 6,686. The rich towers (egg,
  lipstick, sail, shopping bag, needle, bishop, crystal, hourglass, pyramid) hardly ever stand: the showpieces are there.
- Every one keeps to 1.3 times its old skyline before the conversion has to leave anything out (`tests/kitOffices.test.ts`),
  because a tower's floors are one box with panes hung on it, and no window has a frame of its own.
- **Look at a city's mix, not only at one of each.** The crown was gold over plum glass, and lovely; with seven in one view
  it was all anyone saw. It is white now, with gold only on its balls. And three of the five had green glass: glass keeps
  the recipe's colour on every copy, so the towers that stand together most need one each.
- About three heights (38, 58 and 94 m) for nearly all of them hold a district together, whatever stands on top.
- `off_floors` hangs panes on any plan: square, cut, round or tube, leaning or tapering, in a pattern (a chequerboard, a
  few blind bays), with piers. A pier stands out 0.45 m at most: at 0.5 m the skyline keeps its sides, and it costs three
  times as much.
- Glass named `shop_lantern` (`LAMP` in the shelf) is lit nearly every night: crowns, signs, the eye of a sign.
- `scripts/dev/towerstreet.mjs --of offices` stands a downtown of them among the high streets (`--views downtown,above`).

### Batch 7, the small works and farms, as made

All 29 are in `src/models/recipes/` (I001 to I023-4), on their own shelf of 38 pieces (`src/models/kit/shelves/works.ts`,
ids starting `work_`). Pictures: `works-sheet.jpg`, `works-street.jpg`, `works-night.jpg` and `works-above.jpg` in
`docs/screenshots/new-buildings/`.

| | What each makes | How a child knows it |
| --- | --- | --- |
| Heavy (I00x) | Blacksmith, candles, hops, boats, stoves, coffee, matches, smoked fish, kettles, cider | big black anvil; candle for chimney; two white cowls; hull on blocks; pot-bellied stove; giant coffee mill; giant open matchbox; two hung fish; giant whistling kettle; crate of apples |
| Light (I01x) | Dairy, bicycles, flowers, guitars, eggs, pumpkins, honey, flour, quilts, strawberries | cow-patched roof; bike on roof; rainbow flower rows; guitar lying down; open egg box; giant pumpkin barn; bee on beehive; big water wheel; patchwork quilt roof; three strawberry tunnels |
| High-tech (I02x) | Spectacles, microscopes, games, printed houses, watches, submarines, potions, seeds, telescopes | building wears glasses; giant white microscope; giant game controller; house being printed; giant wristwatch; yellow submarine pool; giant bubbling flask; giant potted seedling; telescope on tripod |

| The small works together | Old | New |
| --- | --- | --- |
| In the file (budgets 31,000) | 17,176 | 25,626 |
| Close up | 14,721 | 25,570 |
| Far | 11,199 | 17,670 |
| Skyline | 7,114 | 6,926 |

- **Eight designs are nearly all a town ever sees** (I001 to I001-3, I011 to I011-3, I013-2 and I013-3 in 22 saved cities),
  so those are the farms, the forge, the mill and the workshops. None of the nine on lots 24 m deep, nor any
  high-tech one but the seed lab, stands more than once: they carry the showpieces.
- None passes 1.3 times its old skyline. As the saved cities wear them they cost 1.04 times the old ones there, and 2.2
  times close up.
- **A thing that means its colour must not take a role the game repaints.** The bee stood on `sign` and came out red in one
  paint and green in another. Bees, pumpkins, the submarine and the flower farm's rows are `accent`, `wood`,
  `metal` or `trim`.
- A big thing made of thin parts (a bicycle, a water wheel, a coffee mill's crank) is dropped whole from the skyline, and
  leaves a bare shed. `drawn()` in the shelf gives each part its own version close up, from afar and on the skyline, so a
  stand-in of a few faces stays. A stand-in for a chimney must not be called `smoke_stack`, or the works smokes twice.
- Lamps that aren't windows (a flame, a dial, a flask) go in `shop_glass` with `shop`, `door` or `lobby` in the part's name:
  the game lights those nine nights in ten. `tests/kitRecipes.test.ts` counts such panes for these one-storey works, as it
  does for the small shops.
- Half of what a player sees from above is backs. Every one has a way in behind, and a barn's back gable wants its own
  windows, or it is a blank wall across the garden from somebody's house.
- `housestreet.mjs` takes `--mix young` (the edge of a young town), `small` and `allsmall`; `housesheet.mjs` takes
  `I002:2=Boat builder` to pick which look is shown.

### Batch 10a, services, learning, parks and sights, as made

All 24, on their own shelf of 32 pieces (`src/models/kit/shelves/civic.ts`, ids starting `civ_`). Pictures:
`civic-sheet.jpg`, `civic-street.jpg`, `civic-night.jpg` and `civic-above.jpg` in `docs/screenshots/new-buildings/`.

| The 24 together | Old | New |
| --- | --- | --- |
| In the file (budgets 54,500) | 32,268 | 38,048 |
| Close up | 28,219 | 38,024 |
| Far | 18,491 | 33,299 |
| Skyline | 12,807 | 15,764 |

- **Three wide sites:** the university (64 × 48 m), the garden expo (144 × 112 m) and the convention centre (120 × 80 m).
  The game's own recipes may be 300 m a side; a friend's may be no bigger than its lot (`readRecipe(data, lot)`).
- **What makes them one city's:** white stone, copper-green roofs, gold on top, and the city's flag (gold, a white star)
  on all but the duck pond. Colour tells them apart: blue police, red fire, tan clinic, yellow and red primary, brick
  high school, pink hotel, coral shell.
- **The health sign is a white cross on a red heart.** A red cross on white belongs to the Red Cross, and games are asked
  not to use it. From above the hospital is a green cross with a red helipad.
- Three colours joined the kit because the game repaints the usual ones: `lemon`, `poppy` and `flamingo`.
- **Add-ons:** every one now stands in its own back corner at full size (`tests/kitCivic.test.ts`); most of the old
  buildings had no room there, and the game shrank theirs or moved them. Keep x and z clear there from 0.25 m outside it.
- **Festivals** are set out on the parks by hand (`FREE` in `src/render/festivalPlan.ts`): the same test keeps that ground
  free, and the large park's bandstand under its band.
- What the game drives by name: `wheel_rotor` turns the wheel (its gondolas hang in groups of their own), and
  `clock_hand` is a hand.
- A recipe's skyline is judged by its shadow in half metres: things under 25 cm (a pond, a kerb) never count, so a low park
  needs its few tall things kept.
- The convention centre's words in the game still speak of a long wave roof (`src/data/projects.ts`): change them when
  the shell goes in.
- `scripts/dev/civicstreet.mjs` stands the town centre (`--town file.json` for another, `--look` for another view);
  `scripts/dev/civicshots.ts` shoots each from every side, with its add-ons (`clinic+ward`), close to one of them (`#1`),
  at a stage of building (`convention@1`), or old beside new (`--sheet`).

### Batch 10b, power, water and waste, as made

All 14 and the extra truck's garage, on their own shelf of 32 pieces (`src/models/kit/shelves/utility.ts`, ids starting
`util_`). Pictures: `utility-sheet.jpg`, `utility-street.jpg`, `utility-night.jpg` and `utility-above.jpg` in
`docs/screenshots/new-buildings/`.

| The 15 together | Old | New |
| --- | --- | --- |
| In the file (budgets 31,100) | 17,904 | 25,641 |
| Far | 13,789 | 22,353 |
| Skyline | 11,223 | 7,196 |

- **Each is one toy, blown up.** Coal, a sooty giant with a fire in its mouth; gas, a cooker with its ring alight; nuclear,
  two towers with clouds on top; wind, a pinwheel; solar, daisies; the solar tower, a smiling sun; the pump, a garden tap;
  the river pump, a bucket wheel on a pier; the outflow, a slimy pipe; sewage treatment, a bubble bath with its tap and
  ducks; the septic tanks, a privy with a moon in its door; the landfill, a mountain of things thrown away; recycling,
  three bins with their lids up; the incinerator, a claw machine; the garage, a shed with a bin's lid for a roof.
- **Clean or dirty shows.** The clean ones are white stone and copper green with the city's flag; coal, the outflow, the
  septic tanks, the landfill and the incinerator are brick, rust and soot and fly none. The wind turbine and the groundwater
  pump are clean but have no flag: one has no room for it, the other no triangles.
- **Two wide sites:** nuclear (56 × 64 m) and the solar tower (128 × 128 m).
- **What the game drives, and what proves it** (`tests/kitUtility.test.ts`, and pictures looked at): smoke starts at the top
  of each `smoke_stack` (coal 2, gas 2, incinerator 1); the landfill's heap is the `mound` group, tried at 0, ¼, ½ and
  full; the sun is the `receiver`, which arrives last as the tower is built; panels and mirrors never light.
- **The wind turbine's blades still don't turn.** The old ones didn't either: the game has nothing that turns them. The
  pinwheel is a group named `rotor`, so it can be found; whoever turns it must do so round the hub, not the group's origin.
- **What lights up is one pane at every distance.** The game rolls for each pane, once, by the building's number. The sun
  first had a simpler pane for afar, with a roll of its own: dark close up, lit from the hill. A test holds this now.
- **One sun in ten is dark for good**, by that same roll (the night picture shows one of the nine). The old tower never lit
  at all. A lamp that always burns is the `light` colour, which the checker allows on war buildings only: opening it to
  the city's own buildings would settle it, for the gas ring too.
- Names matter from afar: parts called `bin…`, `bench…`, `tile` or `valve` are left out of the distant versions, so the
  giant bins' own parts are `tub_…`.
- The river pump's wheel and the outflow's mouth are at the back, over the water, as the old ones were. From the road the
  outflow is mostly pipe.
- `civicstreet.mjs --town` takes `{ land, streets }` now: the map editor's brushes shape a river or a hill first, and the
  town is founded on that map. `scripts/dev/utility-edge.json` is this batch's town; `landfill%0.9` is how full it is (in
  `civicshots.ts` too), and `--look` takes how far down the picture its middle sits as a seventh number.

### Batch 9, the big works and high-tech, as made

All 27 are in `src/models/recipes/` (I201 to I223-4), on their own shelf of 39 pieces (`src/models/kit/shelves/tech.ts`,
ids starting `tech_`). Pictures: `tech-sheet.jpg`, `tech-street.jpg`, `tech-night.jpg` and `tech-above.jpg` in
`docs/screenshots/new-buildings/`.

| | What each makes | How a child knows it |
| --- | --- | --- |
| Heavy (I20x) | Paper, barrels, sardines, tiles, cement, ships, tubas, scrap cars, diggers | paper roll roof; half-sunk giant barrel; opened sardine tin; giant lapped tiles; tipped cement mixer; half-built ship; smoking giant tuba; arcade claw machine; giant yellow digger |
| Light (I21x) | Dice, envelopes, bubble gum, toothpaste, soap, balloons, suitcases, accordions, xylophones | windows as pips; sealed envelope roof; giant gumball machine; squeezed toothpaste tube; overflowing bubble bath; balloons lift roof; strapped standing suitcase; folded bellows middle; graded rainbow bars |
| High-tech (I22x) | Computers, wind, food, dinosaurs, genes, light, weather, gyroscopes, a moon base | open laptop building; giant fan mouth; spiralling round gardens; hatching baby dinosaur; twisting DNA ladder; prism splits rainbow; cloud-topped tower; nested spinning rings; domes joined by tubes |

| The big works and labs together | Old | New |
| --- | --- | --- |
| In the file (budgets 77,600) | 34,518 | 48,452 |
| Close up | 29,152 | 48,527 |
| Far | 22,131 | 33,759 |
| Skyline | 14,507 | 9,787 |

- **What cities wear decided who is calm.** In 24 saved cities the light works stand on nearly every big lot (I211 99
  times, I213 96), then the paper mill and barrel works (I201, 46). Those are single shapes in one paint: a die, an
  envelope, a suitcase, an accordion, a barrel, a roll of paper. I203, I212 and I223 stand three to nine times, and I202, I221
  and I222 never do: they carry the showpieces (shipyard, claw machine, dinosaur, moon base).
- None passes 1.3 times its old skyline. As those cities wear them they cost 0.6 times the old ones there, and 1.8 times
  close up.
- **What a street of them taught.** A white roof with a blue flap was the loudest thing in town once four stood in view, so
  the envelope's flap now takes its own walls' colour. The accordion lost its yellow rims. The xylophone's sheds became
  four workshops that step back with the bars.
- **Signs that mean something else.** The seal and the laptop's badge were hearts, which here mean health; they are stars,
  and never a red one on its own. Nothing in the batch is a weapon, has letters or shows a brand.
- An open shape (a horn, a tray, half an eggshell) must be closed or have its inside made as well, or the check reads it as
  inside out. The tuba's bell, the sky farm's trays and the shell all failed first.
- `turret`'s radius is to its flats, so windows sit exactly at it. A `row` follows its piece's turn. A `window_band` can't
  stand inside a `window` group.
- **One window group for each lit pane** of a dome, and the skyline's panes in groups of their own: a group is measured
  whole, and longer than 4.5 m it is cut into runs, differently in the file and in the game.
- Keep one or two marks of the thing on the skyline: without its hoops the barrel was a brown hill.
- `housestreet.mjs` takes `--mix edge` (a grown city's edge: these among factories, small works, flats and houses, as often
  as they stand) and `allbig` (one of each); both want `--apart 84`.
- **The three weakest.** The sardine tin: its fish show only from above, and from the street it is a rounded box. The light
  lab: from half the corners the prism hides its rainbow. The envelope: from behind it is a plain white roof.

### Batch 10c, transport, digging and the big projects, as made

All 15, on their own shelf of 43 pieces (`src/models/kit/shelves/transport.ts`, ids starting `move_`). Pictures:
`transport-sheet.jpg`, `transport-street.jpg`, `transport-night.jpg`, `transport-above.jpg` and, by its railway, its
sea, its planes and its crowd, `transport-in-the-game.jpg`, in `docs/screenshots/new-buildings/`.

| Building | How a child knows it | Old file | New file | Budget | Old skyline | New |
| --- | --- | --- | --- | --- | --- | --- |
| Bus depot | the depot is a giant bus | 912 | 902 | 2,000 | 244 | 312 |
| Its extra bay | a little bus beside it | 144 | 378 | 400 | 76 | 44 |
| Railway station | great glass arch, clock | 1,136 | 2,452 | 2,500 | 376 | 487 |
| Tram depot | roundhouse with a turntable | 1,052 | 1,840 | 2,500 | 418 | 536 |
| Rail freight terminal | yellow crane, giant magnet | 1,008 | 1,686 | 3,500 | 483 | 558 |
| Freight hub | a pile of parcels | 1,092 | 2,032 | 2,500 | 450 | 566 |
| Airport | gull's wings, candy tower | 3,004 | 4,776 | 8,000 | 1,768 | 2,286 |
| Seaport | cranes, lighthouse, giant fish | 2,304 | 5,616 | 6,000 | 1,531 | 1,930 |
| Public works depot | workshop under a hard hat | 1,108 | 1,943 | 2,000 | 608 | 738 |
| Ore mine | red winding tower, crystals | 876 | 2,173 | 2,500 | 378 | 487 |
| Oil well | a nodding donkey, really | 580 | 988 | 1,000 | 374 | 252 |
| Research park | bubbles and a bubble wand | 1,620 | 2,075 | 3,500 | 811 | 1,054 |
| City stadium | a gold crown | 5,112 | 4,012 | 6,000 | 3,722 | 3,268 |
| Launch complex | toy rocket, red tower | 2,716 | 3,382 | 6,000 | 1,943 | 2,039 |
| Sky needle | saucer on a light beam | 1,512 | 2,500 | 4,000 | 1,234 | 1,532 |
| Together | | 24,176 | 36,755 | 52,400 | 14,416 | 16,089 |

Close up they come to 36,801 (21,003 before), from afar to 32,964 (17,145). None passes 1.3 times its old skyline.

- **Eight wide sites:** research park 56 × 40, freight hub 56 × 48, station 64 × 20, rail freight 72 × 36, launch complex
  112 × 112, stadium 120 × 96, seaport 200 × 90, airport 300 × 130; the longest recipe is under 5 KB.
- **What drives through them** is held by `tests/kitTransport.test.ts`, against the game's own numbers: every plane from
  the runway to its gate and out (its real shape, every second tick), the crowd's feet on the stadium's steps, the four
  lamps, the four gates, the pitch, the rocket's way up. The game moves people and planes by those numbers, not by
  the model, so a change to either has to look at the other.
- The railway runs along the station's front and the terminal's back, outside both sites, so nothing there can stand
  in a train's way. Trams never enter their depot: its turntable and trams are the model's own.
- **By name:** `rocket` (held back until the last stage), `pumpjack_beam` (the donkey's body and head: nothing nods it
  yet, but it is ready), `smoke_stack`, and `quay`, the one part that may go below the ground, down to the sea bed.
- **The bus bay needs its corner empty and no door looking at it:** a door keeps 9 m before it clear, and one in the
  bus's tail made the game shrink the bay.
- Three buildings are their own sign (a bus, a hat, a donkey) and have few walls to put windows in: they light up by
  bands, shop panes and lamps, which `tests/kitRecipes.test.ts` counts for them. `move_yard_lamp` is lit every night.
- A tower striped round reads as a sock, and glass throws no shadow, so its shadow was a ladder. The needle is a solid
  stem with glass laid on it in strips: a beam of light by night, and one plain shadow.
- Whatever is small but shows as a colour (cars in a car park, bars on a glass wall) needs its own plain version for the
  skyline, or the car park empties and the wall turns to a blue slab as a player zooms out.
- `civicstreet.mjs --look` takes a seventh number, how far down its window the picture starts, to fit a tower in.

### Batch 11, the war buildings, as made

All 21, on their own shelf of 58 pieces (`src/models/kit/shelves/war.ts`, ids starting `war_`). The 18 units stay as
they are. Pictures: `war-sheet.jpg`, `war-street.jpg`, `war-night.jpg`, `war-above.jpg` and `war-harbour.jpg` (the
naval yard on a shore, with its boats) in `docs/screenshots/new-buildings/`.

| The 21 together | Old | New |
| --- | --- | --- |
| In the file (budgets 52,000) | 36,380 | 33,324 |
| Close up | 34,931 | 33,148 |
| Far | 25,967 | 30,658 |
| Skyline | 18,602 | 14,647 |

None is over the skyline rule: the naval yard is right at it (1.30), then the shelter and the proving ground (1.28).

- **A toy box, never grim.** Tin soldiers, a tortoise in a helmet, a pop gun with a cork on a string, fireworks in a
  crate, a nightcap. The atom silo is a sunflower whose middle is the lid. No hazard signs, no lettering, no real marks.
- **One uniform:** ivory walls, olive roofs, khaki plinths, brass, red and white striped poles and sentry boxes, and the
  city's gold star flag. Each building then has one big toy in a colour of its own, which is what tells them apart from
  above. The units are painted in their owner's colour, so they stand out against olive.
- **Two colours joined the kit**, `olive` and `drill` (khaki). The game repaints walls and roofs near its own palettes;
  these two are far enough from all of them to stay. Check any new one the same way: three khakis turned pink first.
- **A folder of their own.** Recipes in `src/models/recipes/war/`, files in `assets/models/next/war/`, and
  they go in the war models file, ready made, so a peaceful city never fetches them. That file is 860 KB
  as before (140 KB packed, 126 before). They could go as recipes later, as the city's do, and save most of it.
- **Checked both ways** (`warfetch.mjs`): the menu and a peaceful city never ask for the war file, a city with rivals
  asks once. With `MODELS_NEXT=0` both model files are the same as before, byte for byte.
- **Three wide sites:** the airfield, the naval yard and the proving ground (64 × 48 m) are read like any other recipe now.
- **What the game puts in them still fits**, tested against the places the game itself uses (`tests/kitWar.test.ts`):
  squads and their march, every tank's place, the test pad, the robot's bay, the aircraft stands, helicopter pads and
  runway, the sky fortress's mooring, the berths and the dry dock, the proving ground's track, the silo's lid, the
  gate's ring, the blackout tower's glowing ring and the emitters. Seen working too, in towns played for real with
  `unitshot.mjs`, `supershot.mjs` and `atomshot.mjs`.
- **The gate's swirl stood across its ring** instead of in it, with the old model as well. It is turned round now
  (`src/render/shields.ts`), and that is the one change here a player sees before the new buildings go in.
- **Below ground:** the kit used to drop every face under the ground as unseen. It now drops only what lies on it or just
  under, so a dry dock has a floor; no earlier building changed. The spy agency's ramp is there, but on flat land the
  grass covers it, as it covers the old one's.
- The shelter and the bunker have no wall to hang things on, so their front door is the picture: a round door in the
  hill, and the tortoise's face. The bunker's real door is at the back, as its prompt asks.
- **The words to change when the shell goes in** (`src/data/war.ts`): the bunker ("squat concrete strongpoint"), the
  anti-air battery ("ring of sandbags"), the shield generator ("humming coil"), the dome shield ("a spire"), the blackout
  tower ("lattice tower"), the spy agency ("the dullest office in town"), the enrichment plant ("two long halls") and the
  atom silo ("two sliding halves").
- **The three weakest:** the airfield, because 200 m of flat ground must stay flat and only the pilot's head is a toy;
  the naval yard, with plain sheds and an empty quayside, and no triangles left on the skyline for more; and the radar
  station, whose ear is good but whose hut is only a hut.
- `scripts/dev/warkit.ts` shoots each from every side or old beside new; `scripts/dev/warstreet.mjs` stands them at a
  town's edge with units (`--wait 27` lets the units go about their day first).

### The second go, and an ordinary city, as made

Fifty-five of the 318 made again: those their makers called the weakest, the backs of the commonest houses, and ten
picked by eye. New pieces are on a shelf of their own (`src/models/kit/shelves/second.ts`, ids starting `again_`), so
nothing else changed its looks. Pictures: `second-sheet.jpg` (each first try beside its second), `second-city-day.jpg`,
`second-city-night.jpg` and `second-before-after.jpg` (one town in today's buildings and in these).

| Building | What was wrong | What it is now | First | Second | Budget |
| --- | --- | --- | --- | --- | --- |
| R001 | a loaf: a shed with a round roof | storybook cottage, a roof swept to the ground | 539 | 599 | 600 |
| R011-2 | a small house with a dark lean-to | toadstool | 539 | 507 | 600 |
| R021-2 | a flat box from above | flying saucer on legs | 334 | 556 | 600 |
| C001-2 | a cone on a hut | a whole tub of ice cream | 464 | 466 | 500 |
| C003-2 | a wave nobody read as one | a great fish on the roof | 562 | 520 | 600 |
| C011-2 | a little cup on a big box | the café is in the cup | 496 | 446 | 500 |
| C112 | its drum was one more corner tower | telephone exchange, a dial and a receiver | 867 | 630 | 1,500 |
| C121 | a bare passage between two walls | jukebox | 1,114 | 519 | 1,400 |
| C113-2 | plain sides, and cities use it most | its arches go round the corners | 1,073 | 1,293 | 1,600 |
| R102-3 | houses on a plain block | the houses grow in a flower pot | 1,042 | 703 | 1,400 |
| R122-2 | a dark greenhouse, a lid from afar | birdcage of gold with a garden in it | 1,315 | 1,321 | 1,400 |
| R112-2 | cup-shaped balconies, lost at a distance | a pile of cups on a saucer | 1,396 | 978 | 1,400 |
| I111-3 | jars beside a shed | one jar as big as the shed | 1,154 | 1,500 | 1,500 |
| I123-3 | a white shed behind batteries | the works is a battery on its side | 1,098 | 480 | 2,000 |
| I121-3 | a black slab with grey combs | a chip on golden legs | 802 | 642 | 1,500 |
| R203-2 | crossed boxes that read as a stack of flats | letter blocks: A, B, C, a star, a heart | 2,352 | 1,882 | 2,500 |
| R223-4 | plain stem, petals the game had made green | red petals of its own, long leaves | 1,718 | 1,750 | 2,800 |
| C221 | handsome, and passed over | abacus | 752 | 1,756 | 2,000 |
| C213-5 | a white crown on a white sky | the crown is gold | 1,883 | 1,883 | 2,800 |
| C223-2 | a bishop that read as a control tower | a knight | 1,407 | 1,167 | 2,500 |
| I022-3 | a dial only a bird could read | the watch stands on its strap, its face to the road | 700 | 432 | 900 |
| I011-3 | a plain shed among flowers | the rows run on over the roof | 644 | 746 | 800 |
| I021-2 | mirrored, its hall hid the microscope | the microscope stands on the hall | 602 | 594 | 800 |
| Small park | only the duck stood out | petals round the pond, a striped bandstand, ducklings | 768 | 766 | 800 |
| Convention centre | plain glass under the back's lip | doors, lamps and starfish all along it | 2,197 | 2,947 | 5,000 |
| New ward | a hut | a bed, made, with a pillow | 154 | 322 | 400 |
| Sewage outflow | all pipe from the road | a bath run over | 592 | 598 | 600 |
| Nuclear plant | a plain cap from above | heaped, rounder clouds | 3,270 | 3,898 | 4,000 |
| Solar tower | grey backs to the road | golden backs | 3,274 | 3,274 | 6,000 |
| I203-3 | a second claw machine | a scrap-eater with teeth | 2,085 | 1,335 | 3,000 |
| I202 | fish only a bird could see | their tails stand out of the tin | 2,238 | 2,406 | 3,000 |
| I223 | the prism hid its rainbow | the rainbow is an arch over the lawn | 786 | 1,146 | 3,500 |
| I211-2 | plain white from behind | an address and a stamp there | 961 | 985 | 2,500 |
| Seaport | stubby crane arms | longer booms, one lifted | 5,616 | 5,680 | 6,000 |
| Launch complex | a plain white hall | the next rocket's nose comes out of its roof | 3,382 | 3,550 | 6,000 |
| Oil well | a bare yard | barrels about it | 988 | 980 | 1,000 |
| I011 | a cow's hide on every roof (see below) | the hide is on the walls | 751 | 792 | 800 |
| Eight houses' backs | blank walls over the garden | porches, doors, windows, a line of washing | 5,464 | 6,265 | 6,800 |
| *By eye:* C023-2 | one more tea house | treasure chest | 648 | 602 | 800 |
| C122 | pencils, as at the pencil mill | typewriter | 812 | 952 | 1,500 |
| R102-2 | a chest of drawers, as C102 | bird box, somebody looking out | 1,228 | 788 | 1,400 |
| C202-4 | a wheel too thin to see | carousel | 1,739 | 1,391 | 2,500 |
| C113 | terraces, as in four other blocks | a box of popcorn | 1,734 | 1,066 | 2,000 |
| I113-4 | a rolling pin that read as a gun | a pile of biscuits and a glass of milk | 1,684 | 1,361 | 2,200 |
| I121-2 | a glasshouse like three others | a television with a face | 624 | 832 | 1,500 |
| C212-2 | a dark slab with a frilled edge | domino | 1,516 | 1,660 | 2,200 |
| C203-4 | a blue slab with a knob on | lava lamp | 1,264 | 1,894 | 2,800 |
| R222 | a ship only from one side | pineapple | 1,778 | 1,106 | 2,500 |
| Together | | | 68,406 | 67,966 | |

Their skylines come to 20,861, from 22,443.

- **Most of the weak ones were a plain building with a toy stuck to it.** The toy was too small from the road, and hidden
  in half the copies, which are mirrored. What worked nearly every time was to let the toy *be* the building.
- The outflow was a dripping tap for an hour, until it stood beside the water pump, which is a giant tap.
- The petals round the pond are paving: a festival needs that ground free above 0.4 m (`festivalPlan.ts`).
- A piece may now say what a plainer make of it is from afar (`src/models/kit/drawing.ts`, moved out of the works' shelf
  for all to use), so the older batches' tests count a design with an `again_` piece as the build makes it
  (`tests/kitCounts.ts`); their limits are as they were. Pieces that no design uses any more are gone: a wristwatch,
  a claw machine, a jam jar, a great wheel, a prism, a bishop, a stamp's teeth, a jigsaw knob, steam, an outfall, a
  valve wheel, a quay crane and a cow's roof.

**An ordinary city.** With every design as likely as the next, a city of showpieces was no city: 28 towers of letter
blocks in the menu's town, cows on every third roof by the farms. So:

- **Each design may be a *character* or a *showpiece*** (`src/data/showpieces.ts`, beside the recipes because the recipes'
  file is packed; 77 and 45 of the 264 zoned ones). The rest say nothing, and streets are made of them. Of a lot's twelve
  looks a character has two and a showpiece two; the everyday designs that fit share the others in turn. Where nothing
  that fits is an everyday building (38 of the 174 kinds of lot, mostly small shops and rich
  works), the quietest do.
- **No two of one character stand within 80 m of each other, no two of one showpiece within 150 m**, while there is
  anything else to be. The younger building gives way (`Looks`, `src/render/buildingLooks.ts`).
- **A look hangs only on which buildings stand where**: its own number and older buildings near it. Before, it hung on the
  order a page had met them in, so two players could see two different streets. When a building comes, goes or grows,
  `Looks.settle` says which younger ones that changes; a town grown building by building, with some knocked down and
  some rebuilt, looks as it does to someone who has just come in (`tests/showpieces.test.ts`, three towns). The price:
  now and then a house is repainted when an older neighbour goes. Nothing in the simulation or in saves changed, and
  today's models, which make no show, take turns as they always have.
- **From where people play, a building is its roof.** Works that stand by the dozen had a roof of one fixed colour, so a
  street of them was one colour: the paint works' blue, the button works' yellow. Everyday roofs now take the game's
  roof colours: button, paint and brick works, pottery, brewery, tea-cosy cottage. The envelopes come in the pastels of
  writing paper, and the dairy keeps its cow on the walls.
- **Tall and sunny is loud.** The round stair tower and the bell-bottomed tower were painted in full rose, honey or
  pistachio, eighty metres of it. They are pale now, the stair in a colour of its own; the tall old roof, which stood in
  dark brick by the dozen, is cream.

| City (buildings) | Everyday, before | now | Characters, before | now | Showpieces, before | now |
| --- | --- | --- | --- | --- | --- | --- |
| Menu's town (1,001) | 84.7 % | 93.2 % | 11.2 % | 5.7 % | 4.1 % | 1.1 % |
| Ashton (192) | 94.8 % | 98.4 % | 4.2 % | 1.6 % | 1.0 % | 0 |
| Town of 20,000 (764) | 88.4 % | 94.2 % | 8.4 % | 4.8 % | 3.3 % | 0.9 % |
| Bench city (2,158) | 81.7 % | 91.0 % | 14.7 % | 7.8 % | 3.6 % | 1.2 % |

A building in them comes to 1,036 to 1,582 triangles close up (953 to 1,515 before: the houses' backs), and its skyline
to 97 to 326 (96 to 334).

- **To look again:** `npx tsx scripts/dev/againsheet.ts` stands designs up from every side, one build or two beside each
  other, and `node scripts/dev/againcity.mjs` looks at saved cities from chosen places at chosen hours; both say how at
  the top. `modelcensus.mjs` counts everyday buildings, characters and showpieces.
- **Still the weakest.** (The narrow towers' long rows, the flower farms and the envelopes have company since: "Four more
  everyday buildings" below.) The chess knight is thin from the side, and the convention centre's new back needs a camera that comes close.

### What turns, as made

Sixty-two of the city's buildings, and the war ones with a flag, now have something that moves, and so do the pieces in the
builder. Pictures, each row a building at moments a little apart: `turning-sights.jpg`, `turning-town.jpg` and
`turning-war.jpg`.

| How | What |
| --- | --- |
| Goes round, by its own machine | big wheel (its cabins stay level), bucket wheel, ore mine's winding wheels (one way, then the other), carousel, wind tunnel's fan, gyroscope (ring in ring in ring, and its wheel), cement drum, saw, water wheel, barber's pole, washing pool's arm, wind-up key, spinning tops |
| Swings or nods | the oil well's donkey with its rod, the great clock's pendulum, the radar's ear, the sky dish, the lava lamp's drops |
| By the wind | the pinwheel and the windmill's sails, whose heads come round to look into it; flags, pennants, windsocks and the oast house's cowls point down it |
| Tells the time | both hands of every clock, the tunnel's watch included |

**Said on the piece, as plain data.** `m.turn({ at, axis, by, rate }, () => …)` in a piece's `build` marks what is made inside
it: the axle, what drives it (`power`, `wind`, `hour`, `vane`), and how fast (turns a minute). `m.level(at, …)` inside that is a cabin
carried round and kept upright; a turn inside a turn is carried (three deep). `m.bob` rises and falls. Placing, turning, mirroring and
rows of pieces move the axle with the triangles: mirrored, a wheel goes the other way and a clock's hands still go clockwise. A model
file carries it too (`extras.turn`), and a stranger's file is read number by number, with a top speed (`src/models/turns.ts`).

**Turned in the vertex shader** (`src/render/turning.ts`). A vertex is 28 bytes as before: the fourth number of its
colour packs a window's frame, and stood empty everywhere else, so there it says which row of a table the vertex goes
by. A row is an axle, a speed and a start (48 bytes, one for each thing that turns in the city); four clocks are all
that is sent each frame. Shadows turn with what casts them. Near and far turn, and from the skyline what is big.

- **No draw call more.** Blocks of buildings where nothing turns wear the material they always did.
- **By the display clock.** Paused, it stands, and a still scene goes on at 10 (or 5) frames a second. At 3× wheels go 1.4 times as fast,
  not three times: hands tell the city's time, whatever the speed. "Reduce motion" stops wheels, sails and flags, and hands
  then move once an hour.
- **By the weather on show.** The simulation's wind has a direction but no strength, so how hard it blows is taken
  from the weather everyone sees (`breeze`): hardest in a storm, none in thick fog, with a slow swell.
- **Each at its own pace**, up to an eighth quicker or slower, from its number: no two in step, but the parts of one
  machine keep together.
- **Stopped, and on from there**: see "Standing still, into the wind, and seen to turn" below.
- The builder turns its pieces at 24 pictures a second for half a minute after the last touch, then rests.

**What it costs**, in the 100,000-people city (2,158 buildings, 317 with something that turns, 467 parts), each view drawn
over and over with the parts turning and with them standing (`__game.turnsCost(400)`: the page's own work, and until the
picture is done; the Mac was never quite quiet, so a per cent either way means nothing):

| | Blocks with something that turns | The page's work | The whole picture |
| --- | --- | --- | --- |
| Phone, whole city | 12 of 29 | +0.5 to 2.0 % (0.02 ms) | +1.4 to 2.0 % |
| Phone, city | 20 of 59 | 0 to +0.5 % | +0.3 to 0.4 % |
| Phone, street | 27 of 79 | +0.2 to 1.0 % | +2.1 to 2.6 % (0.06 ms) |
| High, whole city | 12 of 29 | -1.1 % | +1.3 % |
| High, city | 55 of 177 | +3.4 % (0.05 ms) | +1.0 % |
| High, street | 56 of 190 | +3.0 % (0.03 ms) | +0.5 % |

- Memory: 28 bytes a vertex still; the table is 98 KB, room for 2,048 parts, and grows by doubling. No draw call and no
  triangle more.
- With every flag turning on the skyline too, 22 of the whole city's 29 blocks had something in them and it cost 2 to 4 %. So from
  there only what moves over 5.25 m goes on (the great wheel, turbines, pumps, a carousel; a swaying beam or a lava lamp's blob
  stands), and clock hands, which must not tell another time from afar.
- On an iPhone's screen in the same city (`phoneprobe.mjs`, before and after): geometry kept on the processor's side 150 and 151 MB,
  the page's own memory 633 and 637 MB.

**What stands still, and why.** The giant record (cut flat by the shop's roof), the jukebox's and turntable's records (round and plain:
nobody could tell), the giant drone and the airship (parked), the bell, the claws, dials and gauges. Buildings on the
menu's cards and in the tray stand as they are made: ten past ten.

**To look again:** `node scripts/dev/turnshot.mjs <out> wind:2.4 C011 …` takes strips of anything that turns. Tests:
`tests/turning.test.ts` (the data on the pieces, files, copies, clocks and the table) and `e2e/turning.spec.ts` (the shader's own
numbers against the game's, a pinwheel running, paused and asked to be still).

#### Standing still, into the wind, and seen to turn

Pictures: `docs/screenshots/turning-right/` (`before-after.jpg`: three moments before on the left, three after on the right; `town.jpg`: a
row of turbines, and the great clock before and in a power cut).

**What stands still when** (`src/render/running.ts`), from what the page was told already; the simulation is as it was.

| | Its machines and clocks stand | What the wind turns stands too |
| --- | --- | --- |
| A home, shop or factory | no power, or no way to it from the highway | empty, burning, flooded, closed |
| A city building | its street is dark or cut off; the forces' with no crew, no power or no fuel to spin | being built, damaged, flooded, no road, its department paid nothing |

- **A street's power is read off its houses.** In the simulation a city building draws no power and has no staff, so nobody says
  whether it has any; but its six nearest neighbours (within 120 m) know, and it does as most of them do. With none near, it is dark only
  when the whole city is. *Why: a great clock ticking over a black street looks wrong, and this is what a player sees.*
- **Water and power works go on in the dark.** *Why: their water does go on being pumped in the simulation; a still pump would
  send a player looking for a fault that isn't there.*
- **Paid nothing is switched off.** The page reads the budget as a city opens and once a month (`src/client/funding.ts`), and at once
  while the budget is open. At 5 % it goes at its full pace: *half-hearted wheels look broken, not poor.*
- **Down and up in six seconds**, slower by the same amount each moment, and turned back half way it goes on from the pace it has.
  A row of the table says since when; the shader does the rest, so a wheel is written about twice each time it stops or starts, and never
  in between. A pendulum and the oil well's donkey finish their swing and rest in the middle. A clock stops dead, and once it goes
  again its hands sweep round to the time (four seconds). Redrawn in its burnt or empty colours, a building's wheels go on from where they were.
- A flag flies, and a turbine's head faces the wind, whatever becomes of the building.

**Into the wind.** The pinwheel's rotor and axle, and the windmill's whole cap with its sails and a tail (a new piece, `mill_cap`),
sit in a `vane` turn with the wind's turn inside, so every one of them in a city looks the same way and nothing new was asked of the
shader. The way the wind blows and how hard are both eased: a gust is felt over three seconds, and heads come round at up to seven
degrees a second by the shorter way, slowing as they get there. Paused or asked to be still, they hold. In the builder the wind comes from
a little to one side of the front, so a mill looks forward and a flag is seen from the side. R003 is a metre taller, so its sails
clear the cottage whichever way they look, and 46 triangles lighter.

**Seen to turn.** `npx tsx scripts/dev/turnlist.ts` measures how much of each wheel looks different part of the way round, and how
soon it looks the same again. Round, plain things now carry a mark, within the budgets they had:

| Design | Before | Now |
| --- | --- | --- |
| Saw, I103-5 | a plain blade: teeth alone moved (under 5 %) | two red flashes (three looked like a warning sign) |
| Spinning tops, enrichment (war) | plain rings (under 1 %) | stripes wound round their shoulders |
| Gyroscope, I223-3 | its inner wheel plain (0 %) | the wheel in quarters, two colours |
| Winding wheels, oremine | plain rims (under 17 %) | every fourth length of the rim white |
| Bucket wheel, riverpump | ten alike buckets | every fifth yellow |
| Water wheel, I013-2 | ten alike paddles | every fifth red |
| Wind tunnel's fan, I221-2 | dark blades in a dark mouth | one orange blade |
| Lava lamp, C203-4 | a bob too small and slow to see | a third larger, half as quick again |

**The right way round.** Three went backwards: the windmill (cloth first; now the pole leads, against the clock from the front), the saw
(teeth trailing) and the wind tunnel's fan (it blew out of its own mouth). The test
in `tests/turning.test.ts` reckons each from its own faces: which way the wind pushes a pinwheel, which way a fan pushes air. Every wheel's middle is on its axle to a
hundredth of its radius (a wheel with cabins to a twentieth: they hang under their pins), and no rim goes faster than 4 m/s.

**Nothing a player built changes.** The pieces were there before, and the builder holds each to its triangles
(`tests/builder/golden.test.ts`). So the marks, the right way round and the head that faces the wind are settings added at the end (`seen`,
`faces`, `lively`), off unless asked for: the game's own designs ask. `mill_cap` is a new piece.

**What it costs: nothing to be measured.** The same views before and after, two rounds each, back to back (the Mac was busy); the
page's work a frame, and the whole picture (ms):

| | Town of 20,000, before | after | City of 100,000, before | after |
| --- | --- | --- | --- | --- |
| Phone, whole city | 0.25 / 2.33 | 0.26 / 2.35 | 0.36 / 4.93 | 0.34 / 4.91 |
| Phone, street | 0.24 / 2.48 | 0.22 / 2.42 | 0.29 / 2.84 | 0.28 / 2.86 |
| High, city | 0.46 / 10.84 | 0.43 / 10.78 | 0.66 / 14.72 | 0.60 / 14.32 |
| High, street | 0.48 / 12.38 | 0.48 / 12.44 | 0.60 / 11.97 | 0.58 / 11.90 |

As many draw calls, as many blocks where something turns, a table as large. Looking round the city buildings takes 0.2 ms once a
game hour in both; stopping every machine of the town at once 0.35 ms, and 0.007 ms a frame while they slow.

**Left to do.** The builder's tray still lays a saw, a fan or a pinwheel with those settings off, and has no tile of its own for the
mill's cap (the ready-made windmill has one); a sail hung on a wall goes round cloth first, as it did. A turbine told to stop in dead calm
waits, still, for the wind to come back before it winds down. A city building with no houses within 120 m can't tell a local power cut. Windows stay lit in a
power cut, as they always have, so a clock that stands still there is told by its icon more than by the dark. The lava lamp still moves
little from a distance.

### Four more everyday buildings

The lots of the 16 m towers of flats (R203) fitted one everyday design and a showpiece, the lots of the flower farm (I011) and the envelope works
(I211) one each beside a character. `added-towers.jpg`, `added-works.jpg`.

| New | What it is | Triangles | Budget |
| --- | --- | --- | --- |
| R203-6 | a house drawn out to eighty metres: a tiled gable, two chimneys, one bay from the door to the roof | 2,188 | 3,000 |
| R203-7 | rounded corners, two hedged terraces, the upper one in a colour of its own, a water tank | 2,330 | 3,000 |
| I211-3 | a woollen mill: four floors of windows, a stair tower with a flag, a low dye house | 1,852 | 2,500 |
| I011-4 | a joiner's shop: a tiled roof, barn doors, planks under a lean-to, a flag on the ridge | 754 | 800 |

They are new numbers, not old ones given another meaning. What a lot offers decides who wears what, so some buildings in cities
already begun have another look now: 132 of the bench city's 2,158, 24 of 764 in the town of 20,000, 22 of the
menu's 1,001, none of Ashton's 192, and only on those three kinds of lot. Nothing in a save or the simulation changes, and
two players with the same game see the same street. A few houses repainted once is cheap for rows that no longer repeat.

## Three ideas for skins

| Skin | What it is | Cost |
| --- | --- | --- |
| **Paints** | A city or district picks a set: Seaside, Sweets, Brick and slate. | Next to nothing: a small table for all buildings, no more triangles. The game already paints each copy. |
| **Dressing up** | Snow on roofs, lights along eaves, pumpkins by doors, for a season. | Pieces added by rule, since the kit knows where eaves and doors are. Perhaps 50 to 150 triangles a building, close up only, and a rebuild of the designs on show when the season turns. |
| **Styles** | The same building in Old Town, Modern or Seaside: gables, windows and roofs swapped for others. | About 1 KB a style, but memory for each style in use, and somebody has to look at every building in every style. |

Paints first: cheapest, and it shows at once.

# The builder

Making a building of your own inside the game, like toy bricks, by touch on a phone first. Step 1 (this) works end to
end for one player. Step 2 is friends, codes and a lesson: what it needs is at the end.

## How it goes

1. **In:** Create → Build your own on the main menu, "Build your own…" in the landmarks row, the blue button in My
   buildings, or "Make it mine" on a building in the city.
2. **Start:** an empty plot (8, 16, 24 or 32 m, one tap), Surprise me, or one of twelve buildings to change.
3. **Build:** tap a piece on a shelf and it goes where it makes sense, or drag it out of the tray. Tap a placed one and
   the bar offers size, colour, turn, move, copy, more of it, mirror and delete. With nothing in hand the bar is for the
   whole building: a floor more or less, paint, plot, surprise.
4. **Done:** a name, then Place it, or put it on the building it came from, or on a new building of its size.

## Where it lives

| What | Where |
| --- | --- |
| The thinking, no screen needed (tests in `tests/builder/`) | `src/builder/` |
| What a tray tile is, its plain name, and the rule that places it (`fit`) | `src/builder/catalogue.ts` |
| Where a tapped piece goes; where a carried one snaps | `place.ts`; `drag.ts` |
| Changing one, its row, its floors; what hangs on what | `change.ts`; `site.ts` |
| Colours and paint sets; undo and the meter | `paint.ts`; `doc.ts` |
| The twelve starts; Surprise me | `starts.ts`; `surprise.ts` |
| The one thing the screen talks to | `session.ts` (`BuilderSession`) |
| The screen, its panels, the fingers | `src/ui/builder/` (`Studio` joins it to the game) |
| The view | `src/render/builderView.ts` |
| The player's shelf, kept on the device | `src/client/works.ts` |
| Its model for the city, made in the kit's worker | `src/client/makeOwn.ts`, `designWorker.ts`, `ownWork.ts` |

It loads only when opened (`src/late/builder.ts`), and offline after that.

## What was settled, and why

- **The recipe's text is the truth.** Lengths on a 5 cm grid, settings left out when they are the kit's own: a building
  is 1 to 4 KB. Its hash (16 hex of SHA-256) is what a city's building wears. *So a kit piece's own settings must never
  change once this has shipped*: a new default is a new piece or a new setting.
- **A save carries `{hash, name: '', target, recipe}`** beside the imported models. No save version and no protocol
  change: an older game skips an entry with no GLB. What the player typed stays on the device.
- **A recipe that is damaged, forged, too heavy or missing is left out**, and the building wears the game's own look.
  Every one is read by `readRecipe` in the worker, wherever it came from, with 15 s to be made in.
- **Pieces are placed by what they are** (`fit`: a window, a door, something over a door, a roof, a thing for the garden),
  not one by one, so a new piece needs a line in the catalogue and no code.
- **A door takes the middle window's place** when the front is full of them: nobody wants the front door round the side.
  Tall trees stand beside the front, not before it; pillars leave the way in free.
- **A roof belongs to a house.** It never lies on the grass while there is one, sits square on what it covers, and goes to
  the house under the finger.
- **What is on something goes with it**: a wall block takes its windows, roof and chimney along, and a floor more lifts all
  above it, while canopies and signs stay with their door.
- **Colour changes what looks the same** (all windows, all trim): a building has ten pots of paint, shared as the game's own
  buildings share them. A piece gets a pot of its own while there is one to spare, and says so when there isn't.
- **The meter speaks near the end only** (from 60 %; in words from 80 %). A plot's room is what the game's own buildings of
  that size take (`src/models/plotRoom.ts`).
- **It saves at every change** to localStorage (written before the next line runs, so a page closed by the phone loses
  nothing) and to the database a moment later, with its picture.
- **A showpiece takes the middle of the highest roof**, sized to it, and a flag or a chimney there steps into a corner.
- **Surprise me is rules, not chance**: eight kinds of building, each put together as a builder would, painted from a set.
  The kinds take turns, so never the same one twice running (by chance alone it was four castles in twelve).
  One that comes out over its plot, too full or with something hanging on nothing is made again. The same number always
  gives the same building.
- **The view has its own light and shadow but the game's material**, so a colour in the builder is that colour in the city.
  Neighbours are faint boxes, for scale.
- **"Make it mine" opens the design, not that copy's paint**: the city repaints each copy by its palette, and a palette is
  not a recipe's. It needs the kit's own designs, so on ordinary buildings it shows when they are in the build
  (`MODELS_NEXT=1` for now).
- **The Workshop is "Bring in a 3D file"**, the second tab of My buildings, whole as it was.

## Step 2

- **Friends see it.** `RoomModels` skips recipe models (`forSave(…, recipes = false)`, and none is offered or asked for).
  A room needs a message kind for a recipe's text (4 KB, where a GLB goes in parts), so a protocol bump; the friend's page
  already reads one safely (`MyBuildings.adopt`). The room's "custom buildings" switch and "Show friends' buildings" cover
  it without change.
- **Codes.** `recipeText` is stable and small. Written with piece numbers and packed, a shop should come to about 300
  characters; a list of piece numbers that only ever grows has to be agreed first. `fromText` is the way back in.
- **A lesson.** The last lesson still teaches the 3D file. `BuilderSession` knows when a wall, a roof, a colour is done.
- **Words.** Names are only ever shown to whoever typed them. If friends are to see one, it goes past a filter or is picked
  from a list; the save's `name` stays empty until then.
- **Send it in** takes GLB files only; a recipe would be easier for the owner to check, and is what the game itself is made
  of.

## Looking at it

`npm run build:test && node scripts/dev/buildershot.mjs <out>` builds six buildings by touch and shoots every screen on a
phone both ways up and a laptop (`ONLY=side,up,laptop,made,surprise`). The end-to-end check is `e2e/builder.spec.ts`. Test
API: `getBuilder()`, `drawRecipes(recipes, w, h)`.

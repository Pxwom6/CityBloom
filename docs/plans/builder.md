# The builder

Making a building of your own inside the game, like toy bricks, by touch on a phone first. Step 1 was one player, end to
end; step 2 is colours of a piece's own, friends, codes to send and Learn's lesson. Both are done; what is left is at the
end.

## How it goes

1. **In:** Create → Build your own on the main menu, "Build your own…" in the landmarks row, the blue button in My
   buildings, or "Make it mine" on a building in the city.
2. **Start:** an empty plot (8, 16, 24 or 32 m, one tap), Surprise me, or one of twelve buildings to change.
3. **Build:** tap a piece on a shelf and it goes where it makes sense, or drag it out of the tray. Tap a placed one and
   the bar offers size, colour, turn, move, copy, more of it, mirror and delete. With nothing in hand the bar is for the
   whole building: a floor more or less, paint, plot, surprise.
4. **Done:** a name, then Place it, put it on the building it came from or on a new building of its size, or send it to a
   friend.
5. **From a friend:** their link opens the builder with their building on its plot, and "A friend's code" on the first page
   takes the code itself. It is looked at first, and nothing is kept until "Keep it".

## Where it lives

| What | Where |
| --- | --- |
| The thinking, no screen needed (tests in `tests/builder/`) | `src/builder/` |
| What a tray tile is, its plain name, and the rule that places it (`fit`) | `src/builder/catalogue.ts` |
| Where a tapped piece goes; where a carried one snaps | `place.ts`; `drag.ts` |
| Changing one, its row, its floors; what hangs on what | `change.ts`; `site.ts` |
| Colours, a piece's own and paint sets; undo and the meter | `paint.ts`; `doc.ts` |
| A city's building as it stands, for "Make it mine" | `stands.ts` (`asItStands`), `standing()` in `handmade.ts` |
| A code for a building; the numbers it is written by | `code.ts`, `bits.ts`; `codeList.ts` (made by a script) |
| What a friend's building is called | `named.ts` (`plainName`) |
| How high the tray is, held upright | `room.ts` |
| The twelve starts; Surprise me | `starts.ts`; `surprise.ts` |
| The one thing the screen talks to | `session.ts` (`BuilderSession`) |
| The screen, its panels, the fingers | `src/ui/builder/` (`Studio` joins it to the game) |
| The view | `src/render/builderView.ts` |
| The player's shelf, kept on the device | `src/client/works.ts` |
| Its model for the city, made in the kit's worker | `src/client/makeOwn.ts`, `designWorker.ts`, `ownWork.ts` |

It loads only when opened (`src/late/builder.ts`), and offline after that.

## What was settled, and why

- **The recipe's text is the truth.** Lengths on a 5 cm grid, and every setting and every role's colour written out: a
  building is 1.6 to 4.7 KB. Its hash (16 hex of SHA-256) is what a city's building wears.
- **Nothing a player built changes by itself.** What a piece's settings usually are may move later, since each kept building
  says what its own are. What a piece makes *of* the same settings may not: `tests/builder/golden.test.ts` holds every
  piece, every colour and twenty whole buildings to the same triangles, and "What may and may not change" in
  `src/models/kit/piece.ts` says it in words. *After new pieces join, run `npx tsx scripts/builder/golden.ts`*: it adds
  them to the goldens and to the lists codes are written by, and never touches what is there. (`--unshipped` writes them all
  again, and was only for before the release.)
- **A save carries `{hash, name: '', target, recipe}`** beside the imported models. No save version: an older game skips
  an entry with no GLB. What the player typed stays on the device.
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
- **A tap paints that piece alone; "All like this" paints its pot.** `Use.paint` is a piece's own colours by role, over the
  building's. A model carries them as a list of colours and a byte a triangle (`BakedModel.own`, `triOwn`), only where
  there are any, and they go into the vertices' colours, so there is no material more, near or far. A window seen from afar
  is one face with its frame painted on: the frame's own colour goes with it.
- **A paint set paints all of the house, own colours too, and nothing in the garden**: no awning is left clashing, and a duck
  stays yellow.
- **What a tap is likely to paint comes first** (a roof's tiles before its end walls, by how much of it there is), and a
  piece is called as its tile is (a cog and an apple are one piece of the kit).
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
- **"Make it mine" opens the building as it stands**: in that copy's colours and the way round it is, and a row of copies as
  that many buildings side by side. The city's palettes all have names among the kit's colours, so nothing is guessed. In a
  painted city or district (`docs/plans/paints.md`) it opens in that paint, in the kit's nearest colours: nine in ten are
  hard to tell from the paint's own. Neon's glow stays behind.
- **A city's paint never reaches what a player built**, nor a piece's own colour on one of the game's buildings.
- **What goes round goes round here too**, in the view, in the city and at a friend's: sails, wheels and hands are part of
  the pieces. A piece that turns is held to that by the goldens, as to its shape.
- **Friends see it as soon as it stands.** A recipe goes through a room in one `mpart` (protocol 11; a page on 10 sees the
  game's own look), in a region's visits and copies, in a match and from player to player, under the limits models had. The
  page that gets one believes none of it: `readRecipe` brings it into range, `tooMuch` holds it to its plot and its
  triangles, and its hash is made again. No name goes with it; a friend's building is called in the game's own words, from
  what is on it ("Shop with a giant cup"). Both switches for friends' buildings cover it.
- **A code is the building and nothing else**: `CB1`, then letters and digits only (no chat breaks them up), packed by a
  range coder that spends least on what is usual, with 24 bits to check it by. The lists of pieces, settings, colours and
  roles it is written by only ever grow, at their ends (`tests/fixtures/builder/code-lists.json`), and codes sent long ago
  are kept in a test. A setting's usual value is written down there too, so that may move without spoiling a code. A link
  is `?build=<code>`; opening one shows a building, and never keeps, joins or runs anything.
- **Upright, the tray takes what the building doesn't need.** A building is about as high as it is wide, and a phone isn't:
  the view keeps four fifths of the screen's width in height and the tray has the rest, two rows of pieces on the phones
  people have. Its grip, tapped or pulled, gives it three or four and leaves the building a window.
- **Learn's lesson is played inside the builder**, its words over the building and a ring round the button they speak of: a
  plot, a wall, a roof, windows, a colour, and the house placed by a road in a small town made with room for it. It moves on
  as each is done, whatever the piece. A 3D file is a line at its end.
- **Two things Safari does its own way**, found in its engine and held by tests: a picture in a card doesn't fit itself to
  what the words leave (`pictureIn` works it out), and laying out from inside a size watcher goes round and round. A third,
  far worse, was the city's: see `Arrays.pushLook` in `src/render/modelMerge.ts`.
- **The Workshop is "Bring in a 3D file"**, the second tab of My buildings, whole as it was.

## What is left

- **Send it in** takes GLB files only; a recipe would be easier for the owner to check, and is what the game itself is made
  of.
- **Several pieces at once** can't be taken hold of: a house and its porch move together, but not two trees.
- **On a real iPhone** nothing of this has been tried: Safari's engine has (Playwright's), by the same tests.

## Looking at it

`npm run build:test && node scripts/dev/buildershot.mjs <out>` builds six buildings by touch and shoots every screen on a
phone both ways up and a laptop (`ONLY=side,up,laptop,made,surprise,friend,lesson`). The end-to-end checks are
`e2e/builder.spec.ts`, `builder-friends.spec.ts` (two players in a room) and `builder-lesson.spec.ts`; all pass in WebKit
too (`playwright.webkit.config.ts`). Test API: `getBuilder()`, `drawRecipes(recipes, w, h)`.

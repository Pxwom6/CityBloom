# City Life: the six parts

Read [city-life.md](city-life.md) (what each feature is) and this. Together they are enough to build one part.
The foundation (step 0) is on `city-life`: save v35, every type, name, file and hook below exists, compiles and is
tested; what a feature does is mostly an empty function waiting for you. "You" is the agent with that part.

## Rules for every part
- **Work** in your own worktree from `city-life`'s tip. Commit in small steps, plain messages, no model names.
- **Your files are yours alone.** A shared file is touched only where your part says so, with as few lines as will do.
  If you need another line in a shared file, put it next to your own feature's lines there, never in a new list order.
- **The flag.** `src/data/cityLife.ts` has one line for your feature. Turn it on in your worktree on day one, so you
  see your work; it stays on in what you hand over only if the feature is fit for a player. Change no other line. With it
  off, nothing of the feature shows or runs, and `npm test` passes; with it on, too. No text ever says "coming soon".
- **Unchanged to the bit.** A city that never uses your feature plays exactly as before. These must not move, and are
  never rewritten: `tests/fixtures/war/{peace-main,m36-war,battle-v2,v30-war,v31-war}.json`,
  `tests/fixtures/life/{v34-coast,terrain-presets}.json`. (Only whoever brings the polish update in takes `v34-coast` again, on
  polish's own last commit: `scripts/dev/lifegolden.ts`.) New saved state is optional and absent until first used.
- **The sim** (features 3, 4, 6; `src/sim`, `src/data`) is pure: `DMath`, no `Math.sin`, `**`, `Date`, `toLocaleString`
  or `Math.random` (lint says so); dice from a stream of your own, never another's (`sim.rng.*`); iterate in id order.
- **Save version stays 35.** It isn't released, so change your own part's shape freely until the join-up; then never
  without a migration.
- **The page** (features 1, 2, 5): nothing reaches the sim, a room, a region or a server. A room's players may type
  names; none of it goes in a paper, diary or sticker that leaves the device, but the player's own shared picture.
- **Phones from the start**: iPhone 13 upright (390 × 664) and sideways, presses of 44 px, text fields of 16 px,
  `calc(var(--vh) * n)` and never `vh`, `:hover` inside `@media (hover: hover)`, every tool by touch (it asks before it
  spends: `Tool.tap`, `game.ask`), words with a `touch` form if they say click, right-drag, scroll or hover.
- **The look.** A panel is the game's own: `LifePanel` (`src/ui/Life.tsx`: an `aside.advisors.panel` with a coloured
  heading), `section`s, `useGameUpdates(500)`. A full screen (none is planned) follows [menu-refresh.md](menu-refresh.md)
  and its kit. Its rules hold in panels too: show, then say; one short line at most under a name; no text under
  0.8125rem; an empty state is an invitation (`Empty` in `src/ui/menus/kit.tsx`); names for screen readers, a visible
  focus ring, 4.5:1, never colour alone, reduced motion. Icons are drawn (`icons.tsx`, 24 × 24, `stroke` 2); no
  downloaded picture, font or dependency. British English, dry and kind.
- **Budgets.** The sim at 100,000 residents: a tick under 1 ms on average and 15 ms at worst
  (`npx tsx scripts/bench.ts 6 --big`, before and after); your own system's worst, with it in use, under 2 ms. The
  picture on the bench city at High: no slower than before with your feature out of view, at most 0.5 ms a frame with it in
  view (`scripts/dev/framebench.mjs`, back to back); at Phone, a third of High's cost or nothing. A panel's own work under
  4 ms a redraw. A new city's first download grows by no more than your part says.
- **Before you hand over**: `npm run typecheck && npm run lint && npm test`, `XB_FIREFOX=0 npm run xbrowser` (3, 4, 6),
  your own e2e, and every picture looked at, upright and sideways too. Leave PROGRESS.md, DECISIONS.md, CLAUDE.md, DESIGN.md
  and README.md alone: put what belongs there in your report, with each call you made and its one-line reason.

## What the foundation gives
| What | Where |
| --- | --- |
| Flags | `CITY_LIFE`, `lifeReady(feature)`: `src/data/cityLife.ts` |
| Page homes | `game.life.people`, `.paper`, `.stickers` (`src/client/cityLife.ts`). Each is a `LifePart`: `begin(meta)` when the player's city opens, `frame(diff)` about 20 times a second, `month(k)` as a month closes, `save(meta)`. Called only when the flag is on, and never in the menu, a visit, a lesson, a battle's viewer or a quick match |
| A save's page part | `SaveMeta.life` (`src/sim/save.ts`): `people` only. Clean it on opening; the file may have been edited |
| Panels | ids `people`, `paper`, `stickers`; buttons `open-people`, `open-paper`, `open-stickers` (`LIFE_PANELS`); test ids `<id>-panel`; tints `rose`, `ink`, `gold`, and `plum` (festivals), `sea` (water) with class `life-tinted` |
| Styles | `src/ui/styles/life/<yours>.css`, already imported; the prefix to use is on its first line |
| Icons | `IconPeople`, `IconPaper`, `IconSticker`, `IconFestival`, `IconFerry`, `IconBeach`, `IconMarina`, `IconFish`, `IconIsland`, `IconCactus`, `IconFlag` |
| Commands | `setFestival {festival, size, at?}` (needs `policies` in a room), `paintBeach {on, area, stroke?}` (anyone; undone as "beach"), the test-mode cheat `festival {festival, size}` |
| Queries | `home {id}` → `HomeFacts`, `festivals` → `FestivalsReport`, `water` → `WaterReport`, `stickers` → `StickerFacts`. All read only |
| Events | `festival`, `festivalOver`, `festivalOff`, `matchResult`, `titleWon`, `ferryStarted`, `beachDirty`, `beachClean`; each one's facts and words are in `src/client/lifeNotices.ts` |
| Budget lines | `festivals`, `matchTakings`, `prizeMoney`, `beaches`, `moorings`, and `upkeep:transit` / `upkeep:tourism` for the shore's buildings |
| History marks | chronicle kinds `festival` (the first of each only: the ring holds 300 for a city's whole life) and `title` (`league`, `cup`), with their words and marks |
| Frame's stats | `CityStats.festivals` (null without any), `ClientWorld.beach` with `beachVersion` and the `beach` topic, a ferry line's `path` in `ClientWorld.lines` |
| Picture | `renderer.life.festivals`, `renderer.life.water`: a group, `quality` by level, `stats`, `update(frame)` (`src/render/life.ts`) |
| Test API | `getPeople()`, `getPaper()`, `getStickers()`, `getFestivals()`, `getWaterLife()`. What each tells is your own file's `report` (or `src/client/lifeView.ts`): `testApi.ts` needs no change |
| Tests to grow (of the data, model, menu and terrain tests, three fail today with every flag on: two on the unshaped lands, one on the shore's heights) | `tests/cityLife.test.ts` (the data's rules and the page's homes: add to your own `describe`), `tests/festivals.test.ts`, `tests/waterLife.test.ts`, `tests/homeFacts.test.ts`, `tests/lockstep/{festival,water,lands}Section.ts` |

`e2e/life-foundation.spec.ts` checks that a feature has a way in only when its flag is on; it follows the flags by itself.

A town to look at: `Saves/legacy/v34-coast.citybloom` (a harbour town with buses, a park and a landmark), and
`Saves/Town20k.citybloom`. E2E helpers are `e2e/ui.ts`, `e2e/helpers.ts` and `e2e/phone.ts`.

---

## 1. Residents with names (page)
**Yours:** `src/client/people.ts`, `src/data/people.ts`, `src/ui/People.tsx`, `styles/life/people.css`,
`src/sim/systems/homeFacts.ts` (a read-only query: it must change nothing), `e2e/life-people.spec.ts`. Split `people.ts`
if it grows (`peopleDiary.ts`).

**Shared:** `src/ui/Inspector.tsx`: who lives here in a home's inspector, and who it is in a walker's and a car's (one
component of yours in each, kept in `People.tsx`). Nothing else.

**You have:** `personOf(city, {home, born, slot}, tick)` and `residentsOf`: names, age, birthday, face and household, the
same on every page. The city is `game.world.options.seed`. It is whole-number maths and must stay so: friends in a room must
meet the same neighbours. `People` keeps the followed (at most six, 60 entries each) in the save; `cleanFollowed` checks them.
`HomeFacts` says how many live, work, study and are ill, and what the home really feels (`factors`).

**You build:**
- Who is out there: a walker or a car has a `TripSample` (`from`, `to`, `purpose`), so it is one of `from`'s residents,
  the same one each time that trip is seen; work and school come from where the home's samples go and its school seats.
- The inspector: a drawn face, name, age, what they do, where they are off to, what is on their mind (the home's factors
  in their own words), their household, and Follow.
- The panel: a card for each of the followed, with a diary written from what happens to their home and work (frames'
  `buildings`, `events`, a `home` query a month at most), and a button that finds them.
- Leaving: a home that empties or goes has its people move away, kindly, with a neighbour to follow instead.

**Give the others:** `game.life.people.followed`, `person(id)`, `diaryText(entry)` for the paper, and `StickerBook.count`
calls if a sticker needs one (ask feature 5 for the `PageCount`).

**Budget:** nothing is worked out for a home nobody has looked at; the six followed cost under 0.2 ms a frame and one
query a second between them. Names' lists under 6 KB.

**Tests:** the same people on two pages of a room and after a save; pop falling and rising; a diary through a power cut, a
fire, a school and a move; no `AVOID`ed pair in 100,000; e2e: tap a walker and a home, follow, save, reload, find them, on a
phone too.

**Done** when you can tap anyone in a grown town, follow six, play a year, and read diaries that are true and don't
repeat, and nothing in them could hurt anybody.

## 2. The town newspaper (page)
**Yours:** `src/client/paper.ts`, a store (`src/client/paperStore.ts`, IndexedDB `citybloom-paper`, as
`timelapseStore.ts`), `src/data/paper.ts`, `src/ui/Paper.tsx`, `styles/life/paper.css`, `e2e/life-paper.spec.ts`.

**Shared:** `src/ui/App.tsx`: one line, for the small notice that an issue is out (yours, in `Paper.tsx`). Nothing else.

**You have:** `NewsItem` → `rankNews` → `writeStory` → `writeIssue`, `fillTemplate` (null rather than a hole),
`masthead`, `Issue`, and `Paper.month(k)` to write from. Issues are kept under `game.city.id` (`SaveMeta.city`), `PAPER.issues`
to a city; nothing of the paper goes in the save.

**You build:**
- The month's news from `frame(diff)` (events, stats), the `chronicle`, `budget`, `thoughts` and `festivals` queries, all asked
  once, at the month's close, and the followed residents.
- The picture: `renderer.captureView(pose, ctx, w, h, hour)` at `lead.at`, by day unless it happened at night, one a month,
  never while the player is dragging.
- The page itself: headline, picture, two or three stories, a weather box, small ads, letters from residents. A newsletter
  first, a broadsheet from 5,000. The newsstand keeps 24.
- The notice: small, quiet, never over the tutorial or a phone's bars, never more than one a month. Share: a PNG through
  `shareFile.ts`.

**Expect from the others, at the join-up:** events `festival…`, `matchResult`, `titleWon`, `ferryStarted`, `beachDirty`,
stickers won, and people. Write templates for `StoryKind`s you can fill now; leave the later kinds without.

**Budget:** a month's issue in under 30 ms of main-thread time beside the picture (a capture's cost is in
`scripts/dev/timelapsebench.mjs`); an issue under 80 KB kept.

**Tests:** every template fills with exactly its facts (there now); each kind has three or more; no two issues of a year lead
with the same template; a long city name fits; a war month hurts nobody; e2e: play three months, open the stand, read an old
issue, share one, on a phone.

**Done** when a year of papers reads as one town's, makes you smile, and a quiet month is still worth opening.

## 3. Festivals and match days (sim)
**Yours:** `src/sim/systems/festivals.ts`, `src/data/festivals.ts`, `src/render/festivals.ts`, `src/ui/Festivals.tsx`,
`styles/life/festivals.css`, `tests/festivals.test.ts`, `tests/lockstep/festivalSection.ts`, `e2e/life-festivals.spec.ts`.

**Shared:** `src/client/lifeNotices.ts` (the festival and match lines), `src/sim/invariants.ts` (`checkFestivals`),
`src/sim/sync.ts` (the `fe` lines), `src/audio/sounds.ts` (append), `src/ui/Inspector.tsx` (the stadium's season, one
component of yours), `src/data/projects.ts` (nothing: match days are M17's).

**You have:** `SimState.festivals` (`rng`, `choice`, `last`, `now?`, `season?`), the calendar (`nextOpening`; Town Day is March,
the month every city is founded in), `festivalPlaces`, `setFestival`, the report and the summary. **Nothing is held until the
mayor chooses it**: an old city, and one that is never asked, stays as it was. Three slots call you: `festivalsMonth` as a month closes, just
after `projectEvents` calls the match day; `festivalsHour` before the visitors are counted, only when there is a record; and
the reads the other systems already make while `now` is set: `festivalVisitors`, `festivalCrowd` (cars in from the highway,
as a match day's), `festivalMood`.

**You build:**
- `festivalsHour` (it runs at 48 minutes past each hour; set `from` to the hour itself): open (pay `cost` on the `festivals` line, choose the place, set `now`, push `festival`), close
  (`last`, `festivalOver`), or call it off (`festivalOff` with `why`). A park bulldozed or flooded mid-festival ends it.
- The season: from the first match day on, a visiting neighbour (their towns; `LEAGUE.others` where there are too few), a
  result from your dice and the city's mood and size, the table, the cup in the season's last matches, `matchTakings` and
  `prizeMoney`. There are six match days a year (`matchDays.every` is 2), so plan the league round that.
- The tab: the year as a strip of six, each a card with its size as three choices and its place; the season below when there is
  a stadium. A first nudge the month before a festival nobody has chosen (once a city, never a pop-up).
- The picture: fireworks, blossom, stalls, lanterns, strings of lights, bunting, a crowd: from `now` and the display clock
  alone. `Calm.soft` tones the bursts down; each has its number in `FESTIVAL_QUALITY`.
- The cheat `festival` for tests and pictures (`festivalCheat`).

**Give the others:** the events, `CityStats.festivals.now`, the `festivals` query.

**Budget:** `festivalsHour` under 0.2 ms at 100,000; the frame's stats grow by under 300 bytes; the picture as above, at the
festival, at night, at High: under 60 draw calls.

**Tests:** each festival over a year in a town; money short; the place gone; the same results from a save and in two
players' cities; a stadium town's visitors on a match day as M17 has them; `balance.ts 20 careful` unmoved (nobody chooses), and a run
with all six big that a city of 20,000 can afford but feels; xbrowser: hold one, and a season's year.

**Done** when you can choose a year of celebrations once, and be glad each time one comes round.

## 4. Life on the water (sim)
**Yours:** `src/sim/systems/ferries.ts`, `waterLeisure.ts`, `src/data/waterLife.ts`, `src/render/waterLife.ts`,
`src/tools/beachTool.ts` (tool id `beach`), `src/render/assets/waterModels.ts`, `styles/life/water.css`, `tests/waterLife.test.ts`,
`tests/lockstep/waterSection.ts`, `e2e/life-water.spec.ts`.

**Shared:** `src/tools/manager.ts` (the tool), `src/ui/Toolbar.tsx` (the beach brush in the Parks row, test id
`tool-beach`, and its options), `src/render/assets/civicModels.ts` (your models' ids),
`src/models/heights.ts` (written by `npx tsx scripts/workshopHeights.ts`: the Workshop offers your buildings too, and
`tests/workshop.test.ts` fails with your flag on until it knows their heights), `src/sim/systems/economy.ts` (`moorings`,
beside `beaches`), `src/ui/Inspector.tsx` (a pier's line is there; the marina's and the beach's figures), `src/game.ts` (the
selected ferry line's `path` in the route tint, in `showSelection`'s lines), `src/client/lifeNotices.ts`, `invariants.ts`
(`checkBeach`), `sync.ts` (the `beach` line), `src/sim/systems/advisors.ts` (one entry: a pier with no line).

**You have:** piers and the shore's buildings are civic buildings (`CivicDef.ferry`, `.leisure`, `waterfront: 'pier'`: their back
edge over water at least `FERRY.depth` deep). `WATER_DEFS` holds the ferry pier and the marina; add the fishing pier. They
join `CIVIC` only with your flag, so a build with it off knows none of them. Ferries keep nothing in the save: `ferryPiers`
gives the piers and their landings, `ferryLines` is called at the end of `computeLines`, and a `BusLine` of mode `ferry` has empty `legs`, a
`path` over the water and `stopDist` along it. Riders then come of themselves through `stopsNearNodes`, `busTime` and
`busShare`, with `FERRY.walkFactor` and `bonus`, and are kept in `transit.riders` under the first pier's id. The beach is
`SimState.beach`, a byte for each 16 m cell, painted by `paintBeach` where `sandyCell` allows.

**You build:**
- The way over the water: found on the height grid, smooth, never over land, under a bridge or round a pier; one line for each
  water its piers share, in order from one end, there and back. Lines are worked out again every round of traffic: keep the way
  by `sim.terrainEdits` and the piers' ids.
- `ferryStarted` at a city's first line. The boats drawn along `path`, slowing in to each pier.
- What a beach does: `shoreValue`, `beachMood`, `waterVisitors` (with the marina and the fishing pier) by season, heat, rain and hour;
  `waterHour` for dirty water (the ground and air pollution there are, and sewage outflows near the sand), saying so once.
- The brush by mouse and touch, showing the cells it would take and their price; a road or a building over the sand takes
  those cells out of use without unpainting them.
- The picture: sand, parasols, swimmers, moored boats, anglers, ducks, by `WATER_QUALITY`.
- Models made in code as `civicModels.ts` makes them, near, far and skyline.

**Budget:** finding the ways over a map of islands with eight piers under 15 ms, once a change; `waterHour` under 0.3 ms; the picture as
above with a full beach at noon.

**Tests:** a ferry takes cars off a bridge (the shape of `tests/trains.test.ts`); no point of any `path` over land on the coast,
lakes, river and islands maps; two waters, two lines; a pier flooded or bulldozed; a beach empties when it is cold, wet or dirty; undo; a
v34 coast town with a pier placed plays on the same from a save; xbrowser: a line's riders for a month.

**Done** when a ferry is worth building instead of a bridge, somewhere, and a hot Saturday on the beach looks like one.

## 5. The sticker book (page, and what the sim counts)
**Yours:** `src/client/stickers.ts`, `src/data/stickers.ts`, `src/sim/systems/stickerFacts.ts` (read only),
`src/ui/Stickers.tsx`, `src/ui/stickerArt.tsx` (the drawings), `styles/life/stickers.css`, `src/render/looks.ts`,
`e2e/life-stickers.spec.ts`.

**Shared:** `src/ui/CityPanel.tsx` (the Achievements tab says where the book is), `src/render/streetProps.ts`, `streetLights.ts`,
`traffic.ts`, `transit.ts`, `buildings.ts` (a look's colour or shape, read from `src/render/looks.ts`, one place in each),
`src/ui/PhotoMode.tsx` and `src/client/lessons.ts` (one `count` call each).

**You have:** 14 achievements as stickers under their own ids; `StickerCheck` by `achievement`, `city` (a `StickerFact` the
`stickers` query counts) or `page` (a `PageCount`); `stickerProgress`, `newlyWon`, `cleanStickers`, the record in
`localStorage` `citybloom.stickers`, `LOOKS` and `StickerBook.look(kind)`. **A new sticker is never a new achievement**: those are in
each city's save, so one more would change every city that has earned it. The sandbox wins none, as it earns no achievements.

**You build:** about 60 stickers over the 12 pages, each drawn; the book, a page at a time, silver outlines for what is
to come with how far along you are; the peel and stick when one is won (quiet, once, and all at once for a book opened on an old
city); the looks for lamps, benches, cars, buses, roofs and a flag, on this screen only. In a shared room, at most a look's
id beside the player's colour, unknown ids drawn as the game's own; leave that until the rest is done.

**Expect from the others, at the join-up:** facts for festivals, ferries, beaches and people followed.

**Budget:** the `stickers` query under 1 ms at 100,000 and asked every ten seconds at most; the art under 40 KB; looks add no
draw calls.

**Tests:** every sticker can be won and is on a page; each has art; a hostile record; the 14 keep their ids and dates; a city's hash is the same
with the book full or empty; e2e: win one, see it stuck in, wear a look, reload, on a phone.

**Done** when a child would want to fill it, and nobody is told off for what they haven't done.

## 6. Two new lands (sim)
**Yours:** `src/sim/terrain/generate.ts` (nobody else may touch it), the `islands` and `desert` lines of `src/data/world.ts`,
`src/data/climate.ts` (`arid`, and a climate for the islands if `maritime` is too cold), `src/render/trees.ts` (palms and cacti),
`tests/lockstep/landsSection.ts`, `tests/lands.test.ts`, `e2e/life-lands.spec.ts`.

**Shared:** `src/render/terrain.ts` and `palette.ts` (colours by climate), `src/render/mapDiorama.ts`, `src/ui/menus/MapStage.tsx` and
`NewCity.tsx` (six cards at 1280 × 800 with none below the fold: two are now), `src/data/match.ts` and `challenges.ts` (their own lists of
presets; add to the end, and a past week's challenge must not change), `src/sim/systems/weather.ts` (flash floods, by `arid` alone),
`src/sim/ai/mayor.ts` if the balance mayor can't found a city there.

**You have:** both presets in `MapPreset`, `ALL_PRESETS` and `PRESET_CLIMATE`; `MAP_PRESETS` offers them once your flag is on, and
with it `tests/terrain.test.ts` runs its rules on them (dry land over 55 %, water, woods, a gentle way in, a first grid of streets on four
seeds of each: if a rule is wrong for a desert, say so and give that preset its own number). Until you shape them both are plain
hills. `tests/terrainGolden.test.ts` holds the other four, at both terrain versions, to the bit: draw no number from
`TerrainGen.create`'s dice, and add no term to `height`, that they would notice. `TERRAIN_VERSION` stays 2.

**You build:** the islands (a main one with the highway's causeway and the railway's, others to reach by bridge and ferry; shores gentle
enough for `sandyCell` and deep enough for `FERRY.depth` and a seaport); the desert (mesas to look at and a flat floor to build on, one river, little ground
water, oil, few trees, a flash flood now and then with a warning); how each looks at every hour and season, close and whole, and the scenery
beyond the map; and the map cards.

**Budget:** a map made in under 1.3 times the river preset's time; the picture no dearer than Coastal Bay's.

**Tests:** the golden; both lands on twenty seeds (start area, water's share, an island each side of a ferry's reach, a pump that works by
the river); a careful mayor's six years on each that doesn't fail or walk it; the climate's year; a saved city's ground the same
on opening; xbrowser (then make `determinism.test.ts` ask for four different maps).

**Done** when you would found your next city on either, and it would not be the same city.

---

## Joining up (after all six)
One agent, on `city-life`, in this order: 6, 4, 3, 5, 1, 2 (each builds on what is in before it). Then: the paper's templates for festivals,
matches, ferries, the beach, stickers and people; diary lines for festivals; stickers for each feature; the islands with a first
ferry; tips and a Learn lesson; the top bar with three more buttons in a war city at 1280 and on a phone; `npx tsx scripts/lessons.ts --resave`;
`PROTOCOL` raised if a room's players could be on builds with and without City Life; bench, balance, xbrowser, the phone memory probe and a
playthrough of all six; then PROGRESS, DECISIONS, DESIGN, README and CLAUDE.md.

# PROGRESS

## The three updates played by somebody who hadn't built them (branch `fresh-eyes`, 28 December 2026)
On `next-update-5` (b40ec3c1). Played on an iPhone's screen in WebKit, sideways, from 950 to 5,000 residents, then two and three in one online room.
- **Must go out with, or before, the next update:** after an update no city opened for anybody who had played before ("Building the scene…" for good), wherever
  `src/client/later.ts` itself hadn't changed since. Mended in `scripts/vite-late.ts`; `tests/lateNames.test.ts`, and `e2e/m15-publish.spec.ts` compares its two builds.
- Mended as well, each with a test: people near by in black on a phone; the clonk and the High Street's word lost on whoever was walking; two quick taps in the
  tray buying two; the room as small as a stamp once the phone is turned upright with the tray out; a friend who joins a paused city shown it running; the bell unseen by a
  mayor who is at home; two friends in the dig given the same piece, each with the other's back before it; the rubber duck over its button; "costs $0" of a present; "wind turbines is", "Dodgems is"; a tip about going in after one has been in; the
  question at a card's foot out of sight.
- **What one paid for, seen (28 December; looked at on the owner's phone, both ways up, by day and by night):** a step of the High Street comes up out of the street one thing
  after another, seen along the street and with no card over it, and people come to look, whatever the hour; the dog and the clock are looked at from near by
  (`src/render/high/rise.ts`, `look.ts`, `HighClient.tell`). At the mayor's house the card folds away on a phone, the house is seen from its garden's side, and somebody tries the
  slide (`HomeClient.paid`). A small card has "Take a picture" and "What's next?"; no tip and no news comes over it (`Game.justPaid`, `AfterCard`), and touching anything else puts
  it away. From high up balloons and a warm ribbon mark the street and a flag the house (`src/render/farOff.ts`, `high/carpet.ts`: none within 170 m, none of the ribbon on a data
  map). Furniture has its picture's colour, lamp posts stay whole before the camera, a friend at the same stall hides no goods (`Lens.past`), and Undo says why it stops at the
  house.
- **Known:** the picture stands still for a moment as a step is paid, before anything moves: 0.08 to 0.14 s in WebKit on the iMac, on a phone's screen in the demo town, and 0.09 to 0.2 in
  Chromium, much as it was before any of it came up out of the street. Nothing is laid twice, and from the third step on the roads aren't laid at all: it is the street's own furniture, made anew at
  every step as one mesh of both its shapes (`HighEffects.raise`, 0.04 to 0.13 s of it: `Merger.add` a third, `Merger.build` and `slim` a fifth each). Left as it is.
- **On a phone the present steps aside for a tip** (2dc13e79; `HomeClient.shows`, `alone`): whoever left its card standing was told nothing any more, neither that the power was nearly used up nor
  that a friend had come (`m39-friends`, `first-hour-phone` and `second-hour` had seen it). It has twelve seconds to itself each time it comes up; anywhere but on a phone both are there.
- **The round after it** (night of 28 December, all on the iMac, with a version of its own in every build so that `&v=` was in the addresses). On 1915a593: Chromium 176 files, 577 passed and 3 failed, the
  present's three; the six playthroughs, 16 of 16; WebKit 44 files, 202 passed, 9 skipped, 4 failed, the present's two and the two known ones (`menu-tidy`, `owner-phone`). On 2dc13e79, with the present mended: 15
  files round the present and the house, 69 of 69, and once more the playthroughs and every file with tips on, 50 files, 234 of 235; the last was `life-people`, a notice under the test's own finger
  (mended, 6 of 6). Updates from the live game to 24b06488 and to 1915a593, and from the one to the other: a city opens, in both engines. Not run again, as nothing there changed: balance, challenge
  weeks, old saves, the first download and two browsers joined directly.
- **The unit suite and Node on the iMac:** the whole suite is through on 884bcae5 with a process for each file (`npx vitest run --project unit --pool forks`): 596 files, 14,740 passed, 1 skipped, none failed. In
  threads, as `vitest.config.ts` has it, Node 26.9 itself fell over in two of three whole runs, near the end, in its own garbage collector (SIGILL, SIGSEGV or SIGBUS in V8's marking or scavenging), with no
  test failed. It isn't one file: what was on the go was different each time, and 69df377c, before these mends, does the same (2 of 80 runs of the 255 small files that end the suite; since then 3 of 70).
  An exit code of 128 or more is no pass: run it again with `--pool forks`.
- The hall of the dig is ordered from the card alone: meant so (docs/DECISIONS.md).
- Not played: two in one dodgem, "Give it back to the cars" to the end, and a real phone.

## The mayor's house and the High Street on the dig (branch `next-update-5`, 28 December 2026): joined, and through the full round
From `next-update-4` (a61131a3): `mayors-house` (b8fc4f94), then `high-street` (0695d2a3). Saves 38, protocol 19; the next two sections have what is in them.
- **One thing at a time** in a town big enough for all three: the present, a month after its answer the dig's flag, a month after that the High Street
  (`QUIET` in `src/client/toldOnce.ts`; `HomeClient.first`, `DigClient.first`, `HighClient.waits`; `tests/homeFirst.test.ts`). Where tips are off nobody waits.
- **The mayor on the High Street** (`tests/houseOnHigh.test.ts`, `e2e/house-on-high.spec.ts`): whichever came first, both stand, are undone and saved each by
  itself. A bench could stand right before the gate, where whoever answers the bell comes out: it stands 3 m further along now (`mayorsGate` in
  `src/render/high/plan.ts`).
- An old save goes up by 36, 37 and 38 in turn and is the same city. Learn's towns are at 38. The builder's lists grew by the house's alone.
- **Run on the iMac on the join** (be2ea290, 28 December; only papers and the shape of one test since): types, lint; the whole unit suite, 590 files, 14,693
  passed, 1 skipped, none failed; the live tests (28); the cross-browser test, 10 of 10 in Chromium and WebKit, two for Firefox's engine skipped. In
  browsers, all at the first go: the house's two specs, the High Street's, the dig's four and the two together, 26 tests in Chromium and 26 in WebKit;
  `step-inside`, `inside`, `mates-inside` and `mates-toys` in Chromium.
- **The full round** (81fb1686 against 993a78f8's game code, all on the iMac, 28 December; nothing in the game had to change):
  - Six balance cities (two seeds, three mayors, 12 years) are the same key by key but for the save's version. Challenge weeks 0 to 55 are all won and
    56 of 56 runs replay the same; so do 72 careless runs of weeks 40 to 63. 91 old saves play on to the same hashes.
  - Chromium: 174 files, 574 tests, and the six playthroughs, 16 tests, all at the first go. WebKit: 57 files, 223 passed, 8 skipped, and the five failures
    known from before (`menu-settings` 3, `menu-tidy` 1, `owner-phone` 1), the same five on 993a78f8. Two browsers joined directly, in WebKit: 7 of 7 (one counted above).
    The mayor's house's own two files, last: 6 of 6 in each engine.
  - First download 1,656 KB before the menu (it was 1,637), kept offline 2,660 KB in 138 files (2,436 in 118): mostly the furniture and the furnishing.
  - Big city (105,000 residents): 0.70 ms a tick, as before (0.69).
  - Pictures, on a phone's screen: WebKit keeps 60 a second everywhere. Chromium uncapped: the High Street on foot in its middle (32 people) 2.8 ms a
    picture, the same street before 2.5; by the dog 3.1 (2.6); from the map with 54 people 2.0 to 2.1 (1.9 to 2.0); a full room of the mayor's 2.0, as a
    home; by a pit, in a town that has a High Street too, 3.2 to 3.3 (2.9 to 3.2).
- **What waits**: a real phone, and the owner's word on whether furnishing by thumb is fun. If the furnishing changes: `mayors-house`, `mayors-furnish` and
  `house-on-high` in both engines, `tests/home*.test.ts`, `tests/houseOnHigh.test.ts`, and the cross-browser test if a rule of the city's moves.

## The High Street (branch `high-street`, 28 December 2026): done, and tested through the page in Chromium and WebKit; a real phone is still to come
On `next-update-4` (a61131a3), for the update after the mayor's house (docs/plans/high-street.md, with what a closed street does to a town):
- **One street a town, five steps** (`highStreet {step, seg?}`, step 0 gives it back): from the second on it is closed to cars. Which street, prices
  and undo in `src/sim/systems/highStreet.ts`, what closing does to the roads in `highWays.ts`, where a car is left at a house in `kerbs.ts`,
  figures in `src/data/highStreet.ts`. Permission `projects`; none in challenges, scenarios while they are played, matches and maps.
- **Saves 38, protocol 19** (36/17 are the dig's, 37/18 the mayor's house's; the migrations to 37 and 38 change nothing).
- **Measured** in three saved towns and, nine months on, in 23 small ones: nobody cut off, nobody out of work, about 5 % longer to work.
- **The page** (40e07fbe): `ClientWorld.closedToCars()`, paving in `roadStyle.ts`, people on to their door in `src/render/toTheDoor.ts`, guide, rescue and jobs.
- **Its looks and its card** (56ef2854): `src/render/high/` (late part `high`, `renderer.high`), `src/ui/HighStreet.tsx`, `src/ui/HighButton.tsx` (`tool-high`),
  `src/client/high.ts` (`game.high`); the `highStreets` query says why not and which streets would do.
- **On foot** (e0108e82): `src/street/high/` (late part `highDown`, stub `src/street/highPart.ts`): lanterns, tables, fountain, stall, band, benches, noon.
  `StreetHost.settle(Stay)` is new: somebody stays put, sitting or standing, until they walk off. Test API `getHighStreet()` (`drawn`, `counter`).
- **Drawn in one call** (`src/render/high/standing.ts`, `thin.ts`): whatever stands still is one mesh, thin from far off; what an engine makes move leaves it
  while it moves. A phone draws 7,300 to 8,400 triangles of it from the map (it was 41,600) and about 12,000 on foot, before the goods had a shape.
- **One crowd** (`src/street/people.ts`, `src/street/plain.ts`): on foot, on a phone, the six people in the picture nearest the camera, within 12 m, are round and have a face (1,680 triangles), everybody else has a plainer
  body (328, one draw call), for passers-by, zoo, park and dig as well. By the dog 18,900 triangles instead of 73,400 (counted).
- **Goods with a shape** on its stalls (`src/render/high/goods.ts`), lit a little by themselves (`fairMaterial(lights)`, `LIT`); meals of slices, rings and scoops.
- **An engine** comes down it, on a wide street and a narrow one, at 1× and 3×, and nothing and nobody is in its way (`tests/highStreetEngine.test.ts`): strollers step away from it
  (they had stepped under it), and nobody turns round between the tables (`onward` in `src/sim/systems/vehicles.ts`). In a street that leads nowhere the last 15 m stay empty for it
  to turn in (`leadsNowhere` in `highWays.ts`, `HIGH.turn`), and the card says so.
- **Two friends on one place**: whoever came into the room later moves over (`MakesWay` in `src/street/high/play.ts`). An awning over the camera fades (`seeUnder` in `seeThrough.ts`).
- **What a town gains** (`src/sim/systems/highGains.ts`, `HIGH.gain`), weighed in 23 small towns over nine months: people +0.4 % (give or take 0.5), mood +1.6 points
  in 100, about $470 a month. Six balance cities without one are to the bit what they were.
- Tests: `tests/highStreet*.test.ts` (rules, gains, page, looks, on foot, fuzz with `SEED= RUNS= STEPS=`), `bulldozeTool`, `tests/lockstep/highSection.ts`;
  probe `npx tsx scripts/dev/highstreet.ts <saves> [--all] [--months N] [--street name]`.
- **Looked at** in headless Chromium on the iMac's graphics, by day and night, from the map and on foot, sideways and upright: the card and its five steps, a dead end, a fire engine, an ambulance and a
  police car coming through, the fountain, a table, every kind of stall, the band; and two friends at one table, one stall and the band.
- **Run** (28 December): `e2e/high-street.spec.ts` 3 of 3 in Chromium and in WebKit; the unit suite whole: 14,523 of 14,526 in 581 files, one skipped, and two that
  asked for the save and protocol numbers of before (Learn's towns are at saves 38 now, `scripts/lessons.ts --resave`; both pass since); the cross-browser test: 10 of 10 in Chromium and WebKit, the two for
  the SpiderMonkey shell skipped (the iMac has none).
- **What it costs**, on a phone's screen on the iMac's graphics with no cap: from the map 1 to 2 % of the pictures a second and 7,000 to 9,000 triangles; on foot by the band both hold the
  walk's 60, with 0.5 ms more of work a frame and 32,000 triangles more, two thirds of them people.
- **Its noises** measured beside the street's (`streetCheck.ts`) and brought to -25 to -36 dB (`HIGH_TRIM`); the clock strikes at -20. Nobody has heard them.
- **Later** (the plan's last list): a real phone, the clock out of the picture from right under it at noon, a bench beside a stall.

## The mayor's house (branch `mayors-house`, 27 December 2026): the first slice stands, to be looked at before more is made
On `the-dig` (619c7e0d, all five finds, on `next-update-3`), for the update after it (docs/plans/mayors-house.md):
- **At 2,000 residents the town gives its mayor a house**: free, one a city, a bit crooked. Two rooms, a slide out of the bedroom window
  ($8,000), a duck pond it ends in ($12,000), "have it put straight" ($500, then twice as much each time: it leans the other way), and
  thirty-three things from $100 to $8,000 to furnish it with by thumb. Rules in `src/sim/systems/home.ts` (`Civic.home`; commands `homeDo`,
  `homePut`, `homeSell`, `ringBell`, `slideDown`), figures in `src/data/home.ts` and `homeThings.ts`.
- **Saves 37, protocol 18**; `STREET_PROTOCOL` stays 13. A city without the house hashes, saves and plays as before; none in challenges,
  matches and scenarios while they are played.
- **Furnishing** by a drag or by taps; what was sold can be had back while one arranges (`homePut` with `back`, `Home.sold`). What is on stays
  on when things are moved (`src/inside/carried.ts`). The tray's pictures are one sheet (`src/home/tray.webp`, taken by
  `node scripts/dev/homepictures.mjs`; a test says when they are out of date), and a clumsy finger, or two friends' at once, is tried on a real
  city by `tests/homeThumb.test.ts` (`THUMB_ROUNDS=40` for more).
- **One thing at a time at 2,000 residents**: the present first, and the flag of the dig waits until its card is answered or the house stands, and a
  month more (`HomeClient.first`, `DigClient.waits`, `tests/homeFirst.test.ts`).
- **The shelf** in the front room fills by itself (the front page, the fair's wheel, a jar with the first disaster, a gnome): worked out from
  what the city remembers, no state of its own. **The bell** at the gate is heard by the whole city; a friend's first ring brings a duck in a hat.
- **Drawn and said** by two late parts (`src/late/home.ts`, `furnish.ts`). `game.home` (`src/client/home.ts`) is what the page knows of it.
- Pictures: `docs/screenshots/mayors-house/` (`the-house.jpg`, `inside.jpg`, `down-the-slide.jpg`).
- Tests: `tests/home.test.ts`, `tests/homeRooms.test.ts`, `tests/lockstep/homeSection.ts`, `e2e/mayors-house.spec.ts` (four of four in Chromium and
  in WebKit: by a finger both ways up, by keys on foot, two friends).
  `e2e/mayors-furnish.spec.ts` (corners, taps, a call, no money; two friends at once) passes in both as well.
  Both again on the joined branch (e692dcaa, 27 December) with "Put it back": six of six in Chromium and in WebKit; the button was looked at sideways,
  upright and on a laptop. The tray's first opening was traced: it isn't the tray that loses frames there (docs/plans/mayors-house.md, "Weak points").
  The room's and the dig's specs on the joined branch (`inside`, `inside-words`, `mates-inside`, `lost-tap`, `mates-toys`, `step-inside`, `door`, `the-dig*`,
  `two-in-a-car`): 38 of 38 in Chromium, 37 in WebKit (e692dcaa); the other (`the-dig-teapot`, "let go of") was the test's, mended with 619c7e0d. On 6f3f34fc
  the house's two and the teapot's again, all eight in both. "Two friends furnish" had failed twice in fourteen: it reached for the chair before the room
  had come to rest (`still` in the spec waits for that); sixteen of sixteen since.
  The house's chimney is a piece of its own since then (`home_chimney`): the crooked cottage is known by the other (`tests/kitTech.test.ts`).
- **Run whole on the iMac, 27 December, on 6f3f34fc** (the dig's 619c7e0d joined): the unit suite, 14,531 passed, 1 skipped, none failed; `XB_FIREFOX=0 npm run
  xbrowser` green in Chromium and WebKit, the house's section in it (Firefox's engine isn't on the iMac: `xbrowser.yml` has it). Types and lint clean.
- **Joined with `the-dig`** (8406fbaf, 4e40c0df with her ship's hall mended, then 619c7e0d; 27 December): types, lint and 173 named unit files of the house, the
  dig, the street, the rooms, the builder, the lockstep, the war and the old saves, green. Learn's towns are at saves 37 (`npx tsx scripts/lessons.ts --resave`).
- **To try on the phone**: furnish a room with one thumb for five minutes. Is it fun? Nobody has held it yet; everything after it depends on that.

## Something under the hill (branch `the-dig`, 27 December 2026): five finds stand, each from the flag to the room
On `next-update-3` (c3b36848), for the update after it (docs/plans/the-dig.md):
- **A dig**: from 2,000 residents a flag stands beside a road ("Clonk!"). Four holes, each deeper, $5,000 to $15,000 and a game month each,
  then a hall for $20,000. Rules in `src/sim/systems/dig.ts` (`Civic.dig`, commands `digOn` and `digBrush`, the read-only query `digSpot`),
  figures in `src/data/dig.ts`, each find's words in `src/data/digs/`.
- **What can be down there**, by the city's seed: forty gnomes and a general (rubbed free; they only move when nobody looks), a tram from 1911
  (wound up with a winch; rung for, eaten in, and rocked by two until umbrellas fall out) and a dinosaur who was digging (knocked free, a note a
  bit; its ribs are played, by two as a duet, and it works to music), a pirate ship (hauled free by a rope, pull by pull; her cannon fires one sock at a
  time at whoever stands nearest, and two keys open a chest) and a giant's teapot (a thumb on its steam, and let go; two ropes lift its lid, and there are
  moles in it). Each has a hall and a room; the plan lists the files a find is made of.
- **Saves 36, protocol 17**; `STREET_PROTOCOL` stays 13. A city that doesn't dig hashes, saves and plays as before; none in challenges,
  matches and scenarios while they are played.
- **Drawn** by a late part (`src/render/dig/`, `src/late/dig.ts`): the pit is cut out of the lawn and one walks down into it. **Down there**
  (`src/street/dig/`) a `Lens` has the view and the hands to itself. After dark the lamps light walls, floor, find and whoever is down there.
- **Every city gets a flag**: free land by a road, else an empty zoned lot, else a field behind the houses with a path to it
  (`src/render/dig/path.ts`). `npx tsx scripts/dev/digspots.ts <saves> [--zoned]` says where it stands in saved cities, and how long that takes.
- For tests and pictures any find can be had: `{ type: 'cheat', cheat: 'dig', find, state, free }`.
- **Played by a finger from the flag to the hall** (gnomes, tram, bones; sideways, 1×): two and a half minutes of play and three of waiting for the hall. The
  notice opens the flag's card, whoever comes up finds the pit's card open, an empty hole is dug on from down there (`Bent.further`, `digOn`), and
  nothing is said twice. The digger's third hole couldn't be finished by hand (bits of its crust lay outside the picture): mended, `tests/digBones.test.ts`.
- **What a tap by the flag means**: `DigClient.hit` (`tests/digFlag.test.ts`); a pit and its hall are pointed at by what stands there (`src/render/tops.ts`).
- Pictures: `docs/screenshots/the-dig/` (`the-dig.jpg`, `down-there.jpg`, `the-tram.jpg`, `the-digger.jpg`, `the-ship.jpg`, `the-teapot.jpg`).
  Tests: `tests/dig*.test.ts`, `tests/lockstep/digSection.ts`, `e2e/the-dig.spec.ts` and, two players, `e2e/the-dig-two.spec.ts`:
  all pass in Chromium and in WebKit.
- **Seen in browsers and played by a finger, all five** (27 December, evening; the end of the plan says what came of it): the dig's four specs and the nine
  of the street and the rooms in both engines, the whole unit suite (572 files, 14,370 passed, 1 skipped), `xbrowser` in Chromium and WebKit, the live
  tests. Mended on the way: nobody could walk up to the ship's wheel, an empty hole of the teapot's showed bare earth, a corner of sugar came
  through the cup.
- **The full round** (night of 28 December 2026, all on the iMac, all on the one commit 993a78f8; the version before it is c3b36848):
  - types, lint and format; the relay's live tests (28); the same city in Node, Chromium and WebKit (10; Firefox doesn't start there). The whole unit
    suite was run on 619c7e0d, whose code is the same.
  - Chromium: 172 files, 570 tests; 567 at the first go. The other three were the tests' own doing, mended in 5bbf9f69 and run again: a click on the map
    fell on a notice (`fast-hands`, `m6-traffic`: a town with everything unlocked gets its flag at once, and "Clonk!" is one notice more in the
    corner), and a street was sought while the view still glided (`first-hour-phone`; it misses now and then on c3b36848 too). A click on the map
    after days gone by at once is `clickMap` (`e2e/phone.ts`). The six playthroughs: 16 tests.
  - WebKit: 55 files, the dig's four among them. The same three as on c3b36848 fail five tests (`menu-tidy`, `menu-settings`, `owner-phone`); the
    sixth to fail was `first-hour-phone`'s, mended. Two browsers joined directly, in WebKit: seven tests, all passed.
  - Balance: two seeds, three mayors, twelve years: the same six cities as on c3b36848 but for the save's version (36 for 35): a flag is worked out
    when it is asked for and nothing of it is kept. Challenge weeks 0 to 55 end on the same score; 48 careless runs of weeks 40 to 55, with houses on
    fire pulled down and put back, replay to the same city.
  - 83 old saves, scenarios and lessons (from save 10 on) open, play two days and open again as on c3b36848. Eight cities saved with two houses each
    that burned for ever: there they burn on, here they are out within a day.
  - Beside an open pit, by day and at night, and in the five halls a phone's screen keeps the 60 pictures a second it is held to in WebKit, as the street
    without does. What a picture takes in Chromium let off its leash: 2.5 ms from the kerb with only the flag there, 2.6 to 3.1 beside a pit (the tram's is
    the dearest); from the map no difference; in a hall 1.8 ms of work, in a home 1.6. A street, a room, the wheel and the dodgems keep their 60 as on
    c3b36848, and the big city's ticks are as they were (0.68 ms with 105,000 residents).
  - Before the menu a new player fetches 1,637 KB (1,629 before); 2,436 KB are kept for playing offline (2,341 before), 57 of them the finds' drawings,
    which only a city with a flag or a pit asks for.
- **Not run**: Firefox; `soak`; the rest of the files in WebKit; a real iPhone (the list "To try on the phone").
- **`burning-undo`** (5664f6ca) is in: a house that burned for ever is put right as a city is opened. An old save goes through it and through 36
  (`tests/dig.test.ts`).
- **Joined with `next-update-3`** (c3b36848): what hands do down there is `g` in the street's word (`d` is how a dodgem is driven). **Joined with
  `the-dig-2`** (ad055732): the ship and the teapot, with `the-ship.jpg` and `the-teapot.jpg`, `tests/digShip`, `tests/digTeapot`, `e2e/the-dig-ship`
  and `e2e/the-dig-teapot`. Before that all fifteen browser tests of the dig had passed in Chromium, thirteen in one go and two after a mend or a second
  try.
- **Checked on the joined branch, without a browser** (27 December, two workers): types, lint, and 100 named unit files of the dig, the street, the
  rooms, the park, matches, the builder and the lockstep, all green; the five halls, budgets, code list and fixtures made anew came out as they were (603 pieces, 24 at the end).
- **The ship's hall was red in two files nobody had named** (`tests/kit.test.ts`, `tests/flicker.test.ts`; the mayor's house found the first): posts and a
  door open at one end, two colours in one plane at her stern and on the waves, and a wheel that hung over the porch. Mended in the pieces and the recipe;
  whoever adds a piece or a design runs `tests/kit*`, `tests/designs`, `tests/flicker`, `tests/builder` and `tests/inside` as well.
- **Run whole on the iMac, 27 December, 14:28**: the unit suite, 14,010 of 14,022 (1 skipped, 11 failed). Nine of the eleven were real and are mended, each run
  again and green (stand-in games in tests that knew of no dig, Learn's towns at saves 35, what is for two must start by a step); `tests/park/haunted` and
  `tests/park/teacups` only ran out of time on a full machine and pass alone. The suite hasn't been run whole since. The cross-browser test is green in
  Chromium and WebKit; Firefox's engine isn't on the iMac (`xbrowser.yml` has it).

## Two in one car, the dodgems, lamps at night and the fair's present (branch `next-update-3`, 27 December 2026): joined
**The update trap (28 December):** as it stood (125bea22) this version would have opened no city for whoever had played the live one; mended in
`scripts/vite-late.ts`, `src/client/goTo.ts` and `src/pwa/sw.js`, and tried from the live game's own files in both engines with
`scripts/dev/updatetrial.mjs` (docs/DECISIONS.md). The rounds below ran on the code before it; since then only those files changed.
For the update after the one below, with its tip (feaecea3) in it. In it so far:
- **`two-in-a-car`** (1249df3d): hop in beside a friend who drives, with a horn of your own and the pizzas to throw; a hose each at
  a fire (docs/plans/two-in-a-car.md).
- **`read-next-3`** (261af99d), the room, matches and saving on a phone, read: a quick match's city is kept while it is played, so a
  phone that goes into a pocket no longer loses the match (`match0` to `match3` in `src/client/saves.ts`); whoever rides along is
  back in their seat after a line that dropped for a moment.
- **`night-lights`** (c08306fa): planes, ships, ferries, boats, trains and the forces' aircraft have their lamps at night.
- **`first-ride`** (82006607; docs/plans/first-ride.md): the travelling fair leaves a city's first theme park its pitch and its old
  helter-skelter: the gate costs $5,000 instead of $12,000 and the first ride nothing, once in a city's life (`SimState.fair`,
  `ParkThing.gift`, `FUNFAIR` in `src/data/park.ts`), so a town of a thousand has its first ride in one to two months instead of five
  to sixteen. Every card of the park's row says its price. Three ideas for 2,000 to 5,000 residents, for the owner to choose from, are
  at the end of the plan.
- **`dodgems`** (abb84ecc; docs/plans/theme-park.md, "The dodgems"): driven with a thumb: a bump takes the top hat off somebody, nose
  to nose swaps the piles, and a hen picks the winner. Every page reckons all nine cars by itself from which way each thumb pushed.
  Now every ride of the park can be ridden; and a coaster has no leg where another ride stands under it.
- **`lost-tap`** (6ac194eb; docs/plans/lost-tap.md): no tap in a room is lost without a word: a finger on a toy is the toy's and not a
  chair's or a friend's behind it, a tap beside a resting thumb counts, what was under the finger as it came down is what is meant, and
  what can't be says why. Two friends who come in at a door together stand still beside each other (`src/street/mates/apart.ts`).
- **Where they meet**: whoever goes down second comes out beside a friend on foot (`Mates.near`), but not beside one who races, hides,
  drives or sits in somebody's car.
- **Protocol 16** (`relay/protocol.ts`) is one version for all of it: the street's word has whose car somebody sits in and
  how they drive a dodgem, and the first park's price is a rule of the city. `STREET_PROTOCOL` stays 13, saves stay at 35.
- **Mended in joining**: what is thrown in a room no longer flies under the words said of it for a frame (`src/inside/stir.ts`); the test
  of toys for two taps on both pages at once, and the half second between them is gone (docs/plans/lost-tap.md).
- **The full round** (27 December 2026, all on the iMac, all on the one commit c3b36848; the version before it is feaecea3):
  - types, lint and format; the whole unit suite (14,042 passed, 1 skipped); the relay's live tests (28); the same city in Node, Chromium
    and WebKit (10; Firefox doesn't start there).
  - Chromium: 168 files, 554 tests, every one at the first go (`m15-publish` in software). The six playthroughs: 16 tests.
  - WebKit: 51 files; 47 clean, and the other four (`menu-tidy`, `menu-settings`, `menu-challenge`, `owner-phone`) fail 11 tests,
    as they do on feaecea3 (`menu-challenge` one of its tests, not always the same). Two browsers joined directly, in WebKit: seven tests,
    all passed.
  - Six of those eleven were the tests' own doing (what a page asks for by way of its service worker passes a test's stand-in by): mended
    after the round, in the tests alone, and `menu-challenge` and `menu-tidy` run again in both engines. The five that stay: a finger's
    swipe, a picture kept in the browser's store, and three that are out by a part of a pixel.
  - Balance: two seeds, three mayors, twelve years: the same six cities as on feaecea3, to the last byte. Challenge weeks 0 to 55 end on
    the same score, and 32 careless runs of weeks 40 to 55 recorded on feaecea3 replay here to the same city. (No challenge has a park.)
  - The big city: ticks as they were (0.66 ms on average with 105,000 residents, on both). On a phone's screen in Chromium and WebKit, a
    street, a room, the wheel and the new dodgems keep the 60 pictures a second they are held to, by day, and the street and the wheel
    at night, with the same work a picture as feaecea3 (2.5 to 4 ms). (The town measured has no planes or ships: their new lamps aren't in it.)
  - Before the menu a new player fetches 1,629 KB (1,622 before); 2,341 KB are kept for playing offline (2,333 before).
- **Not run**: Firefox; `soak`; the rest of the files in WebKit; a real iPhone (the list "To try on the phone").

## Rides, rooms and the first hour (branch `next-update-2`, 26 December 2026): joined
For the update after the one below, from `main` as it is live (569dfea2). Its parts:
- **`park-rides-2`**: five more rides to sit on, alone and with friends: the swing ship, the carousel, the teacups, the haunted
  house (a scene of its own, drawn in place of the city: `GameRenderer.stage`) and the helter-skelter; friends who come late float in
  by balloon; mends to the wheel and the tower (docs/plans/theme-park.md).
- **`light-start`**: from the icon to playing in less time, most of all in Safari, where a new player's buildings were made nine
  times over (docs/plans/light-feet.md, "From the icon to playing"). `scripts/vite-late.ts` stops a build that would do it again.
- **`rooms-better`**: twenty-two rooms made again, a shelf of six toys that take two (27 homes have one), every toy in every room
  within reach on foot, and what is said stands clear of the joke (docs/plans/inside-rooms.md; `tests/inside/onFoot.test.ts` walks
  to them all).
- **`first-hour-2`**: the first hour played by touch and mended (docs/plans/first-hour-2.md): the Walk button is there when the card
  speaks of it, a full street says so, dirty water is explained, a theme park from 1,000 residents, and "Step inside" can be switched
  in a running city. The second hour as well: a finger's first road always comes to its question, everyday news wears off, tips take
  their turn, the park's cards say what a ride costs and which can be ridden, and the advisors speak up before power, water or sewage
  runs out, and of a loan. Five things there are a matter of taste, and left alone.
- **`iphone-round`**: everything a phone can do, by finger in Safari's engine (docs/plans/iphone-round.md): a finger the phone takes away
  no longer leaves the stick, a room or a ride stuck; a photo from the street reaches the share sheet; a typed name takes the
  suggested one's place. What only a real phone can show is the list below.
- **`read-next-2`**, the reading of all of it once joined: a ride with friends ends the same on every page after a computer slept, a
  phone was put away, a room shut or "Again!" came late (`tests/park/pagesAway.test.ts`); no picture of the city is taken from the
  street, a ride or photo mode (`src/client/overMap.ts`).
- **Protocol 15** (`relay/protocol.ts`): `setWalk`, the host's alone, and the park's 1,000 residents. `STREET_PROTOCOL` stays 13,
  saves stay at 35. Weekly challenges are as they were: no week has a park, and `setWalk` is refused while one is played.
- **Where they meet**: switched off, "Step inside" takes players out of the haunted house as out of a room (`e2e/walk-switch.spec.ts`),
  and the tutorial's last card offers a ride only where there is one to be had. A phone that takes away a finger that draws, or the
  graphics while they are asked for (`src/render/chip.ts`) or the first shaders are, leaves neither the map stuck nor the city shut
  (`e2e/stopped-city.spec.ts`). A room between two browsers goes on for the others when one page is gone (`src/net/link.ts`).
- **Checked** (27 December 2026, all on the iMac; each file counted by its last run): the whole unit suite (13,837 passed, 1 skipped; two
  of them ran out of time beside the browsers and passed apart), the cross-browser test in Chromium and WebKit, 165 browser files in
  Chromium and the playthroughs, 52 files in WebKit. Six balance cities and the bench's end as on the release. The first download is
  1,622 KB (1,616 there). Street, a room and a ride: 59 to 60 pictures a second on both, in both engines.
- **What fails there and isn't the game's:** in Chromium on the iMac, tests that join two browsers directly (its firewall doesn't let that
  browser through: all six files pass in WebKit); in WebKit, 12 tests of `menu-tidy`, `menu-settings`, `menu-challenge` and
  `owner-phone`, as on the release.
- **Not run:** `soak`, Firefox on the Macs, and anything on a real phone.

## To try on the phone: ten things only a real one can show (26 December 2026)
Everything else has been played by finger in Safari's engine (`docs/plans/iphone-round.md`). On your iPhone, held sideways:
1. Put it on the Home Screen: Share (it may be behind Safari's three dots), Add to Home Screen. Its icon, its name, no bars.
2. Drive for ten minutes in your biggest city: still smooth and sharp, and the phone only warm?
3. Sound: after the first tap, in the street, through a door, on the coaster; and with headphones.
4. Both thumbs at once: walk and look, drive and steer. Pull down the notifications with a thumb on the stick: you walk on after.
5. The camera button in the street: the share sheet opens, with Save Image in it.
6. Type with the keyboard up (a town's name, a friend's code, a building's name): the field in sight, and all in place after.
7. Turn the phone in the city, the street, a room, on a ride and in the builder, and from one side to the other: nothing is
   under the camera's island.
8. Pinch, twist and flick the map: it ends where your fingers put it, and glides as far as you'd like.
9. Leave for another app in the street, wait ten minutes, come back: the city is there, as you left it.
10. With a mate on mobile data: build together, race, ride one train; one puts the phone away for a minute.

## After Step Inside (branch `after-inside`): live since 26 December 2026 (pull request 35)
The update after that one, with `main` as it went live (4a1a9423) in it. Nine parts, joined on 18cb4ea1:
- **`hunt-panels`** (a1764fa9): on a phone every card keeps its name and its × in sight, the More menu's pictures have names, forces
  are counted out with − and +; a press the city refuses says why; no keys are named to somebody without any.
- **`hunt-builder`** (6f0955ce): two tabs don't write over each other's buildings, an undo always takes something back, a building
  deleted while in hand is put down, all eight buttons fit the smallest phone.
- **`hunt-seaside`** (377a0d14): a flood puts out the fires it covers and empties the beach; engines find their way round a closed road
  and out of a dead end; ferries, ships and planes finish the way they are on when their port closes. Seven of these change the
  city's rules: weekly challenges before week 56 keep the old ones.
- **`street-hunt-2`** (4acc2775): the city is saved on the way down into the street; whatever goes up round somebody on foot sets them
  down beside it (told by walking, `src/street/shutIn.ts`); feet stand on the park's paths; guests close by have faces and wave.
- **`light-feet-2`** (abf437dc): a ride has gears of its own, so one busy moment no longer leaves it at thirty frames a second; the
  screen is asked what it really offers, and the answer waits until a busy chip has settled; from the street only the cars that can be
  seen are drawn; the pieces roads and zones are merged from take half the memory.
- **`walk-switch`** (278b2494): the release with "Step inside" as a switch on the New city screen. Every way down asks `Game.walks`.
- **The bug swarm's second round** (ecbf760b, pull request 34, its own notes are the next section): 191 commits from what is live.
  Both sides had mended some of the same faults; which mend stayed is in `docs/DECISIONS.md`, "After Step Inside".
- **`park-rides`** (8d1f7cb8): the sunflower wheel and the drop tower to sit on, alone and with friends (docs/plans/theme-park.md).
  Every ride has `light-feet-2`'s gears, and "Step inside" switched off takes "Ride it!" away from them too.
- **`release-mends`** (afe42001): nothing goes out before every test and a trial build have passed (`deploy.yml`).
- **Protocol 14** (`relay/protocol.ts`): the seaside mends and the swarm's change rules of the city, and a page still open on Step
  Inside (13) would come to another town than its friend's with the same commands. `STREET_PROTOCOL` stays 13, saves stay at 35.
- **It should be live before Monday 1 February 2027**, when week 56 begins: from then on the challenge follows the new rules, and a
  score made on Step Inside's could come out differently here. (Later than that, these mends need a later week of their own.)
- **Older weeks are as they were**, shown against 18cb4ea1: three balance mayors end every week from 0 to 56 on the same city, hash for
  hash, and 32 careless runs of weeks 40 to 55 recorded there (fires, floods, one-way streets, undo) replay here to the same city.
  Of 32 such runs from week 56 on, three differ, as they should.
- **Checked on both Macs:** the whole unit suite (13,261 passed, 1 skipped), and once more with the threads and processors kept busy, as
  on a slow computer; the relay's live tests (28); the cross-browser test in Chromium and WebKit; the whole browser round on the graphics
  chip (495 tests; the two that failed raced the game, and wait for the thing itself now), with every spec of several players that the
  swarm's machine had been too slow for; the playthroughs of phases 2, 5 and 6, of City Life and of the first city. Phase 6's, City
  Life's and the first city's had fallen behind the game and know it again. The first download is 1,616 KB (1,606 on the release).
- **In WebKit** (87 tests of the menus, the builder, settings, a shared city, sounds): no fault of the game's. What fails there is the test
  browser's: private windows keep no pictures, made-up answers don't get past the service worker, fingers and Tab work otherwise.

## The bug swarm's second round (25 and 26 December 2026): pull request 34, joined into `after-inside`
The first round (below) is live: pull request 32, merged as 5d313163, protocol 12. This round starts from it and gets a
pull request of its own. Eight hunts that were cut off, each mending what it finds (the phone, a seaside town by hand,
roads by hand, the builder twice, panels, the page and its worker, photo mode to offline), and second looks at online
play, war, buses and trains, the brushes with goals and advice, and drawing.
(What is said below of tests was true of its own branch, before it was joined.)
**All thirteen parts are merged, each looked at by a second helper:** the phone, a seaside town by hand, roads by hand, the builder's
pieces and on screen, panels, the page and its worker, and photo mode to offline; and the second looks at online play, war, buses and
trains, the brushes with goals and advice, and what is drawn.

**Checked:** the whole unit suite on the last change to the game, d22fd6a1 (8,203 passed, 1 skipped; `m36Golden` ran past
its three minutes beside the browser tests and passed on its own); types and lint; the relay's live tests (26); ten careful 12-year cities (g1 to g10) end exactly as
they do on `main`, resident for resident (none of them has a ferry or a war, where the rules changed); the bench is as on
`main` (105,094 residents, 0.85 ms a tick here and 0.99 there); the first download is 1,590 KB gzipped, 1,583 on `main`.
The cross-browser test passes in Chromium, the one engine here (WebKit and Firefox: `xbrowser.yml`, or the Mac).
**Browser round, done in the VM** (56 files, drawn in software, three times the usual limits; each test that failed was run
again on the newest build). Every test has passed but two, which only run out of time here, as they do on `main`: `life-isles`'
first (`ferryisle.ts` gives the same 24 months on both) and `fix-advice` P15 (the same power figures). Faults it found, all
mended: a quick tap taken for a hold, a double tap that put its tool, menu or panel away again, Hide opening the tutorial's
card (1a5b17bc, d926348c, 29d2bcd5), and on a phone a building low on the screen that stayed under its own card when the city
was slow to answer, or when it was held rather than tapped (`Game.clearOfSheet`, `fingerLifted`; on `main` too). Tests that
raced a slow page now wait for the thing itself: `m14-controls`, `first-hour`, `fix-layout` P14, `m21-districts`,
`owner-phone`, `life-water`, `life-paper`, `fix-friends`; `m42-tutorial`'s cards are looked at in a city of the player's own,
as the first-city tutorial now waits in the lessons' towns.
**For the Mac:** the specs with several players or a running shared city (`m30-rooms`, `m31`, `m32`,
`m35-friends`, `m37-friends`, `m39-*`, `m40-friends`, `m43-match`, `m44-challenge`, `life-*` with friends), which this VM is
too slow for, and the whole round in WebKit.

**Known and left:** at a level crossing that a road takes at a sharp slant, the cars wait past the barrier; an awning put on
a wall at the very edge of its plot goes a little into it; an avenue may lack one zebra where its own unseen joint lies just
before the junction; with nobody living in the city the Election tab still says who would win; planes may clip steep rock
within 60 m of an airport's fence in the desert. (A beach under flood water, a marina cut off from the road, a beach closed
for dirty water in a save opened again, and one building open in two windows are mended by the three hunts, above.) `phonepanels.mjs`'s `bomb+lesson` scene shows no card now: the tutorial waits in
scenarios. On a slow device a tick
box for a district's rule or the room's lock may flick back until the city answers, and a double tap on a card's Bulldoze may
clear the building at once (undo brings it back). A host who closes the tab and opens their invite within a moment may be
taken for a stranger while the old page lets go; the menu offers the way back.

**For the owner to try on the iPhone in Safari** (nothing here ran in Safari):
1. One hand holds the phone, its thumb resting on the tools; paint zones, tap a road and pinch with the other.
2. Hold a finger on the money or the weather for three seconds, read it, let go: nothing opens, and the next tap works.
3. Double-tap in the builder (Delete, the bin, a start's card, Keep it, Size): it does what one tap does. Hold − or + on
   a size and let go: it stops there. Press Add floor quickly: the top stays in sight.
4. In the builder sideways, open a building and turn the phone upright: all of it is in view. Throw the tray up by its
   grip and tap the grip at once: it goes down.
5. Double-tap Overwrite on an old save, and the bin on one of your buildings: each only asks.
6. Tap a building, Move, tap where it should go, and pinch while the question is up: the question stays.
7. Settings, the biggest interface size, upright: the tools' names are whole, and the budget's and City's tabs slide.
8. Type a city's or a district's name held sideways: the field stays in sight, and the game fills the screen after Done.
9. Open Control Centre or take a call in the middle of a brush stroke, then come back: one finger paints or moves the
   map as before.
10. From the first round: pinch with a zoning brush in hand, and draw a road round in a loop with a finger.
11. In a big city, tap a building low on the screen, then hold a finger on another one there: each slides out above its card.

## The bug swarm (24 and 25 December 2026): live since pull request 32
31 hunters claimed 266 faults (`docs/plans/swarm-finds/`; the ones about online play are fixed and not listed there).
**Every part's fixes are merged**, each with a test; the calls are in `docs/DECISIONS.md` from "The bug swarm" on. The
helpers were cut off by the account's limit before every review was done (see below).
**The commit to test is 795008dd** (3c81e147, just before it, doesn't build: a merge clash was committed by mistake).
**For branches that go in after this one:** protocol 12 is this branch's (rules of the sim changed), so everybody in a
shared city must have reloaded. The save format stays 35, the builder's lists and every challenge week are as on `main`.
**Reviewed by a second helper:** roads, undo and shores, streets, weather. **Not, or only in part:** online play, buses and
trains, war (their reviewers were cut off, with what they had mended merged), the brushes, goals and diaries (their rule
changes read in the main session), the advisors and what is drawn (cut off half way and finished in the main session).
**The whole unit suite passes on 795008dd:** 8,033 passed, 1 skipped, none failed.
**Scores already on a challenge's board stay good:** 54 different runs recorded with `main`'s code (24 of week 50, this
week's, and 30 of ten weeks from 40 to 55; the balance mayor with random building, undoing, upgrading and moving in
between) all replay here to the same city and score. The other way, 14 of 16 runs recorded here replay on `main`: the
two others hold an undo and a redo that `main` refuses wrongly. Only a page left open on the old version would see that.
**City growth is as it was:** ten careful 12-year cities (seeds g1 to g10) end with 53,800 residents on average here and
52,300 on `main`; single cities swing from 14,600 fewer to 9,200 more. At year six: 53,100 and 50,100.
**The relay's live tests pass** (26), and the cross-browser test in Chromium, the one engine here (WebKit and Firefox:
`xbrowser.yml`, or the Mac).
**The benchmark** (100k city, twice each, on the VM): 0.89 to 0.96 ms a tick here and 0.86 to 0.94 on `main`; the worst tick
47 to 52 ms and 36 to 44.
**Still to run on 795008dd:** the whole browser round, and the cross-browser test in WebKit. (Tests have changed since;
the game's code hasn't.)
**A browser test that fails here on `main` as well**, drawn in software: the double click on a tool in `fast-hands`. The
others that failed did so for their own reasons and are mended: two drew a road through a landfill, which the live game
allows, one read a hint too early, and one counted houses for a road whose end snaps on to a street nearby.
**Known and left:** undoing a bulldozed road doesn't bring back garbage trucks that had turned round; garbage trucks back
up their own one-way street; a big project is mended free after a disaster; a friend's change to Random disasters
doesn't reach this page's Settings; a duck or saucer already announced comes though disasters are turned off.
Eight hunts were cut off: the builder (two), panels, phone, seaside play, road play, the worker, extras.

## Owner key (`OWNER_KEY`): set
The owner added the `OWNER_KEY` repository secret (27 November 2026). The deploy workflow passes it to the
Worker as a Worker secret on each push to `main`, so the owner area (problem reports from M41, the weekly
challenge's board from M44, and the submissions from M48) comes on with pull request #24's merge (28 November
2026) once its deploy has run: open `https://pxwom6.github.io/CityBloom/#/owner` and sign in with the key (kept
on that device until signing out). To change the key, update the secret and push to `main`; never paste it
into a session or commit it.

Phases 1–5 are merged into `main` (phase 5 in PR #23), which deploys the live site at
https://pxwom6.github.io/CityBloom/ and, on Cloudflare, the relay for online rooms. **Phase 6 (playing with
friends, SPEC-6.md, M41–M49) is complete** and merged into `main` in pull request #24 (28 November 2026), from
the branch `claude/ecstatic-brown-64m0nb`, which stood in for `friends`. M41–M49 were done in a cloud session;
the phase's end (this summary, SPEC_REVIEW, the
README, the playthroughs and the Mac checks) on the owner's Mac.

- [x] M0 Foundation
- [x] M1 Roads and zoning
- [x] M2 Growth
- [x] M3 Money
- [x] M4 Utilities
- [x] M5 Services and happiness
- [x] M6 Traffic and transport
- [x] M7 Environment, health and education
- [x] M8 Life and feedback
- [x] M9 Disasters
- [x] M10 Progression and specialisations
- [x] M11 Game shell
- [x] M12 Balance, performance and polish
- [x] M13 Gentler roads
- [x] M14 Controls and editing
- [x] M15 Publish it
- [x] M16 Photo mode and city history
- [x] M17 Big projects and elections
- [x] M18 Scenarios
- [x] M19 Traffic tools
- [x] M20 Rail
- [x] M21 Districts
- [x] M22 Seasons and weather
- [x] M23 Region, airport and seaport
- [x] M24 Terrain and map editor
- [x] M25 Baseline and model pipeline
- [x] M26 Light and sky
- [x] M27 Ground, lots and streets
- [x] M28 Buildings and variety
- [x] M29 Same city everywhere
- [x] M30 Rooms, online and peer-to-peer
- [x] M31 Building together
- [x] M32 Shared regions
- [x] M33 Ready for friends
- [x] M34 Armed forces
- [x] M35 Into battle
- [x] M36 Diplomacy and the stakes of war
- [x] M37 Weapon development and intelligence
- [x] M38 Investments and the war economy
- [x] M39 War with friends
- [x] M40 The final race: the atom bomb
- [x] M41 Hearing about problems
- [x] M42 Learning to play
- [x] M43 Quick match
- [x] M44 Weekly challenge
- [x] M45 Timelapse
- [x] M46 Your own buildings
- [x] M47 Making buildings
- [x] M48 Send it in
- [x] M49 Phones (done after M42, before M43)

**Phase 6 (playing with friends, SPEC-6.md, M41–M49) is complete.** M49 (phones) came after M42
and before M43, as the brief asks. Branch: `claude/ecstatic-brown-64m0nb` stands in for `friends`.
Every milestone ended with an `M<n> complete:` commit and joined pull request #24 into `main`, which
holds the phase's end too. Reasons for every call are in `docs/DECISIONS.md`, "Phase 6"; the
brief's items and where each is done in `docs/SPEC_REVIEW.md`, "Phase 6". Phase 5 is complete and
merged (its notes stay below and in git).


## Step Inside, all of it together (branch `join-inside`, December 2026)
Joined, one merge at a time: the street, its jobs, its friends, the garage, the sounds, the wardrobe, every room (27 of them
remade), friends in the same room and dancing in time, the door between street and room, dressing up, the zoo, the theme
park with its front seat and friends in the same train, shared cities without the delay, the first steps (the Walk button,
What's new, a lesson, six stickers), and three hunts for faults: in the street, online, and in what it all costs a phone.
What was decided on the way, and why: `docs/plans/join-inside.md`. Protocol 13 (12 is the bug swarm's, live since pull
request #32); saves stay at 35.
- **Tested in parts:** the named unit tests near each part, the war, peace and life goldens, the challenge's replays, the
  relay's live tests, the cross-browser test in Chromium and WebKit, and a browser round after each join, in Chromium only.
  Everything was run once on fd6743a4: 141 of 143 browser sets and 12,838 unit tests passed; the eleven faults went back to
  the parts they came from.
- **The first download is 1,606 KB** (f264c639), 23 KB more than with the swarm alone (1,583); it was 1,677 before `light-feet`
  made the rooms, the park's sums and most of the kit come when they are wanted. The first door is 135 KB, each after it some 9.
- **A page of an iPhone's size and quality**, on an iMac (`docs/plans/light-feet.md`): down in the street a town of 20,000 takes
  409 MB, in a room 492, and up again after ten trips 396; the budget is 700. A city of 100,000 takes 745 above and 824 in a room, more than that.
- **The final round, on 18cb4ea1:** all 12,982 unit tests, all 144 browser sets (53 of them on that commit, the rest on f264c639 just
  before it), installing and playing offline, the live relay tests and the cross-browser test in Chromium, WebKit and Firefox on
  GitHub. Balance (six cities, exactly `main`'s numbers) and bench were run on 2ddb99b1; no rule has changed since. In WebKit 71
  tests pass and 12 don't: eleven for what that test browser can't do or by a hair in a picture, one a wedged bus that freed
  itself before the test could press its button.
- **Added after it, at the owner's wish:** "Step inside" is a switch on the New city screen (`GameOptions.walk`, `Game.walks`;
  `tests/walkSwitch.test.ts`, `e2e/walk-switch.spec.ts`). What was run again for it is in the pull request.
- **Not measured on a real phone:** nothing here has been tried between two iPhones.
- Known: a page the phone has thrown away comes back over the city, not in the street or the room; a lot's wall has no
  steps, one hops up it; two friends' pages dance to the room's clock, 40 ms apart at the most where it was measured; in the
  front seat of a coaster such a page drew a frame every 25 ms and not every 17, on a busy Mac: to be looked at on a real phone.
- To try on the phone: the ten things at the top.

## Shared cities without the delay (branch `smooth-coop`, 25 December 2026): ready to merge
The new buildings are live (pull request #30). This is a small update of its own: what a player builds in a shared city
shows at the press and is taken back, with the reason, if the room refuses it; time runs evenly; friends' cursors and views
glide; a phone put away for a moment is level again at once. Plan, table and what is left: `docs/plans/net-smooth.md`.
- Press to seen, a road on a mobile line (150 ms), one page slowed four times: own screen 529 to 24 ms, a friend's 439 to
  238 ms. The protocol stays 11.
- Unit: 7,660 of 7,661 passed in one run; the one that didn't was a stand-in game without the new view (`gameRooms`), mended.
- Browser: 124 sets of 124 pass on the GPU; `m15-publish` is made for a page without one and wasn't run again.
- Not tried between real phones.
- Part two (`net-smooth-2`): undo, wider streets, removals, stops, the ground and moved buildings show at the press too, a new road
  with its junction and without its trees; and one slow machine no longer slows the city for everybody.

## New buildings (December 2026)
Every building made again, colours for a city or a district, a builder of your own, wheels that turn, and two silly
disasters. Branch `new-buildings`, on top of City Life; one pull request into `main`, which the owner merges. Plans, with
the reasons and the pictures' places: `docs/plans/new-buildings.md`, `paints.md`, `builder.md`, `silly-disasters.md`; what a
playtester found, `playtest-new.md`. Save version still 35 (new things in a save are keys that are absent until used);
protocol 11, so everybody in a shared city needs this version.

- [x] The kit: a building is a recipe of pieces; the player's device makes the model once and keeps it (`docs/plans/new-buildings.md`)
- [x] All 318 city buildings and annexes and the 21 war buildings again, 55 of them twice, and four more everyday ones: 343
- [x] An ordinary street stays ordinary: characters every few streets, a showpiece to a neighbourhood, the same for everybody
- [x] Paints: eight sets of colours for the city or a district, tried on before they are kept
- [x] The builder: pieces that snap, by touch first; Make it mine; codes and links to friends; friends see what stands; a lesson
- [x] What turns: 62 of the city's buildings, by power, wind or the hour; still in a power cut, heads into the wind
- [x] The flying saucer and the giant duck, each with something a mayor can do about it
- [x] Reviewed (hostile recipes, buildings lost at a save, a full device) and played by fresh eyes on a phone: 13 faults
  mended, two small ones open
- [x] The first two mends of a bug swarm: a weekly challenge played over two visits was thrown off the board, and the saucer
  tripped when the house it was after had been cleared

- [x] Two faults the last tests led to: the view hopped every three hours of the game, when the timelapse took its picture
  (since M45; the camera is given back just as it was now), and in a paused city a paint crept over the town at the pace of
  a still scene

**Tests** (the round on c3f6c25b; what came after it has tests of its own, which pass on ab9caa03):
- Types and lint clean. Unit: all 7,620 pass in one run on a quiet MacBook, on the final code (4301d28e).
- Cross-browser: Chromium, WebKit and Firefox pass on GitHub, on 4301d28e.
- Browser, 124 sets: on the GPU 123 pass, all but `m15-publish`, which is made for a page without one and passes there.
- Browser, in software: 94 of 124 pass on the iMac Pro, an old and busy Intel Mac, where a page draws a frame a second or
  less. 17 of the other 30 were tried again in software on the MacBook: 15 pass now (`turning`
  and `paints` once they were made fair to a page without a chip: painting a town takes about 130 frames, so `paints` waits
  as long as the painting gets on), and two fail the same way on `main`: the challenge's
  Monday roll-over (`m44-challenge`) and a building picked up by a double tap, sideways (`owner-phone`). The other 13, twelve
  of them for two players or more and `fix-layout`, were not tried again in software.
- Playthroughs on 2e1688ae, on the GPU: City Life's first part (`life-finale`) and all three of phase 5's (`phase5-finale`) pass.

**The first download:** 1,558 KB before the main menu, gzipped (1,706 with City Life; `download.mjs`).

**What it costs a phone** (`main` and this branch one after the other, a busy Mac; the table is in `playtest-new.md`): about
a tenth more triangles, as many draw calls, no more memory, and less of it in the 110,000 city. Putting a block of the city
together again when a building in it changes costs more: about 22 ms of work a second there, 13 before, on a slowed processor.

**Known and left:**
- The same building open in the builder in two tabs: the last one saved wins.
- The Garden Expo opens over its plot's limit in the builder.
- A friend's building that takes over 15 s to make isn't tried again that session.
- A tab left open across an update may change some buildings' looks until it is reloaded.
- A tall building can hide the duck or the saucer. The new-sticker note covers part of a sideways phone for five seconds.
- Small details pop at about 260 m on phones, and Neon Night hides the windows of a few towers by day.
- Windows stay lit in a power cut, as they always have.
- `docs/plans/swarm-finds/` holds a bug swarm's other claims, area by area: **claims, not yet checked**, and none of them
  counted as mended here.

**What comes next:** check the swarm's claims and mend what is real; shared cities that feel less delayed; then Step
Inside, walking and driving in your own city. Smaller: the playtest's open ideas (a building's own name in its card,
more designs for the commonest lots), dressing up for the seasons, sending a built building in.

## Maps shared with a code (December 2026)
Branch `map-codes`, on top of `new-buildings`; plan and the free plan's numbers in `docs/plans/map-codes.md`, reasons in
`docs/DECISIONS.md`. No new save version or protocol. The relay gets one more Durable Object, `MapsObject` (migration `v5`), at
its next deploy: nothing to set up, but another branch that adds a migration has to be numbered after it.

- [x] A map made in the editor gets a code (`K7QM-2RXP`) that works for 60 days; a friend types it, or opens the link, sees the
  land turn, names it, then keeps it or plays. Kept maps need no internet
- [x] Nothing the maker wrote travels; a map from somebody else is checked on the relay and again in the page
- [x] The owner sees the maps in the owner area, and can take one down for good

## City Life (December 2026)
Merged in pull request #29 (24 December 2026). The brief is `docs/plans/city-life.md`, how the work was split
`docs/plans/city-life-parts.md`, reasons in `docs/DECISIONS.md`, "City Life". Its last round, tests, frame times and balance
as they stood at the merge: `git show 98f6c90b:PROGRESS.md`.

- [x] 1 Residents with names: meet anyone in the street or at home; follow six, each with a diary
- [x] 2 The town newspaper: an issue a month of what really happened, with a picture, to share
- [x] 3 Festivals and match days: six celebrations to choose, a club with a season of its own
- [x] 4 Life on the water: ferries, a beach to paint, a marina, a fishing pier, boats
- [x] 5 The sticker book: 69 drawn stickers on 12 pages (71 with the duck's and the saucer's), and 21 looks they unlock
- [x] 6 Two new lands: Islands and Desert (a well by the highway, flash floods), a tropical and an arid climate
- [x] Three hunts for what stops a city, loses a save or freezes a page (the fuzzer is `scripts/dev/fuzz.ts`)

**Challenges:** weeks before 56 (1 February 2027) are played without City Life; from then the new lands join in.

**Known and left:**
- The next pull request too: merged on or after Monday 11 January 2027, `SERVICES.emergencyChallengeWeek` must be raised first (see below).
- Over budget: a match and a cup final on Phone cost more than a third of High; finding the ways of 16 or more piers took up
  to 33 ms (15 wanted), and the quicker search was not shown to meet it.
- The highway town on Tough in the desert is slow to start; building a clinic and a fire station when asked evens it out.
- A renamed city's battle reports keep the founding name. A crime the police miss is never gone back to.
- War models aren't fetched again on a page where their download failed. A shared city's autosave made in the middle of a
  round of matching can be a few hundred dollars out. Somebody joining at the very moment a room restarts is told to try again.
- A page hidden for an hour and then come back to has only been tested in Node.
- By mouse in WebKit the island spec ends at 991 residents, where it wants 1,000: read as the spec's margin.
- Not tried anywhere: Safari with its bars hidden and several tabs open, then turned; a timelapse in a private tab.

## Fit and finish (the polish update, December 2026)
The owner asked for "a massive polish update: see what seems odd/glitchy and fix them", with the map picker and every
menu that needs it done again. Branch `polish` (from `main` at PR #27's merge), one pull request into `main`, which the
owner merges. Reasons in `docs/DECISIONS.md`, "Fit and finish"; the finds with their evidence in
`docs/plans/polish-finds/`, how the menus are made in `docs/plans/menu-refresh.md`.

**The menus:** new city (a model of the land that turns, four lands with pictures, plain facts), main menu and loading
screen, load, save, map editor, scenarios, Learn, friends, quick match, weekly challenge, settings, report, send it in,
pause. One kit (`src/ui/menus/`), a laptop, a tablet and a phone both ways up.

**The hunt:** eleven looks at the game from eleven sides found 151 things; a second look threw one out (the city's roar
when paused is meant). All 150 are fixed, each by a cause and, where one could be written, a test:
- [x] First hour (14), fast hands (14), ground and buildings (14), light and weather (14), sound, words and access (13)
- [x] Traffic (14): towns no longer lock up; buses, trams, trains, planes and ships move as they should; people cross at
  the crossings
- [x] Big cities (14): ambulances go where they can be in time; prices tell the truth; chart scales
- [x] War (14): a raid wiped out early is beaten off; a hit power plant keeps half its power; young cities are spared total war
- [x] Multiplayer (14): one autosave a city, a host comes back as the host, a gift can't vanish
- [x] Phones (14): four places for things to stand, one sheet at a time
- [x] Slow devices (11): no hitch at an autosave, no empty map after a failed download, no endless loading screen
- [x] Found on the way: Learn's towns were dry and one was burning; people walked through a car on a crossing

**Tests on the finished code** (the owner's Mac, 23 December 2026):
- Unit: 2,621 tests in 275 files. One failed on a very busy Mac: a region's half-minute news landed while the test watched
  for changes; the test now keeps that timer out (cause reproduced to the same hash), and passes.
- Browser, on the GPU: 104 of 104 sets on the final code; in software: a spread of 20 sets, all pass. Playthroughs: all of phase 5's and
  phase 6's (part 1's video in real Chrome), the first city, the phase 2 finale and the fixes' tour.
- Cross-browser: Chromium and WebKit give Node's hash for 24 months, and Firefox on GitHub.

**Performance** (100,000 city, real Chrome, frame cap off, `main` and `polish` back to back, average ms a frame):

| View | `main` (two runs) | `polish` (two runs) |
| --- | --- | --- |
| High, overview | 7.99 / 7.83 | 8.71 / 8.62 |
| High, city | 13.25 / 13.29 | 13.47 / 13.26 |
| High, street | 11.29 / 10.94 | 11.22 / 11.09 |
| Phone, city | 2.70 | 2.57 |
| Phone, street | 1.77 | 1.66 |

Sim, `bench.ts 6 --big`: 0.244 ms a tick in month 6 (0.241 on `main`), worst 14.5 ms (14.3).

**Balance** (`balance.ts 20 careful`): 59,592 residents, $1.14M, 69 % at year 20 in peace; 58,281, $0.74M, 77 % with
rivals (25 raids, 3 buildings lost). Every vote won, every goal met; the neglectful and greedy mayors lose every vote.
**Big cities settle about a tenth smaller than before** (67,373 at the end of phase 6; ten seeds lean 7 to 9 % lower at
years 8 to 10): it comes with the ambulances' new rules. Not a difficulty change by any vote, goal or scenario, but a
real one.

**Known and left:**
- If this is merged on or after Monday 11 January 2027, raise `SERVICES.emergencyChallengeWeek` (`src/data/civic.ts`)
  first: weekly challenges before that week keep the old ambulance rules, so that posted runs still replay.
- A crime the police miss is never gone back to. A few people give up at the busiest kerbs and disappear. Buses turn
  round in the road where their route turns back.
- Colours laid over roads (maps, districts) are flat strips on steep ground.
- Nothing here was tried on a real iPhone or in Safari itself: see "To try on the phone" at the top, and look at the new menus.

## A real phone (after phase 6): fixed in the emulation, to try on the phone
The owner plays on an **iPhone in Safari** and found the camera, building by touch and the layout "funky"
(19 December 2026). Branch `claude/gracious-hamilton-lc9zao` (from `main` at PR #25's merge); pull request #26 into
`main` (the owner merges it). An audit (phone emulation, plus the code read against what Safari
really does) found 14 things; all are fixed. Real Safari can't run in the cloud VM, so each fix stands Safari's
behaviour in (`e2e/phone-safari.spec.ts`, `tests/backGuard.test.ts`, `tests/cameraTouch.test.ts`) and is on the
list below for the owner's phone. Reasons in `docs/DECISIONS.md`, "A real phone".

Camera:
- [x] 1 A pinch or twist was applied twice on an iPhone (Safari's gesture events beside the fingers' own)
- [x] 2 Every pinch also turned the map (now only past a 12° twist)
- [x] 3 No glide after a flick (the map now glides on and dies away; not after a pinch)
- [x] 4 The whole page could zoom (a pinch or double tap on a bar or panel; tapping a text field under 16 px)
- [x] 5 A swipe in from the left edge left the city, unsaved (Back now steps out of what's open; a hidden page saves)

Building by touch:
- [x] 6 A tap built at once, blind (a tap now shows the footprint and asks with the price; no red hint after)
- [x] 7 Clear removed on one tap (it asks, with the refund)
- [x] 8 Selecting needed an exact hit (a tap on bare ground takes what is within 24 px)
- [x] 9 The road's Done button was off the screen (it stands above the options row; rows fade where there is more)

Layout:
- [x] 10 A tapped button stayed washed out (the hover style stuck after a tap)
- [x] 11 Sideways left little map (the tools are a two-column rail at the bottom left; sheets open beside it)
- [x] 12 Sheets stacked (one at a time now; "Trade, research and ports" fits)
- [x] 13 Scenarios: Back and Play floated over the last row's words (the list scrolls inside the card)
- [x] 14 Panels sized by Safari's tall `100vh` (now `--vh`, the height the browser shows)
- [x] Smaller: the budget's column headers, the Battery saver tick, City history's header
- [x] 15 (found reviewing every panel sideways) A scenario's top bar ran off a 667 px screen sideways, its menu
  button out of reach (the goals are now a label over "2/3"; a bar that folds closes up and says "Pop.")
- [x] 16 (the owner asked, 21 December) The battle map on a phone: its picture was 140 px tall upright and cut off
  sideways with the orders below the fold (upright the sheet now fills the room between the bars, picture 282 px
  on an iPhone 13; sideways the picture is down the left, 308 x 220, with the orders beside it)

**To try on the phone:** the ten things at the top of this file.

**Checked in the cloud VM** (19 December 2026, Playwright's Chromium on SwiftShader; phone emulation, not Safari):
- `npm run typecheck`, `npm run lint` clean; `npm test` 2,215 of 2,215 (216 files).
- Every phone panel upright and sideways (`phonepanels.mjs`, 41 scenes sideways): pictures looked at; the only
  button past an edge is the road options' last one, in a row that scrolls.
- E2E, phones and touch: `phone-safari` 2, `m49-phone` 6 (a town by touch on iPhone and Pixel, both ways up; two
  fingers; a scenario's top bar sideways), `m43-phone` 2, `m44-phone` 4, `m45-phone` 4, `m46-phone` 4,
  `m47-phone` 4, `m48-phone` 6, `m49-join`, `m33-narrow`, `m39-narrow`, `m39-touch-scale`, `review-touch` 2,
  `m42-tutorial`, `m42-learn`: all pass. Desktop: `m18-scenarios`, `fix-input`, `fix-roads`, `fix-stops`,
  `fixes-ui` pass but for the timeouts below.
- **Fail here, and the same on a build of `main`** (this VM's software renderer: a hover or click takes 3–5 s):
  `fix-layout` P13 tooltips (4, each hovers 60 buttons in 180 s) and two of its P14 thought-feed tests (the
  disasters menu both times and one other, a different one each run: the feed changes cards every 4.5 s; its
  other 20 pass), `fix-input` P4 "opening a category arms nothing" (180 s), `menu-tidy` "every button can be
  reached" at 140 % (240 s; its by-touch variants time out here too and were not compared with `main`).
- Failed once in a long run, passed alone and on `main`: `fix-roads` P2 (it takes most of its 180 s here),
  `m43-phone` online (the one-minute match ended while the test was mid-step).
- **Found then, fixed since (item 16):** `m39-battlemap` "the battle map is a sheet across the width, and works by
  touch" failed here and on `main` alike (the picture 140 px tall, the test wanted over 150). It now passes and
  asks for more: over 240 px upright, the picture beside the orders sideways with every order on the screen,
  every button 44 px, the hint in a finger's words. `m39-battlemap` 3 of 3, `m39-narrow` 2, `m39-touch-scale`
  pass (21 December); pictures from `battlemapshot.mjs` (`ONLY=phone,watcher`) looked at, both ways up.
- Not run here (too slow for the VM; run on the Mac): `phase6-finale` (its `fingerPlace` now answers the tap's
  card), `menu-tidy`'s reachability tests, the full e2e suite.

## The full test run on the Mac (after phase 6, December 2026)
The owner asked for the whole browser suite and the phase 6 playthroughs to run on their Mac until everything
passes. Branch `mac-test-fixes` (from `main` at PR #26's merge), one pull request into `main`. Reasons in
`docs/DECISIONS.md`, "The full test run on the Mac". Nothing in `src/sim` or the relay changed.

**Faults in the game, found and fixed** (each with a test that fails without the fix):
- [x] 1 A peer-to-peer quick match's rematch waited for ever when the guest was back before the host
- [x] 2 A toolbar button pressed right after Escape or Select did nothing
- [x] 3 On a phone an alert covered six buttons of the top bar's More menu and the weather
- [x] 4 Offline, the menu asked the challenge board anyway (an error at each launch) and not again once online
- [x] 5 The menu's weekly card asked the board once, for 8 s, and never again on a slow page or connection
- [x] 6 A timelapse video took minutes on slow graphics: the city was drawn at full speed behind the card
- [x] 7 A phone held sideways in a quick match: the scoreboard lay over Power, Water, Garbage and Fire in Build, the
  first row of More, and a panel's title
- [x] 8 A phone's tutorial card, tapped open to read again, stayed over the map from then on
- [x] 9 A phone held sideways: the tutorial's card lay over the Build sheet's first row, Power among it, at the step
  that asks for a power plant
- [x] 10 On a phone the next tutorial card could unfold under the finger and take its tap (it pressed Skip this
  step), or fold before anyone had read it

**Specs that moved too soon** (about twenty): each acted while the last panel, card or camera move was still on its
way out, which a software-drawn page hid. They wait for the thing itself now; none checks less.

**Results on the final code** (22 December 2026, the owner's M5 MacBook Pro):
- `npm run typecheck`, `npm run lint` clean; unit tests 2,194 of 2,194 (211 files; `--project unit`).
- **The whole suite on the graphics chip** (`playwright.gpu.config.ts`, 95 groups on three lanes): 94 pass in one
  run, and m20-rail on its rerun (someone stood in front of the tram stop it wanted to click, in a paused city; it
  now looks from another side).
- **The phase 6 playthroughs**: all seven pass (1, 5, 6 and 7 against one relay; 1 in installed Chrome for its video,
  the others in the suite's browser on the graphics chip, headless). The sideways Pixel's city reached 1,374 residents.
- **In software**, as the suite is judged in the cloud, on builds of this branch along the way (not one run on the
  final code): all 76 lighter groups pass, the phone matches (peer-to-peer too, a first on this Mac) and the tooltips
  among them, and of the 19 heavy ones the two online matches and the three-year timelapse. The four-player peer-to-peer match failed there: a guest's page took over two minutes
  to open beside other work (it passes on the graphics chip). **Not run in software on this Mac**: the two-player
  peer-to-peer match, m42-tutorial, m39-friends, m40-friends, m44-challenge, m45-timelapse's other two, m35-friends,
  m37-friends, m39-history, m30-rooms, m31, m32, m49-join and f2-trystero (all pass on the graphics chip).

## Menu tidy (after phase 6)
The owner asked for a tidier main menu (28 November 2026): its 13 buttons are now Continue, **Play** (New city,
Load city, Scenarios, Learn), **Multiplayer** (Join with a code, Play with friends, Quick match), **Create** (My
buildings, the map editor) and **Settings**. Each group opens in place with Back, and Esc and the back gesture
step out of it. The week's challenge is a card under the buttons; Send an idea, Report a problem and Install are
a quiet row by the version. A new player gets "Start with the tutorial" under Play. Calls in `docs/DECISIONS.md`,
"Menu tidy"; tests `e2e/menu-tidy.spec.ts`; specs reach menu buttons through `clickMain`/`mainButton` in
`e2e/helpers.ts` (dev scripts: `scripts/dev/menu.mjs`); pictures `node scripts/dev/menutidyshot.mjs <out>`.
Branch `claude/ecstatic-brown-64m0nb` (fast-forwarded to `main` after PR #24's merge).

Checked on the Mac (28 November 2026): unit tests 2,174 passed; `e2e/menu-tidy.spec.ts` 8 of 8 (desktop, 140 %,
iPhone 13 and Pixel 7 upright and sideways); the menu-related specs 96 passed and 5 failed. Pictures:
`docs/screenshots/menu-tidy-*.jpg`. **Known failures, compared against a build of `main` without this change:**
- Fail the same way on `main`: `m15-publish` (two `ERR_INTERNET_DISCONNECTED` console errors offline),
  `m39-narrow` on a phone (`dip-fdeclare` not disabled for a newcomer), `m43-phone` peer-to-peer (the match's
  speed reads 0, not 3). `m43-match` peer-to-peer fails at that same speed check (not run on `main`).
- `m39-narrow` on a tablet fails here twice and passed on `main` twice, at the same newcomer check that fails on
  `main` for the phone; the menu doesn't touch it, so most likely timing (the extra menu tap). Open.
- The phase 6 playthrough: `main` fails 5 of 7 on this Mac today (1, 3, 4, 6, 7), and this build fails the same
  five plus test 2 (iPhone tutorial). Test 2 waits for the last card's Next while a data map is open, which folds a
  phone's card (the phase 6 fold rule); it passed once on `main`. Open, and worth a look at the playthrough itself.

## Multiplayer review follow-ups (PRs #17–#21)
The owner's review before merging phase 4 (`MULTIPLAYER-FOLLOWUPS.md`, given to the session): fixes on
top of `m33-ready` (the same commits as `multiplayer`), commits numbered F1, F2…, each problem
reproduced in a test first. Reasons in `docs/DECISIONS.md`, "Multiplayer review follow-ups".

Must fix before merging:
- [x] F1 Kicked players come straight back
- [x] F2 Strangers can find peer-to-peer rooms
- [x] F3 Codes and player secrets come from `Math.random`
- [x] F4 Lobby choices leak into a later single-player city
- [x] F5 Visiting a neighbour's city overwrites your autosave
- [x] F6 A stale region binding
- [x] F7 A bad command must not hurt a room

Should fix:
- [x] F8 Keep within the free plan under abuse
- [x] F9 Leaving a room breaks undo in the copy you keep
- [x] F10 Peer-to-peer dead ends
- [x] F11 Phones
- [x] F12 Invite links
- [x] F13 Tests
- [x] F14 Balance
- [x] Minor items
- [x] Second review: messages over Trystero arrive in order (a friend couldn't join a city that stood
  still; `src/net/order.ts`, DECISIONS)
- [x] Second review, after an independent read of that fix: a guest the host lets go is told (it
  was left on a link nothing came down), a lost message ends the link instead of holding the rest
  for half an hour, and a guest leaves its Trystero room however its link ends (`tests/p2pLinks.test.ts`)

## Playthrough fixes (PLAYTHROUGH-FIXES.md)
Work order: roads (P7, P2, P1, P5, P10), input and layout (P3, P4, P11, P6, P13, P14, P23, P12), economy, advice and labels (P8, P9, P15, P25, P16, P17, P19, P20, P24, P22, P21, P18, P26).

- [x] P1 Road ends that miss are silent
- [x] P2 Building and upgrading roads remove buildings without saying so
- [x] P3 A drag with a tool out builds
- [x] P4 A category click arms its first tool
- [x] P5 Roundabouts are refused near bends
- [x] P6 Narrow windows lose the toolbar and top bar
- [x] P7 Some roads are planned at height 0
- [x] P8 Bought power is resold at a loss
- [x] P9 The tutorial's "Lay a road" and "Breaking ground" tick before any road exists
- [x] P10 Street names change and repeat
- [x] P11 Escape doesn't always leave the road tool
- [x] P12 Bus stops are refused on the road (check first: reproduced on bridges)
- [x] P13 Tooltips run off the screen
- [x] P14 The citizen-thought feed covers the data-map menu
- [x] P15 Tips and thoughts contradict the numbers
- [x] P16 Dates read backwards around New Year
- [x] P17 Tax bands nobody pays
- [x] P18 Purchases made while paused (check first: reproduced as a display lag)
- [x] P19 Two road-maintenance lines in the budget
- [x] P20 The Region panel doesn't show supply and demand
- [x] P21 City limits are invisible
- [x] P22 The save toast names the city, not the slot
- [x] P23 Clickable toasts can't be clicked
- [x] P24 Loan terms appear only after borrowing
- [x] P25 "No school nearby" beside a primary school
- [x] P26 Notification groups have no headings

### Review follow-ups (PR #14)
- [x] R1 The winter forecast under-warns (cold spells, solar in snow)
- [x] R2 Cut-off roads and the traffic map's tint recomputed on every network update
- [x] R3 Snapping: a capped near-miss radius, Alt for no snapping, no unpreviewed snap on free-form ends
- [x] R4 Roundabouts that replace buildings ask first
- [x] R5 Touch and pen taps; a second finger in a pinch never clicks
- [x] R6 Overlapping bend straightenings in one roundabout are refused

## Summary
Citybloom is a complete, playable city builder in the browser. From the main menu (over a living
demo town) a player founds a city on one of four seeded maps with a difficulty, sandbox and
disasters option and an optional tutorial, then lays straight, curved and free-form roads and
bridges off the highway (graded into the hills with cuttings, embankments and viaducts, M13), zones
homes, shops and industry, and keeps the city supplied with power (five plant types), water and
sewage, garbage collection, fire, police, health, schools and parks. Residents are aggregated per
building but travel for real: rush-hour commutes congest roads, buses take cars off them, service
vehicles drive to incidents, and any car or walker can be clicked. Air pollution drifts on the wind,
sickness and education follow services, land value shapes wealth, and the budget books every dollar
(taxes by zone and wealth, funding, loans, policies). Milestones unlock buildings, landmarks and
three specialisations (tourism, trade, technology) plus ore and oil. Fires, earthquakes, tornadoes,
floods and meteors strike and the city rebuilds. Saves are versioned and compressed with autosave,
slots and file export. It deploys to GitHub Pages as an installable app that plays offline and
offers each new version (M15). Cities keep their history for charts and photos (M16), and past
20,000 residents raise big projects in stages (a stadium, a solar tower, a convention centre, a
garden expo, a launch complex) and face elections every four years (M17). Scenarios, each
a ready-made city with goals, limits and a time limit, are played from the main menu for one to
three stars (M18). Roads can be one-way, junctions take roundabouts, and past 10,000 residents a city
highway passes over the town's streets, joined by ramps; visible cars queue and give way (M19). Past
5,000, railways with level crossings and stations run train lines, tram track on the streets runs
trams, and a freight terminal linked to the regional railway puts industry's goods on trains (M20).
Districts are painted and named, and take their own policies, including a heavy-traffic ban and
heritage status, with their own figures, budget share and data maps (M21). The year turns through
four seasons with rain, snow, fog, storms and heatwaves drawn from each map's climate: heating lifts
winter power demand, heatwaves raise power and water, dry spells weaken pumps, heavy rain lifts the
river, and snow slows traffic until a public works depot's ploughs clear it (M22). Three neighbouring
towns send commuters and shoppers, take the city's unemployed and trade power, water and garbage
processing under deals; a seaport ships goods and an airport flies visitors in, loud along its
runway (M23). The terrain tool raises, lowers, levels and smooths the ground, paid by the cubic metre
and holding the ground under roads and buildings; the map editor (from the main menu) sculpts land,
paints rivers, lakes and sea, lays forests, ore and oil and places the highway and railway, checks
that a first town has room, and saves maps to play and share as files (M24). Fourteen scenarios.
Everything runs from a deterministic sim in a Web Worker: 0.7–1.3 ms
per tick on average at 100k residents on this VM (it varies by day; see Performance), with 288 draw
calls at the city overview (on an M5 MacBook Pro: 60 fps in Safari, 100–118 in Chrome at 120 Hz,
worst tick 6 ms). Checked by 338 unit, scenario and legacy-save tests (48 saves from every save
version since M12 played for two years), the UI specs in `e2e/`, a 10-minute soak and full
playthroughs through the UI (`docs/SPEC_REVIEW.md` maps every SPEC item to where it's done). A
review after phase 2 retuned the late-game money, added a placeable regional rail link for older
cities, a grace for cities meeting seasons for the first time, and level-crossing barriers and
trams that give way (DECISIONS, "Phase 2 review").

**Phase 3 (graphics, M25–M28)** made it look the part without touching the simulation. The owner's
hand-made building models (318 in five batches: every zoned type with two designs or more on every
lot its buildings can stand on, skyline towers for 24 m lots, 46 civic buildings, annexes) are checked against their spec, converted at build
time and stand in wherever they fit, painted from the game's palettes, with far and skyline versions
that fade in by a dither (M25); every zoned building in any city wears one, and long
window bands light at night in runs of 3–4 m, not as one stripe a floor. Light and sky: cascaded
shadows fitted to the ground in view, soft occlusion in corners, a glow round lit windows at night,
golden and blue hours, bounce light and haze, Neutral tone mapping (M26). Ground, lots and streets:
grass with fields, hedgerows and worn paths, empty zoned land as a faint tint and outline, kerbs,
zebra crossings, benches, bins and planters, and car parks, lawns and yards behind buildings (M27).
Buildings: every generated building now has distant versions too, and the generator was refreshed
(five tower silhouettes, crowns, spires, balcony bands, mansards, cornices, more colours) so no two
neighbours look alike (M28). Every effect has a switch in the graphics quality. On an M5 MacBook
Pro the heaviest view (the 110k city at night at 3× with a tornado) takes 10–11 ms a frame at High
with batch 5's models, against 22–25 at the start of the phase; the whole-city view draws 1.9M triangles where it drew 2.7M.

**Phase 4 (multiplayer, M29–M33)** made Citybloom a game to play with friends. The simulation now
gives the same city bit for bit in every browser (its maths are its own, checked in Chromium, WebKit
and Firefox's engine each milestone), and runs in lockstep: only commands travel, each stamped by a
room with the tick it applies at. Friends build one city together (up to eight) in an online room
on Cloudflare's free plan or straight from the host's browser over WebRTC, found by a six-character
code or an invite link: they see each other's cursors and tools, point at spots, chat, follow each
other's view, and the host decides who may do what. A player who joins midway loads a snapshot and
catches up, a dropped connection comes back by itself, and a game that falls out of step is caught
within the game hour and put right without a reload. Or up to four players each run their own city
side by side in a shared region, trading power, water and garbage, sharing commuters, paying
together for Sunfield Commons and visiting each other's cities. Single player is unchanged.

**Phase 5 (war between cities, M34–M40)** adds war as an option: a city without rivals plays and
saves exactly as before, bit for bit. With rival neighbours ticked (or a region's host allowing
war), each computer town along the highway takes a character and arms month by month. The city
builds a military HQ, barracks, depots, airfields, a naval yard and defences, trains units with its own workers, power, goods,
ore and oil, and pays for them on a Defence line and with war bonds (M34). Battles are a
deterministic simulation fought on the defender's real streets. Raids come with a countdown and
sirens, and expeditions go to the neighbours' towns, grown by the balance mayor. Damage is rubble
that clears and regrows (M35). Wars are declared with a reason and a warning, and a war score leads
to capitulation, treaties, pacts that cost reputation to break, total war with the military HQ as
the seat of power, conquest and vassals (M36). Weapons labs research six branches of four tiers,
each ending in a superweapon: a wind-up robot, a sky fortress, a clockwork whale, a dome shield, a
blackout tower and an express gate. Spies scout, sabotage and steal (M37). Stakes in neighbours'
industry, loans and arms for allies, sanctions both ways and war weariness make a war economy
(M38). Between friends the region room keeps the truth. Live battles are commanded by both players
from a tactical map, and allies send help. Wars and treaties are kept by the room and mirrored in
each city's sim, with a region-wide war history and exact replays (M39). And at the very end of the
research tree comes one atom bomb a city, ever. It is years of a big city's income to build, every
rival sees it coming, and a dome can stop it. A landing leaves fallout for decades and a nuclear
winter over the whole region, and the world shuns the city that fired for good (M40). Single player
and peaceful regions are unchanged; every battle, treaty, research tier and bomb is part of the same
deterministic, cross-browser-checked sim, and between friends the region room decides what stands
within Cloudflare's free plan. Checked by 2,017 unit tests,
the war specs in `e2e/` (two players through the real UI for war between friends), a two-hour four-player region
soak and the cross-browser test on every push.

**Phase 6 (playing with friends, M41–M49)** is for sharing Citybloom with mates from school. The game
hears about problems by itself: crashes, errors and desyncs are reported with nothing that names anyone,
beside a "Report a problem" button, and read in an owner area behind a key only the owner holds (M41). A
new player's first city is an eighteen-step tutorial to 1,000 residents with an arrow at the button to
press and first problems explained as they come, and Learn has short lessons on towns made for them
(M42). It plays properly on a phone: a Phone preset at 30 fps, one finger to pan and two to pinch,
twist and tilt, a long press to inspect, a bottom bar and sheets, a memory budget, and slow phones caught
up when joining a friend (M49). A quick match puts two to four friends' cities side by side for 15–30
minutes at 3×, Race, Rich list, Happy town or Mixed, with a scoreboard, emotes, peeks, one shared result
and a one-click rematch (M43). A weekly challenge, the same for everyone, made from the week alone, has a
board where every score is checked by replaying its run, a friends' board by group code, and Watch (M44).
City history makes a timelapse video of the city from its first road in two clicks, an MP4 that plays in a
group chat (M45). Players bring in their own buildings, checked against the model spec with the reasons
in plain words and pictures, worn in their cities and shared rooms (M46), learn to make one in the
Workshop's five steps with the prompt for an AI 3D tool written for them (M47), and send buildings and
ideas to the owner, who accepts or declines them with a reply, crediting the player in Accepted ideas
(M48). Nothing a player writes reaches another player before the owner approves it, there are no accounts,
and everything new (three Durable Objects with SQLite) stays within Cloudflare's free plan with old data
swept on a schedule. Single player, co-op, regions and war play as before; saves went from v32 to v34
and the relay from protocol 7 to 9, each with migrations, tests and a plain message for older clients.
The phase's end played it through the real UI (`e2e/phase6-finale.spec.ts`, see "In progress").

## Ideas for what's next
0. **War, further** (from phase 5's playthroughs; DECISIONS "Phase 5 end"): a grace for a young city's
   first war (no total war declared on a city under 3,000 residents or two years old); a wrecked power
   plant keeping half its output while repaired, or an emergency import, so one raid doesn't black out a
   town; a rough odds line in the Send tab; a computer neighbour's refusal naming its reason (its note is
   hashed in the M36 golden, so a deliberate golden update); a kept atom strike counted in a friends'
   war score; softer puffs on the toy cloud; "Fallout 97 % (heavy)" on the radiation map.
1. **Real-hardware pass**: the rest of the list under "To check on the Mac" (the 100k city runs at
   60 fps and more on an M5 MacBook Pro, so per-building LOD isn't needed).
2. **Terrain, further**: a water tool in running cities (dig a harbour basin or a canal, with the
   water, flood and groundwater systems following it live), tunnels through ridges for roads and
   rail, and map sharing through a link rather than a file.
3. **Rail, further**: branching train lines with services per branch, and tram and bus stops shared as
   interchanges.
4. **Traffic lights** as a third junction type between a plain junction and a roundabout.
5. **The region, further**: neighbours that grow with the trade and commuting the city gives them,
   regional competition for industry, and deals the neighbours propose.
6. **Weather, further**: weather fronts that cross the map, frozen lakes, and seasonal tourism
   (ski resorts in winter, beaches in summer).
7. **More specialisations** (education hub, gambling/entertainment, electronics) using the same
   building + economy pattern as M10.
8. **More hand-made models** (PROGRESS, "Models"): every zoned type has two designs or more on
   every lot it can stand on since batch 5, so further designs would be for variety (the commonest
   lots most), plus fixes from the smaller notes below; a procedural window shader would let distant
   homes' windows merge too.
9. **Balance**: commercial demand runs a little low in small towns; the big-city running costs and
   the scenario star thresholds want a second look once real players have tried them.

## In progress
**Phase 6 is complete, its end included** (SPEC-6.md, "When every milestone is done"), done on the owner's Mac
and waiting in pull request #24 (title and description cover the whole phase).
- Docs: the summary here, SPEC_REVIEW's "When every milestone is done (phase 6)", the README's "Play with friends"
  overview with pictures from headed Chrome on the GPU (the picture scripts take `GPU=1`: `scripts/dev/gpuLaunch.mjs`).
- The playthroughs: `e2e/phase6-finale.spec.ts` (`@playthrough`; `PHASE6_GPU=1` for a real Chrome window), seven
  tests, all passing ("Tests (phase 6 end)"): a new player's first city on a laptop with a timelapse and a report; the
  same by touch on an iPhone upright and a Pixel sideways; a four-player quick match with two on phones; this week's
  real challenge played four years, posted and watched on a phone; a building made in the Workshop, shared to a
  friend's phone and sent in with an idea; the owner area on an iPhone handling it all. Tests 6 and 7 read what 1
  and 6 leave in `test-results/phase6`, so run the file whole.
- Fixed on the way (each in DECISIONS "Phase 6 end", with a test where it can): a generator week's honest runs
  replayed to another city and would have been dropped (`fetchRun`); zone strokes off the kerb grew nothing (the zone
  tool paints the front row); "no curve" thrown by visible cars on a split road; the Workshop's Copy missing a name
  just typed (WebKit); first problems from "Let time run"; the tutorial on phones (touch words everywhere, a card
  that folds while the player acts and stays folded, compact beside a sheet, notices clear of it and letting a
  finger through, arrows into More and onto a panel's tab); quick panel visits counted; zone paint over a data map;
  the lesson card beside its panel; four cities on a phone's scoreboard; the owner area's clock; "Load city".
- The Mac checks: frame times at High, Medium, Low and Phone and against `main`, the timelapse and custom-building
  benches on the GPU, the Workshop and Send it in in WebKit and Chrome, fix-layout's P13 and P14, the online joins,
  bench, balance and cross-browser ("Performance (phase 6 end, the owner's Mac)", "Tests (phase 6 end)"). Two known
  issues seen only on this Mac, the same on the build before the phase end (Known issues).

**M48 Send it in is complete** (plan `docs/plans/M48-design.md`), joining M41–M47 and M49 in pull
request #24.

M48 in short: "Send an idea" on the main and pause menus, and "Send it in" on each building in My
buildings and the Workshop's last step, open one screen. An idea is a kind (a building, a feature, a
fix, a scenario or challenge, something else), a title, a description and, if ticked, a picture of the
game; a building is a model from My buildings (so it has passed the check) with its name, target and a
line; either may carry a "credit me as" name. Before it goes the player sees exactly what will be sent,
picture included, and that only the game's maker sees it unless it's picked. What I sent lists their
own with statuses (Sent, Seen, "Coming in an update", "Not this time") and the owner's reply, through a
private token in the browser (the relay keeps only its SHA-256); Accepted ideas shows only accepted ones
with credits. The desk is a third Durable Object (`SubmissionsObject`, migration v4): 5 a day per
browser and per address and 300 in all, capped fields and bodies, 2,000 kept and 400 MB of files, 3,000 rows a day,
declined ones deleted 30 days after the decision. The owner area's Submissions section: filters,
idea text and picture, a building's turntable by day and night with the game's check run in the owner's
browser, Seen/Accept/Decline with a reply, Delete, the word filter for credit names, Download GLB named
with its credit, Copy for Claude Code; every press 44 px on a touch screen. Calls: DECISIONS "M48";
SPEC_REVIEW "M48"; numbers: "Tests (M48)".

**M47 Making buildings is complete** (plan `docs/plans/M47-design.md`), joining M41–M46 and M49 in
pull request #24.

M47 in short: the Workshop (My buildings' second tab, and the Learn page's Making buildings lesson, now
ready on a small town of its own) takes a player from nothing to a building in their city in five
steps. Pick: a landmark size or a building to give a new look, with a picture of its site from above and
the side, its footprint, height range and triangle budget. Make: with an AI 3D tool, the whole prompt
written for the building in the owner's own prompt style (the spec v6 word for word, the site, budget,
file name and roles), copied in a click, the style sheet to download; or in Blender, five basics each
with a picture. Check: the check's problems as a teacher's notes (what's wrong, why the game cares, how
to fix it) with the picture; every common mistake has its own (centimetres, backwards, floating, too
many triangles, unnamed parts, colours not named by role, and more). See: on its lot in a street beside
two of the game's own buildings, by day and night, in each season. Use: into My buildings, placed,
shared; sending in is M48. The guide `docs/making-buildings.md` (linked from the README and the
Workshop): the five steps with pictures made through the real UI, a worked example from start to
finish, the common mistakes, and the plain-words spec generated from the check's own numbers. Phones
upright and sideways. Calls: DECISIONS "M47"; SPEC_REVIEW "M47"; numbers: "Tests (M47)".

**M46 Your own buildings is complete** (plan `docs/plans/M46-design.md`), joining M41, M42, M49, M43,
M44 and M45 in pull request #24.

M46 in short: My buildings (the landmarks row's My buildings…, or the panel `buildings`) takes a GLB or
a `.citybloom-building` a friend sent, picked or dropped; it's measured to suggest what it fits (a
landmark of 1×1 to 4×4, or the civic buildings whose site it fills), then checked in a worker by the
build's own check (spec v6, the target's site and triangle budget) plus a 1 MB cap and nothing pointing
outside the file; a refusal lists each problem in plain words with a picture (from above and the front,
the site in green, the problem parts in red). A model is kept with its name and shown on a turntable by
day or night in each season (the game's own building material); Place (a landmark of the player's own,
a park of its size in the sim, or a new civic building wearing it), Rename, .glb, Share, Delete. Any
civic building but a big project changes look in its inspector; a model serves every target it fits.
The sim holds only the model's hash on the building (save v34); saves carry the models their city
wears, so a city opens anywhere with them (and a region's copy carries up to 3 MB of them for
visitors). In a shared city a page that lacks a model asks the room by hash (protocol 9) and the first
page that has it answers in capped parts the room passes on and never keeps; everything arriving is
checked again. "Show friends' custom buildings" (on by default) and the host's Custom buildings switch
for the room. Phones upright and sideways. Calls: DECISIONS "M46"; SPEC_REVIEW "M46"; numbers: "Tests
(M46)", "Network (M46)", "Performance (M46)".

**M45 Timelapse is complete** (plan `docs/plans/M45-design.md`), joining M41, M42, M49, M43 and M44 in
pull request #24.

M45 in short: while a city plays, every 3 game hours the game draws one small frame (960×540, always
by day) from one of two views in turn, the whole map and an orbit of the busiest part of town, through
the ordinary pipeline with the interface hidden, and keeps it in IndexedDB with the population then. A
view keeps 400 frames and a city 32 MB (thinned evenly past that, so a long city keeps every year), 160
MB for all cities. On by default ("Record a timelapse" in Settings). The key goes beside the city in its
saves; a city from before the update starts recording when opened and City history says so; a joined
shared city records on each player's own machine. City history's Make timelapse: 15, 30 or 60 seconds,
the whole map or the busiest area, overlays (name, date, population, milestones and disasters), music
from the game's own synthesiser; an MP4 with H.264 (WebCodecs, else MediaRecorder) that plays on
phones and in chats, shared through the share sheet or downloaded, with the first and last frames as
pictures. Phones upright and sideways. Calls: DECISIONS "M45"; SPEC_REVIEW "M45"; numbers: "Tests
(M45)", "Performance (M45)".

**M44 Weekly challenge is complete** (plan `docs/plans/M44-design.md`), joining M41, M42, M49 and M43
in pull request #24.

M44 in short: a new challenge every Monday at midnight in Adelaide, made from the week alone (a map
from a pool of 83 the balance mayor grows a town on, one of five goal templates with a growth goal,
and a twist: a tight budget, no city highways, an early disaster, rail only or a small map; four
years), or a hand-made one the owner pins. "This week's challenge" on the main menu (its name, time
left, top score) opens the challenge screen: the map, goals, twist, money, time and how it scores;
Play (as often as wanted) or Continue your try; the board this week, by friends' group code and last
week, with Watch beside each kept run. A challenge city opens on its brief, shows its score in the
goals panel, autosaves to a slot of its own (marked in the load list) and ends on a card with the
score, Post score, Try again and the board. A score goes with its run (every command and save at its
tick, frozen the moment the challenge ends, packed) and the hash and score it claims; the board checks
what it can cheaply and keeps each player's best; players' pages replay the top runs they haven't
checked and a run that doesn't replay is dropped (the owner can put it back). Watching a run replays
it in the game, at any speed or straight to its end, and says whether it came to the same city. The
owner area lists each week's entries (remove, put back, watch), pins a challenge and filters names.
Save v33. Phones upright and sideways. Calls: DECISIONS "M44" (with what a modified client could still
do); SPEC_REVIEW "M44"; numbers: "Tests (M44)", "Network and storage (M44)", "Balance (M44)".

**M43 Quick match is complete** (plan `docs/plans/M43-design.md`), joining M41, M42 and M49 in pull
request #24.

M43 in short: "Quick match" on the main menu: the host picks Race (to 5,000, 10,000 or 15,000), Rich
list, Happy town or Mixed, a 15-, 20- or 30-minute timer and a map, and hosts online or in this
browser; two to four friends join by code or link, each founding their own small city on the same
seed, side by side in a shared region (their cities don't trade). The room keeps the clock: a
5-second countdown, then each page runs its city towards the tick the time allows at 3× (no pausing,
building only while it plays; a page that started late catches up to the room's clock), and the room
counts a report only within that allowance. A fast start ($200,000, growth ×2, unlocks at half their
population) tuned by the balance mayor playing matches. A scoreboard along the top with the timer
(warning for the last minute, big numbers for the last ten seconds), six emotes (chat if the host
allows), a peek at a rival (its picture each minute, its figures, Look round). At the end every page
stops and sends its state hash; the room decides one result (winner, numbers, hashes, a chart).
Rematch in one click (a new seed; pages reload into it and it starts once everyone's back), Keep this
city and Play on, Back to menu. Leavers are out and the match goes on; an online host who leaves
hands over (a reload keeps the part a minute); peer-to-peer, the match ends with the host's browser.
Protocol 8. Phones upright and sideways. Calls: DECISIONS "M43"; SPEC_REVIEW "M43"; numbers:
"Network (M43)", "Balance (M43)".

**M49 Phones is complete** (done after M42, before M43; plan `docs/plans/M49-design.md`), joining
M41 and M42 in pull request #24.

M49 in short: measured first in phone emulation with the CPU slowed 4× (`scripts/dev/phoneprobe.mjs`),
and fixed what it showed for every preset: construction sites drawn in cells (one mesh of every site
was rebuilt every frame in a growing city), stale building chunks rebuilt at most every 0.25–1.5 s and
sized beforehand, tree regions a few a frame, chunk arrays let go once on the GPU (and built again if
the context comes back). A **Phone** preset below Low (a capped resolution, no shadows, near draw
distance, half the trees, a quarter of the cars and people, simpler water and smoke, sooner hand-overs,
paced rebuilds; the same bright look), a frame-rate cap (30 on a phone by default) and a battery saver,
still scenes drawn at 10 fps, and a first-launch check that knows phones and tablets. **Touch**: one
finger pans, a pinch zooms, a twist turns, two fingers sliding up or down tilt; a long press inspects or
shows what the tool would do (and opens tooltips; `title`s show in a bubble); roads and terrain ask
with the price before spending by touch; Done ends a road chain. **The phone layout**: one bottom row
with names (Select, Roads, Zones, Build, Clear, Maps, More, Undo), Build and More open sheets, panels
open as sheets from the bottom (upright) or the right (sideways) and close by dragging, a one-row top
bar sideways, 44 px presses, 12 px text at least, safe areas; the map editor says it needs a bigger
screen. **Memory**: a measured 700 MB budget (the 20k city about 500 MB), a question before a phone
opens a city too big for it, a page closed while a city showed reported on the next visit. **Data**:
the first download's size on the boot screen; scenarios and lessons cached only once opened.
**Installing**: either orientation; export through the share sheet (Save to Files) and an import
picker iPhone's Files can use; on an iPhone a card suggests keeping a copy in Files. **Slow joiners**
(the known issue since M33): the room holds the city up to 30 s for a joiner catching up, the pacer
keeping within 60 ticks of them, and the worker catches up in bulk; a phone with its CPU slowed 4×
joins a busy room and is in step in about 18 s (`e2e/m49-join.spec.ts`). Calls: DECISIONS "M49";
SPEC_REVIEW "M49"; numbers: "Performance (M49)".

M42 in short: the first-city tutorial grew from eight steps to eighteen, ending at 1,000 residents
(roads, homes, jobs, power, water, the demand bars, the budget and taxes beside it, services and a
coverage map, the advisors, saving), with short sentences, a bouncing arrow at the button to press,
the camera flying where it matters, the game holding still only while a card is read, first
problems (a fire, a power cut, a jam) taught once each the moment they come, steps already done
ticking themselves off, and Skip this step / Leave for now / Continue the tutorial / Skip tutorial.
Learn on the main menu: seven lessons on small towns made for them (traffic, money, services,
disasters, districts, friends, war marked opt-in) and making buildings marked as coming with the
Workshop. A card for a player joining a friend's room the first time. The advisors count down
before homes without power or water empty, and tell a town without services it will shrink and
what to build first, said once in a notice when a day or less away. Calls: DECISIONS "M42";
SPEC_REVIEW "M42"; plan `docs/plans/M42-design.md`.

M41 in short: problem reports from the page (uncaught errors and rejections, the sim worker, both
battle workers, failed saves, loads and imports, the models file failing at start-up) and desyncs (a
shared city's, from the page that fell out of step and from the pacer's; a live battle's two runs
ending differently), cleaned so they name nothing (no names, city names, chat, saves or typed text;
addresses without query strings), folded across builds, three a minute, queued in IndexedDB while
offline. "Report a problem" in the main and pause menus (a message, a picture of the 3D view, what
will be sent shown first); "Send crash reports" in Settings → Game with one sentence on the main menu
once; a tip. The report desk on the relay (`ReportsObject`, SQLite: 1,000 entries, 300 items / 30 MB,
6,000 rows a day, deleted 60 days after last seen) and the owner area (`owner.html`, `#/owner`) behind
`OWNER_KEY`, checked on every request: entries newest first with counts, versions, browsers, first
seen; fixed entries that reopen on a newer build; pictures; desync replays to download; Copy for
Claude Code. `scripts/desync.ts` replays a downloaded desync in Node and finds the split (a city
founded on the pacer's machine replays from nothing more; any other start from a save given by
hand). Calls: DECISIONS "M41"; design: DESIGN §3.35; SPEC_REVIEW "M41". Numbers: "Performance (M41)".

## Next tasks
1. The owner merges pull request #24 (it deploys the relay with `OWNER_KEY`: the owner area, the weekly board and
   the submissions switch on).
2. The real-world checks: "To check on the Mac" (real phones, real Safari, the live relay) and "To try with a mate"
   (a quick match between real friends, phones included; a first-time player with no help; a mate's first building
   with the Workshop).
3. What's next is the owner's call ("Ideas for what's next").

## Tests (phase 6 end)
- **The playthroughs** (`PHASE6_GPU=1 PLAYTHROUGH=1 npx playwright test e2e/phase6-finale.spec.ts`, headed Chrome on
  the M5): all seven pass in one run on the final code, 20.3 min. The laptop's first city had 1,218 residents when
  the tutorial ended (a first power cut met on the way) and made a 30 s timelapse with music in 3.9 s; the iPhone's
  reached 1,058 and the Pixel's 1,241 by touch alone (the Pixel met the fire lesson); a four-player match's two
  rounds, every page agreeing on each result and hash; this week's challenge (week 47, "Happy town: tight budget" on
  Lakelands) ended after 49 months at 1,664 points, and a Pixel replayed it to the same city in under 30 s; the
  Workshop's first try got its two notes; the owner area on an iPhone handled a report, the board and both
  submissions, and the player read both answers. Pictures `docs/screenshots/phase6-*.png`, looked at.
- **Unit tests**: 2,199 in 214 files pass (2,184 in 209 at the start of the phase end; new: touch words, the
  tutorial's quick visits and first problems, the zone tool's front row, a fetched run replaying, visible cars on a
  split road, the owner area's clock). M40's zone tool test's stand-in game gained the road network the front row
  reads.
- **E2E rerun beside them** (Playwright's Chromium on SwiftShader, as the suite runs, one file at a time): smoke,
  m11-shell, m42-tutorial (3), m42-learn (2), m49-phone (5), m44-phone (4), m41-reports (5), m48-submit, m48-phone (6),
  m47-workshop, m47-phone (4), m46-buildings (2), fix-layout (all 26, **P13 and P14 included**, which time out in the
  cloud VM), fixes-ui (2), fix-input (6), review-touch (2), m33-narrow (2), **m30-rooms online** (it failed in the
  VM), m30-lobby, m31-together and m49-join pass. In WebKit (`playwright.webkit.config.ts`): m47-workshop and
  m48-submit pass. **Failing here, and the same on the build before the phase end (6eb76c5), so not the phase end's
  doing**: every peer-to-peer join under Playwright on this Mac, in its Chromium and in Chrome (m30-rooms p2p,
  f2-trystero, m43-phone's peer-to-peer match; the online ones pass; they passed in the cloud VM at M49): put down
  then to macOS and WebRTC, since found to be two software-drawn pages starving each other (Known issues); and
  m44-challenge's first test, whose page reaches the main menu about 30 s late in that spec only, so the menu's
  challenge line isn't filled within the check's 30 s
  (in a probe of the same steps it fills in a second after the menu; the challenge plays, posts and replays in the
  playthrough and in m44-phone). Both under Known issues.
- **Cross-browser** (`XB_FIREFOX=0 npm run xbrowser`): Chromium and WebKit give Node's state hash at every month end
  for 24 months (10.5 s and 14.4 s); the SpiderMonkey shell isn't fetched on this Mac, so Firefox's engine waits for
  the pull request's `xbrowser.yml` run.
- **Bench** (`bench.ts 6 --big`): 110,174 residents at month 6, months 4–6 tick avg 0.24–0.27 ms, p99 2.1–2.6 ms,
  1.46 s in all: as in the phase 5 checks on this Mac (0.27 / 2.5).

## Performance (phase 6 end, the owner's Mac)
- **Frame times on the GPU** (headed Chrome, frame cap off, `framebench.mjs bench-results/city.gz --quality
  high,medium,low,phone`: the 110,174-resident bench city in a 1512×785 window at 2×, every view at 3× speed;
  avg / p95 ms, then draw calls and triangles; `bench-results/frames-phase6-end.json`):

  | | whole city | city | street | whole city, night | city, night | street, night | heavy |
  |---|---|---|---|---|---|---|---|
  | High | 7.6 / 13.4 | 13.1 / 29.4 | 10.8 / 12.2 | 8.7 / 12.2 | 13.2 / 30.0 | 10.9 / 12.3 | **9.1 / 15.9** |
  | Medium | 3.9 / 6.7 | 3.8 / 6.7 | 3.4 / 6.0 | 4.2 / 6.8 | 4.2 / 6.9 | 3.5 / 5.4 | 4.4 / 7.2 |
  | Low | 2.9 / 3.8 | 2.4 / 3.9 | 1.6 / 2.8 | 2.8 / 3.8 | 2.4 / 3.9 | 1.7 / 2.8 | 2.8 / 4.1 |
  | Phone | 2.9 / 4.2 | 2.7 / 3.3 | 1.8 / 2.9 | 2.9 / 4.2 | 2.7 / 3.4 | 1.8 / 2.9 | 3.0 / 4.4 |

  Calls and triangles at the whole city: High 236 / 2.45M, Medium and Low 176 / 1.88M, Phone 174 / 1.85M; at street
  level High 235 / 2.25M, Medium 99 / 1.07M, Low 87 / 1.01M, Phone 84 / 0.97M. Every average is inside SPEC-3's
  60 fps (16.7 ms) at High; the city zoom's p95 at High (29–30 ms) was there before (batch 5: 12.1 avg). The Phone
  preset (uncapped here; 30 fps on a phone) costs about what Low does on this GPU: its savings are in the GPU's
  fill (a capped resolution) and memory, which a phone feels and an M5 doesn't. It looks like the game (the
  playthroughs' phone pictures, `docs/screenshots/phase6-b-*.png`, `phase6-c-*.png`).
- **Against `main`** (built from 9490cb2 to `dist-main`, High, two runs each back to back, avg ms): whole city 7.95
  against 7.29, city 13.04 against 12.05, street 10.77 against 10.72, heavy 8.19 against 9.36. The city zoom's extra
  millisecond didn't survive a profile of each (`--profile`: 12.88 against 12.81 ms, the game's own work 12.54 ms in
  both, `bufferData` the top cost in both): the same within run-to-run noise.
- **Timelapse captures on the GPU** (`GPU=1 node scripts/dev/timelapsebench.mjs bench-results/city.gz`, Medium, the
  player at the city view): the player's frames 4.4 ms of work (115 calls, 1.49M triangles); a whole-map capture
  3.6 ms of the main thread (worst 9.7; 221 calls, 2.36M); a busiest-area capture 25.5 ms (worst 70.9; 327 calls,
  3.73M), most of it the orbit view's chunks uploaded the first time they're seen. At 3× that is one long frame
  every 15 s (the views take turns every 7.5 s), 0.19 % of the main thread; the averages and p95 don't move. Left as
  is; drawing the orbit capture from the far chunks would shorten it (an idea, not done).
- **Players' own buildings on the GPU** (`npx tsx scripts/dev/customcity.ts 150`, then `GPU=1 node
  scripts/dev/custombench.mjs`, High): 150 landmarks wearing a model at 85 % of their triangle budget against the same
  buildings in the game's look: work per frame 1.93 / 2.05 / 2.66 ms (overview, city, street) against 1.97 / 2.35 /
  2.74, the same calls; nothing measurable.
- **Balance** (`balance.ts 20 careful,greedy,neglectful`): careful 67,373 residents, $1,838,985, 73 % at year 20,
  identical to M48's (the sim is untouched at the phase end: the zone tool's front row is the page's, and replays
  are unchanged); greedy 420, $566,259, 16 %; neglectful 354, $479,816, 36 %.
- **The Workshop and Send it in in WebKit** (Safari's engine: `npx playwright test -c playwright.webkit.config.ts
  m47-workshop m48-submit`): both pass after the Copy fix (DECISIONS "Phase 6 end"); in Chrome they're played through
  in the phase-6 playthrough (tests 6 and 7, real Chrome on the GPU).

## Tests (M48)
- Unit: 2,184 tests in 209 files pass (the unit and live projects). `relay/tests/submissions.test.ts`
  (the desk: shapes, sizes, the model's hash and outside links, a GLB whose JSON isn't an object;
  a token reading only its own and the accepted list only accepted; 5 a day per token and per address,
  the address count surviving an evicted object and gone with the day, 300 a day in all, a full inbox
  by count and by bytes; the 30-day sweep; every owner route refused without the key or with a wrong
  one, and the owner's key still opening it while guessing is slowed). `tests/reports/owner.test.ts`
  (players' words fenced for Claude Code, a fence they can't close); `relay/tests/reports.test.ts`
  (the owner never locked out by wrong keys).
- E2E: `e2e/m48-submit.spec.ts` (1.8 min): an idea with a picture from the pause menu and a building
  from My buildings, each previewed then sent; the owner area accepts the idea with a reply, checks,
  turns and downloads the building (`clock-pavilion-by-ada.glb`), declines it with a reply; What I sent
  shows both statuses and replies; Accepted ideas and `GET /submit/accepted` show only the accepted one;
  no key and a wrong key refused; another token reads nothing; six sends from one browser straight to
  the relay: five taken, the sixth refused; a 1.6 MB body refused. `e2e/m48-phone.spec.ts` (iPhone and
  Pixel, upright and sideways: the form, its picture, the preview, What I sent, Accepted ideas, a
  building on two; the owner area on an iPhone both ways, an idea and a building opened, decided, every
  press 44 px). Rerun beside them: `m41-reports`, `m46-buildings`, `m47-workshop`, `m47-phone` (12
  passed). The pictures (`docs/screenshots/m48-*.png`) were reviewed; they led to the owner list's
  title column, the owner area's buttons (the game's class it doesn't load) and 44 px presses on touch.
- A security review by a fresh reader (DECISIONS "M48"): no way past the key, no leak; five fixes made.
- Bench (`bench.ts 6 --big`): 5.0 s, month 6 tick avg 0.90 ms at 110,174 residents. Balance (20
  years, careful): identical (67,373 residents, $1,838,985, 73 %). The sim is untouched since M47;
  the pull request's cross-browser run (Chromium, WebKit, Firefox) and the relay's live tests pass.

## Network and storage (M48)
- A submission is one request (an idea a few kB, with a picture up to 400 kB of base64, the e2e's about
  70 kB; a building up to 1.4 MB); opening What I sent or Accepted ideas is one small request each.
  Rows written per submission: the row, its address count, the day's budget (and the salt on the day's
  first send), so at most about 1,200 rows a day under the 300-a-day cap, within the desk's own 3,000.
- Storage: at most 2,000 kept and 400 MB of pictures and models (with text, under half a GB) of the free
  plan's 5 GB of Durable Object storage; declined ones go 30 days after the decision.

## Tests (M47)
- Unit: 2,177 tests in 208 files pass (the unit and live projects). New `tests/workshop.test.ts`: the spec text held
  to the prompt files, the targets, the prompt (site, budget, file, roles, a player's words cleaned), a
  note of its own for each common mistake (each a model that makes it), the readable spec from the
  check's numbers and the guide's copy current, the worked example's prompt and pictures.
- E2E: `e2e/m47-workshop.spec.ts` (2.6 min): from the main menu's Learn page into the lesson's town on
  the Workshop; a 2×2 landmark picked; the copied prompt names the site, budget, file and every role;
  the style sheet downloads; the Blender steps; each of the six common mistakes checked and named by its
  own note, a first try with two; the good model passes, is seen by night in winter, added and placed in
  the town, which ends the lesson. `e2e/m47-phone.spec.ts` (iPhone and Pixel, upright and sideways,
  every step with `phoneProblems`; a model checked and added on two). `e2e/m42-learn.spec.ts` now
  expects the lesson enabled (not re-run: its 30 minutes of other lessons don't change).
- Bench (`bench.ts 6 --big`): 5.8–6.0 s, month 6 tick avg 1.1 ms; the M46 tip run straight after in a
  worktree took 6.4 s, so this hour's VM is slower than M46's 4.4 s run and the sim is unchanged (the
  same populations month by month). Balance (20 years, careful): identical (67,373 residents,
  $1,838,985, 73 %). Cross-browser: the sim is untouched; the pull request's xbrowser run checks it.
- The guide's pictures (`docs/screenshots/workshop-*.png`) were reviewed: the five steps, the notes,
  the street by day, night and winter, the pavilion placed among Maker's Green's homes.

## Performance (M46)
`npx tsx scripts/dev/customcity.ts 150` then `npm run build:test && node scripts/dev/custombench.mjs`
(High, 1280×800, SwiftShader): a town with 150 2×2 landmarks all wearing a heavy model (1,276
triangles, 85 % of the landmark's budget, 116 kB), loaded from its save (the model arriving with it and
checked again), against the same city with "Show friends' custom buildings" off (the game's own plaza
on each):

| View | Draw calls (custom / plain) | Triangles (custom / plain) | Page's work a frame (ms) |
|---|---|---|---|
| Overview | 115 / 115 | 481 k / 617 k | 3.1 / 3.1 |
| City (650 m) | 126 / 126 | 1.09 M / 1.30 M | 2.9 / 2.4 |
| Street (140 m) | 146 / 146 | 1.48 M / 1.42 M | 2.7 / 2.2 |

- Draw calls don't change: a player's model is merged into the same level-of-detail chunks as the
  game's own buildings. From afar a custom landmark is lighter than the generated plaza (whose trees
  are drawn as trees); close up, 4 % more triangles. The page's own work stays within half a
  millisecond (SwiftShader frames: seven a view, so noisy). The frame budget holds; frame times on the
  Mac's GPU are under "To check on the Mac" (`GPU=1`, and `framebench.mjs` on the same save).
- Checking a model: the check and bake take 7 ms for the 19 kB pavilion and 22 ms for the 116 kB heavy
  one (Node, the same code the worker runs); in the page a worker's start-up and the copy come on top
  (the e2e's imports come back within a couple of seconds on SwiftShader).

## Network (M46)
- A model passes through a room once per page that lacks it, in parts of up to 160,000 base64
  characters: the 19 kB pavilion is one message of 25 kB, a 1 MB model nine messages, 1.4 MB in all
  (one per page asking; the room sends each part only to those waiting). Nothing is stored: no rows
  written, no storage. On Cloudflare a model costs at most nine incoming messages (under half a request
  on the free plan's 20:1 count) per page that asks; the caps (40 asks and 6 million characters a
  minute a player, 64 models waiting a room) bound a page that asks or sends too much.
- Snapshots never carry models (the snapshot cap is untouched); a region's copy of a city carries at
  most 3 MB of base64 of models, within its 8 MB cap.

## Tests (M46)
- Unit: 2,169 tests in 207 files pass (the unit and live projects), then the review's fixes' tests
  (relay and lockstep suites again: 377 in 32 files). New: `tests/customCheck.test.ts` (the check, the
  probe, suggestions, what a model fits), `tests/customLook.test.ts` (looks and landmarks in the sim, save
  v34, a hostile save's looks dropped), `relay/tests/roomModels.test.ts` (the room's relay, its caps, a
  wrong answer skipped, stale transfers forgotten, the host's switch), the cross-browser `looks` section.
- Bench (`bench.ts 6 --big`): 4.4 s, months 4–6 tick avg 0.71–0.83 ms, as before. Balance (20 years,
  careful): identical (67,373 residents, $1,838,985, 73 %): the landmarks are new buildings the mayor
  never builds, and looks change nothing in the sim.
- E2E: `e2e/m46-buildings.spec.ts` (3.5 min): four refused files (too wide: "It is 19 × 19 m; its site
  is 16 × 16 m" and the parts outside it; data in another file; a texture; 1.2 MB), each with its
  picture; the good pavilion added, on the turntable by night and in winter, shared as a building file,
  placed as a 2×2 landmark from the landmarks row and as a pocket park's look from its inspector, saved
  and opened as on another device (My buildings emptied: the save brings the model, drawn on both
  buildings, and the shared file makes it the player's own again); then a friend joins a shared city,
  fetches the model through the room and draws it, hides it with the setting off, and nobody sees it
  while the host has custom buildings off (Sam's `setLook` refused then). `e2e/m46-phone.spec.ts` (1.5
  min): iPhone and Pixel, upright and sideways, by touch (`phoneProblems` on the panel empty, with a
  refusal and with a model; placed by touch on two). Pictures: `docs/screenshots/m46-*.png`.
- Cross-browser: the `looks` section passes in Chromium here and in Chromium, WebKit and real Firefox
  on the pull request (the browser spec now compares the match and challenge sections too).

## Tests (M45)
- Unit: 2,153 tests in 204 files pass (the unit and live projects; new: `tests/timelapse.test.ts`: the thinning on a twenty-year city, the video's frame
  schedule, the orbit, the overlays).
- E2E: `e2e/m45-timelapse.spec.ts` (17 min + the shared city's 1 min): three game years recording, then a
  15, 30 and 60 s timelapse made through City history, each playing its length at 960×540, more town at
  its end than its start, downloaded as an MP4 with H.264, the first and last pictures as JPEG; a long
  city within its limit (the real store thinning with small limits); a scenario's city older than its
  recording, saying so; recording off; a shared city recording on both machines. `e2e/m45-phone.spec.ts`
  (8.4 min): iPhone and Pixel, upright and sideways, by touch, `phoneProblems` on the Timelapse line and
  the card, a video made on two. Pictures kept: `docs/screenshots/m45-*.png`.
- Re-run beside City history's new line: m16-photo-history (it found photo mode's 2× pictures saving at
  1× since M49: fixed, passes), m39-history, and review-legacy's first two saves (Ashton, v19-highlands;
  the rest, the same panels on older saves, weren't re-run).
- Videos here: a 15 s video of a year's town is 2.7–4.7 MB (H.264 Baseline, 30 fps, 960×540), made in
  about a minute on this VM's software encoder (a 60 s one in about four); music is Opus here (Linux
  Chromium has no AAC encoder), peaking −5 dB.
- Bench (`bench.ts 6 --big`): 4.2 s, months 4–6 tick avg 0.67–0.82 ms, as before. Balance (20 years):
  identical (careful 67,373 residents, $1,838,985, 73 %): the timelapse is page-side only. Cross-browser:
  Chromium here passes (24 months equal to Node); WebKit and real Firefox run on the pull request.

## Performance (M45)
`npm run build:test && node scripts/dev/timelapsebench.mjs bench-results/city.gz` (the 110k bench
city, Medium, the player at the city view):
- The player's view: 234 draw calls, 2.59 M triangles. A capture of the whole map: 221 calls, 2.36 M
  triangles; of the busiest area: 254 calls, 2.97 M. A capture draws what one ordinary frame does, once
  every 7.5 s of real time at 3× (22.5 s at 1×); its JPEG is encoded off the frame.
- SwiftShader's main-thread time for a capture (0.9–1.1 s) is the software renderer drawing it (an
  ordinary frame here takes about a second too), so it says nothing; the Mac's numbers are under "To
  check on the Mac".
- Frames: about 65 kB for a small town, 112 kB for the bench city; a big city's 32 MB keeps about 140
  frames a view (thinned evenly).

## Tests (M44)
- Unit: 2,147 tests in 203 files pass (the unit and live projects; new: `tests/challenge.test.ts`, `tests/challengeRun.test.ts`,
  `tests/challengeClient.test.ts`, `relay/tests/week.test.ts`, `relay/tests/challengeBoard.test.ts`).
  Cross-browser: Chromium here passes (24 months and the new `challenge` section equal to Node: a run
  recorded, frozen at its end and replayed); WebKit and real Firefox run on the pull request.
- E2E: `e2e/m44-challenge.spec.ts` (6.6 min): two players play a pinned six-month challenge from the
  main menu, laying roads and zones with the mouse and placing power, water and a septic tank from the
  toolbar, a group made and joined; both post; both boards show both, each ticked by a replay; Kit's run
  watched to the end replays to the same city; a forged score (a real run with a wrong hash) comes off
  the board once a page checks it, dropped in the owner's list; the board's clock and the page's moved
  across Monday 00:00 in Adelaide show the next week's challenge with last week's results kept.
  `e2e/m44-phone.spec.ts` (6.5 min): iPhone and Pixel, upright and sideways, by touch, `phoneProblems`
  on the screen, the friends tab, the brief, the end card, the board and the run viewer; played and
  posted on two of them. Pictures kept: `docs/screenshots/m44-*.png`. Re-run and passing beside the
  new main-menu entry and the scenario screens it shares: m11-shell, m18-scenarios, m42-learn,
  app-install and review-followups (11 tests, 18.6 min).
- Bench (`bench.ts 6 --big`): 4.3 s, months 4–6 tick avg 0.75–0.77 ms, as before (a first run read
  5.0 s; the second matched M43). Balance (20 years): identical (careful 67,373 residents, $1,838,985,
  73 %): a city that never plays a challenge is unchanged. The lesson towns were rebuilt at save v33
  (`scripts/lessons.ts`): the same cities, only the version moved.

## Network and storage (M44)
- A visit to the challenge screen: `GET /challenge/current` (about 2 kB with a pin), `GET
  /challenge/board` (about 4 kB for 50 rows), and up to two runs fetched and replayed (one on a phone)
  with a verdict each: at most 6 requests. A post is one request carrying the packed run.
- Runs: the mayor's are 30–70 commands, 1.2–1.4 kB packed; a busy, scattered player's 2,000 commands
  are about 75 kB (5,000 about 185 kB); the cap is 256 kB of text. Replaying a four-year run takes
  1–3.4 s here (the mayor's 52 weeks), in a worker of its own.
- The free plan's day: about 8,000 screen visits fit the requests (2 each for the Worker and the
  object, 100,000 a day); rows written are capped at 5,000 a day (a post writes about 3, a verdict
  1–2: some 1,500 posts), of the object's 100,000; a board view reads its week's rows by an index (at
  most 500), so 5 million rows read allow about 10,000 views. Storage: at most 2 weeks × (500 entries
  and 100 runs of at most 256 kB) ≈ 51 MB, about 15 MB with busy players' runs, of 5 GB.

## Balance (M44)
`npx tsx scripts/challenges.ts 52 <first> careful --replay` (the careful mayor plays each week's
challenge as a player's city is founded; each run recorded, packed and replayed):
- Weeks 46–97 (the coming year): 52 of 52 won, in 3–43 months; scores 4,387–9,352 (median 6,910);
  every run replayed to the same hash and score (at most 70 commands, 1.4 kB packed, 3.4 s); 149 s.
- Weeks 0–51: 52 of 52 won, in 3–36 months; scores 4,724–9,352 (median 7,009); every run replayed
  (at most 54 commands, 1.2 kB, 3.0 s).
- Each template and twist pairing turns up once or twice a year. Logs: `bench-results/challenges-52*.log`.

## Tests (M43)
- Unit: 2,096 tests in 193 files pass (new: `tests/match.test.ts`, `tests/matchClient.test.ts`,
  `relay/tests/matchRoom.test.ts`); live: 25 pass. Cross-browser (Chromium here, WebKit and Firefox
  on the pull request's CI) with the new `match` section.
- E2E: `e2e/m43-match.spec.ts`, four chains of four rounds (every mode; two and four players; online
  against the local relay and peer-to-peer; three rematches each; two players leaving the last round of
  the four-player online chain, the host among them), every page on the same result and each page's
  hash the one listed, 40 min; `e2e/m43-phone.spec.ts`, an iPhone and a Pixel by touch, upright and
  sideways, online and peer-to-peer, with a rematch, Keep this city and Play on, 8 min. Pictures kept:
  `docs/screenshots/m43-*.png`.
- Bench (`bench.ts 6 --big`): 4.2 s, months 4–6 tick avg 0.69–0.79 ms, as before. Balance (20 years):
  identical (careful 67,373 residents, $1,838,985, 73 %): the fast start is only for match cities.

## Network (M43)
`npx tsx scripts/dev/matchbudget.ts 20 4` (four careful mayors' cities on the fast start, a 20-minute
match in a region room, sending what a match page sends):
- Each player: 12 messages a minute sent (a report every 5 s, the picture each minute, a save to look
  round every 5 minutes), 70 kB a minute (1.36 MB a match, mostly the saves of a 15,000-resident
  city); 48 messages a minute received (the score lines), 20 kB a minute (385 kB a match). Fewer
  messages than a co-op player at 3× (64 a minute, M33).
- One match against the free plan's day: 993 incoming messages = 50 requests (of 100,000); at most
  154 GB-s of duration (1.2 % of 13,000: the room is awake for the match); 39 rows written (of 100,000;
  the region's own day allows 3,000). About 84 four-player matches a day fit the free plan, the same
  rate as co-op hours (duration is the limit).
- In the e2e's one-minute rounds a page receives 30–55 kB with two players and 80–145 kB with four
  (pictures go on their own as they change: before, each new picture resent the whole view with all
  four, 380–550 kB a round).

## Balance (M43)
`npx tsx scripts/matchBalance.ts [minutes] [seeds]`: the careful mayor (and the greedy and neglectful
ones) play matches on the fast start ($200,000, growth ×2, unlocks at half their population).
- 20 minutes, six seeds: the careful mayor reaches 10,000 at 11.0–14.5 minutes and ends at
  16,000–27,000 residents; Race, Rich list, Happy town and Mixed all won in their time 6/6. The
  greedy and neglectful mayors, built for long play, stay at a few hundred residents (a poor plan loses).
- 15 minutes: 10,000 at 11.0–14.5 minutes (6/6), the Rich list's winner richer than it started 5/6
  (it spends on growing), Happy town 6/6. 30 minutes: 33,000–55,000 residents, every mode 6/6.
- Without the fast start the careful mayor ends 20 minutes at 1,100–2,400 residents.
- Ordinary cities don't move: the fast start is a multiplier of 1 without `GameOptions.match`.

## Performance (M49)
Measured with `scripts/dev/phoneprobe.mjs` (Playwright's iPhone 13 and Pixel 7 emulation, CPU
throttled 4× by CDP, Low quality; SwiftShader draws on the CPU here, so frame intervals mean
nothing; read the game's own work per frame, scripts per frame from a CPU profile, draw calls,
triangles, heaps and the renderer process's private memory). Worker CPU isn't throttled by CDP.
| city (iPhone, Low) | work/frame avg (overview, street) | private memory | page + worker heap | GPU |
|---|---|---|---|---|
| demo town, 27k, growing | 98, 61 ms → 61, 38 ms | 543 → 486 MB | 25 + 15 MB | 62 MB |
| 20k (`Saves/Town20k.citybloom`) | 14, 13 ms → 16, 14 ms | 426 → 418 MB | 50 + 14 MB | 68 MB |
| bench, 110k, sandbox | 268, 160 ms → 75, 55 ms | 897 → 742 MB | 38 + 24 MB | 111 MB |
(before → after the first fixes). What it showed: in a growing city the one construction mesh was
rebuilt every frame (40 % of the main thread in the bench city), stale skyline chunks were rebuilt
every frame, and three.js kept a CPU copy of every uploaded chunk (the page's ArrayBuffers were
164 MB in the demo town, 249 MB in the bench city; the sim worker's are 4 MB). Download: a first
visit is 1.6 MB gzipped, but the service worker then fetches the scenarios (4.3 MB) and lessons
(0.7 MB) in the background: fixed (extras on first use). Ticks at 1×: 1–3 ms (unthrottled worker).

**At the Phone preset** (`phoneprobe.mjs --cities 20k,bench --devices iphone,pixel --quality phone
--check`): the main thread's load projected to 30 fps on a CPU 4× slower (every frame's own work, 9–19
ms paused, 30 times a second, plus the work paced by time) is 39–54 % in the 20k city and 61–79 % in
the 110k bench city (target 80 %; one run's bench city view read 81 % before a paused city's worker
stopped posting empty frames that woke the interface); 62–174 draw calls and 0.57–1.88 M triangles.
Memory, the 20k city: 328–339 MB private plus 65 MB on the GPU (budget 700 MB); the bench city 813–915
MB plus 102–111 MB (over a phone's budget: it asks first). Canvas 390×664 (iPhone 13), 412×839 (Pixel 7).
E2E: `m49-phone` (four towns by touch and the two-finger camera, 5 tests, 7.7–12 min), `m49-join` (a
4× throttled phone in step 18–20 s after opening the link); every panel pictured both ways up
(`phonepanels.mjs`, every control 44 px and on the screen after the fixes; kept
`docs/screenshots/m49-*.png`); m11-shell, m15-publish, m30-rooms (online and peer-to-peer: passes on
this VM now), m39-narrow, m39-touch-scale and review-touch pass; fix-layout's P13 and P14 time out here
as on the M42 build (VM slowness).
- **Bench** (`bench.ts 6 --big`): 4.5 s, months 4–6 tick avg 0.76–0.87 ms: as before (the sim didn't
  change).
- **Balance** (20 years): identical (careful 67,373 residents, $1,838,985, 73 %).
- **Tests**: the whole unit project, 2,078 tests in 190 files, and the live project (25 tests, the new
  slow-joiner tests included) pass; typecheck, lint and prettier pass. Cross-browser: Chromium here
  passes; WebKit and real Firefox run on the pull request.
- **Network**: a joiner's hold adds one optional field to the room's player list; nothing else
  travels between players.

## Performance (M42)
- **E2E through the real UI** (this VM, Playwright's Chromium on SwiftShader): `e2e/m42-tutorial.spec.ts`,
  three tests, 10.9 min: the whole tutorial from the main menu to 1,000 residents (1,196 at the end;
  a power cut's lesson met on the way), leaving, skipping a step and resuming after a reload, and
  all 21 cards at 100 % and 140 % and on a phone (63 pictures, contact sheets looked at);
  `e2e/m42-learn.spec.ts`, two tests, 7.6 min: every lesson played from the Learn screen, and the room
  card with two players. Kept pictures: `docs/screenshots/m42-*.png`.
- **Bench** (`bench.ts 6 --big`): 4.5 s, months 4–6 tick avg 0.73–1.16 ms: as before (the sim's tick
  didn't change; advice is read-only).
- **Balance** (20 years, careful, greedy, neglectful): identical to phase 5 (careful 67,373 residents,
  $1,838,985, 73 %).
- **Tests**: the whole suite, 2,090 tests in 192 files (unit and live), passes; typecheck, lint and
  prettier pass. Cross-browser: Chromium here passes; WebKit and real Firefox run on the pull request.
- **Network**: nothing new travels between players (the room card reads the rules the page has).
- **Download** (first measurement for M49, `scripts/dev/download.mjs`, a production build): a first
  visit to the main menu and a new city fetches 1.6 MB gzipped (the game 594 KB, the models 515 KB,
  the demo town 265 KB, the sim worker 224 KB); a second visit fetches nothing (the service worker).
  The lesson towns (90–120 KB each) download only when a lesson opens.

## Performance (M41)
- **E2E through the real UI** (this VM, Playwright's Chromium on SwiftShader, against the local relay):
  `e2e/m41-reports.spec.ts`, four tests, 2.3 min: a deliberate error from two pages folds into one
  entry (×2) naming nothing; with crash reports off an error and a rejection send nothing; a written
  report with a picture from the pause menu reaches the owner area (phone size); a forced desync
  between two players reaches it from both sides and the pacer's downloaded replay, run through
  `scripts/desync.ts`, replays the browser city in Node bit for bit (17 game hours) and finds the
  split; the main menu's one-time sentence. Pictures looked at: `docs/screenshots/m41-*.png`.
- **Bench** (`bench.ts 6 --big`): 6.0 s, months 4–6 tick avg 1.01–1.16 ms, p99 9.5–10.7 ms: as in
  phase 5 (6.3–6.7 s, 0.93–1.30 ms). Nothing in the sim's tick changed.
- **Balance** (20 years, careful, greedy, neglectful): identical to phase 5 (careful 67,373 residents,
  $1,838,985, 73 %; greedy 420, $566,259, 16 %; neglectful 354, $479,816, 36 %).
- **Cross-browser**: Chromium here passes (24 months equal to Node); WebKit and real Firefox run in
  `xbrowser.yml` on the pull request.
- **Network**: rooms send nothing new but the room's `resync` word (at most 48 sums, about 2.5 KB,
  only when a game falls out of step). A report is one HTTP request to the Worker and one to the desk,
  about 3 rows written; a page sends three a minute at most.
- **Storage**: the desk's worst case is about 35 MB of the free plan's 5 GB (DECISIONS "M41").
- **Owner area**: about 4 KB gzipped, a page of its own, not in the offline copy.

## Phase 5 notes (complete, merged in PR #23)
Phase 5's end and the checks on the Mac are described in git history and `docs/SPEC_REVIEW.md`,
"Phase 5"; the per-milestone summaries below are kept for reference.

M40 in short: the final race for one atom bomb a city, ever. It unlocks with all 24 research tiers;
it needs a running nuclear plant, an enrichment plant (seen region-wide the day it is placed), fuel,
a silo and a bomb paid in twelve instalments (about $20M in all, some five years of a 57,000-resident
city's taxes), a region whose host allows total war, superweapons and the bomb, a declared total war
and a long preparation, launched by a three-second hold. The missile crosses the region with a
countdown and sirens; a charged dome stops one, then is down 1,440 game hours; a landing levels 450 m
around the densest district (its residents leave; no one is hurt on screen) under a toy mushroom
cloud. After it: fallout (two layers, nothing built on closed ground for about 21 game years, the
radiation map, clean-up crews, drift into neighbours, friends included), a nuclear winter on every
city in the region for six game years, and the world turning on the firer for good (reputation 0,
every computer neighbour's sanction, pacts ended, total war declared on it with no cooldown, a
protest that empties homes). Computer neighbours race on Hard only, after year 20; spies and war can
slow any race. Between friends the region room keeps the truth (protocol 7: the race in each report,
notices, the record kept for good, winters, the strike on the blackout tower's road, the pariah)
within bounds a modified client can't push past. Save v32. Each step built, then reviewed by two
reviewers and fixed; the soak, with a bomb race added, found two more defects (fixed). Calls:
DECISIONS "M40"; design: DESIGN §3.34 (plan `docs/plans/M40-design.md`); SPEC_REVIEW "M40".
Numbers: "Performance (M40)".

M39 in short: live battles between friends (battle version 4: orders while a battle runs, helpers
with owners; the region room paces each battle by both players' progress and stamps every order at
a shared frontier, protocol 6; the defender's city hosts it, the attacker's page runs the same
battle, both end on one hash), the tactical battle map (key O) for both sides and spectators, a
player quiet for 10 s handing over to their defences, allies' help, wars and treaties between
friends kept by the room and mirrored in each sim (declarations, the score, capitulation, vassals,
proposals, pacts, money terms), the region's war history and replays in the City history panel,
co-op roles (war, treaties, defence), three war scenarios (Hold the Line, A Clean War, Liberation),
the four-player region soak, tips, the README's War section, and the lobby and war room by touch on
a phone and a tablet. Each step was built, reviewed by two independent reviewers and fixed (59
findings, all real, all fixed with tests); the soaks found three more (an attacker leaving
mid-battle dodged its losses; a page that missed orders ran a battle out alone; a record standing in
for a battle the city still hosted fought it twice), each fixed with a test that fails on the old
code. Calls: DECISIONS "M39"; design: DESIGN §3.33 (plan `docs/plans/M39-design.md`); SPEC_REVIEW
"M39". Numbers: "Performance (M39)".

M38 in short: the war economy with computer neighbours (`WarState.economy`, save v31): stakes in
their industries (dividends by the hour, frozen while fighting or under sanctions, seized on a
capitulation, a fall or a treacherous declaration), loans to allies, money for an ally's war,
munitions and units sold to allies (kept apart from M23's deals; M36's embargo now also checked at
each hour's delivery), sanctions both ways, war weariness (approval, then growth) and the peace
recovery, computer neighbours' offers by character (munitions, investment, loans), difficulty
levers with rivals on (Normal is M37's war to the bit), and the balance mayor at war
(`src/sim/ai/warMayor.ts`, `balance.ts --rivals`). The war room's Trade tab, weariness in the
Diplomacy tab, tips. Calls: DECISIONS "M38"; design: DESIGN §3.32 (plan `docs/plans/M38-design.md`,
balance `docs/plans/M38-balance.md`); SPEC_REVIEW "M38". Numbers: "Performance (M38)".

M35 in short: the battle simulation (`src/sim/battle`), raids by computer neighbours (decided on
their own past 3,000 residents and a year; retaliation), expeditions against towns grown by the
balance mayor, battles between friends' cities through the region room, the battle viewer, the war
room's Send / Map / Reports, effects, notices and sirens. Calls: DECISIONS "M35"; design: DESIGN
§3.29; SPEC_REVIEW "M35".

M36 in short: declarations with a warning and a reason, the war score and capitulation, treaties
(proposals, counters, the computer's answers by character and the city's reputation), tribute and
occupations in the ledger, pacts and breaking them (allies turn), total war with the military HQ as
the seat of power, conquest, vassals and risings both ways, neutrality, newcomer protection,
cooldowns; friends' raids decided by the region room, half damage while away (protocol 4), save
v29; the war room's Diplomacy tab. Calls: DECISIONS "M36"; design: DESIGN §3.30; SPEC_REVIEW "M36".

M37 in short: weapons research (labs and the research park, six branches of four tiers, a queue on
the war clock, civilian spin-offs), prototypes tried at the proving ground, battles version 3
(research's modifiers, interceptors, the dome's pool; older battles stay version 2), superweapons
(the robot, sky fortress and clockwork whale as units; the dome, blackout tower and express gate as
projects; a region's host allows them), spies and counter-intelligence against computer neighbours
and, through the region room, friends (protocol 5), computer neighbours' own tech and spies, the
fair clock, save v30; the war room's Research and Intelligence tabs, superweapon effects with a
cost switch per quality. Two reviews (13 and 3 findings) and the e2e's own finds, all fixed.
Calls: DECISIONS "M37"; design: DESIGN §3.31; SPEC_REVIEW "M37". Numbers: "Performance (M37)".

## Performance (phase 5 checks, the owner's Mac)
- **Frame times on the GPU** (headed Chrome, frame cap off, `framebench.mjs` on `bench-results/war.gz`:
  the bench city under a robot's raid with guards, interceptors and a charged dome; avg / p95 ms, calls,
  triangles; High | Medium | Low):
  - plain city: 10.0 / 19.4 | 3.3–3.5 / 5.5–6.5 | 2.25 / 3.9 (12.1 ms at High at model batch 5);
  - battle (robot): 6.43 / 11.5, 145, 1.51M | 2.29 / 3.6, 81, 0.87M | 1.45 / 2.7, 75, 0.83M;
  - battle (24 heaviest units): 6.53 / 8.5, 141, 1.50M | 2.30 / 3.4 | 1.45 / 2.7;
  - battle with the battle map open: 6.55 / 11.5, 148, 1.45M | 2.42 / 3.7 | 1.79 / 3.0;
  - battle with the war room open: 6.43 / 11.1, 144, 1.44M | 2.29 / 3.5 | 1.44 / 2.7;
  - units parked and drilling: 7.71 / 8.8, 218, 2.18M | 2.83 / 4.7 | 1.62 / 2.8;
  - aircraft flying: 10.04 / 11.3, 234, 2.50M | 3.90 / 6.5 | 2.19 / 3.9.
  Every average is inside SPEC-3's 60 fps at High. The aircraft view has a few long frames (High p99
  27–52 ms) that the profile puts inside WebGL's own draw calls, not the game's work: left to watch.
- **Bench against `main`** (`bench.ts 6 --big`, three pairs back to back, the same 110,174-resident city):
  months 4–6 tick avg 0.269 ms against 0.267, p99 2.53 against 2.50: the same within noise.
- **Shared-city snapshot** (`scripts/dev/snapsize.ts`): the 110k bench city is 3 of the 40 parts (0.59 MB of
  base64 against the 8 MB cap, 7 %); the war city also 3.
- **The phase-5 playthrough in one run** on the GPU (`PHASE5_GPU=1 PLAYTHROUGH=1 npx playwright test
  e2e/phase5-finale.spec.ts`): 3 passed in 12.9 min, and 13.0 min after the top bar fix (a war city's top
  bar ran off a 1280 px window under a raid's or bomb's chip or the winter badge; it now folds into the More
  menu). The flaky phone battle map test (3 of 5) read the canvas before its first frame; it now waits for
  it, 5 of 5 pass. The war's looks on the GPU (101 pictures: every war building by day and night, units,
  superweapons, the bomb's effects): nothing broken.

## Performance (M40)
- **E2E through the real UI** (on the owner's Mac, Playwright's Chromium): `e2e/m40-atom.spec.ts` (one
  player, 1.9 min: the race built from the toolbar, total war from the Diplomacy tab, the bomb built
  and launched by a real three-second hold, a hold let go early sending nothing, the region map's arc
  and cloud mark, reputation 0 and the sanctions; then a neighbour's bomb on the city for the four
  pictures the brief asks for: `docs/screenshots/m40-e2e-{countdown,cloud,radiation,winter}.png`, all
  looked at) and `e2e/m40-friends.spec.ts` (two players against the local relay, 4.7 min: the race
  seen by each other, the first finisher, a strike kept by the room, the target levelled, the winter
  on the firer, the pariah; `m40-e2e-friends-*.png`). Every M34–M39 war spec passes alone; the full
  `npm run e2e` ran for the first time (127 passed, 3 failed, none M40's: f2-trystero fails the same
  on `main`, an m39-battlemap phone flake from before M40, m30-rooms passes alone).
- **Frame times** (Mac, real Chrome, frame cap off, the 100k bench city, overview with the cloud and
  missile filling the view against the plain city; avg / p95 ms): High 7.22 / 11.1 against 7.23 /
  10.7, Medium 4.32 / 7.0 against 4.16 / 6.7, Low 3.01 / 3.9 against 2.99 / 3.9. The cloud is at most
  3 draw calls and about 1,260 triangles (the caps: 6 and 4,000).
- **Tick**: `atombench.ts` on the 100k city: the blast's worst tick 25.0 ms (15.2 ms in the atom
  system; about the plan's 25 ms budget on this VM); the whole blast over in 120 ticks; ticks average
  1.35 ms 12 hours after.
- **Balance**: peace identical to `main` file for file (20 years: careful, greedy, neglectful); with
  rivals at Easy, Normal and Hard identical to M38 at year 20 (Normal 65,786 residents, $1,707,414,
  70 %, 30 raids). A 35-year Hard run saw no computer race: a computer neighbour's weapons only
  advance once the city researches its own, and the careful mayor researches none.
- **Bench** (`bench.ts 6 --big`, two pairs with `main`): 6.4–6.7 s against 6.3–6.6 s, months 4–6 tick
  avg 0.93–1.30 ms on both: no cost from M40 in a city that never races.
- **Network** (`netbudget.ts`, four players): 1.1 % of the free plan's requests, as before; the race
  adds 20–80 bytes to a report in ordinary play. With a race advancing in four cities the room writes
  63 rows an hour against 58 without one (`relay/tests/freeplan.test.ts`).
- **Soak** (`regionsoak.ts 120 --virtual --crash`, the story now with two bomb strikes between friends
  and crashes in the countdown and the blast): PASSED on seeds m40, m40b and after the fixes m40b
  again with nothing excused (strikes fired, taken and landed once each, every winter taken once,
  fallout within the room's bounds).
- **Tests**: the unit suite, 2,017 tests in 183 files, passes on the final M40 code (with typecheck, lint and prettier). The cross-browser test (`xbrowser.yml`, Chromium,
  WebKit, real Firefox) passes on every push with the atom section (the race, both strikes, 300 game
  hours of fallout hashed by the bits of every cell, the winter, the pariah, a Hard neighbour's launch).
- **Goldens**: the peace golden, the M36 golden, the v2 battle replays and the v31 fixture never moved.

## Performance (M39)
- **The soak** (done criterion; `npx tsx scripts/dev/regionsoak.ts 120 --crash`, four headless
  players on the local relay at the game's 1× pace with the fair clock on, run alone): on the final
  code (a19ae2b), **passed**: 121.0 min of room time; 11 live battles, all 11 agreed (both cities'
  runs ended on one hash), 0 failed, each taken once by its defender and reported once by its
  attacker; 1 fought the old way; 88 orders, 1 handover, 6 helps sent and 2 booked; 2 wars declared
  and opened, 10 proposals, 8 treaties, 7 pacts, a conquest, 2 vassal dues; 8 drops, 8 outages, 8
  reloads, 9 leaves, 8 crashes; a record stood in once for a battle its city still hosted and
  finished it. The room: 158 rows (78 an hour), 163 requests (81 an hour), 908 GB-s, within the free
  plan (an evening of 4 h is 10.4 % of the region's own 3,000 rows a day); log
  `bench-results/regionsoak-m39.log`. Before the last fixes, on d5cd6cc, the same story passed (121.1 min: 10 live
  battles, 5 agreed and 5 explained by a leave, crash or outage, 0 failed; 2 fought the old way; 69
  orders, 5 handovers, 4 helps sent and 2 booked; 3 wars declared and opened, 4 treaties, a conquest,
  2 vassal dues; 8 drops, 8 outages, 9 reloads, 9 leaves, 8 crashes; the room 173 rows and 139
  requests, 86 and 69 an hour, within the free plan). Virtual soaks (`--virtual`, the same story on
  a clock the script moves) on the final code pass on seeds m39final, s6 and s4: 10 live battles each,
  0 failed; 7 records stood in for a battle a city still hosted and all 7 finished it rather than
  re-running it. The virtual runs found the three faults the real ones missed (In progress).
- **Balance**: peace identical to `main` line for line (careful 67,373 residents, $1,838,985, 73 %
  at year 20; greedy 420; neglectful 354); with rivals at Normal identical to M38's row (65,786,
  $1,707,414, 70 %, 30 raids). M39 adds nothing a city without friends runs.
- **Bench** (`bench.ts 6 --big`, the 110,174-resident city, two pairs with `main` back to back): sim
  totals 5,366 and 5,195 ms against 5,460 and 5,641; months 4–6 tick avg 0.79–1.05 ms on the branch,
  0.78–1.21 on `main`; p99 7–10 ms on both: no cost from M39.
- **Battles**: a live battle is a hosted battle with orders, so its tick cost is M37's (a raid on the
  100k city 0.16 ms a tick of battle on average); the room's pacing adds no work to the sim.
- **Network** (`netbudget.ts`, four players): 184 messages a minute from the host, 63–64 from guests,
  1.1 % of the free plan's requests for an hour a day, as M38. A live battle adds at most two `bstep`
  a second from each combatant and a `ballow` when the frontier moves; the soak's two hours of war in
  four cities cost the room 908 GB-s, inside the free plan projected to a day.
- **Tests**: the unit suite, 1,427 tests in 155 files, passes on the final code (1,058 in 130 at
  M38). E2e on the wrap-up tip, one at a time: every war spec, M34–M39 (14 specs), passes;
  `m39-friends` (two players through the real UI: a war declared from the Diplomacy tab, a live
  battle with both commanding, peace one offers and the other accepts) 693 s; `m39-battlemap` failed
  once on a timing flake (fixed: it waits for the map to show what a click needs) and passed. On the
  final code the four live-battle specs again pass (`m39-friends` 790 s, `m39-history` 144 s,
  `m39-battlemap` 236 s, `m39-help` 313 s). Screenshots reviewed.
- **Cross-browser**: `xbrowser.yml` (Chromium, WebKit, real Firefox) green on every push, the final
  code included, with the determinism script's `live` (a version-4 battle with orders from both
  sides, a handover and a helper) and `friends` sections; Chromium locally too.
- **Goldens**: the peace golden, the M36 golden and the v2 battle replays never moved; no save
  version change (v31: every M39 field is optional).

## Performance (M38)
- **Balance** with rivals (`npx tsx scripts/balance.ts 20 careful --rivals --difficulty …`, the
  mayor at war; `docs/plans/M38-balance.md`): Easy 83,179 residents, $1.30M, 75 % at year 20 (16
  raids, 2 buildings lost); Normal 65,786, $1.71M, 70 % (30 raids); Hard held back three years by
  the raids (8,647 residents at year 6 against 28,229 with rivals off), never bankrupt, 75,239,
  $1.64M, 65 % (35 raids, a dip to 55 % in year 13). The military takes 2.2 / 3.3 / 4.1 % of
  spending; stakes worth $2.39M by year 20, paying $336k a year. No neighbour declared war on the
  careful mayor in any run (peak weariness 0.02), so weariness and treaties show in the tests only.
  Peace (`balance.ts 20 careful`, rivals off): identical to the step 8 tip, line for line.
- **Bench** (`npx tsx scripts/bench.ts 6 --big`, the same 110,174-resident city): against the M37
  tip back to back, whole runs 7.9 / 8.2 s against 8.1 / 8.4 s (no cost from M38: a peaceful city
  reads two properties for it); against `main` three pairs 8.2–9.0 s against 7.2–8.7 s, months 4–6
  tick avg 1.3–1.7 ms on both, within this VM's spread between runs (`main` alone 7.2–8.7 s): **an
  A/B on the Mac** would settle it.
- **Network** (`netbudget.ts`, four players): unchanged, 185 messages a minute from the host and 64
  from guests, 1.1 % of the free plan's requests for an hour a day. M38 sends nothing between
  friends beyond its commands.
- **Tests**: the unit suite, 1,058 tests in 130 files, passes (M38's war economy 29, arms trade 17,
  sanctions 15, weariness 14, offers 24, difficulty 9, the mayor at war 12, save v31). E2e: M34–M38's
  single-player war specs (10 tests, 34 min) pass, `m38-economy` included (stakes, an ally's loan,
  an offer taken, munitions and a unit sold, a war freezing a stake, weariness, a sanction;
  screenshots reviewed). Two players: `m37-friends` passed (12.4 min) on its second run; on the
  first, every check passed up to Sam's warning, then a screenshot of Sam's page timed out at 60 s
  (two SwiftShader pages on this VM).
- **Cross-browser**: `xbrowser.yml` on PR #23 (Chromium, WebKit, real Firefox) green on every M38
  push, with the determinism script's M38 section (every new command, the offer cheat). Found while
  mapping M39: the browsers ran the diplomacy (M36), research (M37) and war economy (M38) sections
  but the spec never compared their hashes with Node's (only the commands used, the war town and the
  battles); it does now (`e2e-xb/determinism.spec.ts`), green in Chromium here, WebKit and Firefox
  on GitHub.
- **Goldens**: the peace golden and the v2 battle replays never moved; the M36 golden was rewritten
  twice (weariness, then offers; DECISIONS "M38").

## Performance (M37)
- **Balance** (`npx tsx scripts/balance.ts 20`, this branch and `main` 6883790 back to back):
  careful, greedy and neglectful byte for byte the same CSVs (year 20: careful 67,373 residents,
  73 %; greedy 420; neglectful 354). Peaceful cities run none of M37.
- **Bench** (`npx tsx scripts/bench.ts 6 --big`, three pairs with `main` back to back): the same
  city (110,174 residents, 2,158 buildings at month 6); whole runs 5.3–6.0 s on the branch and
  5.3–5.7 s on `main`, months 4–6 tick avg 0.89–1.18 ms on both, p99 7–11 ms: no difference
  beyond this VM's noise.
- **Battles on the 100k city** (`battlebench.ts bench-results/city.gz`): a plain 24-unit raid's day
  avg 3.3 ms a tick, p99 23 ms, of which the battle avg 0.16 ms (worst 4.2); the whole battle at
  once 53 ms. Superweapon raids: the robot's battle avg 0.41 ms (worst 3.2), the fortress's 0.32
  (3.4), the whale's 0.53 (3.2); each fought whole in 5–17 ms. The heaviest (`--guards --dome
  --super robot`: four interceptors, two shield generators, a charged dome, 356 structures) avg
  0.28 ms, worst 3.2 ms, whole 22 ms. A battle's message to a friend 10.4–11.6 KB, one part.
- **Frame budget in the heaviest battle** (`framebench.mjs bench-results/war.gz --vm --views
  battle`, the battle watched at 1×; SwiftShader, so only draw calls and triangles count): the
  robot's raid under the dome Low 70 calls 0.70M triangles, Medium 118 / 1.09M, High 125 /
  1.24M; 24 of the heaviest units (`--battle max`) Low 69 / 0.71M, Medium 115 / 1.10M, High 125
  / 1.25M; the dome adds 0–3 calls. Below the city view at every quality (High 246 calls, 2.9M
  triangles), so within the phase-3 frame budget. Real frame times: **to check on the Mac**.
- **Network** (`netbudget.ts`, four players): 185 messages a minute sent by the host, 64 by
  guests; an hour of it a day is 1.1 % of the free plan's requests, 3.5 % of its duration and 0.2 %
  of its rows. Friends' operations are a few small messages each.
- **Tests**: the unit suite, 934 tests in 122 files (917 unit, 17 live), passes; after the last
  fixes the war, battle, lockstep and relay suites again (311 tests in 35 files). E2e: M34–M37's
  war specs (10 tests, 31 min) and `m35-friends` (22.7 min) pass, screenshots reviewed; the
  superweapon scene's eleven shots reviewed (`docs/screenshots/m37-scene-*.png`).
- **Cross-browser**: `xbrowser.yml` on PR #23 (Chromium, WebKit, real Firefox) green on every push,
  with the determinism script's M37 sections (research, trials, superweapons, spies, the friends'
  page-only commands).

## Performance (M36)
- **Balance** (`npx tsx scripts/balance.ts 20` on `main` and this branch back to back): careful, greedy
  and neglectful line for line the same as `main` (only the run times differ).
- **Cross-browser**: `xbrowser.yml` (Chromium, WebKit, real Firefox) green on 5152368 and after,
  with the determinism script's new diplomacy section (every diplomacy command: a proposal taken
  back, neutrality on and off, a declared war, a treaty with tribute and an occupied district, a
  pact broken, a district bought back).
- **E2e** (after the reviews' fixes): `e2e/m36-diplomacy.spec.ts` (3.1 min: proposals, a declared war,
  a treaty with tribute, neutrality, a fall and play on as a vassal), `m35-battle` (2, 4.1 min) and
  `m35-friends` (two players, 20.9 min) pass; screenshots reviewed.
- **Unit**: 817 tests in 110 files pass (`tests/war/diplomacy.test.ts` 32, the relay's free-plan
  tests 32 with the room answering every battle).
- **Bench** (`npx tsx scripts/bench.ts 6 --big`, this VM): the same city as M35 (110,174 residents,
  2,158 buildings at month 6); tick avg months 4–6 0.87 / 0.87 / 0.80 ms, p99 7–8 ms, worst 56 ms
  (month 1's first ticks). Peaceful cities run no diplomacy.
- **Balance** rerun after the reviews: still line for line the same as `main`.
- **Cross-browser**: green again on 367687c and 21ee89a, with `battleSettling` in the script.

## Performance (M35)
- **Balance** (`npx tsx scripts/balance.ts 20`, branch and `main` back to back): careful, greedy and
  neglectful line for line the same as `main` (only the run times differ), with raids decided by
  neighbours, retaliation and friends' battles in.
- **Bench** (`npx tsx scripts/bench.ts 6 --big`, this VM): the same city as M34 (110,174 residents,
  2,158 buildings at month 6); tick avg months 4–6 1.27 / 1.23 / 1.02 ms, p99 9–12 ms, worst 61 ms
  (month 1's cold start). Peace runs no battle code.
- **A raid on the 100k city** (`npx tsx scripts/dev/battlebench.ts bench-results/city.gz`: war on,
  an HQ, barracks, depot, three bunkers and two anti-air guns, six units): its first day after
  loading (cold caches) avg 4.1 ms a tick, p99 29 ms; the day of a 24-unit raid on its military
  (286 structures, 743 ticks) avg 4.3 ms, p99 30 ms, of which the battle itself avg 0.28 ms, worst
  4.6 ms; the whole battle at once (a raid taken while away) 103 ms; the battle's message to a
  friend 10.4 KB (one part).
- **Cross-browser**: `xbrowser.yml` on PR #23 (Chromium, WebKit and real Firefox) green on every
  push through 924a3a3, with the expedition into a mayor-grown town and the raid in the war town.
- **Tests**: the unit suite, 764 tests in 106 files, passes.
- **E2e**: `e2e/m35-battle.spec.ts` 2 passed (a force sent from the war room, watched and repaired;
  a neighbour's raid with its countdown, fought and repaired); `e2e/m35-friends.spec.ts` 1 passed
  (26 min: two players, a raid on an absent friend, its report on both sides, the replay with the
  same damage, back in the region). Run it alone: beside other work, its pages in SwiftShader miss
  their waits.
- **Network**: a battle between friends is one 10 KB message to the room, kept as one row until
  seen; `forceOut` and `battleKept` are a few bytes. Within the free plan (a city may send a battle
  every five minutes after three).

## Performance (M34)
- **Balance** (`npx tsx scripts/balance.ts 20`): careful, greedy and neglectful are line for line the
  same as `main` (only the timings differ), with M34 and M35's work so far, and again after the
  balance mayor moved into the sim with `DMath.hypot`.
- **Bench** (`npx tsx scripts/bench.ts 6 --big`, this VM, branch then `main` back to back): the same
  city (110,174 residents, 2,158 buildings at month 6); tick avg month 4–6 1.34 / 1.09 / 1.17 ms
  against `main`'s 1.50 / 1.34 / 1.31, p99 10–12 against 13–15, worst 73 against 75 ms (month 1's
  cold start). A city without war runs no war code.
- **Cross-browser** (`XB_FIREFOX=0 npx playwright test -c playwright.xb.config.ts --project
  chromium`): 24 months of the scripted town, the 12-month war town, an expedition into a grown town
  and a raid, all matching Node (15.4 s); WebKit and Firefox run on the pull request (`xbrowser.yml`).
- **Tests**: the unit suite, 737 tests in 101 files, passes; `e2e/m34-forces.spec.ts` 3 passed (9.9 min).
- **Network budget**: M34 adds the `rrules` message only (once, when a host changes the rules).

## Models (phase 3)
318 files in `assets/models/`: the first batch (136: every zoned type, `R103-2`, 8 annexes, 46 civic
buildings), the second (`docs/models/PROMPTS-2.md`: 40 designs sized for the lots buildings stand
on, and a remade `C213`), the third (`PROMPTS-3.md`: 19, skyline towers and a headquarters for
24 × 24 m lots), the fourth (`PROMPTS-4.md`, model spec v5: 102 of its 121 prompts, seven fixed by
the owner's Claude to pass the check, and two extra designs, `C021-3` and `I121-3`) and the fifth
(`PROMPTS-5.md`, model spec v6: its 38 prompts, the 19 of batch 4 not made then and 19 remakes that
replace their first versions, plus `I223-3` with its smoke stack taken off and its walls made white).
Batches 1–4 were made in Claude Design; batch 5 was built by Claude in a cloud session with three.js
and GLTFExporter and checked with the game's own check. `npm run models:check` passes all 318.
Converted: 359k triangles in the files, 326k drawn near, 240k far, 154k in the skyline (320k, 293k,
212k and 136k before batch 5); the models file is 6.0 MB raw and 514 KB gzipped as Pages serves it
(443 KB before batch 5), fetched at start.

| File | Status |
|---|---|
| `R103.glb` (the tenement) | passes as a row model (8 × 16 m, three abreast on its 24 m lot, two on a 16 m lot), with notes: 16 m deep on a 24 m lot, and trim, steps and the awning overhang its footprint by up to 1.5 m |
| `library.glb`, `primary.glb`, `university.glb` | failed as first delivered (a gable or wall slid 4–9 m off its building: "a wall hangs in the air", and the library was 24 m wide on its 20 m site); the owner's fixed files pass |
| 13 of batch 2: `C103-2`, `C113-2`, `C213-2`, `I003-2`, `I013-2`, `I013-3`, `I103-2`, `I113-2`, `I213-2`, `R202-2`, `R203-2`, `R212-2`, `R213-2` | skipped under the first rules (a zoned model had to be its type's lot, or a half or a third of its width); pass since a zoned model may be any whole number of cells up to its type's lot (DECISIONS, "Model batch 2") |
| `I101-2`, `I111-2` | failed as "the front faces along X": the canopy over the loading docks down their side counted as an entrance; pass since a canopy over garage doors counts as a dock |
| all 41 batch-2 files | pass with a note: their lawns lie at 1 cm and paths at 4 cm, under and level with the game's 4 cm lot base; the game lifts a model's ground to 5 cm |
| `C213.glb` (remade) | lights window by window (285 runs of 5.6–6.3 m; each is now lit as two, below) |
| all 19 batch-3 files | pass as delivered: no check needed changing, every lawn lies 5 cm up or more, and none fails on facing |
| `I113-5`, `I203-3`, `I213-4` (batch 4) | failed because of the check, not the models: the conveyor's second leg and the open shed's corner columns stood between the points the check sampled under a wall ("a wall hangs in the air"), and the business units facing each other across a lane counted as a front along X; pass since anything under a wall holds it however thin, and doors that face each other cancel out (DECISIONS, "Model batch 4") |
| the other 101 batch-4 files | pass as delivered, with notes: `C202-4`, `C203-4`, `C212-3`, `C212-4`, `I112-4`, `R122-3`, `R202-4`, `R212-4`, `R222-2`, `R223-4` have the inside of their parapet ring wound inside out (12–24 faces; the game turns them round, DECISIONS "Model batch 4"); `I022-2` had no glass and `I023-3`, `I023-4`, `I123-4`, `I222-2`, `I223-3`, `I223-4` smoke stacks (batch 5 replaced or fixed all seven) |
| all 39 batch-5 files | pass as delivered; the only notes are lots deeper than the model (the game leaves a yard behind): no faces inside out, no lawn under the lot base, no smoke stack on high-tech, and no glass outside a window or band |
| the other first-batch files | pass with no notes |

**Long windows light in runs** (DECISIONS, "Model batch 3"): the conversion cuts every window or band
longer than 4.5 m into runs of about 3.5 m, each lit on its own, with a 0.4 m strip of unlit glass
between two (near and far; in the skyline, where the strip is a pixel or less, the runs meet).
`npx tsx scripts/dev/windowruns.ts` lists what is still long.

Which way they face (`npx tsx scripts/dev/modelturn.ts`): none fails as delivered; turned half round
292 of 310 are caught, a quarter round 285 (272 and 265 of 291 before batch 5). The rest are
symmetrical or have entrances on more than one side (half round: `C212-4`, `C213`, `C213-2`, `I003-3`,
`I102-3`, `I103`, `I103-5`, `I113`, `R001-3`, `R003`, `R013`, `R023`, `R103-2`, `R113`, `R123`,
`grandarch`, the parks; a quarter round 25, listed in `bench-results/batch5/modelturn.log`, of them
batch 5's `I023-2` and `I023-4`).

**Who wears them** (`node scripts/dev/modelcensus.mjs <saves …>`; logs in `bench-results/batch5/`).
The three test cities grow no rich shops or offices and next to no high-tech industry, so batch 5 adds
a fourth: the careful balance mayor's city after 20 years (`balance.ts 20 careful --save dir`, 71,565
residents, with a university and a research park; the run is deterministic, so the save isn't kept):

| City | Buildings | First batch only | After batch 2 | After batch 3 | After batch 4 | After batch 5 |
|---|---|---|---|---|---|---|
| Bench city (110k) | 2,158 | 359 (17 %) | 1,618 (75 %) | 2,035 (94 %) | 2,158 (100 %) | 2,158 (100 %) |
| Menu demo town | 1,001 | 252 (25 %) | 914 (91 %) | 980 (98 %) | 1,001 (100 %) | 1,001 (100 %) |
| `Saves/Ashton.citybloom` | 192 | 3 (2 %) | 184 (96 %) | 188 (98 %) | 192 (100 %) | 192 (100 %) |
| Careful mayor, year 20 | 1,817 | | | | 1,811 (99.7 %) | 1,817 (100 %) |

133 buildings across the four cities wear a batch-5 design. In the three test cities they are the
remakes for ordinary cities, on the same buildings as before (a remake keeps its name): `I113-3` 32,
`I213-3` 16, `I103-3` 9, `C103-3` 7, `I203-3` 1. The year-20 city adds `I113-3` 45, `I213-3` 7, `C103-3` 6,
`C101-2` 1 and its high-tech industry: `I023-3` 4, `I223-2` 2, `I123-2`, `I123-3`, `I223-4` 1 each; before
the batch its two `I123` complexes on 16 × 24 m lots had no design and its four `I023` plants took
turns with the generator. Triangles drawn near: bench city 2.32M → 2.34M, demo town 0.69M → 0.72M,
year-20 city 1.55M → 1.60M.

**Every lot has two designs** (`npx tsx scripts/dev/modelcoverage.ts`, new): following growth's
rules (founded on the level-1 shape; each upgrade takes the next shape, deepens the lot or rebuilds
on it), the 81 zoned types can stand on 174 type-and-lot pairs. Before batch 5, 3 had no design
(`C022@8×8`, `I123@16×24`, `I123@16×32`) and 20 had one, which took turns with the generator (rich
shopfronts, market halls, offices, department stores, towers and headquarters, and high-tech
warehouses, plants, assembly works, complexes, big factories, processing works and parks); now all
174 have two or more, as PROMPTS-5 meant. Every lot the four cities' 5,168 buildings stand on (99
type-and-lot pairs) is on the list.

Batch 4 had put 770 buildings in the three test cities into its designs, most of them third and fourth
designs for the commonest homes and industry (`R013-4` 155, `R113-4` 133, `R001-3` 68, `R003-4` 66).

**What is still generated, and why**: nothing, in any city. Every type and lot a building can stand
on has two designs or more, so every look is hand-made; a generated look would stand only where a
model failed the check (the build leaves it out) or the models file missed `loadModels`' deadline on
a very slow line (below, "Start-up").

**Models that rarely or never appear, and why** (across the three test cities: 161 of 264 zoned
designs worn by three buildings or fewer, 61 of them batch 4's and 35 batch 5's; with the year-20
city, 145):
- Types that don't grow in these cities: no rich homes, shops or offices, and high-tech industry only
  in the year-20 city (9 buildings). 28 of batch 5's designs appear in none of the four (every rich
  shop, office, department store and tower, and `I021-2`, `I022-2`, `-3`, `I023-2`, `-4`, `I121-2`, `-3`,
  `I122-2`, `-3`, `-4`, `I123-4`, `-5`, `I221-2`, `I222-2`, `-3`), as do 23 of batch 4's (`R021-2` …
  `R222-4`, `C121-2` … `C223-4`, `I002-2`, `-3`, `I202-2`, `-3`) and its extra `C021-3`: none of the four
  grows `I002`, `I022` or `I202`. `I023-2` and `I223-3`
  fit lots that buildings in the year-20 city stand on, but its four `I023` plants and two `I223`
  parks there happen to wear the other design.
- Designs for lots these cities' buildings don't stand on: `C113-4` and `C103-4` (24 × 24 m
  department stores; the 100 in the test cities stand on 16 × 16 m), `I013-4` and `I003-4` (24 × 24 m
  plants; the 90 stand on 16 × 16), `I103-4`, `I103-5` (complexes, 24 × 24), `I112-4`, `I203-4`, `I102-4`,
  `C202-4`, `R223-4`, `R223-5`; and batch 5's `I023-4`, `I123-4`, `I123-5` (24 × 24 m; the year-20
  city's high-tech plants and complexes stand on 16 m lots).
- Designs that take turns on lots few buildings stand on: `R203-5` (3 of 62 skyline residences: most
  stand on 16 m lots), `I113-4`, `I113-5` (2 and none of 60 complexes: four stand on a lot they fit),
  `I213-4` (3 of the 7 parks on 32 × 32 m lots), `C203-2` … `-5` (1–4 each of 9 headquarters), `C211-2`,
  `C212-3`, `R202-4`, `R102-3`; and batch 5's `I203-3` (1 of 4 heavy-industry parks), `C101-2` (1 of 2
  shopping rows in the year-20 city).

**Notes on the models for the owner.** From reviewing every batch-5 design in the game by day, from
behind and at night (`docs/screenshots/batch5-industry.jpg`, `batch5-shops.jpg`, `batch5-night.jpg`,
`batch5-remakes.jpg` with every remake's row before and after, and `batch5-incity.jpg`, the year-20
city's high-tech parks by day and at night; seven reviewers, each note checked
by a second look that tried to refute it, then a look across all of them for what is systematic;
`bench-results/batch5/review/`): all 39 read as their prompts ask and differ from the designs they
share lots with; none is the wrong building and none is worth a remake. The 19 remakes fix what
their prompts said went wrong (`C103-3` partly, below), so the remake lists of the batch-3 and batch-4
reviews are done: `I022-2`, `I023-3`, `I222-2`, `I023-4`, `I021-2`, `I121-3`, `I122-2`, `I123-4`, `I223-4`,
`I203-3`, `I213-3`, `C021-2`, `C023-2`, `C123-2`, `C123-4` (batch 4) and `C101-2`, `C103-3`, `I113-3`,
`I103-3` (batch 3); and `I223-3` has lost its smoke stack.

Fixed in the files after the review (branch `models-5-fixes`; 16 files, all still pass the check):
- `C101-2` and `C103-3` were brick under a light-grey roof the game keeps, so every copy looked the
  same apart from its signs. Both roofs are slate now, which the game repaints per copy; `C101-2`'s
  balcony parapets and `C103-3`'s chequer (brick and a pastel, the pastel from the home walls) vary
  per copy too.
- The other four commercial designs that kept a grey roof (`C022-2`, `C023-2`, `C122-3`, `C223-3`)
  have slate roofs as well, so no commercial design keeps one roof colour on every copy.
- `I213-3`'s halls were 9–12 m where the prompt asks for 23, and its 21 m top was two slim 20 m tanks
  that read as chimneys. Its main hall is a 21 m high bay now (the U's other halls 10.5 and 13.3 m),
  and the tanks are fat and domed (4 m across, 14.6 m).
- `I223-3` (batch 4's design, touched up in batch 5): its two courtyard tree_spots stood 1 m from the
  walls, under the skybridge; they stand at the courtyard's street side now.

Smaller notes:
- High-tech fronts that lean towards offices or labs, with the industry behind: `I122-2`, `I122-3` (a
  flush 4 × 3 grid of dark glass), `I123-2`, `I123-4`, `I222-3`, `I223-3`, `I223-4` (a campus, as its
  prompt asks), and the manufacturing `I113-3` (two rows of three identical window runs, and amber
  doors under a canopy that look like shopfronts). Tanks, dishes, roof units, solar panels or a hall
  keep each of them industrial; `I121-3`, `I122-4`, `I123-3`, `I123-5`, `I221-2`, `I222-2` and `I223-2`
  read as industry from the street.
- Named features the street barely sees: `I022-3`'s loading bays (on a side wall; some copies show
  them), `I223-4`'s covered walkways (hidden between the pavilions), `I103-3`'s ore heap and conveyor
  (behind the hall; from the street the foundry reads by its furnace), `I221-2`'s glazed vault ends
  (they face the neighbours).
- Trees in front of entrances: the tree_spots of `I021-2`, `I022-2`, `I022-3` and `I023-2` stood in front
  of the glazed front or a door, so the season's tree hid part of it (fixed: moved to the lot's
  corners or out towards the street, and `I021-2`'s front one taken out; a rougher count adds `I122-2`,
  `I122-3`, `I122-4`, `I123-5`, `C222-3`, still as they were).
- Over the prompt's height by rooftop features the prompts ask for: `C123-4` 31 m (a 22 m store and
  its cupola), `C123-2` 25 m (the cafe pavilion), `C123-3` 24.5 m, `C103-3` 24.4 m (a lift housing),
  `C022-3` 6.7 m (its mansard).
- The rich towers `C222-3` and `C223-3` had their canopies in the awning material, so the game painted
  them purple, orange or red and they read as shop awnings (fixed: trim, like `C223-5`'s).
- Copies alike: `C123-3` has next to nothing the game repaints (white walls, no roof), so a street of
  it changes only its canopy and sign (`C122-3` was the same; its roof repaints now); high-tech accents and doors
  never repaint, so copies of one high-tech design differ only by mirroring and a shade of white.
- Thin, busy parts (fixed): `I222-3`'s purple louvres (0.26 m slats) broke up into dotted stripes at
  row distance, and are fewer and 0.44 m now; the roller-door slats of 0.1 m (`I021-2`, `I121-2`) are
  gone; `I113-3`'s 0.12 m mullions are one 0.26 m mullion and a 0.24 m transom per run.
- `I203-3`'s five-storey brick tower at the front corner echoes `I203-2`'s; its gantry, open shed and
  shredders tell them apart.

**Batch 5 against the Claude Design batches** (the look across all the reviews, checked against the
pictures and against `npx tsx scripts/dev/batchstats.ts`, new; `bench-results/batch5/batchstats.log`):
- It reads as its prompts: 39 of 39, against 88 of 104 in batch 4, with every named feature there and
  nearly always seen from the street. Part of that is the brief (spec v6 and the remake prompts carry
  batch 4's lessons), part that its builder ran the game's check as it went; the reviewers are the
  same family of model as the builder.
- Night: no glass outside a window or band, so nothing lights as one bar (six of batch 4's designs
  still do: `C113-4`, `C121-2`, `C223-4`, `I013-4`, `I112-3`, `I112-4`; and 15 of the first batch's); roof
  glass in 2–4 m runs; solar panels named, so they stay dark. Its high-tech lights more of its front
  (13 % of the facade, against 5 % for the first batch's high-tech); its towers less than their
  Claude Design siblings (13–17 % against 21–31 %), as spec v6 asks for solid walls with windows;
  both read well.
- Backs: a door or window on every side of every design; by a part check, 19 of batch 4's 58
  industrial and commercial designs have a bare back wall.
- Spec v6's rules hold: heights near the prompts (6 of 38 more than 2 m over, all from rooftop
  features, against 53 of 88 in batch 4), trees 3 m from walls except the few in front of entrances,
  no chimneys on high-tech, green roofs in grass, and white high-tech walls that take the rich whites
  instead of industry's beiges (the before pictures show batch 4's high-tech repainted beige under
  terracotta roofs).
- More varied high-tech (vaults, sawtooth, domes, drums, courtyards, a different accent per design,
  where the first batch's nine share a dish, solar panels and one cyan), and designed rooftops on the
  rich shops and offices (pavilions, a cupola, terraces, roof gardens), where the Claude Design ones
  show slabs with air units: it matters from the game's high camera.
- Repainting was weaker: 24 of 38 kept a colour on every copy, every one a light-grey flat roof (0 of
  102 in batches 3 and 4). On high-tech that is what spec v6 asks for and it reads well (the first
  batch's nine high-tech designs keep the same grey); on the six commercial designs it cost variety,
  so their roofs are slate now (above): 18 of 38 keep one, all high-tech apart from `I213-3`'s office.
- Finer detail than the spec's 0.3 m: 16 of 38 have bars under 0.2 m (mullions, seams, bay lines,
  slats; none in batches 1, 3 and 4), so they look a little busier and less toy-like than their
  Claude Design neighbours up close. Their far
  versions keep 81 % of the near triangles (77 % in batch 4), the fine bars included; the skyline
  versions drop the bars, so nothing that thin is drawn at whole-city distance. The skyline drops roof
  solar panels too (as for every batch), so from the whole-city view high-tech roofs read as plain
  light grey (`bench-results/batch5/sheets/lod.jpg`: near, far and skyline side by side).
- Costlier: 73 % of the triangle budget on average against 53 % in batch 4, about a third more
  triangles near and half again far per building (the ordinary-industry remakes are 3–3.7 times their
  Claude Design lot-mates), and 3.5 KB a design in the models file against 2.6. In a city it is small
  (1–3 % more triangles drawn, no change in frame times); the models file grew 16 % ("Start-up").
- The same: the palette and the chunky board-game style (no visible break beside Claude Design
  neighbours), and high-tech that leans office-like from the street (batch 4's did too).

From batch 4 (still open; its remake list is done):
- Departures from the prompt that look good, so keep: `C223-4` is a round tower under a glass dome
  (not a rectangular one with stacked boxes), `C222-4` two slabs of 58 and 48 m (not a slot of
  terraces), `C221-2` and `C222-2` have flat tops (no stepped crown or roof garden), `C121-2` a flat
  roof (no mansard), `C223-2` no sign panel, `I223-3` a U (not a ring).
- `C121-2`'s roof light glows at night as one bar (the other designs noted for it were remade).
- tree_spots 0–1.5 m from the back wall, so the trees stand in the wall: `C122-2`, `C121-2`; `C203-5`'s
  stands in front of its door.
- Roof gardens in the roof material take the roof's colour and read as plain roofs: `R221-2`,
  `R222-2`, `R223-4`, `C202-4` (a garden in `grass` stays green).
- The same on every copy (not a repainted role): `C103-4`'s strong blue bands, `C202-4`'s second sign.
- Bare backs at street level: `I002-3`, `I011-3`, `I102-2`, `I102-3`, `I111-3`, `I203-2`, `C113-4`,
  `C202-2`, `C212-2`, `C212-3`, and `I213-4`'s end wall facing the road.
- Sparse or tall against the prompt: `I103-5` (the sawmill covers about 30 % of its lot), `I102-4`,
  `I113-5`; `I003-4` is 24 m tall (11 asked), `I012-3` 10.8 m (7).
- `C213-4`: window frames 3 cm off the brick wall shimmer as white speckles at a distance.
- `C021-3` (the extra design): its shop glass is small and 1.6 m back behind the arcade, so it reads
  as a loggia more than a shop.
- `R122-3` and nine others had the inside of a parapet ring wound inside out; the game turns those
  faces round (DECISIONS, "Model batch 4"; `docs/screenshots/batch4-parapet.jpg`).

From batch 3 (still open; its remake list is done): smaller notes on `R213-3`, `R213-4`, `R213-5`,
`R203-3`, `C213-3`, `R212-3`, `R112-3`, `C113-3`, `I201-2`, and a bare back on `C003-3` (in git,
`PROGRESS.md` at 3fdc560).

From batch 2 (still open; the window bands of `R201-2`, `R213-2` and `C213-2` are now lit in runs by
the game):
- Sawtooth roofs (`I013-2`, `I013-3`, `I011-2`, `I003-2`, `I101-2`, `I111-2`, `I103-2`, `I113-2`):
  hairline gaps between the glazing and the roof planes show the grass through.
- Wealth levels alike: `R102-2` is nearly `R112-2`, and the low-wealth villas and family houses
  (`R003-2`, `R003-3`, `R002-2`) nearly the medium-wealth ones; `R213-2` and `R203-2` are both navy
  glass towers.
- `R113-2`: a dark strip with slit windows at each side of its front shows between copies standing
  side by side (a party wall would be plain).
- `C213-2`: the "two-storey glass lobby" is a solid wall with a door; its sign panel reads as one
  more window. `C013-2`, `C013-3`: the sign is a blank cream plaque close to the wall's colour.
- `I003-2`, `I001-2`: brown roller doors on brick barely show. `I213-2` looks slight beside its
  neighbours, much of its lot bare paving.
- `R101-2` reads as two and a half storeys (three asked); `R013-2`, `R003-2`: from behind the dormer
  roof pokes above the ridge; `R001-2`: its side hedges run the whole lot as thin tall walls.
- `C113-2`, `C103-2`: their grey roofs and navy signs are too far from the game's palettes to be
  repainted, so every copy keeps them.

From the first batch (still open): `firestation`: a thin strip of roof along the ridge sits a little
proud of the roof. `skyneedle`: benches stand inside the planters at its foot. `nuclear`: the cooling
towers' bases run into the boundary wall. `recycling`: the shed roofs' end caps are in the roof
material, so they repaint with the roof. `C223`: the lobby glass lies in the plane of the wall (it can
shimmer at a distance). `university`: the back walls of the wings have no windows. Several civic
sites leave no clear back corner, so an add-on annex stands at the nearest clear spot, shrunk (the
clinic's and the police station's most). `tree_spot`s within a metre or two of a wall put a tree's
crown into the wall (a few homes, and two at the back of the remade `C213`).

## Known issues
- **Two 3D pages in software on the Mac** starve each other: in Playwright's software renderer a second page can go
  unanswered for half a minute while the first draws, so f2-trystero, m30-rooms p2p and m43-phone's peer-to-peer
  match can time out there with the joining page never in the room. It is not macOS keeping WebRTC off the network,
  as this list said until December 2026: a bare channel between two headless pages opens in under half a second, and
  all three pass on the Mac's GPU (`playwright.gpu.config.ts`). The real test is still two machines ("To check on
  the Mac", "To try with a mate").
- **m44-challenge's first test on the Mac in software** (phase 6 end, and on the build before it): the menu's challenge
  line wasn't filled in time. The menu asked the board once, for 8 s, and a page still busy with its first frames gave
  up for good; it now asks again (December 2026). The spec passes on the graphics chip; not run again in software here.
- The atom bomb (M40): a computer neighbour races only on Hard after year 20, and only once its weapons
  are at their top tier, which happens only after the city researches its own; computer neighbours
  have no weather, so for them the nuclear winter is a drag on growth; the region keeps 16 marks of the
  bomb, so a long-lived region can lose its oldest landings and stops from the record (not the
  firings); a firing city that crashes in the moment between the room keeping its strike and its save
  loses the firing on its side (the room still counts it); the protest and prices are measured on test
  towns, not a played-out city.
- War with friends (M39): an ally's force in a live battle fights on the battle's own judgement (its
  owner watches but does not command it); replays are the room's last 20 battles rather than the
  plan's 7 days; co-op roles are tested at command level, not through the room panel's checkboxes;
  the three war scenarios are played by scripted moves in tests, not clicked through; a record that
  cannot finish a battle the city still hosts (a different picture, or orders at steps already
  played) still stands in for it and fights it whole, as before, logged with its reason (no soak has
  met one since the fix).
- A player joining a city that's running catches up while the room holds the city for them, up to
  30 s (M49); a joiner slower than that (a tab put away, a very old phone) is then left to catch up as
  before. m30-rooms now passes on this VM. The pacer's snapshot is still gzipped on the main thread
  (the 8 s fallback to the stored one remains for a pacer too busy to answer).
- fix-layout's P13 (hovering every tooltip, 180 s) and P14 (data-map clicks with 5 s limits) time out
  on this VM: a hover or click takes 3–5 s on the software renderer, the same on the M42 build. Run
  them on the Mac.
- Photo mode's depth of field is a screen-space gather: fine for stills, but thin bright things right against a blurred background can show a faint halo, and saving at 2× takes up to a minute on this VM's software renderer (a fraction of a second on a GPU).
- The follow camera loses a car when it parks (the panel says so); buses loop for good.
- Homes without power or water still empty after about two days; the balance runs show a careful player never hits this, so no grace period was added.
- Visible cars and walkers follow trip samples from the last assignment round, so for up to two game hours after a road closes some still drive along it; commuters, services and utilities reroute at once.
- Buildings along a road closed for repairs lose power and water until it reopens (lines run under the roads); with 6–24 h repairs this rarely empties them, but a big quake still costs a town a lot.
- Visible cars queue and wait at junctions (M19) but don't change lanes, and a car can still sit briefly on top of one in the next road's lane for one step when both move at once; roundabout rings have one lane.
- Bus riders' door-to-door time includes walking and waiting, so a bus line mainly helps by taking cars off jammed roads (≈10–20 % less traffic in the test town), not by being faster than driving.
- Towns without services stagnate and slowly lose residents (the neglectful balance run); that's intended, but it could be clearer to a new player why.
- Commercial demand runs negative once a town has zoned a strip of shops in every district (shoppers vs. shops); the careful balance mayor now zones shops only while they're wanted. Big cities run short of jobs rather than homes: industry demand stays high once the map is full.
- Visitors drive from where they arrive to the landmarks and hotels (M23); with no sight in town they're counted but stay put. Ships sail a straight line from the berth out to sea, so on a very irregular coast one could cross a headland.
- The finale playthrough's town is a feature tour, not a growth run: it stays around 550 residents at 71 % approval after seven months on relaxed (the M12 playthrough is the one that grows a first city through its first two years). District policies unlock at 800 residents, so its district has none yet and says so.
- The M24 full e2e run: 32 of 33 passed; the button-label audit caught the Advisors button mid-transition (its text turns white at once while its background fades in over a moment) and now waits for transitions before judging; it also covers the map editor now. Rerun: passes.
- The M23 full e2e run had two old specs fail on view-dependent details (M14 clicked a warehouse that M23's regional commuters grew in front of the police station at a low camera angle; M16 hovered the history chart before its panel settled). Both now click and hover robustly and pass.
- The scenario tests run the scripted mayor for up to two game years each and the legacy-save tests play 50 saves for two years: `npm test` takes about 13 minutes on this VM (the files run four at a time).
- Scenario star thresholds were set against the scripted players (which earn one to three stars); real players may find some easy or hard, worth a look once people have played them.
- Late-game money (Phase 2 review): before the review the careful mayor's city piled up about $2M a year (from $1M to $25M between years 10 and 20), holding 6 % taxes because the launch complex's education bar was out of reach. With schools built by the seats needed, goals saved for, and big-city running costs past 30,000 residents, a built-out city at 6 % runs within about $40k a month of even and the treasury stays between $0.1M and $2M through year 20 on seeds `balance`, `s1` and `s2`; the tuning is from the balance mayor and wants a look once people have played big cities.
- Growth to 100k residents is exercised by the large-city benchmark (a sandbox grid); the scripted careful mayor fills the river map at about 67k (M17).
- Tree count is high in forests (~25k in-map); LOD switches to low-poly beyond 750 m.
- Cutting faces and embankments read softly: the terrain is 8 m height samples, so a 1:1 cut face shows as a brown bank over one cell rather than a crisp edge.
- Roads can't join a viaduct mid-span; the planner says to meet it where it's back on the ground. They can pass under one high enough (M19), and local roads crossing each other always meet at a junction (only the city and regional highways pass over).
- Undo history costs a snapshot per command (about 25 ms in a 12k town, ~55 ms at 112k, on the worker, so the UI doesn't stall); it isn't saved, so undo starts fresh after loading.
- Undo refuses (with a toast saying why) when the city has changed underneath: buildings grown on an unzoned strip, a road now carrying traffic incidents, and so on; the change stays and the history moves past it.
- Rail (M20): each connected stretch of track runs one train line in order of running time from its far end, so a branching network gets one line that may double back; trips use one line (no changing between buses, trams and trains). Trains run to their timetable (cars give way to them at crossings, not the other way round); trams keep their own place and wait for cars, so a tram line bunches up in heavy traffic. Walkers still cross a closed level crossing. A city with no regional rail link can lay one from the Transit menu (Phase 2 review).
- The benchmark grid still fails 5 avenue links whose junctions differ in height by more than 12 % of their length, and 26 bridges without land for ramps (81 failures before M13).

## Frame times (phase 3; MacBook Pro M5, Chrome, frame cap off)
`node scripts/dev/framebench.mjs bench-results/city.gz` on the ~110k bench city (`bench.ts 6 --big --save`), a
1512×781 window at 2× (High draws 3024×1562), every view at 3× speed; average / 95th-percentile
frame time in ms. `heavy` is SPEC-3's heaviest view: the whole city at night with a tornado on
screen. Runs vary by about ±15 %, so compare runs made back to back.

**Baseline, the start of phase 3** (commit 0631561; 289 draw calls / 2.68M triangles at the whole-city
view, 169 / 1.89M at city zoom, 100 / 1.05M at street level):

| | whole city | city | street | whole city, night | city, night | street, night | heavy |
|---|---|---|---|---|---|---|---|
| High | 10.1 / 30.0 | 6.9 / 16.0 | 4.5 / 8.5 | 10.3 / 28.0 | 6.9 / 14.1 | 4.5 / 8.5 | **23.1 / 192** |
| Medium | 6.9 / 19.5 | 4.4 / 8.8 | 2.4 / 4.2 | 6.5 / 12.9 | 4.3 / 8.6 | 2.4 / 4.3 | 16.5 / 99.9 |
| Low | 3.7 / 6.3 | 2.4 / 3.8 | 1.6 / 2.6 | 3.3 / 5.7 | 2.4 / 3.6 | 1.5 / 2.6 | 9.7 / 15.0 |

The whole-city view at High is 99 fps, as the owner measured (100–118 at 120 Hz). The heavy view was
well over SPEC-3's 12 ms before phase 3 changed anything: a tornado flattens trees, every change to
the tree grid rebuilt all sixteen tree regions, and each candidate tree asked `civicAt`, a scan of
every civic building (4.9 s of a 7 s profile).

**After the first two fixes** (tree regions rebuilt only where cells changed, once a frame, with
civic footprints in a spatial hash; instanced meshes upload only the instances in use, not their
whole buffers every frame):

| | whole city | city | street | whole city, night | city, night | street, night | heavy |
|---|---|---|---|---|---|---|---|
| High | 9.9 / 26.4 | 6.4 / 12.4 | 4.1 / 5.0 | 11.2 / 27.2 | 6.6 / 7.6 | 4.2 / 5.4 | **11.6 / 27.3** |
| Medium | 6.2 / 11.7 | 4.1 / 5.1 | 2.2 / 3.0 | 6.2 / 10.5 | 4.0 / 5.0 | 2.2 / 3.0 | 6.2 / 11.6 |
| Low | 2.9 / 4.7 | 2.0 / 3.7 | 1.4 / 2.7 | 2.9 / 4.2 | 2.0 / 3.7 | 1.4 / 2.7 | 2.9 / 4.8 |

The whole-city view at High is GPU-bound (about 2.3 ms per million triangles plus 3–4 ms of pixels at
2×): with the cap off the main thread runs ahead of the GPU and then waits inside whichever WebGL
call next needs it, now usually the upload of a rebuilt building chunk (single waits of 0.3–0.7 s
show up as the p99 and max in the logs; with the cap on the queue can't build up). Fewer triangles
(distant versions, a cheaper shadow pass) and smaller chunk uploads are what bring it down.
Sim ticks while saving the city: avg 0.59 ms at 110k, worst 28 ms (month 1, cold start).

**M25 complete** (the hand-made models, levels of detail and the fixes above), run back to back
with the phase-start build (`--dist dist-base`); new / start:

| | whole city | city | street | whole city, night | city, night | street, night | heavy |
|---|---|---|---|---|---|---|---|
| High | 9.2 / 10.6 | 6.6 / 7.1 | 4.3 / 4.6 | 10.7 / 10.4 | 7.1 / 7.0 | 4.6 / 4.5 | **9.7 / 23.0** |
| Medium | 5.7 / 6.6 | 4.0 / 4.3 | 2.4 / 2.4 | 6.0 / 6.4 | 4.1 / 4.2 | 2.5 / 2.4 | 6.5 / 15.0 |
| Low | 3.0 / 3.7 | 2.2 / 2.3 | 1.6 / 1.6 | 3.0 / 3.3 | 2.2 / 2.3 | 1.6 / 1.6 | 3.1 / 9.2 |

Average frame times in ms (95th percentiles in `bench-results/frames-m25-final*.log`). The heavy
view at High is 9.7 ms, inside the 12 ms budget; Medium and Low are faster than at the start in
the heavy view and within run-to-run noise (±15 %) of it everywhere else. The whole-city view draws
319 calls and 2.70M triangles (start: 289 and 2.69M): the levels of detail add chunk meshes.
`bench.ts 6 --big`: tick avg 0.24–0.27 ms at 97–110k, worst 15.8 ms (month 1, the cold start),
populations identical to before (110,174 at month 6). `balance.ts 20`: careful 71,565 / 72 % at
year 20, every election won, treasury $1.5M; greedy 420 / 16 %, neglectful 354 / 37 %, both losing
every election (no sim change in phase 3).

**M26 complete** (light and sky), run back to back with the phase-start build; new / start, average
ms (95th percentiles in `bench-results/frames-m26-final*.log`):

| | whole city | city | street | whole city, night | city, night | street, night | heavy |
|---|---|---|---|---|---|---|---|
| High | 7.5 / 9.9 | 9.0 / 6.7 | 6.9 / 4.2 | 9.5 / 9.7 | 9.4 / 6.6 | 7.3 / 4.3 | **10.0 / 21.8** |
| Medium | 4.5 / 6.3 | 3.1 / 4.0 | 2.8 / 2.3 | 4.8 / 5.8 | 3.5 / 3.9 | 2.9 / 2.3 | 5.0 / 14.3 |
| Low | 2.8 / 3.5 | 2.2 / 2.2 | 1.3 / 1.5 | 2.8 / 3.2 | 2.2 / 2.1 | 1.4 / 1.5 | 3.0 / 8.2 |

The heavy view at High is 10.0 ms, inside the 12 ms budget. Low is as fast as at the start or
faster everywhere; Medium is faster in the heavy and whole-city views, and about half a millisecond
slower close up at street level, where its new occlusion and the night glow are on. High pays for
its effects close up (occlusion, two shadow cascades reaching three camera distances; 6.9 ms is
still 145 fps). Shadow maps from far off are redrawn 30 times a second, so the triangles and draw
calls per frame vary; the whole-city view's shadow pass draws 454k triangles where it drew 872k.
`bench.ts 6 --big` and `balance.ts 20` are identical to M25's (no sim change): tick avg 0.25–0.28
ms at 97–110k, worst 16 ms (month 1); careful 71,565 / 72 %, greedy 420 / 16 %, neglectful 354 /
36 % at year 20.

**M27 complete** (ground, lots and streets), run back to back with the phase-start build; new /
start, average ms (95th percentiles in `bench-results/frames-m27-final*.log`):

| | whole city | city | street | whole city, night | city, night | street, night | heavy |
|---|---|---|---|---|---|---|---|
| High | 8.3 / 10.7 | 10.1 / 7.4 | 7.5 / 4.7 | 10.5 / 10.7 | 10.6 / 7.3 | 7.8 / 4.7 | **10.8 / 24.9** |
| Medium | 4.6 / 7.0 | 3.5 / 4.4 | 3.0 / 2.5 | 5.0 / 6.5 | 4.0 / 4.3 | 3.2 / 2.5 | 5.1 / 18.2 |
| Low | 3.0 / 3.7 | 2.2 / 2.3 | 1.5 / 1.6 | 3.0 / 3.2 | 2.2 / 2.2 | 1.5 / 1.5 | 3.0 / 8.3 |

The heavy view at High is 10.8 ms, inside the 12 ms budget. Against M26 (run alongside): Low the
same, Medium within noise, High about the same from far off and 0.5–1 ms slower at city zoom,
where the country's fields and paths are drawn (an A/B with `setGround(0)` in one build puts them at
0.4–0.9 ms; they fade out on the way to the whole-city view, which without that fade measured
12.6–13 ms in a full run). Every view draws fewer triangles than at M26 (the whole-city view's
colour pass 1.67M against 1.73M): road ribbons step 6 m on straight runs, which more than pays for
the kerb stones and edging. `bench.ts 6 --big` and `balance.ts 20` are identical to M26's (no sim
change): 110,174 at month 6, tick avg 0.24–0.27 ms, worst 15 ms (month 1); careful 71,565 / 72 %,
greedy 420 / 16 %, neglectful 354 / 36 % at year 20. Checks: 381 unit tests, and all 41 e2e specs
pass (`e2e/m27-ground.spec.ts` new; the crossings spec, which longer frames had made fail 2 runs in
5, passes 8 in 8 after two fixes to visible cars at level crossings, DECISIONS M27).

**M28 complete** (buildings and variety), run back to back with the phase-start build; new / start,
average ms (95th percentiles in `bench-results/frames-m28-final*.log`):

| | whole city | city | street | whole city, night | city, night | street, night | heavy |
|---|---|---|---|---|---|---|---|
| High | 8.0 / 10.3 | 11.0 / 7.1 | 8.0 / 4.5 | 10.2 / 10.3 | 11.8 / 7.0 | 8.5 / 4.5 | **9.2 / 22.3** |
| Medium | 4.6 / 6.4 | 3.9 / 4.1 | 3.1 / 2.4 | 5.0 / 6.1 | 4.4 / 4.1 | 3.3 / 2.3 | 4.8 / 12.7 |
| Low | 3.0 / 3.6 | 2.7 / 2.2 | 1.7 / 1.6 | 2.9 / 3.2 | 2.7 / 2.2 | 1.7 / 1.5 | 2.8 / 7.8 |

The heavy view at High is 9.2 ms (inside 12; M27 10.8): with every building in the levels of detail
the whole-city view draws 152 calls (289 at the start) and 1.73M triangles in its colour pass (2.68M).
Medium and Low are faster than at the start in the whole-city and heavy views and at Medium's city
zoom. Close up they are slower, which SPEC-3 asks them not to be: in runs alternating with the
start's build, Medium's street level by 0.7 ms by day and 0.85 at night (its shadow maps,
occlusion and glow from M26, now drawn 60 times a second close up, plus the refreshed buildings'
detail), Low's street level by 0.1–0.2 ms and its city zoom at night by 0.35 (its city zoom by day
is even). Every Medium view stays under 5 ms and every Low view under 3 ms (200–600 fps on this
GPU); taking Medium's shadows to 30 times a second or dropping its occlusion would cost more in looks
than it saves (DECISIONS M28). `bench.ts 6 --big` and `balance.ts 20` are identical to M27's (no sim
change). Checks: 386 unit tests and all 42 e2e specs; `e2e/m28-buildings.spec.ts` loads the demo town
through the load screen: 1,308 touching pairs, none drawn with the same model, no building drawn
"plain", 0.90M triangles from the whole-city view.

**Phase 3 final** (after the walk-through fixes), back to back with the phase-start build; new /
start, average ms (`bench-results/frames-phase3-final*.log`):

| | whole city | city | street | whole city, night | city, night | street, night | heavy |
|---|---|---|---|---|---|---|---|
| High | 7.5 / 10.6 | 10.6 / 7.1 | 7.8 / 4.6 | 10.6 / 10.5 | 11.3 / 7.1 | 8.2 / 4.6 | **10.0 / 25.1** |
| Medium | 4.7 / 6.7 | 3.9 / 4.3 | 3.3 / 2.5 | 4.9 / 6.4 | 4.3 / 4.6 | 3.5 / 2.4 | 4.8 / 15.7 |
| Low | 3.0 / 3.8 | 2.7 / 2.4 | 1.7 / 1.6 | 2.9 / 3.3 | 2.7 / 2.3 | 1.7 / 1.6 | 2.9 / 10.6 |

The heaviest view at High is 10.0 ms (12 allowed; 25.1 at the start in this run); the whole-city
view draws 152 calls and 1.75M triangles (289 and 2.69M at the start). Medium and Low are faster than
at the start in the whole-city and heavy views and at Medium's city zoom, and slower close up as
recorded for M28 (DECISIONS M28).

**Model batch 2** (three buildings in four hand-made), in runs alternating with the build before the
batch (the first 136 models, commit 9e7a42e): after / before, average ms of two runs each
(`bench-results/batch2/frames-*.log`):

| | whole city | city | street | whole city, night | city, night | street, night | heavy |
|---|---|---|---|---|---|---|---|
| High | 8.7 / 8.6 | 13.1 / 11.6 | 9.1 / 8.3 | 11.1 / 10.3 | 12.9 / 11.7 | 9.2 / 8.4 | **10.9 / 9.7** |
| Medium | 4.9 / 4.5 | 4.3 / 3.9 | 3.4 / 3.1 | 5.3 / 4.9 | 4.8 / 4.3 | 3.5 / 3.2 | 5.0 / 4.7 |
| Low | 3.2 / 2.9 | 2.6 / 2.7 | 1.8 / 1.7 | 2.9 / 2.9 | 2.6 / 2.7 | 1.8 / 1.8 | 3.0 / 2.9 |

The heaviest view at High is 10.9 ms (10.5 and 11.2 in the two runs; 12 allowed), and 10.1 ms on the
finished build (with the ground lift and the mirroring) in a third pair, beside 10.4 for the build
before the batch (`frames-final.log`, `frames-before3.log`): the hand-made
buildings cost about 1 ms a frame at High at city and street zoom and in the heavy view, 0.3–0.5 ms at
Medium, nothing measurable at Low (DECISIONS, "Model batch 2"). Colour-pass triangles (`passprobe`):
the whole-city view 1.76M against 1.74M, city zoom 1.65M against 1.49M (buildings 728k against 604k,
trees from the models' tree spots 244k against 206k), street level 1.04M against 0.93M. Every Medium
view stays under 5.5 ms and every Low view under 3.5 ms. A view at High varies by up to 2 ms from one
run to the next, so two alternating pairs are averaged. Checks: 392 unit tests and all 42 e2e specs;
the M28 spec loads the demo town through the load screen: 1,308 touching pairs, none looking alike
(now compared by design, paint and mirroring), every building on a lot two designs fit hand-made (805
of 805), 0.95M triangles from the whole-city view; the M25 spec's town is 53 of 57 hand-made, with
generated looks only where fewer than two designs fit.

**Model batch 3** (more than nine buildings in ten hand-made, long windows in runs), in runs
alternating with the build before the batch (`main` at 7bbb133): after / before, average ms of two
runs each (`bench-results/batch3/frames-*.log`):

| | whole city | city | street | whole city, night | city, night | street, night | heavy |
|---|---|---|---|---|---|---|---|
| High | 9.3 / 8.6 | 12.9 / 12.3 | 9.4 / 8.7 | 10.8 / 10.7 | 13.6 / 12.7 | 9.6 / 9.0 | **10.8 / 10.5** |
| Medium | 5.1 / 4.8 | 4.6 / 4.3 | 3.6 / 3.4 | 5.5 / 5.2 | 4.9 / 4.7 | 3.7 / 3.5 | 5.3 / 5.2 |
| Low | 3.3 / 3.2 | 2.6 / 2.6 | 1.8 / 1.8 | 3.0 / 3.0 | 2.7 / 2.8 | 1.8 / 1.9 | 3.1 / 3.1 |

The heaviest view at High is 10.8 ms (10.76 and 10.87 in the two runs, against 10.52 and 10.47 for
the build before; 12 allowed). The batch costs 0.6–0.9 ms a frame at High at city and street zoom,
0.2–0.3 ms at Medium and nothing measurable at Low (DECISIONS, "Model batch 3"). City zoom at High was
already over 12 ms before the batch (12.3, and 13.1 in batch 2's runs; SPEC-3's budget is the heavy
view). Colour-pass triangles (`passprobe`, by day): the whole-city view 1.87M against 1.76M, city zoom
1.85M against 1.65M (buildings 909k against 728k), street level 1.15M against 1.04M; draw calls
unchanged. No sim change, so `bench` and `balance` aren't rerun. Checks: typecheck, lint, 394 unit
tests (two new: long windows in runs at every level with all their glass, and the strips never lit)
and all 42 e2e specs (29.5 min); the M28 spec loads the demo town through the load screen: 1,308
touching pairs, none looking alike, every building on a lot two designs fit hand-made (965 of 965),
0.98M triangles from the whole-city view; the M25 spec's town is 55 of 57 hand-made.

**Model batch 4** (every building in the test cities hand-made), in runs alternating with the build
before the batch (`main` at 0f8258c): after / before, average ms of two runs each
(`bench-results/batch4/frames-*.log`):

| | whole city | city | street | whole city, night | city, night | street, night | heavy |
|---|---|---|---|---|---|---|---|
| High | 8.6 / 9.0 | 11.7 / 12.2 | 8.8 / 9.1 | 10.6 / 10.2 | 13.0 / 13.2 | 9.3 / 9.3 | **10.2 / 10.6** |
| Medium | 4.9 / 4.8 | 4.2 / 4.3 | 3.4 / 3.5 | 5.2 / 5.2 | 4.8 / 4.8 | 3.6 / 3.6 | 5.3 / 4.9 |
| Low | 3.3 / 3.4 | 2.5 / 2.7 | 1.7 / 1.9 | 3.0 / 2.9 | 2.5 / 2.7 | 1.8 / 1.8 | 3.1 / 3.0 |

The heaviest view at High is 10.2 ms (10.43 and 9.91 in the two runs, against 10.82 and 10.40 for the
build before; 12 allowed). Every view is within run-to-run noise of the build before: the batch's
designs are lighter on average than what they replace or share lots with, so the colour pass draws
fewer triangles (`passprobe`, by day: buildings 872k against 886k from the whole-city view, 871k
against 909k at city zoom, 459k against 478k at street level; draw calls the same). No sim change,
so `bench` and `balance` aren't rerun. Checks: typecheck, lint, 398 unit tests (new: the check's
three changes, faces turned round, the packed file) and all 42 e2e specs (28.8 min); the M28 spec
loads the demo town through the load screen: 1,308 touching pairs, none alike, 1,001 of 1,001
buildings hand-made, 0.98M triangles from the whole-city view; the M25 spec's town is 57 of 57
hand-made.

**Model batch 5** (every lot two designs), in runs alternating with the build before the batch
(`main` at eed0eea): after / before, average ms of two runs each (`bench-results/batch5/frames-*.log`,
`frames-summary.txt`):

| | whole city | city | street | whole city, night | city, night | street, night | heavy |
|---|---|---|---|---|---|---|---|
| High | 8.3 / 9.2 | 12.1 / 12.8 | 8.9 / 9.3 | 10.6 / 10.6 | 13.0 / 13.6 | 9.3 / 9.6 | **10.7 / 11.0** |
| Medium | 5.1 / 5.0 | 4.4 / 4.5 | 3.5 / 3.6 | 5.4 / 5.4 | 5.0 / 5.0 | 3.6 / 3.7 | 5.2 / 5.1 |
| Low | 3.3 / 3.2 | 2.8 / 2.7 | 1.9 / 1.9 | 3.0 / 3.0 | 2.8 / 2.8 | 1.9 / 1.9 | 3.1 / 3.0 |

The heaviest view at High is 10.7 ms (10.35 and 11.06 in the two runs, against 10.99 and 10.92 for
the build before; 12 allowed). Every view is within run-to-run noise: the bench city's only batch-5
designs are 31 buildings wearing remakes (`I213-3`, `I113-3`, `C103-3`), with 0.9 % more triangles
drawn near, and the same draw calls. (The draw calls Medium reports at night swing between about 105
and 210 from run to run in either build, by whether the frame sampled redraws the close shadows.) The
batch's designs carry about a third more triangles than batch 4's, but its new types (rich commerce
and high-tech) grow only in rich or educated cities: in the year-20 city the batch adds 2.6 % to the
triangles drawn near. No sim change, so `bench` and `balance` aren't rerun. Checks: typecheck, lint,
398 unit tests and all 42 e2e specs: 41 in the full run (29.2 min), and M16, which failed there
once because the car its photo mode followed stood in a queue for the four game minutes the spec
waits (a timing flake under load: it passes alone, twice; `bench-results/batch5/e2e*.log`). The M28
spec loads the demo town through the load screen: 1,308 touching pairs, none alike, 1,001 of 1,001
hand-made, 1.00M triangles from the whole-city view (0.98M before); the M25 spec's town is 57 of 57
hand-made, its tenement measured as before.

## Start-up (model batches 4 and 5; MacBook Pro M5, Chrome)
`node scripts/dev/startup.mjs --dist dist-test,dist-before` serves each build gzipped as GitHub Pages
does and opens it in a fresh Chrome profile on a throttled connection; time from navigation until
the main menu is up over the demo town (a new city in brackets), average of three runs, in seconds
(`bench-results/batch4/startup*.log`, `bench-results/batch5/startup*.log`). The models file over the
wire: 1,287 KB before batch 4; 1,991 KB with it, stored as plain numbers; 443 KB stored as differences
(DECISIONS, "Model batch 4"); 514 KB with batch 5.

| Connection | Before batch 4 | Batch 4, plain numbers | Batch 4, as shipped | Batch 5 (batch 4 alongside) |
|---|---|---|---|---|
| unthrottled | 0.70 (0.50) | 0.72 (0.50) | 0.76 (0.51) | 0.79 (0.50) / 0.76 (0.50) |
| 20 Mbit/s | 1.48 (1.22) | 1.77 (1.50) | **1.11 (0.85)** | 1.16 (0.89) / 1.11 (0.86) |
| 10 Mbit/s | 2.39 (2.02) | 2.96 (2.60) | **1.68 (1.31)** | 1.74 (1.40) / 1.69 (1.33) |
| 5 Mbit/s | 4.15 (3.57) | 5.31 (4.72) | **2.75 (2.19)** | 2.90 (2.32) / 2.75 (2.21) |
| 3 Mbit/s | 6.37 (5.49) | 7.65, no models (7.42) | **4.07 (3.19)** | 4.26 (3.41) / 4.09 (3.20) |

At 3 Mbit/s the batch as plain numbers missed `loadModels`' 6 s deadline on the menu, and every
building was generated. As shipped, the menu gets its models down to 1.5 Mbit/s (7.4 s), and a new
city down to 1 Mbit/s (8.3 s). Unthrottled, the 0.06 s on the menu is the probe's server gzipping
the file on its first request (a new city, with it gzipped already, is even); decoding takes 4–8 ms.
Batch 5 opens 0.05 s later at 20 Mbit/s and 0.18 s at 3 (the batch-4 build measured alongside, in
turn, run by run); the menu still gets its models down to 1.5 Mbit/s (they arrive 4.9 s into the 6 s,
against 4.5 s before) and a new city down to 1 Mbit/s (5.1 s, against 4.6); at 1 Mbit/s the menu
misses with either build (`startup-slow.log`).

## Real hardware (Phase 2 review)
- The ~110k bench city on a MacBook Pro M5, High graphics, 3× speed: about 60 fps (58–65) in Safari in every view (whole city, mid-zoom, street level, night, a tornado), which is Safari's 60 fps cap; in Chrome at 120 Hz, 100–118 fps with 1.5–4.4 ms of frame work. 287 draw calls and 2.75M triangles at the whole-city view. Sim tick avg 0.6–0.8 ms, worst 6 ms, at 24 ticks a second: the worst ticks this VM measured (15–28 ms) are the VM, so the profile-guided pass on the matcher and happiness (review item 6) was dropped.

## Soak (M33)
- `npx tsx scripts/dev/soak.ts 120`: four headless players in an online room on the local relay for
  two hours of real time at mixed speeds (the room's speed changed every few minutes); 18 dropped
  connections, 8 players leaving and coming back, 3 deliberate desyncs caught and resynced, 1,548
  commands applied over 113,018 ticks (6.5 game years). **No unexplained resyncs**, and at the end
  every game agreed with the host's part for part. Log: `bench-results/soak.log`.

## Balance (multiplayer review, F14)
- `npx tsx scripts/balance.ts 20` on this branch (after F1–F13 and the minor items) and on `main`
  (6f049d3) back to back on the cloud VM. Greedy (420 residents, 16 %, $566k at year 20) and
  neglectful (354, 36 %, $480k) are byte-identical. The careful mayor is identical for nine years,
  then wanders within its spread as it did at M29: year 20 **67,373 residents, 73 %, $1.84M**, every
  election won, against `main`'s 65,767, 73 % and $0.77M. Those are exactly the M29 numbers, so M31's
  and M32's changes to `dispatch` and the region code, and these follow-ups, changed nothing in a
  city played alone (the drift is M29's deterministic maths, DECISIONS M29).

## Tests (multiplayer review, F13)
- Cross-browser determinism, Node side, 24 months, now covering all 40 command kinds: 26.8 s,
  population 2,360, last month hash `1382620c`, none refused. Chromium, WebKit and real Firefox run in
  `.github/workflows/xbrowser.yml` on every push to `m33-ready` and `multiplayer` (the cloud VM can't
  download WebKit or Firefox).
- Legacy corpus: `Saves/legacy/v24-river.citybloom` (grown by the live site's code, v24): 2,178 →
  2,249 residents over two years, approval 60 → 63 %, $13,015 → $300,138.
- Vitest: `npm test` runs projects `unit` and `live` (`relay/tests/{room,local,review}.test.ts`, one
  retry); the deploy runs `--project unit`. The frozen-pacer test went from 12.8 s to 3.5 s.

## Network (multiplayer review, F8)
- `npx tsx scripts/dev/netbudget.ts 3 3 4`, before and after back to back on the cloud VM: an hour of
  four-player play now writes **180 rows** (0.2 % of 100,000), down from 1,180 (which the old store
  also undercounted); requests stay at 1,128 (1.1 %) and duration at no more than 450 GB-s (3.5 %);
  messages are unchanged (the pacer 184 a minute, the others 64). An honest four-city region hour
  writes 78 rows (532 before). Abuse on the fake clock (`relay/tests/freeplan.test.ts`): 519 commands
  in a minute write 10 rows (one per command before), a city changing its offers every second for a
  minute writes 5 (60 before). Daily budgets per object: rooms 5,000 rows, regions 3,000. Wrangler
  4.152 ran `relay/tests/local.test.ts` against the Worker (2/2), and a probed code left none of our
  tables behind.

## Network (M33)
- Progress reports once a second, the clock every half second and presence at most four times a
  second (with the worker pacing the city at the room's speed between clock moves) halved the
  messages: four players at 3× send 64 messages a minute each (184 for the one keeping time), and an
  hour costs about 1,130 requests (1.1 % of the daily 100,000), plus up to about 2,900 more while
  all four move their mouse non-stop; at most 450 GB-s of duration (3.5 %); about 1,200 rows written
  (1.2 %). The free plan carries about 25 such four-player hours a day across every room.

## Network (M31)
- **Four players, frame and tick** (`scripts/dev/coopbench.ts`: the 110k bench city in an online room
  on the local relay, three headless players building and moving their cursors with brushes out,
  this Mac's Chrome (M5, High, frame cap off) as the fourth, at 3×): overview 4.1 ms a frame
  (p95 7.1), city 5.2 (p95 9.3), street 3.8 (p95 5.0); the page's sim ticks 0.90–0.98 ms on
  average, worst 4.8 ms; nobody fell behind. The frame budget holds; the tick average sits just under
  its 1 ms ceiling (the worker's tick includes the lockstep's hourly checksum).
- **Presence** (cursors, ghosts, cameras) adds at most 7 messages a second per player while the mouse
  moves, nothing while it's still.

## Network (M30)
- **Network budget** (`npx tsx scripts/dev/netbudget.ts 3 3 4`: four players at 3× in real time, each
  doing something every 15 s, through the local relay): the player keeping time sends 363 messages a
  minute (12.5 KB), the others 123 (6.3 KB); each receives 614 (22 KB). Clock and progress reports
  are most of it; batching them is M33's.
- **Free plan, an hour of four-player play**: about 2,200 requests (2.2 % of the daily 100,000), at
  most 450 GB-s (3.5 % of 13,000), about 1,200 rows written (1.2 % of 100,000), almost no rows read.
- **Settles** (snapshots): a save and a load in every player's worker, about 95 ms at 110k residents.

## Performance (M29)
- **Bench** (`npx tsx scripts/bench.ts 6 --big`, MacBook Pro M5): identical to `main` — the same city (110,174 residents, 2,158 buildings) and the same tick times: month 6 avg 0.237 ms (main 0.239), p99 2.14 ms; worst 15.1 ms (main 15.2), both in month 1's first ticks.
- **Balance** (`npx tsx scripts/balance.ts 20`): greedy and neglectful identical to `main`; careful identical for nine years, then wanders within its spread (year 20: 67,373 residents, $1.84M; `main` 65,767, $0.77M) — last-bit drift from the new maths, amplified by a long run (DECISIONS, M29).
- **Out-of-step checks** on the 110k city (`npx tsx scripts/dev/synccost.ts bench-results/city.gz`): hourly checksum 0.4 ms; month-end part hashes 44 ms (in a shared city only, outside the tick); full `hash()` 40 ms; a save 24 ms, 3.0 MB of JSON.
- **Cross-browser** (`XB_FIREFOX=0 npm run xbrowser`): the scripted town's 24 months in 3.3 s in Chromium, 4.6 s in WebKit, 8.2 s in SpiderMonkey's shell, all matching Node.
- **Network budget:** none yet (no network until M30).

## Performance (playthrough fixes)
- `balance.ts 20` on the Mac, base `main` at 5b261bd against this branch: greedy (420 / 16 % at year
  20, $566k) and neglectful (354 / 36 %, $480k) are byte-identical. The careful mayor's city ends
  year 20 at **50,377 residents, 78 % approval, $1.71M** against 71,565, 72 % and $1.50M (every
  election won either way). Bisected to P20's corrected winter forecast alone: the careful mayor
  builds a power plant whenever "Winter will need more power" shows, and the old forecast raised it
  far more often, so the mayor had been building power well ahead and grew a bigger city on it
  (DECISIONS, "The balance runs after this round"). No rule of the game changed; P7, P1, P5, P8,
  P10, P15 and P25 leave the runs byte-identical.
- `bench.ts 6 --big` on the Mac, base and branch back to back, twice each: identical populations
  (110,174 at month 6); tick avg 0.28–0.32 ms at 97–110k against 0.28–0.32 on the base, p99
  2.3–3.1 ms against 2.3–3.1, worst 16.8–17.1 ms (the month-1 cold start) against 16.9–18.9. No
  change: the new work (road previews, islands, the supply query) runs on a command or a query,
  never in the tick.
- Frame times on the saved 110k city (`framebench.mjs`, High, 1512×783 at 2×, frame cap off), base
  and branch alternating, two runs each, average ms, **base first, then branch**: whole city 13.6 /
  14.1 against 14.3 / 13.7, city 17.3 / 17.2 against 17.6 / 16.6, street 14.4 / 14.1 against 14.4 /
  14.1, heavy 16.9 / 16.8 (base) against 14.1 / 13.7 (branch) (`bench-results/fixes/`). Within
  run-to-run noise. Both builds ran slower than the frame-time table above (heavy 10–11 ms then):
  the machine that day, after hours of SwiftShader e2e, not the round.
- **After the PR #14 review follow-ups** (R1–R6): `WINTER=1 balance.ts 20` (each winter's power
  shortfalls): careful ends year 20 at **65,767 / 73 % / $765k with no winter shortfall** (the PR
  before R1: 50,377 / 78 % / $1.71M, its third December 181 MW short for 14 hours; `main`: 71,565 /
  72 % / $1.50M, none); its treasury is lower for the last five years' projects ($2.0M against
  $1.4M), not power. Greedy and neglectful byte-identical in all three. Frame times after R2 (main
  first, then branch, alternating, average ms; `bench-results/review/`): heavy 9.6 / 11.2 against
  9.3 / 9.6, whole city 8.0 / 9.6 against 8.8 / 8.9, city 10.9 / 11.9 against 11.7 / 12.0, street
  8.5 / 9.1 against 8.9 / 9.2: noise, the heavy view at or under main.

## Performance (latest: M24)
- `bench.ts 8 --big --profile` (M24 adds no work to the tick: terraforming and the editor run only on a command): two runs at 97–110k gave tick avg 0.78–1.05 ms, p99 6.2–9.7 ms, and worst per month 10.4–25.1 ms and 14.4–28.3 ms; an A/B run of the M23 commit the same hour gave 0.77–1.03 ms and 7.9–16.0 ms with identical populations. The worst ticks are single-system outliers (landValue or utilities at the month-4 growth burst, one 27.8 ms matcher round in month 8) that land in different months each run. The average sits at or just over the 1 ms budget in months 4–5 in all three runs, and single ticks over 15 ms have shown up since M20 (M23 17.3, M22 16.4, M20 17.2). A profile-guided pass on the matcher and happiness is the next performance step if real hardware shows it. `balance.ts 20`: identical to M23 (careful 66,127 / 71 % at year 20, every election won, treasury $25M; greedy 420 / 16 %; neglectful 354 / 36 %), as expected with no tick changes. Draw calls: M24 adds nothing drawn in normal play (the brush ring is the existing ghost; entry markers are DOM labels in the editor only).

## Performance (M23)
- `bench.ts 8 --big --profile` (M23: the bench city has its neighbours, so regional commuters, shoppers and visitors run in every matching round): at 97–110k tick avg 0.67–1.04 ms, p99 5.4–8.8 ms, worst per month 8.3–17.3 ms (M22: 0.87–1.02 ms, 10.5–16.4 ms); the matcher, which now does the regional pass, peaks at 12.5 ms and is usually under 8; noise and the region don't show among the costliest. Rendering the saved city (`bigshot.mjs`): 289 draw calls / 2.59M triangles at the overview, 157 / 1.77M at the city preset, 94 / 0.94M at street level (M13: 288, 158, 95); planes and ships are one instanced draw each, only when there are any. `balance.ts 20`: careful 66,127 / 71 % at year 20 (peak ≈68k in year 12; M22 56,406 / 75 %), every election won, treasury $25M; greedy 420 / 16 % (M22 292: the neighbours' commuters staff its industry), neglectful 354 / 36 % (M22 485).

## Performance (M22)
- `bench.ts 8 --big --profile` (M22: the bench city has the lakes preset's continental weather; its eight months run March to October, so the snowstorm case is timed separately below): at 99–111k tick avg 0.87–1.02 ms, worst per month 10.5–16.4 ms (M21: 0.65–1.04 ms, 9.4–15.5 ms); the weather system doesn't show among the costliest. `snowbench.ts` on the saved 100k city (four depots, ten hours of heavy snow, the first day after loading): tick avg 3.58 ms vs 3.47 ms for the same day without snow, p99 19 vs 18 ms, weather (with plough dispatch) ≤ 7.3 ms; the heavy first day is the cold start after a load, with or without snow. `balance.ts 20`: careful 56,406 / 75 % at year 20 (peak ≈57.8k; M21 67,411 / 71 %), every goal met including the launch complex, five elections won, taxes handed back down to 2 % once rich (so net ≈ −$5k a month on a $3.6M treasury by year 20); greedy 292 / 16 %, neglectful 485 / 41 %. The smaller careful city isn't the weather: an A/B with `--weather 0 --seasons off` goes both ways across four seeds (see DECISIONS M22); those runs found and fixed a mayor dead end on seed s1. The menu demo town (M19's, 27k) holds 26–28k through a year of M22 weather.
- `bench.ts 8 --big --profile` (M21: the bench city paints no districts, so this checks the per-building `policyAt` lookups and the rest idle): at 100–110k tick avg 0.65–1.04 ms, p99 5.6–9.4 ms, worst per month 9.4–15.5 ms over two runs, except one 52 ms utilities tick in month 6 of the first run that the second didn't reproduce (the VM or GC; watch for it). An A/B run of the M20 commit straight after: 0.77–1.04 ms, worst 12.0–16.0 ms, identical populations, so M21 costs nothing measurable. `balance.ts 20`: identical to M20 (careful 67,411 / 71 % at year 20, five elections won, treasury $32M; greedy 368 / 22 %; neglectful 490 / 36 %); the balance mayors paint no districts. Draw calls are unchanged in normal play: the district view draws through the data-map overlay texture and names are DOM labels.
- `bench.ts 8 --big` (M20: the bench city builds no rail, so this checks the cost of the new systems idle): at 100–110k tick avg 0.65–0.92 ms, p99 5.5–8.6 ms, worst per month 9.4–17.2 ms over two runs (the worst at month 5's growth burst: utilities 14.5 ms once, 17.2 ms once; ~51–57 ms once in month 1, the cold start). An A/B run of the M19 commit the same hour: 0.64–0.87 ms, worst 9.7–15.9 ms (landValue 15.9 at month 5), with identical populations, so M20 costs nothing measurable and the month-5 spikes near 15 ms predate it. Rendering the saved 100k city (`bigshot.mjs`): 289 draw calls / 2.65M triangles at the overview, 156 / 1.78M at the city preset, 94 / 0.96M at street level (M13: 288 / 2.67M, 158, 95). `balance.ts 20`: careful 67,411 / 71 % at year 20 (peak 71.8k in year 9; M19 64,907 / 72 %, path-dependent), four of five projects open (the launch complex still waits on education), five elections won, treasury $32M; greedy 368 / 22 %, neglectful 490 / 36 % (unchanged). The balance mayors don't build rail. Rail scenes on SwiftShader: a 1,200-resident town with a train line, a tram loop and a freight train draws 137 calls / 0.57M triangles at street level (`railshot.mjs`).
- `bench.ts 8 --big --profile` (M19: junction delays in every route cost): at 100–110k tick avg 0.64–0.92 ms, p99 5.5–8.8 ms, worst per month 9.4–14.5 ms (61.8 ms once in month 1, the cold start). An M18 baseline run the same hour: 0.64–0.97 ms, worst 9.6–25.7 ms, and the same populations within 1 % (both cities lose jobs in months 7–8: that's the bench city, not M19). Visible cars (following, junctions, roundabouts) cost 0.44 ms a frame for 122 cars in the 100k city here (`renderStats.trafficMs`). `balance.ts 20`: careful 64,907 / 72 % at year 20 (peak 67.6k in year 7; M18 67,137 / 78 %: junction delays lengthen commutes a little), four of the five projects open (the launch complex waits on high-school education, 19 % of the 35 % it needs), five elections won, treasury $26.6M by year 20; greedy 368 / 22 %, neglectful 490 / 36 % (both lose every election). The menu demo town: 27k residents, 147 draw calls behind the menu.
- `bench.ts 8 --big` (M18; the sandbox bench plays no scenario, populations identical to M17): at 97–111k tick avg 0.66–0.94 ms, p99 5.6–8.2 ms, worst per month 10–14 ms (54.8 ms once in month 1 at 639 residents, the cold start). `balance.ts 20` (M18: the careful mayor starts a big project once the first stage is in hand and the treasury plus its income over the build will cover the rest, and refused commands skip the undo snapshot): careful 67,137 / 78 % at year 20 (passes 50k in year 11, peak 68.6k in year 14), all five projects open, the sky needle built, five elections won; greedy 234 / 16 %, neglectful 288 / 41 % (both unchanged). The careful 20-year run takes about 3 minutes (M17: about 5).
- `bench.ts 8 --big` (M17): at 97–111k tick avg 0.61–0.92 ms, p99 5–8 ms, worst per month 7–15 ms (66.8 ms once in month 1 at 639 residents, the known cold start). `balance.ts 25` (the careful mayor now plans the whole map, so its numbers aren't comparable with M16's): careful 64,733 / 78 % at year 20 (passes 50k in year 11, peak 67.5k), all five projects open, six elections won; greedy 234 / 16 %, neglectful 288 / 41 % at year 20 (both lose every election). Chart of the careful mayor's money: `docs/screenshots/m17-money.png`.
- `bench.ts 8 --big` (M16; history recorded each month): at 97–111k tick avg 0.65–1.02 ms, p99 5–10 ms. Worst per month 8–17 ms in a profiled run (month-start work now timed separately); an unprofiled run the same hour had one-off 92 ms (month 4) and 64 ms (month 6) ticks that the profiled rerun didn't reproduce (GC or the VM; watch for it). `balance.ts 20`: careful 18,906 / 68 % (treasury $9.8M by year 20: the surplus M17 has to find uses for), greedy 102 / 14 %, neglectful 346 / 38 %, identical to M15.
- M15 changes no sim code; reruns match M14. `bench.ts 8 --big` at 97–111k: tick avg 0.87–1.15 ms, p99 7–10 ms, worst per month 11–20 ms; `balance.ts 20`: careful 18,906 / 68 %, greedy 102 / 14 %, neglectful 346 / 38 % (identical).
- `npx tsx scripts/bench.ts 30 --big` (M14): ~111k residents by month 5. At 97–111k: tick avg 0.91–1.28 ms, p99 7–11 ms, worst per month 10–21 ms. No regression from M14 (it changes no tick system): an A/B run back to back on this VM gave M13 code 0.83–1.22 ms / worst 10–17 ms and M14 0.91–1.20 ms / 10–20 ms, with identical populations. The VM measures about 25 % slower today than when M13 was logged (M13: 0.69–0.96 ms, worst 7–15 ms; M12: 0.68–0.81 ms and 11–14 ms at 84–110k). One-off 65–85 ms ticks in the first game hour of a freshly built big city (cold caches, JIT).
- `npx tsx scripts/balance.ts 20` (M13, identical at M14): careful 18,906 residents / 68 % approval at year 20 (22,214 / 69 % before; path-dependent, see DECISIONS M13: on seeds s1–s3 the careful city now reaches 16.5–17k by year 8 where the old roads left two of them at 700–1,050); greedy 102 / 14 %, neglectful 346 / 38 %, unchanged.
- `npx tsx scripts/bench.ts 12 9` (the older ~12k town): tick avg ~0.12–0.21 ms.
- Rendering the ~100k city (`scripts/dev/bigshot.mjs`, SwiftShader, M13 at 112k): 288 draw calls / 2.67M triangles at the whole-city overview (about half the triangles are the shadow pass), 158 / 1.85M at the city preset, 95 / 1.05M at street level (M12 at 106k: 288 / 2.5M, 156 / 1.8M, 92 / 1.05M). Was 1,241 draw calls before civic, building, road and zone chunks were enlarged.
- Night town (720 residents, M9): ~95 draw calls, ~0.75M triangles on SwiftShader. A tornado adds 3 point systems (~2,200 points); flood water is one mesh; dust bursts share one point system.
- Procedural models: mean triangles per building R0 139, R1 329, R2 622, C0 102, C1 254, C2 481, I 174–217 (`scripts/dev/modelstats.ts`).

## To try with a mate
_Checks that need a real new player (phase 6). Each milestone adds its own._
- (M42 onwards: a first-time player with no help; a quick match between real friends; a mate making a
  first building with the Workshop.)
- M49 phones: an iPhone and an Android phone, each added to the home screen ("Add to Home Screen" in
  Safari's share menu; "Install" in Chrome's menu): it should open full screen with the Citybloom icon
  and splash, on the Phone preset at 30 fps. Play 20 minutes on each (a new city to a few thousand
  residents) and note how warm the phone gets and how much battery goes; build roads, zones and
  services by touch, open the budget and the inspector (a long press), undo, save, export a copy to
  Files and import it back. Then a co-op game with a laptop (the phone joining the laptop's running
  room): both stay in step, the phone catches up on joining. Try the 20k city (Saves/Town20k.citybloom,
  imported) and see that it runs; the 110k bench city should ask first.

- M48 send it in: once the next deploy is out, a mate sends you an idea with a picture from their
  phone, and later a building they made in the Workshop, with no help: do they find "Send an idea" and
  "Send it in", and does the preview make clear only you will see it? You review both in the owner
  area on your phone (accept one with a reply, decline the other); they open What I sent a day later and
  see the statuses and your reply, and the accepted one in Accepted ideas with their name.
- M47 making buildings: a mate who has never made a 3D model opens Learn → Making your own buildings
  and follows the Workshop and the guide (`docs/making-buildings.md`) with no other help, once with an AI
  3D tool and once in Blender: where do they get stuck, do the teacher's notes tell them what to do, and
  does their building end up in the lesson's town? Note how long it takes.
- M46 your own buildings: a mate who has never made a 3D model follows the model guide in Blender
  (free) to make a small building, exports a GLB and adds it in My buildings: do the refusals' words
  and pictures tell them what to fix? Then each of you sends the other a building as a
  `.citybloom-building` through a chat, imports it on a phone, and places it; and in a shared city
  (one of you hosting on a laptop, the other on a phone), each other's buildings arrive and show, the
  phone's setting hides them, and the host's switch turns them off for both.

- M43 quick match: two to four friends on their own devices, at least one a phone, over the internet
  (the live site, an online match, then one hosted in a browser): Quick match from the main menu,
  the host picks Race, 20 minutes; the others join from the invite link. Does a newcomer understand
  the lobby, the scoreboard and the results without help? Is a Race to 10,000 in 20 minutes close
  (a good player should just make it; the balance mayor takes 11–15 minutes)? Try a rematch in
  another mode, a player leaving mid-match, the host leaving (online: someone else hosts; in a
  browser: the match ends), Keep this city and Play on, and a phone locked for a minute mid-match
  (it should catch up when unlocked).

- M45 timelapse: a mate who has played a city for an evening makes a 30 s timelapse on their phone
  without help (City history → Make timelapse) and sends it to you in a group chat: does it play there,
  is it clear and smooth enough, is the music welcome? Do they find the busiest-area view worth it?

- M44 weekly challenge: once the next deploy is out, a mate plays this week's challenge on the live
  site from their own phone with no help: do they find it on the main menu, understand the goals,
  the twist and how it scores, post a score and find it on the board? Make a group, give them the
  code, and see both scores on the friends board; each watch the other's run (Skip to the end) and
  see it say "same city". Note how long the replay takes on their phone, and whether a four-year
  challenge feels too long (the balance mayor takes 3–43 months).

## To check on the Mac
- **Ran at the phase-6 end on this Mac** (numbers under "Performance (phase 6 end, the owner's Mac)"): framebench at
  High, Medium, Low and Phone (and against `main`); timelapsebench and custombench with `GPU=1`; the Workshop and Send
  it in in WebKit and in real Chrome; fix-layout's P13 and P14 and the running-city joins (see "Tests (phase 6
  end)"). What stays below needs a real phone, real Safari, the live relay (after the merge) or a friend.
- Phase 6 (M48): the owner area's Submissions on your own phone against the live relay
  (`SubmissionsObject` on Cloudflare's runtime: the tests use Node's SQLite stand-in): a building's
  turntable by night, its check, Download GLB (does Safari keep the name?) and Copy for Claude Code; the
  send screen's picture in Safari; bringing an accepted building in with `npm run models:check` and a
  pull request, its credit in CREDITS.md.
- Phase 6 (M47): the Workshop in real Safari (copying the prompt to the clipboard, the style sheet's download,
  the street preview by night; WebKit and real Chrome pass at the phase end); a model made in Blender itself following the
  Workshop's five steps, and one from Claude Design with the Workshop's prompt, both through the check;
  the guide as GitHub shows it once merged (pictures and the spec table).
- Phase 6 (M46): (custombench with `GPU=1` ran at the phase end: nothing measurable) the turntable preview in
  real Safari and on a real phone, by night and in winter; a GLB exported
  from Blender itself (the tests' models are written by hand) through the checker; drag and drop of a
  `.glb` from Finder onto the panel.
- Phase 6 (M45): (timelapsebench with `GPU=1` ran at the phase end: a busiest-area capture is one 25 ms frame
  every 15 s at 3×) making a 60 s timelapse in real Safari (the hardware encoder's time, AAC music; in Chrome a
  30 s one with music takes 3.9 s);
  the MP4 sent through WhatsApp and iMessage to a phone, and saved to Photos.
- Phase 6 (M44): the challenge screen and the run viewer in a real Chrome and Safari window against
  the live relay (`ChallengeObject` on Cloudflare's runtime: the tests use Node's SQLite stand-in);
  the owner area's Weekly challenge on your phone (pin a challenge for next week, remove and put back
  an entry); typing a name on a real phone's keyboard on the end card; replaying a busy run (a
  real four-year city, not the mayor's 70 commands) on the Mac and on a phone, for the time it takes.
- Phase 6 (M43): a full 20-minute quick match between Chrome and Safari on the Mac against the live
  relay (two windows), to see the timer, the scoreboard and the last minute at real speed, and the
  results' chart over a whole match (the e2e here plays one-minute matches).
- Phase 6 (M49): (the Phone preset beside Low ran at the phase end: 1.8–3.0 ms, as Low on an M5) Safari's
  Responsive Design Mode on an iPhone size, upright and sideways (the safe areas only show on a real phone
  or the simulator).
- Phase 6 (M41): once `OWNER_KEY` is set and the next deploy is out, open the owner area on your phone
  (`https://pxwom6.github.io/CityBloom/#/owner`), sign in, and send yourself a report from the live
  game (pause → Report a problem, with a picture): it should arrive within a few seconds, from the
  Worker on Cloudflare's runtime (the tests use Node's SQLite stand-in for the Durable Object). Turn
  Send crash reports off and on in Settings → Game in Safari and Chrome.
- Phase 5 (M40): the siren, the countdown's tick, the blast and the wind through real speakers; holding
  the launch button by finger on a tablet and a phone; a strike between two real machines over
  peer-to-peer (every test runs the room in one process); the cloud, flash and fallout tint by night;
  a long Hard game with a player who researches, to meet a computer neighbour's race.
- Phase 5 (M39): a live battle between two real machines peer-to-peer over a real network (every
  test runs the room in one process: the live site offers peer-to-peer only); the region room on
  Cloudflare's runtime, now live (tests use Node's SQLite stand-in for a Durable Object);
  the lobby, war room and battle map
  on a tablet in landscape and at 80 % interface size; an ally's help and a spectator with three
  real players; a first pair of friends inviting each other, going to war and making peace with
  only the tips to go by.
- Phase 5 (M38): the Trade tab and weariness in a real window (the bench against `main` was run on the
  Mac in the phase 5 checks: the same within noise).
- Phase 5 (M37): the superweapons' and blackout's sounds through real speakers (their frame times and
  looks on the GPU were checked in the phase 5 checks).
- Phase 5 (M34): the raid siren and the gun pops through real speakers (the war models, units and their
  frame times on the GPU were checked in the phase 5 checks).
- **Ran on the Mac at the phase-6 end**: m30-rooms online, m30-lobby, m31-together and m49-join pass; m30-rooms p2p,
  f2-trystero and m43-phone's peer-to-peer match fail under Playwright here (Chromium and Chrome, the build before
  the phase end too: starved by software drawing, Known issues; they pass on the GPU), so peer-to-peer between real
  machines stays below. fix-layout (all 26, P13 and P14 included) and fixes-ui pass.
- Multiplayer review, e2e the cloud VM ran (October 2026, Playwright's Chromium on SwiftShader):
  app-install (3), smoke, m11-shell, m15-publish, m29-lockstep (alone, 5.9 min, all 72 hours equal
  to Node), m31-together (alone, 7.6 min), m32-region (20 min), m33-narrow (phone and tablet),
  review-followups (F4, F5, F6, F12) pass. **Failed in the VM**, to run on the Mac: m30-rooms online
  (Sam never reached "playing"; the original M33 tip fails the same way here), m30-lobby (timed out
  joining; the original tip too), f2-trystero (the joining page stopped answering for 30 s after
  boot; the same join from a plain script got in within 6 s), and m30-rooms p2p (didn't run after
  online failed). m31-together failed in the full batch only because m30's failed pages were left
  running; multi-page specs now close their contexts after every test (`newContext`,
  `closeContextsAfterEach` in `e2e/helpers.ts`). The joins are described under Known issues.
- Second review (a 2-CPU cloud VM): through Trystero and a local Nostr relay, a friend joining a city
  held still never got in (Trystero reordered the room's messages, now fixed: DECISIONS); after the
  fix the friend joins, builds, and the two run on together to the same tick and hash, and an online
  room does the same. f2-trystero still fails in the VM: its short-code toast lasts 9 s and expires
  before a slow VM's first render, and its join is into a running city (the room starts at 1×), the
  catch-up described under Known issues. Run it on the Mac.
- The rest of the e2e suite wasn't run in the cloud (the owner's instruction): everything except
  the specs above, including review-legacy (now four saves with v24), the fix-layout and fixes-ui
  specs (eight of their tests fail in the cloud on `main` too), and the playthroughs.
- Cross-browser: real Firefox (142) and WebKit (26) pass on GitHub (`xbrowser.yml`); the cloud VM
  can't download them (Playwright's download hosts and archive.mozilla.org are blocked there).
- Multiplayer review (F13): `e2e/m29-lockstep.spec.ts` (now compares all 72 hours) and
  `e2e/review-legacy.spec.ts` (now loads the v24 save too); the first `xbrowser.yml` run's Firefox and
  WebKit results.
- Multiplayer (phase 4) on real devices: a Mac and a Windows PC in one city (online and peer-to-peer), Chrome with Safari, and a phone (the lobby, the room panel, joining by the invite link, pings and chat by touch); peer-to-peer across two different home networks (behind different routers); online rooms on Cloudflare, now live (a room kept overnight and reopened).
- Multiplayer (phase 4): Firefox. Playwright's Firefox doesn't launch on macOS 27 here, so the determinism test checks Firefox's engine through SpiderMonkey's shell; run `npm run xbrowser` with the Firefox project in a cloud session (Linux) or once Playwright's Firefox starts on this macOS, and try a shared city in a real Firefox window.
- Installing (sharing the game): in Chrome and in Edge, the main menu shows Install Citybloom a moment after it opens; it brings up the browser's own dialog, installing opens the game in its own window with your cities under Continue, the tab says it's installed, and the installed window has no Install button. In Safari the button shows File → Add to Dock; the Dock app opens without Safari's cities until one is exported and imported.
- Terrain and map editor (M24): how smooth dragging the terrain tool and the editor's big brushes feels (each pass rebuilds the terrain chunks under the brush); how a levelled terrace and a cut pass look close up; how a custom map's edge blends into the scenery beyond it (a sea painted to the edge fades out 400 m past it); the editor's labels and panels at 140 % interface size.
- Level crossings and trams (Phase 2 review): the barriers coming down and cars waiting behind them, and trams and cars sharing a busy avenue, at 60 fps; visible cars cost 0.3–1.2 ms a frame in the rail scene on this VM, where a slow frame runs up to 20 traffic steps (`renderStats.trafficMs`).
- Rail (M20): trams, trains and freight trains at 60 fps in a big city with several lines; how the tram wires, level crossings, stations and the freight yard look close up; whether cars following round the tram depot and crossings read well.
- Visible cars (M19): 360 cars following, queueing and going round roundabouts at 60 fps in a big city (`renderStats.trafficMs` in the debug panel should stay well under 1 ms); how the ring, the flyover decks and the ramp merges look close up.
- [x] The ~100k city at 3× speed: checked on a MacBook Pro M5 (High graphics), 60 fps in every view in Safari (its cap) and 100–118 fps in Chrome at 120 Hz; no per-building LOD needed (see "Real hardware" under Performance).
- Game shell: the main menu's slow orbit over the backdrop should be smooth; the three quality levels should look and perform distinctly; interface size 140 % on a laptop screen (the top bar drops the Jobs stat and city name when it would not fit).
- Landmarks and specialisation buildings (clock tower, wheel, sky needle, arch, hotel, mine, well, freight terminal, research park): how they look close up at full resolution, and the milestone banner's confetti at 60 fps.
- Disasters: frame rate with a tornado funnel and flood water on screen; whether the earthquake camera shake feels right at 60 fps.
- Audio: listen to the effects (build, zone, bulldoze, place, alert, siren) and the ambient bed over a busy street, woods by day and night, and from high up; check the mix and that nothing clips.
- Tilt-shift (menu → Graphics): frame cost at 60 fps and whether the blur strength feels right.
- Pedestrians at street level: frame time with 240 walkers.
- Graded roads (M13): how cuttings, embankments and civic pads look at full resolution (`node scripts/dev/earthshot.mjs` scene, or build a street over a hill on the highlands preset), and whether the road ghost's grade colours and the see-through ghost read well while drawing.
- Trackpad (M14): two-finger swipe pans, pinch zooms, ⌥/Alt + swipe turns and tilts, and Safari's rotate gesture; check that the automatic mouse/trackpad detection guesses right on a MacBook trackpad and a Magic Mouse, and that ⌘Z / ⇧⌘Z undo and redo.
- Published app (M15), once Pages is on: open https://pxwom6.github.io/CityBloom/ in Safari and Chrome; install it (Chrome's install icon in the address bar; Safari → File → Add to Dock); turn Wi-Fi off and open it again (it should start and play); after the next push to `main`, an open copy should show "New version of Citybloom · Reload" within an hour or on returning to the tab, and Reload should come back with your city under Continue. Check that the first launch picked High on the Mac (Settings → Graphics says what it picked) and the icon looks right in the Dock and the share preview (paste the link into a chat app).
- Scenarios (M18): the scenario screen's previews and the brief, goals and win screens at full resolution and 140 % interface size.
- Photo mode (M16): frame rate with depth of field and tilt-shift on (the lens pass costs two full-screen passes, 48 depth-aware taps a pixel) at Retina resolution; how long a 2× save takes (should be well under a second); whether the six grades and the golden-hour light look right on a calibrated screen; the follow camera's ride along a busy street at 60 fps.
- Big projects (M17): the five projects at each construction stage close up at full resolution (`node scripts/dev/projectshot.mjs`), and a match day's crowd of cars around the stadium at 60 fps.
- Frame rate while panning the overview and street presets (expect 60 fps).
- Fire/smoke particles and siren lights: check they read well and cost little at 60 fps.
- Visible traffic at 360 cars: frame time while panning (cars follow, queue and give way since M19).

# Light feet: what Step Inside costs a phone

The update brings walking and driving in your city, a room behind every door, jobs, friends in the street, a wardrobe, a
zoo, dressing up and sounds. This is what all of it costs the phone it is played on (an iPhone held sideways, a town of
20,000), against the game that is live, what was mended, and what was looked at and left.

It was measured twice: first the update as it stood at 49bf62ae, and then all of it, with the theme park, friends in
rooms and the bug fixes (`join-inside`, fd6743a4), which is what goes out. *Before* and *after* are that one and this
branch, unless a line says otherwise. The machines were busy with other work nearly throughout, so times are only ever
compared in pairs, taken turn about on the same spot; sizes and memory don't mind.

## What is fetched

Gzipped, as Pages sends it (`scripts/dev/download.mjs`, a production build, no service worker):

| | The bug fixes alone (5d313163) | Before | After |
| --- | --- | --- | --- |
| Before the menu | 1,583 KB | 1,677 KB, 45 files | **1,606 KB**, 41 files |
| Behind the menu, or the city: the kit's airports and depots | 0 | 0 | 19 KB |
| Before a city is on show | 147 KB | 160 KB | 162 KB |
| Behind the city | 182 KB | 195 KB | 195 KB |
| Kept for offline play | | | 2,312 KB |
| The second visit | 0 | 0 | 0 |

What is left of the 94 KB the update added is 23: the rules of the park, the zoo and what a town is about to do, in the
city's worker, which needs them at once.

What of it comes with the first use of each thing (`scripts/dev/partsizes.mjs`; *before* is 49bf62ae here):

| | Before | After |
| --- | --- | --- |
| The street | 157 KB | 157 KB |
| The first door | 410 to 700 KB (the rooms' part 346, and a zone's rooms 69 to 352) | **135 KB** (126, and one room) |
| Every door after | 0 to 352 KB | 9 KB (13 at the most, less where the furniture is known) |
| The wardrobe | 5 KB (35 without the street) | the same |
| A zoo | 16 KB | 16 KB, and 8 KB of the kit |
| Dressing up | 18 KB | 18 KB |

That was before the theme park and friends in rooms were joined. On the finished branch (a811f6cf) the street is 185 KB, and
on top of it come: the first door 148 and one room, friends 52, the park 63, the coaster's seat 41, the zoo 21, dressing up
17, the wardrobe 7.

- **The coaster's train** wanted one small sum from beside the builder's pieces, and brought all 236 KB of them with it: for
  the park (297 KB, now 63), for the seat (275, now 41), and for *every friend in the street*, park or no park (286, now 52).
  The sum has a file of its own (`src/models/kit/finish.ts`), and a build stops where any part but the builder has the kit.
- **The rooms** were five files, one a zone, and brought the whole outdoor kit with them (237 KB): partly for three small
  sums about settings, which are a file of their own now (`src/models/kit/settings.ts`), and partly for a helper of the
  bundler's that had ended up in there. Every room is a file of its own (`src/inside/rooms.ts`), fetched as somebody
  comes up to its door. The first try fetched the *builder* with the first door, for that same helper, and only the
  counting showed it: a build now stops where one late part brings in another (`late` in `scripts/vite-late.ts`), and
  `fileOf` there says what goes in which file where the bundler's own judgement won't do.
- **The kit** the game makes its buildings with came with the first download, all of it. Three shelves that no town begins
  with come with the first building that has something from them: the zoo's, the transport's (airports, depots), and the
  war's, which only what players build uses (`src/models/kit/latePieces.ts`). Only the worker of the built game has that
  smaller kit: the builder, the build and the tests have every piece, with the numbers it had.
- **The zoo's enclosures** were made on every phone behind the city, zoo or no zoo. They are made for a city that has a
  piece of one, or whose player picks one up.
- **The theme park's sums** (rides, tracks, what everybody thinks of them) were in the page's own file, because the city's
  rules reach them and the page reaches those; nothing on the page called them before there was a park. They are a file of
  their own now (`parkSums`), for the parts that show a park, build it and ride it. Where the park is, all the page needs
  from the start, is `src/sim/park/frame.ts`. No sum in `track.ts` or `ring.ts` changed. The same went for the check of
  what a friend's page orders, which only a room's host runs, and for reading a friend's save, which only a spy who got
  through needs (`src/late/dossier.ts`).
- **The rules of the city** that the page never calls are left out of it (`QUIET` in `scripts/vite-late.ts`): the bundler
  kept a file for every list made at the top of it. `main.ts` had brought in all of the sim for the name of the weekly
  challenge's town.
- A build stops where any of it comes back (`tooEarly`), and `tests/firstDownload.test.ts` looks for whole features among
  what `main.ts` imports.
- **The copy for offline play was short of a file.** What is only kept once it is used went by its name, and the file every
  building is drawn with is called `builder`, like the builder's part. A phone that lost its connection after the first
  visit could have been left with a game that doesn't open. It goes by what needs what now (`extrasAmong`).

## The way in

On an iPhone's screen with the page's CPU held back, a town of 20,000; in brackets the longest the page stood still
(`lightfeet.mjs times`).

| | Before, 4x slower | After | Before, 6x slower | After |
| --- | --- | --- | --- | --- |
| Down into the street, first | 2.5 s (748 ms) | 2.9 s (**217 ms**) | 2.8 s (924 ms) | 2.1 s (**276 ms**) |
| … and the next time | 1.8 s (140 ms) | 1.7 s (81 ms) | 2.0 s (368 ms) | 1.8 s (173 ms) |
| Through the first door | 1.9 s (277 ms) | 1.4 s (187 ms) | 2.7 s (362 ms) | 2.0 s (285 ms) |
| Through other doors | 1.4 to 2.0 s (146 to 309 ms) | 1.1 to 1.4 s (138 to 177 ms) | 1.6 to 2.3 s | 1.3 to 1.9 s |

- **The way down** stood still for forty shaders, asked for one after another as the first picture of the street needed
  them. They are asked for as the camera sets off, all at once, and made beside the page (`src/render/shaders.ts`,
  `src/street/ready.ts`); the ones the street alone uses are kept for the next time. The way down takes as long as its
  camera does, so what counts is that it moves.
- **At a door**, whoever is in a shop was found by asking for the whole neighbourhood's workplaces again for each of them
  (`openRound` in `src/client/peopleLife.ts`): 185 ms at four times slower.
- A room is fetched as somebody comes up to its door, so there is nothing left to fetch at the door itself.

## Memory

The page and the graphics chip together, in MB, quality *phone* (`lightfeet.mjs memory`, on an iMac; a run to run differs by
some 20). Thirty times down into the street, through a door, out and up again in the town of 20,000; ten times in the
one of 100,000.

| | 20,000: before | After | 100,000: before | After |
| --- | --- | --- | --- | --- |
| Over the city | 401 | 412 | 702 | 745 |
| In the street | 410 | 409 | 788 | 744 |
| In a room | 507 | **492** | 932 | **824** |
| Up again | 453 | **413** | 873 | **771** |
| Up, after 10 times | 458 | **396** | 915 | **762** |
| Up, after 30 times | 433 | **409** | | |

Nothing grows from round to round, before or after.

One run each, and the 43 MB more over the city of 100,000 were the moment of measuring. Three runs of each since, in turns
(26 December, on a MacBook with a load of 28 to 37, which memory doesn't mind): with everything collected and half a minute
gone by, the page holds 481 MB in the middle run of the live game before the update (474 to 522), 485 in the release (481 to
489) and 485 in `light-feet-2` (481 to 523), the chip 159 in all three. The same page goes from 613 to 522 MB in half a
minute by itself, as what opening the city took is handed back: read a row of this table to some 40 MB, not 20.

- **The pieces of the roads and zones** (`light-feet-2`): each road, junction and zoned block is kept on the page, to be
  merged with its neighbours again when one of them changes. Each had its normal and its colour at all three corners of every
  triangle, where they are always the same. They are kept once now (`GeoChunk` in `src/render/geoBuffer.ts`): 54 MB are 28
  in the city of 100,000, and 8 are 4 in the town of 20,000. What is drawn is the same to the last bit, checked by a
  fingerprint of every mesh on the ground in three saved cities, and the roads are no slower to build.
- **What else the page holds** in plain arrays, in the city of 100,000 (206 MB) and the town (78): blocks of buildings made
  and not yet looked at (60 and 15; they go to the chip when they are), what each building looks like (55 and 25), the
  zones (15 and 3), those pieces (28 and 4) and the ground (6 and 6).
- **Blocks of the city** seen close to stayed on the graphics chip as long as they were within reach, wanted or not: a drive
  all about town left 114 MB there in a town of 20,000 and 322 MB in one of 100,000. A phone holds on to 400,000 triangles
  of what isn't wanted now, and lets the longest unwanted go, one a frame (`SPARE` in `src/render/lodChunks.ts`): 83 and
  163 MB.

## The work of a frame

The page's own work, in ms a frame, with its CPU held back four times: the middle frame, and the slowest of twenty. Phone
quality, on the same spot looking the same way, two or three turns each (`lightfeet.mjs work`, the last run of each on the
finished build). The Mac had a load of 7 to 16 all the while and the same scene came out up to 2 ms apart from one run to
the next, so **no difference in this table is bigger than the noise**: it says the update's frames didn't get dearer, not
that they got cheaper.

| | Before | After |
| --- | --- | --- |
| Over the town of 20,000 | 4.3 / 6.5 | 4.2 / 6.3 |
| The busiest street, ten friends in it | 6.0 / 10.6 | 5.5 / 7.1 |
| A crossing at night in the rain | 5.4 / 9.8 | 5.4 / 7.4 |
| The busiest street, on the first visit | 5.6 / 7.9 | 6.9 / 11.5 |
| In a theme park, on the first visit | 7.9 / 10.7 | 8.1 / 11.2 |
| In the front seat of a coaster | 7.0 / 9.6 | 7.0 / 10.6 |
| Over the city of 100,000 at night | 5.7 / 8.7 | 6.1 / 9.0 |
| … dressed for a season | 6.9 / 9.1 | 6.7 / 8.7 |

The street and the park held 60 frames a second (one every 16.7 ms), before and after. The coaster had one every 25 ms; see
below. A room has no number from the finished build (the page was held back to a frame a second in that run); two builds
earlier it was 6.3 before, 5.4 after.

- **The 100k city at night** went from 42 to 51 ms with dressing up, on a busy Mac. That didn't come back: in two runs of
  pairs, dressing up cost 0.5 to 1.5 ms at four times slower, in either build.
- **The first visit to the street** looks about a millisecond a frame dearer than it was (four times slower), and later
  visits don't: seen in two runs, and small enough to be the noise. The likely cause is making the shaders ahead. What
  they were asked for with *inherited* from the city's own things, which showed in a profile as slower loops over the scene
  and is mended (`standIn` in `src/render/shaders.ts`); a second profile didn't show where the rest goes.
- **The page's own size** was asked for every frame, a dozen questions of the browser, because an iPhone may say late that it
  was turned round, or not at all (`light-feet-2`, `src/client/screenSize.ts`). It is asked every frame for two seconds
  after anything that may have changed it, and five times a second otherwise: a turn that nobody tells of is seen within a
  fifth of a second. The tests turn a page in Chromium and in WebKit with every event held back. It hasn't been tried on a
  real iPhone. (The page had next to nothing to lay out when it was asked: this is a small thing.)
- **What doesn't move** in the street had its place in the world worked out again every frame: 382 things, now 110
  (`src/render/atRest.ts`).

## The coaster's front seat (`light-feet-2`, for the update after)

A frame every 25 ms was two things at once: some of the ride at 60 a second, and the rest held at 30 by the game itself.
Nothing in the ride took too long. The gears a phone shifts through (`src/street/pace.ts`) had gone to one that draws
thirty a second and, as they do, stayed there: a second lap needed 4 ms of its 33. Two reasons:

- **A ride went on in the street's gears.** One busy moment on the way to the park and every ride after it was at thirty. It
  has its own now, from the first (`src/seat/gears.ts`): the picture gets coarser before it is drawn less often, and each
  round starts one gear up from the last.
- **A phone that needs a hair more than a sixtieth was taken for a screen that only offers thirty.** Its frames wait for the
  screen's next but one, all of them 33 ms apart, just as on an iPhone saving power; so it went straight to thirty past
  every lighter picture that would have come on time. Nothing is drawn for a moment, once, and what the screen offers
  meanwhile says which it is. That goes for the street too.

What a frame draws was counted on the way (`passBreakdown`, which had been counting no shadows at all): a fifth of the
picture and a third of the shadows was the cars of the whole city, 90 of them in the bodies made for standing next to, most
of them behind corners or behind one's back. Only those that can be seen are drawn now, past 200 m in the plain body the map
has (at 90 m one still saw a lorry lose its window). The country round the city is in squares, and those out of sight are
left out. (From over the city it stays one drawing: nearly all of it shows there, and the squares were seven drawings more
for a fourteenth of the triangles. `TerrainRenderer.inSquares`.) Triangles in a frame that draws its shadows anew, at three moments of the ride, thousands:

| | Before | After |
| --- | --- | --- |
| Out of the station (2 s) | 1,660 | 1,227 |
| Over the first hill (20 s) | 1,938 | 1,525 |
| On the way down (32 s) | 1,644 | 1,185 |

A friend beside one is a single drawing of 3,100 triangles, and its shadow.

Timed on 26 December on a MacBook made slow (the page's CPU held back four times, every drawing done six times over, a
screen of sixty): the release that went live (278b2494) and `light-feet-2` turn about, three rides each straight from the
city, at a load of 4 to 8.

| | The release | `light-feet-2` |
| --- | --- | --- |
| Frames in a ride's 30 seconds | 875, 1,715, 896 | **1,747, 1,771, 1,774** |
| A frame every … ms, the middle one | 33.4, 16.8, 33.3 | **16.7, 16.7, 16.7** |
| … and the slowest of twenty | 45, 25, 39 | **21, 18, 17** |
| The page's own work in a frame | 7.5, 5.8, 6.7 | 6.1, 5.4, 4.6 |
| Triangles, millions | 1.65, 1.26, 1.65 | 0.94, 0.85, 0.85 |

It gets there with a coarser picture: 1.25 pixels to one without shadows, where the release at thirty had 1.6 and shadows
part of the way. **How near that Mac is to an iPhone 13 isn't known**, and no phone has been tried: one that keeps up with
the finer picture stays on it. Dropping the shadows in the middle of a ride makes some shaders anew and held that Mac up for
a tenth of a second, once.

The first go at this was wrong, and only rides that began cold showed it: two of three were at thirty after all. When the
screen was asked what it offers, the chip was still busy with the frames it had been given, and held the first offers back:
17, 50, 33 and only then 17 ms, which was taken for a screen of thirty. It is asked now until the answer has settled (two
quick ones in a row, or four slow), and not at all if it has been seen to offer sixty; and a ride goes to thirty only when
most of its frames come late, not when a fifth do. Six cold rides of six were at sixty then.

**The city and the street** in the town of 20,000, four turns each at the same time (four times slower, nothing done over):
the page's work in a frame 2.2 ms before and after over the city, 5.9 before and 6.2 after in the street, which is the
noise; both at sixty in the street at the finest picture, with a quarter fewer triangles after (0.86 million for 1.14).

## From the icon to playing (`light-start`, after the update of 26 December)

What a player waits for between the tap on the icon and a city under their thumb, in WebKit as well as Chromium: two
engines, and two of the finds below were in one of them only.

**What was found, the biggest first**

- **Safari made a new player's buildings nine times over.** The kit's three late shelves (transport, war, zoo) imported the
  worker's own first file. WebKit runs that file a second time when a late one asks for it, and the empty copy took over the
  worker's messages, so the worker died with the first shelf that came and the page started another, eight times. Now all of
  the worker but its entry is a file beside it (`besideWorker` in `scripts/vite-late.ts`), and the build stops if a late
  file of **any** worker asks for that worker's first file (`workersOnce`). No other worker has late files today.
- **A building was fitted to its skyline's budget by working all of it out again after every change**, 3.8 times each part and
  up to six. `bakeModel` now keeps what each part gave and does again only what a change touches (1.1 times), to the same
  bytes: all 337 designs, the hand-made models and the war's hash as before.
- **The country beyond the map was worked out after the city had come**, twice for each point. It is begun while the page
  waits for the sim (`src/client/landBeyond.ts`), in slices of 8 ms, and is the same to the last bit on 13 maps.
- **The first picture's shaders were asked for and waited for one after another**, 24 of them. They are asked for together
  while the scene is put together (`GameRenderer.askForShaders`): 20 before the first wait, on a phone's graphics.
- **Coming back to any city started the design worker**, with the whole kit to read, though everything was on the device: a
  zoo's fifteen designs are never made without a zoo, and counted as missing on every visit.
- **83 files behind a city were fetched 194 times**, as the late parts share them (`had` in `src/client/later.ts`).
- **The town behind the menu came down twice on a first visit** (266 KB): the service worker fetched it past the browser's
  own copy. It asks whether the file is still the same.

**The way, step by step** (medians, A the live game and B this; turn about, three each; a page of 874 × 402 with a phone's
graphics on an M5 at a load under 5; to the first picture, in ms)

| Step | WebKit A | WebKit B | Chromium A | Chromium B |
| --- | --- | --- | --- | --- |
| Icon to the menu, first visit | 1,198 | 948 | 752 | 700 |
| … over a line of 12 Mbit/s, 60 ms there and back | 2,865 | 2,810 | 2,588 | 2,420 |
| Icon to the menu, another day | 942 | 794 | 641 | 491 |
| Menu to a city of 20,000 | 778 | 631 | 645 | 505 |
| Every building of a new city made | 6,976 | 2,954 | 3,350 | 2,896 |
| … workers started for it | 9 | 1 | 1 | 1 |
| Coming back to that city, all there | 627 | 465 | 448 | 364 |
| … workers started for it | 1 | 0 | 1 | 0 |

With the browsers held to the Mac's slow cores (two each, and they scatter, so a direction only): another day 4.6 to 2.8 s
in WebKit and level in Chromium (2.5 and 2.6), the first visit 5.4 to 4.4 and 3.5 to 3.0, the city 3.2 to 3.0 and 2.8 to 2.3.

A whole first visit in the iPhone simulator's own Safari: 2,690 to 2,416 KB. What has to come before the menu is as it was
(1,694 and 1,695 KB).

The street and a room were timed too: 1.74 s from the tap to the pavement the first time, of which the flight down is 1.7
by design (the street is made 0.1 s after the tap, 0.03 the next time); 1.26 s through a door, of which the walk in is 1.0;
0.46 out again and 1.1 up. Nothing is waited for there that is worth a change.

**Tried, and left**

- *The sim's worker started by the page's first line*, before its own code had come. It saved a round trip on a first visit
  and cost it on every later one in WebKit: the service worker hands files out one after another there, and the worker's
  1 MB went ahead of the page's own code (step one 25 ms, then 100 to 160). Taken back.
- *The map's own colours worked out ahead*: about 1 % of the way.
- *Making the sim's ground faster* (60 ms of a city's 780): it is the sim's, and has to stay as it is to the bit.
- *The street fetched behind every city*: its 125 KB are asked for as the finger goes down on Walk already, and most
  cities on a first visit never use them.

Kept by counts: `e2e/first-designs.spec.ts` (one worker makes every building; none on coming back), `e2e/quick-start.spec.ts`
(shaders asked for before the first wait, the country begun, no late file twice, one sim worker), and in `tests/`
`latePieces`, `landBeyond`, `later`, `offline`, `designs`, `kitDesigns`. Run the two browser specs in WebKit as well
(`playwright.webkit.config.ts`): the first find can't be seen in Chromium.

## Looked at, and left

- What every building looks like stays in the page's memory once made: giving it back would mean making it again at the
  next change of detail, which takes longer than the eye does.
- The kit's shelf of high-tech works (20 KB) and of offices (17 KB): no first town has either, but the menu's own town does.
- **The war in the sim's worker** (324 KB, a fifth of the first download): 36 of its 177 files, about 100 KB, are the war's,
  and a city in peace runs none of them. They stay. The war is called from sixteen places in `sim.ts` and from services,
  regions, scenarios and undo; its buildings stand in the same list as everybody's (`CIVIC`), whose order counts; and a city
  in peace goes to war in the middle of a tick, when a friend's region changes its rules (`startWar` in `region.ts`). A
  tick can't wait for a download, so every page of a shared city would have to stop at the same one until the last of them
  had its rules, and every replay and every test would open the city in two steps. That is a new way of starting the sim for
  6 % of the first visit, once: after it the page keeps its files.
- **The ground of the zones** is in the page's memory as well as on the chip, 1 MB in a town of 20,000 and 6 in one of
  100,000. Roads and buildings give theirs back, and are built again when the phone takes the graphics away for a while;
  the zones would need that too.
- Buildings behind the haze in the street are drawn with the rest of their block.

## For whoever is next

- `node scripts/dev/lightfeet.mjs memory|times|work --dist a,b --cities 20k` measures builds against each other as the
  owner's phone would play them; `best` in its lines is the least disturbed second. `parktown.ts` and `zootown.ts` make
  cities with a park or a zoo in them.
- `node scripts/dev/download.mjs dist --city --no-sw --metal` counts a first visit, `partsizes.mjs` every late part.
- A new late part: `src/late/<name>.ts`, a `Later`, and its name in `EXTRAS` if most cities never use it. A module two parts
  share that the page's own files happen to reach goes in `game` unless `fileOf` says otherwise.


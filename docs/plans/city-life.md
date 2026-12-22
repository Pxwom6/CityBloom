# City Life

The content update the owner picked on 22 December 2026 ("yeah do all please"): the game has deep systems and a whole
war, but nobody in it you would care about and nothing to celebrate. Six features, in the order below. The polish
update (branch `polish`, with the menu refresh) merges first; City Life is built on top of it on `city-life`, in three
pull requests: A (features 1, 2 and 5, all on the page), B (3 and 4, in the sim), C (6, new land).

Every rule of the earlier phases holds: the sim stays pure and deterministic (cross-browser test), old saves migrate
with a test, single player without these features used plays on as before, phones from the start, the frame and tick
budgets, nothing a player writes reaches another player before the owner approves it, Cloudflare's free plan.

## 1. Residents with names (page only)
- **People are worked out, not stored.** `src/client/people.ts`: a home building's households come from a hash of its id
  and the tick it was built (`born`), slot by slot up to its `pop`: a family name each, first names, birthdays, a face
  (a drawn toy head: skin, hair, hat, glasses). Their age follows the calendar; a child grows up, studies as the home's
  school seats say, works where the home's sampled trips go, retires. The same building always gives the same people on
  every page, so friends in a room meet the same neighbours, and it costs nothing until someone looks.
- **Tap a walker, a car or a home**: the inspector shows who it is (a face, a name, an age, what they do), where they are
  off to, what is on their mind (the home's real happiness factors, in their words), and the household.
- **Follow someone** (up to six, kept in the save's page part like the timelapse key): a card in a "People" panel with
  their diary, written from what really happens to their home and work (moved in, a new school opened nearby, power
  cut, a fire next door, promoted, laid off, moved away and where from), and a camera button that finds them.
- They leave when their building goes or empties; the diary says so kindly, and offers a neighbour.
- Never a real person's name on purpose: lists of ordinary first and family names from many places, no famous pairs.

## 2. The town newspaper (page only)
- At each month's close the page writes an issue from what happened: `src/client/paper.ts` ranks the month's events
  (chronicle, milestones, disasters, projects, elections, weather, war, budget swings, residents' complaints, followed
  people) and picks a front page: a headline, a picture taken with `GameRenderer.captureView` at the place it happened,
  two or three small stories, a weather box, small ads and letters from residents. Dry, funny, never cruel; war stories
  keep the game's rule that nobody is hurt.
- The paper has the town's name in its title and a style that ages with the city (a village newsletter, then a
  broadsheet). A newsstand (panel "Newspaper") keeps the last 24 issues on the device; big news puts a small paper
  notice on screen, never a pop-up. "Share" makes a PNG of the page (`shareFile.ts`).
- Templates are data (`src/data/paper.ts`) with a test that every template fills in with every kind of event.

## 3. Festivals and match days (the sim, save v35)
- A calendar of celebrations: New Year fireworks (January's first night), Blossom Day (April), Midsummer street fair
  (July), Harvest market (October), Winter lights (December), and Town Day on the city's founding month. Each comes
  every year; the mayor picks how big (none, small, big) in the City panel, once, and can change it; a big one costs
  more, brings more visitors (the visitors' trips of M10 and M23), lifts the mood round where it is held, and makes
  crowds and traffic for a night. The place is a park or plaza the player picks, or the best one.
- The stadium's match days exist (M17): they get a visiting team from a neighbour town, a result, a season table and a
  cup, a crowd's roar, and a line in the paper.
- `SimState.festivals` (absent until first held, so a city that never holds one is unchanged bit for bit),
  `src/sim/systems/festivals.ts`, data `src/data/festivals.ts`, commands `setFestival`, dice of its own stream.
- On screen: fireworks over the place, strings of lights, stalls, lanterns on the water, bunting on the lamps, crowds;
  each effect a cost switch and "Soften flashes" obeyed.

## 4. Life on the water (the sim, save v35)
- **Ferries**: a transit mode of their own on the water: piers placed on a shore (like the seaport's siting), lines
  worked out like trains' (`computeLines`), riders taken from the roads and bridges they save, boats drawn along a
  smooth water route that never crosses land.
- **Beach**: painted along a sandy shore like a park; busy in summer heat, empty in winter; land value and mood.
- **Marina and fishing pier**: small leisure civics on the shore with toy boats and anglers; the marina draws visitors.
- Swimmers, boats and ducks on lakes and the river as scenery (page only, by quality).
- A city without any of them is unchanged bit for bit. Dirty water empties a beach (the pollution that exists).

## 5. The sticker book (page only, plus the checks the sim already runs)
- From 14 achievements to about 60, in pages (Building, People, Money, Green, Getting about, Weather, Disasters, Trade,
  War, Friends, Making, Silly). The old 14 keep their ids. Checks the sim can make from state it has stay in
  `progress.ts`; the rest are page-side, kept in the browser, with progress shown ("412 of 1,000 visitors").
- A sticker book panel: a page of drawn stickers, silver outlines for what is to come, a peel-and-stick when one is won.
- Stickers unlock looks for your own screen: street lamp styles, bench and bin colours, car colours, bus liveries, roof
  tints, a flag for the town. Page only, never sent to anyone but as a choice id inside a shared room.

## 6. Two new lands (the sim)
- **Islands** (maritime, warm): a main island by the highway's causeway and others to reach by bridge and ferry.
- **Desert** (a new climate, arid): mesas, an oasis river, little groundwater (pumps are weak, the river matters), hot
  summers, rare storms with flash floods, cacti and palms for trees, oil.
- `TerrainGen` presets of their own: the four that exist stay the same to the bit (the terrain goldens), challenge maps
  and quick matches take the new ones where they fit, the map picker shows them, terrain colours by climate.

## Order of work
0. Foundation: save v35 with every new field and its migration, empty data files, protocol names, panel ids, so the
   features don't fight over the same lines.
1. In parallel: 1, 2, 5 (page) and 3, 4 (sim), 6 (terrain), each in its own worktree with its own files.
2. Join up: the paper reports festivals, ferries, stickers and people; stickers for each feature; tutorial tips and a
   Learn lesson; README, DESIGN, the balance and bench runs, the cross-browser test, a playthrough of all six.

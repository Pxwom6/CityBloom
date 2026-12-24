# Street jobs (Step Inside, step 2)

Things to do down in the street, on the player's own roads: a taxi ride, deliveries, a fire call, a cheeky robber. All of
it lives in the page: no command, no save, no hash. It joins the street as one part (`src/street/parts.ts`).

## The four jobs

| Job | What happens | How it ends |
| --- | --- | --- |
| Taxi | Somebody waves at the kerb. Stop by them, they hop in and say where to: a real building or a named street. Follow the arrows. A bump or a drive over the grass spoils their smile, dawdling shrinks the tip. | They always get there. Fare, plus a tip for quick, plus a tip for smooth |
| Deliveries | A real shop has pizzas, ice creams, cakes or parcels for up to three real homes. Whoever is at home waits by the kerb; a big button throws it to them from the moving car, and they catch it. | All delivered, or the time runs out and the rest goes cold: what was delivered still counts |
| Fire engine | Cheeky little flames (with faces) sit on a real building's front. If something in the city really burns, that is where the call is. Drive there, the hose comes out by itself, look at a flame to soak it. | All gone in a puff of steam. A real fire stays the fire service's, and the card says so |
| Robber | A toy robber on a scooter makes off with a shop's coins and loses them on the way. Drive through the coins, get beside the robber. He hops over cars, and tires. | Tagged: he says sorry, gives the sack back and waves. Or he gets away "this time", and the coins picked up count |

One go is 40 to 100 seconds, ends on a small card (stars, coins, best so far) and "Again" starts the next at once.

## Decisions

- **Every job comes with its own vehicle, at once.** On foot it drops out of the sky beside the player and they hop in. At
  the wheel already, theirs turns into it in a puff and goes on as it went (`StreetHost.swap`): whoever asks for the fire
  engine drives the fire engine. Nobody has to look for one, and the hat (taxi sign, boxes, blue lamp) says what any other
  car is doing for a job.
- **Arriving is stopping in the ring.** No button to press at the kerb: a thumb has enough to do.
- **Fail softly.** Only deliveries and the robber have a clock that can run out, and both pay for what was done.
- **Time is fair to the way**, not to the straight line: seconds over the roads at what a careful thumb drives, plus some
  for each turn and for setting off (`rules.ts`), measured against a driver made of sums in the real towns.
- **The clock waits in a queue.** Standing behind somebody is nobody's fault: no job's clock runs then. In a busy town that
  was what made one ride in five hopeless.
- **Coins, not dollars.** The city's money is dollars; pocket money is coins, so nobody takes one for the other.
- **A score is out of about a hundred whatever the distance**, so that a best score is skill, not a long road.
- **The job's clock is the page's** (seconds the player could act), so it goes on in a paused city, where the player can
  still drive, and stands while the page is hidden.
- **A place that goes away mid-job** (bulldozed by a friend, burnt, cut off) is swapped for another with a line that says
  so, and the clock starts again; with nowhere left, the job ends kindly with what was earned.
- **Small towns:** with three houses there are taxi rides between them or to a named street's end, "Nan's cakes" for want of
  a shop, and a fire to put out; a job nobody could do says in the list what the town needs first.
- **Nobody is hurt.** The robber can't be run over (he is tagged a car's length off), the flames have faces, no weapons.
- **Names** are first names of the jobs' own (`words.ts`), not claimed to be that home's residents. A district's name is
  typed by players, so no job ever says one; street names are the game's own.
- **The arrows go round a jam** if that is quicker: a road as full as it can be counts as half as fast, at that hour.
- **No about-turn into a queue.** The way looks at the cars beside the player: with the other lane full it goes on round
  the block, and gives the time for that.
- **The robber stays in town.** He never takes a highway, and rather a road with houses along it: followed out into the
  fields he was no fun at all.
- **The robber has no arrows**: his dropped coins are the trail, and the arrow by the words points at him. A wrong turn
  costs a coin or two and no more, for he dawdles when he is far ahead.
- **The big arrow floats over the player's roof** and points the way over the roads; it is gone while the robber is in sight
  ahead, for it would hide him. Smaller ones lie on the road itself.
- **The engine pulls up out of the way.** Hop out and it rolls on a few metres, or it would stand between hose and fire.
- **A caught robber hops to the kerb** to say sorry where he can be seen, his scooter left lying; the card stands to one
  side, so the wave, the balloons and the steam are seen beside it (upright: over the road, off the pedals).
- **What is said stands at the foot of the view**, as in a film: at the top it covered the arrow and the road. The engine
  that has no room to roll on is by the kerb further along in a puff, and the camera looks over a queue behind the player.
- **Hop out on the kerb's side** where there is room (`street.ts` `getOut`), for that is where all the jobs are.
- **Deliveries give a quarter more than the way takes.** With half as much again a careful driver used 0.4 of the clock:
  no race at all.
- **One car a job.** Giving up leaves the player at the wheel of what they drive, without its hat.

## Where things are

| File | What |
| --- | --- |
| `src/street/jobs/types.ts` | a stop, the player as the rules see them, a job, its events, its result |
| `cityMap.ts` | the roads: kerbs, ways over them (lane, corners, seconds), how high the pavement is; `Follow` |
| `choose.ts`, `offers.ts` | who wants what, where; who waits by the kerb round the player |
| `rules.ts`, `arrive.ts`, `queue.ts` | every number; stopping in the ring; standing behind somebody |
| `taxi.ts`, `delivery.ts`, `fire.ts` + `hose.ts`, `chase.ts` | the four |
| `best.ts` | the purse (`citybloom.streetJobs` in this device's storage), cleaned as it is read |
| `words.ts`, `icons.ts` | everything said, every picture |
| `jobs.ts` | the part: runs all of the above each frame |
| `scene.ts`, `folk.ts`, `vehicle.ts`, `front.ts`, `sound.ts` | what is seen and heard |
| `pilot.ts` | a plain driver, for the tests and the pictures only |
| `src/ui/street/JobView.tsx`, `styles/street-jobs.css` | the button, the list, the line, the card |

- **The garage's taxi, fire engine and police car** go in the table at the top of `vehicle.ts` (`RIDES`); one that has a
  sign or a lamp of its own needs no `Hat` for that job (`wearHat` in `jobs.ts`; a delivery's load still does).
- **Tools:** `npx tsx scripts/dev/streetjobs.ts <save> [seed] [rides]` drives rides and says how long each took of its
  par; `node scripts/dev/streetjobshot.mjs <out>` plays all four in a browser and takes pictures of each.

## The sounds (`sound.ts`, `jobSound(bus, name, how)`)

Each has a small stand-in made of tones until better ones come; `how` is a count.

`start` a job is taken · `aboard` somebody or something is in · `ouch` a passenger is bumped · `coin` picked up or
counted out (`how` climbs) · `throw` a parcel flies · `cheer` caught, or a fire out · `hurry` little time left · `boing`
the scooter hops · `giggle` the robber is cheeky · `hiss` water on a flame (several a second) · `out` a flame goes
pfft · `siren` nee-naw, twice, on the way to a fire · `done` the card, won · `away` the card, not won · `press` a button.

## Measured

By the plain driver among the town's own traffic, on the jobs' own clocks (24 December, after the lane guide):

- Taxi rides: seven in each of three towns paid 45 to 100 coins, two in three of them 75 or more, none hopeless
  (a bare fare is 40).
- Deliveries used 0.33 to 0.86 of the clock over six rounds in the town of 20,000, 0.41 in the middle. The driver never
  hesitates and never misses a throw; somebody who does has less to spare.
- The robber was caught in four of four, after 30 to 48 seconds, with 35 or 36 coins picked up.
- A frame of the jobs took 0.05 ms on the Mac (the longest of 240: 0.2 ms), which was busy at the time.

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

- **Everybody can be served in whatever car they are in.** On foot, the job's own vehicle drops out of the sky beside the
  player and they hop in. Already at the wheel, their car gets the job's hat (taxi sign, boxes, blue lamp): nobody has to
  look for the right car, and it works before the garage's own vehicles are here (`jobs/vehicle.ts`, one table).
- **Arriving is stopping in the ring.** No button to press at the kerb: a thumb has enough to do.
- **Fail softly.** Only deliveries and the robber have a clock that can run out, and both pay for what was done.
- **Time is fair to the way**, not to the straight line: seconds over the roads at what a careful thumb drives, plus some
  for each turn and for setting off (`rules.ts`), measured against a driver made of sums in the real towns.
- **Coins, not dollars.** The city's money is dollars; pocket money is coins, so nobody takes one for the other.
- **A score is out of about a hundred whatever the distance**, so that a best score is skill, not a long road.
- **The job's clock is the page's** (seconds the player could act), so it goes on in a paused city, where the player can
  still drive, and stands while the page is hidden.
- **A place that goes away mid-job** (bulldozed by a friend, burnt, cut off) is swapped for another with a line that says
  so, and the clock starts again; with nowhere left, the job ends kindly with what was earned.
- **Small towns:** with three houses there are taxi rides between them or to a named street's end, "Nan's cakes" for want of
  a shop, and a fire to put out; a job nobody could do says in the list what the town needs first.
- **Nobody is hurt.** The robber can't be run over (he is tagged a car's length off), the flames have faces, no weapons.
- **Names** are first names from `src/data/people.ts`, not claimed to be that home's residents.

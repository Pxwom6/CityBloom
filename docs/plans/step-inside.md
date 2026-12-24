# Step Inside

The content update after the new buildings: go down into the city you built. Approved by the owner on 24 December 2026,
all of it, in this order.

1. **Walk and drive.** Drop in anywhere as a little toy person, walk about, hop into a car, a bus, a tram or a boat.
2. **Jobs.** Taxi, fire engine, deliveries, chasing a robber, all on the player's own roads.
3. **With mates.** Friends in a shared city see each other on the street; walking round a friend's city; races, hide and seek.
4. **Theme park.** Lay out a rollercoaster, rides and stalls, set the ticket price, ride it from the front seat.

Mixed in, each on its own: silly disasters (a UFO, a giant duck), maps shared with a code, a zoo. Kept for the update after:
metro, tunnels, traffic lights.

## Rules for all of it

- **It must run on the owner's iPhone, held sideways.** That is where it is played most. Street level is the dearest view
  the game has, so the first thing step 1 does is measure it; the rest is built on what the numbers allow.
- **A picture of the city, never a hand on it.** Walking and driving (step 1) and jobs (step 2) live in the page: no command,
  no save, no hash, nothing in the sim. Only the theme park and the extras change the sim, with a save version and a test.
- **The game above is unchanged** for whoever never steps in: the first download, the menu, the frame times and memory. The
  street is a late part (`src/late`), fetched when first wanted.
- **Toys, and nobody is ever hurt.** People hop out of a car's way, cars bump like toys, the player can't fall for ever, drown
  or get stuck. No weapons at street level, also in a city at war.
- **One look, one set of rules on the road.** The player's car is a `Mover` to the others (`src/render/roadFlow.ts`): they
  brake for it, wait behind it and never drive through it.
- **By touch, by keys and mouse alike**, upright too, with left-handed players and those who want less movement
  (`src/render/calm.ts`) thought of. Every button 44 px, clear of the notch and the home bar.
- **The browser's Back, Escape and one always visible button** go back up to the city, to where the camera was.

## Step 1, walk and drive

- **Going in:** a person to drag or tap on to the map (by a button in the tool bar's row and in More on a phone), "Walk here"
  on a street's inspector, "Drive" on a tapped car. The camera glides down; the interface folds away to what the street needs.
- **On foot:** walk, run, a small jump, and look round; the camera behind and above the shoulder, pulled in where a wall is in
  the way, never inside a building or under the ground. Kerbs, slopes, bridges, stairs of earth, piers and beaches are stood on
  where they are drawn (`world.ground`, road decks). Walls stop you and let you slide along; a building's shape near the ground
  is worked out from its model once per design, not from its lot, so gardens, yards and arcades can be walked into.
- **At the wheel:** tap a car to hop in (its own driver "hops out and waves"); throttle, brake, reverse, steer, horn; grip and
  weight like a toy car, fast enough to be fun and slow enough for a thumb. Off the road is allowed, slower. Buses, trams (on
  their rails) and boats after cars, each only if it feels good.
- **By touch:** the left thumb's stick appears where it lands, the right thumb looks round, two or three big buttons. Two
  thumbs at once never zoom the page. A first time shows it in one card with a drawing, no more.
- **The city goes on** round you at the speed it had (1x if it was faster), and may be paused: then the traffic stands and you
  can still walk through the still picture.
- **Sound:** steps on grass, stone and sand, an engine, a horn, doors, and the street's own sounds near by.
- **Ready for steps 2 and 3:** who and where the player is, is one small plain record (`StreetSelf`: place, heading, speed, what
  they are doing, what they drive, their colours), written by one place, so a job can read it and a room can send it.

## How it is done
_Filled in by each step: the code map, what was measured, what was decided and why._

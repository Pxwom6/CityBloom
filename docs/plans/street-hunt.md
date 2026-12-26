# Step Inside, played by hand: what turned up

Played by touch (Chromium on Metal at 844x390 and 874x340, notch and Safari's bars stood in for) with
`scripts/dev/streetplay.mjs`, which keeps a page open and takes orders over HTTP. Branch `street-hunt`, from `d83a1c6a`,
and since 25 December on `join-inside` at `49bf62ae`: all the vehicles, the wardrobe, the rooms and both co-op parts.

## Mended

| What | Where | How bad |
| --- | --- | --- |
| In a shared city the friends' button lay right over Jobs, which could hardly be tapped (the joined branch measures its place now) | `mates.css`, `JobView.tsx` | high |
| City, Jobs, its list, Done, Again, Stop, the friends' buttons and a room's Out, Next door and bells did nothing while the other thumb was down (a phone makes no click for a second finger) | `src/ui/taps.ts`, `StreetView.tsx`, `Room.tsx` | high |
| Go or the brake held while hopping out (the fire job hops out by itself) stayed down: the next car drove off alone or would not go | `StreetView.tsx` | high |
| Braking for a passenger's ring and holding the brake went straight into reverse: the stop never counted. The car now stands half a second first | `car.ts` | high |
| On a bank steeper than about one in two (a bus: one in five) a vehicle sank into the ground, up to two metres, and stuck there; none could drive up one | `car.ts` | high |
| With a wall behind the car the camera sat in its boot and nothing could be seen; it goes up over the roof and looks down | `shoulder.ts` | high |
| A car shut in between porches was never set back on its road if its driver tried backing out as well | `car.ts` | medium |
| Set down on a short street half a metre from a lamp post that filled the picture | `landing.ts` | medium |
| A lamp post between the camera and a standing car hid it | `shoulder.ts` | medium |
| In Safari's short window a job card's Done and Again were cut off, and the fourth job in the list | `street-jobs.css` | medium |
| A big button held for over 0.9 s counted twice (hop in, then out) | `StreetView.tsx`, `Room.tsx` | medium |
| Your own last vehicle, left in the lane, stood in front of the next one for ever while you were near it: job after job ended there (v34-coast, four in a row) | `street.ts` | medium |
| Rain and snow were heard in the street and never seen: the city's drops are dozens of metres apart down there | `weather.ts`, `renderer.ts` | medium |
| Whoever had a job on when a friend's race began raced behind the job's bar and by its arrows; the job makes way now | `mates.ts`, `jobs.ts`, `parts.ts` | medium |
| After dark the headlamps of a car standing between the camera and you hung in the air as two white balls: the car fades there, its lamps did not | `vehicleLights.ts`, `street.ts` | small |
| "Lift me out" was there for half a second before a wedged bus leapt by itself: nobody could tap it (now a second and a half) | `garagePart.ts` | small |
| A friend clears the house you are hosing: its flames stayed in the air and had to be put out one by one | `fire.ts` | small |
| Up to the city in the middle of a job lost it without a word. It waits now: whoever is in the taxi, the pizzas and the fire are there at the next visit, with time enough from wherever that is | `jobs.ts`, `taxi.ts`, `delivery.ts`, `fire.ts`, `chase.ts` | medium |
| A house on fire (the city's own fire, or the one you are hosing) said "Go in"; its door says why not now, and whoever is inside when it catches is out on the pavement, laughing | `entry.ts`, `stage.ts`, `jobs.ts` | medium |
| Out in the middle of a river there was no way out of a boat: "To the bank" takes both to the nearest | `bank.ts`, `garagePart.ts` | medium |
| A fire engine crawled behind a queue for minutes. Cars pull aside for blue lights as they do for the city's own, the engine goes between them, and leaps after two tries (Ashton at its busiest: 61 seconds standing in six minutes, now 1) | `roadFlow.ts`, `guide.ts` | medium |
| A friend's name lay under a button or a card at the edge | `tags.ts` | small |
| Walking into a low planter, the feet stood in it | `body.ts`, `walker.ts` | small |
| Under a flyover the sign named the road overhead, a job's arrows began on it, the car's own lane could be the wrong one of the two, and the traffic below stopped for whoever stood above | `src/client/roadAt.ts` (new), `guide.ts`, `landing.ts`, `cityMap.ts`, `roadFlow.ts` | medium |
| A car called to a road more than four metres higher up the bank stood at sea level, under the ground; one set down by the kerb on a slope could too | `car.ts`, `street.ts`, `jobs.ts` | medium |
| A friend whose line dropped at the count stood on the grid until it was back, seconds after the others: a game is off by the clock now, the same moment for everybody | `relay/streetGame.ts`, `mates.ts` | medium |
| The same drop put their watch in the race nine seconds back | `mates/roomClock.ts` (new) | medium |
| With Go held in a queue before a full road the car stood for up to 14 seconds (Town20k, three drives of three): after nine it goes by, as the long ones did | `guide.ts` | medium |
| At night the lamp of a car that had faded from the picture hung in the air as a white ball | `vehicleLights.ts` | small |
| What is said slid over the pedals as it faded | `street.css` | small |
| Nothing in the theme park stood in anybody's way: rides, stalls, a coaster's platform, the fence and its hedges were all walked through | `src/street/parkSolid.ts` (new), `cityPlace.ts`, `parkPicture.ts`, `parkGround.ts` | high |
| Shut in for good (but for City): a ride, a stall, a hedge or a zoo pen that a friend builds, or takes back out of the bin, over whoever stands there. They are set down beside it, and told | `parkSolid.ts`, `cityPlace.ts`, `street.ts` | high |
| Put off a coaster because somebody took it away: the reason was a notice of the map's, which the street doesn't show | `src/seat/seat.ts` | medium |
| The same of everything else that goes up round somebody, and most of all in one's own growing town: whoever stood on a building site as the house was finished was shut in (317 of the 351 buildings of v21-highlands do it), on foot and on hopping out of a car. One rule for all of it now: can they walk out of it by the stick alone? If not, they are set down beside it and told | `src/street/shutIn.ts` (new), `cityPlace.ts` | high |
| In the theme park feet stood 15 cm deep in the paths, on grass by the sound of it, and grass grew through them | `parkGround.ts`, `cityPlace.ts`, `lawn.ts`, `underfoot.ts` | small |
| The guests of the park and the zoo's visitors were plain blocks without a face close up, and walked through the player: near by the street draws them as it does the passers-by, so they step aside and wave back | `crowd.ts`, `parkFolk.ts`, `zoo.ts`, `people.ts` | small |
| The page closed while down in the street within five minutes of opening the city: what was built since was gone, because no autosave had been due. Going down keeps the city first | `src/game.ts` | medium |
| The picture stood still for a moment on coming up to a park with teacups or a carousel, while the ground they sweep was worked out: 450 ms in one frame with the processor slowed four times, now 55 | `src/street/parkSolid.ts` | medium |

Tests: `tests/streetGaragePart.test.ts` (to the bank), `tests/streetTags.test.ts`, `tests/streetIndoors.test.ts` (a house on fire),
`tests/streetHunt.test.ts` (the planter, blue lights in traffic), `tests/weatherLook.test.ts` (the box they fall in), `tests/streetGaragePart.test.ts` (the wedged bus's button), `tests/streetJobs.test.ts` (the
house cleared under the hose), `tests/streetHunt.test.ts` (landing, camera, brake, shut in, steep bank: each fails on the old code) and
`tests/streetShutIn.test.ts` (out of every building of three towns, and nobody who only walks about is taken for shut in),
`tests/autosaves.test.ts` (kept on the way down), `tests/park/onfoot.test.ts` (the park's paths underfoot, the grass, the guests handed over), `tests/park/walk.test.ts` (every ride, stall, coaster platform and pen, and the gate, on foot; out of each of them), `e2e/park-seat.spec.ts` (stopped beside the gate, told why they are off a coaster),
`e2e/street-hunt.spec.ts` (the second thumb, Go held while hopping out, one's own car left in the lane, a job's card and list in the short window, a clinic that goes up round them). `e2e/street-mates.spec.ts` now also asks
that Jobs isn't covered by the friends' button and that a race ends a job.

## Seen, not mended

- On a wide road with a bus or a tram in the kerb lane there is no room between: a fire engine leaps over it, as it did.
- Decided here, and easily changed: a job is kept for one visit of
  this page only (not in the save), and "Knock" stays on a burning house's door so that somebody says why.

- "Call a car" deep in the theme park, with no road within 40 m, drops it among the rides. It drives out at the gate: left as it is,
  for the fun of it.
- A car round which a building or a pen goes up stays in there. Whoever hops out is set down outside, and calls another.

## Played, and found sound

- Every job to its end: taxi, deliveries, fire, robber, forty in a row on the joined branch (two rounds each in v34-coast, v21-highlands,
  v21-lakes, Ashton and Town20k), all finished, after some forty before it; hopping out in the middle and calling another car; the road or the
  house cleared in the middle of it.
- Doors: homes with bells, school, clinic, fire station; the building cleared while inside (Out still works, you stand on the grass), or
  set alight; a night and a snowfall while inside.
- Through a door in the middle of a job: it waits, as it does up in the city.
- Two friends: driving and walking, a race called with a job on, one who closes the page in the middle of it.
- A paused city stays paused: money, clock, camera and speed the same after a trip. Ten trips: memory and geometries level.
- Turning the phone, putting it away with Go held; notices stay out of the street.
- Rain, snow, a storm and the night by eye. A car driven at the river (it turns along the bank), a motorboat out and back up to the city.
- A brand-new map with nothing on it (jobs say what they need), the river on foot, the edges of the map.

- A hamlet of one street and 64 people: all four jobs, and off the end of the road.
- On the joined branch: every vehicle of the garage (go, brake, hop out, in again); one door of each of 60 kinds of building, in five cities;
  the wardrobe opened with the other thumb on the stick or on Go (they stand meanwhile, and nothing stays pressed), at 874x340 with the notch;
  a bus, a dustcart and a fire engine turned round at a dead end with Hop out, a job or City pressed while they are in the air.
- Two friends with one page 25 times slower (14 frames a second): both see each other where they are; that phone in a pocket for 17 seconds: its
  player stands, the city goes on, and it has caught up within four seconds.
- Twenty minutes on end in Town20k at the phone's quality: 60 frames a second throughout, memory 29 to 41 MB, level from the tenth minute on.
- WebKit: the fourteen browser tests of the street, the rooms, the jobs and the thumbs.

- Flyovers, an overpass, ramps up and down, and the street under them (there are no tunnels in the game; under a flyover is the
  nearest thing): cars, a bus, on foot along the railing (it holds), a car called up there, coming down on it from the city.
- A poor line between two friends (a delay, jitter and drops put between the pages and a local relay): at 150 and 400 ms there and
  back a friend's car goes evenly on the other's screen (no step back, no jump over a metre in four seconds of driving), 5 to 9 m behind the
  truth; ten seconds of nothing, and a line cut, while driving, with a job each and in a race: all goes on, and is right again
  within two seconds.
- Two friends in WebKit: walking, driving, the friends' card, a race.

- The theme park, built by thumb in Ashton (the gate offered first, four rides and stalls, a coaster): in at the gate, up to each,
  "Ride it!" to the end with the photo, off in the middle, the browser's Back, at night, with a job on (it waits); the ride, the
  coaster and the whole park cleared and taken back while standing in it and while riding.
- The zoo, built by thumb: the gate, four pens, the keeper, the snack stall; each from the street by day, in rain and at night, and "Walk" over
  each pen sets you down on a street, never inside.

- Two friends in the park and the zoo: one builds, clears and undoes a clinic, a fire station, a police station, a shop and the lions over
  the other, on foot and in a car; "Ride with Ada"; the coaster taken away under her, and why on her screen.
- A road through the park or a pen is refused in words; one laid under the player's feet lifts them on to it, and its undoing sets them down;
  the street before the gate cleared: the park stays, and its rides run.
- No money: "Not enough money" where it is to be built, and riding goes on. Snow over the park and the zoo, on foot and on a ride.
- The page closed in the middle of a ride: Continue has the park, the zoo and the money as they were.
- What the park, the zoo and their guests cost a phone, with the processor slowed four times: under a millisecond a frame, as in any street;
  the way out of something that goes up round the player, 10 ms at the most.
- WebKit: a park built by touch, in at its gate, a ride, thrown off it, the carousel built over the player.

## What a solid park costs

A ride's shape is worked out once, as somebody comes within ten metres of it (one a frame further off). The teacups took 107 ms
of a busy Mac at that moment, the dodgems 45 and the carousel 31: every corner of a cup was taken round with the cup, and each
of those places round with the plate. A cup goes round once now, and its outline round with the plate (`withSwept` in
`src/street/parkSolid.ts`): 3, 5 and 14 ms, and the same walls to the centimetre. The big wheel, 17 ms, is the dearest left.
In a park, on foot, the page's own work a frame is what it was before the park was solid (9.9 and 9.2 ms in the middle, with its
processor held back four times, on a Mac with a load of 30: the difference is noise).

## Still to play

A real iPhone.

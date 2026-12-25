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

### Step 1: what the street costs (measured first, 24 December 2026)

`npm run build:test && node scripts/dev/streetprobe.mjs [--city f] [--hours 13,22] [--pace walk,run,drive] [--throttle 4]`
opens a saved city as the owner's phone would (874 x 402, the Phone graphics) with the CPU slowed, moves the camera
2.4 to 3.4 m above the pavement or the lane, and times every frame. On this Mac's graphics, uncapped, while three other
agents worked (so the worst figures are pessimistic):

| City, CPU 4x slower | Work a frame, middle / 95th / worst | Calls | Triangles |
| --- | --- | --- | --- |
| 20k residents, 13:00, walking and driving | 2.8 / 4.7 / 15 ms | 100 | 0.94 M |
| 20k, CPU 6x slower, day and night | 6.7 / 10 / 29 ms | 96 | 0.92 M |
| 100k residents, 13:00, walking and driving | 7.1 / 11 / 41 ms | 143 | 1.83 M |
| 100k, 22:00 | 6.0 / 9 / 38 ms | 137 | 1.84 M |
| 100k with shadows | 7.3 / 10.5 / 36 ms | 262 | 3.09 M |

- **It holds.** A steady 30 leaves 33 ms, 60 leaves 16.7; the middle frame needs 3 to 7. Down in the street the frustum
  sees a sector of the city, and Phone hands near models over at 73 to 99 m already, so street level is lighter than the
  city view (the Phone target is 250 calls and 2.5 M triangles).
- **What is dear is not the drawing but the pauses**: a 128 m block of near models put together in one go is 15 to 40 ms
  (4x slower), and arriving somewhere new builds several at once (100 to 300 ms). So: `LodChunks.slice`, a chunk that is
  not missing from the picture is put together a few buildings a frame, the nearest first, the old mesh standing until the
  new one is done; and the glide down is when the blocks round the landing are made.
- **Shadows** as the map has them double the calls and add 1.2 M triangles. Down here only what stands within 45 m needs
  one: tried back to back on the 20k city (CPU 4x slower, the Mac busy, two rounds each way), that costs 40 calls,
  0.35 M triangles and about 1 ms a frame (3.4 to 4.4 ms walking, 3.9 to 4.2 driving, middle frame), and does more for the
  picture than anything else tried. So a phone has them on in the street whatever its settings say, and a gear without
  them, with a soft round patch under whoever moves, for one that can't keep up (`pace.ts`).

**The real thing, once built** (`streetshot.mjs … --throttle 4 --do "wait 2; time 8 run; car; time 10 go"`: the player
running and then driving, tufts, stones, people and near shadows and all, 874 x 402, Phone, the CPU 4x slower, the picture
held to 60 a second, this Mac's graphics):

| City | On foot: work, middle / 95th / worst | At the wheel | Calls, triangles | Frames that came late |
| --- | --- | --- | --- | --- |
| 20k residents | 1.4 / 2.0 / 6.1 ms | | 162, 1.68 M | none of 480 |
| 100k residents | 2.4 / 5.0 / 7.4 ms | 3.1 / 6.6 / 12 ms | 131 to 209, 1.9 to 2.7 M | none of 1,080 |
| The menu's town (hills) | 2.3 / 4.4 / 8.6 ms | 1.8 / 3.1 / 4.6 ms | 99 to 150, 0.95 to 1.5 M | none of 1,080 |

What a phone's own graphics chip makes of it nobody here can measure: that is what the gears are for.

**For whoever never steps in** (`download.mjs --no-sw --city`, against `new-buildings` ad8a9e33): 4 KB more before the
menu (1,562 KB for 1,558, gzipped) and 1 KB more before a city (146 for 145). The street's own part, 43 KB, is fetched the
first time somebody goes down, and what it made is given back when they come up (`e2e/step-inside.spec.ts`).

### How it is put together

`Game.goDown({x, z, car?})` fetches the late part (`src/late/street.ts`, behind `STREET` in `src/client/streetPart.ts`)
and makes a `Street` (`src/street/street.ts`), which is `game.street` until the camera is back up. While it is there it
moves the player once a frame (`Street.frame`, called by `Game.frame`), stands the camera (`CameraController.eye`) and
`TownApp` draws `StreetView` (`src/ui/street/`) in place of the city's interface.

| File in `src/street/` | What it is |
| --- | --- |
| `solid.ts`, `place.ts` | The shape of anything near the ground from its triangles (floors, walls), and `Place`: the three questions a body asks of where it is. `SolidPlace` makes one of any solids: a room |
| `cityPlace.ts` | The city as a `Place`: ground, roads, bridges, buildings, trees, lamp posts, vehicles |
| `body.ts`, `walker.ts`, `car.ts` | Sliding along walls; a person on foot; a car. Pure sums on a `Place`, no city, no screen |
| `shoulder.ts`, `glide.ts`, `seeThrough.ts` | The camera behind them, brought in by walls; the way down and up; vehicles in between, seen through |
| `controls.ts` | Two thumbs, keys and mouse, all into one record |
| `guide.ts` | The lane ahead of a car with nobody steering: along its road, round bends, on over junctions, round at a dead end |
| `toys.ts`, `people.ts`, `cars.ts`, `puffs.ts`, `blobs.ts` | What is drawn: people and cars close up, leaves, soft shadows |
| `lawn.ts`, `stonework.ts` | Tufts and flowers near the feet; courses, a coping and ivy on the plinths lots stand on where the ground falls away |
| `pace.ts` | How sharp, how often and with or without shadows a phone draws: it starts at the finest and shifts down until frames come on time |
| `doors.ts` (and `src/models/kit/doors.ts`) | Each design's doors, read from its recipe when the game is built |
| `self.ts` | `StreetSelf`: who the player is down here, written by `street.ts` alone |
| `sound.ts` | The sounds |
| `parts.ts` | The way in for everything else |

### How it drives, and what was decided

`npx tsx scripts/dev/drivepath.ts [out.svg]` prints these and draws the paths. A toy, not a simulator: quick off the mark,
stops at once, never spins.

| | |
| --- | --- |
| From rest to half its 25 m/s, and to 95 % | 1.1 s (8 m), 3.6 s (56 m) |
| Brakes from there | 0.9 s, 12 m |
| Turning circle at 4 to 8, 12, 18 and 25 m/s | 4.6, 9.6, 22 and 42 m |
| A trembling thumb, straight on for 72 m | at most 0.15 m off the line |
| Turning at a junction, right and left | 0.5 and 0.9 m off the new lane's middle |

- **Nobody steering, it keeps to its lane** (`guide.ts`): a child who only holds Go gets a tour of the town. The stick has
  the last word at once; a car steered off the road by hand goes straight on, one that came off it by itself goes back.
- **It works its own way out**: nose against a wall it turns where it stands towards its lane, and after 1.3 s rolls back a
  little and tries again, further each time. Reverse exists; nobody needs it.
- **In the traffic with only Go held** it keeps behind whoever is in front, and waits its turn in a queue (14 s at most);
  behind one that stands there alone it waits 3 s, then backs out and goes round: to the left, or over the pavement, or
  straight on if it has gone. Ten seconds within 6 m, queues apart, and it hops back on to its road, as a toy may: 0 to 3
  times in 200 s in four towns, in which it covers 1,990 to 3,010 m.
- **A called car parks half on the kerb, ahead of the player and in view**, clear of lamp posts: in the lane it held up the
  traffic. One left in a lane is driven home after 7 s with nobody near.
- **Doors are read when the game is built** (`virtual:citybloom-doors`), from the recipes: the packed models only hold
  triangles, and finding a door among those on a phone would be guesswork.
- **Cars stand on fat wheels** that show from behind, with a dark patch right under them beside the sun's own shadow:
  with thin wheels tucked under the body there was road between a car and its shadow, and it seemed to float.
- **The camera swings round posts and trunks** (at most 43 degrees, to the nearer side, and back), so that nobody is
  behind a lamp post and they stay where they are in the picture; the stick's "on" doesn't swing with it. Walls bring it in.
- **A vehicle between the camera and the player fades away** as a whole, in dots, as long as it stands there
  (`seeThrough.ts`; a car that waits behind somebody in the road used to fill the bottom of the picture, and a hole cut in
  it left its roof). Any new close-up vehicle's material goes through `seeThrough(material, its matrixWorld)`. A person who
  stands in its way isn't drawn.
- **On a phone held upright** the camera stands a fifth further back, all but behind them, and looks a little lower: the
  picture is narrow and high.
- **Shadows have an allowance of their own down here** (`Lighting.closeUp`, `CitySunShadow.lean`): the map's, 0.3 m along
  the light and 0.4 m up, is nothing from the sky, and in the street it took a car's bumper and a person's shoes out of
  their own shadow. Here it is a texel and a half of each cascade.
- **A thumb counts from when it is set down**: also while the camera is still on its way down, held quite still
  (`Controls.wait`). The pad once began to listen after the first picture, and a thumb set down before that was lost until
  it was lifted.
- **Trains stop for nobody**: whoever stands on the track as one comes by hops off it (`trains.ts`).
- **Dull grass was November**: the saved city's own season. In spring the lawns are the map's bright green down here too;
  a design's tufts take its own lawn's colour.

### Joining in from outside (jobs, vehicles, friends, sounds)

**A part** is a function added to `PARTS` in `src/street/parts.ts` (one line in the list, the rest in your own files).
It is called when the player comes down, is given the `StreetHost`, and returns any of: `frame(dt)`, `offer()`,
`heard(what, how)`, `View`, `dispose()`.

- **Add something to the scene:** `host.scene.add(mesh)`, in the city's metres. Dispose of its geometry in `dispose`.
- **Run each frame:** `frame(dt)`, after the player has moved and before the city is drawn. Keep a frame under half a
  millisecond on this Mac: a phone is four to six times slower.
- **Read the player:** `host.self` (`StreetSelf`): place, heading, speed, what they are doing, what they drive, their
  colours, the street's name. Nobody else writes it. `host.car` is the car they are in.
- **Offer a button near a place:** `offer()` is asked about seven times a second and returns
  `{ label, away, go }` or null; the nearest one shows, over the thumb's big button (G on a keyboard).
- **Play a sound:** `const b = host.sound()` gives `{ ctx, out }` or null (muted); use `tone` and `burst` from
  `src/audio/synth.ts` into `b.out`. For what the player does, `heard('horn')`, `'step'`, `'bump'` and the rest
  (`StreetEvent`) are told to every part.
- **Say something:** `host.say('Delivered!')`, or a small `View` under the street's sign.
- **Stand in the way:** `const gone = host.inTheWay({ x, y, z, heading, half, wide })`: the traffic brakes for it and the
  player bumps into it. Move the record's numbers as you like; call `gone()` to take it away.
- **Something else to drive:** make an `OwnCar` and call `host.board(car)`, for instance from an offer's `go`. Its shape
  comes from `carParts(model)` in `toys.ts` (white takes the paint). A new kind is a new name in `CarModel` with its row in
  `LOOKS` and its body.
- **Somebody else in the street:** `Figure` (`people.ts`) draws one person from a place, a heading and a `Stance`.
- **The sounds:** `StreetSound` in `sound.ts` has two methods the street calls, `play(what, how, under)` and
  `motor(speed, go)`. Whoever does the sounds keeps those two and fills them from `src/audio/streetSounds.ts`.
- **Indoors:** `goIn(buildingId, door)` in `doors.ts`, hidden behind `DOORS_OPEN`.

Nothing here may send a command, write a save or import what draws a menu: a part lives in the street's own late file.

### The garage: everything else on wheels, rails and water

`src/street/garage.ts` is the way in. Eighteen kinds (`GARAGE_KINDS`): wind-up car, holiday car, open-top, pickup, taxi,
police car, fire engine, ambulance, dustcart, snow plough, parcel van, ice cream van, scooter, bus, tram (and its middle
car), motor boat, rowing boat. Each has one joke, in the shape itself.

- **Drive one:** `new OwnCar('taxi', recipeOf('taxi').paint ?? theirColour)` and `host.board(car)`. `car.honk()` starts blue
  lights for six seconds where there are any.
- **For a job:** `RIDES` (`jobs/vehicle.ts`) names `taxi`, `delivery`, `fire` and `police` with `VEHICLES[kind].colour`; "is it
  the job's own already" goes by the model alone (one that was called has the same shape). Its sign, ladder and blue lights
  are its own, so a hat is only for the parcel van's goods, at `ROOF.delivery`; `car.beacons(true)` keeps blue lights
  going until `beacons(false)` or the driver gets out.
- **Draw many (friends, a job's cars):** a `Fleet` (`fleet.ts`): `begin(night, time, soft)` each frame, then
  `add(kind, place, lift, { rolled, steer, call, braking, colour, empty, level })`. Two draw calls a kind near by, one far off.
- **What it is:** `VEHICLES[kind]`: name for a button, road, rails or water, `voice` (its horn and motor by the names in
  `docs/plans/street-sounds.md`), `feel` (what differs from `DRIVE`), `view` (where the camera stands). `partsFor(kind)` is
  one in parts, `wholeOf(kind, 'near' | 'far')` in one piece. Shapes are made when first wanted, and `emptyGarage()` lets go.

| File in `src/street/` | What it is |
| --- | --- |
| `chunky.ts`, `garageBits.ts` | The builder (blocks, slices, turned pieces with few triangles) and the bits they share |
| `garageCars.ts`, `garageVans.ts`, `garageTransport.ts` | The shapes |
| `mirrors.ts` | The big mirrors with the player's face, on whatever has a roof over its driver |
| `garageLook.ts` | The materials: lamps by what they are, wheels turned in the vertex shader |
| `garageRide.ts`, `long.ts`, `boat.ts`, `tram.ts`, `rails.ts` | How each goes: a long one's tail, a boat's slide and strokes, a tram on its line's rails |
| `garagePart.ts` | What joins the street: the city's own ones near by, a bus or tram to drive off, a boat by the water |

Decided:

- **The city's own buses, trams and lorries wear these shapes within 130 m** (plain ones past 48 m) and the city's own
  beyond: the same length and colours, so the change isn't seen. `RoadFlow.near` is the only hook in the city's drawing.
- **A fire engine at work can't be taken, a bus or a tram that stands can**: its line runs one short (`LoopLines.lend`)
  until the player leaves it, so the city keeps its picture and its sums.
- **Calling a car brings the next of fourteen**, open-top first: each call is a surprise, and all of them get seen.
- **A tram has pedals and no wheel.** It slows itself for bends and for whatever stands on the rails; at the end of a
  line "Turn round" walks its driver to the other cab.
- **No red cross on the ambulance** (the emblem is protected by law): two crossed plasters.
- **A boat comes when deep water is near**, a motor boat and a rowing boat in turn, never on top of one that lies there
  already, and lets the player out only where there is a shore or a pier to step on to.
- **What a long one already lies over is under it** (`LongCar.low`): a bus whose wheels drop off a deck while its tail is
  still over it drives on, where the deck's edge used to turn into a wall inside it.
- **Go alone works in each of them** (`guide.ts` reckons with the car's own grip and brakes), so a bus turns tighter than
  a real one (5.5 m): with 9.6 m it ended against the lamp post opposite every corner. Trams and boats have no use for it
  (`ToyCar.steers`).
- **You see yourself in every one.** From the side through the windows (light ones, seats high enough, low seat backs);
  from behind, where a lorry is only its box, in two big mirrors with your own cap and face in them. The tram has a roof
  and a wire above it, so it is seen from inside, over the driver's shoulder. `tests/streetGarage.test.ts` ("who is at the
  wheel") holds every one to it, by ray.
- **A long one is turned round by a big hand where the road ends** (`Lane.ends`, `turnedRound`, `Street.twirl`): a hop, once
  round, and off it goes on the lane back. It is too long to turn there, and backing and filling was where it got stuck.
- **A queue is waited in for 9 s, then leapt over** (`WAIT.long`, `leapTo`: up to 56 m on, where there is room for all of
  it). Nose to nose with a long one, the city's own car turns off (`RoadFlow.noseToNose`). Long ones keep to the outer
  lane and begin a corner in time.
- **Stuck for 4 s, "Lift me out"** (`rescue.ts`, `ToyCar.held`): up it goes and down again on the nearest lane with room
  for all of it, as a hand puts a toy car back. Nobody presses it? A long one is put back by itself after 6.5 s, a car after
  10 (`ToyCar.lost`). Five towns, five long ones, ten minutes each with Go held and nobody steering (`npx tsx
  scripts/dev/longdrive.ts`): 608 to 1,239 m a minute, no stop over 5 s that traffic doesn't explain, 38 leaps and 11
  lifts in 250 minutes. `tests/streetFeel.test.ts` drives nine of those.
- **The city's lorries, vans and cars are dressed near the camera too** (`toys.ts`: posts under the roofs, a cab to sit in
  for the van and a ladder on it, oranges on the lorry), and fade when they are in the way, each by its own length
  (`seeThrough`).
- **Every shape is closed** (tested edge by edge): a slice too thin for its bevel takes a smaller one (`drawnIn`,
  `pinched`), and a cap uses every point of its outline (`tiles`), so that no light comes through a seam.

What it costs (a 20k city by day on the owner's phone's picture, sideways, the CPU four times slower, while other
helpers kept the Mac busy; none, near, far, none … turn and turn about): thirty more of them standing in the street add
0.2 ms to a frame's work (5.7 to 5.9 ms), 7 draw calls and 51,000 triangles; as from afar, 5 calls and 18,000.
On 25 December, with everything else of the street joined, no more could be told from the noise (7.6 ms without, 7.3 near, 7.7
far; 13 calls and 169,000 triangles more near by, of 1.7 million). After the second round, before and after turn about (four times slower): work 5.9 to 6.6 ms a frame after, 6.5 to 6.6
before; with thirty near 5.1 to 6.9 against 6.7 to 7.0, and no more calls or triangles. The late part
grows by 25 kB gzipped, the first download by nothing.

`node scripts/dev/garagesheet.mjs <out.png> [--kinds …] [--views front,side,back,chase,seat] [--night] [--as near|far]`
draws the sheets, `npx tsx scripts/dev/garagecount.ts` counts triangles, `e2e/garage.spec.ts` plays it by touch, and `scripts/dev/garagecost.mjs` measures a street with
thirty of them. Test API: `street.drive(kind, at?)`, `street.crowd(n)`,
`street.follow({ back, up, side })` (try a camera), `street.leap()`.

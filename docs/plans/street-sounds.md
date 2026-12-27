# The street's sounds

Step Inside's sounds: feet, engines, horns, doors, the street near by, rooms, jobs, a zoo and a fair. All made in code
(`src/audio/street*.ts`), no files, fetched with the street's own late part. **This list is what to call by name.**

## The way in

A part (`src/street/parts.ts`) has them as `street.sounds`; from anywhere else, `game.street?.sounds`:

```ts
sounds.play('coins'); // the player's own: heard as it is
sounds.play('hornBus', { at: bus, gain: 0.8 }); // somewhere: quieter the farther off, on the left or the right
sounds.play('wellDone', { after: 0.4 }); // in a moment
sounds.play('stepWood', { how: 1 }); // how: gently 0, hard or fast or full 1
sounds.play('duck', { pitch: 0.35 }); // lower and slower: a giant's; 1.4 is a baby's

const hose = sounds.loop('hose'); // goes on until it is stopped
hose.set({ n: 0.6, at: { x, z } }); // every frame if you like: what changes glides
hose.stop();

sounds.ambience('kitchen', 1); // 0 to 1; it gets there in a second and stays until it is set again
sounds.ambience('fire', 0.8, { x, z }); // from one place
sounds.indoors = 1; // shut in a room: the street is hardly heard, and rain is on the roof
```

- `at` is anything with `x` and `z` (the city's metres). Left out, it is the player's own, and the last to make way.
- **At most 16 voices and 4 beds at once, the nearest first** (`MOST`). `play` says whether it is heard (false: too far
  off, no room, the sound is off). A loop that finds no room waits and comes in when there is some: keep its handle and go
  on setting it. A loop at `n` 0 that would be silent takes no place.
- **Leaving the street stops everything**; nothing needs stopping on the way up.
- The volume sliders and the mute hold for all of it: `play` and `loop` are Effects, `ambience` is Ambience. An iPhone's
  ringer switch silences it as it does the rest of the game, which somebody in class is glad of, so it is left alone.
- `sounds.play('horn')`, `'step'`, `'door'` and the other `StreetEvent`s are the street telling what the player did, and
  `sounds.motor(speed, go, model)` is what they drive: `voiceOf(model)` (`src/street/sound.ts`) picks its engine and horn by
  its name (`taxi`, `fire`, `bus`, `tram`, `boat`, `scoot`, `van`).
- Somewhere other than the street (a fair seen from above): `new StreetSounds(() => game.audio?.bus() ?? null)`, then
  `listen(x, z, yaw)` and `tick()` every frame and `dispose()` at the end. Load it late: it is no part of the first download.

## Once (`play`)

| Name | When |
| --- | --- |
| `stepStone` `stepGrass` `stepSand` `stepWood` `stepSnow` `stepWater` | A foot comes down. `how` 0 walks, 1 runs. The player's own are played already |
| `jump`, `land` | They leave the ground; they are back on it (`how`: how hard) |
| `carOpen`, `carShut` | A car's door as somebody gets in or out |
| `carDrop` | A car lands on its springs out of the sky |
| `bump` | Two toys bump, or a car and a wall (`how`: how hard) |
| `brakes`, `airBrakes` | A car has stopped smartly; a bus, fire engine or tram sets its brakes |
| `hornCar` `hornTaxi` `hornVan` `hornBus` `hornFire` `hornTram` `hornBoat` `hornScooter` | The horn of each |
| `hornSqueeze` | The rubber-bulb horn of whoever rides along beside a friend |
| `bikeBell` | A bicycle's bell |
| `doorOpen`, `doorShut` | A house's door |
| `shopBell` | The bell over a shop's door, as somebody goes in |
| `liftDing`, `liftDoors` | The lift has come; its doors slide |
| `schoolBell` | Lessons are over |
| `stationChime` | Before a train is told of |
| `wave` | Somebody says hello without words (the player waves, or is waved to) |
| `hup` | Somebody hops out of the way |
| `hail` | A whistle for a taxi: a fare is waiting |
| `camera` | A picture is taken |
| `coins` | Money (`how`: a few to a lot) |
| `parcel` | A parcel picked up or handed over |
| `countTick`, `countGo` | Three, two, one; go |
| `wellDone`, `neverMind` | A job done; a job that wasn't (kindly) |
| `whee` | A rider's delight, going down |
| `lion` `elephant` `monkey` `seal` `penguin` `parrot` `bear` `zebra` `goat` `duck` | Friendly animals. `pitch` makes them bigger or smaller |

## Until stopped (`loop`)

| Name | When, and what `n` is |
| --- | --- |
| `engineCar` `engineTaxi` `engineVan` `engineBus` `engineFire` `engineTram` `engineBoat` `engineScooter` | At the wheel. `n`: metres a second (the gears change by themselves), `load`: the pedal, 0 to 1 |
| `passing` | Somebody else's car near by, `n`: metres a second, `at` where it is each frame. `pitch` 0.75 for a bus or a lorry |
| `skid` | Tyres sliding, `n` 0 to 1 |
| `siren` | An engine on its way to a call: gentle. `n` 0 slow, 1 hurrying |
| `hose` | Water on a fire, `n`: how far it is open |
| `coasterClimb` | The chain up the first hill, `n`: metres a second |
| `coasterRush` | Down and round, `n`: metres a second |
| `carousel` | Its organ plays a waltz of the game's own. `n` 1 at full speed; less winds it down |

## Round about (`ambience`)

| Name | When |
| --- | --- |
| `chatter` | People talk near by, without words |
| `birds`, `crickets` | By day, by night |
| `wind` | Up high, in a storm |
| `water` | The water's edge |
| `rain`, `rainRoof` | Out in it; under a roof |
| `fountain` | Near one (give it its place) |
| `works` | Building works: hammers, a saw, somebody whistling |
| `fire` | A fire in a hearth |
| `kitchen` `arcade` `office` `school` `station` | In such a room |

The street sets the first nine for itself four times a second, from what is near (`src/street/ear.ts`), and cars going by,
a siren and sliding tyres too. A room has its own (below).

## How they are made

| File in `src/audio/` | What it is |
| --- | --- |
| `streetSounds.ts` | The way in, and the sixteen voices |
| `streetKit.ts` | What a recipe is made of: a note, a puff of noise, a bell, a toy's voice, people talking without words |
| `streetOnce.ts`, `streetAnimals.ts`, `streetLoops.ts`, `streetAmbience.ts` | The recipes |
| `streetLevels.ts` | How far each is turned down: measured, never guessed |
| `streetCheck.ts` | Renders and measures them without a loudspeaker (tests and tools only) |

`node scripts/dev/streetaudio.mjs` renders every one and prints its peak, its loudness as an ear weighs it, the same through
a phone's speaker (nothing under 350 Hz), how much of it grates, and its cost; `--sheet out.png` draws them, `--wav dir`
writes them out to be listened to, `--set` writes the levels, `--webkit` does it in Safari's engine. After changing a
recipe: `--set`, then look at the sheet.

## Who plays them

- **The jobs** by a name of their own (`jobSound`, `src/street/jobs/sound.ts`): most are sounds from the list above; `ouch`,
  `throw`, `giggle`, `out` and `press` are small ones made there. The siren (on the way to a fire, or after a robber) and the
  hose are loops, kept going by `Jobs.hum` for as long as they should be.
- **The garage**: each kind says its horn, how high it is, and its engine (`VEHICLES[kind].voice`, none for a rowing boat);
  `voiceOf` in `src/street/sound.ts` is the one place that answers, for the everyday four as well.
- **Friends**: their horn is their vehicle's, from where they are (`StreetSound.horn`); the bells of a game are `countTick`,
  `countGo`, `hail` and `wellDone`.
- **Rooms**: `humOf` (`src/street/roomHum.ts`) tells from the furniture, the hour and who is in what a room sounds like, at
  most two kinds; the street is heard through the walls meanwhile (`StreetPart.indoors`).

## Measured

Peak (1 clips), the loudest fifth of a second as an ear weighs it (dB), and the same through a phone's speaker, from
`streetaudio.mjs` in Chromium; Safari's engine gives the same to a tenth of a decibel. The game's own `good` is -32, `alert` -29.

| Sound | Peak | Loud | Phone | Sound | Peak | Loud | Phone | Sound | Peak | Loud | Phone |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `stepStone` | 0.21 | -36 | -38 | `liftDoors` | 0.11 | -32 | -38 | `engineBus` | 0.08 | -29 | -31 |
| `stepGrass` | 0.11 | -36 | -40 | `schoolBell` | 0.16 | -29 | -29 | `engineFire` | 0.07 | -29 | -31 |
| `stepSand` | 0.08 | -37 | -38 | `stationChime` | 0.12 | -28 | -29 | `engineTram` | 0.08 | -29 | -31 |
| `stepWood` | 0.15 | -36 | -39 | `camera` | 0.14 | -36 | -36 | `engineBoat` | 0.10 | -29 | -31 |
| `stepSnow` | 0.07 | -38 | -38 | `wave` | 0.10 | -27 | -30 | `engineScooter` | 0.06 | -30 | -31 |
| `stepWater` | 0.06 | -38 | -38 | `hup` | 0.18 | -32 | -32 | `passing` | 0.08 | -32 | -33 |
| `hornCar` | 0.09 | -29 | -29 | `hail` | 0.04 | -29 | -29 | `skid` | 0.05 | -33 | -33 |
| `hornTaxi` | 0.08 | -28 | -29 | `coins` | 0.08 | -32 | -32 | `siren` | 0.04 | -33 | -33 |
| `hornVan` | 0.13 | -27 | -30 | `parcel` | 0.19 | -32 | -39 | `hose` | 0.07 | -33 | -33 |
| `hornBus` | 0.14 | -25 | -30 | `countTick` | 0.17 | -29 | -29 | `coasterClimb` | 0.32 | -31 | -33 |
| `hornFire` | 0.14 | -25 | -32 | `countGo` | 0.13 | -27 | -27 | `coasterRush` | 0.13 | -28 | -29 |
| `hornTram` | 0.14 | -29 | -29 | `wellDone` | 0.14 | -27 | -27 | `carousel` | 0.12 | -27 | -29 |
| `hornBoat` | 0.15 | -25 | -32 | `neverMind` | 0.12 | -25 | -28 | `chatter` | 0.10 | -35 | -36 |
| `hornScooter` | 0.06 | -29 | -29 | `whee` | 0.08 | -29 | -29 | `birds` | 0.02 | -39 | -39 |
| `bikeBell` | 0.09 | -32 | -32 | `lion` | 0.20 | -27 | -28 | `crickets` | 0.03 | -39 | -39 |
| `jump` | 0.17 | -32 | -36 | `elephant` | 0.10 | -28 | -28 | `wind` | 0.05 | -38 | -39 |
| `land` | 0.17 | -32 | -36 | `monkey` | 0.11 | -28 | -28 | `water` | 0.05 | -38 | -39 |
| `carOpen` | 0.18 | -34 | -34 | `seal` | 0.19 | -28 | -28 | `rain` | 0.06 | -36 | -36 |
| `carShut` | 0.30 | -30 | -34 | `penguin` | 0.12 | -28 | -28 | `rainRoof` | 0.10 | -35 | -36 |
| `carDrop` | 0.18 | -30 | -34 | `parrot` | 0.10 | -28 | -28 | `fountain` | 0.09 | -36 | -36 |
| `bump` | 0.28 | -30 | -36 | `bear` | 0.22 | -26 | -28 | `works` | 0.09 | -36 | -36 |
| `brakes` | 0.05 | -32 | -32 | `zebra` | 0.20 | -28 | -28 | `fire` | 0.07 | -37 | -43 |
| `airBrakes` | 0.08 | -32 | -32 | `goat` | 0.13 | -28 | -28 | `kitchen` | 0.07 | -36 | -36 |
| `doorOpen` | 0.09 | -33 | -34 | `duck` | 0.23 | -28 | -28 | `arcade` | 0.05 | -36 | -36 |
| `doorShut` | 0.25 | -32 | -36 | `engineCar` | 0.08 | -29 | -31 | `office` | 0.08 | -38 | -39 |
| `shopBell` | 0.07 | -32 | -32 | `engineTaxi` | 0.08 | -29 | -31 | `school` | 0.07 | -36 | -36 |
| `liftDing` | 0.08 | -32 | -32 | `engineVan` | 0.09 | -29 | -31 | `station` | 0.10 | -35 | -36 |
| `hornSqueeze` | 0.09 | -27 | -31 | | | | | | | | |

**The busiest street there could be** (a fire engine flat out in a storm, a siren, twelve vehicles, every horn and animal, eight
kinds of round about): 16 voices and 4 beds, peak under 0.5, -20 dB. Of one core it takes about 6 % in Chromium, and 10 % to 16 % in
Safari's engine (two runs, the Mac busy with other work both times, so only a rough figure), and a third of a millisecond of the
page's time twenty times a second. It has not been timed on a phone.

## Decided

- **One set of recipes.** The street's own calls (`play` with a `StreetEvent`, `motor`) make these sounds too; the basic ones
  they had are gone.
- **The ringer switch is left to do its work.** Web Audio is silent on an iPhone with the switch off, as the whole game has
  always been. There is a way round it (`navigator.audioSession`), which a player in a classroom wouldn't thank us for.
  Waking the sound and bringing it back after a call is the game's own (`AudioEngine`): every lifted finger tries.
- **Muted, nothing runs.** With the sound off, or taken by a call, every voice is let go of rather than played to nobody; what
  goes on comes back by itself.
- **The city's bed of sound makes room.** Down in the street its birds, crickets, rain, wind, building works and sirens are the
  street's own, close to and from where they are; half its traffic stays, as the hum of the town (`AudioEngine.share`).
- **What a phone can't play has something it can.** Every low sound has a knock or an overtone above 350 Hz, and the test
  allows no sound to lose more than 9 dB to a phone's speaker.
- **A pavement is stone, a pier is wood**, a home's lot and a park are grass, every other lot is paved
  (`src/street/underfoot.ts`).
- **Tyres and brakes answer the driver.** They sound for a turn of the wheel or a foot on the brake (`StreetHost.braking`), never
  for the bends a car takes by itself or for a bump. Guessed from the loss of speed alone, the brakes squeaked 11 times in five
  minutes of driving with nobody braking.
- **The engine pulls as hard as there is room to** (`pull` in `src/street/sound.ts`), not as hard as the pedal is pressed: with
  Go held behind somebody the car keeps its distance by itself, and one standing in a queue ticks over. It takes a quarter of a
  second to come round to the pedal, at any frame rate, for a car that slows for a bend by itself does it in steps.

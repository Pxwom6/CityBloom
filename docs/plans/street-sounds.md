# The street's sounds

Step Inside's sounds: feet, engines, horns, doors, the street near by, rooms, jobs, a zoo and a fair. All made in code
(`src/audio/street*.ts`), no files, fetched with the street's own late part. **This list is what to call by name.**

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
| `bikeBell` | A bicycle's bell |
| `doorOpen`, `doorShut` | A house's door |
| `shopBell` | The bell over a shop's door, as somebody goes in |
| `liftDing`, `liftDoors` | The lift has come; its doors slide |
| `schoolBell` | Lessons are over |
| `stationChime` | Before a train is told of |
| `wave` | Somebody says hello without words (the player waves, or is waved to) |
| `hup` | Somebody hops out of the way |
| `hail` | A whistle for a taxi: a fare is waiting |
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

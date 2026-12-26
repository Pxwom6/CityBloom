# Step Inside, joined: the door

The street (`docs/plans/step-inside.md`) and the rooms (`docs/plans/inside.md`) were made apart. This is what joins them
(branch `join-inside`), and why it is as it is.

## Through a door

- **The button by a door** says "Go in", and under it what is behind it (`Offer.note`): the design's own name ("Mansard
  flats"), because a street of twenty "Courtyard apartments" is no street. The room carries the same name.
- **Nobody can go in** (empty, flooded, being mended): the button says "Knock", and the street says why. A door never
  leads to an empty screen, and never to no answer.
- **The player walks the last steps by themselves** (under a second), so the camera and the room have the same moment to
  get ready, and it reads as going in rather than as a page changing.
- **Several homes behind one door**: the bells by the front door are looked at first, whose they are and who is in (lit,
  dark, or blue for in bed). A household is chosen by looking for a light, not by "3 of 18".
- **The change over** is one soft fade from the street to the room and back (0.24 s), never through a plain bright
  colour: what is round the room has the hour's own colour. None at all with less motion.
- **The same person, feet and hands** indoors and out: `Walker`, `Controls` and `OUTFIT` (`src/client/profile.ts`) are
  one. `RoomPlace` (`src/inside/roomPlace.ts`) tells the walker of a room what `CityPlace` tells it of the city. So G
  uses what is near, Q and E turn, the space bar jumps, and "Other hand" is the street's own left-handed setting.
- **A key held across the doorway goes on meaning the way they went** (`Carry`), or whoever walks down the picture and out
  of the door would turn round on the step and walk back in.
- **Out again**: by the door, the button, Escape or Back, they stand a step or two outside the door they went in by,
  their back to it. The camera looks over their shoulder, or, with the wall at its back, along the pavement: straight
  ahead it was in their hat. The door's place is remembered, not the building, which may be gone by then.
- **By car**: the button only shows on foot.
- **The street waits as it was left** while they are indoors (a job and its clock, a parked car): it is the player's own
  toy, and coming out to a job lost would teach them never to go in. The city outside goes on at its own pace.
- **Hide and seek**: nobody hides indoors, and a round or a race that begins calls whoever is indoors out into the
  street (`Indoors.drop`).

## What the others see

Whoever goes in vanishes at the door, and their name over it says "indoors". This is one more word in a number the
street already sent and the relay already checks and caps: `inside`, last of `DOINGS` in `relay/street.ts` (protocol
13, which hasn't been out before this). They don't meet each other inside the same room yet.

## The phone

- While a room is open the city isn't drawn and gives back what its picture is made in (`GameRenderer.rest`); it is drawn
  twice behind the room before that fades away again.
- What only the late parts share, the walker and the kit's pieces say, is a file the bundler names as it likes: a first
  visit doesn't fetch it (`extrasOf` in `scripts/vite-pwa.ts`).

## The garage and the sounds, joined in

- **Each job in its own vehicle** (`RIDES` in `src/street/jobs/vehicle.ts`): the garage's taxi, delivery van, fire engine and
  police car. Only a delivery's load still goes on the roof; the other three show what they are by themselves, and the
  blue lights go round while they are called out. In anything else (a bus in a field) a job's hat goes on its roof.
- **Whoever drives is seen from the side, by day and by night**: the everyday van has windows round its cab, and after dark
  the driver has a little light from the dashboard (`Figure.glow`) while the panes get clearer. A driverless toy is a
  car park, not a street.
- **A bus or a lorry fades by how long it is** (`seeThrough`'s `size`), all of it at once, as soon as any of it is in the way.
- **Big mirrors show whoever drives** (`Figure.face`): their own skin, hair and hat, not everybody's red cap. How a hat sits
  under a roof is measured on each vehicle's own shape (`roofOver`), so a seat or a roof can move without a table.
- **Friends may come in anything out of the garage** (`isCar`), with its own horn; a kind this page doesn't know is still a
  plain car. A friend's tram is towed along the way its first car came: their page sends one place, not three.
- **What a room sounds like is told from its furniture** (`src/street/roomHum.ts`), so that rooms made later have it too.
- **Bends are looked for from marks on the road** (`guideFor`): measured from the bonnet they came nearer in jumps, and a car
  left alone braked in jerks. Over 6.5 km of town the brakes come on 100 times now, not 192.

## Doors up a wall, and doors that aren't

- **A front door above a lot's wall asks its visitors in from the pavement** (`doorUp` in `src/street/doors.ts`). Lots on a
  slope stand on a wall one to four metres high with no steps in it, so in the hills half the front doors never answered:
  of 442 walked up to in three towns 358 could be gone in at, now 431. They hop up on to the lawn and run to the door, and a
  door that can be walked to always comes first. (Real steps in those walls would be better still; they'd be the lots' own.)
- **Nobody goes in to a zoo's animals** (`noDoor` in `src/client/entry.ts`): no button by an enclosure, in the street or in
  its card. The animals come in to us instead: getting ready behind the gate, helping at the snack stall, and
  at the keeper's house, where they were told once that they could pop in (`town/zoogate.ts`, `zoosnacks.ts`, `zookeeper.ts`).
- **A page has to be up to date to visit a city in a region** (it may have a zoo in it, which an older page has never heard
  of): it is told to reload, in the words a shared city uses. An older page's own city there goes on as ever.

## Friends, and a slow phone among them

- **The street doesn't wait for the city.** What friends send each other down there goes by the page's own clock, not by the
  city's ticks, so a phone that falls behind with its city (`net-smooth-2`) still walks, races and waves in step with
  the others; only what is built round it comes a little later.
- **The friends' chip stands after the Jobs button** (`JobView` measures where that ends), or in a row below where the
  screen is upright and there is no room. It lay over half of it.

## The bug swarm, joined in (and how to do it again)

The swarm's branch goes into `main` first with protocol **12** (rules of the sim changed, no new message), so Step Inside
is **13**. More of it will come: `git merge` it again, and settle what clashes like this.

- **The protocol**: the swarm's note on 12 stays as `main` has it; Step Inside's comes after it as 13, and
  `STREET_PROTOCOL` with it. If the swarm raises its own number, ours goes one up again (`relay/protocol.ts`,
  `roomWords.test.ts`, `regionAtom.test.ts`, the notes that say "protocol 13").
- **Who keeps the time in a room**: neither a page that has gone silent (the swarm's `silent`) nor one that is late
  (`relay/late.ts`). A guest whose lid is shut holds nobody up at all now, where the swarm waited ten seconds for them.
- **Undo**: a new road or building undone at the press is told to the road tool by the city's own news (`RoadTool.gone`), so
  the special word it got for that (`undone`) is gone. What is worked out ahead of the room copies the edits, since a
  redo now writes in them.
- **A friend's rights**: `zooPen` with another animal counts as taking away what somebody chose (`takes` in
  `src/sim/rules.ts`), `setDress` needs the same say-so as `setPaint`, and a district that is dressed up keeps its ground as one
  with paint does (`movesDistrictRules`).
- **The zoo's gate** can't be undone from under what a friend has built behind it since (`groundTaken`), as it can't be moved.
- **The pen in a shared city**: the answer to a command came a moment before the frame with what it made, so the swarm's road
  tool found no street, took it for one undone, and put the pen back at its start. The answer now waits for that frame
  (`onNextFrame` in `src/game.ts`, `e2e/road-pen.spec.ts`). `main` needs the same, or the swarm alone has the fault: the branch
  `swarm-pen` is that mend, and it is the same lines, so joining it here clashes with nothing that matters.
- **On show at the press**: another animal, a star's name and the lights along the roofs too (`FORESEEN` in `src/sim/ahead.ts`).
- **When things open**: anything that shows a padlock asks `isOpen` and `opensAt` (`src/client/opensAt.ts`), the zoo's cards as
  well now, so that in a quick match they open when the city says so.
- **The theme park, under the swarm's rules** (`src/sim/park/parkUndo.ts`): an undo or a redo never puts the park on a street or
  a school built since, a ride on a ride, or the field out from under one; what was done in one park isn't undone in another;
  and a road or a school doesn't come back into it. A guest who may not clear others' work can't take their own gate away while
  a friend's ride stands behind it (`within` in `Stakes`): the whole park goes with the gate.
- **Roads go round civic buildings** now, never through them: a browser test that wants a street in the test town keeps to
  the west of the landfill.

**The second round** (`bug-swarm` 6a8bbc4d, the very commit that goes into `main`): the brushes send their strokes gathered
(`src/tools/strokes.ts`), and ours show them at the press (`Game.act` where the swarm has `dispatch`), so a tool's stand-in
for the game in a test needs both. `onNextFrame` is there once.

## Two friends in a room, and what is remade in it

- **A toy goes the same on both pages**: a friend's touch runs through `Goings.set` (`src/inside/motion.ts`), which is a tap
  whose outcome is known, so what has its turn later, stops by itself or puts the others' lights out does so for both. The
  sounds that follow a tap are queued by one function for one's own tap, a step on a floor key and a friend's touch
  (`heard` in `src/ui/inside/stage.ts`).
- **A house on fire** puts both of them out on the pavement, each page by its own copy of the city, which is the same one. The
  room is as anybody finds it when they go in again: a room's toys are kept by nobody. (`e2e/mates-inside.spec.ts`; no cheat
  can light a house in a shared city, so the test does it on both pages with `showFire`.)
- **Blue lights on a one-way street**: both its lanes went over to the right, into the way of the fire engine between them.
  Each goes to its own side now (`pullOver` in `src/render/roadFlow.ts`), for the city's own engines too.
- **What's new** has a card for the theme park, and the one for doors says that friends can come. Friends in a room have no
  card of their own: somebody who is alone has nowhere to be sent by it.

## The last joins (the evening of 25 December)

- **Two clocks of one room.** Dancing in time and riding together go by the clock in `src/net/roomClock.ts` (it goes there
  gently, and knows how long a word takes on its way); races and hide and seek by the one in `src/street/mates/roomClock.ts`
  (it must never go back, or a race would begin twice). *Each is right for what it is for, so both stay.*
- **The spending limit** counts what a treaty costs there and then, for whoever proposes it and whoever signs; and doing
  something again is held to the host's rules as they are by then, taking it back never is (`hostSays` in `src/sim/sim.ts`).
- **How wide awake somebody is** (`asleep` in a body's build) is compared as yes or no, so that a friend whose page says
  nothing about it isn't made again at every word.
- **Friends in the same train or room have no card in What's new:** the cards for the theme park and for doors say it, as both
  have somewhere to send a player who is alone.

## What it costs a phone

An iPhone's page held sideways, the Phone graphics, in megabytes (the page's own memory and what is on the graphics chip):

| | Ashton | Town of 20,000 |
| --- | --- | --- |
| Over the city | 401 to 424 | 440 to 458 |
| Down in the street | 296 | 424 |
| In a room, the street resting behind it | 303 to 338 | 462 to 475 |
| Out again | 279 to 320 | 453 to 456 |

A room is some 20 to 40 more while it is open, and goes back when it closes. The budget is 700.

**The first download** with everything in: 1,608 KB before the menu (1,579 before the zoo and the shared cities' second
part), 2,252 KB with what is kept for offline play. Some 9 KB of that are the zoo's 24 kit pieces, which stay with the others: the
worker that makes the city's designs needs all of them at its start, and a second list to fetch would make every city
wait for it.

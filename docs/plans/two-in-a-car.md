# Two in one car

Step Inside, for the update after the next. Branch `two-in-a-car`, from `next-update-2` 5cb16c18. No save, no sim, no
command: like everything down in the street it is presence, passed on by the room and never kept.

## What it is

Stand by a friend's car and a button says **Ride with Sam**. One hop and you sit beside them. They drive; you look round
as you like, with either thumb, and have two things of your own:

1. **Your own horn**, a rubber squeeze horn as big as the Go button. Everybody near hears it from the car.
2. **The pizzas.** On a delivery whoever rides along throws them, and the driver only drives.

At a fire both hop out and both have a hose. A taxi fare moves to the back seat for you. Whoever rides along at the end of
a job gets the coins too.

## Decisions

- **On foot only, by a car that all but stands** (3.5 m from its side, under 3 m/s). No button while they drive past.
- **Nobody is asked first.** They are mates in one city; whoever doesn't want company drives off.
- **Whoever rides may hop out at any time, not only at a stop**, so that nobody can be held in a car. At speed it is a
  cartoon hop on to the pavement: nobody is hurt.
- **Places:** beside the driver, and in the saloons, the hatchback, the estate, the taxi and the police car two behind.
  Lorries, vans and the fire engine have a middle place. None in the one-seaters, the trams and the boats: there is
  nowhere to put one's feet, and out on the water no pavement to be put down on.
- **The camera is the driver's, but it doesn't swing back** behind the car by itself: it turns as the car turns and
  otherwise stays where it was put.
- **The driver's page runs the job**, as it does alone. The other page only shows it, and says what its player did.

## How it holds together

As on the coasters (`src/seat/together.ts`), nobody runs it: every page says where its own player sits, and works out the
rest each frame from what the others say. Nothing is "joined" or "left" that could be missed.

- A person who rides is hung into the car itself (`OwnCar.hold`), the friend's on one page and the driver's own on the
  other, so they can't lag behind their seat. On their own page the friend's car is moved first and they with it, before
  the camera.
- Two who took one seat at the same moment: the lower number keeps it, the other takes the next one or hops out.
- **Everybody is out, on the pavement**, when the driver gets out, changes to a car without that place, goes into a room
  or on a ride, goes up to the city, is gone, or puts their phone away; when "Step inside" is switched off they go up as
  everybody does. A game with friends puts them out first.
- **A line that drops** holds them in the seat for six seconds, then on the pavement.

## Messages: protocol 16

Two more fields in the street's word (`st`, `relay/street.ts`), and `h` may go with the first.

- `a: [driver, seat, throws, hose]`, from whoever rides along. Seat 0 is beside the driver; -1 is out with them at a fire.
  `throws`: how often they have thrown something. `hose`: 0 none, 1 into the air, 2 and more the flame it is on. With a
  seat it goes with doing `inside`, as a coaster's seat does.
- `j: number[]`, from a driver with somebody aboard and a job on: at most 64 whole numbers (`src/street/jobs/shared.ts`).
  The room sends it to those who ride with them and nobody else. A page takes nothing in it on trust: a building must
  exist, a number be in its list, the coins no more than a go is worth, and no text is in it at all.
- The room counts whoever rides as being where their driver is, so that they hear every word of them.
- **An older page.** A shared city takes only its own version, so everybody there has 16. A region's city takes older ones.
  On 13 to 15 there is no button, and whoever rides along is in no seat: their name says "indoors" and follows the car
  every four seconds. A page on 16 may still hop into such a friend's car and rides as ever, but that friend sees only
  their name and hears nothing, and no job is shared.

## The deep porch

Out of some doors the camera stood under the porch, its beams across most of the picture (`tests/streetPorch.test.ts`
measures every door in three towns: 82 % and 74 % of it on two designs, and out of five doors one couldn't see oneself at
all). The camera only asked whether there was room for it behind the player, and under a deep roof there is.

`src/street/lookOut.ts` now looks before it chooses: 28 rays into the picture, at the walls as they are drawn, for each of
nine ways round. If all of them are bad they are brought one to three metres further out, as far as one can walk straight
on; and where a summer house stands before a back door, set down beside the door instead of in it. In the same three towns
no door is worse than 25 % now and nobody is hidden. It takes about 6 ms, once, as the door shuts behind them.

## Where things are

`src/street/seats.ts` (the places each car has), `src/street/mates/along.ts` (`Along`: who sits where, getting in, being
put out), `src/street/jobs/tell.ts` and `shared.ts` (a job in numbers, and the passenger's copy of it), `relay/street.ts`
(what the room checks). Tests: `tests/streetSeats`, `streetAlong` and `streetShared` (real pages' code against the real
room's desk, `tests/streetPages.ts`), `relay/tests/streetAlong`, `tests/streetPorch`, and two players in the browser,
`e2e/two-in-a-car.spec.ts`. Pictures: `node scripts/dev/alongshot.mjs <out>`.

## Weakest

- Whoever rides along sees the car where the driver's page had it a sixth of a second ago, as every friend is seen. In the
  seat one can't tell; at "Throw it!" the button comes and goes that much late, so the driver's page takes a
  friend's throw from a little further away than the driver's own.
- In a van both sit out of sight of the camera behind it: only their heads in the mirrors say that there are two.
- Two friends off the same side of the picture, with three buttons there, have room for one name: the nearer one's.

## Next (thought out, nothing of it built yet)

1. **The late throw.** The passenger's word says which home they threw to and whether it was a great one (a new field `o`
   beside `a`: the last three, cleaned by the room; 16 isn't out yet, so it stays 16). The driver's page keeps its own
   car's last three seconds, and a throw lands if the car was near that home (its reach and 6 m) at any moment of them; the
   same home and the same "great" are shown on both pages. When the time is up it waits 0.8 s more if somebody is aboard.
   The passenger's own guess holds 3.5 s (`Delivery.flying`), or the door would come back and be thrown to twice.
2. **Two seen in a van.** No new triangles: with somebody beside the driver, both lean out of their side windows like dogs
   (the figure rolled 0.75, its chest on the sill, head half upright, the outer arm patting the door), eased in and out; the
   third stands with their head out of the roof; the mirror on the passenger's side shows the passenger. A table by model in
   `seats.ts` (sill, side, hatch) for the van, lorry, parcel and ice cream vans, ambulance, fire engine, dustcart, plough and
   bus; `Stance.aside` in `limbs.ts`, `Figure.set`, and `OwnCar.seat`/`hold`/`show`. Test: a ray at each window meets glass,
   never the door.
3. Merge `iphone-round` 6a5cb9b8, then the two-player street specs and the thumb's in Chromium and WebKit on the iMac.

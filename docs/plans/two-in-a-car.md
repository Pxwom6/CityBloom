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
- **An older page.** A shared city takes only its own version, so everybody there has 16. A region's city takes older ones:
  on 13 to 15 whoever rides along is in no seat; their name says "indoors" and follows the car every four seconds. On such
  a page there is no button, and one on 16 is offered no ride by it that it couldn't show.

## The deep porch

Coming out of a house with a deep porch the camera stood under its roof with the beams across the picture. See the end of
this file for what it was.

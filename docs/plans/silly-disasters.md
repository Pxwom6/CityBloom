# Silly disasters

A flying saucer and a giant rubber duck (the owner's go-ahead: 24 December 2026). Real disasters in the game's
terms, and nobody is ever hurt.

## How it is done

- **State.** `SimState.silly` (absent until the first is seen): `coming`, `bread`, `dark`, `last` and the `marks` they
  leave. While one is here it is a `Disaster` like the rest, with a `visit`: one act at a time, each with its way and its
  end, so where it is at any tick is a pure function (`sillyAt`) for the sim and the page alike.
- **Dice.** Every roll is a fresh `Rng.fromSeed(seed + what)`; no other system's dice move.
- **Code.** Numbers `src/data/silly.ts`; sim `src/sim/systems/silly.ts`, the duck's way `sillyWays.ts`.
- **Save.** Still 35: only keys that are absent until used were added (`repairSilly` checks them on load).
- **Protocol.** 11, as the builder's and the paints' branches.

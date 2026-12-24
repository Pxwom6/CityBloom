# Playtest of the new buildings (24 December 2026)

Played as the owner does: an iPhone 13 held sideways, by touch, in Chromium with touch and in Playwright's
WebKit, on the test build at the phone's own graphics; then at High on a laptop. Pictures are in
`docs/screenshots/playtest-new/`. Worst first; **mended** ones say how.

## What was found

1. **Mended: the tower of letters read backwards.** Half the copies of the letter-block tower (`R203-2`) were
   drawn in a mirror, so its B, C and R were back to front. See it: any town with high-density homes. It matters:
   it is the tallest joke in town and the first thing a friend would point at. (`LETTERED`,
   `src/data/showpieces.ts`: no design with letters on it is mirrored.)
2. **Mended: five towers of letters in one skyline.** A showpiece keeps 150 m from its like, which hides a
   toadstool but not a tower: the demo town had five ABC towers in one view. Towers over 40 m now keep four times
   as far (`sightOf`), so the demo and the 20k town have one each.
3. **Mended: the way to a district's colours was a dead end.** The Paint tab said a district can wear its own
   colours, but in a city with no district yet there was nothing to press. There is now *Make a district*, which
   puts the district tool in hand.
4. **Mended: garden sheds were brown boxes with the lid off.** Every back garden had the same flat-topped cube, and
   under snow its lid was the ground's own white, so it looked like an open crate (`sheds.jpg`). They have a pitched
   roof, a door and four colours now.
5. **Mended: the paper's headline was cut off on a phone** ("Bloomfield gets a…"). It has two lines now.
6. **Open: the scenario cards show the old buildings** (`old-scenario-pictures.jpg`). `public/scenarios/*.jpg` and
   the share picture (`public/social.jpg`) were taken before the new models, so the card promises one town and the
   game opens another. Idea: `node scripts/dev/scenarioshots.mjs` once the last model is in.
7. **Open, small: one of the commonest houses never takes a paint at its top.** *Pile of rooms* (`R003-2`) has a
   wooden top storey, and wood keeps its colour in every paint: tan in Paper and in Neon Night. Idea: give that
   room `wall_alt`, or let wood on a wall be painted.
8. **Open, small: things pop at the skyline's distance on a phone** (about 260 m): the button works' roof lights,
   the icing on the chocolate works, the school's pencil fence and the jam jar's lid. Idea: mark them to be kept in
   the furthest shape (`sky`).
9. **Open, small: Neon Night by day** hides the windows of a few towers (`C203-5`): navy glass in navy walls.
10. **Idea, bigger: tell people what they are looking at.** Tap a house-sized telephone and the card says only its
    type. Every design has a name ("Telephone exchange"), left out of the download to save about 2.5 KB; put
    them in a late file and show them in the card.

## Played and found good

- **A new town by touch, tutorial to 1,228 people**, sideways: every card's button in reach, nothing covered.
- **Every building in three towns wears a new model** (demo 1,001, Town20k 764, Ashton 192): none generated, and no
  two alike side by side. No lot of any type has fewer than two designs.
- **All eight paints** by day and at night, from the street and from above; trying one on takes about 1.3 s in WebKit.
- **A district painted by finger**, repainted while the city ran at full speed (longest frame's work 17 ms, no frame
  dropped), and undone twice.
- **A mate on a phone painted a shared city**: the host saw it, both copies have the same hash.
- A house on fire, a boarded-up terrace, sites at each stage, rain, fog, a storm, snow by day and by night.
- A scenario, this week's challenge (it says why its colours stay), and photo mode.

# Playtest of the new buildings (24 December 2026)

Played as the owner does: an iPhone 13 held sideways, by touch, in Chromium with touch and in Playwright's
WebKit, on the test build at the phone's own graphics; then at High on a laptop. Pictures are in
`docs/screenshots/playtest-new/`. Worst first; **mended** ones say how.

## What was found

1. **Mended: roofs, lawns and lines that flickered.** Two colours lay in one plane, so which one a pixel showed
   changed as the camera moved: red specks along the star office's white roof edge, the lawns of the garden
   staircase and the four chimneys full of roof, the airport's yellow lines, the airfield's helipads, the lab
   park's paths, and about fifteen smaller places. See it: any of them, close, while you slide the map. It matters:
   it is the one fault that catches the eye by itself. Every design and every piece of the maker is searched for it
   now (`tests/flicker.test.ts`). Seven pieces had it in themselves (the claw machine, the cheese, the crate, the
   crane, the envelope roof, the rainbow of halls, the wind tunnel): nothing a player has built may ever change by
   itself, so they had to be mended before the maker is out. Their seven pins in `golden.json` are written again.
2. **Mended: eleven doors nobody could use** (`doors.jpg`). The egg tower and the chess-knight tower had their grand
   doors behind their own glass, the university's was in its wall, the boathouse's and the plaza café's faced the
   wrong way (so there was no front at all), the tile works' stood behind its kiln, and the airport's three and the
   gum works' stood in the air. The same test looks at every door.
3. **Mended: eight things stood on nothing.** The two towers of the archway flats (`R202`) hung a metre over their
   roof and the giant bookshelf's sides stopped short of its top board (the kit rounds a storey of 3.1 m to 3 without
   a word); the radio station's dish hung beside its wall, and the castle's turret windows, the clock works' cog, the
   Venetian crest, the shopping bag's heart and the sofa on its hoist were each a hand or more from what holds them.
   The same test looks at everything in every design.
4. **Mended: the tower of letters read backwards.** Half the copies of the letter-block tower (`R203-2`) were
   drawn in a mirror, so its B, C and R were back to front. See it: any town with high-density homes. It matters:
   it is the tallest joke in town and the first thing a friend would point at. (`LETTERED`,
   `src/data/showpieces.ts`: no design with letters on it is mirrored.)
5. **Mended: five towers of letters in one skyline.** A showpiece keeps 150 m from its like, which hides a
   toadstool but not a tower: the demo town had five ABC towers in one view. Towers over 40 m now keep four times
   as far (`sightOf`), so the demo and the 20k town have one each.
6. **Mended: the way to a district's colours was a dead end** (`district.jpg`). The Paint tab said a district can
   wear its own colours, but in a city with no district yet there was nothing to press. There is now *Make a
   district*, which puts the district tool in hand.
7. **Mended: in the maker, a piece could go where you couldn't see it.** A second shopfront went to the side wall,
   out of sight, and looked like a press that did nothing; two balconies landed on one another by the front door. The
   view comes round to the wall now, and a balcony goes upstairs and never over another (`src/builder/comeRound.ts`,
   `fromStorey` in `place.ts`).
8. **Mended: the scenario cards showed the old buildings.** All retaken (`scenario-pictures.jpg`). *Left to you:*
   the share picture (`public/social.jpg`; its town's save isn't in the worktree) and the README's pictures.
9. **Mended: garden sheds were brown boxes with the lid off** (`sheds.jpg`). They have a pitched roof, a door and four
   colours now.
10. **Mended: the paper's headline was cut off on a phone** ("Bloomfield gets a…"). It has two lines now.
11. **Mended: a building with a long name pushed its look box out of its card** on a phone.
12. **Mended: a common house never took a paint at its top.** *Pile of rooms* (`R003-2`) had a wooden top storey, and
    wood keeps its colour in every paint. It is a painted wall now.
13. **Open, small: things pop at the skyline's distance on a phone** (about 260 m): the button works' roof lights,
    the icing on the chocolate works, the school's pencil fence and the jam jar's lid. Idea: a plainer stand-in for
    each in `src/models/kit/distance.ts`, where the skyline's share allows.
14. **Open, small: Neon Night by day** hides the windows of a few towers (`C203-5`): navy glass in navy walls.
15. **Mended, in the maker: a second giant thing landed in the first** (`maker-two.jpg`), and a chimney stack stood on a
    chimney. It comes smaller beside it now, or on top of it (an ice cream on the cup, a duck on the robot's head), and
    every chimney and tank looks for free roof (`onRoof`, `onSlope` in `place.ts`).
16. **Idea, bigger: tell people what they are looking at.** Tap a house-sized telephone and the card says only its
    type. Every design has a name ("Telephone exchange"), left out of the download to save about 2.5 KB; put
    them in a late file and show them in the card.
17. **Idea, small: a few more designs for the commonest lots.** A small home of the top level has three looks (turret,
    chalet, canal house), a small works of the top level two, so a long street in the 20k town shows ten of
    the same works. Neighbours differ and so do their colours, so it reads as a street, not a mistake.

## A phone's numbers

`scripts/dev/phoneprobe.mjs`, iPhone, the phone's own graphics, `main` (98f6c90b) and this branch one after the
other, twice. The Mac was busy with other work, so small differences mean nothing.

| | demo | 20k town | 110k city |
| --- | --- | --- | --- |
| A frame's work, paused (three views) | 3.7–5.2 → 4.3–5.8 ms | 3.8–4.7 → 4.0–4.4 ms | 4.9–6.9 → 4.9–6.1 ms |
| Triangles, whole town | 0.76 → 0.83 M | 0.65 → 0.75 M | 1.84 → 2.06 M |
| Draw calls, whole town | 118 → 118 | 108 → 108 | 172 → 172 |
| Graphics memory | 55, 65 → 61, 51 MB | 61 → 63 MB | 174, 143 → 119, 107 MB |
| The page's own memory | 436, 487 → 445, 464 MB | 335, 376 → 345, 361 MB | 726, 765 → 680, 722 MB |

So a tenth more triangles, the same number of draws, no more memory, and a good deal less of it in the big city. What
costs more is putting a block of the city together again when a building in it changes: about 13 ms of work a second before
and 22 now, in the 110k city on a processor slowed four times.

## Played and found good

- **A new town by touch, tutorial to 1,228 people**, sideways: every card's button in reach, nothing covered.
- **Every building in three towns wears a new model** (demo 1,001, Town20k 764, Ashton 192): none generated, and no
  two alike side by side. No lot of any type has fewer than two designs.
- **All 343 designs from four sides**, looked at by a script for flicker after the mending: only thin window frames far
  off still shimmer, as they do in any build.
- **All eight paints** by day and at night, from the street and from above; trying one on takes about 1.3 s in WebKit.
- **A district painted by finger**, repainted while the city ran at full speed (longest frame's work 17 ms, no frame
  dropped), and undone twice.
- **A mate on a phone painted a shared city**: the host saw it, both copies have the same hash.
- **Saved, left and came back**, in Chromium and WebKit: the paint is kept and the hash is the same.
- A house, a tower, a shop and a works on fire, a boarded-up terrace, sites at each stage, rain, fog, a storm, snow by
  day and by night, two festivals, a town on hills, the war buildings by day and by night.
- A scenario, this week's challenge (it says why its colours stay), and photo mode.
- **The maker by touch, sideways**, in Chromium and WebKit: open in 0.2 s, all nine shelves, dragging from the tray,
  pinching, turning, colours, 19 steps undone and redone, night, a long name, placed, tapped, changed. All twelve
  starts and sixteen surprises look right.
- **Every panel and pair of panels on a phone** sideways: each control 44 px or more, on the screen and on top.

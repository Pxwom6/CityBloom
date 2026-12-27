# A tap that did nothing

27 December 2026, branch `lost-tap`, on top of `couldnt-start` (e2fd6e92). Two friends at the see-saw, each a finger on their
own end: Ada's went, Sam's did nothing on either page (once, in WebKit, `e2e/mates-toys.spec.ts`). The brief: follow a tap
from the finger to the toy, name every way it can go lost without a word, and mend what is clearly wrong. A lost tap counts a
moment later, or says why.

**This was done by reading, and with the stage itself in a unit test** (`tests/inside/glass.ts`: the real `RoomStage`, camera,
finger and toys, two pages with a line between them, no graphics chip). Then the browsers had their turn (below), and showed
two ways more.

## The see-saw

The tap was the game's to lose. Whoever is in first stands just before the see-saw, so what is left of it for the other's
finger is its upper edge; a chair at the garden table lies a metre behind that, 17 to 25 px off on a phone. A chair within
26 px of the finger, and nearer to it than the toy's middle, took the tap, even from a finger on the plank itself: Sam walked
off to sit down. The test asked which toy a finger finds there (`found`), and was told the see-saw: that answer didn't know
of chairs. (That it was this and nothing else on that one run can't be shown any more; that it does this every time, with the
two standing so, can: `tests/inside/lostTap.test.ts`.)

## Every way a tap went lost without a word

| Where | What happened | Now |
|---|---|---|
| A toy with a chair behind it | the chair took it, though the finger was on the toy | on the toy itself, the chair only within 10 px of its middle (a lamp's pole before an armchair is still the armchair's) |
| A toy with a friend at it | the friend took it: one waved. With both players at the 28 toys for two, 223 of the 1,253 spots where the finger is truly on the toy | not whoever stands behind the toy, more than 12 px beside the finger, or over the mat it is on. Their body and their name are theirs as before |
| A finger beside a resting thumb | two fingers on the glass were a pinch at once: no tap, and the thumb no longer walked | a pinch is two that come down together (160 ms) or are both drawn |
| A pointer the browser has already forgotten | `setPointerCapture` threw before the finger was counted | it counts all the same, as in the street (`hold`, `src/ui/touch.ts`; the builder had the same hole) |
| Both reach for one lamp | the friend's word came a moment before the finger: on, and off again | within 350 ms of it, the two are one press |
| A chair, tapped while the other thumb walks | dropped in the next frame | they go there if the thumb is lifted within 2.5 s |
| A chair or the floor, tapped while dancing | the dance stopped, and so did the walk there | they go there |
| A chair somebody else sat down on first, or both at once | they stood there; or were stood up again | "Too late: somebody's sitting there now." |
| A chair there is no way to | nothing | "There's no way round to that one." |
| High on a wall, or the middle of a pond | the floor "behind the wall" was too far off: nothing | they walk to the foot of the wall (one that stands: over a folded one there is only the street), or as near as they get |
| The big button, as the toy goes out of reach | gone from under the finger, and the tap was the floor's | it stays 0.3 s longer |
| Tapped as "Next door" is on its way | it went to the room that was going; what was in hand there came along into the next, where that number is another toy, or none; a chair sat one down on arrival | "Knock, knock…" is all there is to tap; nothing comes along |

## What the browsers showed

In WebKit Sam's tap on the see-saw did nothing once more, with the chair already mended. Following it in the units:

- **Two who came in at the door at the same moment went on by themselves**, side by side, through the room and over the
  see-saw, for up to ten seconds: each sees the other where they were a moment ago, so each had the other just behind them,
  and both made room forwards. Within 50 ms of each other they went on for more than two seconds. The picture went with them, and what the
  finger had been aimed at was no longer there. Now one makes room to this side and one to that (`makeRoom`,
  `src/street/mates/apart.ts`; on foot only, the street's walkers as well): they stand still within a second.
- **A tap meant what was under the finger as it was lifted.** While the other thumb walks the picture goes on under it, and
  a tap takes 100 ms or so. Now it means what the finger was put on (`RoomStage.aim`; after half a second's rest, what is
  under it by then).
- **What is said could come to lie under the big button**: “Sit down” was there as the words were put beside it, and a
  moment later a longer name. The place of the longest is always kept free (`words.ts`).
- **The count of lines began again at 1** after a silence, so a test that waited for “one more” could wait for ever. It
  goes on now.

## Not lost, or left as it is

- **Words and names** never take a finger (`pointer-events: none`), nor does the plate with the room's name: it goes through.
- **A toy that is busy** starts again, for both; nobody owns one, and none refuses.
- **The friend's word for the same toy**: the higher count holds, the same count is one press, and what was touched is said
  again with every word for 4 s. Nothing goes lost there. (After 60,000 touches of one toy it would.)
- **A small toy beside a big one** still takes a finger that is on the big one's edge (88 of the 1,253): a finger is wide,
  and something answers.
- **A finger drawn more than 10 px** turns the room or walks: a drag, not a tap.
- **A finger the phone takes away** (a call, the share sheet) is no tap.
- **Two presses of the big button in one frame** are one. It takes a page at five frames a second.
- **The sky over the walls, and the street round the room**, have nothing to answer.
- **The floor, tapped while the thumb walks**: the thumb has them.
- **A thumb and a tap that come down within 160 ms of each other**, the thumb drawn before the tap is lifted, are still a
  pinch: else two hands on an upright phone couldn't zoom.
- The **map's camera**, the battle map and the menu's map also call `setPointerCapture` unguarded. There it is the last thing
  they do, so a drag may lose its hold but nothing is lost; not touched.

## Tests

`tests/inside/lostTap.test.ts` (17) and 11 unit files near it: 937 pass; types and lint clean. Against the code as it was,
15 of the 17 fail: 12 of them on the lost tap itself; the three for the walls only because that stage has no `meant` to ask
(there a spot whose floor lies more than 1.75 m beyond the wall had no way to it, seen in a probe). That what was in hand came
along into the next room was found by reading; the test shows that it no longer does.

## To run when the iMac is free

`e2e/lost-tap.spec.ts`, then `inside`, `inside-words`, `mates-inside`, `mates-toys` (Chromium and WebKit).

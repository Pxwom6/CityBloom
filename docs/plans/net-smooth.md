# A shared city that feels like one's own (branch `net-smooth`)

The owner, playing with mates: "it seems really delayed". Asked for on 24 December 2026.

## What was slow, measured

`npx tsx scripts/dev/netdelay.ts` plays two players without screens over a slowed line, each sim paced as the page's worker
paces it; `node scripts/dev/netfeel.mjs` presses real buttons in two real pages and times it to the frame that shows it.

1. **A game that fell behind stayed behind, for good.** The worker ran a shared city at exactly the room's speed and only
   hurried when it was more than 6 s (at 1x) behind. A phone put away for three seconds was three to five seconds late for
   the rest of the evening, and with it everything its player did and saw.
2. **The city ran up to 6 s ahead of the slowest machine** and then stopped and started with it. A phone that manages two
   thirds of the speed saw its own road after eight seconds.
3. **On a line of 400 ms the city ran at three quarters of its speed**, in jerks: the page keeping time took the room's
   answer to its last word but one for where the city stood, and lost the time between.
4. **On a good line** it was still half a second: the frontier moves twice a second, and nothing was drawn meanwhile but a
   faint outline.
5. Mates' cursors and outlines jumped four times a second.

## What was done

- `src/sim/sharedPace.ts` (the worker's pace): behind by more than 0.75 s, it runs quicker the further behind it is, over 2 s
  straight there; and it goes **straight to the tick of anything a player did**, at once when it arrives, not at the loop's
  next turn. Which ticks events belong to doesn't change, so lockstep is as it was.
- `src/net/session.ts`: the page keeping time counts from its own last word (`clockAt`), not from the echo; the lead is 4 s of
  play at every speed.
- `src/net/keepUp.ts`: each page says how much it has left to run (`status.back`, passed on in `ticks`); the city goes at the
  pace the slowest machine manages. A stop in the line or a long line slows nobody.
- `src/client/ahead.ts` with `src/render/aheadRoads.ts`: roads, buildings, zones and the bulldozer are **on show at once**, with
  their sound and the money gone, if this page's own sim says the city would take it (a preview, as the tools ask all the
  time). Only the page's mirror is touched, never the sim. The city's own next frame takes its place; refused, it is taken
  back with the reason. The outline in the player's colour comes back when the room takes over 0.7 s.
- The road pen goes on at once from the end of a road on its way; by touch the tools are put down at once.
- Pause and speed answer at once on one's own page.
- `src/client/showTime.ts`: the time on show (cars, light) follows the city evenly instead of standing and starting. Shared
  cities only.
- `src/render/glide.ts`: mates' cursors, outlines and the view one follows glide between their pages' words.
- The players' list says how each connection is: good, slow or lost.

## Small decisions

- **No second sim running ahead.** It would show growth and money exactly, but doubles the memory of a phone, and what a
  player waits for is what they just did.
- **Bulldozed roads stay red until the room answers**: taking a road away moves its junctions, and a wrong guess would show.
- **The frontier still moves twice a second**: what a player does no longer waits for it, so more words would only cost.
- **One question every ten seconds** (`ping`, answered by the room in its sleep) measures the line.
- **Protocol stays 11.** `back` is optional both ways: an older room drops it, an older page ignores it.

## Numbers

See the end of the file.

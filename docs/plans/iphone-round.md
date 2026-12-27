# A round on the owner's iPhone

26 December 2026, branch `iphone-round`, on top of `light-start`. The brief: play the game as the owner does, by finger on
an iPhone held sideways, once upright, and with two phones in one city; write down what is wrong only there, and mend it.

**It was played in Playwright's WebKit** (Safari's engine), with the owner's screen (874 by 402), the island's and the home
bar's insets, and fingers made in the page. The iPhone simulators of iOS 27.2 on this Mac need the owner's yes, which had not
come: **nothing below was seen in a simulator or on a phone.** What only they can show is under "Not tried".

## Found and mended

| What was wrong | Why | Shown by |
|---|---|---|
| A finger the phone takes away without a word (its share sheet, a call, the way home) left the thumb stick dead until one went up and down again; a room's stick and a ride's look round the same; one finger on the map or in the builder pinched with the lost one | Each counted its fingers and waited for a release that never came. The first finger alone on the glass now starts afresh (`loneFinger`, `src/ui/touch.ts`; the map's own `forgetGone` waits half a second more, so that no real pinch is taken for it) | `tests/lostFinger.test.ts`, `tests/cameraTouch.test.ts`, `e2e/iphone-round.spec.ts` |
| A photo taken down in the street asked for the share sheet 95 ms after the finger came down. An iPhone opens it only for a finger that has been lifted: a slower press got a file to download | The button answers as it is touched. The picture is still taken then, and handed over once the finger is up (`Street.shutter`) | `iphone-round` |
| Joining a friend's city sideways, the card on how rooms work ran off the bottom with its button, under a second card | It is longer than the screen is high. Its words scroll and its button stays; the tip waits for it | `iphone-round` |
| Whoever *made* a room had that card too, over the invite | They were told they are the host only after the card had been put up. (The test of it had tips switched off) | `iphone-round` |
| "How rooms work", upright, opened the card under the room's panel | The panel makes way for it | `iphone-round` |
| A name typed on joining was put behind the suggested one: "PipMia" | The suggestion goes as they type their own | `iphone-round` |
| The builder's first cards, turned upright and back: pictures cut off, names to one side, for good | Safari kept the pictures as wide as they had been. The card's column may be no wider than the card | `iphone-round` |
| The steps to install stood over a notice and stayed: its OK was pressed in vain | The next press anywhere puts them away. They also say that Share may be behind Safari's three dots | `iphone-round` |
| The menu's notice lay 5 px over Play | It was measured without the island's side | `iphone-round` |

## Played, and right

- The menu and its twelve screens, eleven panels, six tools, the pause menu, the street, the wardrobe, a room, a car, the
  coaster, the wheel, the tower and the photo's card: each turned upright and back while open. Nothing covered or off the
  screen either way, and every box of the 35 places where it was before the turn, but for the builder's.
- Turned with a thumb on the stick, and with both thumbs on the wheel and Go: they walk and drive on.
- In all of it the page never scrolled, zoomed or selected a word, and nothing was thrown.
- Two phones: Mia joined by the code, both went down, waved, and Leo drove off. Her page was then frozen for 62 s: he saw
  "away", and she came back on the same tick of the same city.
- The browser tests of all this, run in WebKit first: 62 of 63 pass (the owner's phone, the street, rooms, rides, two
  friends in the street, in a room, at hide and seek and in one train). The one that doesn't is under "Left".
- Following a friend into a room, hide and seek and one train for two were not played by hand: those tests play them.
- After the mends: 39 of 41 in WebKit (`review-touch`'s two need Chromium's own fingers, and can't start in WebKit), 105 of
  105 in Chromium on the iMac, and the 84 unit test files near the work.

## Left

- **Two in one car** isn't in the game: friends share a train, a pot or a bench, not a car. It would need something new said
  between the pages, so it is for another update.
- Coming out of a house with a deep porch, its beams fill the picture until one steps out (any browser).
- `owner-phone`, "with the interface at its biggest": one test fails in Playwright's WebKit, where made-up fingers
  can't scroll a row of tabs. It passes in Chromium.

Pictures: `docs/screenshots/iphone-round/first.jpg` (the first three rows before and after).

## Not tried: only a simulator or a phone can show it

Adding it to the Home Screen and opening it from there; Safari's own bars coming and going, and its swipe back; the real
keyboard over a field; whether the share sheet, a call or the way home does lose a finger, and where the page is when they
have gone; the page put to sleep by the phone itself; two devices. The owner's ten things are in PROGRESS.md, "To try on the phone".

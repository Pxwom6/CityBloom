# The menu refresh

The owner, 22 December 2026: "can you do a major refresh on the map picker, it looks real shit, actually, all menus
that you think need a refresh, do them as well". Part of the polish update (branch `polish`).

## What was wrong
The menus read like web forms: plain cream boxes, 11 px grey sentences under everything, tick boxes, the browser's own
drop-downs, a blurry 128-pixel map, and nothing that looked like this game. On Scenarios the Back button lay over the
list. Every screen had its own spacing and its own idea of a button.

## The look: a toy box
Citybloom is a toy town, so a menu is a toy box: a **coloured lid** with a skyline along its foot, the screen's badge and
its name; **warm paper** inside; things to pick are **picture cards**; options are **switches**; buttons are **chunky, with
an edge that goes down** when pressed. One colour for each place: Play blue, Multiplayer violet, Create orange, Learn
green, trouble red, everything else slate.

The pattern is `src/ui/menus/NewCity.tsx`, and the pieces are `src/ui/menus/kit.tsx` with `src/ui/styles/menus.css`:
`MenuScreen` (lid, scrolling body, foot that stays), `Section`, `Toggle`, `PickCard`, `Choices`, `Tabs`, `Field`, `Empty`,
`More`, and the classes `mbtn` (`primary`, `quiet`, `danger`, `small`), `mpicks`, `mtoggles`, `mrow`, `phone-only`.
`src/ui/menus/MapStage.tsx` shows a map as a model on its table (`src/render/mapDiorama.ts`), real land from the sim's own
generator (`src/client/mapModel.ts`).

## Rules for a screen
1. **Show, then say.** A picture, an icon or a number first; one short line at most under a name. Cut sentences that only
   say what the control already says. No text under 0.8125rem.
2. **One obvious next step**, a primary button at the foot that says what it does ("Build Sorrelford", not "OK").
3. **Nothing important below the fold** at 1280 x 800, and nothing under or behind anything else at any size.
4. **Empty is an invitation**: `Empty` with a picture, what will be here and the button that starts it.
5. **Keep what works.** Every `data-testid`, every option, every refusal's reason and every keyboard path stays (the e2e
   suite and players' habits lean on them); Esc and the phone's back gesture close a screen as before. Words may change
   where they get shorter and clearer; British English, plain, no jargon.
6. **Phones are not an afterthought**: iPhone 13 upright (390 x 664 in the emulation) and sideways, 44 px presses, 16 px
   fields, `var(--vh)` never `vh`, hover styles inside `@media (hover: hover)`.
7. **For everyone**: names for screen readers, a visible focus ring, contrast 4.5:1, never colour alone, reduced motion.
8. No new dependency, font or downloaded picture: icons are drawn in `icons.tsx`, pictures come from the game.

## Tools
`npx vite --mode test --port 42xx --strictPort` for a live preview, then
`node scripts/dev/menusheet.mjs <out> --url http://localhost:42xx/ --only new,load` photographs screens on a laptop, a
phone upright and a phone sideways. Look at every picture.

# Decisions

One line each: what was decided and why. Newest at the bottom of each section.

## M0
- Working title **Citybloom** (`GAME_TITLE` in `src/config.ts`): original, warm, no genre trademark.
- TypeScript 6.0 rather than 7.0: typescript-eslint supports TS < 6.1 only.
- @playwright/test pinned to 1.56.x to match the pre-installed Chromium 141 (build 1194) in the cloud VM.
- Compressed calendar: one day/night cycle is one calendar month (1440 one-minute ticks), so lighting, rush hours and the monthly budget share one clock and 20 game years stay playable.
- Speeds 1×/2×/3× = 8/16/24 ticks per second (a month takes 3 / 1.5 / 1 minute).
- Preact for the UI: tiny, JSX, hooks; panels like the budget and inspector would be painful in raw DOM.
- Buildings are chunk-merged rather than instanced, because procedural variety makes too many distinct models for instancing to pay off.
- Traffic is an aggregated assignment that also performs job/shop matching, so employment depends on the real road network.

## M1
- Roads are quadratic Béziers; free-form strokes are fitted with a chain of ~48 m quadratics.
- Roads drape over the terrain (no terrain flattening); max grade 12 % over 16 m, min curve radius 18 m, min junction angle 28°.
- Crossing an existing road splits both at the crossing; ending on a road makes a T-junction. Crossing the regional highway is not allowed.
- Water blocks roads until bridges arrive in M6.
- Zone cells are 8 m squares, 4 rows deep on both sides of every road; overlaps resolve by priority (occupied, then lower row, older road, lower column). Cells that become invalid lose their zoning.
- Zone painting only changes empty cells: existing buildings keep their cells until bulldozed, so a stray brush stroke never destroys a neighbourhood.
- A brush drag is one undo step (commands carry a stroke id and the sim merges them).
- Bulldozing a road refunds 25 %; undo refunds 100 % and re-merges roads it split. Undo covers placements only (spec).
- Removing a road removes its zone blocks; buildings on them are demolished (shown in the bulldoze preview from M2).
- Snapping (nodes, roads, 45° steps relative to world axes and existing roads, optional 8 m grid) happens on the client for responsiveness; the sim re-validates every command.
- Keyboard: T roads, Z/X/C/V zones (R/C/I/dezone), B bulldoze, H or Esc select, Tab road mode, G grid, [ ] brush size, Ctrl+Z or U undo. WASD/QE/RF/+− stay on the camera.
- Save format stays at version 1 until M2 introduces real save/load; from then on every format change bumps the version with a migration.

## M2
- Buildings are archetypes by zone × density × wealth × level (`src/data/buildings.ts`); density is set by the road type and population unlocks (medium at 800, high at 5,000), wealth by land value.
- If a bigger footprint doesn't fit when upgrading, the building rebuilds in place on its lot (capacity scales with lot area), so packed streets still upgrade.
- Employment and shopping come from one nearest-first matcher over the road graph (DESIGN §3.8), so jobs need a road connection. Residents from outside the city don't commute in (no regional commuters) to keep the loop readable.
- New residents aren't counted as unemployed until the next matching round (avoids a move-in/move-out flicker).
- Upgrades need mood ≥ 0.62, occupancy ≥ 88 % for 3 hours and positive demand for that zone. 0.62 is reachable before services exist; revisit once services add positive factors (M5/M12).
- High wealth can't move in until services exist (M5); M2 caps wealth at medium.
- Industry "wealth" is the industry tier (heavy, manufacturing, high-tech); M2 grows heavy industry only (education drives tiers in M7).
- Growth needs the lot's road to be connected to the highway; cut-off buildings gain distress twice as fast and are abandoned within about a day.
- Demolishing zoned buildings is free (no cost, no refund).
- Loading a save reloads the page into `?load=<slot>`; this keeps the renderer's setup path single and robust.
- Saves are gzip-compressed JSON in IndexedDB; exports use the same bytes with a `.citybloom` extension.

## M3
- Money is integer dollars. Hourly accruals carry their fractional remainder per ledger category, so `treasury = month-start treasury + Σ ledger lines` holds exactly every tick (checked in test mode).
- A month is one day/night cycle, so monthly rates accrue in 24 hourly steps; the budget closes at midnight and keeps 24 months of history.
- Loans are annuities paid hourly (interest first); up to 3 at once; early repayment settles the balance. Bigger loans unlock with population.
- Bankruptcy: the treasury may be negative for 48 hours (two months); then the city is bankrupt, the sim stops and every command is refused. Sandbox never goes bankrupt.
- Low-money warning when the monthly net is negative and the treasury covers less than three months of it.
- Tax changes affect demand (average rate per zone), spawn chance per wealth level, and each building's mood (weighted by wealth sensitivity).
- Department funding scales upkeep linearly; effectiveness follows `f ≤ 1 ? f : 1 + ½(f − 1)`. Road maintenance funding only scales cost until traffic (M6) uses it for road wear.
- Policies are listed under Money in the spec but built in M10 with progression; the ledger already has a `policies` line.
- Budget charts use two single-axis charts (treasury line, net-income bars in the diverging blue/red poles), never a dual axis.
- Save format v2 adds the economy; `migrations[1]` upgrades v1 saves with default taxes and funding (tested).

## M4
- Service vehicles move at a visual speed (0.2 m per tick per m/s of road speed), not at real speed in game time; incident timings are tuned in ticks to match (DESIGN §3.7).
- Civic buildings are placed beside a road, facing it, sliding along it with the cursor; the sim validates road frontage, water, slope, overlaps, unlocks and money. Zoned buildings in the way are demolished (shown in the preview).
- Utilities go to consumers in order of road distance from the nearest producer, per connected network; with too little capacity the far end goes dark first.
- Consumption follows capacity (not occupancy) so supply needs don't swing with move-ins.
- Businesses close after 12 hours without power or water and reopen when both return; homes don't close but their mood drops (-28 % each for power and water, -15 % for sewage), which leads to abandonment within about two days.
- A pump draws polluted water when ground pollution under it exceeds 0.25; its share of the network's water is "polluted" for every building on that network (sickness arrives in M7).
- Garbage accumulates per building; trucks go to the fullest buildings within reach and also empty neighbours within 48 m. Landfills fill up; recycling earns trade revenue; incinerators turn yesterday's burn into power.
- Bulldozing a civic building refunds 25 %; undo refunds 100 %.
- Data maps mute the scene and paint values with the reference data-viz ramps: diverging red–grey–blue for supply (bad→good), sequential blue for amounts. A legend names both ends.
- Problem icons are one Points draw call with a canvas-drawn atlas; one icon per building, most urgent first.

## M5
- Coverage is sampled every 24 m along each road (not only at junctions), so it fades smoothly along long streets; buildings read it at their frontage and the data maps tint the roads themselves.
- Service ranges are travel seconds at free-flow speed: a fire station fully covers ~300 m of street and fades out by ~600 m, so a mid-sized town needs several stations. Parks reach only a block or two.
- The coverage table is cached and dropped whenever roads, service buildings or funding change, keeping it a pure function of saved state (exact reloads mid-hour).
- Buildings without power or water (below half) now gain distress whatever their mood: services had made towns happy enough to shrug off a blackout, which isn't believable.
- In-place upgrades don't use up new-building construction slots; otherwise a happy town stopped spreading while it upgraded.
- Garbage trucks carry 90 units (was 60): one landfill now serves about 2,500 residents.
- Fire engines lower intensity by 0.012 per tick at the scene, so a fire caught early is out in about an hour; unanswered fires burn for ~16 hours before collapsing into rubble, which clears after 36 hours.
- Crimes and emergencies are incidents with a response window (7 h and 10 h); only unanswered ones raise the crime map or cost a life, so police and ambulances matter through response time.
- Health capacity (beds) is shown only once sickness exists (M7); in M5 clinics and hospitals provide coverage and ambulances.
- Wealth level 2 needs fire, police and health coverage ≥ 0.4 at the lot; wealthier homes weigh missing services 1.5× (low wealth 0.6×).
- The inspector lists up to three "would help" suggestions drawn from a building's worst mood factors.
- A debug/test `ignite` cheat starts a fire in a building; M9's disasters menu builds on it.
- Toasts move left of the inspector while it's open so they never cover it.
- Data maps are lit as midday whatever the clock, so they stay readable at night.

## M6
- Traffic volumes are part of the saved state (daily PCU per segment), updated every matcher round by successive averages with step 0.2: 0.35 flip-flopped between routes; 0.2 settles within a game day.
- The day is compressed: 25 % of a day's traffic falls in the rush hour, so small towns flow and towns of a few thousand jam at bottlenecks.
- BPR alone made a jammed 120 m link cost seconds; an oversaturated road also adds the average queue wait (up to 10 minutes × (1 − c/v)), which is what makes a bottleneck hurt.
- Coverage maps stay on free-flow times (stable, cacheable); real responses are slowed by traffic via the vehicles' congested speeds.
- Visible traffic is client-only and non-deterministic: it samples real sim trips but never feeds back. Trip samples aren't saved; after loading, cars reappear at the next assignment round (≤ 2 game hours).
- Freight imports and exports always succeed through a connected highway; goods shortages don't yet affect shops (possible M10 trade specialisation hook).
- Road upgrades cost the difference between the two road types (downgrades are free, no refund) and keep buildings by keeping cell indices; buildings are lost only where the new width leaves no room.
- Bridges need at least a street, span at most 360 m and need ~68 m of dry land at each end for ramps; roads can't meet on a bridge.
- Buses follow SimCity 2013: a depot plus stops, no hand-drawn lines. Each depot runs one loop through the stops it reaches first, visiting them nearest-first. Commuters choose by door-to-door time with a 300 s car-hassle allowance; shopping trips stay by car.
- Road unlocks (boulevards at 20k) are now enforced by the sim as well as the UI.

## M7
- The wind is a pure function of the seed and the tick (a prevailing direction with a seasonal wobble), so it needs no saved state and the renderer's smoke drifts the same way as the sim's pollution.
- Sickness is aggregated per home as a fractional count (no individual residents); deaths come off the population as whole residents, the fraction by chance.
- Hospital and clinic "beds" use the M5 capacity field; beds go to the nearest sick first, like school seats.
- Education is an average level per home rather than per-resident degrees; the shares at each level are read off the average. This keeps saves small and still lets schooling visibly move industry up the tiers.
- Industry retools to the tier the workforce supports without needing the usual upgrade conditions (2 % chance per building per hour): tiers track education, not mood.
- Trees and parks absorb air pollution; there's no tree-planting tool (SimCity 2013 had none either) — parks are the player's lever.
- Unprotected fires spread much less than in M5 (spread chance 0.06 → 0.02 per 30 ticks, collapse after 450 ticks instead of 700): the e2e screenshots showed whole streets burning in towns without a fire station.
- The air pollution map shows values ×2.5 so that the thin but harmful downwind plume (0.05–0.2) is visible.

## M8
- Advisors are pure queries over the sim state every 2 s rather than saved state: nothing to migrate, and they can never disagree with the data maps they point at.
- Only the first new urgent advice of a refresh pops up as a toast; the rest go straight to the notification log. The first e2e screenshot showed three red toasts about power, water and sewage at once.
- Resident thoughts are chosen by hashing building ids with the game hour, not with the sim RNG, so asking for them can't change the simulation.
- Street names live only on the client (derived from segment ids); a save doesn't need them and they come out the same on every load. *Superseded by P10: street names are saved per segment (save v24).*
- Audio is not positional: at city scale the mix already follows the view, and panning individual sources would cost more than it adds.
- Pedestrians walk the sim's sampled short trips, but those trips are still counted as car trips on the roads; the walkers are a visible sample, not a separate travel mode. A walking mode share is a possible M12 refinement.
- Tilt-shift works on the finished frame (copy + two blur passes) instead of an EffectComposer chain, so the tone-mapped look and the custom shaders (sky, water, lamp pools, smoke) stay identical with it on or off. It's off by default.
- Player settings (volumes, mute, tilt-shift) live in localStorage, per device rather than per city; M11 adds the rest to the same record.
- Street-lamp light is faked with additive quads (with polygon offset so they survive at distance) rather than real lights, which would multiply the lighting cost per lamp.
- The variety pass adds about 45 % more triangles to a low-density home (93 → 139 on average) for gardens, trees and cars; mid and high density are almost unchanged, and those dominate big cities.

## M9
- Disasters are saved state, but their motion (tornado position, flood level, meteor fall) is a pure function of their parameters and the tick, so the client animates them smoothly and a save/load mid-disaster carries on identically.
- Floods set their peak from the local shoreline (1.8 m above the typical land near the water) rather than a fixed height: the maps' banks range from ~3 m to ~11 m, and a fixed level either did nothing or drowned everything.
- Closed roads leave the routing graph, but "linked to the highway" uses the network as built: otherwise a day's repairs marked whole streets as cut off, doubled their distress and emptied them.
- Disaster repairs take 6–24 h for roads and 8–24 h for civic buildings (the first draft had up to 72 h): longer outages pushed whole towns past the 48-hour abandonment threshold and they never recovered.
- Abandoned buildings nobody moves back into now crumble after four days. Without this, a town that lost its businesses in a disaster stayed scarred for good, since empty shops can't pass the reoccupy test with no customers around.
- Earthquake magnitudes are skewed towards the low end (5.6 + 1.8·u²): a magnitude-7 quake in the middle of a small town destroys about a third of it, which is right for a rare big one but too much as the average.
- A direct meteor hit destroys a civic building outright (the player rebuilds it); other disasters only knock civic buildings offline for repairs.
- The disasters menu works whether or not random disasters are on: the setting only stops them striking by themselves.
- Disaster collapses are their own event ('collapsed', logged but not toasted); the report when a disaster is over sums up the damage instead of a toast per building.

## M10
- Unlocks go by the highest population ever reached, not the current one: losing residents to a disaster or a bad budget shouldn't take away buildings the player has already used.
- Every unlock threshold sits exactly on a named milestone (nine, from Hamlet to Metropolis, never more than 2.5× apart), so each one arrives as a batch with a celebration instead of things trickling in unannounced. Existing thresholds moved to the nearest milestone (e.g. gas power 1,200 → 2,000, hospital 4,000 → 5,000, university 15,000 → 20,000).
- The unlock-all cheat opens up buildings, roads, policies and modules but not zone densities, which follow the city's own growth; sandbox mode unlocks both. Tests rely on the cheat to place services without changing how towns grow.
- Each policy has exactly one effect in one system, sized to be clearly measurable (−25 % to −50 %), so tests can check it and players can see it on the relevant data map or ledger line.
- Free buses have no fares to remove (the game never charged fares), so they act on the mode choice: the bus counts as five minutes quicker.
- Modules are added from the building's inspector, once each, and appear as a small annex in a back corner of the lot rather than extending the footprint, which would have to re-check roads and neighbours.
- Specialisation buildings are civic buildings with extra fields (tourism, resource, freight, research), so placement, funding, upkeep, damage, disasters and the inspector all work for them unchanged. Two new budget departments (Tourism; Trade and research) scale them.
- Visitors don't drive through the traffic model yet (they're counted, spend and shop); tourist traffic is a possible M12 addition.
- Landmarks are unique; hotels, mines, wells and freight terminals aren't (a second terminal adds half again, a third nothing).
- Achievements are checked in the sim (deterministic, saved with the city) and are off in sandbox mode.
- Growth all the way to 100,000 residents is exercised in M12's large-city benchmark; M10 checks the unlock table itself (every milestone unlocks something, nothing unlocks between them).

## M11
- Starting, loading or quitting a city reloads the page (with `?new=1&…` or `?load=<slot>`), instead of tearing down and rebuilding the worker, renderer and mirror in place: it's the simplest way to guarantee a clean slate every time. The URL is reset to `/` after boot so a browser reload lands on the main menu, not on a fresh copy of the city.
- The main menu is drawn over a real, paused map (the default seed) with the camera slowly circling, rather than a static picture, so the first thing a player sees is the game's own look.
- Continue opens the newest save of any kind (autosave, quick or named). Quitting to the menu autosaves first, so Continue always resumes exactly where the player left.
- Escape opens the pause menu only when there's nothing else for it to do (cancel a drag, leave a tool, deselect, close a panel), as in most PC games. Any menu over a city pauses it and restores the previous speed on close.
- Settings are per device (localStorage), not per city; the Random disasters switch in Settings changes both the city being played and the default for new ones.
- Graphics quality is three presets (pixel ratio, shadow map size, crowd sizes) rather than many sliders; shadows, draw distance and tilt-shift have their own switches. The shadow-map sizes top out at the size the game already used (2048), so "High" is unchanged.
- UI scale reuses the rem-based `--ui-scale` root font size the design tokens were built on, instead of CSS zoom.
- Difficulty changes starting money and upkeep only (×0.8 / ×1 / ×1.25): it makes the early budget easier or harder without changing how the city grows, which the balance work in M12 tunes.
- The new-game screen previews the map by sampling the sim's own terrain generator on the main thread (128² samples), so the preview always matches what gets built.
- The tutorial's steps check the city's state rather than counting clicks, so doing things out of order or reloading mid-tutorial works; its progress is kept in settings. Tips show once each and never during the tutorial.
- Autosave defaults to every 5 minutes of real time (not game time), into a single `auto` slot; manual saves are never overwritten without a confirm.
- A loaded or continued city opens paused (the player gets their bearings, and nothing happens behind a loading screen); a new city starts at normal speed, since nothing happens until the first road anyway.

## M12
- Balance is judged with `scripts/balance.ts`, which plays three scripted mayors headlessly for 20 years. The careful one is meant to play like a sensible person: it follows the advisors (matching on advisor and title, one fix per kind every two months, services in proportion to population), sites pumps on clean ground water, clears abandoned buildings or small homes when a service needs room, expands a district at a time and borrows only while the budget is positive, and cuts taxes when comfortably off.
- Septic tanks (new: $1,500, 120 sewage, placeable anywhere, taint the ground nearby) give a hamlet sewage without a kilometre of road to the river: water is 0.7–1.6 km from the highway on every preset, so the outflow alone was a wall rather than a trade-off.
- The tax base doubled (R 24/44/80, C 60/100/160, I 50/90/140 per month at 100 %): at the old rates a 700-resident town earned about $1,400 a month against about $2,200 for basic utilities and four services, so even careful play went broke. At 2× the careful city is tight for its first years and then grows steadily; 1.25× and 1.5× stalled for 5–8 years.
- Garbage trucks carry 400 units (was 90), landfills hold 150k (was 80k), recycling handles 1,600 a day (was 900) and incinerators 2,400 (was 1,400): with every truck always out and each stop filling a truck, collection couldn't keep up in any town past a few thousand residents, whatever the player built.
- Mature cities run a large surplus (tens of thousands a month at 15k residents). That's left in on purpose: lower taxes, landmarks, specialisations, the university and nuclear power are what it's for.
- The hourly systems now run on different minutes of the hour (utilities :00, coverage :06–07, health :12, garbage :18, pollution :24–25, matching :30–33, happiness :36, lifecycle :42, economy :48, land value :54) instead of all on the hour tick, so a 100k city's worst tick is its slowest system rather than their sum. Stored moods are therefore up to an hour old when read later in the hour, as the inspector shows.
- Commute matching is split over four ticks. A save finishes a round in progress first, so a loaded city carries on exactly like the one that was saved; the only side effect is that saving mid-round settles that round a tick or three early.
- Two tests measured noisy quantities against thresholds they only just cleared: the crime policy test now sums the hourly crime risk (as the fire-safety test does) instead of counting random crimes, and the bus test averages commutes over eight samples. The bus line's measured effect on commutes is 2.5–4 %, so its bar is now 1.5 % (the traffic cut on the jammed link, the main effect, keeps its 15 % bar).
- Render at 100k: rather than per-building LOD models, the draw-call budget is met by merging more per draw (buildings per 256 m chunk, civic buildings per 512 m chunk instead of one mesh each, roads and zone cells per 512 m) and by dropping shadows for far tree regions. Bigger chunks cost more to rebuild, so building chunks rebuild one per frame (screenshots flush them). Triangle count at the overview stays above the early 1.5M target; it's listed for the Mac check.
- Problem icons shrink (to 8 px) and fade (to 55 %) beyond ~1.5 km: at the whole-city view a big city's icons had buried the city; hotspots still show.
- The debug panel gained an "Unlock all" cheat, which the spec lists and only the command had.
- The main menu shows a pre-grown demo town rather than the bare map: a saved city (135 KB) made by the balance tool's careful player (`--demo`: disasters off, unused zoning cleared, 15:00 on the clock) and loaded like any save. It runs at normal speed so cars move and night falls, with notices silenced in menu mode. A save beats simulating a town at boot (seconds of work on every visit) and a hand-built layout (another thing to maintain); a unit test keeps it loadable as the save format moves on.
- A save that can't be read no longer hangs the page on "Loading": the worker answers `loadFailed` and the page opens a fresh map with a toast (and the menu falls back to the bare backdrop).
- The final playthrough is a Playwright spec (`npm run playthrough`, left out of the normal run like the soak): a first city through the real UI, from the main menu and tutorial to a two-year-old town, paid for from the city's own money, with screenshots at each stage. Only game time is fast-forwarded.
- Terrain generator version 2 (new cities): hills fade to about 4 m within ~450–1050 m of the highway entrance. The final playthrough found that on a third of random river seeds a plain avenue and four side streets off the highway were partly "Too steep"; now 400 of 400 sampled seeds across the presets take them. Terrain is regenerated from the seed on load, so cities keep the version they were founded with (`GameOptions.terrain`; saves from before, v9, migrate to 1 and keep their ground).
- A dragged road no longer chains: only click–click drawing keeps going from the last road's end. The playthrough showed that after dragging one road (as the tutorial says to), pressing to drag the next built a stray road from the old end to the new press point, and charged for it. A drag that can't be built starts over too, with the reason in a toast.
- A road drawn along the dead ends of several streets joins every end within 2.5 m of its centre line (T-junctions), not only the ones it crosses exactly: hand-drawn street ends land a metre or two off the line, and the playthrough's "close the grid" road was rejected as too close to them.
- Fixed (found by the playthrough): in a new city, finished buildings and civic buildings drew only their shadows. three.js keys shader programs on the `onBeforeCompile` source text, identical for the plain and the clipped (construction) building materials, so whichever compiled first served both; a player's first construction sites compile the clipped one, which discards everything above ground for meshes without its clip attribute. Each variant now has its own `customProgramCacheKey`. Test towns built through the API usually drew a civic building first, which hid it; M2 now reproduces the player's order and checks, by reading the canvas with each group hidden and shown, that buildings and civics are really drawn.
- M2 hashes the city after saving rather than before: saving settles a commute-matching round in progress, so the saved (and still running) city is the one to compare with the loaded one.
- The school test now checks primary places (`seat1`) directly, nearest quarter all seated and farthest mostly not, instead of blended education coverage against a 0.2 margin it had cleared by 0.01; the terrain change moved the town slightly and tipped it. The property is unchanged (coverage still falls with distance, asserted too).
- PROGRESS.md opens with the milestone checklist (CLAUDE.md) and puts the summary and ideas for what's next straight after it (SPEC §9 asks for them "at the top").


## Playtest fixes
- The civic inspector's red button was blank because a leftover M2 rule (`.btn.danger { color: negative }`, red text on the plain button) sat later in the stylesheet than M11's solid red danger button and won, so every danger button since M11 drew red text on red: both inspector bulldoze buttons and the load screen's "Delete". The old rule is gone.
- The bulldoze button now has the bulldozer icon and says what comes back ("Bulldoze (refund $1,250)", or "no refund" for a zoned building), and asks first: an inline confirmation names the building, repeats the refund and says it can't be undone, with "Keep it" focused. Inline rather than a modal dialog, matching the load screen's delete confirmation.
- `e2e/ui-labels.spec.ts` walks the interface (menus, every tool, panels and budget tabs, inspectors, debug panel, tip, tutorial, pause/save/load/settings) and fails if any visible button has no accessible name or shows text below 3:1 contrast against what's actually behind it (3:1 rather than 4.5:1 so muted secondary buttons pass while invisible ones can't; disabled buttons are exempt, as in WCAG). It checks each run of text against its own element (a badge on a button) and waits for colour transitions to finish, and it plants a nameless icon button and a red-on-red button first to prove it catches both.
- The audit also caught a hover bug: `.shell-btn:hover:not(:disabled)` outranked `.shell-btn.primary`, so hovering "New city" put its white label on the pale hover background. The primary hover rule now has the same specificity.
- Icons are `aria-hidden`: buttons carry their own text or aria-label.
- Garbage, measured first (`scripts/dev/garbage.ts` on the playtest save, Ashton: 1,331 residents, one landfill 317 m from the town's centre): the city made about 1,040 units a day and the trucks brought back 890–1,090, with 600 on the streets and 4–8 buildings showing piles. All four trucks were out 94 % of the time, on 7.2-hour trips (3.5 h driving each way over 411 m, 12 min loading, no traffic delay) carrying 80 of their 400. Moving the landfill to the middle of town halved the trips to 3.4 h and cleared the piles: the site's distance, not congestion, set the pace, because each truck made one stop per trip. That's also what separated the playtest from the balance tool, whose careful player dropped its landfill on a random road near the middle.
- Before the first landfill garbage piled up without a practical limit (1,000 per building): the planned test town reached 11,310 units at 66 buildings after ten days, and lost 15 % of its people.
- The cause fixed: trucks now work rounds, driving on from stop to stop until 85 % full (or 10 stops) before the long drive back, so one drive from the edge of town serves many stops. On Ashton with the same four trucks: 250 on the streets and no piles. Rounds rather than faster trucks, because vehicles move at their drawn speed, and teleporting or speeding them would break what the player sees.
- Piles stop growing at 120 per building (twice `bad`, where a pile already does all its harm), so a late landfill inherits a bounded debt: after ten days without one, 8,367 units instead of 11,310, cleared in two days.
- Extra trucks are a repeatable module (`max: 4`) bought in the garbage section of the inspector rather than the Modules list, next to the figures that call for them: $1,200 and +$45/month each (a landfill is $9,000 and $240/month), available from the start, scaled by garbage funding like the rest of the fleet. With the landfill 900 m out of town (sprawl), three extra trucks more than halve the piles the starting four leave; the balance tool's careful player buys its first at month 32, at about 8,000 residents.
- The inspector shows trucks out of total, collected yesterday against what the city makes a day, what's on the streets, and the last day's rounds (hours, stops, load), with a one-line verdict: keeping up, buy a truck, or (when rounds run over 8 hours) build a site closer. The garbage advice likewise says whether nobody collects yet, every truck is busy, or the streets are out of reach.
- The balance tool's careful player now puts landfills on the road farthest from where people live, as players do, and buys a truck for a landfill whose trucks are all out before building another. Over 20 years the greedy and neglectful runs are unchanged; the careful city ends at 22,200 residents and 69 % approval instead of 16,000 and 54 %, having no longer drowned in garbage once its landfills filled (79 % of buildings with garbage at year 20 before, 17 % after).
- SAVE_VERSION 11: vehicles note the tick they set out and their stops; older saves migrate.

## Phase 2 (SPEC-2.md)

### M13 Gentler roads
- Measured first (`scripts/dev/grades.ts`: 1,800 random straight streets, 60–300 m, on dry land, three seeds of each preset): the old rule (12 % over any 16 m of raw ground) refused 20.7 % of them as too steep, including 90 % of those whose steepest 50 m of ground was only 8–15 %. Now none are refused below 35 %, and 22 % of the 54 placements on 35 %+ ground are (0.7 % overall). A unit test repeats the sample (60 streets per preset) and fails if a too-steep refusal lands on ground under 35 %.
- Grade limits by type, near real practice for local and arterial roads: dirt 20 %, street 16 %, avenue 12 %, boulevard 8 % (the regional highway, not buildable, 6 %). They're measured on the graded profile, sampled every 4 m, not on the raw ground.
- The profile is fitted to keep the worst cut or fill as small as possible (fill weighted to 8/14 of cut, the two limits' ratio) and then to hug the smoothed ground wherever it can. An earlier draft clamped the smoothed ground with forward and backward sweeps; it piled all the error on the far end of a free road, so streets running downhill ended on tall embankments and were refused.
- A cutting deeper than 14 m is the only "too steep" on land (no tunnels). Fill taller than 8 m goes on a viaduct over dry ground, drawn and priced like a bridge, but not at a road's end, not for dirt roads, and no longer than a bridge may be. Roads can't join a viaduct mid-span yet (M19 brings grade separation); the planner says to meet it where it's back on the ground.
- Where a road is cut or filled, the level formation widens beyond the shoulder by 2 m per metre of cut or fill, up to 8 m (a bench). The terrain is 8 m height samples and the road is draped on them, so without it a road in a cutting climbed the cut face at its edges; the bench also gives the first lots a level site. A first version benched every road 8 m each side and charged for it: on gentle ground that was a median 16 % on top of a street, and the careful balance player, money-starved for its first three years, ended its 20 years at 15,190 residents instead of 22,200 (with earthworks free it tracked the old run exactly). Now a road at grade changes nothing beyond itself, and changes under 0.25 m aren't made or charged: earthworks are a median 0 % of a street's price on gentle ground and 73 % on ground of 15 % or more.
- Side slopes are 1:1 in cuttings and 1:3 on embankments. The first draft used 1:2 for both, and a cutting on a hillside steeper than 50 % never met the ground again. 1:3 fills keep lots across an embankment buildable (the cell slope check measures across the diagonal); 1:1 cuts are narrow, like real ones.
- Earthworks cost $0.40 per cubic metre moved: nothing extra on gentle ground, a median 73 % on top of a street where the ground is 15 % or steeper, a trade-off rather than a wall. Bulldozing refunds a quarter of the road but not its earthworks; undo refunds everything.
- Civic buildings on uneven ground (more than 1 m across the footprint) get a level pad at the height where they meet their road, at the same price per cubic metre; a site is too steep beyond 12 m (was 7 m, for plinths alone). Found by the garbage test: a landfill beside a new cutting was refused as too steep.
- Ground under buildings that stay is never moved; beside them the earthworks stop short, like a retaining wall. Everything else re-seats on the moved ground by the existing rule (highest ground under the corners and centre; plinths hide the rest), and zone cells on new cut faces lose their zoning like any too-steep cell.
- Trees go where the ground moved more than half a metre (the construction site), not just under the road.
- Terrain edits are saved as a full 257² Float32 delta rather than a sparse list: simplest to keep exact, gzip shrinks the zeros (about 10 KB in a six-year city, deltas being whole centimetres), and M24's terraforming reuses it. Heights are always computed as seed + delta, live and on load, so save/load and undo reproduce the ground bit for bit (an early version stored the target heights and drifted by a float ulp). SAVE_VERSION 12; older saves migrate to an all-zero delta and keep their ground.
- Upgrading a road regrades it for the new type between its two junctions (widening the formation too), or refuses with the reason; bridges and viaducts keep their decks and just check their climb.
- The road preview draws the ghost at the height the road will be built, seen through hills, coloured by how steeply it climbs against the limit (blue, amber near it, red where too steep, violet on a viaduct), with posts down or up to today's ground where it's filled or cut. The hint adds "climbs 12 % (max 16 %) · earthworks $X" and, when refused, how steep the ground is, the limit, how deep the cutting would be and what would fix it. Roads have no inspector, so the preview is where the "why" lives; road tooltips give each type's limit and a one-time tip explains earthworks the first time a preview needs a lot of them.
- The cursor hint used to run off the right edge of the screen (the too-steep explanations are long); it now wraps and moves to the other side of the cursor near an edge.
- Tests adjusted for earthworks, not weakened: road and upgrade prices are checked as the road plus the reported earthworks; the bankruptcy test sizes its avenues by preview; the landmark test tops up the treasury before placing two landmarks (roads now cost more); the far-landfill garbage test takes the cheapest road out of town (hilly routes that used to be refused are now buildable, at a price) and puts the landfill 1,100 m out, where the starting trucks clearly fall behind.
- Balance after M13 (20 years): careful 18,900 residents and 68 % approval (22,200 and 69 % before), greedy and neglectful unchanged. The careful run is path-dependent: on seeds `s1`, `s2` and `s3` the pre-M13 careful player reached 15,560, 1,050 and 700 residents by year 8 (on two of them its district roads were refused as too steep and it never grew past two districts), and now 16,900, 16,500 and 17,000. The benchmark grid builds 514 of its roads (464 before; 5 avenue links still fail, between junctions whose heights differ by more than 12 %, and 26 bridges lack land for their ramps), so its city is a little bigger (97–111k).
- The menu's demo town was regenerated for the new sim, from three years of the careful player (5,960 residents, 173 KB) rather than six: six years now makes a 15,000-resident city, heavier than the small town the menu is meant to show.

### M14 Controls and editing
- Undo is generic rather than written per command: each undoable command is bracketed by captures of what it can touch (roads, lots, buildings, civic buildings, vehicles, incidents, stops, traffic and damage entries, terrain deltas, trees, a few values such as the id counter and generators), and the difference, down to changed fields and array elements, is kept with the money booked and the order entries were in. Undo applies it backwards and redo forwards. Per-command reversal code (the old road, zoning, civic, stop and upgrade undos) covered only some cases and none exactly (undoing a road left a "refunds" line in the ledger, for one); the diff restores anything a command did, to the state hash, including bulldozed roads with their lots and buildings and civic buildings with their add-ons.
- Map iteration order is part of the city (systems visit entities in it), so edits record it where a command changed it and put it back; without that a restored building went to the end of the map and the hash differed.
- Time runs between an action and its undo. Structural state (roads, lots, which building stands where, the ground) must be as the action left it or the undo is refused with the reason ("Can't undo the road: buildings have grown or lots have changed there since"); everyday state (residents, happiness, vehicles, trees) is restored only where nothing has touched it since. Undoing zoning skips lots where a building has grown since, as before. Refusing beats quietly demolishing what the city built on top.
- Money is undone as a delta on the treasury and on the ledger lines it was booked to (the month's "roads" line goes back down), not as a refund line.
- History isn't saved (save v13 drops the old undo list): a loaded city starts with a clean slate, as in most games, and saves stay small; 30 steps (the brief's "~30"). A zoning drag stays one step.
- Capturing costs about 24 ms at 112k residents (2,200 buildings), so an undoable command takes ~55 ms there and a few ms in a town; zoning captures only lots (28 ms at 112k). Plain containers are fingerprinted with native JSON and lots as copies of their arrays, after the generic encoder took 200 ms.
- Moving costs 10 % of the building's price (at least $250) plus earthworks for its new pad; it follows the rules for a new building of that kind (except unlocks), keeps its id, add-ons and stock, and is undone like any action. Vehicles on their way back are re-routed to the new site; those still out find it when they turn for home.
- Trackpads: a pinch arrives in Chrome, Firefox and Edge as a wheel event with Ctrl held, and in Safari as gesture events; both zoom. A two-finger swipe (small, often fractional, two-axis wheel deltas) pans; with Option/Alt or Shift held it turns and tilts, and Safari's rotate gesture turns. A mouse wheel (line steps, or whole-pixel steps of 50+ straight up or down) zooms as before. Detection follows the last event, so switching devices just works; Settings → Pointing device can fix it either way for a device that's misread. Option/Alt rather than Cmd because Cmd-scroll is taken by the browser on some systems.
- Shortcuts follow the platform: ⌘ on macOS, Ctrl elsewhere, both accepted everywhere. Redo is ⇧⌘Z / Ctrl+Shift+Z, Ctrl+Y on Windows and Linux, and Shift+U beside the existing U for undo.
- The shortcut card opens with `?` and closes with Escape before anything else (a capture-phase listener), so Escape doesn't also cancel a tool or open the pause menu.
- The bulldoze confirmation no longer says it can't be undone; it names the undo shortcut.

### M15 Publish it
- The Pages workflow (`.github/workflows/deploy.yml`) runs the unit tests before building, so a push that breaks the sim doesn't go live; the e2e suite (SwiftShader, ~20 min) stays a local check. It takes the base path and site address from `actions/configure-pages`, so the same file works for a project site (`/CityBloom/`) or a custom domain.
- A hand-written service worker instead of a plugin (no new dependency, and every line is ours to test): the build writes `sw.js` with the list of files it produced and a hash of their contents as the version, so any change to any file is a new version and nothing is forgotten in the list. Source maps and the share image are left out of the offline copy.
- Cache first for everything, pages included: a player always runs one consistent version (index.html and the hashed scripts it names) until they choose to switch, and the game opens at once, with or without a network. New versions are looked for on every visit, hourly, and on returning to the tab.
- A new version waits ("New version of Citybloom · Reload", a notice that stays until dismissed) instead of taking over on its own, which could reload the page mid-city; Reload autosaves the city first, and the new page says it's up to date. Another tab that switched first makes this one offer the reload too.
- Saves survive updates because they never lived in the service worker's cache: slots are in IndexedDB and settings in localStorage, which a new version doesn't touch; save migrations cover format changes, as before.
- The e2e suite runs against a build made with `--mode test --base /CityBloom/`, the production build with one difference, the `window.__game` test API (a build without it can't be driven). A small Node server (`e2e/serve.mjs`) serves it from the subpath like Pages does and has two switches, deploy another build and drop every request, so the tests act out a deploy and a lost connection; the update test makes a real second build with another build id.
- The first-launch graphics check runs only on the main menu (where a first launch lands, over the demo town, a fair load) and only once: it skips 1.5 s of warm-up (shader compiles), times at least 2.5 s and 8 frames at the high preset, and picks high under 22 ms a frame, medium under 40 ms, low above; software renderers (SwiftShader, llvmpipe, Microsoft Basic Render Driver) go straight to low, and a dual-core machine gets medium at most, since the sim will need the other core. Time in a hidden tab doesn't count. Touching a graphics setting while it runs cancels it. Low also turns shadows off and draw distance to near.
- Dev and test pages opened with a seed or save (`?paused=1…`) don't run the check, and scripts that start at the menu (m11-shell, the playthrough, `bigshot`, `menushot`) mark it done so their screenshots and draw-call counts stay at the default graphics; m15-publish tests the check itself.
- The icon is a blossom rising over three buildings in the zone colours (homes green, shops blue, industry amber) on a road, drawn as an SVG and rendered to PNG sizes by `scripts/dev/icons.mjs`; the maskable version pulls the buildings into the safe circle.
- The share image is a real screenshot of a 12-year town from the careful balance player (the interface hidden, tilt-shift on, 17:40 light) with the game's name set over it, saved as a 190 KB JPEG (the PNG was 1 MB).
- Version 0.2.0 marks phase 2's first release; the menu shows it with the build (the commit on Pages).

### M16 Photo mode and city history
- City history is sim state (`SimState.chronicle`, save v14), recorded as each month closes (one day-night cycle is a game month): population, approval, jobs, unemployment, treasury, the closed month's income and spending from the ledger (borrowing and cheats aren't income), air pollution and crime where people live (resident-weighted), and the average commute as the traffic figure. Being in the state, it's in the hash, so "survives save/load exactly" is checked by the hash as well as by comparing it.
- Downsampling keeps the whole life in at most 240 points per figure: monthly for the first 20 years, then pairs are averaged and each point covers twice as long (2 months a point to 40 years, 4 to 80). About 10 KB of numbers before gzip at the cap, however old the city. Values are rounded to two decimals.
- Events kept on the timeline: milestones and disasters (the brief's two), up to 300. Older saves migrate with an empty history starting at their current tick ("history begins when loaded").
- The history panel reuses the budget's panel and chart styles: one chart per figure (small multiples, one axis each), income and spending together on one money axis with a legend, dashed markers (green circles for milestones, amber triangles for disasters) and a crosshair tooltip that names any event near the month. Ranges: whole life, 10 years, 2 years. Y opens it (P and M were taken).
- Photo mode is entered with K or the camera button at the end of the toolbar; only its panel shows, and H hides that too. Escape leaves (and first cancels picking something to follow), so it never opens the pause menu.
- The photo is read straight from the WebGL canvas after drawing the frame again at the chosen size (1× or 2× the screen's physical pixels, capped by the GPU's limits and ~36 MP), so no HTML can be in it; the in-world helpers (problem icons, tool ghost and selection, route and coverage ribbons, and zone markings unless asked for) are hidden while photo mode is on, and street-name labels too.
- Depth of field and tilt-shift share one lens that only runs in photo mode (and only when a lens effect or a grade is on): the scene is drawn into a half-float target with a depth texture, a 48-tap spiral gather blurs by each pixel's distance from the focus and from the middle band (nearer samples may spread over farther ones but not the reverse, so a sharp subject isn't smeared by the background), and a second pass smooths the grain the gather leaves in blurred areas before tone mapping and grading. Samples are clamped (NaN to black, at most 4× white): the first version turned a few stray infinite highlights, invisible as single white pixels in the normal frame, into rows of white blobs along distant streets. Focus follows what the camera looks at (the orbit point or the followed car), which needs no extra control; at full strength the blur is complete at 0.6× the focus distance in front and 2.7× behind (the first curve got there at 0.7× and 1.7×, too strong for the middle of the slider).
- Six original colour grades (Natural, Golden, Crisp, Cool, Faded, Mono) as tint, saturation, contrast, lifted blacks and vignette, applied after tone mapping.
- The camera in photo mode comes down to 2.5 m from its target and nearly level, with the target lifted to eye height when close, and stays 0.6 m above the ground (4 m normally).
- The follow camera rides with a car, bus, walker or service vehicle: picked by clicking one (Pick) or by kind (Car, Bus, Person), which takes one near the middle of the view with a good stretch of its trip still ahead (in a small town the nearest car was often seconds from parking). The heading comes from how it moves (smoothed), the camera sits behind it, and a turn the player makes is kept as an offset. When the car reaches its destination the camera stays where it is and the panel says so.
- Time of day in photo mode only relights the view (the city's clock runs on, or pauses with "Keep the city running" off).
- The M16 test town gets a fire station, police, a clinic, a school and a park as well as utilities: without them the scripted town peaks around 650 residents and burns down before it's a village, which is the game working as designed.
- A photo at 2× on SwiftShader takes up to a minute (the whole frame is drawn again at four times the pixels, through the lens); the Save button blocks for that long rather than showing progress, since on real hardware it is a fraction of a second.
- The e2e follow check pauses the city, attaches to a car, then advances four ticks and checks the camera moved with it: on SwiftShader the sim worker keeps real time while frames crawl, so with the city running a whole car trip could pass between two frames (the full-suite run failed there once; the rerun passes). On real hardware a car stays followable for its whole trip.

### M17 Big projects and elections
- Five big projects, all original: a city stadium (20k), a solar tower array (20k, the clean-energy megaplant), a convention centre (20k, needs a hotel), a garden expo (40k, needs 1,500 visitors a day; the world expo) and a launch complex (40k, needs the research park and 35 % of workers with a high-school education). The population bars match the City and Large city milestones so they arrive with them. A "university campus" project was dropped because the university is already a civic building; the convention centre took its place as the trade city's project.
- A project is a civic building with a `project` block (`src/data/projects.ts`): unique, no price of its own; placing it pays the first stage, and each later stage is paid as it starts when a month closes. If the treasury can't pay, the site waits (a notice, and the inspector says what it's waiting for) and carries on the month it can. Sandbox pays nothing. Stages take 2–4 months, whole builds 9–10 months and $1.2M–$2.0M (after the late-game retune below).
- Until the last stage is done the building is offline (`civicOnline` is false: no service, output or perk) and costs no upkeep; bulldozing refunds the usual share of what has been paid so far (`Civic.cost` grows stage by stage).
- Each stage has its own model (site hoardings, cranes and the structure rising; `src/render/assets/projectModels.ts`), keyed by stage in the model cache.
- Perks: match days every other month (8,000 visitors and their spending, 3,000 fans driving in from the highway as 'event' trips in the traffic model, +3 points of approval that month); 4,000 units of clean power; research income ×1.5 and more industrial demand, with a launch every three months that adds 2 points of approval for that month (read from the calendar, so nothing new is saved); +3,500 tourism draw, land value and park service for the expo; +1,500 draw and more commercial demand for the convention centre.
- Sandbox cities skip project requirements; the unlock-all cheat lifts only their population bars (as for every other unlock), so a test or debug city still has to meet the rest.
- Elections fall on the four-year marks (months 48, 96, …) with a six-month campaign. The vote share is 50 % at 55 % approval and moves 1.2 points per point of approval, ±4 per promise kept and −6 per promise broken, plus a seeded swing of up to ±2 points, clamped to 5–95 %. Voters judge promises against where the city stood when each was made: crime and air at homes down a fifth, commutes down a tenth, a new hospital running, unemployment under 5 %, no tax rate higher.
- A win brings a grant of $4 per resident and +3 points of approval for a year; a loss keeps the mayor in office (the game never ends) but for a year the council refuses tax rises and new loans, and the refusal says until when. Rates can still come down, and loans can still be repaid.
- Elections are off in sandbox cities, with a new-city option and a setting. Switching them off mid-game drops the coming vote and its promises; a term already in force runs its course. Switching back on (and older saves, save v15) schedules the next four-year mark with a full campaign ahead of it.
- The campaign opens with a notice; the city panel's Election tab (between Policies and Achievements, hidden where there are no elections) shows the countdown, the projected share, the promises and the last result. The top bar's city button gets an amber dot during a campaign, and the advisors bring it up (urgent when the projected share is under half), as they do a project site waiting for money and the council's limits after a loss.
- The late-game retune only touches what unlocks at 20,000 residents or later: the five projects cost $1.2M–$2.0M (were $450k–$700k in the first draft) with $6k–$12k a month upkeep once open, and the conservatory, sky needle and grand arch (40k, 70k, 100k) cost $350k, $700k and $1.2M with $1.6k–$3.6k upkeep. Their running costs are the lasting sink: together they come to about what a 50k city nets at 6 % taxes, so a city that builds everything runs close to even and has the tax rate as its lever. Nothing below 20k changed, so the early and mid game are exactly as before (the balance runs' first four years are unchanged).
- The helio array costs more to run than a nuclear plant for less power: it's a prestige project that arrives at 20k (nuclear at 40k) with no meltdown risk or waste, not the cheapest power.
- The balance tool's careful mayor (not the game) was extended to plan the whole map: district slots on both banks and farther up and down the map, river crossings split where a single bridge has no land for its ramps, a quarter reserved at 8,000 residents for landmarks and projects, shops zoned only while wanted, industry on the south side and on empty home lots when jobs are short (big cities run out of jobs before homes), side streets widened into avenues once high-rises unlock, one police and fire station per 5,000 residents, spending goals in order with a reserve of three months' running costs, promises it can keep (no tax rises, plus jobs or a new hospital), and, once its goals are met, taxes cut a point every six months down to 2 %. It only builds on roads joined to the highway: on seed s1 it had put pumps on a cut-off stretch, and 180 homes stood abandoned without water while the city's total supply looked ample.
- Result (`balance.ts 25`, seed `balance`): the careful mayor passes 50k in year 11 and peaks at 67.5k when the map is full, opens all five projects, and spends $8.5M on goals in years 5–13 with its treasury between $0.2M and $2.4M. After the launch complex nothing is left to buy (the sky needle needs 70k, which this map just misses; the grand arch 100k), taxes are down to 2 % and the treasury rises about $0.3M a year, much of it the election grants. That slope was left: a floor of 1 % turns it into a slow decline, and phase 2's later milestones (rail, districts, the airport and seaport) add late-game things to buy.

### M18 Scenarios
- Eight scenarios, all original: Clean Slate (grow a river town to 10,000 without coal or gas), Back from the Brink (repay a spendthrift mayor's loans and bank $250,000 without new loans), Vote of Confidence (win an election from 25 % approval; shows off M17), Big Game (open the stadium within two years without loans; M17), Gridlock (get the average commute under three minutes), Smokestack Valley (clear the air at homes and keep the mills), After the Flood (rebuild the waterworks and grow to 24,000), Seaside Resort (2,000 visitors a day on a coast town with no new industry zoning). They cover growth, money, politics, projects, traffic, pollution, disaster recovery and tourism, on three of the four maps.
- Goals are checked as each month closes and must all hold at once; a goal can ask to hold for several months in a row (a commute under three minutes "three months running"), which stops a lucky month from winning. Time runs out at the first month close on or after the limit, so the countdown and the loss agree.
- Stars: one for winning, and two rules for the second and third, each either a time (win within so many months) or a bonus goal met on the day (Vote of Confidence rates approval on election day, since its date is fixed). The scripted winners earn one to three stars; the thresholds leave room for a sharper player.
- Scenario state is saved with the city (save v16), so a scenario can be saved, loaded and finished later; after it ends, won or lost, the city plays on as an ordinary one. Progress on this device keeps each scenario's best result: more stars, or as many in fewer months.
- A scenario sets disasters and elections its own way and is never sandbox; the elections setting is refused while one is being played. Its limits are checked before anything about the site, so a forbidden building says so wherever the player tries it.
- Starting cities are saves built by scripts (`scripts/scenarios.ts`), deterministic and rebuildable, 90–300 KB each. Six are grown by the balance tool's careful mayor with a twist; two are purpose-built: Gridlock reuses the M6 jam town, and Smokestack Valley is a mill town laid out so the wind (seed `smelter`) carries its coal smoke and heavy industry over the homes. Recipes that need more money than a new city has book a regional grant (ledger line "grants"), never a cheat.
- Back from the Brink was first a town running a deficit, but past 10,000 residents the economy nets tens of thousands a month even at 3 % taxes with every department over-funded; a structural deficit would have needed a contrived city. It became a debt rescue instead: taxes at 3 %, three loans, an empty treasury, and the goal of repaying every loan. Left alone, the loans run five to eight years.
- After the Flood: floods drain within a day and a town recovers by itself, so a "recover from the flood" goal would be won by doing nothing. The recipe lets a real flood run its course and then removes the lakeside waterworks it would have wrecked; without water the town empties unless the player rebuilds.
- Smokestack Valley measures air pollution at homes (the city history's figure), which in a grown city is mostly traffic and industry spread across town; the purpose-built layout makes the coal plants and heavy mills the main source, so closing them (after building wind power) and schooling the workforce (so mills retool) visibly clears the air on the data map.
- Seaside Resort asks for 2,000 visitors: the clock tower and the wheel with the tourism campaign and extra tourism funding draw a little over that; 2,500 would need a big project. It uses seed `saltmarsh`, where the town's main avenue runs down to the sea (on `dunes` a ridge cut the town off from the beach).
- The scripted players are the careful mayor plus what a player would do in that scenario (listed in each test): restore taxes and funding and repay loans; cut taxes and campaign; raise a stadium levy and shelve other projects; widen the track and open a second route; build wind power before closing coal, then schools; rebuild the waterworks at once; the clock tower, hotels and a tourism campaign. The neglectful player does nothing.
- The balance mayor now starts a big project once the first stage is in hand and its treasury plus its income over the build will pay for the rest (it used to wait for the whole price). A first version counted only the income, and a city making $85k a month never started the $1.6M stadium however much it had banked; the balance rerun caught it. This changes the balance run: see Performance in PROGRESS.
- `Sim.dispatch` checks an undoable command dry before snapshotting the city for undo, so a refused command is cheap; scripted players try many spots before one fits, and the careful 8-year balance run dropped from 72 s to 41 s with identical results.
- In a scenario the city's name in the top bar becomes the goals button ("Goals 1/2 · 13 mo left"), since a separate button pushed the bar past a 1280-pixel screen. Scenario cities open framed on the town rather than on the whole map.
- Previews on the scenario screen are 960 × 540 JPEGs of each starting city (`scripts/dev/scenarioshots.mjs`), framed on the middle of its buildings; the resort's looks out to sea.

### M19 Traffic tools
- Junctions got their own capacity (half the approaches' capacity, as every car uses two of them, times 0.5 for a plain junction or 0.85 for a roundabout) and delay, added to the edges arriving at them. Without it a roundabout would have nothing to relieve: the model only knew roads. Crossing flows now jam a junction before either road, which is what the done criterion asks to show. It costs the careful balance city about 3 % of its population and 7 points of approval at year 20 (commutes are a little longer everywhere); left as is, since it's the model working.
- A roundabout is an attribute of a junction node (the ring's radius), not a ring of road segments: routing, capacity and saves stay simple, and "drawn as a ring" is the tool letting you drag the ring's size over a junction or road. A ring on empty ground (roads joined later) was left out: nodes only exist where roads meet. Radius 12–40 m, 40 $/m of ring; zoned buildings in the way are cleared, civic ones refuse it.
- One-way roads cost nothing to switch (signs and paint) and carry 1.25× the two-way capacity: every lane runs with the traffic and turns don't wait for oncoming cars. Trips home route separately only when the city has one-way roads, so cities without them behave exactly as before (and pay nothing for the reverse search).
- The city highway unlocks at 10,000 residents (between the avenue and the 20,000 boulevard): big enough to need a bypass, not so early that a first town is built around motorways. 6,000/h like the regional highway, 90 km/h, 5 % grades, $90/m. Ramps: one lane, 1,500/h, $30/m, 7 %.
- New roads always pass over the highway they cross (the highway isn't lifted after the fact), and a highway passes over existing roads; anything passes under a viaduct already high enough. Going over needs 7.5 m (5 m headroom, the deck and a margin): at 5 % that's 150 m of approach each side for the highway and 47 m for a street at 16 %. Local roads crossing each other still meet at a junction; there's no "overpass" option for them, which would be a second way to build the same thing.
- The regional highway can now be crossed on an overpass too, and the city highway joins it where it ends (the interchange node also keeps the local roads that start there). Roads can't join the regional highway partway along (it's one segment the sim refers to by id).
- Where ramps meet the highway traffic merges without a junction delay (the ramp's own lane is the limit): a merge doesn't stop the highway's through traffic.
- Visible cars follow, queue and give way with a few cheap rules rather than a traffic micro-simulation: keep 7.5 m behind the car ahead in the lane, wait at the end of a road while the next one is backed up to its start, claim a junction for 4 ticks per approach (cars from the same road follow each other through), and on a roundabout give way to cars about to pass the entry, then drive round anticlockwise (traffic keeps right). It's per frame over ~360 cars; 0.44 ms a frame for 122 cars in the 100k city on this VM's software renderer.
- The balance tool's careful mayor put big projects only in its landmark quarter; with the slightly different growth under M19, the quarter filled with landmarks before the solar array's education requirement was met and three projects never found room. The mayor now puts a project on any free roadside when the map is full, as a player would.
- The ninth scenario, Crossroads (Four Ways), is the junction test town: a roundabout alone wins it (about 4.7 months, two stars); three stars in three months needs more (one-way pairs, a bypass for the estate's trucks), which the hints point to. The goal is an average commute under 2.4 minutes held for three months: the neglected town never gets under 3.1.
- The road options bar wraps onto a second row when it's too wide, and the city highway's button says "Highway"; the draw-one-way toggle is an icon (a curved arrow) so the bar fits one row at 1280 px.
- The menu demo town was regrown on the M19 sim: six careful years on seed `citybloom` (27,000 residents, 270 KB, 147 draw calls behind the menu). Four and five years left abandoned or empty lots in view, which the shell test forbids.

### M20 Rail
- Railways are segments in the same network as roads (`rail`, "Railway", and `mainline`, the regional link), so drawing, grading, bridges, decks and M19's grade separation all work for them unchanged, but routing keeps them apart: the road graph leaves them out and trains use a graph of their own (`Sim.railGraph()`). A railway climbs at most 3.5 % and curves no tighter than 100 m, $70/m, 110 km/h; it has two tracks, runs both ways (no one-way, no roundabouts) and unlocks at 5,000 with stations and trams (unlocks must land on a milestone; trams at 3,000 was tried and fails the milestone test).
- Level crossings: a road drawn across the middle of a railway, with both its new ends off the track, splits the railway at a shared node; only dirt roads, streets and avenues cross at grade, and boulevards and highways pass over or under (M19's crossings and grade limits). A crossing is a junction kind of its own: 80 % of a plain junction's share and 8 s of delay for cars (trains stop the road now and then). A railway can't join a road at an existing junction or end, which avoids ambiguous track–road nodes.
- The regional rail link comes in at the west edge at the same x as the highway's link, 260–700 m to the north or south of it, on the flattest dry stretch clear of roads and buildings. Old saves get one where it fits when loaded (save v18's migration is empty: `fromSave` lays the link when `railway` is missing), so a crowded old city may have none, which only means it can't ship by rail.
- A train line is every station on one connected stretch of track: trains shuttle from the station at one end to the far end and back, calling at the rest in order. One line per stretch (no branches or timetabled services) keeps the model like the bus loops: stations add trains (1.5 each), and trains run no closer than five minutes apart, so a short line leaves most of them in the sidings (short lines otherwise ran a train every minute and claimed absurd capacities).
- Mode choice extends the bus choice: a trip compares its drive with walking to a stop, waiting half the headway, riding and walking on, for every line. People walk 1.6× as far to a station and 1.15× as far to a tram stop, and a train ride counts 150 s better than the same time on a bus (comfort), a tram 60 s: without it trains, which mostly beat buses only on waiting, won too few riders to cut a jam. The train test: the link carries a quarter fewer cars and commutes shorten.
- Trams are a flag on a street, avenue or boulevard (`RoadSegment.tram`), not a road type: track is laid on the road people already have ($45/m, 0.04/m monthly upkeep), stays when the road is split, merged back or upgraded to another type that takes it, and blocks an upgrade to one that doesn't. A tram depot must face a tracked road; tram stops sit on tracked roads (a tram stop beside a bus stop is fine, and neither serves the other's line). Tram lines are loops like bus lines over the tram graph; trams feel half the road's congestion (right of way at lights), run at most every two minutes and count as two cars each (they keep to one lane at junctions). The first version counted three cars and ran every 71 s on the test loop, and the trams added more traffic than their riders took off.
- Rail freight: a terminal faces a road for its trucks and needs a railway within 30 m of its back, linked to the regional railway. Exports and imports whose drive to the terminal plus 20 s of handling beats the drive to the highway go there instead, up to 700 truckloads a day; the journey beyond the map takes as long either way, so only the drive in town matters (240 s of handling, the first guess, meant no load ever chose the terminal). Terminals count as freight hubs for industrial demand and trade. The M10 building called "Freight terminal" was renamed "Freight hub" so the two can't be confused.
- Per-stop riders and each terminal's truckloads are display figures kept outside the saved state (recomputed each assignment round); anything that decides an outcome (the scenario's goals) reads saved state only, so a loaded save plays on exactly as the unsaved city would.
- Visible trams and trains follow a timetable per line (directions × stops × dwell times) on the display clock, with cars following each other round bends; trains stand alongside each platform and shuttle out on the right-hand track and back on the other; one container freight train per loading terminal comes in off the regional railway (drawn off the west edge beside the highway) and leaves the way it came. They are pictures of the line, not simulated vehicles: headways and capacity come from the sim.
- The Ridership data map shades each line along its roads and track by rush-hour riders over capacity, and each stop or station by riders a day; a faint tint of walking reach on the ground was tried and washed the whole town out, so it went.
- The tenth scenario, Railhead (Ironbridge), is the freight test made into a town: homes by the highway, an ironworks a kilometre east, 5,500 residents, 680 trucks a day on the highway link and the rail link unused. A railway from the link to the works and a freight terminal win it in under three months (two stars); the third star wants 600 train or tram riders. Two goal measures were added for it: trucks on the highway link and train and tram riders. The county's $100,000 grant is booked as a grant.
- The road options bar got a seventh type (Railway) and a seventh mode (Tram track) and wrapped onto a second row, where the full e2e run caught map clicks landing on mode buttons. The bars' wrapper had only the main toolbar's width (it's centred with `left: 50%`); it now takes its widest bar's width up to the screen, so the road options sit on one row at 1280 px again and only wrap on narrower screens.

### M21 Districts
- Districts are a raster, not polygons: one byte per 16 m cell on the 128 × 128 land-value grid (id 0 = none, up to 24 districts). Painting and erasing are brush strokes like zoning, lookups are one array read, and land value and the data-map filter index the same cells. 16 m is finer than a lot, so edges follow streets closely enough.
- A new district takes the generated neighbourhood name under the first brush stroke ("Southmead"), numbered if a district already has it ("Southmead 2"), and can be renamed in the panel. Neighbourhood names everywhere else (inspector, chronicle, walkers' chatter) use the district's name once one is painted.
- Policies apply per place through one call (`policyAt(policy, x, z)`) at the point where each already acted: per building for recycling, healthy living, fire safety, neighbourhood watch and clean industry; per trip origin for free transit; per lot for the high-rise ban. The tourism campaign stays city-only (visitors come to the city, not a street).
- A district policy costs the city-wide price times the district's share of the people who live or work in the city (residents plus filled jobs), so districts covering the whole city cost what the city-wide policy does. Scaling by residents alone was tried first: the Market Town UI test found a heavy-traffic ban on a street of shops (no residents) cost nothing, and an industrial estate's clean-industry grant would have been free too.
- The spec's examples of district-only policies were a heavy-traffic ban, a high-rise ban and heritage. The high-rise ban has been a city policy since M10 (saves use it), so it stays available city-wide and gains a per-district use; the heavy-traffic ban and heritage are district-only (a city-wide lorry ban has nowhere to send the lorries).
- The heavy-traffic ban works through route costs, not a hard block: roads in the district cost trucks six times their time. Lorries take any reasonable way round, and still deliver to shops and industry inside, which a hard block would have stranded (and a district over the only road in would have cut the town off). Cars and buses are untouched.
- Heritage: nothing in the district is rebuilt bigger or grander, retooled or pushed to high density; empty lots still fill (low or medium), and buildings can still be abandoned if people are unhappy (heritage keeps character, not tenants). Its land is worth 0.05 more. It's cheap (100 + 0.01/resident) because it costs the city growth.
- The district view (tinted cells, stronger borders, names over each district) shows while the district tool or panel is open, and zone colours hide meanwhile; it draws through the data maps' overlay texture, so it costs no extra draw calls. Opening the district tool opens the panel, since naming and policies live there, and leaving the tool closes it (the UI test drew a road under it otherwise); a data-map filter set from it stays until cleared in the legend. Colours are 12 validated slots; names always sit beside them, so identity never depends on colour.
- Data-map filtering masks the terrain and road tints to the district's cells and leaves the rest of the city untinted, rather than dimming it, so the district's own range is read against a neutral background.
- The eleventh scenario, Market Town (Kingsmere), shows the heavy-traffic ban: 4,900 residents, the old market (a district, "Old Market": shops on the avenue and homes up two side streets, 860 residents and 450 jobs) between the highway and the works and estates, with 2,200 vehicles a day on its busiest road. The goal is under 2,000 held two months while keeping 4,500 residents. A back road alone doesn't win (lorries still take the short way, and the town grows into the gap), nor the ban alone (nowhere else to go), nor neglect; the two together do in under two months. The first version had shops only in Old Market; the UI test showed them nearly unstaffed (2 jobs filled, every worker taking the nearer jobs at the works), so the old town got its homes.

### M22 Seasons and weather
- New cities start in March (`START_MONTH`), so a first city opens in spring and meets winter nine months in, once it can afford ploughs; Year 1 runs March to February. Only display code reads the calendar month, so older saves just show a later month name.
- Weather is one spell at a time for the whole map (a few to twenty hours of the compressed calendar), drawn from the climate's weights for the season; there's no front moving across the map, which would cost a field per system for little gain at city scale. Rain and storms become snow when the spell's mean is at or below 1 °C, so a temperate winter mixes rain and snow and an alpine one is snowy.
- Each map preset has a climate (river temperate, coast maritime, lakes continental, highlands alpine); the new-city screen names it. M24's editor can change `weather.climate` later.
- Heating and cooling follow the day's mean temperature, not the hour's, so power demand doesn't swing every night and flicker buildings in and out of power. Heating adds up to 60 % in homes, 40 % in shops and 20 % in industry at −10 °C (first tried at 45/30/12 %: in a town with much industry winter barely showed).
- Snow lies per road and slows its traffic (up to 1.9× the travel time) until it melts or is ploughed; busy roads melt faster. Railways shed it. Ploughs are real vehicles that clear each road they drive along, busiest roads first, within 3 km of road of their depot; they run at four times a service vehicle's pace and aren't slowed by snow, because at the usual pace a plough cleared a street or two before a ten-hour snowfall ended.
- The public works depot sits in the Garbage bar (renamed "Garbage and snow": in many towns the sanitation crews plough) and is funded by road maintenance; it unlocks with the Village milestone (800 residents).
- Floods from the river reuse M9's flood disaster: only with disasters on, and only when the river is well up (1.2 m after heavy rain or snowmelt), so a player who turns disasters off never loses homes to the weather.
- Seasons and intensity live in the city (saved) and are set from Settings for "this city, and new ones"; a scenario sets its own and refuses changes, like elections, so its goals stay fair.
- Photo mode's season and weather are a look only: they change what's drawn (grass, trees, snow on the ground, rain, light) but not the sim, so a road the city hasn't snowed on stays clear in a "winter" photo.
- On screen, cloud greys, dims and desaturates the scene (first tried as dimmer sun alone: cloudy, rainy and stormy frames looked like summer because the green ground dominated). Snow on roads is grey slush rather than white, so the town's streets still read against white fields.
- Advisor cards at "worth a look" used the class `notice`, which the notifications list also styles as a flex row, so their advice was squeezed into columns; fixed while adding the weather advice.
- The twelfth scenario, Long Winter (Frostvale, alpine), opens on 1 November with power for October and no ploughs. It needs both more power and a depot: each alone, or neither, loses. Frostvale has industry on one side only, so homes (which heat most) dominate its demand.
- Seasons off holds the climate at its May temperatures (temperate 13 °C, alpine 8 °C), so a mountain town is a little heated all year; "off" means no seasons, not a climate with no temperature.
- Settings show a change to this city's seasons or weather at once and keep showing it until the sim's figures agree, rather than flicking back for the moment the command takes to go through the worker (the UI test caught Seasons refusing to re-check).
- Balance: the careful mayor's 20-year city is 56k (M21 67k), but weather isn't why. An A/B with weather off on four seeds goes both ways (balance seed 58k vs 67k at year 10, s2 50k vs 52k and s3 64k vs 54k at year 8), so the difference is the scripted mayor's path. The same runs found a dead end in the mayor, now fixed: when the coal plant it wanted was out of reach it built nothing, and seed s1 sat at 140 MW until it went bankrupt (with weather on or off; a one-megawatt difference in early demand had tipped its second plant to wind). It now builds a wind turbine instead.
- The menu's demo town stays the M19 one (27k): played through a year under M22 it holds 26–28k with power ahead through winter, while the demo seed regrown today makes only a 12k town (it did by M21 too, before any weather).
- Photo mode's "follow a car" now prefers a car on the move: M16's UI test picked one that had sat at a junction for a minute and didn't budge during the ride (the weather had changed which car was nearest).

### M23 Region, airport and seaport
- Three neighbours, one of each character (industrial town, commuter suburb, resort), from the seed, north and south along the regional highway and west along the railway. They're not simulated building by building: a population with a drifting growth rate, and per-1,000 rates for what each trades, sends and offers. Enough to make them feel different and change over time, at no cost to the tick.
- Deals are contracts for an amount, paid for what's actually delivered: a neighbour short of spare power (an industrial town in winter) delivers less and costs less, and the panel says so. Power and water bought enter at the highway's connection node like a plant standing there; sold only ever comes from what's left once the city's own buildings are served, so selling can't black out a home.
- Garbage deals work on the landfills (a neighbour empties them a little each hour, or sends garbage to burn, recycle or bury): the city's trucks still collect. A deal that also collected from the kerb would make the garbage system pointless.
- Regional commuters reverse M2's decision, so they're kept in their place: locals are matched first every round and always get first pick of jobs and shops; the neighbours' pull grows with the city (10 % of their commuters for a village, all of them at 8,000 jobs); only half the unemployed take jobs out of town. Demand still counts jobs held by commuters as open to newcomers and residents working away as looking, so homes stay in demand where jobs are going begging.
- Scenarios play without neighbours unless they ask for them (the new Harbour Lights does): their puzzles were tuned without regional commuters. Two controlled test towns (pollution downwind, the highway bypass) are founded without neighbours for the same reason; the region has its own tests.
- One-way roads make a reverse search necessary for the drive to the highway, but the reverse graph only exists when there are one-way roads: without any, the forward search from the highway gives the same times (the first version found no one to send out of town).
- The seaport's quay may stand over the water on piles and over a sloping shore (its back edge is exempt from the water check and it gets twice the pad tolerance): real harbours are built out into the water, and the coast map's shore slopes too much for a 90 m-deep pad.
- Ships carry goods more cheaply than trucks, so goods drive up to ten minutes further to go by sea (a port that only took goods from industry nearer to it than the highway sat idle).
- Noise only matters above a threshold (0.35), so towns without an airport or a motorway beside their homes are unchanged; the noise map still shows the quieter hum of busy highways and heavy industry.
- The Region panel's shortcut is Shift+N ("neighbours"): every letter already had a job.
- The thirteenth scenario, Harbour Lights (Harbourside, coast), opens with a fifth of the town's power gone and new fossil plants banned: a power deal and a seaport win it; either alone, or neither, loses.

### M24 Terrain and map editor
- The terrain tool edits the same saved terrain delta as a road's earthworks (M13), so it saves, undoes and colours like them, and old saves need nothing new for it. A drag is one undo step, merged like a zoning stroke.
- The ground under roads and buildings is held rather than moved with them: roads drape over the 8 m height samples, so any sample within 12 m of a road's edge (or a building's footprint) shapes what stands there. A 1 in 1 limit from held ground keeps a lot or a street from being left on a cliff edge. The cost is that the lots right beside an existing road can't be levelled after the road is built; the road's own earthworks already bench the first row, and the tool's natural use is to shape the land first and build after (a hillside levelled first takes a street with 392 buildable lots instead of 229).
- The in-game tool leaves water alone and never digs below the water table: new lakes and filled bays in a running city would need the water, flood, groundwater and harbour systems to follow them live. The map editor paints water freely instead, before any city exists.
- $0.25 per cubic metre, below a road's $0.40: bulk earthmoving on open ground. At $0.50 levelling a steep hillside for a street cost more than the street's lots would pay back in years; at $0.25 it's a real but reasonable choice (about $130k for the hillside above).
- A custom map is absolute heights, not a delta on a generated map: a painted river or a moved highway would otherwise fight the generator's own river, lakes and highway flattening. The generator still supplies the scenery beyond the edges (blended from the map's edge over 400 m), the wind and the region's names, so a map file stays small (15 KB for a flat map, about 200 KB with hills) and needs no scenery of its own.
- Cities keep their map inside their save (a city must load without the player's map store, and after the map is edited or deleted); a save of a custom-map city is about 200 KB larger.
- The map editor is the game itself on a paused city that takes only editor commands, so the renderer, camera, overlays and undo all come for free; the highway and railway entries are markers rather than roads while editing (moving a road-and-scenery link live would mean rebuilding the scenery), and become roads when a city is founded on the map.
- The playability check asks for what a first town needs: the highway coming in on dry land a street can climb from, and 20 ha of buildable land within 600 m. A missing railway, water or resources are only warnings: those maps are harder, not broken. Drafts are always saved (nothing is lost to a failed check); only playable maps are offered on the new-city screen.
- "Flat meadow" maps take the lakes preset's scenery and climate (the climate can be changed in the editor).
- The fourteenth scenario, Over the Ridge (Ridgeholm), is played on a map made in the editor's format (`scripts/lib/ridgeMap.ts`): a town filling a shelf of flat land, walled in by hills, with a saddle too steep for a street between it and a river valley. Cutting the pass with the terrain tool and building beyond wins it (5,660 residents in 1.8 months for the scripted mayor); running the shelf well tops out near 3,200 against a goal of 4,500. It's played without seasons: the puzzle is the land, and a winter power crunch on a shelf of wind turbines made the result depend on the calendar.

## Phase 2 review
- The repository is now `Pxwom6/CityBloom`. `git remote -v` in this clone still says `Sim-Cities` (the clone's own address, which GitHub redirects), but a push answers "This repository moved… Pxwom6/CityBloom.git" and GitHub's search finds it under that name, so Pages will serve the game at `/CityBloom/`. Every hard-coded `/Sim-Cities/` path now reads `/CityBloom/`: `build:e2e`, `playwright.config.ts`, `e2e/serve.mjs`, the M15 update spec's second build, README, PROGRESS, CLAUDE.md, DESIGN and SPEC_REVIEW. The manifest's start URL and scope are relative, so nothing else changes; saves and settings live per origin (`pxwom6.github.io`), so a player keeps them across the move, though an app installed from the old address keeps only its offline copy (it won't see updates) and wants installing again from the new one. The first check (before the rename showed up on push) had found the old name and left the paths alone.
- Keys: the active tool has first claim. Its listener runs before the app's shortcuts and marks the keys it handles, and the shortcuts skip a key already handled, so G with the road tool open toggles grid snap and nothing else; with no tool claiming it, G opens a scenario's goals.
- **Late-game money, measured.** Year-20 ledgers of the careful mayor at M17, M22 and M24 (seed `balance`, `scripts/dev/econ.ts` and each commit's own `balance.ts`) match once the tax rate is the same: income other than taxes (tourism, trade, research) is $64–67k a month in all three, costs $122–134k, and taxes scale with the rate. No later milestone added income without costs. The $25M pile had two causes: the mayor sat at 6 % from year 10 because the launch complex's education bar (35 % of workers at level 2) was out of reach, so its goals were never done and it never cut taxes; and the M17 premise was never true: at 6 % a built-out city netted about $2.40 a resident a month at every size from year 2 on (the M17 and M22 runs ended near even only because their mayors had cut to 2 %).
- The mayor now builds schools by the seats the city needs (a primary per 3,000 residents, a high school per 11,000), placed where most pupils lack a seat. It had built them only when the advisor complained: 8 primaries (a third of the seats) and 3 high schools for 66,000 residents, so average education stayed low. With enough schools 38–66 % of workers reach level 2, so the launch complex's bar is within a sensible player's reach; the requirement stays at 35 %.
- A goal whose requirements the city still hasn't met three years after growing into it stops holding taxes up (the mayor keeps trying for it). A goal it can have but can't yet pay for is saved for: the mayor raises taxes a point every six months, up to 9 % (never while it has promised no rises), until three years' income would pay for it. Before, the same three-year rule counted an unaffordable project as done, and the mayor cut taxes and could never buy it.
- **Big-city running costs.** Past 30,000 residents every department and the roads cost `1 + (population − 30,000) / 27,000` times as much (×2 at 57,000, ×3 at 84,000), shown in the budget panel ("Big-city costs: … 1.85× what they would in a town"). The two alternatives were rejected: a linear per-resident cost would have tightened the first years (a town nets as much per resident as a city), and raising road upkeep by traffic grew almost linearly with population too (vehicle-km per resident rose only from 1.0 to 1.5). The threshold keeps the first four years exactly as before: every seed is under 30,000 at year 4 (22–29k). Big cities pay more to run in life too (wages and land); the budget note says why. Result, seeds `balance`, `s1`, `s2`: a built-out city at 6 % nets −$5k to +$40k a month on $250–350k of income, 5 % runs a deficit and 7–9 % saves up for the next project, and the treasury stays between $0.1M and $2M through year 20 while the goals get bought.
- **A regional rail link for older cities.** While a city has none (not a scenario, not a custom map made without a railway), the Transit category offers a Regional rail link for $40,000 ($250/month): anywhere on the west edge at least 160 m from the highway and 120 m from the corners, on dry ground rising no more than 4 m. It clears zoned buildings in the way (red boxes in the preview; the hint counts them), as any civic building does, and refuses roads (the hint says to move along the edge or bulldoze), civic buildings, water and slopes. It lays exactly the mainline link a new city gets (`Sim.layRailway`, shared with the M20 loader) plus a signal box beside it (`raillink`, 18 × 10 m) for the inspector (track joined, freight trains, the neighbours' riders by train); the box can't be moved or bulldozed, and neither can the regional track. It's undoable (the railway record is now part of every undo capture). The advisor and a tip say what's missing once rail unlocks; the client rebuilds the regional line's scenery when the link comes or goes.
- The user's save (`Saves/Legacy-no-rail.citybloom`, a 24,780-resident coast city saved at v22) already has a link at z = 1790, laid when it was first loaded after M20; its data shows the link clear of buildings. The tests and the UI spec take that link away (a test-mode cheat) to reach the state the review describes, then lay one through the new command and the toolbar.
- **Regional riders never came by train (fixed).** The M23 regional round looked for each station's road node as the nearest network node, which is always one of the station's own railway nodes (no road leaves it), so riders "arriving by train" went nowhere and `byRail` was 0 in every city with stations. It now takes the nearest node on a road. Stations are also matched before the highway: each way in fills the open jobs nearest it up to its share of the workers, and the highway's 70 %, matched first, took every open job before a train's 30 % was looked at. In the freight town with two stations: 166 of 415 regional commuters and shoppers now come by train (0 before), and more open jobs get filled (415 in against 284).
- **Legacy save corpus.** `Saves/legacy/v10-…` to `v21-…`: for each save version from M12 on, the commit that last wrote it, checked out in a worktree, grows a town with its own careful balance mayor on each of the four presets, for 1¼ to 2 years so the saves land in different months (`scripts/dev/legacy-corpus.mjs`; the only change to the old code is which preset the mayor founds on). 48 towns of 200–2,300 residents, 5.4 MB. The old mayors did badly off the river map (the v10–v17 highland towns are 214–277 residents with half their lots abandoned); they're kept as they came, since neglected cities get loaded too.
- `tests/legacy/` loads every corpus save, Ashton and the user's save, checks it has every field a new city has (against a town grown from scratch; ledger lines, per-building region counts, a civic's build and achievements are the city's own and may be absent), that it has its rail link or is offered one, that elections, weather and neighbours are set up sensibly, and plays two years with the invariants checked every hour, failing on a month-on-month fall of a quarter of the residents, 15 points of approval or a third of the money. It plays as a player would at the least: disasters off, and power, water and sewage kept ahead of demand by the careful mayor's utilities (borrowing when short); the money check adds back what that costs. Left wholly alone, a neglected town regrows past its power, goes dark and empties, over and over, which says nothing about its save; a fall that follows a month with a tenth of its buildings dark or dry is still reported by the advisors but not counted as the save's fault. The four test files split the corpus so they run side by side (about 3 minutes).
- **Found by the corpus, and fixed:** a loaded older city lacked `totals.toRegion`/`fromRegion` and `tourism.by` until the systems next ran (Ashton: 39 ticks); saves are now repaired as they're read (`repairState`), and new cities start with `tourism.by`. Every other check passed on every save.
- **Seasons for a city from before them.** A pre-M22 city was built for mild weather all year: Ashton has 420 units of power for 414 of demand and would need about 510 in its first January. Loading one now spares it heating and cooling through its first winter and eases them in from the spring after to count in full by the next winter (`weather.grace`, set by the v19 → v20 migration; save v23, whose migration from v22 changes nothing, since a v22 city already had seasons). It's told on loading ("Seasons have come to this city…") and the utilities advisor says what a full winter will need. A linear ramp from the day of loading was tried first: a quarter of the heating in Ashton's first January still darkened buildings, since its margin is 1.4 %. On the continental lakes map, with a pre-seasons town's power cut to Ashton's margin: its first winter asks 241 units of 250 with the grace (nothing dark), 317 without (81 of 202 buildings dark).
- The corpus through the UI (`e2e/review-legacy.spec.ts`): Ashton (v10), a v19 highland town and a v21 lakes town imported through the load screen, every panel and tab, the weather panel, the districts panel, every data map and an inspector of each kind opened, with no console errors. About six minutes a save on the software renderer, so three saves, not the corpus.
- **Level crossings.** The barrier arms are drawn apart from the road now (`render/crossings.ts`, one instanced mesh): they swing down in 1.5 s (at 1×) while a train is within 5 s of the crossing or on it, and back up once its tail is 6 m past. Visible cars treat a crossing as a junction of its own: they stop behind the barrier while a train is within 8 s (a little sooner than the barriers start down, so one that has just set off has cleared it: at a low frame rate cars hear of a closing a frame late), don't set off across until the barriers are most of the way back up, only go onto it with room to clear it on the far side, and never stop on it once past the line. Cars don't spawn within 12 m of a crossing (a trip can start at a crossing's own node, which put a car on the rails).
- **Trams and cars.** Trams ran to their timetable and passed through queued cars. Each tram now keeps its own place round its loop, moving at the timetable's pace but waiting behind a car in its lane, the tram ahead, at a closed crossing, and at a junction a car from another road is crossing; it holds a junction (as a car does) while any of it is over it or it's waiting at a stop at its edge, so side-street cars don't turn in on top of it. Cars follow a tram ahead of them in their lane, from where they are part-way through the frame's steps (not where they were last drawn: at a low frame rate a car moves tens of metres a frame), and one that finds itself inside a tram drives out rather than waiting there. Trams keep their places when a line's figures change (they were put back on the timetable every time, sometimes onto a car), and cars don't spawn beside a tram. It's geometric (a 1.8 m lane either side of each one's heading), so it needs no lane bookkeeping shared between the two; head on in one lane, the car gives way. In the M20 rail scene through the UI (`e2e/review-crossings.spec.ts`, 160 frames at 1×): barriers down in about 45 % of frames on a busy shuttle line, 40–150 car-frames queued at the barrier, none on the crossing while it's down, none inside a tram; visible cars cost 0.1 ms a frame there.

## Phase 3 (SPEC-3.md)

### M25 Baseline and model pipeline
- **How frame times are measured.** `scripts/dev/framebench.mjs`: a headed Chrome window (`channel: 'chrome'`) with `--disable-gpu-vsync --disable-frame-rate-limit`, the bench city imported through the load screen, each view timed for 6 s at 3× speed after a 3 s warm-up; it reports the interval between animation frames (average and 95th percentile, the figures SPEC-3 asks for) and the game's own work per frame. Each quality level is its whole preset (Low is shadows off and near draw distance, as the first-launch check applies it).
- **"A tornado on screen"** is one tornado at a time, kept going: a tornado lives 45–70 game minutes (about 2 s at 3×), so the benchmark sends another across the city whenever none is left.
- **The 12 ms budget is the average frame time** in the heavy view at High; the 95th percentile is logged beside it. With the cap off and the GPU the bottleneck, the worst frames are the main thread waiting for the GPU queue, which a capped game doesn't build up.
- **The baseline was over budget** (heavy view 23 ms) before phase 3 changed anything, so M25 fixes it: tree regions rebuild only where the sim changed tree cells and at most once a frame, `civicAt` uses a spatial hash, and instanced meshes (cars, walkers, vehicles, trains, buses, planes, barriers) upload only the instances in use. Graphics only: no sim change.
- **What `models:check` accepts as a footprint.** The whole model exactly the lot or site and centred (135 of the first 136 are), or, for a zoned building, a half or a third of the lot's width (a row). The tenement is neither as drawn (16 m deep on a 24 m lot, with a cornice, steps and an awning past its walls), and SPEC-3 says to start with it, so two allowances, each reported as a note: a zoned model may stop whole cells short of the back of its lot (the game stands it at the front and leaves a yard), and a wall-to-wall building's footprint is its walls, with trim and steps overhanging up to 1.6 m at the front and 0.75 m elsewhere. Civic sites and annexes get neither.
- **Which way a model faces** is judged from what marks a front: entrances, shopfronts and canopies count most, signs and steps less, garage doors least; each looks away from the wall it is set in. A model fails when the back outweighs the front by half again (a back door or a rear garage doesn't make a front). On the 128 delivered buildings: none fails as delivered, and 114 fail when turned half round (the rest are symmetrical or have entrances both ways) (`scripts/dev/modelturn.ts`). Annexes are wings and may face any way.
- **The triangle budget** is the one in the model's own prompt; `R103.glb`, whose prompt makes a different design, takes its lot's (1,800). A budget is a limit, not a target: one triangle over fails.
- **Models are converted once, at build time, into one packed file** the game fetches (`assets/models-<hash>.bin`): 16-bit vertices, welded, with a role, flags, window unit and driven group per triangle; normals are rebuilt from the winding (flat, as the generator's are), which the reader has already made agree with the file's normals. Faces that can't be seen are dropped in the conversion (a wall's foot on its lawn slab, a window frame's back inside the wall: 18 % of the triangles delivered).
- **Two distant versions, not one**, both picked from the named parts: *far* drops sills and fittings under half a metre and turns panes and frames into flat panels (about 60 % of the near triangles, after the review kept the undersides that cast shadows); the *skyline*, for the whole-city view, keeps shapes over about 2 m and every pane (a quarter of near, and fewer triangles than the generator's towers). One far version alone would have made the whole-city view heavier than before.
- **What glows at night.** Windows and window bands light at random per copy; shopfronts and lobbies nearly always; big glazed volumes (a glass tower, an atrium, a conservatory, skylights) with a soft steady glow; balcony glass, solar panels, heliostats and grilles stay dark.
- **Where the levels hand over.** Near to far between 170 and 230 m, far to skyline between 520 and 680 m (scaled down on a low-resolution screen, where detail is lost sooner), each building fading across the band by a per-pixel dither that the next level complements, so there is no frame on which a building pops. Chunk meshes are 128 m near and far and 512 m for the skyline; a chunk wholly inside one level is drawn with a material that never discards (a discard costs this GPU its hidden-surface removal). Shadows hand over at a line in the middle of the band, not a dither: a dithered shadow map showed as hatching.
- **Hand-made and generated together.** A type with fewer than three designs shares its lots with the generator: with n designs, a look in n + 1 is generated (SPEC-3: "mix with the generator while fewer than three designs"); and no two neighbours of a type and size wear the same look.
- **A model stands only where it fits**: a lot as wide as it (or two or three times, as a row) and no shallower. Most level-2 and -3 buildings stand on the smaller lot they started on, so they stay generated (17 % of the bench city wears hand-made models). Squeezing a 24 m model onto a 16 m lot would break the toy-town scale; whether a smaller sibling's model may stand in is left to M28.
- **Civic signs and awnings keep the model's colours** (a fire station's red, a clinic's green cross); walls and roofs are repainted from the civic palettes as the generator's were.
- **Annexes.** A hand-made annex goes with a hand-made building, in the clear spot nearest the back corner the generator would use (nothing of the model over 2.2 m, shrunk step by step to 45 % if it must); a generated building keeps its generated annexes, which were drawn for its corners.
- **"A wall hangs in the air"** is a check the spec doesn't list: a wall part 6 m or longer held at one end, with 3 m or more and 40 % of its length over nothing (a gable slid off its building in three deliveries). Bridges, arches and canopies, held at both ends or by a part that butts them, pass.
- **A project being built** is its finished model cut off at the height the stage has reached, walls drawn from inside too, on bare earth inside the generator's hoarding, with the cranes and cabins in the nearest clear spot to where the generator stands them.
- **Seasonal lawns and hedges** on models (and now on generated lots) use the terrain's own season colours, so a garden turns with the ground round it; an open sheet in a double-sided material (a wave roof) is drawn from both sides.

### M26 Light and sky
- **Neutral tone mapping, not ACES.** Under ACES brick and other dark colours went near black in shade and the noon city read pale; Neutral keeps a toy's colours true. AgX was tried and looked washed out. Daytime exposure is 1.1, a little more while the sun is low, so golden hour glows rather than dims.
- **Only through the target when an effect needs it.** Occlusion needs the depth, so close up the frame is drawn into the multisampled target; at night from far off only the glow is on, laid over a copy of the finished screen; otherwise (Low always) the frame goes straight to the screen, which looks the same because the materials tone-map in every path. Low is then faster than at the start of the phase everywhere.
- **Shadow maps from far off at a lower rate**: drawn every frame within 600 m, 60 times a second to 1.5 km, 30 beyond. From far off they hardly move between frames, and redrawing them was most of the whole-city view's cost (about 4 ms at High).
- **At night a lit window is brighter from far off** (up to 2.2×), and the glow stronger, so the whole-city view twinkles rather than going dim under Neutral tone mapping.
- **Smoke and disaster dust take the light of the hour**: they were drawn at a fixed grey and read as glowing clouds at night.
- **Medium and Low against the start of the phase**: Low is faster in every view; Medium is faster in the heaviest view and the whole-city views, and up to about half a millisecond slower close up at street level, where its new occlusion (4 taps, 2× multisampling while on) and the night glow are on.
- **The frame is display-referred, 8 bits.** Rather than a floating-point scene target (two full-resolution resolves at High cost about 3 ms), three.js tone-maps into an 8-bit target as it does the screen (the target is marked as an XR target); the canvas has no multisampling, so every quality draws through the one target. The look with the effects off is the look before M26.
- **Ambient occlusion from depth only, at half resolution**, a warm violet in the corners (darker, never greyer); 12 taps and a depth-aware blur at High, 4 taps at Medium, off at Low. It fades out between about 380 and 900 m: from the whole-city view it would be a sub-pixel speck and costs nothing there.
- **Glow at night** for lit windows and lamps: a soft-knee bright pass in display space at a quarter resolution; High and Medium, off at Low.
- **Shadows fitted to the ground in view**, in two cascades at High (one map at Medium and Low): crisper near the camera than before (the old single map covered ±140 m at street level and left the rest unshadowed) and reaching 3.2 camera distances. The whole-city view uses one map.
- **The shadow pass draws only what casts**: panes, fittings close up and anything flat on the ground are left out (their shadows are the wall's, a pixel, or nothing); the overview's shadow triangles fell from 872k to 454k. Small things cast only in the near cascade.
- **Bounce light without a light**: a patch to three's lighting adds sunlight bounced from opposite the sun, tinted by the hemisphere light's ground colour (green in summer, gold in autumn, pale under snow), so no material needs a uniform of its own.
- **Golden and blue hours**: new keyframes, a glow round a low sun on the horizon, and the light turning from sun to moon across the blue hours (it used to jump at sunset).

### M27 Ground, lots and streets
- **Fields are farms turned about their own middles**, in staggered rows: turning the whole map's coordinates by a slowly varying angle bent the rows into arcs and diamonds far from the origin. A farm's edge is left as rough grass, and three farms in ten are grazing.
- **Paths a metre wide everywhere**: a fixed band of noise values widens into broad loops where the noise is flat, so the band is divided by the noise's slope (taken from the same four corners as the value).
- **Broad noise from a texture, not sine hashes**: four smooth noises per lookup in a 256² tiling texture. The first version (about 20 sine-hashed noise lookups a pixel) cost ~3 ms at High from far off; this one about 0.4–0.9 ms with the fields and paths on.
- **Ground detail is Low's cost switch**: fields, hedgerows, paths and the street furniture are off at Low (tone patches and mottle stay); hedgerows and paths are left out wherever a pixel spans more than about 2 m, where they'd only shimmer.
- **Tidy grass by the town's roads only**: motorways and railways cross open country without taming it (a band of town grass followed the regional highway).
- **There is no zone data map**, so the full zone look shows only while a zoning tool is out (any zone or dezone); data maps hide zone paint as before.
- **The subtle zone look is an outline where the zoned area ends plus a faint tint**: an outline alone lost the zone's colour at city zoom, a tint alone read as a stain. Built cells are left out, so the outline steps round finished lots.
- **Busy junctions**, for zebra crossings: three or more town roads where an avenue or boulevard meets, or a crossroads beside a commercial block. Decided by road types and zoning, not live traffic, so crossings don't come and go. Other junctions paint a give-way line on a side road narrower than the road it joins, and nothing between equals.
- **Kerbs were already modelled** (a 14 cm step) but painted the pavement's colour: the face is now darker and the stones along it a brighter, cooler grey, which is what makes the step read. (Cream stones read as lit windows to the M25 test's warm-pixel count by day, and real kerbs are grey concrete anyway.)
- **Visible cars at a level crossing, two fixes found by the longer frames** (Phase 2 review code, render only): a car entering a crossing now needs time to clear it counted from the end of its step, not its start (a long frame carried a car past the line after the train's time was read), and the count of cars already committed ahead skips cars that moved on to another road earlier in the same step (one that had finished its trip threw an error). The crossings spec failed 2 runs in 5 before, none in 8 after.
- **Road ribbons step 6 m on straight runs** (2.5 m round bends and always on bridges): the new kerb, edging and median strips would have nearly doubled road triangles; with the longer steps the overview draws 417k road triangles against 526k before, and roads over the hill town still sit on the ground.
- **Street furniture by frontage zoning**, not by what's built, so it doesn't rebuild as buildings come and go: benches and planters outside shops, bins outside homes, nothing by industry. Merged per chunk rather than instanced, so whole chunks are culled out of view and put away from 900 m.
- **Yards only behind hand-made models**: the generator's buildings already fill their lots (houses had gardens, paths and drives; markets their car parks), so the new surfaces go where a hand-made model leaves the back of its lot bare. Cars, markings and crates only in the near level.
- **Medians and verges follow the seasons and the snow on the fields** (they stayed summer green under snow); the per-road slush still covers asphalt and pavements only.

### M28 Buildings and variety
- **Generated distant versions from the same triangles, by marking detail**, rather than a second generator for far off: the near, far and skyline versions can't drift apart, and every generated building (zoned, civic, rubble, projects) fades through the levels as hand-made ones do.
- **Windows stay in the far version**: they are 60–96 % of a generated building's triangles and what a building is from the middle distance (and at night). Far drops fine parts only (about 1–33 % by type); the skyline also merges runs of alike windows along a band (offices, industry, luxury flats: 68–80 % of near), not separate windows (flats and homes: 88–98 %), where merging would turn dots into stripes.
- **Runs of alike windows, not one strip a floor**: a strip at the floor's average light read as a glowing pillar at night from far off.
- **Skyline chunks stay 512 m**: 256 m halved the city view's building triangles (buildings past 520 m are drawn in both the far and skyline levels while their chunk spans the hand-over) but added draw calls, and the heavy view got slower (10.8 ms against 8.8). On this GPU draw calls cost more than triangles.
- **The type in the generator's seed**: medium- and high-wealth offices (and other pairs of types) on the same lot with the same look drew the identical building, side by side in a city.
- **Residential towers by wealth**: the bench city's well-off towers came out nearly all white. Pastels with a fifth brick for the less well off, white or pastel with a few brick for the middle, white or modern greys and three in ten glass for the rich. Brick at a quarter or more read too dark for the bright, warm style.
- **No smaller sibling's model stands in on a lot its own type's model doesn't fit** (the question M25 left): a level's building keeps its own height and size, as its capacity and the skyline expect, and the refreshed generator carries the variety there. The hand-made share stays where M25 left it (17 % of the bench city, 25 % of the demo town); 8 m wide family houses and villas would let the low-density models appear (PROGRESS, "Models").
- **"No identical neighbours" checked as touching buildings drawn with the very same model** (`getNeighbours`): none in the demo town's 1,308 touching pairs. Two looks of a type can still be alike in colour; the neighbour rule and the wider palettes make that rare.
- **Medium and Low close up, a little slower than at the start, left so**: Medium's street level 0.7 ms by day and 0.85 at night, Low 0.1–0.35 ms (alternating runs). Medium's shadow maps close up were cut to 60 redraws a second (0.4 ms back); going to 30 would make moving cars' shadows trail, and dropping its occlusion saves only 0.1 ms. Every Medium view stays under 5 ms and every Low view under 3 ms, and both are well ahead of the start in the whole-city and heavy views, where weaker machines struggle most.
- **The skyline versions keep parts 2 m or more across that carry colour** (balcony bands, awnings, signs, rooftop plant, yards, containers, pools), as M25's rule keeps shapes over about 2 m: dropping them changed 2.8 % of pixels at the far-to-skyline hand-over in the M25 spec's view (the limit is 2.5 %); now 1.9 %.

### Phase 3 walk-through
- **A run of `lookshot` spans one game day**: it shot each view through all four hours, a game day per view, so by the street shots the sim was three months on and snowing on its roads under a forced summer look (the reviewers' "blotchy dawn road"). Every view is now shot at an hour before the next hour.
- **Low sun colours eased where they swamped the season**: the fog takes a light warm white rather than the horizon's amber while the sun is low; over snow and from far off the sky fill turns cooler and a little stronger. Close up the golden hour keeps its warm look; from the whole-city view grass stays green and snow stays snow, with warm light on them.
- **Offices light fewer than half their windows at night** (0.45, was 0.75; hand-made commercial models too), and big glazed volumes glow at 0.14 (was 0.3): with three windows in four lit, banded glass towers read as cream lightboxes from far off. The hand-made C213 still shows floor-wide lit bands: its window groups are a floor wide (for the owner, PROGRESS "Models").
- **Night from far off**: a little more exposure (up to +0.35 past 2.4 km), lamp pools and lamp heads dimmer, and the water taking the night sky's colour, so the whole-city view reads as a town under the moon rather than near-black ground with teal water and strings of white pearls.
- **Generated garden trees are kept in the far version**: near-only, they showed as stippled half-trees in the near-to-far dither band.
- **Towers on lots under 20 m wide take 82–94 % of the podium** (62–74 % on wider lots): they rose 1:8 and stood in rows like a picket fence. The thin hand-made 16 m towers are as designed.
- **The floating white discs are the problem icons** (no power, garbage and so on over a building), intended feedback; they now stay hidden in photo mode as M16 meant (the icon renderer set them visible again every frame).
- **Left as they are**: bare rock on the steepest scenery cliffs (snow doesn't lie on them), the river ending at the map edge, and the regular grid of the bench city (it is a benchmark).


### Model batch 2 (after phase 3)
- **A zoned model may be any whole number of cells up to its type's own lot, in width and depth** (as well as a half or a third of the lot's width, for rows), because buildings stand on smaller lots than their type's when the cells beside them were taken (the owner's second batch, `docs/models/PROMPTS-2.md`, is sized for those lots: a 16 × 24 m tower for the 16 m lots most R213s stand on). Placement is unchanged: a design stands on a lot as wide as it, or two or three abreast, and no shallower, at the front with a yard behind. The check names the lots such a model is for. Every model accepted before keeps its footprint.
- **Budgets from every batch of prompts** (`PROMPTS.md`, `PROMPTS-2.md`, … in batch order, not name order); a later batch's prompt for the same file wins (the remade C213).
- **Two designs or more on a lot: every look is hand-made**, the designs in turn, each repainted look by look and then mirrored (M25 mixed in the generator below three designs; the owner asked for two). One design still alternates with the generator: on its own it would make a street of one house in different colours.
- **No look-alike neighbours, by how buildings appear**: the look picker compares the design, each copy's paint and its mirroring with every touching neighbour's, of any type and lot size, so the same design painted the same way can't stand beside itself on a lot of another depth (an 8 × 16 villa next to an 8 × 24 one). `getNeighbours` counts those as identical too.
- **A canopy over garage doors is a loading dock's**, not an entrance's: it adds nothing to which way a model faces (its doors already count). The second factories (`I101-2`, `I111-2`) have docks down one side under a canopy, which outweighed their front door and failed them as "facing along X".
- **Garage doors weigh half what they did**: a twelfth of an entrance per square metre (0.25 against 3; was a sixth). A 4 m loading door at the back of a factory weighed as much as its front door, so the factories turned half round weren't caught. With the change no model fails as delivered (the most lopsided is 1.0 of the 1.5 that fails), and every model caught turned before is still caught: 155 of 168 turned half round (154 before; the rest symmetrical or with entrances both ways) and 160 of 168 a quarter round (159).
- **A model's own ground is lifted clear of the lot base**: the second batch lays its lawns at 1 cm and its paths at 4 cm (the spec only said "just above 0"), under and level with the 4 cm lot base the game draws under every building, so drives and paths flickered or vanished. The conversion lifts all of a model's ground by the same amount until the lowest lies at 5 cm (`GROUND_FLOOR`), and the check says so in a note; the first batch (lawns at 5 cm) is untouched.
- **Mirrored every other look**, not once the wall colours have run out: with six or more colours a design was never mirrored in a city's twelve looks, so a street kept every garage on one side. With an even number of colours the order turns over each time they come round, so no two looks agree until every colour has been both ways (as before).
- **Roofs and the other repainted parts turn with the look too**, from a place of the design's own, instead of at random: the walls' creams differ little, and the random roof often came back the same, so one design two lots along read as the same house. A second wall colour never repeats the first. Copies along a row still take neighbours' colours at random, never the copy beside them.
- **What the extra hand-made buildings cost**: in alternating runs against the build before batch 2, about 1 ms a frame at High at city and street zoom and in the heavy view (10.9 ms against 9.7, inside 12), 0.3–0.4 ms at Medium, nothing measurable at Low. The near versions are heavier than the generated buildings they replace (913 triangles a building against about 400–700) and cast more shadow; from the whole-city view the triangles hardly change (+1 %). Left as it is: the budget holds and the looks are what the batch is for.

### Model batch 3
- **The 19 batch-3 files came in as delivered**: every one passes the check as it stands (lawns 5 cm up, as spec v4 asks; no footprint, facing or budget trouble), so no check changed. `PROMPTS-4.md` is committed ahead of its models; it names only files that don't exist yet, so no current model's budget changes.
- **Long windows light in runs**, cut at conversion rather than asked of the owner: a lit window or band longer than 4.5 m along its wall becomes runs of about 3.5 m (`max(2, round(length / 3.5))` of them), each a window unit of its own, so at night a floor-long band reads as windows instead of one stripe. The way a window runs is square to the normal its faces share most area along, so a skylight or a saw-tooth roof's glass is cut along its length as a wall band is. Only the faces it looks out of are cut; a band's thin top and bottom faces that run past one run join the unlit strip (cheaper than cutting them, and they read as a sill). Pieces of one plane in one run are joined back into rectangles, so a band in two runs is four triangles, not six; the corners are put on a micrometre grid before joining (rounding noise along a run's edge had ordered them wrongly and dropped a corner, leaving 3-triangle runs). Daytime looks don't change: it is the same glass.
- **An unlit strip 0.4 m wide between two runs** (`UNIT_DARK`, never lit), so two lit neighbours still read as two windows. 0.2 m read as a dotted crack at city zoom; 0.4 m is about the spec's own 0.3 m floor for what reads. The strip is in the near and far versions (far is drawn from 170–230 m, where it is still about 3 px at 2×) and left out of the skyline (past 520–680 m, a pixel or less), where the runs meet halfway across it; the skyline keeps the runs, so a window doesn't change from lit to dark at the hand-over.
- **One band, one way**: a window's run direction is taken once for the whole unit, so a band made as one mesh round a corner (or a ring round a tower) would be cut along its main side only, and its other sides would light whole, each with one run. No model has one (every long window and band in the 195 is a straight strip facing one way, as the spec asks); `windowruns.ts` would list such a band as still long, and the fix then would be to plan runs per facing.
- **Shopfronts and glazed volumes stay whole**: shop glass is lit nine nights in ten (a long lit shopfront is what a shopping street looks like), and big glazed volumes glow softly, not window by window. 58 shop and lobby units over 4.5 m remain.
- **What the runs cost**: across all 195 models +8 % triangles near, +12 % far, +9 % skyline; in the bench city +114k near and far and +56k skyline across all its buildings; the models file grows from 3.3 to 3.7 MB (1.2 to 1.5 MB gzipped). Most of the batch's frame cost is its new designs: 417 of the bench city's buildings that were generated now wear one (the skyline towers among them were about 1,150 triangles generated; the new towers are 1,900–2,500 near and 900–1,560 skyline, every separate window a pane): heavy view at High 10.8 ms against 10.5 before the batch (12 allowed), city and street zoom 0.6–0.9 ms slower at High, 0.2–0.3 ms at Medium, Low the same. Left as it is: the budget holds, and separate windows that light one by one are what spec v4 asked for.
- **Lint ignores `dist-*`**: builds kept for before/after comparisons (`dist-before`, `dist-batch1`, already in `.gitignore`) made `npm run lint` fail on any machine that had them.

### Model batch 4
- **Three files failed because of the check, so the check changed, not the models** (the owner's call: the models are right). A wall is held up by anything under it reaching its foot, by overlap along and across it, rather than at 16 points along it and three across: `I113-5`'s conveyor stands on two legs and the second fell between two points, and `I203-3`'s open shed rests its gable on columns at its corners, outside the points across. It is only more lenient where something really is under the wall (2 cm of overlap or more), so a gable slid off its building still fails (the school's, from the first batch, still hangs 9 m).
- **Doors that face each other cancel out**: `I213-4`'s business units face each other across a lane down the middle of the lot, and their 16 doors counted as a front along X. Sideways evidence is now what looks out from a side wall (counted, as before) plus what looks in towards the middle from one side more than the other (pairs facing each other cancel). Cancelling every sideways pair would have let models with doors front and back pass when turned a quarter round (the catch fell from 265 to 256 of 291 in a trial); this way it stays at 265, and only parks and courtyards with doors facing in (`I203`, `I213`, `I223`, their second designs, the university) count differently.
- **Faces wound inside out are turned round at conversion**, as batch 2's sunken lawns were lifted: ten of batch 4's models (`C202-4`, `C203-4`, `C212-3`, `C212-4`, `I112-4`, `R122-3`, `R202-4`, `R212-4`, `R222-2`, `R223-4`) have a parapet round an L-, plus- or Y-shaped roof made as one outline with a hole, with the inside of the ring wound the wrong way, so the game (which draws one side of a triangle) dropped the far side of the parapet and it showed as a thin rim with the roof behind it (found in the review). A closed part whose faces disagree with their neighbours (an edge run the same way by both its faces) has them turned to agree, then the whole piece turned to look out if it encloses less than nothing (`orientFaces`); a part whose faces agree, or that isn't closed, is left as it is, so the other 289 models convert to the very same bytes. The check says which parts in a note. Asking the owner to remake ten parapets would leave them broken until then; the fix is exact.
- **The models file packed five times tighter instead of loaded later or in parts.** With batch 4 it grew from 1.3 to 2.0 MB as Pages gzips it, and in a fresh Chrome on a throttled line (`scripts/dev/startup.mjs`) the menu opened 0.3 s later at 20 Mbit/s, 0.6 s at 10 and 1.2 s at 5, and at 3 Mbit/s the menu's download missed `loadModels`' 6 s deadline in every run, leaving every building generated (a new city, with no demo town downloading alongside, made it with 0.15 s to spare). Loading part of it later would mean buildings changing their looks after the city has opened, and parts fetched side by side don't help a slow line. Instead the file (version 3) stores vertices and indices as differences from the one before (x's, y's and z's in runs of their own) and every model's arrays of one kind together, so a box's corners and a run of faces are small, repeating numbers: 457 KB gzipped against 2,038 KB, smaller than before the batch (1,317 KB), at the same raw size and the same 16-bit precision. Decoding is a running sum, 4–8 ms. Now the menu opens faster than before the batch at every speed measured (1.11 s against 1.48 at 20 Mbit/s, 1.68 against 2.39 at 10, 2.75 against 4.15 at 5, 4.07 against 6.37 at 3), and as fast unthrottled. The 6 s deadline is unchanged; the menu now gets its models down to 1.5 Mbit/s (at 1 Mbit/s it misses, with the demo town downloading alongside; a new city still makes it).
- **The probe gzips as Pages does**, with the system's `gzip -9`: Pages serves the live file at 1,326 KB, `gzip -9` makes 1,317 KB and Node's zlib at level 9 makes 1,481 KB (12 % more, which overstated the batch's cost in a first run). Throttling is Chrome's own (`Network.emulateNetworkConditions`), with a fresh profile each run.
- **Two e2e specs measure what they mean to**: batch 4 changed which building wears the tenement design in M25's town, so the spec looks at another one from another side, and its whole-picture measures caught what stands round it (a building going up in pale timber by day; the town beyond the near range, rightly drawn far, close up). `pixelStats` and `compareLod` take an optional box in the world and measure the tenement's own pixels instead, with the same thresholds: warm 0.0022 by day and 0.0184 at night, and close up not a pixel different from full detail. M28's check that a lone design takes turns with the generator runs only when the demo town has such a building (it has none now; `tests/handmade.test.ts` covers it).
- **Review pictures one row at a time** (`modelshot.mjs --apart`): rows of a gallery stand 6 m apart, so in a picture of one row the rows in front hid it; each row is now shown on its own, and the script prints which design each building wears, left to right. High-density industry is no longer shot from a tower's distance.

### Model batch 5
- **A fourth city for the census**: the three test cities grow no rich shops or offices and no high-tech industry, so 34 of the batch's 39 designs would show in none of them. The careful balance mayor's city after 20 years (`balance.ts 20 careful --save`, deterministic, so not committed) has a university and a research park and grows a little high-tech industry (nine buildings), which puts seven of the batch's designs on real lots; it still has no rich commerce.
- **"Two designs on every lot" checked from growth's rules, not from cities** (`scripts/dev/modelcoverage.ts`): no city in hand grows every type, so the script lists every lot a type can stand on, founded on its level-1 shape and then upgraded to the next shape, deepened or rebuilt, with a step up in density only onto a lot as big as the new type's. When the next shape fits inside the lot a building has, that shape always fits (`lotFits` over a subset of its own cells), so it is the only outcome: without that rule the list held 15 lots more, nine of them 24 × 24 m lots no design fits for the first level after a step up in density (`R201`, `C201`, `I101` at every wealth), which no building can reach. Every lot the four cities' 5,168 buildings stand on is on the list (99 of its 174).
- **The files stand as delivered**: the review found none worth a remake, and the small fixes it found (`C101-2` and `C103-3`'s brick under a kept light-grey roof, `I213-3`'s low halls and chimney-like tanks, `I223-3`'s courtyard trees 1 m from the walls) are design choices in the files, not something the game can put right exactly the way it turned batch 4's parapets round. They are listed for the owner in PROGRESS.
- **Light-grey roofs stay the model's own colour**: spec v6 asks high-tech for white or light-grey roofs, and the repaint keeps any colour further than 0.2 from every palette, so 24 of the batch's designs keep one grey roof on every copy. A light-grey roof palette would make those roofs vary only among greys and change how the first batch's nine high-tech designs (which keep the same grey) look; on high-tech the grey reads well, and on the six commercial designs it is a note for the owner.
- **Fixes after the review, in the files** (`models-5-fixes`): the six commercial designs' roofs are slate, so the game varies them as it does every other shop's; `C101-2`'s balconies and `C103-3`'s chequer take colours it repaints from the home walls; `I213-3` gets a 21 m high-bay hall and fat tanks; and the smaller notes on trees in front of entrances, awning-coloured tower porches and sub-0.3 m bars are fixed the same way. The game is unchanged: every fix is a design choice in a file.
- **Batches compared by numbers as well as pictures** (`scripts/dev/batchstats.ts`): a systematic claim about batch 5 against the Claude Design batches rests on every design (triangles against the budget, far and skyline share, packed size, colours kept, lit windows, glass that lights whole), and the review's look across the groups had to back each pattern with three designs or a number.
- **Review pictures closer and taller**: `modelshot.mjs --variants n` with one copy per design brings the camera about twice as close, and `--further` stands back for a tall tower's crown (at the rows' usual distance the 59–95 m towers' lanterns and roof gardens were out of frame). Each remake's row was also shot from the build before the batch, so the review compared every remake with its first version.
- **Frame times on the bench city, as before**: it wears only 31 batch-5 buildings (remakes), so the runs show no change; the batch's new types add a few per cent of triangles where they grow (2.6 % in the year-20 city), too little to need a benchmark of their own.

## Playthrough fixes (PLAYTHROUGH-FIXES.md)
- **P7: grading works in double precision.** Sample positions along a road, the smoothed ground and the bands a profile must stay in to meet its pinned ends are `Float64Array`s (heights stay single precision, as stored). In single precision the last sample could land a hair past the road's end, the far pin's band was empty there, no profile fitted and the road was planned at height 0: on flat ground at 3 m a 62.7 m street joining two dead ends was quoted $1,408 of earthworks (the playthrough saw $12–16k), and at 10 m some were refused as "No room to pass under the viaduct". Clamping the last sample would have fixed the one symptom; double precision removes the class. `fit` now says when it finds no profile and the road is refused ("Can't find an even grade for this road here") rather than planned at 0; no case in the sweep reaches it. Old saves keep the earthworks they made (terrain deltas), so there is no migration.
- **P9: "a road the player built"** is any segment but the regional highway and railway track (`isPlayerRoad`); a player-laid railway isn't a road for "Lay a road" or "Breaking ground". The transport advisor's "No road to the highway" had the same blind spot (a new city's mainline made `segments.size > 1` true from the first hour); P1 reworks that advice.
- **P15 (a): a tip is chosen only when nothing hides it**, and one still waiting behind a panel is dropped once its condition stops holding; a tip on screen stays until dismissed (it was true when it appeared). A dropped tip counts as seen, since it was on screen before the panel covered it.
- **P15 (b): one "long commute" line**, `LONG_COMMUTE` (20 minutes), for the transport advisor and the traffic tip.
- **P16: calendar years**, display only: `dateOf().year` and every label count years from January, so Year 1 is the founding year from March to December. `tests/core.test.ts` asserted the old March-to-February year; it now asserts the calendar year, as the brief asks.
- **P19: "Public works depots"** for the roads department's upkeep line (`upkeep:roads`), a label only, so the ledger keys and the books are unchanged. The finance advisor's "biggest cost" wording was left as it is.
- **P22: the save toast names the slot** as the load list shows it (the label typed, or "Quick save"), not the city.
- **P26: notification groups get small headings** ("Problems", "News", "Good news") in the style of the inspector's and budget's section headings; the order is unchanged (problems, newest first, then news, then good news).
- **P2: road previews name what they demolish, worked out the way the road does it.** An upgrade's preview runs the upgrade's own steps for a moment (the new width re-indexes the lots, the planned earthworks are laid into the heights exactly as `applyHeights` stores them, the lots are judged by `Network.revalidate(box, dryRun)`), then puts everything back inside a `try/finally`; the preview is exact in every case tried, including corner lots on cross streets and rows behind (most of what an upgrade takes isn't on the upgraded street) and lots its earthworks leave too steep. A new road's count is the lots its surface covers (`Network.buildingsUnder`, sharing `cellStaticValid`'s points) plus the lots where it splits a street (`Network.splitLosses`, which mirrors `splitSegment`); the old footprint estimate missed junction columns and over-counted about 2 %. That estimate still decides which ground the earthworks leave alone, so building roads changes nothing in the sim. With P7 fixed, upgrades in the test towns still remove 0–2 buildings; the playthrough's "every building along Cedar Street" didn't reproduce, and its $17k of earthworks on a flat street was P7.
- **P2: a road or upgrade that would demolish anything asks first**, at the pointer (`ToolQuestionCard`, in the style of the inspector's bulldoze confirmation, the safe answer focused): "This road demolishes 4 buildings beside it. Undo brings them back." with Keep them / Build it. Escape, a click elsewhere on the map, or switching road type answers no; a no keeps a click–click road's start and drops a dragged road, as a refused drag does. The question re-previews at the click (never a stale hover) and yes runs exactly the road that was counted. Roads that demolish nothing build with no question. The wording is "demolishes", as the bulldozer's; red boxes over the buildings (their own red material: the shared highlight turned them blue over a road highlighted as fine).
- **P8: only the city's own surplus is sold**: `spare = max(0, left − bought)` at the highway's end of the network, for power and water alike (one line in `updateUtilities`). Imports are still charged in full for the contract, since changing that would be a balance change. Garbage deals have no pool to resell from; a player holding both a buy and a sell garbage deal can cycle garbage through a landfill, which is their choice.
- **P20: supply and demand in the Region panel, with no new saved state.** An on-demand `supply` query (`supplyBalance` in `utilities.ts`; it walks every building, so it isn't in the per-frame stats) gives power and water as made, used, bought and sold, garbage as made, processed, landfill room, sent and taken, the winter forecast, and last month's import and export money from the ledger. A deal's `delivered` is the last hour's figure, so the rows now say "in the last hour"; a per-deal monthly record would need saved state and a version bump, and the ledger already has the month's totals. Make and use are hourly snapshots like every utility figure, so for up to an hour after a deal ends "make" still includes it.
- **P20: the winter forecast counts the city's own buildings**, each zone by its own heating factor, never power it sells on, and power it buys only as far as the neighbour can still send in the cold (`powerOutlook`, `winterOutlook`, shared by the panel and the advisor; `capacity()` takes an optional weather). A coal- or industry-heavy city now gets a smaller (correct) winter need than before. Still ignored: solar's seasonal output and wind storms.
- **P1: near misses snap in the client, not the sim.** The sim still joins only an end that lands on a road (within 1 m), so replays, scripts and the balance mayors are unchanged. The road tool puts a near miss exactly on the road: an end within `SNAP.near` = 22 m (scaled with the camera like the other snap radii) of a street, avenue or dirt road joins it, on its end node when within 3 m of one (dead ends and corners join there). 22 m clears the band where the sim refuses an end as "Too close to another road" (14 m street to street, 18.5 avenue, 22 boulevard) without reaching the 21–31 m links the playthrough needed every time. It applies only when plainly meant: the nearest road, and no other road that doesn't meet it as close (two roads competing leave it to the player); arriving at no less than the 28° roads may meet at, so a road running alongside is never grabbed; and a road's first click joins only a loose end. The snap ring is thicker and grows with the camera distance so it stays a few pixels across.
- **P1: the preview says what a road joins** (`info.link`: 'highway', 'island' or 'none', for roads buildings stand along; a level crossing isn't a join). A road that joins nothing says "Doesn't join any road", one that joins only cut-off roads "Not connected to the highway"; both still build (players build ahead), with an amber hint and the ghost washed out to slate grey rather than blue (amber already means steep in the graded ghost).
- **P1: cut-off roads are shown wherever the player looks**, from one pure helper (`roadIslands`, the sim's and the client's mirror building the same graph): the "no road link" problem icon over each (longest first, up to 60; off behind the main menu, whose demo town grown by the balance mayor has a few), red on the traffic map with a legend line (red otherwise means jammed; a cut-off road has no cars), a line in the street inspector, and the transport advisor naming the worst stretch, "Thatcher Street and 1 more street can't reach the highway", with Show me. Its urgency: 1 for a bare road (building ahead), 2 once it's zoned, 3 once something stands on it (a building or a civic building). The old "No road to the highway" (nothing linked at all) now waits for a road the player built: since M20 a new city's railway made it fire before the player had done anything.
- **P10: a street's name is a field on its segments, not a registry**, so undo and the client mirror need no code of their own; a street is the segments sharing a name. A new piece takes the name of the same-type road it carries straight on from at its `a` end (where the player began drawing), else at its `b` end; a join never renames an existing street, so joining two old streets leaves one change of name at the old junction (renaming the younger one would bring back the complaint). Different-type continuations and corners under 150° start a new street, as before. An upgrade keeps the stem and moves the suffix to the same place in the new type's list; a numbered last-resort name isn't re-suffixed.
- **P10: stems.** The 60 legacy stems are frozen (the v24 migration reproduces the old client names from them, checked against goldens over all 65 corpus, demo and scenario saves) and 40 more were added; new streets avoid stems in use, then take the least used. Loaded cities keep their names, duplicates included. The v23 step leaves a name a road already has (tests relabel current saves as old ones). The regional mainline keeps its stem label ("Wren Main Line"). No existing test encoded the bug. The balance mayor's careful 20-year run is byte-identical before and after.
- **P18 (check first): reproduced as a display lag, not delayed purchases.** Commands run at once at any speed; the landfill inspector's "N of 4 bought" read the details it polls every 700 ms, which a hidden pane's throttled timers stretch to seconds, so three quick purchases showed "1 of 4" and one charge for a while. The count now comes from the client's mirror (a command's own frame updates it before the reply, as the add-on list already did) and the button waits while a purchase is on its way. The e2e reproduces the playthrough by stretching every timer of half a second or more to 5 s.
- **P3: place, stop, bulldoze and disaster tools act on a click** (the button coming up within `CLICK_SLOP` = 5 px of where it went down); a left-drag with them out pans. Zone, district, terrain and map tools keep drag-to-paint (zoning is free and one Undo; terrain and the editor hold the button on purpose). The road tool keeps drag-to-draw on a first press, which the tutorial teaches, but a press mid-chain, a curve's bend and end, and upgrade and one-way clicks fire on release near the press, so a left-drag meant to pan builds nothing. The road hint says "pan with middle-drag, WASD or a swipe" until a road is started, and the shortcut card lists middle-drag and says what a left-drag does with each tool out. Reason: a left-drag to pan built a $5,251 road and a turbine among homes.
- **P4: opening a category shows its buildings without arming one** (`PlaceTool.armed`, `browse()`; the hint says "Pick a building from the bar below"). Rejected: ignoring map clicks until the sub-panel has opened, which is timing-based and still arms a building the player didn't pick.
- **P11: Escape does one visible thing per press**: end the chain, leave the tool, close a panel, open the menu. A road already sent when Escape is pressed is still built, but its reply doesn't bring the chain or the hint back (`RoadTool.abandon()` bumps an epoch that every reply checks; `reset()` doesn't, so two quick clicks still chain). Replies to previews from before a cancel or exit are dropped, and the place, stop, bulldoze and disaster tools drop theirs when left. A question about demolishing (P2) is the first thing an Escape answers. Not fixed: the terrain tool can re-show its hint after it's left (`deactivate` keeps `pointer`).
- **P5: room for a roundabout is measured to the next real junction, through bends.** Each road meeting the ring is walked out through bends (two local roads meeting) to the next junction, dead end or roundabout, and needs room past the ring's outer edge: 14 m to a junction or another ring (as before), 6 m to a bend or a dead end; every arm's first road still runs past the ring, which the drawing, cars and street lights rely on. Without a size asked for, a site gets the usual ring, or the largest smaller one that fits, in 2 m steps down to a mini roundabout (6 m centre-line radius on streets, 10 on avenues, 13 on boulevards; `JUNCTION.miniRadius`, `sizeStep`). A size asked for (dragged out, or `[` and `]`) is never shrunk; its refusal says the largest that fits, and `[` jumps to it. Money never shrinks the ring.
- **P5: a bend inside the ring is taken in** when no ring fits otherwise: the road from the centre out to the ring's outer edge plus 6 m is rebuilt as one straight road (its name kept), and the rest of the road stays where it was. A smaller ring that leaves the road alone wins; bridges, tram track and one-way roads aren't rebuilt (the refusal names the bend instead); only junctions take a bend in (on a site in a road's middle, a bend that close would be the road's own end). Buildings beside the rebuilt stretch count in the "replaces N" note.
- **P5: a refusal names the short road** by compass direction, what's in the way and the metres missing ("No room for even a mini roundabout: the road north runs 20 m to the next junction, and a ring needs 26 m."), and the road tool paints that road red out to it, with the marker on what's in the way. Clicks with a few pixels of jitter no longer set a size (dragging sizes the ring only after 6 px), and hovering a road within 24 m of a junction it ends at puts the ring on the junction. The road bar has −, + and Fit for touch, and the inspector's Roundabout button gives the same reasons.
- **P12 (check first): reproduced for bridges and viaducts, not embankments.** The cursor's ground point is a ray against the terrain; on a deck 6 m or more over water it lands 12–19 m (up to 38 m near the top of the screen) behind the road, past the sim's 14 m reach, so "Bus stops go beside a road" at street, close and city zoom (an embankment is terrain, so the ray lands on the road). The stop tool now picks the road under the cursor as it's drawn (`roadUnderCursor`, `src/tools/roadPick.ts`: the road's centre line projected to the screen, decks included, within 16 px) and sends the sim a point on it; nothing finds one, the ground point goes as before, so the sim's rules are unchanged. The same blind spot remains, out of scope, for clicking a bridge with the select or bulldoze tool and for the road tool's upgrade and one-way hover; `roadUnderCursor` could serve them later.
- **Found on the way: the civic inspector's Move button** (M14) had no size for its icon, so it drew as big as the panel allowed and stretched Bulldoze into a tall red block (visible in the landfill screenshots since M14). The footer's icon rule now covers every button in it, not only Bulldoze.
- **P15 (c): the utilities advisor names part-supplied buildings** ("3 buildings short of sewage", worth a look) at the same cut as the mood factor (under 99.9 % served), so residents' "The drains are backing up" no longer sits beside "All supplied", which now shows only when every building is fully served. Power and water had the same mismatch and are covered. Happiness and the thoughts' thresholds are left alone: they are balance. When something gets under half, the existing "N buildings without sewage" line stands, with no second line.
- **P25: school labels name what's missing**: the level with the most unseated pupils, "No high school places nearby" when it has no seats at all, "High school is full" when it has some; the thoughts say the same per level. The coverage maths is untouched for the balance round. The inspector's "Schooling" (the residents' average education) is now "Education level", the data map's own name for it ("Education" alone is the Services bar's).
- **P21: the city limit is a line a few pixels wide at any zoom** (1.25 CSS px each side of the edge, 2.25 while a road, zone or building tool is out, from the screen-space width of a metre; `src/render/cityLimit.ts`, shared by the terrain and water shaders, so it shows where the limit crosses water). Gold on snow, where cream vanished; photo mode keeps the old hairline so photographs aren't ruled with a bar. Map and terrain tools stay calm. The bolder line exposed dark dots along it from the map edge's skirts, which had no normals; they now take the ground's.
- **The balance round's notes from P17**: an empty tax band still counts against demand (the demand bar's industrial taxes factor averages all three bands, `avgTax`, while growth applies each band's own rate), and "Taxes are high" checks every band, even empty ones. Left as they are this round.
- **The balance runs after this round** (`balance.ts 20`, base `main` at 5b261bd against this branch, on the Mac): greedy and neglectful are byte-identical; the careful mayor's city ends year 20 at 50,377 residents, 78 % approval and $1.71M against 71,565, 72 % and $1.50M. Bisected, the only change that moves it is P20's corrected winter forecast: the careful mayor builds a power plant whenever "Winter will need more power" shows, and the old forecast raised it far more often (it counted power sold as need and heated every zone like homes), so the mayor had been building power well ahead and grew a bigger city on it; with the old advisor file put back, the branch's numbers match the base exactly. The game's rules didn't change, only the scripted player's prompt; P7, P1, P5, P8, P10, P15 and P25 leave the runs byte-identical. Left as it is: retuning the mayor's power planning is for the balance round, and its numbers are reported in PROGRESS.
- **P6: below 72.5 rem (1,160 px at 100 %) the toolbar wraps to two rows** (12 and 11 buttons) rather than scrolling sideways: a scrolling bar would clip the tooltips above it and hide buttons with no cue on a touch-only iPad; the wrap is CSS and costs about 48 px of height, only on narrow windows. **The top bar condenses rather than clipping**: it is capped at the window's width, the city name or goals line truncates with an ellipsis on the right, City, History, Region, Advisors and Notifications fold into a "⋯" More menu below 72.5 rem (with a dot when a folded button has a badge), and Approval hides at the narrowest. Between 72.5 and 90 rem every bar closes its gaps up instead of folding, which keeps every button showing at 1280 and a city's name whole there (a scenario's goals line included). The layout spec's "badge stays visible" test had relied on a fresh city's advisor badge, which was P1's stale "No road to the highway"; it now builds a cut-off street to have advice to show. The width classes come from the window width in scaled rem (`#ui[data-bars]`, `src/ui/layout.ts`), not container queries, which don't honour the UI scale here. The map editor's own bar is left as it is.
- **P13: a tooltip slides sideways to stay 8 px inside the window**, measured when it opens; one that fits stays centred. No vertical flip: the bars are at the bottom and tips open upwards.
- **P14: the thought feed steps aside while the data-map or disasters menu is open** (CSS `:has`), and a drag that starts on it (over 6 px) hands the pointer to the camera, so it pans; a click still opens the building (`CameraController.beginDrag`).
- **`e2e/m21-districts.spec.ts` changed for P2**: its back road through Market Town demolishes two buildings, which it used to do without a word; the road tool now asks first, so the spec answers yes (`yesIfAsked` in `e2e/ui.ts`) and goes on as before (the bypass still wins the scenario). It was the one failure in the full run (83 of 84 passed).

### PR #14 review follow-ups
- **R1: the winter forecast plans for the coldest day a winter brings**: the coldest month's mean with the deepest cold spell under it (`WEATHER.offset[0]`, 4 °C), with the city's own solar at its snowy midwinter share (0.4 × 0.75) and wind without a storm's boost (`WINTER_SKY`, `coldestDay` in `utilities.ts`); the warning still clears at 5 % headroom, since the worst case is already the assumption. A cold spell had broken through in the careful balance city's third December (181 MW short for 14 hours, 20 buildings), the mayor having built just enough to clear a warning that planned for the month's mean. `tests/winter.test.ts` funds an alpine town with a solar farm as low as clears the warning in October (51 % before, 56 % now) and runs it through December–February in the deepest snowy spells: 71 hours short before, none now. Balance (`WINTER=1 balance.ts 20`, which steps hour by hour and lists each winter's shortfalls): careful ends year 20 at 65,767 / $765k / 73 % with no winter shortfall (PR head before this: 50,377 / $1.71M / 78 %, the one shortfall; `main`: 71,565 / $1.50M / 72 %, none); its lower treasury is the last five years' projects ($2.0M against $1.4M), not power (19 coal, 8 wind against 18 and 9). Greedy and neglectful are byte-identical in all three.
- **R2: cut-off roads are worked out again only when roads or junctions change.** `ClientWorld.roadsVersion` is bumped by a network update that touches a segment or node (not one that only touches zone blocks, as every lot that fills or empties does); the islands memo, the traffic map's tint key and the problem icons' rebuild key on it. Snow on roads travels separately and never bumped either. `tests/clientIslands.test.ts` mirrors a growing town into a real `ClientWorld`: before, six days of growth with no road built (every update block-only) threw the islands away. Frame times afterwards (`framebench.mjs`, High, the 110k city, main and branch alternating, two runs each, average ms, main first): heavy 9.6 / 11.2 against 9.3 / 9.6, whole city 8.0 / 9.6 against 8.8 / 8.9, city 10.9 / 11.9 against 11.7 / 12.0, street 8.5 / 9.1 against 8.9 / 9.2: noise, with the heavy view at or under main. (Last round's figures were also main first, so then too the branch's heavy view, 14.1 / 13.7, was the faster one; the PROGRESS line didn't say which was which.) The other `netVersion` readers (street lights, walkers, rail vehicles, the traffic renderer's nodes) predate this branch and are left as they are.
- **R3: a near miss reaches 22 m close up and no more than 30 m however far out the camera is** (`SNAP.nearMax`; the plain node and road snaps still scale with distance as they always have). **Alt (Option) places a road end exactly where it's put**: no node, road, near-miss, angle or grid snap, and the hint says "no snapping"; the shortcut card lists it. The sim still refuses an end too close to a road it doesn't join, so Alt can't make a near-touching mess. **A free-form road's end snaps while it's drawn**, so the ghost shows the join (and its snap ring) before the button comes up, and the road is built to the end it showed; which way it arrives is read from a point 15 m back along the path (the last point drawn could be the end itself, which made a road drawn alongside another seem to meet it square on). Tests: `tests/roadEnds.test.ts` (an end 34 m from a road from 1.5 km out joined before, not now), `e2e/fix-roads.spec.ts` R3 ×2 (both fail on the build before: Alt did nothing, and the free-form ghost showed red while dragging).
- **R4: a roundabout that takes buildings asks first**, through the same question as roads ("This roundabout demolishes 1 building beside it", Keep it / Build it), its reply counted from the click (P11); the ring's preview draws red boxes over what it takes, as roads do. A ring that takes nothing is built on the click as before. `e2e/fix-roads.spec.ts` R4 (fails on the build before: the click built it).
- **R6: a ring whose bend straightenings would touch the same road is refused** (`straighteningsOverlap`), before anything changes. It happens only when a road leaves the junction and loops back into it through bends, so two arms walk it from either end and both cuts land on the one road that reaches out past the ring. Reproduced in `tests/junctions.test.ts`: two 50 m legs joined by a curve out to 56 m, an 80 m ring; the command threw "no segment 16" partway through (the first cut took the curve away from under the second). The refusal shown is the plain one (the road that's too short), as for any ring that doesn't fit; two bends on different roads are still both taken in (tested).
- **R5: a finger or a pen may travel 10 px in a tap, a mouse still 5** (`clickSlop(pointerType)`: click-only tools, the select tool, the road tool's clicks and drag threshold, photo mode's pick). **A second finger makes a pinch**: the manager tracks pointer ids, drops the click the first press was waiting on, tells the tool (`pointerCancel`: the road tool drops a road, ring or track stroke the press began; the select tool its pick), passes no moves on until every finger is up, and counts no release in it as a click; drag tools (zones, districts, terrain) still get the first finger's release, so a stroke always ends. A primary press starts the count afresh, so a lost release can't leave it stuck. **The game canvas takes `touch-action: none`**: without it Chrome took two fingers as a page zoom and cancelled both pointers (which is why a pinch never clicked on `main`), and could cancel a dragging finger as a scroll; with the fingers now reaching the game, the pinch rule is what keeps a pinch from clicking. `e2e/review-touch.spec.ts` drives real touches through Chrome's DevTools input: on the build before, an 8 px tap placed nothing; on a build with `touch-action: none` but neither rule, the 8 px tap placed nothing and a small pinch placed a park; with both, a tap that wanders 8 px places one, a 30 px swipe and an 8 px mouse drag don't, and a pinch places and selects nothing.
- **`e2e/fixes-tour.spec.ts` changed for R4**: its roundabout on the town's crossroads takes two corner lots, which it used to do without a word; the tour now expects the question with the count the preview gives and says yes (`fixes-tour-06-roundabout-asks.png`).


## Sharing the game (install button, keeping saves)
- **No desktop executable for now.** The site already is the app: players need only the link (Node is for building the game), Chrome and Edge install it from the address bar and Safari from File → Add to Dock, and it plays offline after one visit. A wrapped executable (Electron) would have to be re-sent after every fix (the site updates itself with "New version · Reload"), and unsigned it meets SmartScreen on Windows and Gatekeeper's Privacy & Security → Open Anyway on a Mac. Worth revisiting for a store page.
- **An Install Citybloom button ends the main menu's list**, in a smoked-glass style (`.shell-btn.ghost`) so it reads as something other than a game action. It shows only where installing works: Chrome and Edge once they offer it (`beforeinstallprompt`, held with `preventDefault` so Chrome on Android doesn't put up its own bar), Safari 17+ on a Mac, and iPhone and iPad. Firefox and older Safari get nothing; neither does the installed app's own window (`display-mode: standalone`, `minimal-ui` or `window-controls-overlay`, or `navigator.standalone`; not `fullscreen`, which a tab made full screen reports too). The listener starts at the top of `main.ts`, since the offer can come before the game has booted (`src/client/install.ts`).
- **Chrome and Edge: the button opens the browser's own dialog**, straight from the click. An offer can be shown once, so a dismissed one takes the button away until the browser makes another (a later visit). `appinstalled` hides it and a toast says the game is installed and that the saved cities are there too: Chromium's installed app shares the site's storage.
- **Safari: the button shows the steps** (File → Add to Dock; Share → Add to Home Screen on iPhone and iPad), since Safari can't install from a page. They add that saved cities stay in Safari and move by Export and Import: Safari's web apps keep their own storage (only cookies are copied when one is made).
- **Asking the browser to keep the saves** (`navigator.storage.persist`, `src/client/keepSaves.ts`) happens once a page when a city or the map editor opens, never on the main menu: Firefox puts the question to the player, which a first-time visitor shouldn't meet before they've made anything. The installed app asks at once, and a page asks again right after installing, when Chrome and Edge agree (they say yes to installed apps and sites used a lot, Safari to Dock and Home Screen apps). Without it, saves are "best effort": a browser short of space may clear them, and Safari clears a site's storage after a stretch unvisited. A fresh Chromium profile in a tab says no (`best-effort`), as expected.
- **The load screen says where cities live**: in this browser, and Export then Import moves one elsewhere. Short and always shown, rather than a warning that depends on what the browser said.
- **The main menu scrolls when the window is too short for it** (a phone held sideways): the extra button made it taller, and at 390 px high its last buttons were already off the bottom with no way to reach them.
- **Tested with a stand-in offer.** Playwright's browser contexts are incognito, where Chrome never offers installing (`Page.getInstallabilityErrors` gives only `in-incognito`; the manifest has no errors), so `e2e/app-install.spec.ts` dispatches its own `beforeinstallprompt` and `appinstalled`, and stubs `navigator.storage` to count the asks. A one-off check with a persistent Chromium profile saw the browser's real offer bring the button up and the click open its dialog, which can't be answered from a script.

## Phase 4 (SPEC-4.md)
- **Branch:** `multiplayer`, made from `main` at 6f049d3 (local session on the owner's Mac).

### M29 Same city everywhere
- **Deterministic maths are ports of fdlibm** (`src/sim/dmath.ts`, `DMath.sin/cos/atan/atan2/exp/log/pow/hypot`): built only from arithmetic, `Math.sqrt`, `floor`, `round` and typed-array bit access, which every engine computes exactly, so the bits match everywhere. Within 1–4 ulps of the engine for sin, cos, atan2, exp and log; `pow` goes through `exp(y·log x)` (within ~200 ulps at the extremes, far below anything the game shows) except whole exponents up to 64, which multiply in a fixed order. Tables would have been faster but coarser; the kernels cost about the same as the engine's.
- **The engines really do differ:** 20,000 random arguments each through `Math.sin`, `cos`, `atan2`, `exp` and `hypot` give different bits in V8 (Chrome, Node), SpiderMonkey (Firefox) and JavaScriptCore (Safari) — every one of the five hashes differs between V8 and the other two, and atan2, exp and hypot between Firefox and Safari too; only `pow` agreed on that sample. Without the ports a shared city would split within the first hour.
- **Lint forbids engine maths, `**`, `toLocaleString`, `localeCompare` and `Intl` in `src/sim` and `src/data`** (balancing data feeds the sim, e.g. the loan payment). Refusal reasons and advice used `toLocaleString('en-US')`; `formatInt` gives the same "12,345" without the locale machinery.
- **Sorts:** JavaScript's sort has been stable since ES2019, so any comparator that's a consistent ordering gives the same result in every engine, ties keeping insertion order (itself deterministic). The audit of all 119 sorts found no inconsistent comparators; seven that could tie on a value now break ties by id (street-name pairs, landfills by fill, dirty buildings, sick homes, cost lines, thought order, train-line stops), and the sick-homes sort no longer divides by zero.
- **Single player drifts only in the last bits, which a long run amplifies:** `balance` (20 years) gives the greedy and neglectful mayors identical cities; the careful mayor's is identical for nine years, then wanders within the run's usual spread (year 20: 67,373 residents against 65,767 on `main`; years 10–20 range 64–70k against 60–69k). Every unit, scenario and legacy-save test passes unchanged.
- **The room stamps every event with a tick and a sequence number and promises how far the sims may run** (`allow(T)`: every event before T has been sent). A machine applies the events for tick t only as it steps past t, so a command stamped for the tick a sim is waiting at still counts. Events for a tick already passed are reported as `late` (that machine needs a snapshot). The runner (`src/sim/lockstep.ts`) is pure; the worker runs it in 35 ms slices every 50 ms when behind, so it never drops a tick and a slow machine catches up rather than skipping.
- **Snapshots settle every machine at once.** `save()` finishes the commute round under way, which would change the future of the one machine that saves. A room snapshot or autosave is a `settle` event the room stamps like a command: every player finishes the round at that tick and the chosen one saves. A copy exported in a shared city doesn't settle (`save(at, false)`): it may carry a half-done round, which a loaded copy simply redoes at the next round. Tested: a city settled, saved, loaded and run for a year matches the original part for part.
- **Out-of-step checks:** an hourly checksum (`checksum`: tick, treasury, ids, random streams, totals, every building's busiest fields, raster sums, mixed by their bits, about 1 ms at 100k) plus a fingerprint of every event applied with its tick and outcome, so a command applied a tick late shows within the hour even before it changes the city; at each month's end a hash per part of the state (`partHashes`, the full hash split so a mismatch already names the part); and `desyncReport`/`simDesync`, which names the first part, entry and field that differ ("buildings#1234.employed: 12 vs 13").
- **Undo in a shared city:** each player has their own undo and redo stacks and can take back only their own newest action, and only while nothing since (by anyone, or the city itself) has changed what it touched; M14's checks already refuse that with the reason. Everyone applies the same rule at the same tick, so all agree. The stacks aren't saved with the city (as before) but travel in room snapshots, so a late joiner can follow. Single player is player 0, unchanged.
- **Cheats are refused in a shared city**, test mode or not (`Sim.shared`, set on every machine by whoever runs the sim), with "Cheats are off in a shared city".
- **In a shared city the page can't command the worker or move its clock directly**: commands go through the room (the worker refuses them), `advance` does nothing, and the speed is the room's.
- **Firefox on the owner's Mac:** Playwright's Firefox (builds 1495 and 1555) doesn't launch on macOS 27 (the browser hangs at start-up or can't open its profile), and turning its sandboxes off isn't an option. The cross-browser test therefore also runs the town in SpiderMonkey's own shell (`js`, from Mozilla's release archive, `sh scripts/dev/jsshell.sh`), which is Firefox's JavaScript engine without the browser; `XB_FIREFOX=0 npm run xbrowser` runs Chromium, WebKit and the shell. A cloud session (Linux) can run the Firefox project as well. PROGRESS, "To check on the Mac".
- **The cross-browser test** bundles the sim and a scripted town (every command kind, the map editor's on an editor city, a scenario started on its city) into a blank page with esbuild, so it needs no server or rendering: `npm run xbrowser` (Chromium, WebKit, Firefox), compared with Node's hashes at every month's end for two game years.

### M30 Rooms, online and peer-to-peer
- **One Room class for every transport** (`relay/room.ts`): the local relay (Node, `relay/local.ts`), the online Worker's Durable Object (`relay/worker.ts`) and a host's browser (peer-to-peer, `src/net/p2p.ts`) all run it, each giving it connections and a store. The protocol (`relay/protocol.ts`) is JSON text messages, checked for shape and size by the room, with a token bucket per connection (30 a second, bursts of 90; a flood closes the connection).
- **The pacer's game keeps time, not the room.** The room stamps each command at the frontier (`allowed`) and moves the frontier only when the pacer sends `clock`, so an online room never runs a timer and sleeps between messages. The pacer is the host while their tab is in front, else the first player whose tab is, else anyone. It never lets the city run more than about three seconds of play ahead of the slowest player in front ("Waiting for Sam…"); background tabs and players catching up aren't waited for (browsers throttle background tabs to a crawl), and catch up when they return.
- **Codes**: six characters from `ABCDEFGHJKMNPQRSTUVWXYZ23456789` (no I, L, O, 0 or 1). An online room's code starts with a digit and a peer-to-peer room's with a letter, so a typed code or an invite link (`?join=CODE`) says where its room is without asking.
- **Joining midway**: if anyone is playing, the room stamps a `settle` and the pacer's game sends a fresh snapshot (gzipped JSON in 200,000-character parts); with nobody online, the stored one plus the events since. Joiners catch up as fast as their machine runs.
- **Every machine restarts from the snapshot at a settle** (`Lockstep.rebirth`): it saves its city and carries on from a fresh copy of that save, as a joiner does. Whatever a sim keeps beside its saved state (caches, the commute round under way) can then never set a joiner apart. It costs a save and a load (about 95 ms at 110k residents, in the worker) at each settle, which happen when someone joins or resyncs and every ten minutes of play. The page's mirror is brought up to date from the old sim (`Sim.takeOverFrom`), so a resync needs no reload.
- **Out of step**: the room compares each player's hourly checksum with the pacer's and sends whoever disagrees a fresh snapshot, telling everyone ("Kit's game fell out of step; catching up").
- **Reconnecting**: a dropped connection retries with backoff (0.5 s, doubling to 15 s) and rejoins as the same player with its secret; the room sends the events missed if it still has them, else a snapshot. A reloaded page rejoins as the same player too (the secret is kept in `sessionStorage` for that room).
- **Peer-to-peer**: the host's browser runs the room; guests connect over WebRTC data channels with Google's and Cloudflare's public STUN servers. Signalling goes through our relay's `/signal/CODE` when online rooms are set up, and otherwise through **Trystero** over public Nostr relays (no server of ours at all; MIT, about 26 KB gzipped, loaded only when used). Trystero was chosen over swapping offer and answer codes by hand (two round trips per player and a long code each way) and PeerJS's public server (no terms, known to be unreliable); it was tried here between two pages over the internet and connected in seconds. When no direct connection can be made the guest is told plainly and pointed to an online room. No TURN relay for now: it needs a Cloudflare TURN key and a Worker route to mint credentials, and online rooms already cover players who can't connect directly.
- **Online rooms on Cloudflare's free plan**: SQLite-backed Durable Objects (the free plan requires them), the WebSocket Hibernation API, and `ping`/`pong` keep-alives answered without waking the room. A room's store keeps its metadata, the events since its last snapshot (one row each) and the snapshot's parts; the clock is saved at most every 15 seconds while running and at once on a pause or when the last player leaves. A room that wakes up after losing a few clock moves takes the frontier from the players' reports so it never stamps behind anyone. Snapshots are taken every ten minutes of play so a returning player catches up quickly. The Worker only accepts connections from the site's origin (`ALLOWED_ORIGINS`).
- **The free-plan budget, measured** (`npx tsx scripts/dev/netbudget.ts 3 3 4`: four players at 3× for three minutes, each doing something every 15 seconds): an hour costs about 2,200 requests (44,000 incoming messages at 20 to 1; 2.2 % of the daily 100,000), at most 450 GB-s of duration (awake the whole hour at 128 MB; 3.5 % of 13,000), about 1,200 rows written (1.2 % of 100,000) and almost no rows read. The free plan would carry about 28 such four-player hours a day across every room.
- **Deploying**: the Pages workflow gains a `relay` job that deploys the Worker with `cloudflare/wrangler-action@v4` when the repository has `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, and hands its `wss://…workers.dev` address (or the `RELAY_URL` variable) to the site's build as `VITE_RELAY_URL`. Without the secrets the job skips and the site builds with online rooms off ("Online rooms aren't set up yet"); peer-to-peer still works. Test builds use the local relay (`.env.test`).
- **In a shared city** menus and photo mode don't pause (the room's speed is everyone's; any player may change it for now, M31 decides who), the pause menu offers **Invite friends**, saves are copies (unsettled), and leaving keeps a copy to play alone. A peer-to-peer host leaving closes the room for everyone, as the room panel says.
- **Tests**: the room and sessions are tested headlessly (`relay/tests`: two players and a third joining halfway, a dropped link, a desync caught and resynced, a city kept with everyone gone, a background host, a game year through the local relay's sockets; the same year and the kept city were also run against the real Worker under `wrangler dev`), and through real pages (`e2e/m30-rooms.spec.ts` online and peer-to-peer, `e2e/m30-lobby.spec.ts` from the main menu). Several 3D pages at once on SwiftShader are slow (a joining page's first frames took two minutes), so those pages run at Low graphics in a smaller window.

### M31 Building together
- **Presence travels beside the city, not in it**: each player's cursor on the ground, the tool in hand, its ghost as an outline (`Shape`: polylines, circles, rectangles, from the command the tools last previewed) and their camera go to the room at most every 150 ms when something changed (the camera every 600 ms), and the room passes them on without ordering or keeping them. Drawn as a ring and outline in the player's colour with a name tag (`src/render/presence.ts`).
- **Pending commands**: a player's own command shows at once as a faint outline of what it will do until the room has ordered it and their game has applied it; a refusal comes back to them with the sim's reason.
- **Two players on the same spot**: the room's order decides; the one refused is told the sim's reason and, when another player's command touched the same ground in the last six seconds, "(Sam got there first)".
- **Look here**: Shift+G over the map pings the spot for everyone (a growing ring, a sound and a toast that flies the camera there). G alone already belonged to grid snap and scenario goals, and every free letter is a camera key. **Follow** in the room panel rides along with a player's camera until you move yours.
- **Roles are permissions per player, set by the host** (`src/sim/rules.ts`): bulldozing others' work, taxes/budget/loans, policies (and election promises), big projects, spending above a limit the host sets, and pausing or changing the speed. New players get them all: friends trust each other until the host says otherwise, and a host who wants a tighter room can untick them. The room turns away what the command alone shows (its type); the sim checks the rest the same way on every machine (whose work it is, what it costs), because only the sim knows. The rules travel to every game as an ordered event and in snapshots.
- **Who built what** (save v25, `SimState.builtBy`): the id of each road, civic building, stop or district a player creates in a shared city → that player. The inspector says "Built by Sam". Zoned buildings grow by themselves and have no builder.
- **Speed, pause and saving**: anyone with the speed permission (everyone by default) may pause or change the speed, and everyone is told who did ("Sam paused the city"). Menus, photo mode and a background tab never pause a shared city. Anyone may export a copy at any time. The room's own saves are the snapshots it settles every ten minutes of play and whenever someone joins; a peer-to-peer host's browser also saves each one as "Shared: <city>" in its saves, so the city outlives the session there.
- **Chat**: in the room panel; messages show as toasts while it's closed. The host can turn the chat off or mute one player; joins, leaves and returns are announced.
- **A paused city still takes commands and settles**: events stamped for the tick a game waits at apply at once rather than when time next moves (they arrive in order, so the result is the same). Before this, joining a paused room waited for ever for its snapshot. A room also stops waiting for a snapshot from a pacer that doesn't answer within eight seconds (a frozen tab, a dead connection not yet closed) and serves the stored one and the events since.
- **Elections, approval, scenarios and achievements** need nothing new: they're the sim's, so a shared city has one mayor's office and shared goals. Scenario wins are recorded in each player's browser.

### M32 Shared regions
- **A region orders nothing.** Each city is single player on its owner's machine, at its own speed; the region (`relay/region.ts`, the same class in the local relay, a Durable Object at `/region/CODE` and a host's browser) keeps each city's latest report (what it offers to sell and needs to buy, its workers looking for jobs, open jobs, shoppers, its deals with the others, a small picture), the region project's fund, and each city's latest save for visitors, and passes the news on. A city takes the news in as a `regionUpdate` command in its own sim, so its saves and replays stay its own.
- **The other players' cities take the simulated neighbours' places** (the region panel's towns), in the order they joined; places nobody has taken keep their simulated towns. A region holds four cities, so each sees at most three others, the number of neighbour places M23 has.
- **Deals between players**: a city buys up to what the other last offered (80 % of its spare power or water, 30 % of its garbage processing) and sells up to what the other last said it needs. The seller's city gets the deal as its own "their deal" line. Each side settles every game month on its own clock at one price between the two (`REGION.playerPrice`, between the simulated towns' buying and selling prices), so a deal comes to the same money in both cities. A seller that runs short delivers what it can (its own homes come first) and the buyer's next update lowers the offer. Offline cities: their last offers stand. Pausing or running at 3× gains nothing: each city pays and earns per its own month, against the other's last report.
- **Commuters and shoppers** between players come from each city's reported workers looking for work, open jobs and shoppers, along the same highway and rail links as M23's.
- **The region project is Sunfield Commons**, a commons of mirrors and meadow: the cities pay $600,000 between them (from their own treasuries, on the "The region's great work" ledger line), the city that gave most builds it (it appears with the power plants for that city only), and every city that gave gets its share of 1,600 MW of power, free, in proportion to what it gave, for as long as it stands.
- **Visiting**: each city keeps its latest save in the region (every five minutes and when it leaves); Visit opens it in a new tab, read-only (`?visit=CODE&city=N`; the toolbar is replaced by a banner and every command is refused).
- **Starting and joining** from the city's own Region panel (Start a region / a code and Join), or from the lobby, which opens the latest saved city (or a new one) with `newregion=` or `region=`. A saved city remembers its region (`citybloom.regionOf.<slot>`) and rejoins it when opened again. A city can be in a region or shared in a co-op room, not both.
- **Sewage isn't traded**: M23's deals are power, water and garbage (the brief lists sewage too); players' deals follow M23's.

### M33 Ready for friends
- **The soak runs headless** (`scripts/dev/soak.ts`): four players with the real session, sim and relay code over real sockets, without four 3D pages (which SwiftShader can't keep up with); the browser side is covered by the multiplayer e2e specs.
- **Fewer messages for the free plan**: progress once a second, the clock every half second (both well inside the three-second lead), presence at most four times a second. The worker paces a shared city at the room's speed between clock messages, so a slower clock doesn't make the city jerky; far behind, or with the room paused, it runs straight to the allowed tick.
- **Panels never wider than the window** (a phone held upright is 390 px; the side panels were 400): a change every player gets, not only shared cities.
- **Help where it's needed**: "Trouble connecting?" in the lobby and the room panel, plain messages for every network event, tips for a shared city, its host and a region, and the README's "When something goes wrong".

## Multiplayer review follow-ups
The owner's review of PRs #17–#21 before merging phase 4 (F1–F14).

- **F1 A removed player stays removed.** Rooms have no accounts, so nothing but the room code tells
  one visitor from another: a kick now locks the room behind the player (the host is told, and can
  unlock it to let someone new in), and the removed player's id stays on the room's list, so their old
  secret is turned away too ("The host removed you from this room"). Giving the room a new code was the
  other way; it would move an online room's city to another Durable Object and break every player's
  saved credentials, for no gain over a lock the host controls. Players already in the room still
  reconnect after a dropped link, locked or not.
- **F3 Codes and secrets from the cryptographic source.** `makeCode(kind)` and `makeSecret()` in
  `relay/protocol.ts` draw from `crypto.getRandomValues` (the browser, Node and a Worker all have it),
  with rejection sampling so no character is likelier than another; secrets are 128 bits in hex. Rooms
  and regions no longer take a `random` from their surroundings, so no transport can hand them
  `Math.random` again.
- **F7 Another player's command is checked field by field** (`src/sim/commandCheck.ts`). The room
  orders only a clean copy of a command whose every field has the right type and bounds (ground
  coordinates within the map and a margin round it, ids whole numbers, names short, enums from their
  data lists, brushes of at most 64 points): a malformed one threw in a handler, hung every player's
  worker (a zoning brush a million metres long) or quietly damaged the city (`setTax` with
  `wealth: 'length'`). Every sim checks again when the city is shared, so an old peer-to-peer host or
  an altered room can't get round it; single player's own commands aren't checked (the page makes
  them). The table of checks is keyed by command type, so a new command doesn't compile until it has
  one (`COMMAND_TYPES` in `commands.ts` likewise). The tests' disaster `size` and `heading` are
  dropped from players' commands (no tool sends them). **Page-only commands are refused from
  players**: cheats, the region's news and payments (`regionUpdate`, `contributeProject`: a city in a
  region isn't shared, so these only ever come from its own page), the map editor's, and
  `startScenario` (which would reset a shared city's options, neighbours and deals). **A command that
  throws anyway** counts as refused on every machine with the same fixed reason (never the engine's
  own wording, which differs between browsers), the city carries on, the issuer is told, and the
  worker posts the error to the page; the worker's loop and the headless driver catch and report what
  escapes, and a command or preview that throws still gets an answer.
- **F9 Leaving a room leaves a city of one's own.** The worker and the headless driver forget which
  player they were, the room's rules and the other players' undo histories; the player's own recent
  edits stay undoable as single player's (an undo still refuses anything someone else has changed
  since). A session that ends because the player was removed or the room went away does the same
  (before, the copy kept waiting for a room that would never move it on), and a new room hosted from
  the same page starts without the old one's rules.
- **F4 The lobby's choice lasts only while its screens are open.** Host (with no saved city) and
  Start a region (likewise) open the new-city screen set to share the city or bring it to a region;
  backing out of that screen or the friends screen now drops the choice, and New city from the main
  menu always founds a city of one's own. The new-city screen says what the city will be founded for
  ("It opens shared from this browser for your friends"), and the two choices exclude each other.
- **F5 A visit is never saved.** Looking round a neighbour's city is read-only, and now nothing of it
  reaches this browser's saves: no autosave, no Save, Quick save or Export in the pause menu, Quit
  leaves without saving ("You were only visiting: nothing is saved"), an update reloads without
  saving first, and a visit can't be shared in a room or a region (before, Continue could open the
  neighbour's city in place of one's own).
- **F2 A peer-to-peer room is found by its code and a key.** Trystero announced a room on the
  public Nostr relays under a topic made from our public app id and the six-character code, so anyone
  watching could try every code offline (about 29 bits) and join. Peer-to-peer rooms and regions now
  have a 12-character key from the same alphabet (about 59 bits; with the code public, a GPU would
  take months to find a live room, and rooms last hours). The key is part of Trystero's room name, so
  the topic can't be computed from the code, and it is Trystero's `password`, which encrypts the
  connection details. With our own relay's signalling the host answers only offers that carry the key.
  Invites are `A7KQ2M-BCDF-GHJK-MNPQ`, the same text in the link and in the box a friend types into
  (spaces, dashes and case don't matter); the room chip still shows the short code, and the room panel
  shows the whole code beside the link. A short peer-to-peer code alone is turned away with a plain
  message. Online rooms keep their six-character codes: our relay finds them, and a key wouldn't
  protect them more than the room's own rules do. Test builds can send Trystero through a Nostr relay
  on this computer (`VITE_TRYSTERO_RELAYS`, preferred when `citybloom.signal` is `trystero`), which
  `e2e/f2-trystero.spec.ts` uses to test the real join path.
- **F6 A city's region travels with the city.** The region a city stands in (its invite, its place,
  and whether this browser ran it) is kept in the city's save, in the save's meta beside the city
  rather than in the sim's state, so it needs no save version; the city's secret is kept in this
  browser by region and place. A city rejoins only the region its own save names, as itself, and only
  when this browser holds its secret; another city saved over the same slot carries no binding and
  joins nothing, an invited city joins as new unless it already stands there, and a copy opened in
  another browser never comes back as a duplicate. Leaving a region for good drops the binding and the
  secret.
- **F10 No dead ends when a room or region in a browser goes.** A peer-to-peer room or region lives
  in its host's page, so it shuts with it: leaving now tells every guest ("Ada closed the room: it ran
  in their browser. You keep a copy of the city to play on your own.") before the connections close,
  and nobody new gets in. A guest whose host vanished without a word (a closed tab) stops reconnecting
  after three tries in a row ("The host's game has closed, and the room with it…") instead of showing
  "Reconnecting…" for ever; online rooms keep trying, since their city waits on the server. A city in
  a peer-to-peer region does the same, keeping its neighbours' last offers, and forgets the region
  once its host has closed it; the host's own city, reopened, says its region closed with the page
  rather than looking for it. What to do when two browsers can't connect depends on the site: "Host
  online" is offered only once online rooms are set up, otherwise another network or another host.
- **F8 Within the free plan under abuse.** Every object is rate limited and writes in batches, and a
  daily row budget caps each one, so one person with a script can no longer use up the account's
  100,000 rows a day. Rooms write ordered events a batch to a row: at most 30 s while the city runs,
  2 s when it stands still, at once at 100 events or 256 KB. A pending timer keeps the Durable Object
  awake until then, and the room's record holds sequence numbers reserved 256 at a time, so events
  lost with an evicted object never have their numbers reused and anyone who saw them catches up
  from a snapshot. Commands have their own limit (8 a second, burst 40, now 10 and 50; over it they're refused with
  "Slow down a little", never dropped), as do speed, rules and admin (2 a second), and those write
  only when something changed. Regions take bursts of reports but write at a measured pace: offers,
  deals, contributions and new cities promptly through a per-city allowance (put together, never
  lost), the numbers and pictures every five minutes, a city's save for visitors at most every ten.
  Snapshots and saves are capped at 40 parts (8 MB) with one in flight per room or city; a city past
  that is told so in words when it tries to share ("This city is too big to share…"), and a region
  keeps its numbers and picture without a save for visitors. Past 5,000 rows a day (3,000 for a
  region) commands are refused until midnight UTC while chat and presence pass. Rooms and regions are
  forgotten 60 days after the last player leaves (an alarm online, a sweep in the local relay). A
  code nobody hosts stores nothing: tables are made on the first write, the object learns its code
  from its socket, room and region codes must start with a digit and signalling codes with a letter,
  and only a socket opened with `?create=1` may make a room or region (the local relay run from the
  command line keeps the same rules, so e2e tests catch a client that forgets). Signalling keeps
  nothing in storage (random peer ids). Left as accepted risks: creations aren't limited per IP (each
  probe still costs a request and a moment of an object), a running room left open overnight keeps
  its object awake (duration, not rows; on the free plan the failure is "unavailable until midnight
  UTC", not a bill), signalling guests have no maximum lifetime, and player records aren't pruned
  (each join costs rows, so the budget bounds them).
- **F13 Tests that test what they say.** The M29 spec compared the first game day of its three with
  itself (Node's runner keeps only 48 hourly checksums, and a missing one fell back to the page's
  own); its reference now steps an hour at a time into a map of every checksum, and every page hour
  must equal it. The cross-browser script's command kinds come from `COMMAND_TYPES`, the
  compiler-checked list beside `Command`, and its month 7 passes on a region's news and pays into its
  project, so all 40 kinds run in every browser (in a room both are refused as page-only, alike on
  every machine); `tests/lockstep/determinism.test.ts` checks the same in Node. A real v24 save, grown
  by the live site's own code (main at 6f049d3, `legacy-corpus.mjs 24 --presets river`), joins the
  corpus with `tests/legacy/v24.test.ts`: its street names stay as saved, nothing is anyone else's,
  and a shared copy keeps step with one played alone. The real Trystero join path (code and key,
  over a Nostr relay on this computer) is `e2e/f2-trystero.spec.ts` and a Node test in
  `relay/tests/review.test.ts`. The relay's wall-clock tests are a Vitest project of their own
  (`live`, one retry): `npm test` runs everything, the deploy only `--project unit`, so a slow runner
  can't hold back the site or switch its online rooms off. A separate workflow (`xbrowser.yml`, which
  never gates a deploy) runs the live tests and the cross-browser test in Chromium, WebKit and real
  Firefox, which the cloud VM can't download and which won't start on the Mac. The frozen-pacer test
  pushes the room's clock past its 8 s wait instead of waiting it out.
- **F12 An invite link asks, checks and says.** A friend opening an invite link for the first time
  picks the name and colour the others will see, on the boot screen and before anything connects
  (`src/ui/JoinPrompt.tsx`), instead of being handed a random one; it's kept like the lobby's, so they
  aren't asked again. The first-launch graphics check now runs in a room or a visit an invite opened
  straight into, not only on the main menu (a phone used to join on the default graphics). The boot
  screen says what it's waiting for: looking for the host's computer or connecting to the room,
  connecting to the host, loading the city, building the scene (fetching the city, for a visit). A
  join gives up after two minutes with a message rather than waiting for ever, and the building
  models download during the wait instead of after it. A visit that can't be fetched says why on the
  menu.
- **F11 Phones in a room.** In a room the top bar wraps onto more rows below about 52 rem (46 rem
  alone), that is a phone held upright and a tablet in a room: the city, its room (shrunk to a count
  of who's here) and its figures first, then the More menu, the date (month only), speed and the
  menu. The panels below are placed by the bar's measured height, however many rows a long city name
  takes. Pings work by touch: the room panel's "Point the others at a spot" closes the panel, the next
  tap on the map points the others there, and the tool before comes back; Shift+G still works with a
  keyboard, and the shared-city tip names both.
- **The minor items.** The pause menu in a shared city says "Menu" and "Back to the city", since the
  city keeps running, and Quit says what happens to the room (a host on this computer closes it for
  everyone; a guest leaves it to the others). Invite isn't offered in a region or a visit, a city in a
  region can't also be hosted, and a city opened both to host and into its region stays out of the
  region (the two at once would run the region's news outside the room's order). The full-room advice
  is true now: a room takes 8 players at a time (away players don't count) and removing one locks it;
  a region keeps a place for each of its 4 cities even while their mayors are away, so the advice is
  to start another (a way for a city to leave its region for good, freeing its place, is left for
  later). Player cities at the map's edge read "Sam's city · 240", not "Industrial town · 0k". Chat
  and toasts wrap a long word (a pasted link), and chat can be selected to copy. Following another
  player's camera stops at any move of one's own (wheel, keys, pinch, drag, a "Show me", a preset),
  not only a drag. City and region names from players are cleaned as players' names are (control,
  invisible and reordering characters, markup) and keep up to 40 characters (a region's was cut to
  20). The local relay listens on 127.0.0.1 unless `--host` says otherwise (test builds use
  127.0.0.1). The lobby, the room panel, the pause menu's "Host on this computer", "Start a region on
  this computer" and Troubleshooting say that connecting straight shows the players' internet (IP)
  addresses to each other; online rooms don't.
- **F14 Balance rerun.** `balance.ts 20` after these follow-ups matches the M29 log to the last digit
  (careful 67,373 residents and $1.84M at year 20, greedy and neglectful identical to `main`): M31's
  and M32's changes to `dispatch` and the region code only act in shared cities and regions, so no
  tuning was needed.
- **Messages over Trystero in order (the owner's second review).** Trystero 0.26 sends a message
  bigger than one frame (about 16 KB) as a transfer of its own, offered and accepted before its
  chunks go, so a small message sent after a big one can arrive first: two pages on this computer
  sent 50,000, 100, 30,000, 200 and 300 characters and received 100, 200, 300, 50,000 and 30,000. A
  room sends a joining player the city and then the events since; through Trystero the events
  overtook the city, the join waited for events that had already come and gone, and a friend joining
  a city that stood still sat on "Loading the city…" until the join gave up after two minutes (with
  the city running, the next clock's events finished the join, but events could still be applied
  out of order). Every message on a Trystero link now carries its number, and the other side hands
  them on in that order (`src/net/order.ts`, both directions, rooms and regions alike). A link whose
  messages can't be put back in order (not text, without a number, more than 4,096 messages or 16
  million characters waiting for an earlier one, or a gap nothing has filled for a minute) is given
  up like a dropped connection, and so is one with a message Trystero gave up sending (its send
  failed after 10 s of a full buffer or 2 minutes unanswered): the rest would wait behind it. Given
  up on either side, the guest reconnects: the host's side tells a guest it lets go (a `bye` on the
  hello action, once what it sent before has gone, or it closes the guest's connection if even that
  can't be sent), the room closing a guest's connection tells it too, and a guest leaves its
  Trystero room however its link ends, so the reconnect starts with a fresh one rather than waiting
  for a hello that already came (`tests/p2pLinks.test.ts`, with a stand-in for Trystero). A minute
  without progress is far longer than any one message takes: none is much over 200 KB (a city goes in
  parts of that size), and each one that lands moves the gap on. Our relay's
  sockets and data channels keep order themselves, so their messages aren't numbered. Tested in
  `tests/p2pOrder.test.ts`, and through two pages over Trystero and a Nostr relay on this computer: a
  friend now joins a city held still, builds, and the two run on together with the same hash.

## Phase 5 (SPEC-5.md)
- **Branch:** the cloud session's `claude/new-session-a0qpy4` stands in for `war`, made from `main` at 6883790 (phase 4, its review follow-ups and the war models, PR #22, merged).

### M34 Armed forces
- **War lives in its own optional state** (`SimState.war`, `options.rivals`, `RegionState.rules`, `Neighbour.rival`, `Civic.staff/powered`, `economy.funding.defence`): every key is absent in a peaceful city, so its saves, checksum and every part of its state are as before (a golden of the scripted town's part hashes recorded on `main` at 6883790, `tests/fixtures/war/peace-main.json`; only `version` moves to 27). The save version still bumps (v27, an identity migration) so an older build refuses a war save rather than dropping its war.
- **The defence department is war-only** (`DEPTS` entry `war: true`): `defaultEconomy` leaves it out and `fundingPct` reads a missing key as 100 %, so peaceful cities never carry it; setting it is refused with war off ("Defence funding is for a city with war on") and the budget hides its slider.
- **War randomness has its own dice**: `WarState.rng` seeded `${seed}:war`, and the rivals' characters from `${seed}:rivals`; no war code draws from the city's streams or adds one, so a peaceful city's dice are untouched.
- **The forces recruit first**: each military base takes the workers nearest it by road at the start of every matching round, before businesses look (a pass after matching left them unstaffed in a town with full employment, which is the usual case); businesses then compete for the rest, so a big military costs the civilian economy workers. Military posts count as employment for the homes they come from.
- **The forces take at most a quarter of the city's workers** (`WAR.enlistShare` 0.25). Without a cap, recruiting first meant 820 military posts in a 300-person town took every worker: shops closed and the town emptied (the M34 e2e caught it). Under the cap the HQ is staffed first, then the bases with units in training (oldest order first), each in full while the quarter lasts, then the idle ones in build order. Sharing the cap evenly was tried first: a 1,500-person town then had every base at 23 %, under the 25 % training needs, and nothing trained. As a queue, the same town trains one of every kind within 11 months and keeps its population. The inspector says when the cap is what holds a base back. The airfield and naval yard unlock at 10,000 residents, where the cap rarely binds.
- **Power for military buildings** is served in the same network order as everything else (merged into the queue by component, distance and id), so a shortage hits whoever is furthest from the plants; with no military the queue is exactly as before.
- **Training runs on a war clock** that, in a city of its own, is its game hours (a shared region's fair clock caps it in M39); rate = staff × power × defence funding (capped at 125 %), none below 25 % staff, a quarter faster for vehicles with an arms factory working. One unit at a time per base, oldest order first. Calling training off refunds the money for the hours not yet done (materials stay spent: they were used).
- **Unit numbers** (src/data/war.ts): infantry $1,500, 12 h; light tank $8,000, 48 h; artillery $9,000, 48 h; transport $3,000, 24 h; fighter $18,000, 72 h; helicopter $12,000, 48 h; drone $2,500, 12 h; patrol boat $14,000, 72 h; each with goods, ore and oil, extra power while training, and monthly upkeep ($30–$400). A game month is a day and a night (24 h; 3 minutes at 1×), so infantry train in about 90 s and a fighter in 9 minutes at 1×. Heavy tanks, repair trucks, bombers, gunboats, submarines and landing craft wait for research (M37). Battle stats (hp, attack, range, speed, armour, siege) are set now for M35 and will be tuned there.
- **Building numbers**: HQ $45k ($900/month, 60 staff, unique, at 2,000 residents; the others need it, except shelters), barracks $18k, shelter $4k, bunker $6k (2,000); vehicle depot $32k, radar $20k, anti-air $12k, coastal gun $14k, arms factory $40k (5,000); proving ground $35k, airfield $120k ($2,000/month), naval yard $90k (10,000). Each base keeps 8–12 units. Sites are the prompts' (PROMPTS-WAR.md).
- **Materials**: the stores (goods, ore, oil, munitions; 200/150/150/100, +400 each per arms factory) fill an hour at a time only once the city has a military building: free from arms factories (90 goods, 40 munitions a day at full staff), from industry at $12 a good (0.05 goods per filled industrial job a day) and from mines and wells (half their output, at their export price, so the net is the sale lost). Short materials are bought at $30 goods, $36 ore, $55 oil, $45 munitions. So a city with industry and a mine raises an army cheaper; one without pays the region.
- **War bonds**: $40k at 4 % over 5 years (2,000 residents), $120k at 4.5 % over 8 (5,000), $300k at 5 % over 10 (20,000); three at most. Cheaper and bigger than the bank, but while owed they cost city-wide approval: 0.2 points per $1 owed per resident, at most 8 points (a $120k bond in a 10,000 town: 2.4 points). Not blocked by a lost election's council (it's the residents' money, lent willingly); they need the `money` permission in a shared city.
- **Readiness** heads for staff × power × defence funding (capped at 1), at most 50 % without a working HQ, halved while the treasury is negative, plus up to 10 points from a proving ground's drills; it moves a tenth a day.
- **Approval**: noise from depots (0.5, 100 m), ranges (0.55, 140 m), the arms factory (0.45, 70 m), barracks (0.42, 70 m), the coastal gun and the naval yard, and an airfield's runway like the airport's; feeling safe near shelters (+0.03 within 140 m), the HQ (+0.02, 220 m) and defences (+0.008–0.012), liked 0.7× by low-wealth homes, 1.25× by the wealthy. Small effects, so a military town is a choice, not a penalty.
- **Rival neighbours** (the new-city option): every computer neighbour gets a character, different ones while they last (aggressive 2.4 forces and 0.8 defences per 1,000 residents; cautious 1/1.8; mercantile 0.8/1; honourable 1.4/1.2; treacherous 1.8/0.8), starting at 50–80 % of that and arming 6 % (±25 %) of the gap a month. Their aggression, pact-keeping and trading numbers are set now for M35–M38. The option is never remembered: each new city starts peaceful unless asked.
- **A region's war rules**: the region's creator is its host (slot 1) and alone sets war on/off and the largest scale (skirmishes only, up to war, total war allowed); a new region's creator can choose them on the new-city screen, and change them in the Region panel. Turned off again, cities keep what they built and trained (they can't fight; M35+). PROTOCOL_VERSION is 2: an older build in a room or region is told to reload rather than miss war commands or rules.
- **The war room's research tab** says research needs a weapons lab "your engineers haven't designed yet" and lists what it will unlock: M37 brings the lab and the tree.
- **The Military toolbar button** widens the toolbar by one button (about 3.1 rem), so in a war city the bars fold that much sooner (`barsClassWith`); the peaceful city's layout is unchanged.
- **The war models have a file of their own** (`war-models-<hash>.bin`, 0.9 MB raw), fetched once when a city with war on opens and kept out of the service worker's offline copy, so the menu, a peaceful city and the main models file (byte-identical, same hash) are untouched; until it arrives (or if it fails) the generated looks stand in. The nine buildings later milestones bring and the four superweapon and bomb units are checked and packed now, on their prompts' sites and sizes.
- **The README's allowances are by name, war models only**: the facing check's three false alarms (airfield, bunker, enrichment), `light` (the last role, so the main file's role numbers don't move), parts below ground at the naval yard, coastal gun and spy agency (recorded as pits the lot base leaves open), the whale's mouth; open parts wound inside out are turned round the smaller side. The ground over a pit stays at the site's level for now: cutting it is left for the milestone that uses the dock.
- **Every war building and unit has a generated look** in the toy style (`militaryModels.ts`, `unitModels.ts`), with the same roles, moving parts and pivots as the unit spec, so a missing or failing model never shows a white box; hand-made units win whenever the war file has one.
- **Units on screen are a picture of the roster, not simulated movement** (M34): where each unit stands, drills, patrols or flies is a pure function of the display clock and its id (`unitPoses.ts`), so nothing about it touches the sim, saves or lockstep. M35's battles bring units that move in the sim. One instanced mesh per kind and level; beyond far range a dot in the owner's colour. The quality decides reach, moving parts, shadows and how many drill, patrol and fly per base (Low: 110/700 m, still parts, no shadows, 2/1/1).

### M35 Into battle
- **A battle is its own simulation, on a frozen picture of the defending city** (`src/sim/battle`): roads as a graph with points every 12 m, the structures near what matters (at most 4,000, military and targets first) with their strength and guns, a 32 m terrain grid over the map, the ways in, and the defenders' units. It steps half a game second at a time, two steps a city tick, so a skirmish takes a few game hours (a minute or so of real time at 1×); the city's speed buttons are the battle's.
- **Where it runs**: a raid on the city is hosted in the city's own sim (`war.battle`, its input and the steps played, re-run after a load), and every event reaches the city through one handler, `applyWarDamage`; a battle fought elsewhere (a replay, the view of a neighbour's town, later an absent defender's) arrives as the page-only `battleResolve` command, and an expedition's result as `battleReport`. So each city stays the authority over itself, and a save made mid-battle plays on exactly as one never saved (tested).
- **Damage goes through the disasters' machinery**: homes and shops under 60 % of their strength catch fire (`ignite`, the fire engines come), knocked down they're rubble (no ambulance: toys, not casualties) that clears and regrows; city buildings close for repairs (48 h) or are wrecked (96 h) and `disastersHour` repairs them and books the cost; roads crater for 12 h. Nothing is removed, so every loss mends itself. A skirmish knocks down 12 buildings and wrecks 3 city buildings at most (`SKIRMISH` caps).
- **Units**: hit chance 0.65–0.9 by what fires, times 0.7 + 0.3 × readiness; damage = attack × (1 − armour) × (1 − cover), cover 0.4 for infantry and 0.2 for vehicles beside a building between them and the shooter; damage to buildings is attack × siege, a heavy miss (siege ≥ 1) lands near and harms what it hits, 15 % of heavy shots crater a road. Defences fire strength × 8 every 3 s at what they defend against, manned by staff × power. Units pulling out don't stop to shoot back. Cautious forces pull back at 30 % losses, bold ones at 60 %.
- **Raids by computer neighbours** come with an hour's warning and three more per working radar (six at most); residents within 600 m of what they're after go to the shelters (as many as there are places); the share left out costs up to 4 points of approval for three days. A city is left alone under 3,000 residents or 12 months; a neighbour raids at most every 6 months, and any neighbour every 2; the chance an hour is aggression × its forces ÷ the city's strength (at most ×2) ÷ 150, doubled when hostile, quartered when friendly. Neighbours decide to raid on their own (`RAIDS.decide`, switched on once the battle view, war room and e2e were done). **A neighbour the city raided may answer within 3 months, four times as likely, even while the city is under the bar**: protection is for cities that haven't started anything. One notice (`raidsOpen`) says when the city passes the bar, and the war room's Map tab says whether raids may come and who may answer. Warnings and arrivals are checked every tick (an hourly check made the countdown up to an hour late).
- **Computer neighbours' towns are grown, not drawn**: the balance mayor moved into the sim (`src/sim/ai/mayor.ts`, with `DMath.hypot`; `balance`, the scenarios and the legacy saves came out identical), and grows each neighbour's town from its own seed on a map for its kind (industry in the highlands, resorts on the coast, suburbs by a river), careful, on Easy, to its population or **8,000 residents**, whichever is less: about 15–20 s on this VM (12,000 took 22 s, the coast's first seed never grew, so a town that hasn't reached 1,000 in a year moves to a sister seed, then a river map). Sandbox would be faster but its towns are towers from day one and the careful mayor never zones its first district there. Then the town builds its military by the highway (HQ, barracks, depot, 4–8 bunkers by character, anti-air, coastal guns on a coast, an airfield for aggressive and honourable neighbours); the neighbour's forces man it as units at its bases and its defence points man its guns. The page grows a town once, in a worker, and keeps it in IndexedDB (database v3); test builds grow 1,500.
- **Expeditions**: a force of up to 24 units leaves from a working HQ by road (land units, with air escorts), rail (land), sea (boats, with air escorts) or air (aircraft only), takes 6, 4, 10 or 1.5 game hours (north and south neighbours 1.2× further; infantry without trucks 1.4× slower, with a truck per four squads 0.8×), and strikes military buildings, or industry or power within 600 m of the town's way in (the city hall needs a declared war, M36). The page fights the battle when it arrives and hands the result back; knocked-out units are gone, the rest come home with their scars and mend 5 % an hour at a staffed, powered base; the neighbour's forces and defences drop by what it lost and it likes the city 20 points less. Shared cities can't send forces until war among friends (M39).
- **Watching a battle in a neighbour's town** opens that town read-only in the page (`?battle=`), after saving the city: its sim plays the battle again from the kept input, so its fires, rubble and repairs show as any city's; "Back to my city" reopens the save.
- **Battles between friends are fought by the attacker's page in the region's latest save of the defender's city** and passed through the region room (protocol 3), which keeps them for the defender until they say they've seen them (eight at most per city, stored as rows like saves). The defender's own sim then runs the same battle on that layout, instant if they were away, watched if they're playing. A city that changed since its save takes what still lands on what's there; the alternative (fighting only while both play) would make a friend who's offline untouchable, which the spec rules out.
- **The save a city sends as its player leaves is kept whatever the save pace** (once a connection; `last` on the `save` message), and quitting to the menu now leaves the region properly first (keeping the city's place), so a raid while away is fought in the city as it was left, not as it was up to ten minutes earlier. A tab simply closed still leaves the last kept save.
- **Replays are kept per browser**: each side keeps the battle's input and the town it was fought in (`replay:def-<id>` for a raid on the city: a copy of the city just before it, about the size of a save), so "Watch" works offline and nothing more is stored in the region.
- **The region map** shows road and air times to every neighbour, rail with a rail link and the sea lane once the city has boats; labels are centred with a halo so lines don't cut through them.
- **Watching a battle elsewhere**, the viewer bar takes the visit banner's place at the bottom of the screen (two bars said the same, and the top one covered the battle bar).
- **An adversarial review of M35** (five reviewers on determinism, safety for friends, save/load, gameplay and the page; each finding checked by a skeptic: 39 confirmed, 5 refuted) led to these calls:
  - **A battle plays the same however it's run**: its checks no longer depend on when the caller drains its events (Battle.run, the tick loop and a re-run after a load had diverged once anything happened). `BATTLE_VERSION` 2, so battles kept from before are refused, not misplayed.
  - **A battle from outside the city is checked, then brought home** (`checkBattleInput`, `adoptBattle`): its course is kept as the attacker saw it (both cities see the same battle), but only structures that match the city's own picture (place, kind, guns, no weaker) and its own units at home (kind, base, no weaker) answer to its ids; anything else it names takes no damage. Rebuilding the picture from the defender's city instead would make the two sides disagree about the battle. The caps are the city's own (12 buildings, 3 city buildings, 12 craters), and each battle is taken once (`WarState.taken`, the last 32 ids, in the save), so a lost acknowledgement can't apply a raid twice.
  - **A city never stops for a battle**: a hosted battle that can't be played ends (`withdrew`); one that can't be read is refused before anything changes.
  - **Forces never stay away**: a force arriving while its city is shared turns back (only a page can report a battle fought away, and a shared city has several); one that hears nothing of its battle for 72 game hours comes home (long enough for a slow phone to grow a town at full speed); one at its target can be called back.
  - **Between friends, nothing is lost or doubled**: the attacker keeps each battle as not yet sent until the region answers `battleKept`, and sends it again at each welcome; the defender saves its city before acknowledging (`battleSeen`); the region allows a city a battle every five minutes after the first three (rows within the free plan); the leaving save is kept once a connection even under the same name; a friend's force on its way is announced (`forceOut` → `incoming`, with the siren) and residents shelter when it arrives.
  - **The name on a friend's raid is the region's name for the sending city**, not what its battle says.
  - **The war room can send forces to friends' cities** where the region allows war, and its map shows them.
  - **Replays are kept per city, the newest 24**; a replay's own copy of a town goes with it, computer neighbours' towns stay for their next battle. Towns and battles live in their own database (`citybloom-war`), so the saves' database stays at version 2 and a tab of another build never fails to save.
  - **Smaller fixes**: units away don't defend, mend or count in the city's strength; industry and power raids strike only near the border, and count residents only there; raid moods read the newest raid on the city; travel to the half hour; expedition arrivals on the minute; undo can't revive a unit lost in battle; watching a battle the browser doesn't keep returns to the city instead of founding a new one over it.
- **Shortcuts after ticking a box**: the game's keyboard shortcuts were ignored while any input had focus, so after ticking a checkbox (war on in the Region panel) Shift+N and Shift+M did nothing until the player clicked elsewhere (the two-player e2e found it). Now only typing holds them back (text fields, text areas, selects, editable text, sliders); a ticked box or radio keeps just Space and Enter (`typingIn`, src/client/keys.ts). Focused buttons behave as before.
- **A socket on a busy page**: a city that has just opened can hold the page for a minute on a slow device (the e2e's SwiftShader pages); the socket's 8-second wait then ran after its own open event had queued, and closed a socket that had opened. Now a socket found open when the wait ends is taken, and a wait that ran late (the page was held, not the network) waits once more (`webSocketLink`; tests/wsLink.test.ts). A friend coming back to their city rejoins its region as soon as the page is free.

### M36 Diplomacy and the stakes of war
- **No city hall building: the military HQ is the seat of power.** Citybloom never had a city hall, and a war-only one would be a building players simply wouldn't build to stay unconquerable. Every rival town's mayor builds an HQ, a city needs one to send forces and to keep readiness above half, so "hold the city hall" is "hold the HQ": knocked down in a total war, it starts a 48-hour hold. A city without an HQ can't be held, but can still be beaten into capitulating by the score.
- **Diplomacy lives in `WarState.diplomacy`**, made at a war city's first month close (its computer neighbours' daily dice must carry on from day to day, or a neighbour whose first roll said no would never move) or by an earlier declaration, proposal or stance: peace is unchanged, and it has dice of its own (`<seed>:diplomacy`) so the war's raids draw the same numbers as before.
- **Scales**: skirmishes stay as M35 (no declaration, nothing changes hands, no score). A war is declared with a reason (80 characters at most) and opens after 12 game hours; it lets forces strike the seat of power and keeps a score. Total war adds conquest. The region's rules set the largest; a city founded with rivals allows total war.
- **The score** (−100 to 100, from the city's side): a battle won 8–15 by how decisive it was (an attacker's objectives down, a defender's attackers knocked out), a point per $25,000 of buildings lost on the other side (a building in a neighbour's town counts $40,000; ours at what it held: $2,000 a resident or worker, city buildings at their price), a point an hour holding the other's seat, a point a day for each ally fighting at the city's side. At −60 a side capitulates: no more battles, and the winner's terms stand without its consent (the computer imposes peace, tribute of 15 % of the city's taxes for 36 months, and an occupied district or a demilitarised zone by character; the city has 7 days to set its own, then peace with three months of the loser's taxes stands). A held seat is settled by the hold, not the score (holds would otherwise turn into capitulations halfway).
- **A game month is a game day** (the compressed calendar): tribute "for years" is counted in months; tribute starts at the next month's start, so each month's books show the full amount; proposals lapse after 48 game hours; the cooldown between wars with the same neighbour is three months.
- **Occupied districts pay a fixed amount**: the district's taxes when it was occupied, a month, until returned or bought back for 24 of them (unpainting the district or knocking it down can't dodge it). A computer neighbour's "district" is one of three quarters, worth 15 % of its taxes.
- **Computer neighbours weigh terms** by character (`DIPLOMATS`: peace, money, pacts, pride, trade, allies), the war score, their feelings and the city's reputation, with a little chance; they answer two game hours after a proposal: sign, counter (more money from the city, less from them, without the term they like least, or with tribute added) or refuse. They propose themselves once a day: peace with reparations when losing, peace for tribute when winning, a ceasefire, non-aggression (honourable and cautious ones that like the city), trade again (mercantile ones under embargo), buying back an occupied quarter. Aggressive and treacherous ones declare war on a city past the newcomer bar that they outgun 1.5× and dislike; treacherous ones may break a pact to do it.
- **Allies**: computer neighbours pair up from their own dice (`<seed>:allies`; v29 gives older war saves the same alliances). Declaring war on one brings in its allies true to their word (keeps pacts ≥ 0.8); breaking a pact with one costs the city 30 reputation, makes every ally like it 40 points less and end its pacts with the city, and brings in allies that keep pacts at all (≥ 0.5). The city's own allies (and defensive partners against an aggressor) fight at its side abstractly: a point a day each and the enemy's forces worn 3 % a day.
- **Breaking a pact is asked first**: a declaration, a force sent, or ending a pact that binds (ceasefire, non-aggression, an embargo, tribute the city pays, a demilitarised zone on its side, an alliance whose ally is fighting beside it) is refused with `info.breaks` until the page asks and sends it again with `breakPact`.
- **Vassals**: a fallen city pays its overlord a fifth of its taxes each month, can't go to war or send forces except to rise, and may rise (a total war) once its strength is 1.2× its overlord's forces and defences. The page offers playing on as a vassal or starting again (the save stays loadable); the sim simply plays on, so a city whose player starts again is as it fell. A conquered computer neighbour pays a fifth of its taxes, keeps 40 % of its forces and rebuilds them only that far, raids no more, and rises when its forces reach 1.2× the city's strength (a rising takes an army: its walls regrow, and counting them let a vassal rise within days of falling).
- **Declarations and treaties between friends come with M39**, with live battles: a war between two players' cities needs both sims to agree on it, which is M39's lockstep work. M36 brings the fairness limits for friends' raids (which M35 already allows) through the region room.
- **An adversarial review of M36** (five reviewers on determinism, the rules, fairness between friends, the page and regressions; each finding checked by a skeptic: 32 confirmed, many twice over, 2 refuted) led to these calls on the rules:
  - **A friend's city taking a computer neighbour's place ends whatever the city had with that town** (`forgetNeighbour`): its war, pacts, proposals and vassalage, and it's no one's ally (they could otherwise never end, and a capitulation to a player threw).
  - **A battle with nothing to strike, or with no contact, isn't scored**, and a raid aims at the city's military when what it wants isn't there (a city with no HQ "won" every seat raid and made a stronger enemy capitulate).
  - **A ceasefire freezes a hold on a seat of power** (signing one could otherwise guarantee a conquest).
  - **An ally keeps its word to both sides**: a neighbour with a pact with the city doesn't join a war on its ally's side.
  - **Conquest ends the fallen side's claims on the winner** (tribute owed to it, districts it held, a demilitarised zone it imposed, an embargo), and **a city that falls leaves all its wars** under its overlord's peace; peace with an overlord the city stays a vassal of ends its allies' wars too.
  - **A computer vassal stays a vassal through its rising** until the rising wins (a hold, the city's capitulation, or a treaty with independence); a beaten rising leaves it a vassal; neither side pays or takes dues while a rising is on.
  - **A neutral city that is attacked is neutral no more**, and may answer at once.
- **The same review on fairness between friends: the region room decides whether a friend's raid stands.** Each city's sim refusing raids by its own view (neutral, new) let the two cities disagree (the attacker's sim had taken a battle the defender's refused, or one the room had already counted), so:
  - **The attacker's sim takes a battle's result only once the room has kept it**: the page fights it, posts it and waits; a refusal forgets it and the force comes home, so a turned-away raid changes neither city. No answer (the room's burst limits, a dropped connection) means asking again in 20 s; the room acknowledges a battle it already holds or has delivered (the last 24 ids a city has seen) without counting it again.
  - **The room's clock and the cities' reports decide**: a neutral city, a newcomer (unless it raided the sender within a real day: it may be answered), and a city raided three times this UTC day are refused. The page shows the same verdict per friend before a force leaves, from the room's view, so the sim's refusal and the room's agree.
  - **Away is the attacker's to declare, the room's to check**: a battle fought as against a player who was here, arriving after the player left, is refused with `again` and fought again at half; the room never halves a battle the attacker fought at full.
  - **A battle from a city the defender's sim doesn't know is refused** (a stale or forged slot).
- **A second review, of those fixes** (three reviewers, each finding checked by a skeptic: 11 confirmed, 2 refuted, and four earlier findings only partly fixed) led to these calls:
  - **A force is pinned while the region decides on its battle** (`battleSettling`, page only): it can't be called back, and waits up to 30 game days for the answer rather than 72 hours (a force called back while its page fought, or one that gave up waiting, had its battle kept and taken by the friend with nothing applied at home). A refusal frees it; a kept battle is reported; a force that gave up after 30 days loses its battle (if the room had kept it, only the friend takes it: a last gap, needing the room out of reach for that long).
  - **The room answers every battle**: war off, a city that has left, the region's day spent (refused); its pace (refused with `later`: the page asks again then, the force still pinned). It **refuses rather than evicts** when eight battles wait for an absent player, so every battle kept is one its target takes; in a **peer-to-peer region** (which ends with its host) it refuses raids on a player who isn't there (`absent`, shown to the page before a force leaves); **a neutral city raids no one**.
  - **Battles are known by sender and id** in the room (`pending`, `seen`), on the defender's page and in its sim (`taken`), so two cities whose battle ids match never shadow each other.
  - **Contact is any unit hurt on either side, or anything hit** (a raid beaten off by wounds alone scores, and breaks a hold); an expedition that pulls out without touching anything isn't scored either.
  - **A rising vassal offers its freedom or nothing** (peace with independence), and **rises again only after the cooldown** when a rising ends in a peace that leaves it a vassal; **a war a fall has just ended does nothing more** in the same hour.
  - **The page**: a rising's scale is total whatever was picked before the fall; editing the declare form drops a question about what it said before; the builder stops at eight terms.
  - **A third look** found four more, fixed: the room answers a battle it already holds as kept before anything else (war turned off since must not turn away a battle its target will take); a city in no region at all (its binding forgotten) frees a pinned force at once rather than after 30 days; a pin the sim refuses keeps the battle unless the force really stopped fighting (a bankrupt city re-fought it endlessly); a battle whose word came late is never cleaned up as unanswered.
- **The same review on the page:** a command's answer (a refusal, or the question before breaking a pact) shows beside the button that sent it and scrolls into view, as does the terms builder; the builder opens afresh each time, says when terms are imposed, shows both sides' taxes, names a term out of bounds with its limits (`termProblem`, also the sim's refusal), and offers only districts that fit (free to occupy, occupied to hand back). "Send it anyway" sends the force it warned about, and the warning goes once the form changes. A vassal's war on its overlord reads as a rising, total by default. Diplomacy notices carry the sim's tone (a hold is good news for the side holding) and their words in the key, so ours and theirs never merge. A base in a demilitarised zone says it stands down and takes no training orders. The fallen city's card is answered once per browser (localStorage) and never shown to a visitor or in the battle viewer.


### M37 Weapon development and intelligence
_The plan is `docs/plans/M37-design.md`; these are the calls made while building it._
- **Research numbers** are the plan's: 4 points a war hour per lab (staff × power × funding up to 1.25), ×1.5 with a research park, ×1.75 with the launch complex too, three labs at most, a queue of four, a tier's money paid when it reaches the head; tier 4 only while a research park is in service. One lab and no park does tier 1 in about 3 game days; three labs and a park the whole tree in about 118. M38 tunes them.
- **Prototypes are tried before they're trained**: every unit a tier unlocks waits for a trial at a proving ground (half its money, max(12, hours/2) war hours; superweapons 10 % and 72 h; sea trials need a naval yard). A trial called off gives back the share not yet run. Proving grounds with a trial and labs with work are staffed after training bases, before the rest (an idle lab or ground took workers a training base needed).
- **Repair trucks are a Repair crews prototype** (M34 had them in the depot's list doing nothing): a city that trained some before keeps them, and they mend only once the city has the research.
- **Research's training speed counts by what's trained** (vehicles, aircraft, drones, boats); infantry and superweapons keep their pace (a superweapon's build is its own long race).
- **Each factor is read in one place and is exactly 1 (or 0 for added ones) without research**, so peace and M34–M36 war cities play as before (the M36 war golden checks): training, an airfield's places, the stores, the radars' warning, the way out (to the half hour), mending (land ×2; each repair truck at home +0.5 for every unit, ×3 at most), war-damage repair hours (25 % sooner), readiness away (+0.1, 1 at most), and the spin-offs (constructions ×1.3 rounded down, fire spread ×0.6, putting out ×1.3, planes' noise reach ×0.75, sea trade ×1.15, licence fees ×1.15).
- **A repair truck in a force mends the survivors 0.1 on the way home**, once, when it gets back (with Repair crews).
- **Superweapons in forces** follow the plan: one a force, their own route (the robot by road and the fortress by air, each twice as long; the whale by sea to a coast), never lost (knocked out, wound down to 0.05 and towed home), and a cooldown of 240 war hours from coming home after a battle (480 when knocked out); a force called back or turned away spends none. Only a force with a superweapon keeps the `fought` mark, so older forces' state is as it was. **A superweapon counts in the city's strength** (the computer's raid odds and declarations weigh it) though it never defends at home: a deterrent is what it is.
- **By sea only to a coast**: a computer neighbour's resort, or a friend whose report says so (`PlayerNeighbour.coast`, filled from step 9's report); M35 let boats sail to any town.
- **Battles, version 3** (step 5, built by a helper and reviewed here): a battle that uses nothing new is still stamped version 2, so kept battles and the M36 golden replay unchanged (stamping every battle 3 moved the stored home battle). Bombs dropped by aircraft can be intercepted at any distance (bombers reach only 60 m, and the defence tier promises "shells and bombs"); "fired from 150 m" is measured to the building's footprint, as reach is; a battery cools down after every attempt. The robot leaves the road within 500 m of its objective and walks right up to it, firing as it goes, so its 16 m stamp reaches; the city's extra dome pool (a friend's stale picture) covers each structure once for its whole strength, and a structure it can't cover pops it. Computer neighbours' tech enters through `rivalMods()` (`src/sim/ai/tech.ts`), empty until step 8.
- **Superweapon buildings** (step 7): their state appears when the first is finished (`WarState.supers`). The dome charges an hour for each war hour it works (staff ≥ 0.25, power ≥ 0.5) up to 240, stops in a blackout (a full dome holds 4 hours, then falls), rises over a battle at home when full and in the right mode (`all`, or `super` for a battle bringing a superweapon; computer raids bring none), and is empty after it whatever was left. The blackout tower charges at a computer neighbour for an hour, then darkens it for 12 (no raids from it; its posts manned at 0.3 in battles there; −15 relation through the diplomacy log), and recharges 240 hours from use; a friend's city waits for step 9. The express gate sends a land or air force in an hour (and home an hour after its battle) and charges 120 hours from departure. Built while allowed, each stands idle where the region's rules turn superweapons off. **A superweapon strike** costs the neighbour 40 relation and its allies 10.
- **Superweapon buildings are staffed with working labs** (after the HQ and training bases, before idle bases): always at work, charging or ready, they shouldn't starve behind an idle barracks.
- **Intelligence against computer neighbours** (step 8, `src/sim/systems/intel.ts`) follows the plan's odds (`spyOdds`, whole numbers per thousand, a mission's dice its own `<seed>:spy:<id>`) and numbers, every time on the war clock: a mission is out for half its hours, resolves there, and is home after the other half. Six "months" of a sabotaged depot are six game days (a month is a day); a computer spy that steals brings its next tech step six days sooner. A theft banks a quarter of the next tier's points, never the whole tier, and the tier is still paid for when it starts. A computer neighbour's spy sabotages at war, steals when the city is further on than its tech, and otherwise looks round; the city hears of a quiet look or theft only with counter-intelligence of 400 or more. **The spy agency is staffed with working labs** (counter-intelligence is always at work). **The agency's ramp pit isn't cut into the terrain**: the ground stays at the site's level, as M34 left it (the plan's fallback), because a terrain edit under a building would fight the held-ground rules for a cosmetic ramp.
- **Computer neighbours' tech** (0–4) moves on at month close only once the city researches (dice `<seed>:tech:<month>`, at most a step per 12 game days): their battle mods from tier 1 (Jet engines, Hull design) and tier 3 (Composite armour, Swarm control, Submarines), heavy tanks and bombers in aggressive, honourable and treacherous raids from tech 2 (`RIVAL_MIX_TECH`), hardened buildings in their towns from tech 3; 50 counter-intelligence per step.
- **An adversarial review of M37's sim** (five reviewers on determinism, research, battles, superweapons and intelligence; each finding checked by a skeptic: 13 confirmed, three of them the same, 4 refuted) led to these calls:
  - **A friend's battle is held to the defender's own research**: where its picture of the defenders' battle mods is weaker than the city's (a save from before the research, or mods left out), those defenders fight as strangers, so their losses never reach the city (as weaker structures already did).
  - **A base keeping a superweapon can't be bulldozed** (at home, away or in training): stand it down or call the order off first. Bulldozing and undoing could otherwise skip a cooldown or make a second one.
  - **An arms factory speeds vehicles, not the robot**; **a superweapon building still going up has no posts** in the war room's staff count.
  - **A theft never lowers a tier's points**, and one that adds nothing isn't used up.
  - **Sabotage is checked again as the agent lands** (a pact signed, neutrality, a ceasefire or a conquest since it left stands it down), **a computer saboteur landing after peace only looks round**, **binding pacts** (not embargoes or tribute) halve a computer neighbour's spying, and **a ceasefire holds the score** for spies too.
  - The robot's way off the road (stranded at water within 500 m; snapping back on a new objective) went to the superweapon balance work in the battle core.
- **Between friends, the region room decides spies and blackouts** (step 9, protocol 5; the sims' side is `src/sim/systems/regionOps.ts`, the room's `RegionRoom.op`, the page's `src/client/ops.ts`), as it decides raids (M36). These calls were made building it:
  - **Operations travel as their own messages** (`op`, `opKept`/`opRefused`, `opOn`, `opSeen`) with their own pending list (8 per city) in the region's record, so a spy never crowds out a battle and needs no storage row of its own; each is known by an id made like a battle's (`op-<seed hash>-<mission>`, the tower's `bo-…`).
  - **The room remembers the verdict of each sender's last 24 operations in its record**, so an operation sent again (or after the object restarts) gets the same answer, and the same id for another operation is refused; every new id costs one of the target's four spies a day, quiet failures included.
  - **A quiet failure isn't kept for its target**: nothing happens there, and the sender's verdict is remembered anyway.
  - **A strike the target knows of lets it answer a newcomer**: a spy caught, a sabotage that worked and a blackout set the target's `raidedBy` (the plan named the caught spy; the other two are strikes as plain as a raid).
  - **A blackout always lands once the region keeps it** (no spy roll); it counts as the target's superweapon and one of its three raids for the day, as a superweapon's battle does.
  - **A battle flagged as bringing a superweapon is refused when its target's player isn't here, with no half-strength fight again**, and a defender's sim takes nothing from a friend's battle that brings one unflagged ("That battle brought a superweapon the region didn’t count").
  - **The sender's agent waits at the friend's city for the verdict** (`arrived`), pinned once the page has put it to the region: 72 war hours unpinned, 30 game days pinned (as M36's forces), then it comes home with nothing and no refund (the region may have kept it). A refusal sends it home (the second half of its way) with the mission refunded in full.
  - **The tower aimed at a friend is put to the region as it starts charging**, so the friend's own sim gives its hour of warning from its own clock; its recharge counts from the region's keeping it, a refusal leaves it ready, and with no word for as long as an agent waits it stands ready again. `missionResult` carries the tower's verdict as well as agents' (one page-only command for "the region's verdict on an operation").
  - **The target's sim chooses what a saboteur closes** (its own largest working plant, or its vehicle depot, through `damageCivic`, as a computer spy's), and **one that came while its player was away brings only a notice**, sabotage and blackouts alike; a quiet look or theft is heard of only with counter-intelligence of 400, as from a computer neighbour.
  - **A spy caught between friends costs no reputation or relations** (players' cities have none of the computer neighbours' feelings): both cities log the incident, the target notes a grievance, and the region tells everyone.
  - **A theft from a friend banks a quarter of the tier the sender lacks next in that branch, once per friend and tier** (`Intel.stolen` by the friend's place); the room checks the target is further on from the cities' reports, and the sender's sim checks again from its last region update.
  - **A look round's dossier is made by the sender's page from the friend's save the region keeps** (forces and defences by kind, research tiers, superweapons, the dome's charge), so it is as fresh as that save (one every ten minutes); the sim takes only a checked, bounded one.
  - **The report's war fields** (`tiers`, `counter` without the war term, `coast`, `clock`) come from war cities only, and a malformed one rejects the report like any other field. **A coast** is deep water in an edge cell of the battles' terrain grid (as `battleLayout` finds a sea entry), worked out again only after earthworks.
  - **A city shared in a room refuses spies and blackouts against friends** ("Spies from a shared city come with war among friends", and "Blackouts from a shared city…" for the tower): only its host's page could put them to a region, which waits for M39's roles.
- **The fair clock** (step 10, pulled forward from M39 as the plan says): the room starts a war city's fair clock at the war clock in its first report and adds the time since its last report (two minutes at most) at 1×; **a city coming back starts counting from its hello**, so the time away is never play. It is kept with the region's five-minute keep (no rows of its own). The page caps the war clock at the fair clock plus a 48-hour bank (`warClock`), told again whenever the cap moves an hour, and lifts it when the city leaves its region for good or the region turns war off. Consequences accepted: **a paused city still banks fair hours** (its player is here), and **a guest in a peer-to-peer region banks none while the host is away** (the region exists only in the host's browser).
  - **A shared co-op city never waits at a cap** (it can't be in a region; one shared from a save still bound to a region carries a cap it ignores): the stamped `warClock` the plan mentions waits for M39, when shared cities may stand in regions.
  - **"Ahead of the region's clock" is said at most once a game day**, with the wait at 1× ("research waits about 6 minutes" for the 48-hour bank).
  - **A war project's stage counts its war clock from the month's start** (`stageClock`): the first stage is placed mid-month but counts its months from month closes, so in a city of its own each stage ends at the same month close as before (a test checks it), and in a region ahead of its fair clock it waits.
  - **Tests that fast-forward region cities turn the cap off** (`RegionLink`'s `fairClock: false`; in a test build, localStorage `citybloom.fairClock=off`, which `e2e/m35-friends.spec.ts` sets): they train forces in minutes, which is exactly what the fair clock stops.
- **A region's host turns superweapons on in the Region panel** ("Superweapons", under War on; off by default, as the brief's "the region's rules can turn them off" asks): the rule was carried in every message, but no control set it, so no city in a region could ever build one (the friends' e2e found it).
- **An independent review of steps 9–10** (three findings, all fixed with a test each; nothing exploitable found in the room):
  - **A war-clock cap the city saved is never left standing**: a region link always tells its first cap, `null` included (a city capped in a war region that turned to peace while it was away kept a frozen war clock); a loaded city that won't stand in a region at boot (a peer-to-peer host's region closed with the page, a save without this browser's secret) drops it; and a region that no longer exists (`no-region`) lets the city go, like one whose host left it, but only the region the city is bound to (a mistyped code mustn't drop a real binding).
  - **A war project placed while the clock is held counts from now** (`stageClock` under a cap): taking off the month's game hours so far gave up to a day of war-clock credit the region never allowed.
  - **Leaving a region forgets what the city knew of friends by their places** (`warClock` with `left`: dossiers and thefts by slot, agents on their way or waiting come home refunded, a tower aimed at one the region hasn't kept stands ready): another region's city may stand in the same place.
- **Superweapon battles, measured in nine grown computer towns** (`scripts/dev/superstrike.ts`; battles without a superweapon unchanged: pinned hashes, version 2 replays and the M36 golden all match):
  - **A superweapon's force pulls out once every objective still standing is one the caps won't let fall** (`Battle.capsHold`): the caps allow five wrecked city buildings, so a robot that had taken five of six military objectives stood at the sixth until the clock ran out; a longer clock would only have kept it there.
  - **The sky fortress carries bomb drones** (`carries.siege` 15, the siege of what it brings, for its carried units only; they dive on the force's objectives first): its sixteen drones hit buildings for 1 each before. 15 matches the robot in a town as grown and still lets a fully manned anti-air screen win (10 at 10, 25 at 15, 38 at 20 objectives of 54 down with every post manned).
  - **The clockwork whale's torpedo pods reach 1,000 m** (`dives.reach`) and it chooses its own targets from the sea (units and guns that can answer within its 450 m guns first, then the force's objectives, then whatever stands nearest): a computer resort's buildings stand 480–840 m from where it surfaces, so with 450 m alone it never fired. A gun that can fire on it is never a pod target, so a coastal gun at 480 m still outranges it; pods are heavy shots that interceptors can stop.
  - **The robot leaves the road only when the line to its objective is dry**, and walks (never jumps) to its next objective or the nearest road that leads there: it used to stand at a bridged river's bank for good, and once moved 446 m in one step back to where it had left the road.
  - **Target searches walk the grid's cells unsorted where the answer doesn't depend on order** (a total order picks the best): the whale's raid on the 100k city fought at once went from 50–117 ms to 22–67 ms; results unchanged battle for battle.

### M38 Investments and the war economy
Plan: `docs/plans/M38-design.md` (eleven calls, steps 0–11).
- **The war economy is with computer neighbours in M38**: friends can't sign treaties, so can't be allies, until M39, and arms trade, stakes, loans, war aid and sanctions all turn on that standing; they come to friends with M39's treaties. War weariness counts every open war, friends' raids included.
- **A computer neighbour's industry is reckoned from what the sim knows of it** (its kind and population, its tech, a blackout or sabotage), since neighbours keep no economy of their own: a stake's dividends follow the town's size.
- **Normal is today's war, exactly**: Easy and Hard scale rivals' arming, raids, aggression, terms and weariness around it, so the M36 golden (run at Normal) moves only for what M38 adds to every war (weariness, offers), and is rewritten once for that, deliberately.
- **Stakes, steps 1–2** (numbers in `INVEST`, `src/data/warEconomy.ts`; code `src/sim/systems/warEconomy.ts`):
  - **Buy in 5 % steps up to 25 %, sell the whole stake**: `buyStake {neighbour, share}` (a multiple of 5) pays the stake's value plus a premium (20 % from a neighbour that only just sells, straight down to nothing from relation 60 up) and `sellStake {neighbour}` gets 90 % of its value now. Every refusal says why (steps, the cap, feelings above −25, at war, sanctions, money, a friend's city, war off).
  - **Frozen means `fightingWith`, as the plan says**: a ceasefire pauses the fighting, so it thaws the stake (dividends and sale) and the fighting freezes it again when the ceasefire ends. A war's twelve-hour warning doesn't freeze it, so the player has that window to sell; but a neighbour at war with the city (`warWith`, from the declaration) sells no new stake.
  - **Seizure**: when the city capitulates to the neighbour; when a treacherous neighbour declares war (`INVEST.seizes`, at the declaration, not when the war opens: it strikes first); and when the city falls to the neighbour (a conquest is worse than a capitulation, and it would be odd to keep a stake in the conqueror). A stake in a neighbour the city conquers is kept. No money comes back from a seizure.
  - **A friend's city taking a neighbour's place** (`forgetNeighbour`) pays stakes back what they cost and loans what is still owed: the town the city invested in is gone and the player did nothing wrong.
  - **`sanctionsBetween(sim, id)` is the hook for step 5** and returns false until then; stakes, loans and new purchases already read it.
  - **Ledger**: `dividends` through `monthlyRates` (accrued by the hour), `stakeBought`/`stakeSold` booked when it happens. The chronicle's income leaves out `stakeSold` and `allyRepaid`, as it leaves out loans taken: they're capital coming back, not earnings. The four commands (`buyStake`, `sellStake`, `lendAlly`, `fundAlly`) need the host's `money` permission in a shared city, like loans and bonds.
- **Loans and aid, step 3**:
  - **Loans (`lendAlly {neighbour, amount}`)**: $50k, $150k or $400k, one loan to an ally at a time (the region has three towns, so no total cap is needed), repaid over 24 months. The yearly rate runs from 4 % to 9 % with the ally's `DIPLOMATS` money weight (honourable and cautious 4 %, mercantile 9 %): the more a character cares about money, the more it pays. Like a bank loan and a war bond it is booked by the hour on the falling balance (not a monthly instalment), so the interest comes to a little under the annuity's schedule.
  - **A loan is void, and written off with a notice, when its pact is gone (whoever ended or broke it) or the borrower has fallen to the city**: found by the war economy's hour, not by hooks at every place a pact can end, so no way of losing a pact can leave a loan running. It freezes like a stake (while the city fights the borrower, or under sanctions); with an alliance or defensive pact standing that can only be sanctions, so the freeze is tested with a planted war.
  - **What "funding an ally" means in the code: an ally that M36 counts as fighting at the city's side** (`helpers()`: an alliance, or a defensive pact against an aggressor, with the war open and the ally itself at peace with the city and not allied with the enemy). `fundAlly {neighbour, perMonth}` takes $10,000 to $100,000 in steps of $10,000 (0 stops) and is refused for anyone else, with the reason (not an ally; no open war; not fighting at the city's side).
  - **Money by the hour while the ally is fighting beside the city** (ledger `warAid`); the order stays while the pact stands and costs nothing when there is no war to help in. **The lift** is last month's funding as a share of $100,000 for the whole month (a 12-hour half month of full funding gives 0.5), counted at the month's start before the neighbours arm and the war score moves, and read there: arming closes the gap to the ally's forces `1 + lift` times as fast (twice at full funding), and its daily share of the war score is `1 + lift` times `allyPerDay` (double). Counting funding in hours stops buying a whole month's lift with an hour of money at the month's start. The enemy's loss of forces to a helping ally (×0.97 a month) is left as it is. A stopped order lingers one more month so the lift it earned is read.
  - **The war economy's state is `WarState.economy`** ({stakes by neighbour, loans, aid by neighbour}), absent until the first stake, loan or aid and never made by a dry run; save v31 is an identity migration, tested with a real v30 war save (`tests/fixtures/war/v30-war.citybloom`, played on two months to the parts in `v30-war.json`).
- **Arms trade, step 4** (numbers in `ARMS`):
  - **Munitions are sold through a list of their own, not as an M23 deal resource**: a new `DealResource` would touch every `Record<DealResource, …>`, the Region panel, `setDeal`, the relay's report checks and the protocol (a bump). `WarState.economy.arms` (by buying neighbour) holds `ArmsDeal {neighbour, amount, sold, last, fill, since}`; the page shows it beside M23's deals later (the war summary's rows carry `arms`, `armsMax`, `armsBuy`, and the summary `munitions` and `cratePrice`). `setArmsDeal {neighbour, crates}` makes, changes (its record kept) or ends (0) one: steps of 10 crates a month up to 300, and up to what the town takes (`ARMS.demand` crates per 1,000 residents by character, aggressive 6 down to honourable and cautious 3, in whole steps; a 2,000-resident honourable town takes none).
  - **Delivered by the hour from the stores**: `amount / 24` crates, no more than the stores hold, at $38 a crate (`ARMS.price`, about twice the stores' local value of $20), ledger `armsSales`. It is booked in the war economy's hour like the allies' instalments (so `economyHour` skips the line: the stores have what they have), and the projection in `monthlyRates` is `amount × fill × price`, `fill` being the share of last hour's crates the stores could spare. Buyers share the stores in neighbour order. The buyer uses the munitions up: its forces don't change (that is the unit sale's).
  - **Buyers are allies only (alliance or defensive pact)**: the brief says "allies and neighbours with a `trade` pact", but M36's `trade` term only lifts an embargo and leaves no pact behind, and making it leave one would move M36's pacts and golden. When M39 brings treaties among friends a standing trade pact can join the buyers.
  - **Unit sales (`sellUnit {unit, neighbour}`)**: 60 % of the unit's money cost times its health (a hurt unit fetches less, so damage can't be sold on at full price), ledger `unitsSold` (income); the unit leaves and the ally's forces rise by its strength times its health, then settle back towards what its character keeps, as after any gift (`rivalsMonth`). Refused for a unit away with a force, a superweapon (never sold), while a raid is on its way or a battle is on (a unit about to be lost could otherwise be sold for 60 % first, and the battle's picture of the city is fixed at its start), and for a buyer that isn't an ally or is under an embargo or sanctions. The city's last units can be sold in peace: its choice, as `disbandUnit` is.
  - **An embargo or a sanction on either side ends arms deals**: signing an embargo ends them with the M23 deals at once, and the war economy's hour ends any deal whose pact, standing or trade has gone (so no way of losing a pact leaves one running), each with a notice (`armsEnded`).
  - **M36's embargo is enforced where trade is delivered**: it was checked only in `setDeal` and at `sign`, so a deal that survived an embargo (however it came about) would run on. `regionImport`, `regionExport` and the garbage hour now deliver nothing, and so pay nothing, for a neighbour under embargo (`dealStopped` in `region.ts`). Without an embargo nothing changes; tests plant an embargo beside a running deal, and fail without the check.
  - `setArmsDeal` and `sellUnit` need the host's `money` permission in a shared city. New ledger lines are labelled.
- **Sanctions, step 5** (numbers in `SANCTION`):
  - **The city's sanction (`setSanction {neighbour, on}`)** is unilateral and the city's to lift (`economy.sanctioned`): the regional and arms deals with that town end at once (and stay ended when the sanction is lifted), the city's stakes and loans there freeze and nothing new is bought, lent, dealt or sold (all through `sanctionsBetween`, the hook of step 2), the town grows 0.5 % a month less (added to its monthly growth in `regionMonth`), closes four fifths of its arming gap (forces and defences, `rivalsMonth`) and its feelings fall 15, once. A town that falls to the city as a vassal drops the sanction. It needs the host's `policies` permission in a shared city, like treaties.
  - **Computer neighbours sanction the city** for three causes: a neighbour allied to one the city is at war with (while the war lasts; lifted by the next day's pass after peace, with no wait); a reputation below 35 (any neighbour; lifted 30 days after the last pass that needed it); a pact the city breaks (honourable and cautious neighbours, at once, in `breakPacts`; lifted 30 days after). "30 days" are 30 `months`, as every day in the war rules is. The causes are facts about the state, so no dice are needed and the dice streams are untouched.
  - **Causes are read, not stored**: `sanctionCause` (the war's ally, the reputation) is a function of the state, so from the moment the cause holds a neighbour that would sanction the city refuses new dealings, and stakes and loans there freeze; the records (`economy.sanctionedBy[id] {since, cause, last}`) are for the cut, the notice and the 30-day tail. A pact broken has no trace in the state, so it is imposed on the spot (and the pass that finds it also finds every other neighbour's reputation cause, so a break costs the city the sanctions of every town it deals with, not only the honourable and cautious ones: one break is −30 reputation from a start of 60, below the bar of 35).
  - **A neighbour's sanction is made official (recorded, its deals cut, a notice) only when the city has something with it to cut** (a regional or arms deal, a stake, a loan, aid). With nothing to cut it leaves no trace in the state and is felt only as refused new dealings. This is a design choice with a reason: a sanction is an economic measure and one that bites nothing needs no ceremony; and without it the M36 golden (its town breaks a tribute pact at 28 reputation) and the v30 save test (a war whose enemy has two allies) would move for every war city, by state alone, since the state hash covers the whole of it.
  - **What a neighbour's sanction costs the city** is the trade: deals and arms deals with it end, stakes and loans there freeze, nothing new is agreed, unit sales are refused. No growth penalty on the city and no change in the neighbour's feelings: the brief gives sanctions on the city no stronger teeth, and the cut is felt where it is used.
  - **Notices** are `diplomacy` events from `note()` (which takes an optional `extra`, here the `cause`), so the page's existing diplomacy notices show them with their tone: `sanctionedUs` (bad), `sanctionLifted` (good), `sanctionsOn`/`sanctionsOff` (the city's own). Each is in the diplomacy log too. The war summary's rows gain `sanctioning`, `sanctionedBy {since, cause, text}`, `stopped` (an embargo or sanctions) and `sanction` (why the city can't change its sanction, or null); step 10 words them.
  - The v30 case in `tests/war/warEconomy.test.ts` now clears the neighbour it buys a stake in of its alliance with the city's enemy: allied to the enemy it sanctions the city and sells no stake, as designed.
- **Every neighbour sanctions a city whose reputation is below 25, not 35**: one broken pact takes it from 60 to 30, and the plan means a single breach to anger only the honourable and cautious (who sanction for it themselves); universal sanctions are for a pattern, a second breach or a breach on top of a declared war.
- **War weariness and the peace recovery, step 6** (numbers in `WEARINESS`; code `src/sim/systems/weariness.ts`):
  - **State is `WarEconomy.weariness` (0 to 1) and `recoveryUntil`**, both optional and made by the first war hour or raid (`economy()` makes the war economy for them), so a peaceful city (no `WarState`) and a war city that never fights read 0 everywhere: the peace golden and the v2 replays don't move. Save v31 stays (an optional field no older save holds).
  - **Rises by `perHour` (0.0005, about 0.012 a day) each hour a war is open with the city** (`fightingWith` for any neighbour: a ceasefire or a capitulation pauses it), ×1.5 if any open war is total, ×1.5 if any is at a score of −15 or less (both compound, 2.25×), and +0.02 for each raid that reaches the city: a computer neighbour's when the battle begins (`startHomeBattle`) and a friend's when the city takes it (`resolveBattle` with a sender; a raid that stopped coming when the war ended never counted). At a month a game day a plain war of twenty days leaves the city about a quarter weary before its raids. The difficulty scales every rise (`warDifficulty`, Normal 1).
  - **Falls by 0.0015 an hour (0.036 a day) when no war is open**, and the field is dropped at zero. A ceasefire is no recovery (its weariness falls, but no cheer is given: the war isn't over); fighting again, or a raid, ends a recovery that is running.
  - **Costs approval through the city-wide cheer** (`warCheer` in `computeTotals`): −0.12 × weariness plus the recovery's cheer. **Costs growth through a home happiness factor, "Tired of war"** (`tiredOfWar`, homes only): nothing up to 0.5, then −0.05 at 1 in a straight line; the cheer already carries the approval cost and the factor the growth cost, so the two overlap a little in the approval figure, which the brief asked for.
  - **Recovery**: a war's end (a peace treaty, a conquest, a capitulation's terms, a friend taking a neighbour's place: everything that reaches `endWar`, and `conquer` when the city wins) starts ten days of +0.05 cheer easing away in a straight line, if the city's weariness is at least 0.1 and it fights no other war. A war a day old has nothing to recover from; and a city that falls gets the relief of a peace under its overlord only through `endWar` of its other wars, which is as good a call as any. A thaw needs no new code: stakes and loans freeze on `fightingWith` and sanctions, and the war's sanction is lifted by the day's pass after peace (step 5); `tests/war/weariness.test.ts` runs that through a peace treaty.
  - **The M36 golden was rewritten once, deliberately** (`GOLDEN=write`, `tests/fixtures/war/m36-war.json`). A war is open in the scripted town, so the first raid makes the war economy and weariness, which moves every whole-state hash from then on. Read from the diff: months, population, the `war` hashes (before the raid), the away battle, the rival town's hash and the v29 save's parts did not move; the home battle's thirteen hourly hashes, the hash inside `homeEnd` (its outcome, wrecks and losses are identical) and the diplomacy section's state hash (its wars, pacts, log and dice are identical) did. The v30 fixture's hashes (`tests/fixtures/war/v30-war.json`) moved for the same reason (its war is still open): `totals`, `demand`, `chronicle` (all follow approval) and `war`, with `economy`, `buildings` and everything else the same; `saveV31.test.ts` now says that the one thing a v30 war city grows by itself is weariness. `sanctions.test.ts` likewise allows the war economy to hold weariness in a city at war.
- **Computer neighbours' offers, step 7** (numbers in `OFFERS`, rate in `offerRate`; code `src/sim/systems/offers.ts`):
  - **One offer a month at most, by dice of their own** (`Rng.fromSeed(`${seed}:econ:${month}`)`, so no other stream moves): at each month's start (after the sanctions pass, before the neighbours arm) every neighbour that could offer something rolls once per kind with `OFFERS.chance` (0.3) × its `PERSONALITY.trade` (mercantile 0.9, aggressive 0.3); of the rolls that came up one is picked by the same dice. A neighbour with an offer still open makes no other; a friend's city, a vassal, a neighbour at war with the city, one it feels −25 or worse about, or one under an embargo or sanctions offers nothing. Offers stay open three days (`openDays`, 72 game hours) and lapse with a notice.
  - **`answerOffer {offer, accept}`** takes an offer up or turns it down (a refusal to take it says why and leaves the offer to be turned down; a turned-down or lapsed offer costs nothing, unlike a proposal turned down, which costs a point of feeling: an offer is a favour, not terms). It needs the host's `money` permission in a shared city. The test-mode cheat `offer {neighbour, offer}` makes one at once (for tests and the determinism script).
  - **To buy munitions**: allies only (step 4's buyers), when the stores hold 20 crates or more and no deal stands; 50, 75 or 100 % of what the town takes (`armsCapacity`), by dice. Taking it up makes the same arms deal `setArmsDeal` would (`makeArmsDeal`, the one place), at the arms price.
  - **To invest in the city**: only characters that `pays` (cautious 0.65, mercantile 0.75; the others don't invest abroad), never while the city is at war with anyone, one investor per neighbour, 30 % of the city's industrial taxes sold at most, and the taxes (last month's `taxI*` lines) at least $1,500 a month. The sum is the share (10, 15 or 20 %) of 24 months of those taxes times what the neighbour pays of it now (its profit is the rest), rounded to $100 and never over a year of the neighbour's own taxes. The neighbour then takes its share of the industrial taxes of the month, by the hour, for 24 months (ledger `investorShare`, accrued like every rate from `monthlyRates`, which passes the month's own `taxI` lines in); the lump sum is `investment`. Neither is "earnings": the chronicle leaves `investment` and `lenderLoan` out as it leaves out loans taken.
  - **To lend**: when the bank holds under three months of last month's spending (and under $50,000) in a city that isn't a sandbox; $50,000, $100,000 or $250,000 (the smallest that covers the gap to that, or the largest the town can put up, a year of its taxes), 24 months, at `offerRate`: `0.10 − 0.05 × trade + 0.02 × (money − 1)`, which makes the mercantile cheapest (6.3 %), then honourable (6.6 %), cautious (7.1 %), treacherous (7.9 %) and aggressive (8.5 %). It is separate from the bank's three loans (`WarEconomy.debts`, ledger `lenderLoan`, `lenderInterest`, `lenderRepaid`, instalments booked by the hour like the bank's and so skipped by the generic accrual); there is no early repayment.
  - **What outlives a town**: a friend's city taking a town's place drops its open offers and leaves an investment or a loan from it running (the records keep the lender's name; the money has to go somewhere and a windfall for the city would be odd). A lender or investor that falls to the city is wiped out with a notice, as a loan to a conquered ally is written off.
  - **Notices** are the `diplomacy` events (`offer`, `offerAccepted`, `offerDeclined`, `offerLapsed`, `investmentEnded`, `debtRepaid`, `debtWiped`), each also in the log; the war summary has `offers` (open ones with `why` they can't be taken, investors, debts, what is owed, the share sold) and the three new ledger rates.
  - **Ids come from the war economy's own counter (`WarEconomy.seq`), not the city's `nextId`**: an offer that lapses unanswered must not shift the id of every building, unit and war made after it, because battles are seeded by those ids (the first try, with `nextId`, changed the scripted town's away battle itself).
  - **The M36 golden was rewritten a second time, for this step** (`GOLDEN=write`; the plan expected one rewrite, but offers are new behaviour in every war city and the scripted town draws one: a cautious or mercantile neighbour's offer of $6,800 for 20 % of its industrial taxes at its sixth month, then more). Read from the diff against step 6's file: not moved: months, population, the first five `war` hashes, the home battle's outcome, wrecks and losses, the away battle's units, outcome and hash, the rival town's hash, the v29 save's parts, and the diplomacy section's wars, pacts, proposals and dice. Moved: the `war` hashes from month six on, the home battle's hourly hashes and the hash inside `homeEnd`, the whole-state hash at the end of the away part, and the diplomacy section's state hash and log (the offers and their lapsing are in it). All of it because `economy.offers` and `seq` are in the state from the first offer.
- **The difficulty levers, step 8** (`WAR_DIFFICULTY` in `src/data/warEconomy.ts`; `warDifficulty(sim)` reads `options.difficulty`):
  - **Normal is today's war to the last bit**: every lever is 1 (or 0 for aggression) and is applied as a multiplication by 1 or an addition of 0 in the same order the old expression had, so the M36 golden (run at Normal) did not move in this step.
  - **Arming 0.7 / 1.3 is the level they keep, not the pace**: forces and defences both aim at `k × character × arming` (and start at that share of the character's level), because the pace alone would leave Easy's rivals as strong as Hard's after three years, and the balance runs are twenty. The jitter and dice are the same at every difficulty.
  - **Raids 0.6 / 1.4 scales the chance and the waits** (`raidChance`, and the gaps between one neighbour's raids and any two): in a declared war the half-day gap binds more than the chance, so a chance alone moved the raids of a forty-day war by a tenth (42 / 47 / 60); with the gaps scaled too it is 33 / 47 / 67, about 0.7× and 1.4×. **Aggression +0.1 on Hard** is added to every character's figure wherever it is read (the chance to raid, the chance to declare war and the bar to do so, and what a neighbour will sign: it values peace and non-aggression pacts a little less).
  - **Terms 0.7 / 1.4 is the tribute a computer neighbour demands of the city** (`tributeDemand`: the terms imposed on a capitulation, the peace it offers when winning, the tribute it adds to a counter-offer), to the hundred and at least $500. Reparations it would pay and what it will accept from the city are left as they were: the lever is about what it asks.
  - **Weariness 0.7 / 1.3** scales every rise (the hourly growth and each raid's), as step 6 built it. **Forces' upkeep already follows the difficulty** (`DIFFICULTY.upkeep` 0.8 / 1 / 1.25 through `upkeepScale`, which the forces' line shares with roads and services): nothing is added, and `tests/war/difficulty.test.ts` checks the ratios are exactly the upkeep scale's, so it can't be applied twice by mistake.
- **The balance mayor at war, step 9** (`src/sim/ai/warMayor.ts`, `Player.warPlan`; `balance.ts --rivals`; the careful mayor only, idle when `sim.state.war` is absent, so a city with rivals off is played exactly as before: `balance.ts 20 careful` prints what it printed at the step-8 tip, header seconds apart):
  - **What it does**, each round, first (before utilities and districts): counts the raids, wars and peace it sees; answers proposals and offers; sues for peace; from 1,500 residents insures its power; from 2,500 (`WAR_FROM`, ahead of the 3,000 that starts raids) builds a military HQ then a barracks (each tried once a month when it can be paid for; districts and goals wait, `Player.holdBack`, while the money is put by), then raises defences to 1.2× the biggest raid a neighbour could mount (`forces × RAIDS.share`): infantry squads at the barracks two orders at a time, bunkers and anti-air beside what the strongest neighbours' raids go for (`objectiveSpots` for their `RIVAL_TARGET`; anti-air where their mix flies, once unlocked at 5,000), a shelter for every 4,000 residents, another barracks per 12,000. The military may cost 12 % of taxes ($4,000 while the city is small). Defence funding 100 %, 120 % while a war is open and the bank holds a year of spending, 80 % when it holds under three months. It keeps $30,000 back for a rainy day once armed (see below).
  - **Raids went for the power**: a treacherous neighbour's raid at month 14 wrecked the three plants near the highway's way in (raids go for plants within `SKIRMISH.border`, 600 m) and the city, with $3,000 in the bank, lost half its people in three days and was bankrupt by month 18. So: new power plants go out of that reach when a road there has room (`Player.awayFromEntry`, fallback anywhere, 0 in peace), a coal plant ($16,000) is built beyond it when the plants out of reach carry under 80 % of demand and a neighbour aims at power (`insurePower`), and districts wait for the reserve. A weak early city can still be hurt by one raid on its first plants; the insurance is the mayor's, not a guarantee.
  - **Offers: a debt trap found with seed war2** (three neighbour loans and an investment, $10,000 a month of instalments out of $25,000, bankrupt in year 2): a loan is taken only when short of cash (under the smaller of the cash floor and a month's spending, $10,000 at least) and when all the instalments together stay within a fifth of its taxes; an investment (a third of its value off, two years of a share of the industrial taxes) only with the bank overdrawn and none out; an ally's arms offer when the stores hold the crates. Also from this: **lenders lend against the city's means** (`OFFERS.loan.taxMonths` 10, a $25,000 size added): without it a town of 250 residents was offered $100,000 in its first month and grew five times faster than peace; the M36 golden did not move.
  - **Proposals**: peace or a ceasefire when the war's score is 0 or less, or weariness is past 0.4, or the neighbour pays; non-aggression and trade always; tribute only up to an eighth of its taxes a month (and half the bank over its term), reparations up to a quarter of the bank; never land, a demilitarised side, an embargo or an alliance. It sues for peace itself when a war's score is −20 or less (or weariness 0.5), a peace first and then with a little tribute.
  - **Stakes**: when the bank holds the smaller of two years of spending and a million (`SURPLUS_CAP`; the careful mayor's goals keep a big city's bank near one or two million while its spending runs to hundreds of thousands a month, so two years alone never came), a step of 5 % at a time, up to six a round, in any neighbour it is not at war with and that is not sanctioning it (or being sanctioned by it) whose feelings are 0 or more, the friendliest first, to the 25 % most. This replaced a first rule of "feelings 20 or more": a careful mayor's neighbours sit at 3 to 14 and only signed treaties raise them, so the first three runs bought no stake at all and the war economy's income side never showed in the balance numbers. With 0 or more, stakes begin at year 9 on Easy and year 13 on Normal (none on Hard before the bank piles up), and the rule is the plan's "lend and invest where it is safe", not a chase for dividends: nothing is bought in a neighbour that is at war with the city, in one that has sanctioned it, or in one it has sanctioned. The $1 million cap is kept (a literal two years of spending never occurs).
  - **The balance tool** prints, with rivals on, the war by year (raids, wars on the city, peace made, wars open, weariness, stakes' worth, dividends, the military's share of spending) and a summary; the numbers and what was tuned are in `docs/plans/M38-balance.md`.

### M39 War with friends

Plan: `docs/plans/M39-design.md`; code map `docs/plans/M39-codemap.md`.
- **A live battle is an ordinary battle whose orders arrive while it runs** (battle version 4 when orders
  or helpers are used; `stampBattle` keeps v2 and v3 battles as they were). Its final input, every order
  in it, is the record the defender's sim resolves, the attacker's report comes from, replays re-run and the
  cross-browser test checks. Why: one model for live, late and replayed battles; M35's async path stays the
  fallback for an absent defender, and a live battle that loses a player carries on with fewer orders.
- **The region room orders live battles in memory, paced by the players' progress, with no timers**: it
  needs none in a Durable Object or a peer-to-peer host, writes no rows while a battle runs, and notices a
  silent player on the next message from anyone (10 s: a handover to that side's defences).
- **The defender hosts, the attacker runs a copy in its battle worker; each city's own run is its truth**
  (as M35), with the hashes compared at the end and a mismatch recorded: a battle never waits on agreement
  to change a city.
- **Commanding is a tactical battle map**, not the 3D view of a friend's town: the attacker's page never has
  to swap scenes (the viewer's reload was M35's way), spectators use the same map, and it works by touch.
- **Wars and treaties between friends are kept by the room** (score, capitulation, vassals), each city
  applying its own side once with a page-only command, as friends' spies and blackouts are (M37).
- **M38's money with friends (stakes, loans, arms deals) stays with computer neighbours**: the money terms
  of a treaty (reparations, tribute) are the trade between friends in M39. M38's call 1 had them arrive with
  M39's treaties; the brief's M39 doesn't ask for them, and they would need a second two-sided ledger
  beside the treaties'. Left for later, in "Ideas for what's next".
- **A co-op city still can't stand in a region** (DECISIONS "M37"): roles in a shared city at war cover its
  wars with computer neighbours (new permissions `war`, `treaties`, `defence`; absent reads as allowed).
- **Hold the Line counts the factories, not every building** (90 % of the starting factories standing): a
  battle aims at six objectives at most, so three waves cost about eighteen buildings, and with 335 in town
  a goal over all of them could never be lost. The raids aim at the factories by the highway.
- **A scenario with scripted waves keeps its neighbours from raiding or declaring on their own** (except in
  a war the city is in): the waves are the test, and dice-driven raids on top would make it a lottery.
- **"Liberate an occupied neighbour" is a subject town** (`RivalNeighbour.subjectOf`, set only by a
  scenario's save) **freed by a `liberate` term** its overlord signs when losing badly (about +40), offers
  from +30, or must accept on capitulation; it never appears without a subject town, so other cities and the
  goldens are untouched. Freed, the town warms by 50 and offers an alliance.
- **Scenario outcomes depend on the war's dice**: the shipped starts were calibrated so armed play won and
  idle play lost in every probe (Clean War: 3 of 3 and 2 of 2), but earlier variants lost up to 60 % of armed
  runs, so real players will see some spread.
- **Friends' wars run on real time at the fair clock's pace** (a game hour 7.5 s at 1×): the war's warning 2
  minutes, the cooldown after a war 9 minutes (M36's three game months), a seat of power held 48 game hours
  (6 minutes); but a proposal stays open 24 hours and a winner has 24 hours to set terms (then plain peace),
  because a friend may be away from the computer and M36's game-time numbers would be minutes.
- **The defender's page reports each battle's result to the room** (`battleResult`), not `battleSeen`: a
  watched battle is seen before it ends, and a live defender never sends `battleSeen`. Only the defender of
  a battle the room kept or ran live may report it.
- **The room can't check money terms against taxes** (reports carry none): the payer's sim refuses
  reparations or tribute over M36's caps when proposing and accepting. A vassal's share is M36's fifth of its
  taxes (`DIPLOMACY.vassal.taxShare`), not the tenth the plan said, so one rule holds for every vassal.
- **Independence may be agreed between an overlord and its vassal by treaty**, beside a rising at +30.
- **Declared wars at skirmish scale** are allowed where a region's rules stop at skirmishes; alliances and
  defensive pacts with a neutral city are refused; turning war off ends every war in plain peace.
- **Only declarations, treaties signed, scores and pacts ending are written at once**; proposals, declines and
  history lines wait for the record's 5-minute pace: 1,800 proposals cycled in 2.5 hours wrote 30 rows, and an
  evening of war between four cities 38 more rows than the same evening in peace (2.4 % of a day's 3,000).
- **The room is the truth of a friend's war; each sim only mirrors it** (`friendWar`, idempotent): the sim
  never scores a friend's war itself (`scoreBattle` returns early for players). Pacts and vassals come only
  from the room's list (`friendPacts`, by the room's ids), and a treaty (`friendTreaty`, applied once) books
  money, tribute, an embargo's end of deals and peace: order doesn't matter on a reconnect, and an old
  `tsign` can't bring back a pact the room has since dropped. No save version: every field is optional.
- **A vassal's report says what it pays its overlord** (`dues`), which the overlord counts only from a friend
  the room lists as its vassal, with no war open between them, capped at three times the population
  estimate: the overlord can't see the vassal's taxes, so its line may differ slightly from the vassal's.
- **Breaking a pact with a friend**: ending it costs the city's word (reputation −30) and the room drops it; a
  declaration under a pact asks first; a force sent at a friend under a pact is refused ("end it first").
- **A friend's war counts as an open war for offers and aid, but not for computer neighbours' raid timing**,
  which keeps its M36 rhythm; the defender's page reports only battles with contact (M36's rule).
- **The UI asks the sim before sending a friend's terms** (`friendTerms` query): the money caps and the
  room's rules show beside the control; the sim's own `declareWar` and `propose` point friends to the
  Friends list. Leaving the region ends friends' wars, pacts and vassal mirrors; money already booked stays.
- **Allies' help joins a live battle at the step the room stamped it** (`BattleHelper.at`), its units waiting
  at the way in until they arrive (30 s of battle by road, rail or air, 45 s by sea, from the frontier):
  created at that step rather than at arrival, so a pending helper keeps the battle alive, orders can name it
  and a withdrawal sends it home, as for one given up front. An alliance helps either side, a defensive pact
  only the defender, pacts with both sides neither; one force per city per battle, three per battle, 24
  units. The room names and colours the helper (not the page), and helpers' unit ids are
  `helpUnitId(slot, k)` from 0x4000_0000, a range no city's own ids reach. Helpers fight on their own
  judgement: their owner watches but doesn't command them in M39.
- **A helper's losses are booked only from a run that matches the room's end** (step and hash); otherwise,
  or if the link was lost, the page reloaded or the battle ended before it arrived, the force comes home
  untouched and the panel says why. A followed battle the room is silent about for five minutes frees it.
- **The region's war history is its own real-time list** ("Region at war" in the City history panel, shown
  only where war is on); the city's own chronicle doesn't change (it's in a war city's state hash). Any city
  may watch any battle the room keeps (20); the browser keeps six region replays apart from the city's own
  24 battles. A replay plays the battle as fought (`asFought`: every unit id and the caps as recorded) in
  whatever town it's shown, and the viewer says whether it ended exactly as the room's record did.
- **The room's friend messages wait for the page's welcome** (`RegionLink.friendsHeld`) and the history is
  merged, not replaced: a proposal waiting for a returning city was otherwise lost. A browser-hosted region's
  clock is whole milliseconds (`wallClock()`).
- **A force asks for its live battle again with the force it first sent** (`Expedition.liveForce`, kept by
  the pin `battleSettling` the first time): an attacker who left mid-battle and came back used to rebuild its
  force from the city as it then was, and a moved readiness or a finished research tier made the region's
  record "not its force", so the force came home untouched: leaving mid-battle dodged the losses (found by the
  soak). The check against a forged record stays; it now compares with what was really sent.
- **The soak's verdicts** (step 10): a battle or force applied twice fails unless a crash's restore from an
  older save came between; a treaty must be applied by both cities; a record that stands in for a hosted
  battle must not double its damage. A region's record writes changed offers with the numbers (every five
  minutes), not at once: the soak measured 480 rows an hour with them prompt, now about 100.
- **The friend-treaty tip is for whoever sent the terms too** (found closing out M39 by reading the tips
  against the two-player e2e, which now plays with tips on): it said a treaty "waits for their answer for up
  to a day, even if they are away", which is the sender's worry, but came up only for the one asked
  (`incoming`), so the player who had just pressed Send never saw it. It now comes for a sent proposal
  (`outgoing`) as well, and its words suit both ("waits for an answer ... if the other player is away").
  `m39-friends` turns tips on for both players (the tips about building a town marked read, since the towns are
  grown through the test API) and checks that each step's tip comes up in its own words and that the buttons it
  names are the ones on screen; the region is now joined first and war turned on after, so the host meets
  `regionWarOff` as a new host would. Looking at the cards in the screenshots, `friendsAtWar` and `friendPeace`
  named their buttons without quotes (“each with Declare war….” ended in four dots): they are quoted now.
- **A page that missed orders takes the room's whole log before it runs a battle out** (found by the
  two-hour soak: `exp-ce747761-818`, a combatant whose network was down mid-battle). The room hands a
  silent or gone side over (a stamped `free`) and ends the battle `solo` when the other finishes; the page
  that comes back used to run its own battle out alone with the orders it had, missing the handover and the
  other player's later orders, so its force's losses (or its city's damage) came from another battle than the
  one the room recorded: a player's disconnect changed their own outcome. Now `bend` says how many orders the
  room stamped in all (`seq`, optional: protocol 6 stays compatible; `LiveReplay.seq` keeps it for a page that
  asks after the end), and a page whose run is not over when `bend` arrives checks its log against it
  (`LiveBattles.lacks`). Missing none, it runs out at once as before. Missing some (or the room is an older one
  and says nothing), it asks for the record (`breplay`) and waits, then takes the orders it lacks by number
  and runs out: the attacker's runner is fed them, the defender's sim gets them in `battleLive` (idempotent:
  the sim and the runner take each number once). Why this is sound: a page stalls at the last frontier it
  heard of and the room stamps every order at its frontier, which is at or past that, so the orders it missed
  lie at steps it has not run. The wait is bounded (`RECORD_WAIT`, 20 s of the page's clock): a record that
  never comes, or one the region no longer keeps (`breplaygone`, now passed on to the live battles), falls
  back to the old run-out with the log it has, written to the console. Two companions found on the way: a
  page stops reporting its progress once the room has ended its battle (the room could only answer "no such
  battle", which the page took for a reason to run out), and a defender whose sim no longer hosts a battle
  the room ended (the region's copy, kept for the city while it was away, stood in for the hosted one through
  `battleResolve` `instant`) lets its session go instead of holding an unfinished battle for ever (it blocked
  watching and helping).
- **The soak's judge no longer lets a disturbance explain two runs that ended differently** (found checking the
  late-return fix): a battle the room ended `solo` or `abandoned` is still explained by the player who was away,
  but only as far as the room having one verdict (or none). Two cities' runs that both finished and differ, a
  finished run that is not the room's verdict (in a solo end that is the one finisher's), and a page that logs a
  difference in a solo end are failures whatever was disturbed; only a run that never finished (a crash that lost
  the page) stays excused, and the difference pages log in an abandoned battle (`agree: false` by construction).
  `relay/tests/soakChecks.test.ts` holds the soak's `exp-ce747761-818` numbers (Sam step 1502, Ada step 491). The
  old tests' room verdicts now carry the step and hash a real one always has. The virtual soak reproduces the gap:
  `npx tsx scripts/dev/regionsoak.ts 120 --virtual --crash --seed s6` on the client before the fix (`d5cd6cc`)
  with this judge fails `exp-995ec388-821` (Ada, away when the room ended it solo, ran out alone to step 509;
  the room's verdict and Sam's run are step 441); with the fix both pages end at 441 and the run has no failures.
  **Fixed: a record of a live battle the city still hosts finishes the hosted battle instead of re-running it**
  (found by the same virtual soaks, older than the late-return fix: the commit before it failed the same way at
  the same minute with seed `m39final`, battle 810, and a restore from an autosave made mid-battle did it at
  battle 2418). `resolveBattle`'s stand-in (`instant`, from a friend, the record's id the one the city hosts) used
  to replace the hosted battle and fight the whole record over a city that had taken the hosted part's damage: a
  civic structure wrecked in the hosted part was wrecked again (`damageCivic` kept the larger repair clock, so its
  repair hours began again and it was announced twice), and the hosted part's report (its losses, worth, collapsed
  and burning lists) was dropped with it. The hosted battle and the record are the same battle: the record's input
  is the hosted one apart from the orders and helpers, of which the hosted battle has the first (a page takes the
  room's log in `seq` order and filters it the same way everywhere). So the city keeps the battle it has
  (`continuation` in `src/sim/battle/live.ts`, `finishHosted` in `raids.ts`): it takes the orders and helpers it
  lacks from the record, raises its allow to the end, and plays it out at once; it ends exactly as the record does
  and as a city that hosted it all would, with its own report. Why this is sound: a page stalls at the last
  frontier it heard of, the room stamps every order at its frontier or beyond, and the Battle applies an order when
  its step is reached, so what the city lacks lies at steps it has not played. The sim checks rather than trusts:
  it compares the two inputs (canonically, so key order cannot matter; the sides' shown names are left out, since
  `Game.takeBattle` puts the region's name for the sender in), that the city's orders and helpers are a prefix of
  the record's, each as it was, and that each one it lacks lies at a step the battle has not passed (an order at
  the step the battle stands at is still to be applied). If any of that fails (a different picture, force, seed or
  caps, orders that are not a prefix, an order or helper at a step already played, a hosted battle that will not
  play again) it falls back to the old stand-in, which is no worse than before: the command's result carries
  `info: { standIn: 'continued' | 'replaced', why? }`, the pages log a replacement with its reason
  (`LiveBattles.takeRecord`, `Game.takeBattle`), and the soak counts both kinds and lists each fallback with its
  reason. The command needs no seq, so no page-side change was needed beyond that log: the filtered orders are
  compared as lists, and the battle ends in the same command, so the hosted `live.seq` is not read again. Two
  consequences: a stand-in that continues counts the people's weariness once (the old path counted it twice) and
  the battle's end event carries `live` as any hosted battle's does; a superweapon battle's record (no `super`
  flag from `takeRecord`) can now continue the hosted battle, which the room counted when it began, instead of being
  refused and left to run out alone (it cannot bring a superweapon the region did not count: the inputs are equal
  apart from orders and helpers, and a helper's crew takes no superweapon; a record whose force carries one the
  hosted battle lacks still fails `SUPER_UNCOUNTED` and leaves the hosted battle where it stood). The soak's
  `damage-doubled` check stays for the fallback and, for a continuation, asks that no structure the hosted part
  wrecked has its repair clock raised (`Before.hosted.clocks`). Tests: `tests/war/liveStandIn.test.ts` (the sim that
  hosted it, the same city saved and loaded, a crash restored from an older autosave, help joining in the missing
  part, six fallbacks, a superweapon battle both ways, a record told again or after the battle ended, no hosted
  battle); the cases that compare the city with one that hosted it whole fail on the old code (repair clock 93
  against 88, the wreck announced twice, the report's worth 0 against 18000, a lost tank dropped, the battle taken
  twice) and pass now.

### M40 The final race: the atom bomb
Plan `docs/plans/M40-design.md` (calls 1–20), code map `docs/plans/M40-codemap.md`. The plan came from three designs made
apart (reuse first, the player first, risk and tests first), judged by two readers against the brief and the code, and merged;
these are its calls and the reasons, with where they overturned the first draft.

- **The bomb is its own state (`WarState.atom`), not a unit and not a battle.** `UnitKind` is a closed union read by every
  loop over `UNIT_DEFS`, training, staffing and `baseRemoved`, and a bomb fits none of it (one a city, never in a force, never
  fights); as a battle it would have to stamp a new version and could move the battle goldens. Own state keeps both untouched;
  the materials code is shared (`materialBill`). One bomb a city, ever: the brief's "only one can be built per city", and the
  last prize of the game should stay rare.
- **"Every branch maxed, all six superweapons included" means all 24 tiers researched**, the six superweapons' tier 4s among
  them, not the six built: M37 kept tier-4 research open with superweapons off for this reason, and a city in a region that
  turned superweapons off could otherwise never race. The test is `TIER_KEYS.every(researched)`, never `tierCounts` (the
  `research` cheat skips prerequisites). The gate is hard (`civicLock`, so sandbox cannot skip it); the Toolbar's tooltip reads
  the same function through two new requirement kinds.
- **The region's rule `bomb` stands only with total war and superweapons allowed.** The dome is the one counter the brief
  gives; a bomb in a region where nobody may build a dome would be a weapon with no answer. Stored only when true (as
  `supers`), ticked by default when the host chooses total war, so "the region's rules can turn it off entirely" holds and old
  regions read off. A city of its own with rivals allows it.
- **The enrichment plant and the silo are war projects with prices in millions and no refund.** Projects already take money by
  stages, wait for a short treasury and (as war projects) for the war clock; a 25 % bulldozing refund of millions would make a
  bank of the race, so `CivicDef.refundShare` is 0 for both. The plant shows on every region map the day it is placed (the
  brief: "the moment it's built").
- **Prices: about $20M from the first stone, $10.9M of it the silo and bomb**, about three years of a 57,000-resident careful
  city's taxes for the silo and bomb, five and a half for the whole race (the brief: "several years of a big city's entire
  income"). The bomb is paid in twelve instalments from the war stores first (mines and wells cut the bill) so the treasury
  need not hold the sum at once. Times: about 5¼ hours of play at 1× on the critical path after the research (about 6 more).
  Step 0's `atomprice.ts` checks the prices against the bench city's taxes.
- **The flight is the target's own clock (24 game hours, 3 minutes at 1×), and the warning drops the game to 1× once without
  locking it** (the merged plan locked it at 1× and lifted a pause; overturned). A live battle locks the speed because a paused
  player holds up another; a bomb's countdown is the target's alone, so a pause only holds it, and the sim runs only while a
  page does, so nobody comes back to a flattened city.
- **A charged dome stops one bomb whole, then is down for `DOME.bombRecharge` (1,440 h) in a field of its own** (`dome.down`;
  `checkDossier` refuses a negative `hours`). Whole, not a yield against the battle pool: the brief says "stops one bomb".
- **The impact is not a meteor.** Meteors raise ambulances and a casualty per home, sit in the disasters' advisors and the
  chronicle as a disaster, and count against `maxActive`. The bomb reuses what `applyWarDamage` already reuses (`toRubble`,
  `ignite`, `damageCivic`) in its own module, levelled in hourly slices of at most 400 buildings for the tick budget. Ground zero
  is the densest district, chosen by the target's own sim. Residents of levelled homes are counted as having left; no one is
  hurt and nothing says so.
- **Fallout is two layers** (merged plan; a single drifting raster was the first draft): the air pollution's semi-Lagrangian
  shift moves a whole field a fixed distance each update, which empties the map in two to four game years while the brief wants
  decades; so a ground layer stays and decays (half-life 8 game years: the core reopens after about 18 years, 11 hours of play
  at 1×) and an air layer drifts with the city's wind, leaking off the edges into neighbours.
- **Fallout and winter cross cities as cumulative counters and ids, never as events.** A friend's report carries its plume's
  totals by neighbour and the receiver deposits only the difference from what it last saw; winters are ids the room appends
  and each page applies once. Both survive drops, reloads and replays without double counting, and a newcomer, or a friend
  away for the whole drift, is spared rather than hit by a backlog.
- **The nuclear winter changes values, never draws** on `sim.rng.weather` (which `riverFlood` shares), so every other weather
  roll and every flood stays where it was.
- **The firing city's reputation is pinned at 0 for good, with one accessor**; every computer neighbour sanctions it under a
  new cause that never lifts and needs no ties; its pacts end (no breach penalty: the city broke nothing); computer neighbours
  and the room's friends may declare total war on it with no cooldown and no newcomer shield; a protest acts through both the
  city's approval and each home's happiness, so people really leave. The chronicle never evicts an atom event and the region
  keeps the launches outside its 100-event ring (`RegionMeta.atoms`).
- **The deterrent asks, never refuses.** Computer neighbours declare plain war instead of total war on a city holding a bomb; a
  friend is warned in plain words before declaring total war on one. Refusing a friend's declaration would make the bomb a
  shield against all war, which the brief does not ask.
- **The race rides the region report** (an optional field the room diffs into notices and history lines), so no new message is
  needed for it; the strike on a friend rides the blackout tower's `op` path (`op: 'atom'`), which already keeps a verdict, waits
  for an online target and is applied once by the target's page, and the target's own sim decides the dome and the damage. The
  room also holds its own 20 real minutes of preparation before it keeps a strike, so a page cannot skip the wait by its report.
  Protocol 7 (pages on 5 and 6 can neither race nor be struck, and are told why); co-op rooms need the same version, as every
  sim change since M34.
- **In a shared co-op city only the host may launch**, by one line in `roomRefusal`, rather than a fourth role: a launch
  cannot be undone and changes every player's city for years.
- **Computer neighbours race on Hard only, after 20 game years, on their own dice** (`${seed}:bomb:${month}`), so Easy and
  Normal stay M37's war to the bit and the 20-year balance runs do not move at any level; one launches only in a total war it
  is losing badly, and a spy or a won expedition delays it.
- **Left out:** a second bomb; anti-missile defences other than the dome; aiming ground zero by hand; a treaty that calls a
  flight back; replaying a strike in a neighbour's cached town.
- **The v31 fixture** (`tests/fixtures/war/v31-war.citybloom`, with what it plays on to in two months,
  `v31-war.json`) was saved at the M39 tip before any M40 change: a war city with research done and
  queued, a war ended by a treaty paying tribute, a neighbour's ally still at war with it (so a stake
  there is refused, and none is held), war weariness and a sanction. M40's save test loads it and asks
  that it plays on to the same parts.
- **Step 1 (data, gates, state): calls the plan left open.**
  - *The gate's words and order.* `atomLock` says the first missing step: the research tree, then the
    rules, no scenario, the bomb not already used, and last the building's own requirement (a running
    nuclear plant for the plant, the plant online for the silo). The research line names the first tier
    still to do in tree order, which is always one that can be queued ("Needs every research branch maxed
    (21 of 24 done; Dome shield is next)"). The two requirement lines are the buildings' own
    (`ProjectRequirement` kinds `researchAll` and `civicOnline`), so the build menu's tooltip and the gate
    read the same data through `requirementStatus`. The sim's test of "all 24" is `allTiersDone`, not the
    lines' counts.
  - *Sandbox.* The gate sits in `civicLock`, which sandbox never skips; the Toolbar disables the two
    buttons in sandbox too (every other project's button opens there), so the player isn't offered a
    click the sim will refuse. The Military menu shows them only when `bombAllowed`.
  - *The rule is cleaned where it is read.* `cleanWarRules` keeps `bomb` only with total war and
    superweapons, so no message can store a bomb that cannot stand (and `bombAllowed` checks the same
    three things in the state, for rules that arrive by other ways). The host's Region panel follows the
    plan: choosing total war ticks superweapons and the bomb together, either can be unticked, a smaller
    scale or unticking superweapons drops the bomb, and the checkbox shows only with both.
  - *The stage is derived, and "making fuel" doesn't flicker.* `enriching` is a finished plant with fuel
    above 0, whether or not damage has closed it this hour (the plan's "plant online" would have the stage
    drop and rise, and the room announce it each time). `flying` is the firing city's own picture: a game
    day from `fired.tick`, then `spent`; the target's clock decides the real landing.
  - *Facts' meanings.* `bomb.paid` counts instalments paid (of twelve); `boom` counts bombs that have
    landed in this city, `stopped` those its dome stopped; `first` is the achievement's fact. The
    invariants (test mode) hold the plan's contract: facts finite and in range, a bomb being built never
    beside a finished, prepared or fired one, a preparation needs a bomb, a fired bomb has a target.
  - *No announcement by size.* `unlocksAt` skips the two buildings: they open with research, not with
    40,000 residents, which the city panel would otherwise announce.
  - *Small things on the way.* The unique-building refusal now says "an" before a vowel ("an enrichment
    plant"); `WarSummary.atom` (allowed, stage, the tree, the nuclear and enrichment plants, fuel) is
    what the build menu reads; `warModels.test.ts` no longer treats `enrichment` as "not in the game
    yet" (the fallback for a building the game lacks is tried with a stand-in).
  - *Prices left as the plan has them, and held in its band.* The plan sized them on the 57,000-resident
    careful city of the balance runs (`ATOM.priceCity`, $3.6M of taxes a year): the silo and bomb
    ($10.9M) come to 3.0 years of its taxes, the whole race ($18.2M, $19.9M with the two buildings'
    upkeep) to 5.1 (5.5): "several years of a big city's entire income", and the plan's 3 and 3 to 6.
    `scripts/dev/atomprice.ts` on the sandbox bench city (110,174 residents, $618,257 a month, $7.4M a
    year, twice the taxes) reads 1.47 and 2.46 years, which step 1's report took for half the target:
    the script's "plan: about 3 years" labels were set against the wrong city. They now name the
    reference city, and the script prints its years in a column beside the city read. A test holds the
    prices in the band against the reference city's taxes (`atomState.test.ts`, with the sums in
    `atomPrices`, which the script shares). Not retuned. If the balance step finds the race too quick or
    too slow on the real careful cities, the lever is `ATOM.bomb.instalment.money`, with `priceCity`
    and the test's band moved with it.
- **Step 1 review fixes** (six findings). The inspector's Bulldoze button and its confirmation read the
  refund from `civicDetails`, which still said a quarter of the cost for the plant and silo while the
  command paid nothing: `civicRefund` (`world/civic.ts`) is now the one place the share is chosen, read by
  the bulldozer, its preview and the inspector. The Region panel's scale segment calls `onChange` on the
  active option too, so a host who unticked the bomb was put back by a second click on Total war:
  `rulesForScale` returns nothing for the scale already set, and `foundingRules` gives the new-city
  screen's region the same ticks (`main.ts`; the screen says so beside the choice). The staffing test
  now builds the case where the forces' share of the workers runs short, so the plant and silo's rank
  decides who is staffed (it fails without the rank clause), and the save test round-trips every state
  the race has so far (plant going up, enriching, silo going up, bomb, ready, preparing, flying,
  mid-impact, used). The test API types the region's `bomb` rule.
- **Step 2 (fuel, bomb, preparation): calls the plan left open.**
  - *Fuel is charged by the unit made, not by the hour.* `$2,000 × the hour's rate` on ledger line
    `enrichment`, so a full load is the plan's $2.304M whatever the crew or funding (a flat charge would
    have made a half-crewed plant dearer and left the price band in `atomState.test.ts` untrue), and
    only while it works. It also waits when the treasury can't pay the hour (sandbox excepted) or defence
    funding is 0, and says so (`AtomSummary.fuelWait`). A plain `accrue`, no dice.
  - *Fuel is a gate, not a fuel.* Starting the bomb needs a full load but takes none, so a cancelled
    bomb leaves the fuel as it was, and the plant "holds fuel" (can't be bulldozed) for as long as it has
    any, until the bomb has left; then nothing is held and both buildings may be knocked down.
  - *Losses.* A finished plant destroyed with fuel in it halves the fuel once (an unfinished
    replacement, or a plant that never held any, costs nothing more); a silo destroyed clears the
    build, the bomb and the launch and keeps the fuel. Both hang on `Sim.removeCivic`, the one funnel
    (bulldozing is refused for what holds something, so this is damage, disasters and later the blast).
    Event `atomLost {what: 'fuel' | 'bomb'}`.
  - *What waits and what starts over.* The silo's build and a preparation wait (hours and instalments
    kept) for rules turned off, a blackout, no crew (a quarter) or no power (a half), as the fuel does;
    the plant also needs the nuclear plant running. Only a silo *closed* (damage or flood) sets a
    preparation back to nothing, a complete one too ("a prepared bomb waits as long as it likes" but
    cannot be left damaged).
  - *Instalments.* The bomb's hours are capped at what the instalments paid so far cover
    (`paid × 60`), so a missed instalment stops it exactly at the boundary, however fast the silo works
    and no hour is lost to it (the rest of the hour that crossed a boundary goes on past it once the
    instalment is paid; see the review fixes); the unpaid state is `bomb.waiting` (told once, event
    `bombWaiting`, as a project's `projectWaiting`). Money on ledger line `atomBomb`, bought-in materials on `warImports`,
    the launch on `atomLaunch` (labels added); the stores are taken first through the same
    `materialBill`/`takeStock` as a unit's (`unitBill` is unchanged, the goldens agree).
  - *The launch carries its target* (`prep {done, to}`, the plan had `prep {done}`): a launch is aimed.
    Aiming needs the city neither neutral nor a vassal and the neighbour not its vassal, plus the plan's
    open total war. At the end of the preparation the bomb leaves if the war is open then; if not (a
    ceasefire, a surrender) it stays prepared and **does not go off by itself when the war resumes**:
    the city sends it again with `launchBomb` (free, and it may name another neighbour in a total war).
    For a friend's city the bomb is prepared and held: nothing fires in this step (step 9 and 10 make the
    room's say), and sending it again is refused in words saying so.
  - *The flight is a seam.* A bomb that leaves for a computer neighbour sets `fired` and event
    `bombFired`, then calls `startFlight`, which is empty until step 3. The chronicle line the plan puts
    at "bomb ready" waits for step 6 with the `'atom'` chronicle kind it needs; `bombReady` is an event
    only for now. `first` (the achievement's fact) is set at completion in a city of its own, where no
    computer neighbour races yet (step 7 will ask); in a region it is the room's (step 10).
  - *Roles.* `buildBomb` and `cancelBomb` are `defence`, `cancelLaunch` is `war`; the host-only line for
    `launchBomb` comes first in `roomRefusal`, so every guest hears it whatever roles they hold.
  - *The test cheat `atom {stage, to?}`* sets facts only: every research tier from the plant stage on
    (past the gate; `none` leaves research alone), the buildings the stage needs finished (they must be
    placed: "Place the enrichment plant first"; a refusal changes nothing), fuel (none, half, full), the
    bomb half built with 7 instalments paid, `have`, a launch half prepared at `to` or the first computer
    neighbour, `fired` (now, or a game day ago for `spent`). It never touches money, rules or the war.
  - *The cross-browser script.* The four new commands need a war town with all 24 tiers, a plant and a
    silo, which is step 8's `atom` section; until then `tests/lockstep/scriptedTown.ts` lists them in
    `PENDING_KINDS`, `ALL_KINDS` leaves them out, and `determinism.test.ts` fails if the script ever
    uses one, so step 8 must empty the list. Every other list (`COMMAND_KINDS`, `CHECKS`, `SAMPLES`,
    `NEED`, the roles test) has them now.
  - *Tests are cheap by design.* One long run through the real clock (`atomChain.test.ts`, about 45 s);
    everything else plays hour by hour with `atomHour` on copies of one base town, crews set by hand, so
    the money is asserted to the dollar.
- **Step 2 review fixes (nine findings from two reviewers, six distinct).**
  - *A silo on no funding says so and pays nothing.* `siloBlock` now carries the funding wait the plant
    always had ("Defence funding is too low to run the silo"), so `AtomSummary.bomb.wait` and
    `.launch.wait` show it, `buildBomb` and `launchBomb` refuse in those words, and `bombHour` returns
    before an instalment that falls due is paid for hours that cannot go by. The two `rate <= 0` returns
    that stood behind it are gone (a crew of a quarter, power of a half and any funding at all always
    give a rate above zero).
  - *A launch held is told.* When a preparation completes and the bomb cannot leave (a ceasefire or
    surrender, a war that ended, a friend's city that is the room's to agree to) the city gets event
    `launchHeld {to, why}` once, and `AtomSummary.launch.held` carries the reason at all times: the
    `targetWhy` text, or the room's, and null when sending it would fire it. A ready bomb with `held`
    null is a bomb waiting to be sent again (nothing fires it by itself; call 7's deterrent). The
    "bomb ready" chronicle line is still step 6's.
  - *Undo and redo go through the same guards as the bulldozer.* `applyEdit` removes a building with
    `map.delete`, round `removeCivic`, so an undone placement of a plant holding fuel kept all the fuel
    and an undone placement of a silo kept the bomb with no silo. `atomUndoRefusal` (called in
    `Sim.undoRedo` before anything changes) refuses an undo that would take a whole plant or silo away,
    and a redo of a bulldozing that would, while `atomKeeps` says it holds something; a plant that has
    made nothing and a silo that holds nothing still come away as any placement does. (The undo's
    refund of the first stage's price is the ordinary undo of a placement; `refundShare` is the
    bulldozer's. The same hole exists for a base keeping a superweapon, M37's `baseKeepsSuper`; left
    alone here, as it is not M40's.) No invariant was added for "a bomb needs a silo": the three ways
    a silo goes (damage and the blast through `removeCivic`, the bulldozer, undo) are all guarded now.
  - *The cap on the bomb's hours loses no work.* The first version stopped `done` at the boundary and
    threw the rest of the hour away, so a crew of 0.7 lost up to 0.7 of an hour at each of eleven
    boundaries. `bombHour` now works through the hour in a loop: up to the boundary, then (the
    instalment paid, or the build waiting if it can't be) on past it with what is left. The build takes
    exactly `ceil(720 / rate)` hours at any rate; the hours still never pass `paid x 60`. The earlier test
    only ran a rate of 1.25, which divides 60 and so never crossed a boundary part-way; a mutation
    check (cap removed) now fails three tests.
  - *Fuel is charged on the fuel gained.* Charging `made x $2,000` against a fuel that is rounded to
    thousandths drifted by dollars at a rate that is not a whole number of thousandths (+$2,075 on a
    full load at 0.3333, +$8,444 at worst). The charge is now the whole thousandths gained times the
    price, so the sum is exact and a full load is $2,304,000 whatever the crew, power or funding, with
    nothing left in the carry.
- **Step 3 (flight, dome, impact): calls the plan left open.**
  - *Who is warned, and how.* `atomInbound(sim, sender, hours)` is the one door (the test cheat
    `bombIn {hours?, from?}` is the first caller; step 7's Hard rival and step 10's room are the others):
    the target's own sim fixes ground zero now and stores the bomb in `Atom.inbound`; the warning is
    given by `atomTick` on the next tick (flag `warned`, event `bombWarning` with who, hours, the homes in
    the blast, the shelter places and whether the dome would stop it), so a bomb loaded from a save is
    told once too. One bomb is in the air at a time: a second is refused to its sender, who may send it
    again. The page drops the speed to 1x on the warning if it is faster and never locks or unpauses it;
    the sound is the existing raid siren (the plan's `atomWarn` is step 11's).
  - *The clock.* The flight, the landing, the blast's slices and the hosted-battle wait all count the
    city's own ticks, not the war clock: the fair clock can hold the war clock for good, and a missile
    (or a wait that must end) must not be held with it. The dome's long downtime is the opposite, war
    hours (as its charge always was), so a held clock holds it. The plan's "12 war hours" for the battle
    wait is therefore 12 game hours from the tick the bomb arrived.
  - *Dome.* `bombStopped(sim)` is a pure read, `domeTakesBomb` the action. A blacked-out dome does not
    stop a bomb, even on its four-hour reserve (the reserve holds it up for a battle, not for a missile).
    Mode `super` stops it, mode `off` does not. The check comes before any wait, so a dome raised over
    a battle stops a bomb that falls during it, and goes on over the battle (the battle keeps its own
    pool; `lowerDome` leaves the downtime). `supersHour` counts `down` first, whatever else is going on
    (a blackout, a raised dome, no crew), and charging starts the hour after it reaches 0, so the wait is
    exactly `DOME.bombRecharge` = 1,440 war hours. `SupersSummary.dome.down` is the hours left.
  - *The blast's timing: one heavy thing a tick.* The first version did everything on the landing
    tick and cost 119 ms on the 110k bench city (taking a civic building away re-checks the lots round
    it, about 4 ms each, 45 of them inside the blast; the fires cost 10 ms). Now the landing tick does
    slice 0 (the nearest `ATOM.impact.slice` buildings, the ring's civic buildings closed, the roads, the
    trees and the crater: 7 ms), the next tick sets the fires (11 ms), and from the one after the civic
    buildings inside come down `civicsPerTick` (3) a tick, nearest first (5 to 14 ms); the later slices
    of buildings are dealt at minute 1 of an hour (a quiet one), never twice in the landing hour. All of
    it is read from the city each time, so it resumes from a save and is idempotent. `Impact.fires`,
    `razed` (every building inside levelled) and `over` (and the civic buildings gone too) mark the
    stages. A second bomb that lands while a blast is still being dealt out waits for it (after its own
    dome check). The finished blast stays as `Atom.impact` with the buildings levelled and the residents
    gone, for the card; a later bomb replaces it.
  - *Ground zero.* The densest window of `ATOM.impact.window` (8 cells of 64 m) by the `pop` of every
    active building, as `cityCentre` weighs them (so a downtown of shops counts, not only homes), its
    centre; ties to the lowest cell, north first and then west; a map with nobody on it gives its middle.
  - *What the blast does.* Civics whose centre is inside 450 m are removed (`removeCivic`: a base's units
    and orders go with it, a plant or silo lose what they hold) over the first minutes; out to 1.5 times that they close for 72
    hours through the war's own `damageCivic` (so Repair crews shorten it). Roads reaching into it close
    for 240 hours, except the regional highway (the city's lifeline, as the war's craters spare it).
    Trees go to 1.6 times the radius, and the crater joins the meteors' list, fading with theirs. Fires:
    a building between 450 and 675 m catches fire with chance `ATOM.impact.fireChance` (0.7) falling
    linearly to nothing at 675 m, on a die seeded by the game seed and that building's id, so no order
    or shared stream matters; at most 400, nearest first.
  - *What a landing at a computer neighbour is.* Its people, forces and defences are multiplied by 0.4
    (rounded), its relation is -100, `RivalNeighbour.fallout` is 1 (a direct hit; step 4's level), and
    the war score swings +60 through `scoreIntel`, which is the war's own scoring for a strike that is
    not a battle: in an open war that is the score at which the neighbour capitulates, so a bomb ends a
    war it was fired in (a ceasefire by then, or a war over, swings nothing). The allies' -40, the ended
    pacts and the sanctions are step 6's, from `atomFired`. A flight aimed at a friend's slot lands
    nothing here (its own sim does that, step 10); one at a neighbour that is gone lands nothing.
  - *Approval.* `raidMood` takes the lower of the raid's dip and `bombMood`: the same formula (the
    share of nearby residents the shelters can't take) at 0.08 instead of 0.04, in full while the bomb
    is in the air, fading over three days from the landing; a stopped bomb leaves none.
  - *No battle begins while one is in the air.* `raidsHour` decides no raid (before it draws a die),
    `raidsTick` holds a raid that is due an hour at a time, the `raidIn` cheat refuses, and
    `resolveBattle` answers a friend's battle with `BATTLE_BUSY` (the page offers it again), watch
    modes excepted. A raid already on its way goes on after the bomb has landed or been stopped.
  - *Seams and what was left.* `atomFired(sim)` (called when the bomb leaves for a computer neighbour;
    step 10 adds the friend's way) for step 6, `startFallout` and `startWinter` (called when the blast is
    over) for steps 4 and 5, all empty. The chronicle line waits for step 6's `'atom'` kind. Events
    `bombWarning`, `bombStopped`, `bombLanded` (the landing tick, for the flash) and `atomImpact`
    (the blast over, with who left and what fell; for the firing city, who it fell on).
    `AtomSummary` gains `inbound` and `impact`, `WarSummary.incoming` a `kind` ('raid' or 'bomb') and a
    bomb's ground zero (the chip says "Atom bomb from X"; the raid tip and the war map's raid token
    ignore a bomb). The achievement `underTheDome` is "stopped at least one" (`ACHIEVEMENTS` has 13).
  - *Tests are deliberately cheap.* The scripted town is only 750 m long, so the blast's rings are made
    by moving ground zero by hand in a test (the densest-district rule is tested on its own) and the
    multi-slice behaviour by lowering `ATOM.impact.slice` for a test; `atombench.ts` is the 400 on the
    110k city. Mutations checked: no distance order, no cap, fires from a shared stream, charging while
    down and ignoring a blackout each fail a test.
- **Step 3 review fixes (seven findings).**
  - *Calls for help at fallen buildings are called off.* `impactSlice` deletes the open incidents (an
    emergency or a crime) of the buildings it levels and lets their responders go (`ref = 0`), as a missed
    call does; `incidentsTick` itself is untouched (a house burnt down by a fire keeps its old behaviour,
    and the peace golden with it). Before, each open call ran out its clock over the rubble and wrote a
    `death` ("An ambulance could not reach a patient in time"), a `crime`, or an ambulance arrived and
    wrote `patientSaved`, for ten game hours after the landing.
  - *The rail link and the region's great work stand.* The blast leaves the regional rail link's junction
    and Sunfield Commons alone (`endures`: `railLink` or `regionProject` civic defs), closed for the
    roads' 240 hours instead of taken: a bulldozer is refused the one and the city can never place a
    second link, and the room latches the other as built for good, so a lost one could not be put back
    and its power share would still be paid. A meteor can still take them (as before); the bomb is not
    a disaster and must not leave a half-state on purpose.
  - *The blast is bounded by cost as well as by count.* Fires are set `firesPerTick` (120) a tick from the
    tick after the landing, nearest first, with the place reached kept in `Impact.fireAfter` (distance and
    building id) and the number lit in `Impact.lit`, so the next tick carries on, a fire put out in
    between is not lit again, and the total is still `fires` (400); `Impact.fires` is set when the last
    is done. Civic buildings come down at most `civicsPerTick` (3) a tick and no more once the lots round
    those taken (the cells in `removeCivic`'s re-check box, a hash query: deterministic, about 1 ms to
    100 cells on the 110k city) come to `civicCells` (500; a nuclear plant alone is about that), and
    always at least one, so a big one is never put off. atombench: the landing 7.1 ms, the fires 11.1 ms,
    the civic ticks 3 to 8 ms each (before: up to 24 ms), the worst atom tick 11.1 ms.
  - *Slices count hours.* The next slice needs a later *hour* than the landing's, not a later tick, so a
    landing on the top of an hour deals its next slice at the next hour's minute 1 and never on the tick
    that sets the fires. And a flight (hours > 0) never lands on minute 0 of an hour: `atomInbound`
    makes it a minute longer when it would (that tick is the day's heaviest: a month closes and the
    utilities run; a bomb a computer neighbour fires at a month close always lands there). A bomb due
    at once (`hours: 0`, the cheat) is not moved.
  - *The `atom` cheat's `spent` is spent.* Stage 8 sets `fired.landed`, so the next tick does not strike
    the neighbour it names (a stage meant for checking gates and cards was cutting a rival's people by
    60 % and swinging an open war).
  - *The dome inspector says it is down.* `domeStatus` (`src/ui/warView.ts`, pure, tested against the
    summary) reads "Down for 50 days more" while `dome.down` counts, then Charging, Charged or Raised;
    the blurb says what a bomb costs it, and the pre-battle notice says it is down rather than "0 %
    charged". (`warHours` moved to the same file; `Research.tsx` still exports it.)
  - *Tests for what the blast does to a base, a plant and a silo* go through the real `removeCivic`
    (a bare delete fails them): units and orders gone and the books straight for days after; a silo in
    the blast loses the bomb, the build and the preparation; a plant halves the fuel.
- **Step 4 (fallout, the computer-neighbour half): calls the plan left open.**
  - *The dose.* The effects read one number, `dose = min(1, ground + 0.5 × air)`: the ground is what
    stays and the passing cloud counts for half. The bans read the ground alone ("the ground is at or
    above 0.2"). Sickness is `+0.04 × dose` new cases per resident per hour, on top of `HEALTH`'s and
    outside the Healthy living policy (a policy about habits does nothing for radiation); the home's mood
    term "Fallout nearby" is `−0.6 × dose` (shown from 0.005, homes only, as "Tired of war" is); work is
    `1 − min(0.6, 1.2 × dose)`; land value `−0.6 × dose`. All in `FALLOUT.effect`; each has one reader
    that returns exactly 1 or 0 with no raster, so no hash of a city without fallout moves (the goldens
    and the v31 fixture pass unchanged).
  - *The plume leaves less on the ground than the plan's first numbers did.* `air.deposit` is 0.02, not
    0.05, and the snap floor 1e-5, not 1e-4. At 0.05 the plume laid 17 % of the strike's mass on the
    ground along its way (a 1 km tail of 0.06 to 0.09 that moved the ground's centre of mass 60 m in
    three days and made every home downwind ill for a decade); at 0.02 the tail is 0.035 to 0.045 a kilometre on, "a little".
    The floor was lowered because a thin stream from a neighbour deposits about 1e-4 a update, which the
    old floor snapped away each time. The core's 18.6 years do not depend on either.
  - *A computer neighbour's fallout drifts back in as the air's boundary condition,* not as a source
    along the edge: the semi-Lagrangian step reads `FALLOUT.town.inflow (0.006) × the neighbour's level`
    for any sample beyond the edge on its side (the north neighbour beyond row 0, and so on; corners go
    to north and south). So it comes in only while the wind blows from that side, in the share the
    wind's component gives, with no striping, and a city whose wind blows away from a bombed neighbour
    never gets a raster (`falloutDue`; the first stream in is what makes it). Measured with a neighbour
    at 1.0 and a wind from its side: ground about 0.03 along the stream after ten years (0.02 to 0.03
    for the next ten), never near the ban; a thin haze, not a second strike. The neighbour's level halves
    every eight game years, so the stream does.
  - *A trickle is haze.* Less than 1 unit of air crossing an edge in one update (`edge.trickle`) is
    cleared but not counted. Without it the stream passing through the city (about 0.2 an update) was
    counted at the edge it leaves by and fed a third town: a bombed west neighbour lifted the south
    neighbour to 0.26 through the city's own accounting, more than a strike in the middle sends (the
    probe showed it). A plume is tens to 190 an update, a stream 0.2. The friends' half (step 10)
    inherits the rule: `out` only grows by clouds.
  - *Edges are open only to the wind.* The two outermost rows or columns of air are cleared and counted
    only on a side the wind blows towards (the east sink likewise). Clearing every update on every side,
    the plan's wording, counted a stream that had just come in as leaving again and fed the neighbour's
    own level back up to 1.0 for ever (the probe showed 882 "out" in twelve years from a neighbour that
    should have faded to 0.35).
  - *Numbers from the probe* (`scripts/dev/fallout.ts`, seed `f`, a strike in the middle of the map; the
    table is in the step's summary): the core reopens after 18.6 game years (11.1 hours of play), the
    closed area (0.2 and up) is 1.02 km² at the start and 0 at year 19, a neighbour on the downwind side
    gets 0.27 to 0.28 from a middle strike (0.12 to 0.20 where the wind splits between two edges) and
    0.33 to 0.47 from one 300 m from its edge, then halves every eight years (`town.scale` 400,
    `town.share` 0.6); 25 years of updates take 1.7 to 1.9 s, 0.7 to 0.8 ms an update.
  - *Neighbours' levels are rounded to a millionth and a trace is dropped.* `rival.fallout` is kept to
    1e-6 (the old rounding to 1e-4 swallowed a trickle: 2e-6 an update never added up) and its key is
    deleted below 0.005 at the month's fade, so a neighbour a trickle once touched is as it was.
    `regionMonth` takes the growth drag (`town.drag` 0.01 × level) as a value added to the sanction's
    before the same expression; the dice (`rng.region`) are rolled exactly as before.
  - *Bans.* `zone` skips closed cells (clearing a zone is always allowed) and, if every cell the brush
    found was closed, says why and paints nothing (`info.closed` counts what a mixed brush left);
    `checkPlacement` refuses on the worst of the footprint's nine points (a move too), after the
    water and slope checks and before the building's own requirements, so the words are the same
    whatever else is wrong; `growthPass` skips a lot when any column's first cell is closed (before
    the dice, so a city with fallout draws less from `rng.growth`, which is nobody's golden); the
    hourly lifecycle treats closed ground as heritage (no retooling, no upgrading, `good` reset).
    `cellStaticValid` and `revalidate` are untouched: buildings on closed ground stay, their people
    leave on their own (mood), and a ruin there is not rebuilt. An abandoned building may still be
    reoccupied (it is not new building).
  - *The refusal's years* come from the decay alone, `8 × log2(ground / 0.2)`, rounded, at least one
    ("about 1 more game year"); the spreading and what the air adds are ignored, so it can be a little
    out, always on the side of "sooner" for ground nearer the edge of the closed zone.
  - *Clean-up.* `cleanFallout {x, z}` (`defence`) is refused when there is no raster, when the ground
    within 128 m is under 0.02 ("clean enough"), when three crews are out, when one is within 64 m, and
    when the treasury is short (sandbox lets it run short, as other price checks do); the crew's hours
    are counted in updates (96 h = 32), and when it is done every cell within 128 m has its ground
    multiplied by 0.5 (the air is left to the wind), event `falloutCleaned`. A city that has not
    researched Repair crews (`logistics2`) pays twice and the job is marked `relief`; the price is the
    ledger line `cleanup`. Not undoable (it is a hire, not a placement).
  - *The map.* `radiation` is the `hazard` ramp's three bands in one value: air alone 0.1 to 0.25,
    open ground with fallout 0.3 to 0.55, closed ground 0.6 to 1, and the rim of the closed ground 1
    (the outline). The maps menu offers it only in a city with war on. A pointer over the map asks the
    `fallout` query (one question in flight, the last position wins) and a small tooltip follows it:
    "Fallout 0.34. Closed for about 6 more game years (4 hours of play)", "…Open for building", or
    nothing under 0.005. The query also carries the summary (closed area, peak, crews, price) for the
    war room's Bomb tab and the clean-up tool, which come with step 11.
  - *Saves, hashes, checks.* `SimState.fallout` is `{ground, air, out, seen, jobs}`; `seen` is empty
    until step 10 (a friend's plume totals). The checksum adds the rasters' sums, the three counters and
    the number of crews when the raster exists; `partHashes` already cover any key. `checkInvariants`
    scans the rasters once an hour (they change only at an update or a strike), finite and in range.
  - *Left for the steps that own them:* the friends' half (`friendFallout`, the report's `plume`,
    `seen`) is step 10; the clean-up tool's UI, the Bomb tab's fallout block and the radiation tint in
    3D are step 11; the cross-browser `atomSim` section (which uses `cleanFallout`: it is in
    `PENDING_KINDS` with the bomb's four commands) is step 8.
- **Step 4 review fixes (eight findings from the reviewers, six distinct).** These override the step 4 block
  above where they differ.
  - *The air that leaves the map is counted by the flux, not by a band of rows.* The old `edges()` cleared the
    outermost two rows or columns after the step and counted what lay there. The wind moves the air four cells
    an update, so a parcel that started in the two rows behind the band was carried past the edge without ever
    standing in it, and only about half of a plume reached `out` and the neighbour (a probe with no decay, no
    deposit and no spreading counted 32 of 64 units on every seed). The count is now `carriedOff`: each cell's
    air goes to the point the shift sends it and is shared over the four cells round it with the very weights
    the bilinear step reads back with, so the share whose cells lie beyond the north, south or west edge is
    exactly the mass the step drops (corners to north and south; the east edge is a sink, not counted); the
    same probe now counts 62.4 to 64 of 64 on all seven seeds, wherever the cloud sits. `FALLOUT.edge.rows`
    is gone. Because `out` and the neighbour's fallout were tuned on the lossy count, `town.scale` went from
    400 to 750, which restores the numbers the step 4 block gave (a middle strike gives the downwind
    neighbour about 0.28, one 300 m from its edge about 0.41); `out` itself is now about twice what that
    block's table printed (356 for a middle strike on seed `f`, not 190). Step 10's report `plume` reads
    `out`, so a friend now receives the whole cloud. Step 10 must also drop a friend's plume only when the
    receiver's own wind blows from that friend's side, as for a computer neighbour: air put on the strip
    facing a friend while the wind blows towards it leaves by that edge at once, and now would be counted
    back to the sender as `out`.
  - *A neighbour's stream is never counted as leaving.* `edge.trickle` (a floor of 1 unit an update) is
    replaced by a floor on the air itself: air thinner than `town.inflow` (0.006, the thickest stream a
    neighbour at level 1 can send) is haze and is not counted. That holds wherever the stream goes (60 seeds
    by 3 sides, 96 cities with a stream in, 40 days: no unit counted on any side, where the band clearing
    counted 1 to 2 units on the side the stream came by in 7 cases, and a flux count with the old floor
    counted up to 6 units on another side in 7 more, because a stream is 3 units an update where it comes in).
    A plume is hundreds of units in cells far above the floor, so it loses under 1 %. Cleared air is no longer
    a thing: nothing is zeroed at the edges, the mass just leaves.
  - *Fallout does not call an ambulance.* `sicknessRate` still adds the fallout term (it drives `b.sick`),
    but the hourly emergency chance reads `usualSicknessRate`, the same expression without it, through the new
    `emergencyChance`. Under a plume the emergency rate had jumped (35 `death` events in three game days
    without fallout, 158 at ground 0.25, 213 at 0.6 on the lab town), each unanswered call a resident gone
    with the "ambulance could not reach a patient" line, which is the casualty feel the step 3 review took out
    of the blast. The slow sickness stays (its effect on the home's `sick` and the move-outs), so the plume
    still costs people, quietly. No hash moves: with no fallout the two functions are the same expression.
  - *The zone tool says what the sim said.* A brush that found only closed ground, or part of it, now shows a
    toast with the sim's words and the error sound, once for a drag (a stroke dispatches every radius/3
    metres); a shift-click on a road says it every time. The sim's mixed result carries `info.closedWhy`
    beside `info.closed`. Any other refusal of the zone command (no road there, a shared city's rules) is
    shown the same way, which it was not before.
  - *The legend's pale end is "Thin haze", not "Clear".* The pale yellow means air with nothing on the ground,
    as the band list says; ground with no fallout is not tinted.
  - *The map's tooltip works by touch.* A tap (a touch or pen that comes up within a click's slop of where it
    went down) on the fallout map reads the spot, the tip sits above the finger and stays until the next
    touch; a touch that starts clears it, a drag (a pan) reads nothing, and a finger's moves no longer ask the
    sim anything (a mouse and a hovering pen still do).
  - *Tests that could not fail now can.* The move-out test compares runs with the mood and the sickness
    switched off one at a time at ground 0.15 (below the ban, so growth and land value are alike in all four);
    freight is tried with one matching round on two copies of the freight town with no time between them, so
    only `runFreight`'s two hooks can differ (industry, shops, and homes, which must not); the specialisations'
    income is tried on a town with a freight hub and a research park (`industrialJobs` is now exported). Each
    was checked by taking its hook out and seeing the test fail. The edge and stream tests fail on the old
    band clearing. `tests/war/atomFalloutTools.test.ts` drives the real `ZoneTool` and `OverlayController`
    with a stand-in game.
- **Step 5 (nuclear winter, the sim half): calls the plan left open.**
  - *Where a winter begins, and its name.* `startWinter(sim, id, depth?)` (`weather.ts`) is the one door, once
    for each `id`. A city struck in its own sim starts `self:n` when the blast is over (`n` its `boom`, so
    `self:1`, `self:2`); the firing city, when its bomb lands on a computer neighbour, starts `self:0` (it
    fires one bomb ever, and `boom` counts bombs that fell *in* a city, so it is not raised). A flight at a
    neighbour that has gone lands nothing and starts nothing. The room's `slot-n` ids and `friendWinter`
    (step 10) call the same function. **Seam for steps 9 and 10:** the firing city against a computer
    neighbour does not raise its own `boom`, so the room's rule "a report whose `boom` rises" does not reach
    a friend of a city whose bomb fell on a computer neighbour; if that should chill the friends too, the
    report needs a landed mark to diff (the firer's `fired.landed`), not a new message.
  - *Depth.* A first winter is depth 1; one that begins while another is in force (begun and not yet run its
    course, `winterInForce`: the first tick of a winter counts, though its depth is still 0 then) is
    `WINTER.later` (0.5); one that begins after the world has recovered is a first one again (1).
    Winters add, to at most 1.5; a depth asked for is held to the cap. The list is kept for good (an id
    must stay applied once, however late a repeat arrives), a few bytes a bomb. Linear rise, hold and fall
    (`winterShape`, plain arithmetic).
  - *Same dice, same days: a winter moves no spell's end.* The plan's "the same draws" would still have
    drifted: a spell's length comes from its kind's range (rain 4–12 hours, snow 5–14), and rain made
    snow by the winter would end at another hour, so every later spell would begin in another season with
    other weights (clear is 3 draws, anything else 4) and the streams would part. A spell's length is now
    that of the weather the *calendar* would have brought (`lasts`, the old rule, unchanged for a city
    with no winter), and the winter changes only what it is and how cold. So the weather's dice are in
    the same state at every tick of a year with a winter or without, and every spell ends on the same
    tick (tests step a year tick by tick with one winter and with two). `riverFlood`'s dice follow the
    river, which a winter does change (frozen snow does not melt into it), so a city with disasters on
    draws there as the river dictates: that is the weather's value changing, not a draw added. **The limit
    of "a winter draws nothing":** `riverFlood` draws on `rng.weather` every hour the river is over
    `WEATHER.floodRise` (1.2 m) in a city of 1,500 with disasters on, and a winter keeps the river down
    (snow adds no runoff), so such a city and its winter-free twin part streams from the first hour the
    twin's river is over the line; every spell drawn after that comes from another point of the stream
    (see the review fixes below).
  - *Readers.* `monthMean` is the calendar's mean less `18 × depth` before the seasons-off return;
    `solarShare` is × `1 − 0.55 depth`; `nextSpell` turns rain and storms into snow at the calendar mean
    less the chill up to `1 °C + 6 × depth` (July rain falls as snow; in a seasons-off city too, so
    "no snow spells" is the weather-off city's, which has no spells at all); a heatwave drawn at depth 0.25
    or more comes as a cloudy spell with its offset held to the usual (`WINTER.noHeat`), after its draws.
    A storm that falls as snow is a blizzard, as before.
  - *Heating needed no new cap.* Heating reads `weather.mean` through `weatherUse`, whose `cold` share is
    clamped to 0–1 (saturating at −10 °C), so a zone asks at most `1 + its heating` (1.6, 1.4, 1.2 times)
    however deep the winter. That is under 1.3 times the coldest January of any climate (the alpine
    January already saturates it) and far under the plan's "twice the January peak"; a test holds both
    (the factors in every climate, and a served town's whole demand), and the probe prints the ratio.
    Nothing was added to the code for a cap that cannot bind.
  - *The forecast tells the truth about the winter.* `winterOutlook` takes the deepest the winter gets from
    the coming winter season's start to three months later (`maxWinterDepth`: a piecewise-linear sum, so
    the ends and the breakpoints), and counts on `winterSky(depth)` (the sun that much weaker) and
    `coldestDay(w, depth)` (that much colder); a winter over by then changes the outlook not at all
    (`toEqual`). The test checks the other direction too: in the hold, a snowy January's actual solar
    output is the forecast's, and the actual demand at the coldest spell is its need.
  - *Neighbours.* `regionMonth`'s drag is `0.008 × depth` added to the sanction's and the fallout's, read
    from the city's own clock for every computer neighbour (a friend's city grows on its own machine).
  - *The page.* The summary carries `winter` (0 to 1, for the look), `winterDepth` (to 1.5, for the words)
    and `winterYear` (1 to 6, from the oldest winter in force), and not the list. `worldLook` blends the
    season's colours towards winter and lifts the snow to `0.9 × winter` in any month, and the renderer
    greys the sky to `0.6 × winter` overcast (the existing cloud grade, so the light and shadows follow);
    photo mode's own season or weather wins over it. The badge `winter-badge` ("Nuclear winter, year 2 of
    6, -7 °C") sits beside the weather chip rather than in it, because the chip's label is hidden on a
    narrow bar; it has a short form ("Winter 2/6") for the narrow and wrapped bars and opens the weather
    panel, whose lines gain the winter's. The energy advisor says "Solar is down 55 %; heating is up: homes
    use 60 % more power than in mild weather", or only heating without a solar plant, from depth 0.05, and
    each half only while it is so (see the review fixes below).
    The event `nuclearWinter` gives one notice. Screenshots come with step 11.
  - *Saves and checks.* Nothing to migrate: the key appears with the first winter, the checksum adds the
    winters only when there are some (the temperature is hashed already), `partHashes` see the weather
    part change, and `checkInvariants` holds each to a start in the past, a depth in (0, 1.5] and an id
    of its own. The page's weather summary is cached by the hour *and* the number of winters.
  - *The probe* `scripts/dev/winter.ts [months] [seed] [presets]` follows the test town (a depot, three
    ploughs) in each climate with and without a winter that begins in June; the table is in the step's
    summary. Nothing absurd: demand saturates at 505 MW (1.03 to 1.19 times each town's January peak,
    1.29 times its own control at worst), snow lies at 1.0 in the cold months and thaws once the mean
    is above freezing (never piling past the cap), three ploughs keep the busiest roads clear as in a
    normal alpine winter, population is unchanged, and the winter fades out by its sixth year.
  - **Review fixes (step 5).**
    - *Same-tick winters.* Whether a winter is "in force" for `startWinter` was `winterDepth > 0` at the call,
      and a winter's depth is 0 on its first tick, so two ids applied in the same tick were both depth 1
      (1 + 1 + 1, held to 1.5) while the same ids a tick apart were 1, 0.5, 0.5. Step 10's returning player
      takes the room's ids in a row on one tick, so the two would have risen at different speeds and held the
      cap for different lengths. `winterInForce(w, tick)` (begun, and `WINTER_HOURS` not yet passed) is the
      test now; the same tick and a tick apart give the same depths. A winter that has run its course is
      still a first one again.
    - *The advisor says what is so.* The "Nuclear winter" line was 'heating is up: N % more' from depth 0.05
      in any month, and N was the whole residential factor: 0 % in a warm month at a faint depth, and
      cooling in a heatwave. The solar half is said when the city has a solar plant, the heating half only
      when the day's mean is under `WEATHER.heatBelow` (14 °C) and the homes really use more power; with
      neither there is no line (a faint winter in July, without solar, has nothing to tell a city).
    - *The tooltip says what is so.* "...and even summer rain falls as snow" was added at any depth. The
      weather summary now carries `winterSnows` (a winter in force, and the month's mean less the chill at or
      under `snowLine(depth)`, the same `snowLine` that `nextSpell` turns rain into snow by), and the line
      names only the parts that round to something: a degree or a percent that rounds to nothing is left
      out ("Nuclear winter, year 1 of 6: ash dims the sky." alone at the very start or end), "even summer
      rain" only in summer. A temperate July needs depth 0.75 or so for its rain to fall as snow; at half
      depth July rain is rain, and a test steps a year of spells at 0.5 and 1 to hold the flag to the draws.
    - *Data maps read under no winter.* `renderer.ts` zeroed the weather's kind and strength for a data map
      but left `winter`, so the sky stayed grey and the sun cut by 0.57. `frameLook` (render/weather.ts, with
      `photoWeather` and `overcastOf` moved there from the renderer so the pieces can be tested without
      WebGL) clears `winter` too. The season's colours and the snow cover a map is drawn on stay the ground's.
    - *Tested.* The renderer's overcast floor (`overcastOf`, and a headless `WeatherRenderer.update`), the map
      case, photo mode's override and the badge's text (`winterBadgeText`, which TopBar now uses, so the
      visible-only-in-a-winter condition is the one tested) are in `atomWinter.test.ts`. What no test here
      can reach is the badge's CSS (the short form on a narrow or wrapped bar) and the picture of the grey
      sky and the snow: those are step 11's screenshots and narrow-width check, as before.
    - *`rng.weather` and the river floods (a limit, not a bug).* The step's claim and its tests ("the weather's
      dice are in the same state at every tick of a year") hold with disasters off, and in a city with them on
      for as long as its river stays under the flood line (they use `Sim.create({ disasters: false })`). Over
      the line, `riverFlood` draws on `rng.weather` each hour and the winter keeps the river down, so the
      two timelines part there. It is not a cross-machine determinism problem (every sim with the same
      winters has the same river and draws alike), and moving the flood draw to a stream of its own would
      change the weather of every city that floods, in peace as well (phase 5 leaves peaceful play as it
      is), so it stays. A disasters-on test
      holds the limit exactly: a plain city in a long storm and a twin under a deep winter in the snow, whose
      streams part only when the plain river passes 1.2 m, while the winter city's river and stream never
      move.
- **Step 6 (the world reacts, the sim half): calls the plan left open.**
  - *One accessor for the reputation.* `reputationOf(sim)` is the figure everything reads (`weigh`,
    `sanctionCause`, the war room's summary) and `reputationChange(sim, delta, cap = 100)` the only code
    that writes it: the fall for a declaration (the sim's and the friends'), a broken pact, a spy caught,
    and the monthly mend (which passes the cap `start`, so it stops where it always did). While
    `Diplomacy.pariah` is set `reputationChange` does nothing (no rise ever applies; a fall has nowhere
    to go) and `reputationOf` says 0 whatever the field holds. `makePariah` falls to 0 through the
    accessor and then sets the mark, once. A grep test reads `src/sim` and fails if any other code
    reads or writes `.reputation` (the data constants `DIPLOMACY.reputation` and the like are numbers).
    `checkInvariants` holds a pariah to a raw 0 and a past tick. `DiplomacySummary.pariah` carries the
    mark to the page.
  - *The world's turn is `atomWorld.ts`, called from `atomFired`.* Every computer neighbour's feeling
    falls: the target's to -100 (as the landing sets it later), its allies' by `ATOM.world.allies` (-40),
    **every other neighbour's by `ATOM.world.others` (-40, not in the plan)**. The plan's waivers (the
    aggression floor, the 0.5x forces ratio, no cooldown) all sit behind the old test that a neighbour's
    feeling must be at or under `RAIDS.hostile` (-25) to declare at all, and a neighbour the city had
    never wronged sits at 0 or higher: without a fall for the others the pariah would be declared on only
    by the target and its allies, and "anyone may declare a total war" (the card's words, call 20) would
    be false. (The relation test was first kept, so that a neighbour fond of the city did not declare;
    the review overturned that: see "Step 6 review fixes" below. The fall for the others stays.)
  - *Which pacts end.* The pacts of friendship: non-aggression, alliance and defensive pact, through
    `endPactsWith` with no breach (nothing is broken, and the city's word is nothing already). A
    ceasefire, a treaty's tribute, a demilitarised zone, an occupied district, an embargo and a trade
    agreement stand: they are the settlement of a war, not a friendship, and ending a ceasefire would
    reopen a war the bomb's firer did not choose to reopen. A friend's pacts are the room's (step 9).
  - *The sanction.* `sanctionCause` returns `'bomb'` first, before the neighbour's own ally and
    reputation tests; `sanctionsPass` takes the bomb ahead of `'broke'` and imposes it with or without
    something to cut (`sanctionsOnBomb`, called at once from the world's turn, so the Trade tab and the
    notices are right on the day, not at the next month close). It never lifts while the mark stands;
    only a neighbour that has fallen to the city (a vassal, the city's own) is outside it, as for every
    cause.
  - *Declaring on a pariah.* In `computerMoves` the pariah branch replaces the three checks and the
    cooldown with a forces ratio of `ATOM.world.ratio` (0.5) and a chance made with
    `max(aggression, ATOM.world.floor)`; the scale is total whenever the region allows it (the usual
    2.5x lead is waived too: a half-strength city is not declared on for a "limited" war); the reason is
    "We will not stand for the atom bomb". Everything else (pacts held, the `caught` doubling, the die
    that is drawn, one declaration a day) is as it was, and for a city that is not a pariah the code is
    the old code, line for line and die for die (the goldens and `difficulty.test.ts` agree).
  - *The deterrent.* `atomDeters(sim)` reads the facts (`have` or `prep`, no `fired`) rather than
    `atomStage`, which looks for the buildings in a loop. `computerMoves` takes scale `war` for a declaration
    on such a city, and for a vassal's rising too (both are a computer neighbour choosing its war), and
    `weigh()` adds `ATOM.deter` (15) to peace, a ceasefire and the three pacts of friendship, and to
    nothing else (an embargo, trade, money terms and territory are not about fear).
  - *The protest is `bombShame` and `homeShame`, not `bombMood`* (the dread of a bomb on its way holds that
    name in `atom.ts`). Both run on the city's own game hours from `pariah.tick` (the people's mood, not
    the war economy's: the region's fair clock can hold the war clock for ever, and a held clock
    must not hold shame), in a straight line over 720 game hours from -0.30 to -0.05 (approval) and
    -0.25 to -0.06 (homes), and **stay** at the second figure: the plan's "easing to" read as a lasting
    floor, "a record that stays". The home term is a happiness factor, so it also lowers the city's
    approval (the residents' mean): the protest costs more than its -0.30. Both are exactly 0 for a city
    with no mark, the cheer term is added last so the sum is bit-identical, and the factor is listed
    only at -0.001 or lower.
  - *The chronicle.* Kind `atom`, refs `ready`, `fired:Name`, `landed:Name`, `hit:Name`, `stopped:Name`
    (`atomEventText` in `src/data/atom.ts` says them). `ready` is written when `bombHour` finishes the bomb
    (the stage cheat sets facts only and writes none, as `finishStages` does not), `fired` from the world's
    turn, `hit` and `stopped` at the landing tick (not when the blast is over, so a save made mid-blast
    already has it), `landed` when a bomb of the city's falls on a computer neighbour. `chronicleEvent`
    drops the oldest event that is not an `atom` one; with none in the ring it is the old splice, so no
    other city's ring moves.
  - *The warning to a friend.* `declareWarning(neighbour)` (`src/client/friendsWar.ts`) reads
    `PlayerNeighbour.atom.stage` (the field is declared now as `{ stage }`; step 9's report fills it and
    widens it) and asks for ready and preparing alike, in the plan's words. The declare form puts it as a
    question only when the scale chosen is total (a smaller war cannot be met with the bomb), with
    "Declare anyway" and "Not yet" (`Asked.no`, which was fixed to "Keep the city's word"), and
    `FriendSummary.atom` carries the stage to the form.
  - *The seam for step 9 and 10.* `worldTurns` changes computer neighbours only, and reads the target's
    record by id; a friend as target changes nothing here, and the room flags the sender from its report's
    `fired` (step 9). `atomFired` is called with `fired` already set, so the friend's way in step 10
    needs only to set it first.
  - *What the protest costs, measured* (the 2,600-resident test town, the mark alone with no bomb, same
    dice for the control): approval 0.57 → 0.14 and population -32 % after 3 game months (-34 % at 2, the
    worst), -35 % at 6, -20 % at one game year and -10 % at two; abandoned buildings 53 → 124 in the first
    two months. The plan's tests ask for 25 points and 8 %, which this clears by a wide margin because the
    two terms add (the home term lowers the mean the approval is made of) and a home at 0.55 happiness
    loses a quarter of its occupancy at once. The figures are the plan's (`ATOM.shame`); if the balance step
    finds a quarter of a city leaving in the first game days too hard, the lever is `ATOM.shame.home.start`.
  - *Tests* (`atomWorld.test.ts`, 27, about 45 s): the town is `labTown(0, { length: 800, streets: 7 })`
    with every tier, a plant, a silo, a dome and a total war on the first rival, pacts and a deal with the
    other two. The test town tops out at 2,600 residents, under `RAIDS.minPopulation`, so the declaration
    tests lower that bar for their own run as `raid.test.ts` does (`lowBar`); a control without the mark
    shares every one of those runs and must not declare. Mutations checked: the pariah branch of
    `computerMoves` off, the guard in `reputationChange` off (also caught by the invariant), the sanction
    needing ties, the chronicle's atom exemption off, the cheer term off and the home factor off each fail
    their tests.
- **Step 6 review fixes (five findings; the decisions behind them).**
  - *No way out by neutrality.* `setNeutral(on)` is refused for a pariah ("A city that fired the atom bomb
    can't be neutral"), and `worldTurns` drops a neutral stance already held when the bomb leaves (the sim's own
    launch refuses a neutral city, but step 10's way for a friend sets `fired` after a wait in which the city may
    have gone neutral). Neutrality was the one shield that survived the pariah branch of `computerMoves`
    (and cut raids to a quarter in `raidStance`); with it gone neither reader needed a change.
  - *No new friends.* `termsRefusal` turns away any term of `FRIENDSHIP` (non-aggression, alliance, defensive
    pact; now exported from `diplomacy.ts` and shared with `atomWorld.ts`) while the mark stands, in a city's own
    proposal, a neighbour's, a counter and the cheat alike. A ceasefire, peace and the money terms stay open: they
    end a war, they are not a friendship. `worldTurns` drops friendship proposals waiting at the launch (the
    city's own would only have lapsed at the answer; the neighbours' could not have been accepted), and the
    neighbours' own offer of a non-aggression pact (honourable and cautious, at 30 or more) is not made to a
    pariah. A new pact would also have counted as binding in `computerMoves` and held that neighbour back.
  - *The feeling no longer gates a declaration on the pariah.* The first reading kept `relation <= RAIDS.hostile`
    (-25) for the pariah and only lowered every neighbour by 40: a neighbour the city had made friends with
    (alliances need 40, defensive pacts 25, a pact partner at 50 ends at 10) never declared, however long it
    waited, and nothing raises hostility later. The brief says every other city may declare, so the pariah branch
    now asks only for the forces ratio (0.5x), and the daily chance (0.15 x max(aggression, 0.5)) still spaces
    the declarations: one a day, a fond neighbour taking its turn. The -40 for the others stays: it is what
    they feel in `weigh` for any peace or pact later. A city that did not fire is declared on as it always was
    (-25 or lower, aggression 0.5 or more, 1.5x the forces, the cooldown): the goldens agree.
  - *Wording.* The bomb's sanction reads "X sanctions the city for firing the atom bomb" and the notice
    "...: their trade ends for good, and nothing new is agreed"; "will not lift it" is gone from the cause.
  - *A stale comment* in `atomImpact.ts` (the chronicle line "waits for step 6") now says where `hit` and `stopped` are written.
  - *Tests* (`atomWorld.test.ts`, 32): the pariah cannot go neutral and is declared on all the same (the
    control can go neutral); a neutral stance is dropped when the bomb leaves; no friendship term is signed or
    proposed after the bomb, from either side, and a ceasefire is; the waiting proposals lapse and the
    neighbours' offers stop (with a control that is offered); a neighbour at 100 (60 after the bomb) declares on the pariah and leaves a
    city that did not fire alone; the sanction's wording. Each fix was taken out in turn and its test failed.
- **Step 7 (computer race and spies): calls the plan left open.**
  - *What a saboteur finds for the target `plant`.* `plantTarget` (`atom.ts`): the silo while a bomb is
    being built or waits in it (closing a silo is what hurts then: a launch being prepared starts again,
    the existing rule), else the enrichment plant, else a silo with no plant; nothing once the bomb has
    left. The plan's "the plant, else the silo while the bomb builds" read literally would have hit a
    plant whose fuel no longer matters. An unfinished plant or silo is a target too (`inTheRace`).
  - *What a strike does* (`sabotagePlant`, one function for the three ways in: a computer neighbour's
    spy, a friend's operation as the region decided it, and nothing else): a building going up has its
    stage clock put back 120 war hours (`build.clock += 120`, so its stage ends 5 game days later: a test
    runs the months); a finished plant loses 120 hours of fuel and a finished silo 120 hours of the
    bomb's build, neither below nothing, and either is closed 12 hours through `damageCivic` (repair crews
    shorten it). "Never below an instalment already paid for" is decided as: the instalments paid
    stay paid (`paid` never goes down) and the lost hours are done again without paying twice, so the
    loss is time, not money; a `waiting` mark is cleared if the loss puts the count back under the
    instalments paid. A plant with no fuel, a silo with no bomb under way, are only closed, and the
    words say so. The words ("Saboteurs from X spoiled 5 days of fuel and closed the enrichment plant
    for 12 hours") are `plantSabotageText`, shared by both ways in.
  - *The guards.* `counterIntel` is 150 higher while any enrichment plant stands (built or going up),
    in the sim itself, not only in the report: `regionReport.counter` calls the same function, so a
    computer neighbour's spies and a friend's face the same odds (the plan said the report only,
    which would have left the two disagreeing). Still capped at 750.
  - *A computer neighbour's saboteur* keeps the draw `intelMonth` always made for it: heads was the
    power plant and tails the depot, and in a city that has a plant or silo in the race heads is the
    plant and tails still the depot (so the power plants are not touched there). No draw is added or
    moved; the test runs 240 months side by side with and without the plant and compares who, what and
    when. (The month's dice are seeded again each month and the pick is the last draw before the loop
    ends, so an added draw there could not move a later roll; what the test can hold is the rest of the
    spy and the mapping of the target, which is what it asserts.)
  - *Sending an agent for the plant.* `raceSlowWhy` (`src/data/atom.ts`, pure) is the one question the
    sim's refusal, the war room's menu and the region room ask: a computer neighbour must have a race
    with its bomb not finished ("has finished its atom bomb: there is nothing left to slow", "has used
    its atom bomb"); a friend's city, as its last report said, from the plant going up to a launch being
    prepared (stages 1 to 6; its bomb in flight or used, and nothing, are "isn't racing for the atom
    bomb"). A friend with a bomb ready can be struck because the silo is closed by it (the launch
    starts again); a computer neighbour's finished bomb has no preparation yet to start again.
    `Intel.tsx` offers "atom bomb works" only where that is null. `SabotageTarget` has one list,
    `SABOTAGE_TARGETS`, which the command check, the operation check and the room's parse read.
  - *The room's refusal and the seam for step 9.* `RegionReport.atom?: { stage }` is declared now (the
    type only: `cleanReport` still drops it and `regionReport` does not fill it until step 9), so for now
    every plant sabotage against a friend is refused in words by the room ("X isn't racing for the atom
    bomb"), the connection stays, no verdict is kept and no day is counted; the room's check sits after
    the neutral shields and before the newcomer and online ones. `atomProtocolWhy(target)` is the empty
    seam for the protocol gate (a target on a page below protocol 7); step 9 fills it and the report's
    reader, and `relay/tests/regionAtomOps.test.ts` already holds the accepting half (a report given a
    stage by hand).
  - *The Hard lever is a key that Easy and Normal do not have* (`WAR_DIFFICULTY.hard.bomb: true`;
    `bomb?: true` in the type), so the Normal row of the table, and `difficulty.test.ts` that compares
    it whole, are unchanged.
  - *The rival's race* (`src/sim/systems/atomRival.ts`, `RivalNeighbour.bomb: { stage, at, delay }`). The
    stages are the city's own from the fuel on (`enriching`, `silo`, `bomb`, `ready`, `preparing`,
    `spent`): a neighbour builds no plant to see, so it starts at its fuel. A stage ends at `at + hours +
    delay` (1,500, 500, 800 war hours) and `delay` is reset with each stage, so a setback hits the stage
    it lands in. A start (`rivalBombMonth`, after `intelMonth`) needs Hard, `bombAllowed`, no scenario,
    the city 20 game years old (ticks), no other neighbour racing (a neighbour that has used its bomb no
    longer counts, and never starts twice), and, for the neighbour, tech 4, 40,000 residents and no
    vassalage; one roll per candidate in id order on `${seed}:bomb:${month}`, the chance 1.5 % times
    (0.5 + its aggression, Hard's +0.1 included): 2.1 % for an aggressive neighbour and 1.2 % for a
    mercantile one. On seed `citybloom` an eligible neighbour begins 23 game months after year 20, for
    every character (the same dice sequence); the stages then take 2,800 war hours (about 6 hours of
    play). A blackout holds it hour by hour (`delay` grows by one for each hour dark), which the plan did
    not say and which gives the tower a use; the fair clock holds it because it runs on the war clock.
    (The review below changed what happens while the rules turn the bomb off, and to a conquered town.)
  - *Spies and forces put it back.* A sabotage of `plant` that gets through adds 120 to `delay`; a
    launch being prepared starts over instead (as the city's own does when its silo is closed); a
    finished bomb waiting for its war has nothing to slow (the mission is refused when sent, and stands
    down as "found nothing to slow" if the race ended on the way). A won expedition (`outcome: 'raided'`
    in `battleReport`, any raid on a neighbour with a race) adds 240; both are told in the intelligence
    log (`The raid put X's atom bomb race back 10 days`).
  - *The launch.* A neighbour whose bomb is ready is desperate when it is in an open total war with the
    city and the war score (the city's side) is 45 or more; a neighbour capitulates at 60. It then
    prepares for 240 war hours, which the city is told once, in the plan's words, as a diplomacy note
    (`rivalDesperate`: "X is desperate and has the bomb. Offer peace."; it is in the Diplomacy log too).
    Each hour it is checked again: a ceasefire, a peace, a surrender or a war turned round calls the
    launch off ("X has called off its launch, for now", `rivalStandDown`) and it waits as ready, the
    next preparation starting from nothing. At the end it launches through `atomInbound` (the city's own
    clock, a game day, the dome, the warning): if another bomb is in the air it waits and tries again
    each hour. It fires once.
  - *"The other neighbours' relation to it falls by 40" has nothing to fall.* Computer neighbours have
    no feeling for each other, only alliances (`RivalNeighbour.allies`, which are what carry a war to
    another neighbour). So the launch ends the firer's alliances, both ways, and the diplomacy log says so
    ("X's allies turn from it over the atom bomb", `rivalShunned`); what the others feel for the city
    is not touched, and the city is no pariah. The war score is not swung by a strike on the city (the
    strike on a neighbour swings it by 60 for the city; the other way was not asked for).
  - *Announcements.* Each stage (`rivalBomb` event with the words, a notice in `game.ts`, and in a city
    of its own, where the room keeps no record, a chronicle line: `rivalFuel`, `rivalSilo`, `rivalBomb`,
    `rivalReady` in `atomEventText`); the launch is told by the bomb's own warning and the chronicle's
    `hit`/`stopped` line. `AtomSummary.rivals` carries each racing neighbour's stage number and the war
    hours until a launch leaves, for the region map (step 11).
  - *First.* In a city of its own the city's `first` is not set if a computer neighbour has a bomb ready,
    being prepared or used when the city's bomb is done (`rivalAhead`); one that finishes after does not
    take it back.
  - *Cheat and checks.* `rivalBomb {neighbour, stage, hours?}` (stages `none` to `spent`; `hours` into the
    stage; sets facts only, one race at a time, test mode); `checkInvariants` holds the stage known, the
    times finite and at most one race going.
  - *Tests.* `atomSpy.test.ts` (14: the effects on each building, the three ways in, the refusals, the
    guards, the 240 months side by side) and `atomRival.test.ts` (24: the lever, Easy and Normal over 240
    months with the chance forced to 1, nothing before year 20, who may start, the stages and their
    words, the setbacks by real missions and a real battle report, the launch and its refusals, the dome,
    the allies, `first`, the cheat, the real clock), `relay/tests/regionAtomOps.test.ts` (4). Taken out
    in turn: the lever, the age bar and the pick's meaning each fail a test.
  - *Left for the steps that own them:* the report's race field and the protocol gate (9); the region
    map's pips and the Intel tab's word for a race on the region map (11); the tip text about spies
    (still "power or depot"); the cross-browser section for the rival's launch (8).
- **Step 7 review fixes (five findings).**
  - *Idle hours are held, not skipped.* Turning the bomb off in the rules used to leave a race untouched,
    so a stage "long overdue" ended in the first hour back and a launch being prepared counted its ten
    days as served. Now, while `bombAllowed` is false, every dated stage (fuel, silo, bomb and a launch
    being prepared) adds one to `delay` an hour at a time, exactly as a blackout does, so what was left
    when it stopped is what is left when it goes on, and the city is not told "desperate" again (it
    was told at the start). A bomb that is only waiting (`ready`) has no date and makes no preparation
    while the rules forbid it. `setBackRival` on a launch being prepared reports the hours served (clock
    minus start minus the hours held), not the hours held too.
  - *A conquered town's race ends.* The vassal used to freeze its race as it stood (`idle`), which kept
    `rivalBombMonth`'s "one at a time" shut for every other neighbour for good, kept the race in
    `rivalRaces` and the Intel menu, and let a rising vassal resume (or, if it was preparing, fire at
    once when a new war made it desperate). Now the next war hour deletes the unfinished race of a
    vassal (`fall`: one line in the diplomacy log, "X's race for the atom bomb ends with its fall", told
    once because the race is gone); a town that rises later may begin again by the ordinary roll. Until
    that hour a vassal's race counts for nothing (`standing`: not racing, not ahead, not listed, no
    target, `setBackRival` slows nothing, `raceSlowWhy` says it isn't racing), so a conquest lets the
    next neighbour begin the same month. A bomb it has already used stays on record (`spent`), and
    `first` still reads it. This overturns the earlier "idles while the town is the city's vassal".
  - *The Intelligence menu lists the atom bomb works always.* `sabotageChoices` (`src/ui/warView.ts`,
    pure, tested) returns power, depot and the works; where `raceSlowWhy` has a reason the works are
    greyed out with a short word in the label ("no race to slow", "its bomb is finished", "its bomb is
    used") and the full reason as the tooltip, and a neighbour that is racing is marked in the "send an
    agent to" list (`raceMark`). With the works picked, a line says what a strike does (`plantStrikeWords`:
    5 days back, the plant or silo closed 12 hours). The generic refusal for a missing target still reads
    "its power or its depot" (M37's tests hold that text; the tip text is step 11's).
  - *Words.* `spanWords` says "under an hour" below half an hour (it read "0 hours", and the fuel line
    "spoiled 0 hours of fuel") and "1 day" from 23.5 hours (it read "24 hours"); 0 is "0 hours".
- **Step 8 (cross-browser): calls the plan left open.**
  - *Where it lives.* The `atom` section is `tests/lockstep/atomSection.ts` (`runAtomSection`), called from
    `runDeterminism` after the war economy and returned as `DeterminismResult.atom` (66 entries after the review
    fixes below; 60 as first written), rather than a fifth block inline in `determinism.ts`. Both browser
    tests (and the SpiderMonkey one) compare it with Node's. It touches no global except two throttles of the
    blast for the strike on the town (see the review fixes).
  - *The town and the difficulty.* The lab town of the bomb's own tests (`labTown(0, { length: 800, streets: 7
    })`: the smallest that crews the plant, silo, dome and agency together), set to Hard after it is made
    (`options.difficulty`, as `atomRival.test.ts` does) and its neighbours' alliances cleared. About 9 s in
    Node alone (5 of them the town and its first days; 538 game hours in all, 370 after the race begins),
    20 s for the whole run in Chromium (24 months), and the Node test went from 28 s to 37 s: inside the
    15 s the step allowed.
  - *What is real and what is skipped.* Real: the nuclear plant, the three buildings, the wars (two total
    wars, declared and opened), six hours of fuel, `buildBomb` (the first instalment, three hours, called
    off, started again), `launchBomb` (called off with half back and prepared again), the flight, both
    strikes' warnings and landings, the blast tick by tick and hour by hour, the clean-up crew, the zone
    ban, the Hard neighbour's own launch and three hundred game hours of fallout on the real clock. Skipped
    by the cheat `atom`: a full load of fuel, the rest of the bomb's build, and the first half of the
    launch's preparation. Skipped by calling the sim's own hourly functions by hand, as its war clock does:
    `atomHour` for the preparation's second half (144 calls) and `supersHour` for the dome's remaining
    charge (the real clock had given it 108 of its 240 hours: 132 calls). Nothing else is called by hand.
  - *The city's own crews work before it fires.* The first draft fired the bomb first and the agency then
    said "needs staff and power" and the dome stopped charging at 99 hours: the protest that follows the
    launch empties homes (plan call 14), the workers go with them, and the dome and the agency, last in the
    staffing order, lose their crews. That is the game working as designed, so the section sends its agents
    and charges and uses the dome first, then fires.
  - *The saboteurs.* Three missions at the third neighbour's race (the best odds of the three, 60 % to work
    and 18 % to be caught), sent a few hours apart: a mission's dice are its own, keyed by its number, and
    three sent in the same hour were all caught (numbers 772 to 774 roll 958, 777 and 836). The third got
    through (`delay` 120, "put back 5 days"); the others were caught, which covers the caught branch too.
    The race is then cleared with the cheat so the other neighbour may have its own (one at a time).
  - *Three strikes on the town.* The first (`bombIn`, two hours, from the second neighbour) meets the
    charged dome: stopped, `dome.down` 1,200, no winter, no fallout. The second (`bombIn`, one hour) finds it
    down: it lands, and the west of the town is levelled in slices (see the review fixes for where and how
    many), the fires and the civic buildings over the next ticks. The third is the second neighbour's own launch, the
    real Hard path: its race is put by the cheat two hours short of its launch, its war score set by hand
    to just over the desperation line (the way the economy section sets a score), and it fires, lands a
    game day later during the fallout window on what the second left standing (the east of the town: 28
    buildings levelled, 40 residents gone), and starts the third winter. The cheats stand in for the long waits;
    the launch, the warning, the landing and the blast go the usual way.
  - *What the entries hold.* The race's facts and the exact `checksum` (which holds the rasters' sums, the
    `out` counters, the winters and the atom state) at each step, and the city's full `hash()` at the
    milestones (town, bomb, stopped, launch, flown, levelled, afterwards). Every twelve hours of the
    fallout window: the checksum, the ground and air rasters by the bits of every cell (`Mixer.int` over a
    `Uint32Array` view of each `Float32Array`), the `out` totals and the clean-up crews. At the end: the
    ground and dose where the bomb fell and a mile off, the ban, the radiation map by bits, the winters
    with `winterDepth` and `solarShare` at seven ticks up to the long fall, the diplomacy (reputation,
    pariah mark, pacts, wars, each neighbour's relation and sanction cause, the sanctions) at the launch,
    after the landing and at the end, every event that tells the story, the chronicle's atom lines, and the
    neighbours' fallout levels (at the end 0.92 north, 0.12 south and 0.27 west: the drift reaches the two
    that were not hit, by their sides). The `zone` of the struck ground is refused with the fallout's words, so the
    reason (with its "19 more game years" from the decay's logarithm) is compared too.
  - *Not covered here.* A neighbour's declaration on the pariah and a hosted battle holding a bomb back:
    the town has 2,600 residents, under the 3,000 raids and declarations need, and none came when the bar was
    tried at 1,000 for the whole window (the wars ended instead). Both are integer logic and dice with their
    unit tests (`atomWorld`, `atomStrike`); a case that fails to come in a section is not forced with a
    changed constant. The room's half (reports, the strike on a friend) is steps 9 and 10.
  - *The lists.* `PENDING_KINDS` and its guard in `determinism.test.ts` are gone; `ALL_KINDS` is
    `COMMAND_TYPES`, and the section uses all five commands the pending list held (`buildBomb`,
    `cancelBomb`, `launchBomb`, `cancelLaunch`, `cleanFallout`). `COMMAND_KINDS`, `CHECKS`/`PAGE_ONLY`,
    `SAMPLES` and `NEED` had every kind already (steps 2 and 4).
  - *Result.* Node: the lockstep tests (28) and the five goldens pass unchanged. Chromium (Playwright's
    1194 build): the whole run equals Node's, the atom entries included. The SpiderMonkey shell can't be
    fetched here (the proxy refuses `archive.mozilla.org`) and WebKit and Firefox aren't installed in this
    VM: the shell's bundle was run in a bare `vm` context with only `print` and `structuredClone` (no DOM,
    no Node globals) and gave the same 60 entries (the section as first written) as the direct call, so nothing in the section needs a
    browser API; WebKit and Firefox are reported by `.github/workflows/xbrowser.yml` on the pull request.
    A deliberate error in `DMath.pow` (3e-16 relative) changes 30 of the 60 entries (31 of the 66 after the
    review fixes), so a libm difference would show.
- **Step 8 review fixes (two findings on the cross-browser section).**
  - *The blast never ran a second slice or lit the fire ring (real).* At the game's numbers the section's
    second strike levelled all 273 buildings inside 450 m in slice 0 (the cap is 400, the whole town has
    301), so `blast+0..+7` and `slice 0` repeated one picture, `done` never passed 1 and the nearest-first cut
    by `(distance, id)`, the sums over slices and the fires' resumption (`fireAfter`, `firesPerTick`) were
    never compared between engines; no building stood in the 450 to 675 m ring either (4 of them, all
    rubble), so `impactFires` lit nothing. A longer or denser town cannot fix it: `buildTown` zones a strip
    about 310 m wide, so a disc of 450 m holds about 300 buildings whatever the length, and zoning more
    would pass 3,000 residents and bring raids and declarations into a story that has none. So, as
    `atomImpact.test.ts` does, the section lowers the two throttles for that one strike (`THROTTLES`: 40
    buildings a slice, 5 fires a tick; the game's 400 and 120) with a `try/finally` that puts them back
    (`throttled`), and moves ground zero by hand 240 m west of the densest district (`coming.x -= WEST`, the
    state edit `atomImpact.test.ts` makes with `inbound.x`), where the town ends and the ring has houses.
    Result: 207 buildings and 1,141 residents in six slices (an hour apart), 33 fires lit over seven
    ticks (five a tick, the next tick resuming where the last stopped), the civic buildings over the same
    ticks; the third strike now
    lands on the east of the town (28 buildings, 40 residents) rather than on bare ground. This relaxes step
    8's "no global is changed" for these two caps only, which are throttles on work per tick and hour, never
    on what a blast does; every other number is the game's.
  - *The section was a pure recorder (real).* It now stops with `Error: the atom section's story broke: ...`
    (`must`) when a step of the story does not happen: the plant running, both wars open, fuel made, the
    bomb built, called off and built again and ready, the dome charged and then down after stopping a bomb
    whole, the bomb fired and landed, the pariah and the sanctions, the winter, the blast in more than one
    slice and the fires over several ticks, a civic building down, the zone refusal in the fallout's words,
    the crew, the second war still open for the neighbour's launch, two bombs landed and one stopped, the
    levelling twice, the drift on both neighbours not hit, three winters and the ban. `determinism.test.ts`
    also reads the returned entries for the same markers (slices, fires over ticks, a caught agent and a
    success, the dome down, the race's end), so what the browsers compare is known to hold them.
  - *Which sabotage branch runs.* A mission's dice are its own, keyed by its id, so extra buildings before the
    agency (a probe placed one to six parks) changed the three first agents from caught, caught, through to
    caught, caught, nothing, or through, caught, through, or three nothings. The section now sends rounds of
    agents (up to six, three at a time, a day apart if all are lost) until one agent has been caught and
    the race has been put back once; with the ids as they are the first three do it and nothing changes.
    The same probe showed what else the id shift moves. The second neighbour holds the city's seat of power
    from tick 13,676 (while the first bomb is in the air) and conquers the city at tick 16,608, which ends
    every war of the city's; its own bomb lands at 16,068, nine game hours before, and with no war it is not
    fired (the desperation line needs one). The longer the spies take, the nearer the story runs to that
    fall. With one or three extra parks the section now stops at "the second neighbour is no longer at war
    with the town"; with none, two, four, five or six it plays to the end. Re-declaring the war was tried and
    is refused (the levelled town lacks the strength to rise), so the guard stands: that is the section
    saying its story needs a retune, not a hole in what it compares.
  - Tests: `determinism.test.ts` (the markers in the entries) and `atomSection.test.ts` (the section stops,
    saying what, when no fire catches, when the cap is the game's 400, and when no saboteur is ever caught;
    the throttles are the game's again after a stop). All four fail against the section as first written.
- **Step 9 (room and protocol 7): calls the plan left open.** The pages' half (the sink's consumer,
  `friendFallout`, `friendWinter`, `atomFirst`, the strike's `opResolve` and its sending) is step 10; what
  is here is the room's messages and fields, final, and the seams.
  - *Protocol.* `PROTOCOL_VERSION` 7 and `ATOM_PROTOCOL` 7; `MIN_REGION_PROTOCOL` stays 5, a shared city
    still needs the same version as always (a page on 6 is locked out of co-op rooms, as every sim change
    since M34 did). A page on 5 or 6 is sent none of the bomb's notices, history lines, lists or messages
    (the history in its welcome leaves the `race` and `bomb` lines out too: `FwOut.minV`, and
    `FriendsWar.welcome(slot, proto)`), its report's `atom` is dropped if it sends one, and it is refused
    in words, with the connection kept, a strike *or* a `plant` sabotage aimed at it ("Samton’s game is
    older than this room: it can neither race for the atom bomb nor be struck by it") and a strike from it.
  - *The wire, `AtomReport` (src/data/atom.ts, shared by the sim and the room).* `{stage 0..8, fuel?,
    fired?, boom?, hit?, stopped?, plume?}`. Two changes to the plan's `stage 1..8, fuel?, fired?, boom?,
    stopped?, plume?`: **stage 0 is allowed** (a city that never raced but has been struck, had its dome
    stop a bomb or sent a cloud over a border still has to say so; the room reads 0 as no race) and
    **`hit` is added**, the bombs that landed *in* this city. `boom` is what the winter needs: every bomb of
    this city's that landed anywhere, `Atom.boom` plus 1 once its own bomb has landed on a computer
    neighbour (the sim's own winter `self:0` is the marker, so a flight at a neighbour that has gone, and the
    test cheat's "spent", count nothing); `hit` is `Atom.boom` alone and is what the *mark* needs (a bomb
    that fell on a city is a different moment from the city's own bomb landing elsewhere, and the winter
    cares for neither). `fuel` is the percent of a full load while the bomb is still to come (stage 4 or
    less), so a finished bomb carries no bar; `plume` is `Fallout.out` of the side each friend stands on
    (`{slot, total}`, at most four, rounded to a thousandth); `fired` is redundant with stage 7 and 8 and
    kept because the room's flag should not hang on a number.
  - *A malformed race is dropped, never a reason to close.* `cleanAtomReport` rebuilds the field by field
    and answers null for any wrong part (a stage outside 0..8, a count over 99, a fifth plume entry, two
    entries for one slot, a total over 1e7, `fired: false`); `cleanReport` then keeps the rest of the
    report. A city's page cuts a friend's plume to *its own* entry before the sim sees it (`atomFor`, in
    `regionUpdateFor`; `RegionAtom.plume` is a number), so one friend's totals never reach another's sim.
  - *What is announced, and when.* Stages are read against `City.atom.seen`, **forward only**; a lower
    stage lowers `seen` (re-arms), and the same step is announced again after a drop. Stages 1 to 6 give
    the plan's six texts as a `notice` and a `race` history line (`raceLine`). **Stage 7 is the `fired`
    event, not a stage line of its own** (one `bomb` line, "X has fired the atom bomb", shared with the
    strike on a friend so the same bomb is never announced twice) and stage 8 says nothing new: the plan's
    test line "one notice and one history line per forward step from 1 to 8" is therefore six and one.
    A city gives at most `REGION_LIMITS.atomPerDay` (8) announcements of all kinds in a UTC day (a
    flapping report cannot fill the history's ring of 100); the marks, flags and winters are not
    announcements and are not capped by it. **Notices go to the pages that speak protocol 7 only** (and not
    to a visitor reading a city), not to every connection as other notices do: a page on 6 has no bomb to
    make sense of "has begun enriching fuel". The plan's "a red alert to every city" at stage 5 is that
    notice (the page's alert is step 10/11's).
  - *The first report of a city is a baseline for the counts.* `boom`, `hit` and `stopped` seen on a
    city's first report ever are taken as already known: bombs from before it joined are not news and
    chill no one. Every later rise is news; **a count never falls in the room's eyes** (a city back on an
    older save does not announce its bomb twice), unlike the stage.
  - *The record, `RegionMeta.atoms`.* At most 16 marks (`ATOM_MARKS`), oldest first, outside the ring.
    `ready` once per city; **the first `ready` the room sees has `first: true`** (a jump from stage 2 to 6
    counts as ready; arrival order breaks a tie), and a full list drops the oldest mark that is not it.
    `fired` (with `to` for a strike on a friend), `boom` (a rise in `hit`) and `stopped` (a rise in
    `stopped`). Sent as `rwelcome.atoms` and, whole, as `{t:'atoms', atoms}` when it grows. The first
    finisher's page is sent `{t:'atomFirst', at}` when the mark is made and again on every hello of that
    city (idempotent for the sim); a page that was away finds `first` in its welcome list too.
  - *The winters, `RegionMeta.winters`.* A rise in `boom` makes `{id: "<slot>-<n>", at, slots}` for each
    new count (n is the count reached; three a report at most), `slots` = every *other* city of the region
    at that moment, offline and on an older page included ("a returning slot keeps its place"; a city that
    joins later is not in it). An id is made once however often the count is reported again, and **a city
    can start eight at most** (`ATOM_WINTERS_PER_CITY`), so a lying report cannot flush the others': with
    four cities the list is at most 32 entries, 1.5 KB. A page is sent only the entries naming it, in its
    welcome (`winters`) and whole as `{t:'winters', winters}` when one begins (pages on 7 only); it applies
    each id once (`startWinter`'s own idempotence), a late one on its return.
  - *The plume reaches each friend as its own total* (`PlayerNeighbour.atom.plume`), cumulative; step 4's
    review note stands for step 10 (`friendFallout` deposits only when the receiver's own wind blows from
    that friend's side, the difference from `seen`).
  - *The strike, `op: 'atom'`.* In `REGION_OPS`/`RegionOp` (the room's), **not** in the sim's `FRIEND_OPS`
    (step 10 adds it with `opResolve`, `checkOpInput`, `opKey`, `friendOpsWaiting`, `spySettling` and
    `missionResult`; until then `Game.takeOp` answers `later` to one, so the region keeps it for the
    page that can take it, and a stub in `regionSpies.test.ts` does the same). Refusals, in the order the
    room asks, each in words: the rules turn the bomb off; the sender's own page older than 7; the bomb
    used already (`City.atom.used`, for good, or a report past stage 6); no launch prepared (the last
    report is below stage 6); **the room has not itself seen the launch prepared for `atomPrep` (20 real
    minutes; a test shrinks it)** from the first report at stage 6 or more without a drop below, so a
    report cannot skip the wait; no *total* war *open* between the two (`FriendsWar.totalWarOpen`: a
    declared war, a ceasefire, a capitulation or a smaller scale is none), then `raidBlock` (a vassal's
    duty, a binding pact); the sender neutral; the target's player not here ("the bomb waits"); the target
    neutral; the target a newcomer that has not struck the sender in the last day (the same rule as a
    saboteur's, *without* the war's warning exception raids have: the plan's "new unless it struck first");
    the target's page older than 7; the target already holding eight operations. When kept: the verdict is
    stored for a resent id (outcome `success`, as the blackout's), the strike waits in the target's `ops`
    until `opSeen` and `opOn` goes to its pages on 7 only (a page on 6 returning later is not sent it,
    the strike waits for one that speaks it), it counts as no spy, saboteur or superweapon in the target's
    day, the target may answer (`raidedBy`), and the sender is `used`, marked `fired` (with `to`), flagged
    pariah and announced ("X has fired the atom bomb at Y", uncapped: it can happen once), all written at
    once.
  - *The pariah among friends, `FriendsState.pariahs`.* Set by a kept strike or by a report that says
    `fired` or is past stage 6 (a launch at a computer neighbour: the room cannot see the target, and a
    lying report only harms its own city). `markPariah` ends the city's pacts of friendship (the sim's
    `FRIENDSHIP`: non-aggression, alliance, defensive pact; ceasefires, embargoes and trade stand, as in
    the sim), turns back the proposals waiting for one and writes a `broken` line for each pact;
    `declareRefusal` skips the neutral shield, the newcomer's shield and the cooldown for a declaration
    *on* it (its own declarations keep every rule), and `termsProblem` refuses a pact of friendship with it
    from either side, in words, in proposals, answers and imposed terms alike. The pages' sims learn of it
    from the report (`PlayerNeighbour.atom.fired`) and the `pacts` message; the page's own pre-check
    (`friendDeclareProblem`, which reads `raid: 'new'`) must skip the same shields for a friend that
    fired: step 10.
  - *Seams for step 10.* `RegionLink.atom: AtomSink` takes the room's `atoms`, `winters`, `atomFirst` and
    the lists in the welcome (`welcome({atoms, winters})`), with nothing behind it yet; the sim has no
    consumer of `RegionAtomMark`/`RegionWinter` (their types are the room's).
  - *Free plan.* Four cities racing for an hour (a step every nine minutes, the fuel in every report, one
    city firing and a bomb falling on another near the end) write 63 rows against 58 for the same hour
    without a race: marks, flags and winters are written at the cities' pace, the stage notices ride the
    slower one. Lists: `atoms` 16 marks of a 40-character name is under 2 KB, `winters` for four cities
    1.5 KB.
  - *Tests.* `relay/tests/regionAtom.test.ts` (32: the wire, the announcements, the record, the winters,
    the strike's refusals and keeping, the pariah, the plant gate; each rule was taken out in turn and a
    test failed), `tests/war/atomRegion.test.ts` (11: the sim's report from facts and from a real town's
    stages, what a city takes in, a race through the real link and room), the free-plan hour in
    `freeplan.test.ts`, and the history model accepts the two new kinds (`regionHistory.ts`: a group "Atom
    bomb" beside the others).
- **Step 9 review (what the room believes of a report).** Nine findings; the step's premise, "a lying
  report only harms its own city", was false for the numbers other cities *act on* (the cloud, the winters,
  the permanent record), so the room now bounds each by what it knows. A report is still a friend's word:
  what follows is a bound, not a proof, and the gaps that remain are listed at the end.
  - *The cloud (`plume`).* `ATOM_WIRE.plumeMax` was 1e7, four orders above any real total. A strike puts
    at most 0.3 of the ground it lays into the air, 698 at the middle of the map, and what crosses a border
    is part of that, so `ATOM_WIRE.plumePerBomb` is 700 and `plumeMax` eight bombs' worth (a region has at
    most six); a total past it drops the race (a test plays the clouds out from six places on four seeds
    and checks nothing carries more than one bomb makes). The room then believes a cloud only **where a
    bomb is on record** (`bombsOnRecord`: the hits it took as news and the cities that fired at a computer
    neighbour) and cuts each total to `plumePerBomb` x those bombs, so a report with no bomb behind it
    reaches no one. It does not require the *sender* to have been hit: a cloud passes through a city and
    on to the next, and that is real. A city's own slot in its plume is dropped. The room reads the race
    *before* it broadcasts the report (the others are sent the cut cloud). **For step 10:** `friendFallout`
    must also clamp what it deposits per message (a few `plumePerBomb`-sized steps at most), since the room
    can only bound the total, not verify the flow.
  - *Bombs that fell (`hit`, `stopped`, `boom`).* Only a rise the room can account for is news (a mark, a
    line, a winter): a city has three neighbours and each has one bomb, so the bombs that can fall on (or be
    stopped over) it are the strikes the room **kept** at it (`City.atom.struck`) and the neighbours that
    were the computer's when it joined (`City.free`, three less the cities already here, kept as it was so a
    friend taking a computer neighbour's place does not cancel a bomb it may already have sent), the second
    only while the rules allow the bomb. `hit` and `stopped` share that allowance (a bomb is one or the
    other); a count past it is ignored, not an error. `boom` (the winter's trigger) is at most `hit` plus
    one for the city's **own** bomb, and only if it fired at a computer neighbour (the report path, in a
    region whose rules allow the bomb): a strike on a friend lands in the friend's city and is the
    friend's to report. A city's first report is still a baseline (no news) but is cut to the same bounds.
    A kept strike makes room even if the host turns the bomb off while it is in the air.
    `ATOM_WINTERS_PER_CITY` (8) stays as a second line that a city's reports cannot now reach.
  - *The record (`RegionMeta.atoms`).* A full list drops the oldest **landed or stopped** mark of the city
    holding the most of them, never a ready or fired mark or the first finisher's (a list of nothing else
    loses its oldest). A city is marked **ready once** by a flag of the room's (`City.atom.ready`): the
    mark leaving a full list no longer lets the next stage-5 report make it again at a new time.
  - *Announcements.* The 8 a day are the **stages'** (`race` lines): the bomb's own lines (fired, fallen,
    stopped) are never lost to a flapping stage, each being bounded by what can happen. A report that
    **jumps** announces every step it crossed that has a line, the red alert's (stage 5) included, within the
    cap; a city's first report still says only where it is. (`breaks a tie by arrival` enshrined the jump
    and now expects all six lines.)
  - *The strike.* `atomRefusal` also wants every research branch at tier 4 in the sender's report (a launch
    has them behind it; the report's `tiers` is what the room already reads for the war gate): "Adaton has
    not finished the research the atom bomb needs". **Left as it was:** the stage-6 wait is the room's own
    20 minutes, not the race's five hours, because a city moved into a region mid-race has a true stage 6 the
    room never saw coming; the rest of the evidence is the sender's report, the same trust the blackout
    tower has. A forger who reports full tiers and stage 6 and waits 20 minutes can still send one strike;
    it is flagged pariah, its pacts end and everyone may declare on it at once, which is the price the plan
    set for the real thing.
  - *Page side.* `historyCities` skips slot 0: a race or bomb line about one city has `b: 0`, which the
    panel listed as "A former city (#0)".
  - *Remaining trust gaps, accepted:* a city may claim bombs from its computer neighbours (up to `free`;
    the room cannot see another city's computer players), so a lying friend can start up to three winters;
    a friend can exaggerate a real cloud's reach towards a named friend up to the bombs on record's mass.
  - *Tests.* `relay/tests/regionAtom.test.ts` "M40 review" blocks (cloud, bombs, record, announcements,
    the strike's evidence), `tests/war/atomRegion.test.ts` (the sides, the air a bomb makes against
    `plumePerBomb`), `tests/war/regionHistory.test.ts`. Every new test fails on the code before the fix.
    Older tests that used counts nothing could account for (a city hit thirty times) were changed to
    possible ones (strikes kept by the room, regions of two); the test report's default tiers are full.
- **Step 10 (pages): calls the plan left open.** The pages' half of the race among friends: three page-only
  commands, the strike put to the room and taken at the target, the sink that hands the room's words to the sim.
  - *The strike is sent from the prepared bomb, on the road spies take.* A prepared bomb aimed at a friend's city
    is put to the room when its preparation ends (or when the city sends it again with `launchBomb`): the sim
    sets `Atom.prep.send = { op, at, slot, settling? }` (`op` an id from `nextId`, as the tower's, `at` the war
    hour, `slot` the friend's place) and the event `strikeSent`. `friendOpsWaiting` lists it beside the agents
    and the tower (key `ao-<seed hash>-<op>`, `opKey` kind `atom`), `spySettling` pins it, and the room's
    verdict is `missionResult` for its number (`strikeResult` in `atom.ts`): `success` (the room kept it) sets
    `fired` with the friend's place, takes `have` and `prep`, and calls `atomFired`, so the world turns on the
    firer exactly as at a computer neighbour; `refused` takes `send` off, keeps the bomb prepared and puts the
    room's reason in `prep.refused` (bounded to 160 characters; the summary's `launch.held` shows it, and the
    event `launchHeld` carries it). `RegionOps` needed no change: `FriendOp` and `FRIEND_OPS` gained `'atom'`
    and the page's `settle` already hands the outcome on. The preparation's early return is a new first line:
    **a strike with the room no longer cares what happens to the silo** (it left it; the hours are not reset
    by damage), and the silo being *removed* meanwhile (a blast on the firer) keeps `have`/`prep` for the
    answer: kept, the bomb has gone; turned away or timed out, `strikeBack` finds no silo and loses the bomb
    (`atomLost`). `launchBomb` and `cancelLaunch` are refused while it is with the room ("The strike is with
    the region’s room, which has to agree"); the launch checks `prep.send` before the silo's own so the
    reason is the right one. The plan's "after `SETTLE_TIMEOUT_HOURS` with no answer it goes back to prepared"
    is the tower's rule exactly: 72 war hours unpinned (`FIGHT_TIMEOUT_HOURS`), 720 pinned. **Known hole,
    accepted (the tower has it too):** if the room kept the strike and the answer was lost for those 720
    hours (30 game days), the bomb goes back to prepared while the room has it as used; sending it again is
    refused in the room's words ("has used its atom bomb") and the bomb is stuck. Invariants: a strike has a
    number and a place and is of a fully prepared bomb.
  - *A prepared bomb at a friend is put to the room once, by itself, and then waits for the city.* When the
    preparation ends and the war is open (`targetWhy`) the sim sends it; a refusal is not retried by the page
    or the sim (the room would say the same until something changes): the city sends it again with
    `launchBomb` (free, as at a computer neighbour). `heldWhy` is the target's check only now; `roomWhy` is
    gone. The step 2 test that expected "goes through the region’s room" and a refusal of sending again was
    changed to the new behaviour (put to the room, in flight, nothing can call it off).
  - *The target takes it with `opResolve` `op: 'atom'`.* `checkOpInput` allows `atom` with outcome `success` and
    no target; the sim calls `atomInbound` (24 game hours, ground zero chosen by its own sim, the dome and
    the damage its own) and writes the intelligence log line "X has fired the atom bomb at the city". **A
    bomb already in the air is not taken**: `opResolve` fails with `BOMB_IN_AIR` *before* marking the operation
    taken, `resolveOp` (`src/client/ops.ts`, shared by `Game.takeOp` and the tests) maps that one reason to
    `later` (any other failure that is not `OP_TAKEN` is `refused`), so the room keeps the strike for it. This
    exposed that `RegionLink` never offered a `later` operation again until the city rejoined (the room
    re-sends them only on a hello): it keeps them now (`opsWaiting`) and offers them with each report, as it
    does a battle; that also covers a visitor-mode or briefly busy page for the M37 operations. A strike that
    waited for a player who was away has no real-time deadline: it starts its **full countdown from the tick
    the sim takes it**, whether `late` or not (`late` is ignored for the bomb), and the rules are not checked
    again at the target (a strike the room kept stands, as the plan says of the host turning the bomb off).
  - *Cloud over the border: `friendFallout` waits for the wind.* The plan's "otherwise deposit ... only while this
    city's own wind blows from that friend's side" left open what a message does when the wind is wrong. It
    does nothing and leaves `seen` where it was, so the cloud waits at the border and the next news while the
    wind is right takes in everything that waited (a computer neighbour's stream does the same: its level is
    kept and the stream comes whenever the wind comes from its side). `AtomRegion` therefore hands a total over
    again with each of the region's news until the sim has not answered `waiting`. A first sight sets `seen`
    to the total and deposits nothing; a lower total sets `seen` down; the same total adds nothing.
  - *How much, and where (`FALLOUT.friend`).* The new part of the total times `share` (0.6) is spread over the two
    outermost rows or columns of the edge facing the friend (`R x rows` = 256 cells), `spread` (3) times
    thinner than the strip would hold (the cloud has spread over two maps by the time it arrives), no cell
    more than `cell` (0.4) and at most `step` (700 = `plumePerBomb`) of the total in one message (step 9's
    note: the room bounds the total, not the flow). Probe (a middle strike's whole cloud, 356, as one
    message, seeds `citybloom f b c a1..a6`, 120 updates): it lies 0.28 thick across the strip (71 of
    air), crosses the map and leaves 0.002 to 0.018 on the ground at most, no closed cell on any seed,
    where a computer neighbour's whole stream leaves 0.03 in ten years. A haze that shows on the radiation
    map (air is drawn lighter) and costs those under it a little for a few game days, never a second
    strike. The strip is walked in index order, the wind is `windAngle` of the city's own seed (the
    helper `windFrom` now serves `falloutDue` too, the same expression), and no random stream is touched.
    `friendFallout` needs war on and the sender a neighbour of the city; a total over `plumeMax` or not a
    number is refused.
  - *`friendWinter` and `atomFirst`.* A winter id must be the room's (`winterIdOk`: place 1 to 64, which bomb 1
    to 8 -- `ATOM_WIRE.winters`, `.slots`, `.marks` are the page's copies of the room's limits); the sim
    applies it once by id (`startWinter`), at the city's own tick, and keeps at most `ATOM_WIRE.winters x 5`
    in all (a region's three friends and the city's own). `atomFirst` is refused for a city with no bomb
    held, prepared or fired, ok for a city that has it already, and sets `Atom.first`. **The achievement
    `firstBomb` ("First to the bomb") did not exist and is added** (14 achievements): `Atom.first`, which
    the sim sets by itself in a city of its own and the room tells in a region. `AtomSummary.first` shows it.
  - *`AtomRegion` (src/client/atomRegion.ts), the sink.* It cleans the room's lists again, because a region in
    a player's browser has a host that is not trusted: marks that are well formed (place, a name cut to
    40, kind, time), the last 16, one `first` (the earliest); winters whose ids pass `winterIdOk`, name this
    city among those chilled, are not this city's own, once each, 8 from any one city at most, 32 in all, with
    slots cut to 8. Each new winter id is `friendWinter` once (a failure of the call is tried again, a
    refusal in words is final); `atomFirst` is the command; `RegionLink.take` hands the sink the region's news
    after the city's `regionUpdate` is in (`AtomSink.update?`, optional so the step 9 sinks still fit) and the
    sink turns each friend's `atom.plume` into `friendFallout`. Everything runs in order on one chain; a
    failure of one word does not stop the next. `frame(stage)`, called from `Game`'s frame, asks the link for a
    report when the city's own stage changes: the first frame only learns where the city stands (the link
    reports on joining), and at most one ask every 5 seconds (`ASK_GAP`; the room takes a few messages a
    second), a change inside the gap made on the first frame after it. It is not attached to a shared (co-op)
    city (`!this.net`), where there is no region.
  - *Declaring on a friend that fired.* The room flags a city pariah from its report's `fired` (or a stage past a
    launch being prepared) and sends no list of them, so the page reads the same two facts
    (`atomFiredBy`, `src/data/atom.ts`): `friendDeclareProblem` leaves out the newcomer's and the neutral's
    shields for such a friend (the city's own rules above them stand: a neutral city still can't declare),
    `FriendSummary.pariah` carries it, and the Diplomacy tab says "fired the atom bomb" beside the name and,
    when a declaration is open, "The region lets any city declare war on it at once." The page has no
    cooldown to skip: the cooldown was only ever the room's.
  - *The page says what happened to the bomb.* `Game.onEvents` gives three notices that had none (the Bomb tab
    that shows them in full is step 11): `strikeSent` ("The atom bomb is with the region’s room, which has to
    agree to the strike on X"), `launchHeld` (the reason, the room's own words for a refusal: "The prepared
    bomb can’t leave: ... It stays in the silo until it is sent again") and `bombFired` ("The atom bomb has
    left the silo for X"). They are the same for a computer neighbour's launch.
  - *Tests.* `tests/war/atomFriends.test.ts` (20), on three lab towns in a real `RegionRoom`
    (`atomFriendsHarness.ts`: pages with `FriendsWarClient`, `RegionOps`, `AtomRegion` and `resolveOp`, `Clock`,
    the room's `atomPrep` short): the race announced to the other two and the first finisher's mark, word and
    achievement (and a second finisher gets none), a stage change told at once and inside the gap held, the first
    finisher told again on return; the whole strike (a pact between two friends, a dome, total war, the room's
    refusal before its own clock has run, sent again and kept, the firer a pariah in sim and room and its
    pact gone from both, the target's countdown from the moment it took it and told again changing nothing, the
    dome stopping one with no winter anywhere, then a second city's strike landing -- levelled, its report's
    hit, the winter reaching the third city *and* the firer); refusals (target away, target on protocol 6,
    the room never answering) leaving the bomb prepared with the reason; a friend who cannot take it now
    (offered again with each report) and one who is gone (taken on return with a fresh countdown); a second
    bomb waiting for the first; the cloud (first sight, new part only, repeats, a reload, a bounded big step, a
    lower total, waiting for the wind and coming in when it turns, nothing from a stranger or a nonsense
    number); the winter on a city's return, once; ids that are not winters; declaring on a pariah friend;
    the cleaners on hostile lists. `tests/war/atomChain.test.ts` has the friend-target test changed as
    above, `atomState.test.ts` the summary's new `first`. **The cross-browser script** (`determinism.ts`,
    friends section, hash and answer of each step, 80 entries now) uses the three commands: `atomFirst`
    refused and taken, a strike put to the region, turned away, put again and kept (the world turns on the
    city), winters by id (one a repeat, one refused), a cloud on each of the three sides in turn (the town's
    wind comes from some and not others: deposited, waiting, repeated, set down), a bomb from the friend
    taken once, a repeat refused, a second refused while one is in the air. `determinism.test.ts` reads the
    entries for each of those. Chromium agrees with Node (24 months in 22 s).
- **Step 10 review (seven findings; they overturn four of step 10's calls above).**
  - *A pinned strike is never called back (it overturns "the tower's rule, 720 war hours pinned" and
    removes the "known hole" listed there).* The room keeps a strike the moment it answers, and the
    page asks again with the same key until it hears (`RegionOps`: every 20 s, the room giving the
    stored verdict); only the sim's own timeout could lose the answer for good, by putting the bomb
    back in the silo after `SETTLE_TIMEOUT_HOURS` while the room had it as used, and the room then
    refused every new send ("has used its atom bomb") for ever. So `strikeHour` recalls a strike only
    while the page has not put it to the room (`FIGHT_TIMEOUT_HOURS`, 72 war hours: the page was not
    looking); once pinned (`settling`) the strike waits for the room's word however long, and the city
    cannot call it off or send it again meanwhile ("with the region's room"). The way out of a room
    that is gone for good is to leave the region: a city bound to no region is answered with a refusal
    at once (`Game.ops.post`), which is `missionResult refused`, so the bomb is prepared again. The
    blackout tower has the same timeout and keeps it (a blackout costs a day's recharge, not the only
    bomb of the game).
  - *A friend's cloud comes in whatever the city's own wind does (it overturns "waits for the wind").*
    Each city's wind is a near-constant bearing of its own seed (`windAngle`: base + 0.35 rad), and
    the cloud leaves the sender's edge only when the *sender's* wind blows towards it; asking the
    receiver's wind to blow *from* that side as well passed for about a third of pairs of cities and
    left the cloud at the border for ever for the rest. A cloud that has crossed the border is in this
    city's sky; `friendFallout` no longer reads the wind (it does not return `waiting`, and
    `AtomRegion` no longer hands a total over again). The fear in step 5's note (air put on the strip
    facing a friend while the wind blows towards it leaves by that edge at once and would be counted
    back to the sender as `out`) is real but bounded, and it dies out: what leaves is never more than
    was deposited (a test measures it), the other end takes 0.6 of that, and air thinner than
    `FALLOUT.town.inflow` is haze and is not counted. Probe (two cities whose winds both carry the cloud
    out by the edge facing the other, the worst pair; a middle strike, 356): the exchange added 12 units
    (3 %) to the sender's total and was over within three reports. A computer neighbour's stream is
    unchanged (its level is kept and comes whenever the city's wind comes from its side: a level that
    stays, not a flow that is lost).
  - *`seen` is a high-water mark (it overturns "a lower total sets `seen` down").* Setting it down on
    a lower total let any sender (a modified client, a peer-to-peer host, or an honest one that reloaded
    an older save) alternate 1 and 700 and have the whole step deposited at every rise: the review's
    probe closed 4,272 cells (1.09 km², more than a real strike) in 90 minutes of play. `seen` only rises, so
    a total heard again or a lower one adds nothing until it passes what the city has already taken
    in; the most any sender can put in over the city's life is `plumeMax` (and each message at most
    `FALLOUT.friend.step`). The cost: a sender that reloads an older save and re-grows its cloud
    adds nothing for the part it already had, which is right (it was counted).
  - *The baseline of a friend's cloud is the page's (`friendFallout.base`).* "First sight takes
    nothing" could never tell a city that was there from the start from one that came late: the
    sender's report lists a plume entry only once it is above 0, so the receiver never saw 0, and its
    first entry (a few units at 1×, ten percent of the cloud at 3×) was taken as already known. The
    page knows what it saw first: `AtomRegion` keeps, per friend, the total as this page first saw it
    (0 if the friend had no cloud for this city) and hands it as the optional `base` of
    `friendFallout {from, total, base}`. With `seen` unset the sim starts from `base`: 0 takes all of
    it (the city was there), the total itself takes nothing (a newcomer, or a city away for the whole
    drift, is spared), a base above the total keeps the base; once `seen` is set `base` is not read
    (a reload with the sim's `seen` kept takes only what is new). A call without `base` is the old
    rule (the first total is known), which is what the cross-browser script and old callers get. A
    baseline of 0 sets nothing (no fallout state is made for a friend that has sent none: a war city
    in a region would otherwise carry two rasters and a three-hourly update for nothing). `base` is a
    number in 0..`plumeMax` or the call is refused.
  - *A strike is checked against the city's own books (`strikeProblem`, `Atom.struck`).* The sim took
    an `opResolve` `atom` from any known friend with only the id and the bomb-in-the-air tests, so a
    peer-to-peer host or a modified room could level a city again and again with fresh ids. The target
    now keeps the places of the friends whose bomb it has taken (`Atom.struck`: one each, ever, as the
    room's `City.atom.used`) and takes a strike only if (1) that city has not struck this one before
    (refused for good, even while its first is in the air), (2) its last report shows a launch
    prepared or the bomb gone (stage 6 or more), and (3) a total war with it is on this city's books.
    (2) and (3) can be behind the room's word (a returning player is sent its operations before the
    news: `hello` sends `ops` before the war and report messages), so they answer `later` like a bomb
    already in the air (`strikeLater`, which `resolveOp` maps to `later`): the room keeps the strike,
    the page offers it again with each report, and it is taken as soon as the city has been told. They
    do not check the war's state (open, ceasefire) so a kept strike still stands once a treaty is
    signed after it. What this cannot do: a host that forges the report and the war as well can
    still send one strike from each friend slot a region can have (three), no more, and never from a
    city it has not set up; the room's own checks are what stop a real city that is not at war.
  - *The page's notices (`src/client/atomNotices.ts`).* `Game.notice` collapses repeats of a kind for a
    minute, keeping the first text, and toasts a kind at most once in 20 s: a held launch's kind was
    `held:<neighbour>`, so a second, different refusal inside the minute (the room's "still being
    prepared", then "its player is not here") was neither toasted nor in the log. The kind now holds
    the reason (`held:<neighbour>:<why>`): a reason said again still collapses, a different one is a
    notice of its own. Whether the reason is still true is not for the sim to say: `launch.held` after
    a refusal is *the region's last answer*, kept until the city sends the bomb again (the only way to
    learn what the room would say now), and the notice says so ("It stays in the silo until it is sent
    again"); the Bomb tab (step 11) should show it as the last answer with a Send again button. The
    region's race lines (`link.onNotice`) were a 4.5 s info toast, the first finisher's "has the atom
    bomb" among them; `raceNotice` gives each its own logged notice (kind `race:<text>`) and makes the
    bomb in hand, a launch prepared, a bomb fired or fallen a red alert (`bad`: logged, toasted, the
    alert sound), and the plant, fuel, silo and bomb being built news (`info`), a dome stopping a bomb
    news. The first finisher's achievement notice was already there.
  - *Tests.* `tests/war/atomFriends.test.ts` is 27 tests now: the new ones fail without the fixes
    (nine of them verified against the step 10 tip). `tests/war/atomNotices.test.ts` (the kinds of the
    held launch and the race lines). The cross-browser script sets the friend's report and total wars
    by hand and plays a strike that is not taken yet, taken, repeated, a second from the same city
    refused, and another city's refused while one is in the air; the cloud entries now start from a
    baseline of 0 and a lower total changes nothing (`seen` ends at the highest). Changed because
    they asserted what the above replaces: the cloud tests of `atomFriends.test.ts` (first sight, waits
    for the wind, a lower total sets `seen` down), the pinned half of "called back to the silo", and
    `determinism.test.ts`'s `waiting` match.
- **Step 11a (the interface; effects and sounds are 11b): calls the plan left open.**
  - *The summary grew the facts the tab needs, nothing else moved.* `AtomSummary` gains `rules` (the rules' words),
    `plantState`/`siloState` (none, going up, built), `siloWait`, `buildWhy` (the bomb's own gate in words, null while it
    is being built or held), `launchWhy` (the gates before any target: rules, scenario, silo, treasury),
    `targets` (every rival and friend's city with `targetWhy`'s reason, null when a launch could be aimed at it),
    `launch.refused`/`launch.sent` (the region's last answer, and "with the room") and `fallout` (the city has a
    raster); `RivalRace` gains `fuel` (percent while it is still on its fuel: elapsed over `1,500 + delay`). All are
    pure reads, none is hashed or saved; the one test that compared the whole summary names them.
  - *The ladder points at its next step.* Eight rungs (research, plant, fuel, silo, bomb, bomb ready, launch, used),
    each `done`, `now`, `wait` (a reason, the sim's own: `fuelWait`, `bomb.wait`, `launch.held`) or `todo`; the first
    rung not done is never a bare `todo` (it reads `now`), so the tab always says what to do next. The line above it
    (`headline`) names that rung ("Fuel: 50 % of a full load") rather than the region's stage name, because with a silo
    standing and the fuel half made `atomStage` says "Silo going up"; the region's race list keeps the stage names for
    friends (all their report holds) and uses the headline for the city.
  - *The launch card is the plan's, with one reading.* The hold commits `launchBomb` (the $1.2M and the preparation), not
    the firing: the bomb leaves by itself when the bar is full (as at a computer neighbour in step 2), so the card says
    so, lists the consequences before the button and says the preparation can be called off with half back. A
    prepared bomb that can't leave shows the room's last answer (`launch.refused`) with Send again (a plain button: the
    price is paid and the consequences were read at the hold); a strike with the room shows no cancel. The hold is
    pointer events (mouse, finger, pen), 3 seconds on `performance.now` (the bar is drawn a frame at a time, but the
    commit has a timer of its own, so a window with slow frames still commits at three seconds), ending on release,
    sliding off, a lost touch, blur or the button going disabled; Space and Enter held do the same. The press is kept in `atomUi.hold` so
    a test can read it, and `scripts/dev/atomshot.mjs` freezes the clock at 1.5 s for the picture.
  - *Raising the dome sets it to "Superweapons only".* The card's button appears when the dome is charged and its mode
    is off (the one case the sim says a charged dome won't stop the bomb); `super` stops a bomb and keeps the dome out
    of ordinary raids, which is what a player who keeps it off to save its charge wants.
  - *Countdown card.* Top centre, between the war room (left) and the inspector (right); the clock is the raid chip's h:mm of game time on the
    display clock (whole minutes: float maths showed "1:00" for 61 ticks) with "about 3 minutes at normal speed"
    under it; it is also the first section of the Bomb tab (own test ids), and on a narrow window the card steps aside
    while the Bomb tab is open (and its Open the war room button goes while the room is on that tab). "Look at the missile" shows only when `game.atomUi.missile?.available()` (11b sets
    `atomUi.missile = {available, look}`). The raid chip puts the bomb before a battle too and opens the war room on
    the Bomb tab (`Game.openWarRoom(tab)`; the tab is `Game.warTab` now, not component state).
  - *The card a bomb leaves behind* (`atom-after`, from `bombStopped` and the target's `atomImpact`): "N residents have
    left the city; M buildings were levelled" or the dome's save, closed with OK (and "Show the fallout map"); it is
    the page's, so a reload loses it (the Bomb tab keeps the same line under `impact`).
  - *Clean-up is a click tool* (`CleanTool`, id `cleanup`, `src/tools/cleanTool.ts`): arming it opens the radiation
    map (and puts the previous map back when it is put down), closes the war room, draws the 128 m ring from the
    `cleanFallout` preview (amber when it would work, red with the sim's refusal in the hint otherwise) and the
    price; a click hires a crew and the tool stays out for the next (three at a time). Its bar (`cleanup-bar`, Done)
    is the way out on touch.
  - *The race on the map.* Pips (six: plant, fuel, silo, bomb, ready, launch; the last two red), a fuel bar while the
    bomb is unfinished, a dashed frame once a bomb is ready or being launched, a star on the first finisher, an arc
    with a dot flying along it for the city's own strike (from `fired.tick`) and for a bomb inbound, a cloud on a
    town a bomb has fallen on (the flight over, `rival.fallout` 0.5 or more, or a friend's `hit`).
  - *`reduceFlashes`* is a settings key (default from `prefers-reduced-motion`, false where nothing can ask) and a
    "Soften flashes" check in the Graphics block; 11b reads it.
  - *Tips.* Six, each with its condition: `atomRace` (a neighbour or friend at fuel or beyond), `atomReady` (the bomb in
    the silo), `atomLaunch` (a launch being prepared), `atomInbound` (a bomb in the air), `atomFallout` (fallout in the
    city), `atomWinter` (the badge shows); the spy tip names the atom bomb works now.
  - *Tone.* A test reads the interface files whole (comments too) and the six tips for "casualt", "killed", "dead",
    "victim"; the view model's output is held to it at every stage.
  - *Touch.* New controls are `.btn.small` (covered by the xs rule) except the hold button (`min-height: max(2.6rem,
    40px)`, `touch-action: none`); `e2e/m39-touch-scale.spec.ts` covers the countdown card's buttons in a real rivals city
    with a bomb sent by the cheat, the Bomb tab, and the hold button as a stand-in (a real one needs a bomb in the silo).
  - *No new command or cheat,* so the lockstep lists and the cross-browser script are untouched. Test API: `getAtom()`,
    `openAtomTab()`, `getFallout(x?, z?)`.
  - *Found by looking at the pictures (all fixed in this step).* The small red buttons were red on red (`.btn.small.danger`
    is a red-text rule from the room panel: the dome button is `.atom-raise` now); the ladder's bars had no height (the
    war room's `.war-bar` is `flex: 1`, which in a column gives no height); the clean-up tool's hint and the radiation
    map's reading sat on each other (the reading goes under the hint while the tool is out); the ladder said "Not built"
    of a plant and silo a blast had taken after the bomb was used (it says "No longer standing"); the card for a
    stopped or landed bomb covered the room's edge (it sits to the right of it).
  - *A launch held on by touch cancelled itself (found by the dev scene's touch test, fixed).* The held button commits at
    three seconds and the launch card gives way to the launch-under-way card, whose Cancel button then stands under
    the finger that is still down; lifting it (a tap synthesised on release) pressed Cancel and called the launch off at
    once. Now `AtomUi.commitPress()` guards what takes the button's place until the pointer that held it comes up (any
    of pointer, touch, mouse, key or blur) and 700 ms after, and a button that has just mounted is inert for 400 ms
    (`useArmed`); a lost release frees it after 15 s. The commit also has a timer of its own beside the frame loop (a
    window drawing slowly, as software rendering does, committed at the next frame, seconds late).
  - *Dev scene* `node scripts/dev/atomshot.mjs <out>` (after `npm run build:test`; env `ONLY=racing,map,ready,hold,prepared,phone,
    countdown,raised,stopped,hit,used,clean,settings` picks scenes, earlier ones they need run first; `NOSHOT=1` plays
    them and checks what the page reports without taking the pictures, about 80 s for `phone`; `PW_CHROMIUM` per CLAUDE.md in
    a VM without Playwright's revision; `scripts/dev/montage.mjs` takes it too now): the battle-map scene's town plus
    a nuclear plant, the HQ, the enrichment plant, the silo and a dome, every tier by cheat. It holds the launch
    button by mouse (let go at 1.5 s with the clock frozen for the picture: no launch; held on: the launch starts) and by
    touch (CDP touch events on the phone's width: a finger let go early starts nothing, a finger held on does), and throws
    if either does the wrong thing. The pictures are 24 in all: racing, the map with races and with a strike, ready, the
    hold halfway, prepared, the countdown (the dome off, raised from the card, in the room), stopped, landed, used,
    the clean-up tool armed and after a click, and the phone and tablet widths.
  - *Tests.* `tests/war/atomView.test.ts` (23: the view model at every stage of the race on a real town, the hold's
    arithmetic, the dome's sentences against the sim's own answer, the countdown, the race rows, the tab's condition, the
    fallout lines, the tone), `atomCleanTool.test.ts` (5: the tool with the real sim), `atomUi.test.ts` (7: the card, the missile hook, the held button, the guard after a committed press),
    `atomState.test.ts` (the tone test now reads the interface files and the six tips; the summary's new keys),
    `shell.test.ts` (`reduceFlashes`: 2), `atomRival.test.ts` (the rivals' new `fuel`). No golden moved.
- **M40 step 11a review fixes** (20 findings from two readers, 15 distinct once the doubles are counted once).
  - *Sending the bomb again is held like the first launch.* The prepared-and-held card's "Send it again" was a plain
    button that put the one irreversible thing in the game in the air on a tap; it is the same `HoldButton` (three
    seconds, keys, touch) and the consequences read before it are the card's. The first launch's hold may be long past by
    the time a ceasefire ends, and the target can be changed on the card, so the hold is the guard each time.
  - *A guest cannot launch, and the button says so.* The room allows `launchBomb` to the host alone (`roomRefusal`); the
    launch card is dead for a guest in a shared city with the room's own words (`HOST_ONLY_LAUNCH`, exported from
    `rules.ts` so the room and the card cannot drift) instead of letting the 3 s bar fill and then refusing.
  - *Keys and fingers on the held button.* Every keydown of Space or Enter on it is swallowed, auto-repeat included, and
    only the first begins the hold (the window's Space handler acts on any keydown that was not default-prevented, so the
    repeats paused and resumed the game thirty times a second); a finger that slides off ends the hold on the move that
    leaves the button's box (`pointerInside`), because a touch is captured by its button and never fires a leave. The mouse
    still ends it on leave.
  - *Stop building asks first,* in the house style (`dip-confirm`), and says what stopping costs: the build is lost, what was
    paid stays spent, a restart begins from nothing and pays the first instalment again (`stopTerms`, and `buildTerms` says
    it before the build starts). The caption "What has been paid stays spent" read as if the build could be picked up again.
  - *The first bomb's tip does not cover the countdown card.* Both stood at the top left on a phone or tablet, the tip on top,
    hiding the clock and the dome button the tip tells you to press. While a card is up (`.atom-countdown ~ .guide`) the tip
    stands above the toolbar. Measured in Chromium on the real stylesheet at 390, 800 and 1280 px: no overlap.
  - *The scenario refusal comes first.* A scenario city has the Bomb tab hidden unless something of the race exists
    (`AtomSummary.allowed` is false there and `rules` says "The atom bomb is not part of a scenario"); the ladder's first rung
    gives that reason instead of 24 tiers of research for a race that cannot finish. `atomRulesWhy` and `bombAllowed` are
    untouched (the sim's gates keep their order); only the summary says it.
  - *"Raise the dome now" is offered only when raising it helps,* and its result is read like every other action's. The
    summary's `inbound.raisable` is `bombStopped(sim, true)` (the same read as `stops`, as if the mode were one that rises
    for the bomb); a dome that is dark, unstaffed or unpowered says "isn't working", not "raise it". A refusal (a guest without
    the `defence` role) is a toast with the sim's reason and a sound, as everywhere else.
  - *Region map cloud.* A friend's city gets the cloud only from its own report (`hit`): the sender's flight timer proves
    nothing about a friend (its dome, or its page not having taken the strike). A computer neighbour keeps the timer and its
    fallout (`cloudOnMap`).
  - *The countdown card is not a live region.* It was `role="alert"` round a clock that changes eight times a second. Now a
    labelled group with one hidden alert whose words hold no figure (`announce`: the sender and the dome's state in a phrase),
    so a screen reader hears it once and again only when the dome's state changes.
  - *Words.* "1 seconds" is "1 second" (`playWords`); a computer neighbour's launch is counted in the war room's own unit,
    months of a game day each ("leaves in about 10 months", `warTime`/`launchWords`; "leaves within the hour" at the last),
    where it said days by dividing by 24, which read 30 times further off than it was; the embargo line says "computer
    neighbour" (the sim embargoes those only).
  - *Touch.* "Show where" has the phone's 24 px target (`#ui[data-width='xs'] .atom-countdown .link`) and `COVERED` in
    the touch-scale e2e looks at it.
  - *The clean-up tool after it is put down.* The answer to a click made just before Escape or Done no longer draws the ring
    or a hint on the next tool: the click's `then` checks an epoch that `activate` and `deactivate` bump. The crew that went is
    still announced; a refusal arriving late is a toast.
  - *Not changed.* Nothing in the sim's hashed state moved: `bombStopped`'s new argument defaults to the old read and nothing
    the sim runs passes it; the five goldens pass unchanged.
  - *Tests.* `tests/war/atomComponents.test.ts` (10: components called without a browser, `preact/hooks` stood in for by
    plain stores: the held button's keys and sliding finger, the again button, the guest, the stop question, the countdown's
    live region, the stylesheet's rules), `atomView.test.ts` (+ the real dome's states against the card, the scenarios, the
    words, the cloud), `atomCleanTool.test.ts` (+1).
- **M40 step 11b: the effects** (`src/render/atom.ts`, the numbers in `src/render/atomFx.ts`), made and judged on the Mac
  in real Chrome on the GPU.
  - *Display only, from the summary and the display clock.* The summary gained three read-only facts the effects need
    (`inbound.warn` and `inbound.side`, `fired.side`, `impact.at`, null from a save whose impact predates `at`); nothing
    hashed moved. The missile's place is `inboundAt(flight, ground, displayTick)`: from 5.2 km out on the sender's side,
    a parabola 1.7 km high, diving onto ground zero at `arrive`; a sender with no side comes from the east. Pausing
    holds it where it is, as it holds the sim's flight.
  - *The city's own bomb* stands in its silo with its nose out of the open hatch while it waits, then rises straight up
    for 40 ticks and bends away towards the target's side (`outboundAt`). The hatch is an overlay (two half discs slid
    apart over the model's own hatch, a dark shaft between), opening over the last 15 % of the preparation, open while a
    prepared bomb waits, shut 160 ticks after it has gone. Its place is the hand-made silo's hatch (the middle of the
    site, 4.3 m up, 4.9 m across) or the generated one's (3 m back, 6.4 m), by whether the war models have a silo.
  - *The missile is drawn 2.6 times its model's size* (a toy, "comically huge") in flight, its model's own size in the
    silo; `handmade.unit('atombomb')` when loaded, a generated rocket in the same colours otherwise.
  - *The cloud is camera-facing puffs shaded as small spheres* (two triangles each, one draw call): 500 at High, 300 at
    Medium, 120 at Low, bigger as they are fewer so the shape stays full; stem, cap (a rolling torus) and a ring round the
    stem that shows only while the cap is up. A thinning part shrinks and drops its puffs one by one rather than going
    see-through (a first try dithered them, which read as speckle), so nothing needs sorting. It rises and spreads for
    20 s of play, glowing orange as it goes up and cooling to white in about ten; the stem goes between 3 and 9 game
    hours, the cap drifts with the city's wind at 70 m an hour and is gone by 22. Its age is the landing's tick on the
    display clock, or the real seconds since this page saw it land if more (a pause right after the landing doesn't
    freeze the cloud half risen).
  - *Flash, ring and shake run on real time from the moment the display clock crosses the landing* the page watched (a
    page that loads after the landing shows the cloud, not a flash). The flash is a glow over ground zero plus the frame's
    exposure (`1 + 2.4 x flash`): 0.3 s at full, gone by 0.9 s; with `reduceFlashes` a 0.8 s fade that never passes 0.45 and
    never jumps, and no shake. A bomb the dome stops gets a smaller pale-blue flash high over the city, no ring, cloud or
    shake. The camera shake is the disasters' way (added after the camera is placed), 9 m easing out over 1.6 s.
  - *"Look at the missile"* follows it from the side of its way and a little behind, high enough to look down on it,
    with the missile in the middle of the view (outside photo mode the camera can't look up into the sky); any move of
    the player's own ends the follow, and at the landing it pulls back to 2.6 km over ground zero. The card is told when a
    missile appears or goes (a paused city sends no updates to redraw it: found when the card had no button in the GPU
    run).
  - *The radiation tint* reads the radiation map's values (ground from its first amber band) every 4 s while the city
    has fallout and the quality draws it, into a 128² texture the terrain shader turns into a straw-yellow, speckled
    stain; the map itself stays the reading. Air alone tints nothing.
  - *Cost switches* in `QUALITY_PARAMS.units`: `atomPuffs` (500/300/120), `atomTrail` (60/40/24), `atomTint` (off at Low).
    `renderStats().atom` reports the cloud's calls, triangles and puffs (at most 3 calls and about 1,260 triangles: the
    plan allowed 6 and 4,000; a unit test stages every moment at every quality against those caps).
  - *Sounds:* `atomWarn` (a two-tone hee-haw siren, 2.5 s, as loud as the raid siren) every 6 s of play from the warning,
    `atomTick` each second of the last ten (both on the display clock: a pause silences them, a jump plays at most one),
    `atomBlast` and, 2.2 s later, `atomWind` at the `bombLanded` event (it was the meteor's `boom`). Offline renders:
    peaks 0.079, 0.097, 0.528, 0.105; nothing clips.
  - *The nuclear winter's look* (step 5's `worldLook`) was checked at full depth: snow over everything in what would be
    July, a grey-blue sky; left as it was.
  - *Frame times* (Mac, Chrome, frame cap off, the 100k bench city, cloud and missile staged with `showAtom` over the
    city's middle, back to back with a plain run): High overview 7.23 → 7.22 ms average (p95 10.7 → 11.1), Medium 4.16 →
    4.32 (6.7 → 7.0), Low 2.99 → 3.01 (3.9 → 3.9); 3 more draw calls. City and street views with the cloud off screen
    unchanged within noise.
  - *Test API* `showAtom(stage)` stages any moment for a picture (`AtomStage`), `getAtomFx()`; `atomshot.mjs` gained
    `GPU=1` (real Chrome) and the scenes `fx`, `fxlow`, `fxnight`, `street`, `hatch` (staged, in photo mode for the low
    camera and the hour) and `missile`, `tint`, `winter` (played for real).
- **M40 step 11b review fixes** (eight findings from two readers, each with a test that drives the real `AtomEffects`
  from the summary over ticks: `tests/war/atomFxLive.test.ts`, with a real `CameraController`).
  - *A landing is shown when the display clock reaches the sim's real landing,* not its planned tick: the sim keeps
    `inbound` past `arrive` while a battle or an earlier blast holds it back, and sets `impact.at` at the real landing.
    The effects keep the flight until its end is shown (the summary drops it at the landing, which a trailing display
    clock may not have reached), and flash, ring, shake, sound and the follow's pull-back come from that end. The dive
    now ends `ATOM_FX.hover` (60 m) over ground zero, a moment before `arrive`, and circles there until then: a held
    landing keeps the missile in the sky, and a normal one bursts in the air (the flash was already drawn 60 m up).
    The cloud never shows before its flash (a trailing clock showed puffs at age 0). A landing the clock reaches more
    than `flashWindow` (6 s of play) late, or one already there on the first frame (a page loaded after it), shows as
    a cloud with no flash or sound.
  - *A dome's stop* is seen from a new read-only `AtomSummary.stopped` (a count), timed between the last tick read and
    the current one, never before `arrive`; it gets its pale flash and its own sound `atomStopped` (a muffled thump
    and the dome ringing; offline peak in the probe's range), once.
  - *Sounds come with the flash,* not the `bombLanded` event: `blastSounds(stopped)` is the one list (`atomBlast`, then
    `atomWind` 2.2 s later, or `atomStopped`), played by `renderer.atom.onBlast`, which fires once per end shown. A
    landing never shown (a page that wasn't watching) is silent, as it has no flash.
  - *The siren is spaced in real time* (every 6 s, never closer than its own 2.5 s), and sounds only while the display
    clock runs; at 3x that is every 18 s of play rather than overlapping itself.
  - *"Look at the missile" roams:* `CameraController.roam` lifts the map-edge clamp and the zoom limit (to 6 km)
    while it follows, so the missile is in the middle of the view from 5 km out (the clamp had it off screen for the
    first 70 s). The follow remembers the pose it set; any other change (the player, "Show where", a preset, a
    fly-to) ends it on the next frame, and the camera's limits apply again at once. At the landing it stands back over
    ground zero at 2.4 km or the player's own distance, turned and tilted as the player had it; when the city's own bomb
    it followed has gone, the player's whole view comes back.
  - *Both missiles at once:* the bomb on its way in and the city's own (in its silo, or leaving) are two meshes sharing
    one model, their trails in one draw call; "Look at the missile" prefers the one coming in.
  - *The lift-off's scale eases* from the model's own size to the flight's over the first fifth of the turn
    (`outboundScale`), where it jumped at the turn's first tick.
  - *An independent check of these fixes* (a workflow: each fix undone in a worktree, nine of nine caught by a test;
    three readers, a skeptic per finding) found seven more, all fixed with a test that fails without the fix:
    - *A bomb warned while the last one's end is still waiting for the display clock* no longer takes its place: ends
      are read against the flight as it was before the read, the waiting end keeps its own flight (drawn and followed
      until its flash), and a dome's stop takes that flight's tick and place.
    - *Each end is shown once:* a sim put back to before a landing or a stop (a co-op city's resync) and played on to
      it again doesn't flash, shake or sound it twice (`AtomEffects.ends`, the last 16 shown).
    - *The camera's limits ease back in after a roam* (`CameraController.release`, `home`): the allowed area and zoom
      shrink from where the view is to the map's own over about a second, so a drag that ends the follow carries on
      without the view jumping onto the map or the grabbed point being left kilometres away, and a wheel turn out
      never zooms in (`zoomBy` reads the same limit). The roam is never ended by clearing the flag.
    - *"Look at the missile" asked again* while following keeps the player's own view to give back.
    - *A fly-to that ends the follow* ("Show where", a notice's Show, following a battle) builds on the pose it finds;
      when it kept the follow's turn and tilt, the player's own are put back (a preset sets its own and keeps them).
    - *In a shared city* "Look at the missile" stops following a friend's camera first, as every other camera command
      does (`Game.following = 0`; a one-liner in `Game`, not covered by a unit test).
    - *The siren goes on while the sim holds a landing back* (the missile circling overhead), not in the two seconds
      at the planned landing; the countdown's ticks stay bounded by it. The countdown card says so too: past its
      time and still in the air, "It is over the city now, and falls as soon as the fighting here, or the last blast,
      is over" instead of "Lands in about 1 second" for up to 90 s (`Countdown.held`, `when`).
- **M40 step 12: the end-to-end tests** (`e2e/m40-atom.spec.ts`, one player; `e2e/m40-friends.spec.ts`, two).
  - *A shorter wait for a friend's strike, for tests only.* The region room keeps a friend's atom strike only once the
    launch has been prepared for `REGION_LIMITS.atomPrep` (20 real minutes). The local relay takes `--atom-prep
    <seconds>` (`RelayOptions.regionLimits`, passed to each `RegionRoom` the way relay tests pass limits), and the e2e
    config starts it with `--atom-prep 20`. The Worker online has no such switch; nothing else reads it. A relay already
    running on 8787 without the flag (the config reuses one) makes the spec read the room's refusal ("waits N minutes
    more"), wait it out when it is two minutes or less, and send the bomb again with a second hold.
  - *The war is kept still while the specs wait.* A launch's preparation is 288 war hours (twelve game days at full
    defence funding). Across that wait any battle moves the war's score: a raid lost made the city a vassal, one won
    made the neighbour capitulate, and either ended the total war the launch needs. The specs set the computer
    neighbours' forces to nothing each day (`rival` cheat) and the city keeps only its HQ, so only the specs' own moves
    decide the war.
  - *Towns big enough to run the silo.* The forces take at most a quarter of a city's workers, the HQ first and the
    plant and silo last. Adaville on m39's river map (about 1,500 residents) never staffed its silo, so it is founded
    on the coast map m40-atom uses (about 2,200 then); Samford keeps the lakes map.
  - *Samford's HQ stands east of the town,* beyond the blast and the closed ground: the war room opens only while a
    city has a military HQ (it is the seat of power), and a city whose HQ the bomb took must build another before it can
    make peace or declare war. Left as it is (the seat of power is the design), and noted here.
  - *"Its dome down"* is a dome Samford builds once the war is open, too late to have charged; the card says "still
    charging (0 %): it can't stop this bomb yet" and the bomb lands.
  - *"Pacts gone"* is checked on Ada's pact with a computer neighbour, accepted from the Diplomacy tab before the war
    and ended by the strike: the only pacts the room drops for a pariah are pacts of friendship, which are binding, and
    a war between the two players has already ended theirs.
  - *"May declare at once"* is shown by peace and a declaration straight after it: Samford offers peace, Adaville accepts,
    the Friends row says the region lets any city declare war on Adaville at once, and Samford's declaration is
    accepted with no cooldown.
  - *The tips are checked by their conditions:* for each, the tips are turned on with every other tip marked read and
    the war room shut, and the card must come up by itself with the tip's own words once the city reaches the moment
    (a neighbour racing, the bomb in the silo, a launch prepared, a bomb on its way, fallout, the winter).
  - *Found by the pictures and fixed:* the radiation map's reading stood under the zone tool's hint, its first line
    hidden (step 11a moved it below the clean-up tool's hint only; it now keeps clear of any tool's hint, measured, and
    the spec asserts the two don't overlap); the region map's cloud mark sat over the north town's travel times (it is
    drawn left of the town now, clear of the times above and the race's pips and star to the right).
- **Wrap-up: fallout's half-life 9 game years, not 8.** The brief asks that "nothing can be built or zoned
  for decades of game time"; at 8 years a strike's core reopened after 18.6, a little under two decades. At 9
  it stays closed about 21 years (12.5 hours of play at 1x), the 0.3 rim about 5; a computer neighbour's
  level halves on the same clock. Nothing else moves: no golden holds fallout, and the cross-browser test's
  atom section compares each browser with Node as it runs. The tests that named the old years now name the
  new ones (`tests/war/atomFallout.test.ts`), from the same formula.
- **Step 13 fixes: the bomb's record survives a welcome, and a firer's firing survives a crash** (both found by the
  region soak's atom act; each has a test that fails without the fix).
  - *The welcome's older copy no longer overwrites the room's newer word (`RegionLink`, case `rwelcome`).* The handler
    awaited `take(region)` and `reportNow(true)` (which sends the report, then waits for the city's save) and only
    then gave the welcome's `atoms` and `winters` to the `AtomRegion`. The report is what tells the room a bomb fell:
    it adds the mark `boom`, sends `{t:'atoms'}` (and `winters`) whole, and that message is handled while the welcome
    handler still waits for the save, so the welcome's older list was put over it and the page lacked the mark until
    the record next changed or the page was reloaded (the soak: a target that lost its network in the countdown kept
    `["2:ready","2:fired"]` for eleven minutes where the room had `["2:ready","2:fired","4:boom"]`). The sim never
    lost a winter (each id is applied once, whichever list carries it); the page's `winters` list could. **Call: the
    welcome's copy is taken first, synchronously, before anything in the handler is awaited**, which is the order the
    room sent it in, instead of holding `atoms`/`winters`/`atomFirst` until the welcome is done as M39 holds friends'
    messages (`friendsHeld`). That is the simpler fix that is correct for every interleaving, nothing is ever held
    back or replayed (a held message from a link since lost would need the same "dropped" care `friendsHeld` takes),
    and the two lists reach the page before the save rather than after it. `AtomRegion.welcome` has no dependence on
    the region having been taken yet (`friendWinter` needs only the city's sim). The ordering is the whole guard; a
    version or length check on the list was considered and not added, since a list that only the room's order can
    make older has nothing a check could tell apart that the order does not. `atomFirst` was never affected (a
    fact, not a list). Tests: `tests/war/atomWelcomeOrder.test.ts` (the room played by hand against a link whose
    save waits: the record, the winters, the welcome alone, a return, the first finisher's word; the first two fail
    without the fix) and `tests/war/atomWelcome.test.ts` (the soak's case through a real room: the target offline
    when the bomb lands, back in the region with the room's whole record).
  - *The city is saved right after the room keeps its strike and the firer's sim applies it (`RegionOps` `keep`).* The
    room keeps one atom strike a city, ever, and answers `opKept` at once; the firer's page applied it
    (`missionResult` → `fired`, the pariah, the reputation at 0, the winter later) but nothing saved the city, so a
    crash restored an older autosave: a city that never fired and was no pariah, while the room held its bomb as used
    for good and refused every later send. A city that *takes* a strike has always been saved before the room is told
    (`Game.takeOp`); the firer is saved after it has applied the answer, the only order open to it (the room has
    already decided). `OpsHost.keep` is called by `RegionOps.settle` when `missionResult` for an `atom` op was ok
    (a strike the room turned away, an op the city could not apply, and every other operation save nothing);
    `Game` wires it to `saveTo('auto', 'Autosave', true)`. `saveTo` answers false when a save is already under way,
    and that save may have started before the firing was applied, so `RegionOps` tries again up to `KEEP_TRIES` (5)
    times a second apart and then leaves it to the autosave; a save that throws is tried again the same way and
    never breaks the settle. **Left as it was:** the window between the room's answer and the end of that save (a
    crash in it loses the firing as before; the page asks again after a restore only if the sim kept the strike
    pinned, which an autosave made before the send does not), and the soak's two `excused` lines for a firer restored
    from a save older than its strike stay in the judge for that window. The soak's pages pass the same hook
    (`atomPage`'s fifth argument, its world's autosave) and `AtomPage.autosave` is the city as the page last saved it
    for the bomb. Tests: `tests/war/atomFirerSaved.test.ts` (a firer whose page applied a kept strike, restored from
    its latest autosave, still holds `fired`, is a pariah and has reputation 0; fails without the fix; a strike
    turned away leaves no save; `RegionOps` on its own: when it saves, when it does not, the retry).

## Phase 5 end (SPEC-5.md, "When every milestone is done")

The three wars played as a player would, through the real UI on the Mac's GPU (headed Chrome, 1280×800, High on
the page judged, Low at 1100×760 on the others, tips on), kept as `e2e/phase5-finale.spec.ts` (`@playthrough`;
`PHASE5_GPU=1` plays it in a real Chrome window): 1, a city with rival neighbours from the main menu, grown with the
mouse, an HQ and a barracks from the Military bar, a raid lived through, an expedition from the Send tab, war
declared and peace proposed from the Diplomacy tab, every war room tab, a computer neighbour racing for the bomb;
2, two players in a region on the local relay and a third watching, war turned on in the Region panel, declared
from the Friends block, a live battle both command on the battle map, peace by treaty; 3, the race between two
friends, the nuclear plant, enrichment plant and silo from the toolbar, the bomb from the Bomb tab, total war, the
launch by the real three-second hold, the countdown, flash, cloud and landing on the target at High, the radiation
map, a clean-up crew, the winter on both cities and the firer a pariah. Cheats only skip waits (money, research,
a project's stages, the fuel and the bomb, fast-forward, a raid brought near). One line a finding:

**Fixed**
- *"0 of the 1,208 residents nearby head for the shelters"* (a raid's and a bomb's warning, the countdown card): with
  none in reach, "None of the 1,208 residents nearby can reach a shelter" (`shelterSentence`, `src/ui/warWords.ts`;
  `tests/war/warWords.test.ts`).
- *"1 of our units were knocked out"* (an expedition's notice; "1 of your 4 units were" on an ally's Help card and
  notice): the verb agrees, a whole force lost is "all 4 of its units" or "your only unit", "the rest" go home only
  when some are left (`unitsKnockedOut`, `helpOverLine`, `helpOverNotice`; `tests/war/helpView.test.ts` had pinned
  "1 … were" and now expects "was"). A raid's report says "none of theirs knocked out", not "0 of theirs".
- *"No units yet"* in the Forces tab after a raid took them: "No units".
- *A raid closed both power plants and the advisor said "Build a power plant"*: with a plant out of action it names
  it and the hours left, and offers buying from a neighbour (Region panel) for power and water, only when the city
  has neighbours (they never sell sewage) (`tests/advisors.test.ts`).
- *The battle bar named a raid's six industrial objectives "Target"*: zoned objectives are named by kind (Industry,
  Homes, Business; ids are one counter for buildings and civic buildings) (`objectiveName`).
- *"1 buildings knocked down (0 residents moved out)"* in a battle report: `damageLine` counts agree and drops a
  move-out of nobody.
- *Notices stood over the battle map*, hiding the defender's order buttons and log at 1100 px: with the map open they
  stand to its left (`.toasts.beside-map`), except at phone width where the map takes the screen; the playthrough
  checks the boxes don't overlap.
- *The battle map said "step 40 · frontier 64" and "heard: order 1, from step 56"*: "2 orders so far" and "heard,
  from 0:28" on the battle's clock (the room stamps an order a moment ahead, so "heard at" would read as the future);
  the step and frontier stay in the tooltips (`orderAck`, `tests/war/battleMap.test.ts`).
- *A city joining a region was told twice* ("Kitsbury joined the region." from its page, again from the room): the
  room no longer sends that notice to the city joining (`relay/tests/joinNotice.test.ts`, fails without the fix).
- *Notices without a full stop* (diplomacy notes, the room's lines, the race lines): `Game.notice` and the room's
  toasts end every notice as a sentence (`asSentence`); the sim's note texts are unchanged (they are hashed).
- *"Score 0 after 0 battles"* on a war's card: "Score 0, no battles yet." (`warScoreLine`; m39-friends' "Score" holds).
- *A strike gave its target three notices at once* (the room's "Adaville has fired the atom bomb at Samford", the
  intelligence note "… at the city", the sirens), and the racer heard its own steps in the third person
  ("Adaville has begun building an enrichment plant"): the page lets pass a race or bomb line the room says of the
  city itself (`ownRaceLine`), and the intelligence note of a bomb is logged without a toast (`quietIntel`); the
  room's broadcast is unchanged (M40's `regionAtom.test.ts` has every page hear it) (`tests/war/atomNotices.test.ts`).
- *"The Enrichment plant is open!", "The Primary school was destroyed"*: names drop their capital inside a sentence,
  except a proper name ("Sunfield Commons") (`nameInSentence`).
- *The Diplomacy tip came up as the bomb landed* and stayed over the cloud: tips for a moment that won't wait (a raid
  coming, a live battle, a bomb in the air) go before general ones still waiting (`Tip.urgent`, `pickTip`;
  `tests/tips.test.ts`; the list's order is unchanged).
- *"Autumn: winter is three months away"* under heavy snow and an ash sky: under a nuclear winter the warm seasons
  say the cold stays (`seasonNotice`, `src/ui/weather.ts`).
- *Offering peace while losing, reparations and tribute started as "the neighbour pays"*: in an offer of peace in a
  war the city is losing they start as the city paying, by its own taxes (`termPayer`).
- *"Power 25 units" beside "Keeps 0 of 12 units"* in a military inspector (and the Upkeep tab): power in MW there, as
  the Region panel says.
- *"Forces are sent from a working military HQ"* after a raid left the HQ under repair (it stood on the map, so the
  player couldn't tell why): the refusal names the cause, "The military HQ is being repaired (18 h left): …", or
  under water, still being built, short of staff (`hqRefusal`; `tests/war/raid.test.ts`).
- *"… and a nuclear winter is coming"* on the aftermath card beside the notice "A nuclear winter has begun": the
  winter starts with the blast's last slice, as the card comes, so "has begun" (`tests/war/atomView.test.ts` updated).

**Not the game's** (the spec, now fixed in it)
- The thoughts card over the war room (the earlier session): a window behind others was throttled and Shift+M
  toggled the room shut; the spec asks the game whether the room is open and keeps its windows unthrottled.
- Tips a step late: the game picks a tip every 2 s and the spec looked for 300 ms; and after "Got it" the card
  redraws up to 300 ms later, so the spec waits for it to go before reading the next.
- A milestone's banner over the build spots: the spec's first steps take 4 s of real time and the banner 9 s
  (probes: it closes on time, behind another window and in a region too); the spec clicks it away, as a player would.
- Research tips over the fallen city: the research cheat finishes 24 tiers at once and queues every research tip.
- A different town and war every run of test 1: the New city screen offers a new map seed each time; the spec fills
  in one (the earlier session's `cj67eb`), and gives a raid's repairs their hours before it sends a force.

**Left, with a proposal**
- *Young rival cities fall fast* (an aggressive neighbour raided, went to total war, took the HQ, a vassal within
  days): a grace for a city's first war, no total war declared on a city under 3,000 residents or two years old.
- *One raid blacks out the town* (both coal plants wrecked: 48–96 h without power, approval 16 %, jobs 0): a wrecked
  plant keeps half its output while repaired, or an emergency import offered at a premium; the advisor now points
  at buying.
- *The Send tab gives no odds*: a rough odds line from the force against the town's defences at the last report
  (or "unknown without a spy report").
- *A refusal gives no reason* ("turns down the city's proposal"): the computer's answer should name its main reason;
  that is the sim's note text, hashed in the M36 golden, so it wants a deliberate golden update.
- *The bomb doesn't move the war score between friends* (score 0 after the strike): the room could count a kept strike
  as a decisive battle.
- *"Fallout 0.97" on the radiation map*: the tested M40 format; "Fallout 97 % (heavy)" reads better.
- *"Nuclear winter, year 1 of 6, 23 °C" as the card says one "is coming"*: factual (it cools as the ash spreads); left.
- *A tip on screen whose moment has passed stays until dismissed*: P15's rule (cards don't vanish while read); left.
- *The toy mushroom cloud's puffs read as hard balls close up* (flat-shaded spheres): the M40 look, fine from the side
  at a distance; softer puffs (a noise or rim-light term on the puff material) would read more as smoke.

**Fixed in the cloud session, after the Mac's commits** (reviewed there: every commit's tests, the goldens, typecheck
and lint rerun; the fourteen pictures looked at)
- *The war room's eleven tabs wrapped to three rows* (Reports alone): the war room's tabs take a little less padding
  (`.war-room .tab`), so the eleven sit in two rows at 1280 and 1100 px (measured in the browser: three rows before,
  two after); narrow widths keep their own padding. `e2e/m39-touch-scale.spec.ts` passes.
- *The scale drop-down's options were cut off*: the options are a word or two (`scaleName`: War, Total war, Skirmish
  war, A rising) and what the chosen scale means stands beneath (`scaleHint`, `dip-scale-hint`, `dip-fscale-hint`),
  in both declarations (computer neighbours and friends); `tests/war/warWords.test.ts`, `e2e/m36-diplomacy.spec.ts`.
- The Military bar's tooltip said "25 power units" after the inspector moved to MW: now "25 MW of power".
- `hqRefusal`'s commit had left `sendRefusal`'s comment above it: moved back.
- *"Fallout 0.97" on the radiation map* stays: it is the sim's tested query format and the line goes on to say how
  long the ground stays closed, which is what a player needs.

## Phase 5 checks (the Mac's GPU, after the phase's end)

- *The playthrough in one go* needs `PLAYTHROUGH=1` beside `PHASE5_GPU=1`: the config leaves `@playthrough` tests
  out otherwise (`grepInvert`), so the bare command runs nothing.
- *The playthrough's kept pictures replaced*: the run after the cloud's two-row war room tabs drew them in the
  current interface, so they replace the committed ones (same scenes).
- *The top bar folds when what it shows doesn't fit*: a raid's or a bomb's chip, or a nuclear winter's badge,
  pushed a war city's speed buttons and menu off a 1280 px window (and 1100). The bar now measures itself after each
  drawing and on a resize and folds its lesser buttons into the More menu, as a narrow window's does, the badge in
  its short form (`topbarFolds` in `src/ui/layout.ts`, tests/layout.test.ts; the playthrough checks the menu
  button stays in the window). Measuring rather than a width class: the chip's words and the badge's vary.
- *The phone battle map test's flake* (`m39-battlemap.spec.ts`, "on a phone", `m0.canvas.w` 0 at line 370; it failed
  three runs of five here, and once in the full run before M40): the map's draw loop starts after the sheet's first
  paint and records its picture's size on its first frame; Playwright's Chromium draws this page at about 8 frames a
  second (SwiftShader), and the test read the size right after the sheet showed, before two frames had passed
  (a probe: the canvas laid out at 362 × 371 but still the default 300 × 150, the recorded size 0 × 0, then set a
  frame later). Not a game fault (the map draws on its next frame); the test now reads the size once the map has
  drawn (`drawn`, as its `pointsWhen` does for clicks), the check itself unchanged (wider than 300, taller than 150).
- *Frame times for the war on the GPU* (`framebench.mjs bench-results/war.gz`, the war city `battlebench.ts --guards
  --dome --super robot --save` keeps: 93k residents loaded, a charged dome): every view's average is inside SPEC-3's
  budget at every quality (High: the battle 6.4–6.6 ms, with the battle map open 6.6, with the war room open 6.4,
  units 7.7, aircraft 9.4–10.0, the plain city 10.0; the city view was 12.1 ms at High at model batch 5). New views,
  each run in a page of its own (a battle left running refuses the next): `battle+map` stages the same force as a live
  battle the city defends through the test builds' stand-in for the room and opens the map; `battle+room` opens the
  war room; `units` and `aircraft` put 36 units at the war city's barracks, depot and an airfield (laid beside a new
  avenue when no road has room: aircraft only fly from an airfield). The stand-in's call now carries `super` when a
  superweapon is in the force, as the room's does (without it the city declined the robot's live battle).
- *The aircraft view's long frames* (High p99 27–52 ms, one frame of 79–293 ms; Medium one of 95): the profile puts
  them inside WebGL draw calls (driver stalls, mostly as the view warms up), not the game's own work, whose average is
  inside the budget. No clear fix; left to watch.
- *`supershot.mjs` and `unitshot.mjs` take `GPU=1`* (a real Chrome window, as `atomshot.mjs` does): the checks' command
  for the dome, shields and units on the GPU assumed one.
- *The war's looks on the GPU, by day and night* (`warshot.mjs --gpu` 41 pictures, `GPU=1 unitshot.mjs` 17,
  `GPU=1 supershot.mjs` 11, `GPU=1 atomshot.mjs` with `ONLY=fx,fxnight,street,hatch,missile,tint,winter` 32; every one
  looked at): nothing broken. Every war building by day and at night with lit windows, the pits, units parked, on
  drills and at sea, the dome (a ring at Low, the bubble at High) with its shield bubbles and interceptors, the gate's
  swirl, the tower's ring, the robot, fortress and whale parked, the bomb's hatch, launch, dive, flash, ring and cloud
  by day, at night and from a street, the fallout's tint and the winter. Three of unitshot's frames (`heli`, `pad`,
  `patrol`) and one of supershot's (`parked-fortress`) missed their subject on the GPU: the scripts were written for a
  software renderer's slow frames, and the display clock moves the unit on between finding it and the picture (a
  rerun of `parked` shows the fortress on the GPU and on SwiftShader). Left as they are: dev tools, not the game.
  A matter of taste, already listed: the toy cloud's puffs read as hard balls close up.
- *The bench against `main`* (`npx tsx scripts/bench.ts 6 --big`, the branch and a worktree of `origin/main` 6883790
  back to back, three pairs, nothing else running): the same city on both (110,174 residents at month 6, a peaceful
  city untouched by the war's code); months 4–6 tick average 0.269 ms on the branch against 0.267 on `main` (runs
  0.286 / 0.262 / 0.259 against 0.253 / 0.265 / 0.282), p99 2.53 against 2.50, six months' total 1,517 against 1,500
  ms, worst tick 12.4–15.0 against 14.1–16.5. The same within the runs' noise (a run is 4 s on this Mac).
- *The shared-city snapshot* (`npx tsx scripts/dev/snapsize.ts`, `encodeSnapshot` on a saved city with no undo history
  yet): the 110k bench city is JSON 2.99 MB, gzip 0.45 MB, 0.59 MB of base64, 3 parts of the 40 (7 % of the 8 MB cap);
  the war city (93k residents, 300 civic buildings) the same, 3 parts.

## Phase 6 (SPEC-6.md)
- **Branch:** the cloud session's `claude/ecstatic-brown-64m0nb` stands in for `friends`, made from `main` at 9490cb2 (phase 5 merged, PR #23).
- **SPEC-6.md was pasted** into the session; it is saved with SPEC-5.md's layout (a title, `##` sections, `###` milestones) and every word as given. The owner later sent an updated SPEC-6.md as a file (M49 Phones, the "Phones from the start" rule, phone items in the goals and the finale): it replaces the first copy exactly as sent.
- **M49 comes after M42 and before M43**, as the updated brief asks. It arrived while M42 was under way; M42 is finished first.
- **The in-game "Online rooms aren't set up yet" refusals stay**: the live site has a relay now, but a copy built without `VITE_RELAY_URL` (a fork, a dev build) still has none, and the words are still true there. The README says so.

### M41 Hearing about problems
- **One report shape for every hop** (`relay/reports.ts`): the page cleans, and the desk cleans again with the same code, so a modified page can't send more than an honest one could keep. Text that's too long is cut rather than refused (a long stack is still worth reading); what doesn't fit the shape at all is refused with a reason.
- **What a report carries**: the game's build, the browser and OS to a major version ("Chrome 142", "macOS"), the graphics quality, the save version this build writes, whether the city is shared (no / room / region) and where the page was (boot, menu, city, editor, visit, battle). Never a name, a city name, chat, a save or anything typed: messages and stacks have every name the page knows of (the player's, the city's, friends', districts', neighbours') replaced by "[name]" (three letters or more, longest first), and addresses lose their query strings (a page's address can carry `?name=`). The one typed text is a written report's own message.
- **Folding** (`reportKey`): the same error from any build is one entry, its builds and browsers counted (30 of each kept), so an entry marked fixed can reopen. The key is the kind, the message with numbers, hashes and quoted values taken out, and the first stack frame's function, or the file without its build hash when the function is a minified one- or two-letter name. All desyncs of a kind (city, battle) are one entry with each report kept as an item; each written report is an entry of its own.
- **"Reopens on a newer version"**: builds are commits, which don't order, so "newer" is any build the entry hadn't come from when it was marked fixed; a report from an old build still being played (a cached copy) is counted without reopening it.
- **On the page**: at most 3 automatic reports a minute; the same problem within 10 minutes is counted into the next report of it; 20 kept waiting in IndexedDB at most (written ones last to go), retried after 30 s doubling to 15 minutes and when the browser comes back online. A reporter that fails never reports itself. Errors from browser extensions, "Script error." and ResizeObserver's warning are ignored (not the game's).
- **The models "check at start-up"**: in the browser the models file is only decoded (every model was checked at build time); a file missing or failing to decode is reported, a slow connection's deadline isn't (not a fault).
- **The setting**: "Send crash reports" in Settings → Game, on by default; off keeps nothing at all. A written report goes either way (the player chose to send it). The one sentence ("When something breaks, Citybloom sends a crash report … switch it off in Settings → Game.") shows under the main menu the first time it opens after the update, and to every new player once; a city opened straight from a link doesn't show it until the menu does (tests and invite links stay uncluttered). A tip (`reportProblem`) tells a player who has played two game days where Report a problem is.
- **Report a problem**: in the main menu and the pause menu; a message of up to 500 characters and an optional picture of the 3D view only (the canvas, drawn again, at most 960 px wide, a JPEG under the cap): the interface and the rest of the screen are never in it. "See what will be sent" lists every field in words. Sending needs a message or a picture.
- **Desyncs both sides**: the room's `resync` now names the hour's tick, the pacer and both sides' recent sums (optional fields an older page ignores: no protocol bump), and two pages file a report: the one that fell out of step and the pacer's. The pacer's run agrees with the room by definition, and when the city was founded on its machine (the usual case: a host shares a new city) its report replays from nothing more.
- **Replays and "never send saves"**: a replay needs the city where the run started, and saves are never sent. So the worker keeps how a city founded on its machine was founded (options without the name, and its single-player commands before sharing; never a custom map), which replays from nothing; any other start (a joiner's snapshot) carries its checksum, the event fingerprint and the rules, and `scripts/desync.ts --save` replays from a save given by hand, refused if it isn't that start. Hourly checksums never read names, so commands with their typed text replaced replay to the same sums.
- **Battle desyncs** carry the two hashes, the battle version and the steps each side ran; no replay (a battle's input holds the defender's town).
- **The desk's numbers**: 1,000 entries (a few KB each), 300 items and 30 MB (written reports with pictures, desync replays; 20 per desync kind), 6,000 rows written a UTC day (about 2,000 reports; the account has 100,000 a day, rooms keep their own budgets), deleted 60 days after last seen by an alarm that rings once a day while anything is kept. A report body over 400 KB is refused before it's read. Per address 6 reports a minute, everyone together 2 a second (120 at once); addresses are hashed with a salt that lives only in the object's memory and the map is cleared past 5,000, so no address is stored. Worst case about 35 MB of the free plan's 5 GB.
- **The owner key**: a Worker secret set by the deploy workflow from the GitHub secret `OWNER_KEY` (read from stdin, never echoed; skipped when there's none). Checked by the desk on every `/owner/` request in constant time; 10 wrong keys a minute per address. Without a key the owner area says it isn't set up, and reports are still taken. The page keeps the key in its own localStorage until "Sign out".
- **The owner area is a page of its own** (`owner.html`): no 3D, no sim, about 4 KB gzipped, left out of the offline copy; `#/owner` on the game's address leads to it. Nothing in the game links to it.
- **A test-only perturbation that always shows**: `netPerturb('id')` skips an id (in every hourly checksum, minded by no invariant). The old one (a draw from the growth stream) can be absorbed for hours when a later pass happens to draw one fewer; a dollar more trips the ledger invariant.
- **After an independent review of M41** (every finding real; each fixed with a test):
  - *Typed text in replays*: a war's declared reason is replaced too (`declareWar.reason`), and any string field named for words (`name`, `text`, `title`, `note`, `message`, `reason`, `city`, `cityName`, `mayor`, `label`, `description`) wherever it sits; a replay holding a command that carries what other players or towns hold (`OTHERS_COMMANDS`: a region's news, battles fought elsewhere, friends' wars, treaties and fallout, spy results) isn't sent at all; the page also scrubs every name it knows of from a desync's payload, as JSON spells it. JSON nested deeper than 24 levels is refused (no stack overflow in the object).
  - *A typed map seed*: the new-city screen takes any text as a seed, which could be a player's name, so a founding is only sent with a seed the game made up (six letters and digits, both kinds); otherwise the replay needs `--save`.
  - *Files quoted by parse errors*: quoted text with a space in it or longer than 24 characters is replaced by "…" in every message and stack (Chrome's JSON errors quote the file).
  - *The notice before anything is sent*: automatic reports wait until the player has seen the sentence. A city opened straight from a link (an invite, a saved city) shows it as a toast once (in test builds only with `?reportsNotice=1`, so the e2e suite's cities aren't covered by it).
  - *One client filling the desk*: written reports are one entry of items (no entry each); a full desk evicts the entry seen longest ago and the oldest items rather than refusing new problems for 60 days; each address may send 60 reports a UTC day besides 6 a minute (in memory only); the day's 6,000 rows stay the hard stop for the account.
  - *Bodies sent in chunks*: the Worker reads a report's body no further than the cap (`boundedText`), and the local relay stops reading there too.
  - *Guessing the key*: wrong keys are limited for everyone together too (100 an hour) besides each address (10 a minute); an `OWNER_KEY` under 20 characters isn't taken (the owner area says it isn't set up), and the key is trimmed (a stray newline in the secret doesn't lock the owner out). The owner page keeps the key for the visit only unless "Keep me signed in on this device" is ticked (the site's address is shared with the game).
  - *"Replays from nothing more" after a single-player save*: a save in single player settles the city (finishes the commute round under way), so the worker records each one among the commands before sharing, and the replay settles at the same point.
  - *Folding across builds*: the first frame's method is taken without its class (class names are minified, method names aren't), and a build hash with a dash in it is taken off file names. Builds are kept by how recently they were seen (a new build is never cut from the tally), each with its commit time (`BUILD_TIME`, `env.built`), and "newer" means made after every build seen when it was marked fixed (pages without the time fall back to "a build not seen").
  - *Written reports wait behind automatic ones*: "Report a problem" posts at once, ahead of the queue and whatever the automatic limit or back-off, and is kept only if the desk can't be reached.
  - *Logs*: the Worker's logs keep what the code prints but not each request's details (`invocation_logs: false`), whose headers carry the caller's address.
  - *Left as it is*: a `--save` replay starts without the snapshot's undo history, so an undo of something done before the start would go differently (rare; the report says where the replay starts).

### M42 Learning to play
- **One runner for the tutorial and the lessons** (`src/client/tutorialRunner.ts`): a step is the same thing in both (`TutorialStep`: words, a button to point at, what finishes it, and now whether it holds the game still, where the camera goes, a panel or screen it stays beside, and for a first-problem lesson its moment). The runner moved out of `Game` so it can be tested with a stand-in.
- **Eighteen steps to about 1,000 residents**: welcome, a road, homes, jobs, power, water and sewage, time, the demand bars, growing to 150, the budget, taxes (beside the budget), a fire station and a clinic or police station, a coverage map, the advisors, growing to 500, saving, growing to 1,000, and a last card on what's next. Each says one thing in two or three short sentences (a test holds every sentence to 25 words and a card to four sentences).
- **The game pauses to teach only where reading is the task** (the demand bars, the budget and taxes, the advisors, saving, the last card, and each first problem); a step that asks the player to build leaves time alone. A card that paused gives back the speed it found when it's passed, and doesn't stop the game again if the player sets it going while reading. Never in a shared city.
- **First problems** (a fire, a power cut, a traffic jam) are taught once each, the moment they first happen after the city starts running, ahead of whichever step is showing; the step comes back after "Got it" (a fire's or power cut's lesson also goes by itself once the fire is out or the power is back). The jam is read from the transport advisor raising a warning.
- **Never in the way**: steps already done tick themselves off (a builder who knows the way is carried straight past them), "Skip this step" on every waiting step, "Leave for now" keeps the step for "Continue the tutorial" (pause menu, Settings), "Skip tutorial" ends it. The tutorial's place is the device's (`tutorialStep`, as before), so it carries over a reload and a saved city.
- **The pointer** is a bouncing arrow beside the button (above it in the toolbar, below it in the top bar), following the layout every quarter second and hidden when the button isn't on screen (folded into a menu); the button still pulses as before.
- **Learn's lessons are on towns made for them** (`scripts/lessons.ts`): small grid towns grown by the test helpers (traffic, money with taxes at 5 % and $4,000 left, services with power and water only, disasters, districts, friends), and Hold the Line's starting town for war (rivals and a garrison: the generic recipe found no room for an HQ on its seed). A lesson's steps wait on the town as the lesson found it (`LessonBase`: roads, avenues, loans, districts, bus lines, disasters, buildings by kind). A lesson's town is practice: never autosaved over the player's cities, a save on purpose still allowed.
- **Making your own buildings** is on the Learn screen as "coming with the Workshop" (M47 adds it); **war** is marked "only for cities with Rival neighbours ticked".
- **The room card** shows once to a player joining someone else's room with tips on (a tip like the others: a player who turned tips off has said they know the way), with this player's own permissions from the host's rules; How rooms work in the room panel opens it again.
- **Warnings before homes empty**: the utilities advisor now counts down from the homes' own decline (two days in all; distress climbs 2 an hour when a home is also cut off), and is urgent at 12 hours; a town of 150 or more whose homes are unhappy without power or water problems, and that lacks a fire station, clinic, police station or school, is told it will shrink and to build the first missing one (in that order). The page says it once in a notice and toast when it's a day or less away. Advice is read from the state only: no golden moves.
- **The playthrough spec** (phase 1, `@playthrough`) followed the old tutorial to its last card; it now meets the demand bars' card and skips the rest (M42's own e2e plays the tutorial through).

### M49 Phones
- **Measured first** (`scripts/dev/phoneprobe.mjs`): Playwright's iPhone 13 and Pixel 7 emulation with CDP CPU throttling at 4×. SwiftShader draws on the CPU here, so frame intervals mean nothing; the probe reads the game's own work per frame (paused, so no rebuilds), a CPU profile's busy share while the city runs, draw calls, triangles, the page's and worker's heaps, the GPU allocations (WebGL calls counted as made and deleted) and the renderer process's private memory. CDP's throttle doesn't reach the worker; its tick times are logged unthrottled.
- **The frame target** a VM can check: the main thread's load projected to 30 fps on a CPU 4× slower than this one (every frame's own work 30 times plus the work paced by time) at most 80 %, at most 250 draw calls and 2.5 M triangles (`phoneprobe.mjs --check`). Real frame rates, heat and battery are for a real phone ("To try with a mate").
- **What the numbers showed, fixed for every preset**: the one construction mesh was rebuilt every frame in a growing city (40 % of the main thread in the bench city): now cells of 256 m, two a frame, scaffolds shared. Stale skyline chunks were rebuilt every frame: a chunk on show waits 0.25–1.5 s by level before it is built again (civic chunks still at once). Chunk arrays are sized beforehand (no growing or joining) and take their bounding sphere from the chunk. Tree regions round new buildings two a frame. three.js kept a CPU copy of every uploaded chunk: building, civic, road and construction meshes now let their arrays go once on the GPU, and a lost GL context builds them again (`webglcontextrestored`).
- **The Phone preset** is below Low where it costs: a 1 MP cap on the drawing buffer (pixel ratio 1, so a phone's small screen is sharper than Low's 0.75 but fewer pixels than a laptop's Low), no shadows, near draw distance, half the trees, a quarter of the cars and people, the water's two long swells only, 40 % of the smoke and flames, lighter units and atom effects, hand-overs to lighter buildings at 0.7 of the distance, and stale chunks (5 a second), construction cells (4 a second) and tree regions (one a frame) paced for a slow CPU. Same colours, light and models: the same bright game.
- **Frames**: a cap of Screen, 60 or 30 (30 set by the first-launch check on a phone); a battery saver (30 at most, three pixels in four, 5 fps when still); a still scene (paused or under a menu, the camera at rest, no touch for 1.5 s; never a shared city, the menu, photo mode or a battle) draws 10 fps. Test builds keep every frame unless `citybloom.idle=on`. Hidden pages draw nothing already (the browser stops animation frames) and the audio suspends.
- **The first-launch check** knows a phone by its user agent (iPhone, Android Mobile), a touch "Mac" (iPadOS) and a coarse touch screen's short side (under 600 px a phone, under 1050 a tablet): a phone is set to Phone at 30 fps without timing anything; a tablet is timed and given Medium at most (Phone when slow).
- **Touch**: two fingers pinch to zoom, twist to turn and pan together, or tilt when both slide up or down keeping their distance (decided once both have moved: the second finger's move arrives after the first's). A long press (half a second, also when a busy page runs the timer late) opens the inspector with the select tool, or shows what a tap tool would do there (the ghost and its hint, which stays after the finger lifts), and a toolbar button's tooltip; anything with a `title` shows it in a bubble. By touch, a road (drawn or tapped), an upgrade or a roundabout asks before it costs anything, with its price; a terrain stroke is gathered and priced when the finger lifts. Zoning and districts are free, so they paint as before (undo is a tap away). Tram track painting stays one road at a time, each its own undo step.
- **The phone layout** (`#ui[data-phone]`: a coarse touch screen whose short side is under 600 px): one bottom row with names (Select, Roads, Zones, Build, Clear, Maps, More, Undo); Build opens a sheet of the civic categories (a category then lists its buildings in the options row), More a sheet of districts, terrain, disasters, redo and photo mode. Panels are sheets from the bottom upright and from the right sideways, closed by their × or by dragging their header away. The top bar drops the time and the city's name (upright the menu joins the first row; sideways it's one row). Everything a finger presses is at least 44 px; small text at least 12 px; safe areas kept clear (`viewport-fit=cover`); the manifest allows either orientation. A road chain ends with Done (no Escape by touch).
- **The map editor** on a phone says plainly it needs a bigger screen (painting a whole map by finger at that size isn't sensible); its cities play on a phone.
- **Memory**: the budget for a phone is 700 MB (renderer private memory plus GPU) for the 20k city, about half what a 4 GB iPhone allows a Safari tab; a city is reckoned at 400 MB and 5 MB a thousand residents (measured), and a phone (1,200 MB with 6 GB or more where the browser says, a tablet 1,400) asks before opening a bigger one. A page closed while a city showed (a phone closing it for memory, most likely) leaves a marker that the next visit reports through M41 (size and graphics only).
- **Data**: the boot screen says what the first visit downloads (filled in by the build); the service worker keeps the game at install and the scenarios' and lessons' towns only once first opened (they were most of the download), carrying them to the next version.
- **Installing**: either orientation, full screen from the home screen; export goes through the share sheet on a touch device that can share files (Save to Files on an iPhone), and the import picker accepts any file on iOS (Files greys out a type it doesn't know). On an iPhone or iPad a card suggests keeping a copy in Files after 20 minutes the first time, then a week after the last export or answer.
- **Slow joiners** (the known issue since M33): after a joiner's snapshot the room holds the city up to 30 s (`JOIN_HOLD`), saying so in its player list (`catchUp`); the pacer keeps within 60 ticks of a player catching up (inside the room's 120-tick reach for being in step, so a held joiner always gets there), and the others see "Waiting for …" (now also while the city stands still). A joiner that hasn't caught up in 30 s is left to catch up as before, so a frozen tab never holds a room for longer. The worker runs a far-behind city for 45 ms of each 50 ms loop and tells the page only every 400 ms. No protocol bump: the field is optional, an older page as pacer simply doesn't hold, and an older room holds no one; how ticks are batched never changes the sim, and the room still stamps at its frontier.
- **Long press and taps**: a long press holds within 6 px (Android's touch slop), closer than a tap may wander (10 px); a release past half a second with the finger never having moved is a long press even if the busy page ran its timer late. `e2e/review-touch.spec.ts` now sends its wandering tap's moves together (awaited one by one, each waited for a software-drawn frame, and the "tap" lasted 1.4 s: a long press by any measure) and draws at Low. The map editor's drop-down is a tablet's now, so `m39-touch-scale` stands one in. The tutorial's arrow points at Build or More on a phone when its button is in a sheet (`shownTarget` in `Guide.tsx`).
- **fix-layout's P13 (every tooltip) and P14 (data-map clicks with 5 s limits)** time out on this VM: each hover or click takes 3–5 s on the software renderer, the same on the M42 build (measured side by side), so they are VM slowness, not a regression; they belong on the Mac.

### M43 Quick match
- **A match is a region with a `match`** (`relay/match.ts` for the rules, `relay/region.ts` for the messages; protocol 8): each player's own small city on the same seed, side by side as M32's cities are, so nothing new carries the cities themselves. A match region turns away a page below 8 with a plain message; an ordinary region still takes 5 to 8, and the bump turns away co-op pages on 7 as every bump has.
- **The cities stand alone**: no player neighbours, trade or commuters between match cities (`RegionLink.match` keeps the region's news out of the sim), so a rival can't help or hinder a city and every city starts from the same map with the same rules. War, disasters, elections and the region's project are off.
- **The room is the clock**: the host's Start begins a 5-second countdown, then the timer (15, 20 or 30 real minutes; test builds' relays, with `--test-matches`, also take 1). Each page runs its city towards the tick the time since the start allows at 3× (`matchClock` in the worker: never past it, catching up as fast as its time budget lets after a slow spell or a background tab, stopping at the timer's last tick), so a slow phone isn't left behind and a fast page can't run ahead. The room counts a report only within that allowance plus 240 ticks (10 s) of slack: the fair clock (M37) generalised.
- **No pausing**: the speed buttons show 3× and do nothing; menus don't stop the city; nothing can be built before the start or after the end (`MatchClient.refusal`). Pausing would have given free thinking time that the others don't get.
- **Scores** (`src/data/match.ts`, shared by the room and the pages): Race = residents (the first city to the target at the earliest tick wins and ends the match; else the most residents when time is up); Rich list = money in the bank plus what its civic buildings are worth (half what they cost) less its loans; Happy town = approval, and nothing below 2,000 residents (an empty town is "happy"); Mixed = a thousand residents, a point of approval (past 2,000 residents) and $10,000 each one point. Ties go to more residents, then the lower slot.
- **Clocks that started late catch up**: a page whose main thread was busy when the countdown came (a slow phone, four software-drawn pages here) starts its clock late; each score line carries the time left by the room's clock, and the page moves its start earlier to match (never later: a line that arrived late says more time is left than is).
- **One result**: at the end every page stops its city and sends a last report with its state hash; the room waits until every city still in (and connected) has sent it, or 30 s (a slow device catching up to the timer's last tick), and broadcasts one result (winner, each city's numbers and hash, a 60-point chart of the mode's measure). Every page shows that same result; each page's own hash matches the one listed for its city (checked by `scripts/dev/matchshot.mjs` and the e2e).
- **Network**: reports every 5 s without the picture; the room answers each counted report with a small score line (`mscores`), not the whole region view; the picture goes every 60 s and the view with it; a save to look round every 5 minutes (every 2 at first: a 15,000-resident city's save is about 250 kB, so that was most of a page's upload, while the picture each minute already serves the peek). Phase changes are written at once, figures with the region's five-minute keep: about a dozen rows a match.
- **Leaving**: a player who leaves (or is away when the result is decided) is out, shown as left, and the match goes on; with one city left it ends and that city wins. Online, a host who leaves hands the host's part (start, settings, rematch) to the next city still in at once, and a host whose page has gone (a reload, a dropped connection) keeps it for a minute first (`MATCH.hostGraceMs`: every rematch reloads the host's page too); peer-to-peer, the region runs in the host's browser, so the match ends there and the others see the scores as they stood ("as rooms do": a peer-to-peer room also ends with its host).
- **Rematch**: the host's one click (with an optional change of mode) starts the next round in the same region on a seed the room draws; every page reloads into a new city on it, keeping its place (slot and secret in this tab's session storage), and the countdown starts by itself once every player of the rematch has founded its new city, or two minutes after the latest of them came back, without the rest (`MATCH.rematchWaitMs`, counted again at each arrival; a player who chose Back to menu from the results is out of the rematch at once, so only a closed tab is waited for: four pages reloading at once, the peer-to-peer host's among them, took over a minute here); a page that arrives after its round started sits it out, says so, and is in the next one (the first version started once every city *connected* was ready, which with four slow pages started without the two still reloading and counted them out). A peer-to-peer host keeps the region's record in its session storage and opens the region again from it after the reload. A reload rather than swapping the city in place: the game builds its terrain, renderer and every mirror from the city it opens with, and a page load does that reliably.
- **Keep this city**: from the results, `endMatch` takes the fast start off the city and it is saved to a new slot ("<name> (match)"); otherwise match cities are never autosaved (they'd write over the player's own city in the autosave slot) and can't be saved from the pause menu mid-match.
- **The fast start, tuned by the balance mayor playing matches** (`npx tsx scripts/matchBalance.ts [minutes] [seeds]`): $200,000 to start (Standard's is $60,000), growth ×2 (new buildings, moving in, building speed and how much goes up at once) and every unlock and taller building at half its population. Without it the careful mayor ends a 20-minute match at 1,100–2,400 residents; with the first guess (×3, a quarter, $250,000) it reached 10,000 in 5–10 minutes and 32,000 by the end, so a Race was over in a third of its time. With the chosen numbers, six seeds: 10,000 at 11.0–14.5 minutes, 16,000–27,000 residents at 20 minutes, 33,000–55,000 at 30; every mode decided in its time at 20 and 30 minutes (Happy town's winner always past 2,000). At 15 minutes a Race to 10,000 is just reachable for the careful mayor (11–14.5 minutes), so the screen offers 5,000 as well. A person is slower at the controls than the mayor, which acts every six game hours: a Race to 10,000 in 20 minutes is meant to be a race. The greedy and neglectful mayors, built for long play, never get going in a match (a few hundred residents): a poor plan loses.
- **Emotes**: six fixed ones, one every 2 s a player; free chat only when the host ticks it (cleaned and capped as room chat is). Nothing a player types is shown unless the host allowed chat, as rooms do today.
- **Phones**: the scoreboard runs the screen's width with short scores (upright, a city is its colour; its name is in the peek), the timer turns to a warning for the last minute with big numbers for the last ten seconds, and the lobby's and results' buttons stay in view while the card scrolls (a phone held sideways).

### M44 Weekly challenge
- **The week** is Monday 00:00 in Adelaide (Australia/Adelaide, +9:30, +10:30 in daylight saving) to the next, counted from Monday 5 January 2026 (week 0; players see "Week 1"): `relay/week.ts`, worked out with `Intl` on the page, the Worker and Node alike. Daylight saving changes on Sunday mornings, so a Monday midnight is never inside one.
- **The challenge is made from the week alone** (`challengeFor`, integer dice seeded by the week): five templates in turn (Boom town, Happy town, Balanced books, Clean air, Work for everyone), each with a growth goal (residents, or jobs) and one other, six twists in a rotation that never repeats a pairing two weeks running (none, a tight budget, no city highways, an early disaster, rail only, a small map), four years, and a map from a pool of 83 seeds on which the balance mayor grows a town (`src/data/challengeMaps.ts`, made by `scripts/challengeMaps.ts`; a tight budget's from the 17 it manages on less money). A Happy town's or a Balanced books' week with a twist that bites asks a little less. A wider generator (any seed) left the mayor losing 24 of 52 weeks to cramped or watery maps: the pool keeps every week winnable.
- **Weeks the mayor can finish**: the careful mayor plays the challenge as a player's city is founded (`npx tsx scripts/challenges.ts 52 <first> careful --replay`): weeks 46–97 (the coming year) all won, in 3–43 months, scores 4,387–9,352 (median 6,910); weeks 0–51 all won too, in 3–36 months, scores 4,724–9,352 (median 7,009). The first targets lost 24 weeks, then 11, then 3 (three years, the first disaster, $40,000 on a budget); four years, the map pool, a softer early disaster (a size 5.8 quake or a small tornado, months 10–13, with $70,000 to rebuild) and $45,000 on a budget brought it to 52.
- **The score** (`challengeScore`, whole numbers, shared by the sim and the board): up to 1,000 for the goals' progress, 2,000 for meeting them all and 100 for each month left, and up to a few thousand for the template's extra (residents, approval, money in the bank, jobs). Every goal but the growth goal, and an extra that isn't growth, counts only as far as the town has grown: playing it through showed an empty town scoring 2,150 on Happy town (an empty town reads 55 % approval) while a real, growing one scored a few hundred. The board refuses more than the challenge's maximum.
- **The starting city is the map as founded**: the week's map with the highway coming in, the challenge's money and its twist, and no town yet. A pre-grown starting town would have to be grown by the mayor for every week and grown again before every replay (seconds on a phone, before a player could start or a run be checked), and a fresh start is the fairest race. A pin could later name a prepared town as scenarios do; the generator doesn't.
- **A challenge city** is founded from its options alone (`challengeOptions`: the map, the money, no disasters, elections or neighbours of its own, and the challenge itself in `GameOptions.challenge`, so a save carries it and a replay needs nothing else; save v33). Its name is always "Challenge town" and districts are "District N" (renaming refused): nothing a player types goes into a run others watch. It autosaves to a slot of its own ("Challenge, week N") so a try never writes over the player's city, and the load list marks it.
- **Runs**: the worker keeps every command the city took and every save (a save settles the city, so the replay settles there too) at its tick, in the save beside the city; the moment the challenge ends it freezes the run (its entries so far, the tick, the hash and the score), so playing on never changes what is posted. A run is packed (gzip, base64) and capped at 256 kB of text (about 6,800 commands of a busy, scattered player's; the mayor's runs are 30–70 commands, 1–1.4 kB). A player who loads an earlier save and plays on posts a run that goes back to that save's point: consistent, so it replays.
- **Only an owner's pin travels from the screen to the city**: the generator's challenge is made in the city from the week, exactly as the board makes it (a challenge cleaned on the way gained `pinned: true`, which would have changed every city's hash and failed every honest run). A pin is cleaned the same way by the board, the screen and the city (idempotent: a test), and never inherits the generated week's disaster.
- **The board** (`relay/challengeBoard.ts` on SQLite, `ChallengeObject` in the Worker, migration v3, and the same in the local relay): this week's and last week's entries (at most 500 a week, the lowest going first; runs kept for the top 100), one best per player (a browser's random id, never shown), group boards by six-character code (up to five groups a player; a score posted before joining a group isn't on its board), names cleaned as room names are and refused if they contain one of the owner's words (letters only, any case), one score every 3 minutes from an address and from a player (in memory), at most 5,000 rows written a day; a run of last week is still taken in the hour after Monday's change. Weeks before last are deleted at each change (an alarm, and on each write). Listings never read the runs themselves (a run is up to 256 kB; reading them for every board view would spend the Worker's CPU on text nobody sees), and the entries are indexed by week.
- **Honest scores**: a score comes with its run and the hash and score it claims. The board makes only the cheap checks (week, the most the challenge can give, the run's end within the challenge, size, name, rate); it never replays (a four-year city is seconds of CPU, the free plan's Worker has milliseconds). The players do: opening the board replays the top two runs this browser hasn't checked (one on a phone), in a worker of their own, and tells the board; watching a run checks it too. A run that doesn't come to its hash and score is dropped at once (the owner sees it and can put it back); one a page has found right shows a tick, and once two addresses have, a later "no" only puts it in dispute for the owner to judge. An address's verdict on an entry counts once.
- **What a modified client could still do** (and what would close it):
  - *Post a run that really does replay to its score*: a perfect run found by a script or many tries is a real run of the game, and stands. Nothing to close: the challenge rewards it.
  - *Lie in verdicts*: a fake "no" drops an honest entry until the owner puts it back (the owner area lists dropped entries); a run already found right twice only goes to dispute. Verdicts are limited per address (a burst of 20, then one every two minutes). Closing it fully needs replaying on the server (a paid Worker's CPU, or a check the owner runs: `npx tsx scripts/challenges.ts` shows how; a script to fetch and replay a week's top runs would be the next step).
  - *Fake "yes" verdicts* for a forged run: two addresses agreeing mark it checked, and then a real page's "no" only disputes it. Every other page still replays it when it opens the board, so it's disputed within minutes; the owner removes it.
  - *Many players from one person*: a new browser id is free; the per-address limit slows it, and each entry still has to replay.
  - *A run from a changed game*: it replays only if the sim it ran is the game's own; a sim changed to favour the player gives a hash the real one never reaches, and the run is dropped.
  - *A future version of the game changing the sim*: last week's runs were made on the old one and could stop replaying. Runs carry `v`, and a version that changes the sim should leave a week's runs alone until it is over (or the board turns away runs of another version: `RUN_VERSION`).
- **The page**: the main menu's "This week's challenge" (the name, time left, the top score); the challenge screen (map, goals, twist, money, time, how it scores, your best on this device, last week's winner; Play or Continue your try; the board: this week, friends, last week, with Watch). The time left is the board's clock (its offset to the page's), and once the week is over the screen asks again every few seconds until the new challenge arrives. Without a relay (a build with none, or offline) the challenge still plays from the generator on the page's clock; only the board is missing.
- **Watching a run** (`?challengeRun=<id>`) founds a city from the week's challenge as the board knows it (never one a run brings along) and feeds it the run's commands at their ticks: watch it play at any speed or skip to the end, which runs as fast as the worker can and tells the board whether it came to the same city. Its end is the viewer's, never the player's (no end card, no best score kept).
- **Owner**: the owner area's Weekly challenge section lists last, this and next week's entries whatever their status (remove one, put back one, watch its run), shows the challenge played with a JSON editor to pin a hand-made one for this week or the next (checked as any challenge is), and edits the word filter.
- **Tests that need a moving clock**: the local relay's `--test-clock` lets the e2e move the board's clock (`POST /__clock`), and `--board-every 1` lets two pages on one machine post a second apart; the Worker online has neither.
- **Phones**: the challenge card scrolls as a whole (its board slid under Back and Play), presses are 44 px, and the run viewer's bar sits above the safe area.

### M45 Timelapse
- **Two views, taking turns**: the whole map (the overview's pose, fixed) and an orbit of the busiest part of town (the 256 m cell with the most built floor, recomputed each game month, kept unless another is a quarter busier, the camera a few degrees further round each frame). Each view gets a frame every 6 game hours (one capture every 3, alternating): 4 a game month, 7.5 s of real time apart at 3×.
- **Always by day**: every frame is lit at 13:30 whatever the city's hour (the renderer's `hourOverride`, as photo mode picks its hour), so a video doesn't flicker between day and night; the weather and seasons are the city's own.
- **Drawn through the ordinary pipeline, not a second renderer**: `GameRenderer.captureView` moves the camera to the view's pose, draws one frame with the problem icons, previews, data maps, zone paint and other players' cursors hidden (photo mode's list), at the frame's own 16:9 shape whatever the screen's (squeezed into the canvas and back out in the copy, so a phone held upright gives the same picture), copies it into a 960×540 canvas, and puts the player's camera, shadows and aspect back before their own frame. Nothing is resized (the post pipeline's targets would be reallocated twice a capture); the cost is one extra frame now and then.
- **Size**: 960×540 JPEG at quality 0.72, about 65 kB a frame here. Limits: 400 frames a view and 32 MB a city; past either, every other frame goes from all but the newest eighth (thinning only the older half again and again emptied a long city's early years: halving everything evenly keeps every year, thinner as the city ages). 160 MB for every city on the device; the city recorded least recently goes first. IndexedDB `citybloom-timelapse`, a database of its own.
- **Which city**: the key goes beside the city in its saves (`SaveMeta.timelapse`, written by the page as the region binding is), never into the sim's state: hashes, replays and challenge runs don't move. A new city gets one at founding. A saved city without one (every city from before this update, or one first opened on this device) gets one when opened and its recording starts then; City history says so plainly ("This city is older than its timelapse: recording began in …"). A joined shared city records under the room's code on each player's own machine and sends nothing.
- **Not recorded**: the main menu, photo mode, a battle's or a run's viewer, a visit, a lesson's town, a page in the background, and with the setting off ("Record a timelapse", Settings → Game, on by default). A quick match's city records like any (it's rarely kept).
- **The video**: 30 frames a second at 960×540; video time runs evenly through game time from the first frame to the last (an early year as long as a late one, even where old frames were thinned), each frame a cross-fade of the stored frames either side; the overlays are the city's name and date top-left, its population top-right (both from the frames, interpolated), and a milestone or disaster from the history's timeline along the bottom for 2.5 s of video.
- **MP4 with H.264**: the one format that plays everywhere a video is sent (iPhones, Android, WhatsApp, iMessage, Signal) and in Chrome, Edge and Safari. WebM plays in the browsers but not on an iPhone's Photos or in many chats; GIF is huge and silent. Encoded with WebCodecs' `VideoEncoder` (Chrome and Edge 94+, Safari 16.4+; Firefox 130+ too) at H.264 Baseline 3.1 first (the most widely decoded profile; it takes 1280×720 at 30), then Main and High, 3 Mbps, a key frame every 2 s, much faster than real time where the encoder is hardware; muxed with `mp4-muxer` 5.2.2 (MIT, no dependencies; its author has moved on to Mediabunny, a larger toolkit we don't need). Where H.264 can't be encoded, `MediaRecorder` records the frames as they play (real time: a 60 s video takes a minute), MP4 if offered (Safari, Chrome 126+), else WebM. This VM's headless Chromium encodes H.264 in software: a 15 s video takes about a minute here.
- **Music** is the game's own: a four-chord loop (C, G, Am, F at 100 bpm: a pad, a walking bass, a music-box tune) built from the synthesiser the sound effects use, rendered offline to the video's length, faded in and out, peaking about −5 dB. AAC where the browser encodes it (Safari, Chrome on a Mac or Windows); otherwise Opus in the MP4 (Chrome, Edge and Android play it; Linux Chromium has no AAC encoder). Where the video can't carry sound at all the box says so and is off.
- **Pictures and sharing**: the first and last frames, overlays on, as JPEG; video and pictures go through the share sheet on a phone or tablet (a group chat, Photos, Files), else download.
- **Cost**: one capture is one extra frame of the player's view's work (measured: PROGRESS "Performance (M45)"), once every 7.5 s at 3× (every 22.5 s at 1×): a fraction of a percent of the main thread on average, and the JPEG is encoded off the frame. The Mac's GPU numbers are under "To check on the Mac".
- **Found while re-running m16**: photo mode's 2× and 3× pictures had been saved at the screen's own size since M49 (its `resize` puts the phone preset's cap back on the pixel ratio, undoing the photo's): the photo's ratio now holds while it's drawn (`captureRatio`), and m16 passes again.


### M46 Your own buildings
- **What a player's model can be**: a new look for any civic building they place but a big project (projects grow in stages the model can't show), or a landmark of their own on 1×1 to 4×4 cells (`landmark1`…`landmark4`, category `custom`: a park of that size in the sim, $400–$6,000, $10–$160 a month, a park's service and land value). Zoned buildings stay as they are (the spec). Military buildings can take a look too; the check then uses the war allowances, and such a model is never offered for a peaceful building of the same size (or the other way round).
- **The sim holds only a hash** (`Civic.look`, 16 hex digits of the model's SHA-256; save v34, an older city has none): set by `placeBuilding`'s `look` or `setLook` (undoable, label "look"), gone with the building. The building is the same building whatever it wears, so nothing in the economy moves; the look is in the save and the hash because every player must agree which building wears what. The models themselves are page-side: My buildings in IndexedDB `citybloom-buildings`, and beside the city in its saves (`SaveMeta.models`, as the timelapse key is), never in sim state.
- **The check is the build's own** (`inspectModel` from `src/models/check.ts`, spec v6, the target's site and triangle budget: a civic building's from its prompt where there is one, else 3.5 a square metre between 800 and 8,000; landmarks 800, 1,500, 2,500 and 3,500), plus a 1 MB cap, nothing pointing outside the file (refused before parsing, in plain words), a worker of its own per file, killed after 20 s. A model that passes is baked exactly as the game's own are and drawn through the hand-made path (lot base, lit windows, seasonal lawns, levels of detail), so a city full of them costs what a city full of the game's hand-made buildings does. Problems are the checker's words turned into sentences, with a picture from above and from the front: the site in green, parts outside it or named by a problem in red.
- **A model serves every target it fits**: the checks depend on the target only through its site, its triangle budget and whether it's a military building, so a model checked for one target passes for any other with the same site, within that budget, and as much a war building (`fitsTarget`, a test checks each one offered against the real check). The good 16 m pavilion is a 2×2 landmark and also a pocket park's, a wind turbine's or a pump's look. The renderer draws a look only on a building it fits (a room could name any model).
- **Adding one**: the file is measured first (in the worker) to suggest what it fits: the landmark it fills, then the civic buildings whose site it fills; the player can pick any other (the check then says why not). A `.citybloom-building` file (JSON: the model in base64, its name, what it's for) brings its target with it.
- **Placing**: a landmark from the landmarks row (the player's own landmarks follow the game's, then My buildings…), or Place in the panel (a new building of its kind wearing it); a building already standing changes look in its inspector (Look: the game's own, or any of the player's models that fit). A building wearing a model goes by the model's name in the inspector and the build toast.
- **Deleting** takes a model off My buildings; if the open city's buildings wear it, it stays on the device as a friend's would (still drawn, still saved with the city), and cities saved with it keep it in their saves.
- **Saves carry the models their city wears** (base64, smallest first): a city opens anywhere with them, checked again on arrival and kept as a friend's. A region's copy of a city (what visitors see) carries them only up to 3 MB of base64 (`REGION_MODEL_CHARS`), well within the region's 8 MB cap on a city's save.
- **Shared cities pass models by hash** (protocol 9: `mneed`, `mpart`): a page lacking a model the city wears asks the room (at most once every 20 s a model, four at a time); the room asks the others once and passes the first answer, in parts of up to 160,000 base64 characters, only to those waiting, and keeps nothing (in memory only: a room that sleeps forgets, and the page asks again). Each player may ask 40 times a minute and send 6 million characters a minute (about four 1 MB models); past that a transfer stops and a later ask starts it again. What arrives is put together, its hash checked against its bytes and the model checked in a worker before it's kept as a friend's; a model that fails isn't asked for again that session. Snapshots never carry models (the snapshot cap is untouched).
- **Protocol 9 for rooms**: a page from before this update can't take a v34 snapshot or a `setLook`, and would fall out of step at the first look; rooms take only the same protocol, so it's told "This room runs a different version of Citybloom: reload to update". Regions still take 5 to 9.
- **"Show friends' custom buildings"** (Settings and the My buildings panel, on by default): off, a friend's model isn't drawn (the building's own look, a landmark the plaza's generated one) and isn't even fetched. **The host's switch** (the room panel's Custom buildings, a room rule `customBuildings: false`, ordered into every sim): off, nothing new may wear a model ("The host has turned custom buildings off in this room") and everyone sees the game's own until it's on again; nobody is asked for models meanwhile.
- **Safe for friends**: a player's models are seen only in their own city and in rooms they host or join (the spec's exception); nothing is stored on any server; names are cleaned as city names are (40 characters). The same checks run on every model whatever brought it (an import, a save, a room).
- **An outside review of the sharing code** (a second agent reading it afresh) found, and these are fixed with tests: a player answering every ask with junk made a friend's page give up on a model for the session (now a wrong answer, bytes that aren't the model its hash names, only makes the page ask again without that player: `mneed`'s `not`, and the room skips them; only a model whose bytes are right and that fails the check is given up on, since any player would send the same); one player could fill the room's 64 waiting models with asks for models nobody has (now at most 8 a player, and anything quiet for 30 s, an ask or a stopped transfer, is forgotten on the next ask); a hand-edited save with a look that isn't a hash made every page ask the room for a name it refuses, which closes the connection (now such looks are dropped when a save loads, and the page asks only for real hashes); friends' models piled up on the device forever (now at most 48 and 24 MB, the ones added longest ago going first, never one the open city wears; a save's models are checked for at most a minute in all); a page could have many more than four models arriving at once (asks still unanswered now count); and the room went on passing parts after the host turned custom buildings off (now it stops). A room-wide cap joins the per-player one (12 million characters a minute), so reconnecting to refresh one's own share doesn't multiply what the room passes. Left as it is: a 64-bit hash lets someone who tries for billions of models make two with one hash, which only confuses their own buildings.
- **Found on the way**: the browser spec of the cross-browser test compared neither the match (M43) nor the challenge (M44) sections; both are compared now, with M46's `looks` section.

### M47 Making buildings
- **The Workshop is a tab of My buildings** (and the Learn page's Making buildings lesson, now ready, which opens a small served town of its own, Maker's Green, on the Workshop's first step and ends when a model of the player's stands in the town). Five steps, one card each, Back and Next, and the place kept on the game when the panel closes: Pick, Make, Check, See, Use. See and Use stay shut until a model has passed; Pick, Make and Check are always open (a player may arrive with a model already).
- **What a player can make** is what M46 takes: the four landmark sizes and every civic building that takes a look, except military ones (their check uses the war allowances and their prompts are the owner's). Each shows its footprint, a height range and its budget, with a picture from above (the site, the road along its front, a car for scale) and from the side (the range, a person 1.8 m tall). Height is guidance only (the check doesn't measure it, as with the game's own models): landmarks 4–12 m for 1×1 up to 10–34 m for 4×4; a look from 70 % to 120 % (plus 2 m) of the game's own model's height, from a table a script measures (`src/models/heights.ts`, so the pure module needs no renderer).
- **The prompt is the owner's own style** (PROMPTS-WAR.md): the spec v6 block word for word (kept in `src/models/specText.ts`; a test holds PROMPTS-5.md and PROMPTS-WAR.md to it, so they can't drift), then "Citybloom model, following the model spec (v6) and style reference: <name>. Save as <file>.glb.", the site and budget line, the height, the player's own sentence (cleaned: one paragraph, no backticks, 600 characters) or a starter, and the roles spelled out again last (an AI tool reads the last lines most closely). Copy the whole prompt, or just this building's part for a second building in the same chat. The style sheet downloads from the same step (`public/workshop/`, left out of the offline copy until first used).
- **Blender's basics** are five steps with a small drawn picture each (SVG, light and dark the same), covering exactly what the check needs: metres, the front on −Y (Blender's glTF export turns −Y into −Z), the ground at 0 and the origin in the middle, names for parts and materials by role, and exporting a GLB with +Y up.
- **Teacher's notes**: every check problem becomes {title, why, fix}: what's wrong, why the game cares, how to fix it (with Blender steps where they help), and the checker's own words underneath for anyone who wants them. The common mistakes each have their own: made in centimetres (sized 30 times its site or more), far too small, not the site's size, parts outside it, off-centre, facing backwards or sideways, floating or sunk, too many triangles, parts left with a 3D program's names (a new problem in the player's check: three parts or more and three quarters of them named like Cube.001), colours not named by role, textures, links to other files, too big a file, a window without glass, a hanging wall, an unreadable file. Each common mistake is tested with a model that makes it (`mistakeModels()`), in unit tests and through the UI.
- **See** shows the model on its lot in a street: a road along its front and two of the game's own low buildings either side, their fronts in line, by day or night, in each season; the street sways a little either side of the front rather than spinning (a full turn put the neighbours in front of it).
- **Use**: into My buildings, then Place (a landmark, or a new building wearing it), Share (the building file); Send it in shows as coming (M48).
- **The guide** (`docs/making-buildings.md`) is linked as GitHub shows it (the repository is public, and GitHub renders the Markdown with its pictures), from the README and the Workshop. Its pictures are made through the real UI (`scripts/dev/workshopshot.mjs --guide`). The worked example is the tests' clock pavilion, so the words and the pictures agree; a test keeps its prompt to what the Workshop writes and every picture present.
- **The readable spec** is generated: `src/models/playerSpec.ts` builds it from the check's own numbers (`EXACT`, `GROUND_FLOOR`, `CUSTOM`, the landmark sites and budgets, the roles with words for each; a test fails if a role has no words), and `scripts/docs/modelSpec.ts` writes it between markers in the guide; a test fails if the guide's copy is out of date.

### M48 Send it in
- **The desk is a third Durable Object on the relay** (`SubmissionsObject`, migration v4; `relay/submissions.ts` + `relay/submissionsHttp.ts`), as M41's report desk and M44's board: SQLite, the same `Sql` in the local relay (Node's SQLite), the owner's key checked by the Worker on every owner request with the reports' constant-time check and its limits on wrong keys. Nothing submitted is served without `OWNER_KEY` except the accepted list.
- **A private token, not an account**: 32 random hex digits made in the browser on the first send (`citybloom.submitToken`, never shown), sent with each submission; the desk keeps only its SHA-256. `POST /submit/mine` with `{ token }` (in the body, never the address, which logs may keep) answers with that hash's rows and nothing else (an unknown or someone else's token reads an empty list; a token that isn't 32 hex digits is refused), so a modified client can read only what it sent. Losing the token (cleared site data) loses the list, not the submissions; the trade is worth it for no accounts.
- **Nothing else about the player**: an optional "credit me as" name (cleaned as room names are, through the owner's word filter: a caught name is refused with "That name isn't allowed: choose another"). The address is never stored: the day's sends per address are counted under a SHA-256 of it with a salt made on the day's first send, and the counts and the salt are deleted when the UTC day is over (the sweep, or the next send). Kept in SQL, not memory, because Cloudflare puts an idle object away within a minute or two and a count in memory would start again (the M48 review). The preview card says so in a sentence ("No account, no email, nothing about you or your cities. A private code in this browser lets you see what happens to it.") above exactly what goes: kind, title, text, the picture as it will be sent, the credit, and for a building its name, target and line.
- **Limits**: 5 a UTC day per token (counted from the kept rows) and 5 per address (above), and 300 in all a day, so a flood from many tokens and addresses can't fill the inbox in a day; titles 80 characters, descriptions 1,500, a building's line 200, a reply 300, a credit 40; a screenshot 400 kB of base64 JPEG (the report screen's own 3D-view picture, the same size); a model 1 MB (M46's cap); a request 1.5 MB, refused before it's read. At most 2,000 kept and 400 MB of pictures and models ("the inbox is full" past either; the free plan has 5 GB of Durable Object storage for the rooms, regions and desks together) and 3,000 rows written a day, so the free plan's storage and row writes hold whatever arrives. Declined ones are deleted 30 days after the decision (an alarm, as the report desk's, and on each write); accepted ones are kept until the owner deletes them. The local relay's `--submit-per-address` raises the address cap for the e2e only (every test page comes from 127.0.0.1); the token cap stays at 5 and the e2e holds a modified client to it.
- **The relay checks a model only at a glance** (`glbProblem`: the GLB header and chunks, the JSON, no outside links; the hash must be the first 16 hex digits of the bytes' SHA-256, as My buildings names models): the Worker's CPU can't run the full check. The full check ran when the model went into My buildings (it can't get there otherwise) and runs again in the owner's browser when the submission is opened (`checkModelFile`, M46's worker), so what the owner accepts has passed the same check the build uses.
- **"Send an idea"** sits in the main menu and the pause menu; **"Send it in"** on each row of My buildings and on the Workshop's Use step opens the same screen on a building, prefilled. One screen, three tabs: Send, What I sent (statuses: Sent, Seen, "Coming in an update", "Not this time", with the owner's reply), Accepted ideas (accepted ones only, with credits: "from Ada"). Offline (no relay), it says sending needs the internet.
- **The owner's review** is a third section of the owner area (`src/owner/OwnerSubmissions.tsx`): filters by kind and status, newest first, the day's usage; an idea's text and picture; a building's turntable (M46's `ModelPreview`, day and night) and the check's results as the Workshop's teacher's notes; Seen, Accept, Decline with an optional reply; Delete; the word filter for credit names; Download GLB, named for the building and its credit (`clock-pavilion-by-ada.glb`); Copy for Claude Code (what it is, where it goes under `assets/models/`, the credit line for CREDITS.md, an idea in full, and that it comes in through the normal pipeline and a pull request, never automatically). On a touch screen every press is at least 44 px (the owner's phone, as the brief asks).
- **Statuses are the owner's to set**: sent, seen, accepted or declined, in any order (a decline can be turned into an accept, which saves it from the sweep: only declined rows are deleted, 30 days after the latest decision); the reply goes with the decision and is shown only to its sender.
- **The review** (a fresh reader on the security surface) found no way past the key and no leak; it found five things, all fixed: the per-address count was in memory (now in SQL, above); wrong keys from anywhere could keep the owner out, since the buckets were checked before the key (now the right key always opens it and only wrong ones are slowed: the same fix in the report desk and the challenge board); the text for Claude Code carried players' words unmarked (now a note first, and each player-written piece in a fence longer than any run of backticks in it, labelled as player-written: the problem reports' messages, stacks and notes too); a GLB whose JSON was `null` or held a list that wasn't one threw a 500 (now refused); and the token rode in the address (now in the body).

## Phase 6 end (SPEC-6.md, "When every milestone is done")

The phase played as players would, through the real UI on the Mac's GPU (headed Chrome; a laptop at 1280×800,
an iPhone 13 held upright and a Pixel 7 held sideways in Playwright's phone emulation, by touch alone), kept as
`e2e/phase6-finale.spec.ts` (`@playthrough`; `PHASE6_GPU=1` plays it in a real Chrome window). A brand-new
player's first city with the tutorial follows each card's arrow and checks the button it points at is on screen
and uncovered. One line a finding:

**Fixed**
- *Every honest run of an ordinary week would have been dropped from the board.* A page fetching a run to watch or
  check it read the board's copy of the week's challenge through `cleanChallengeDef`, which marks a challenge as the
  owner's pin; `pinned` is part of the city's options, so a run of the generator's challenge (every week the owner
  doesn't pin) replayed to another city, "It didn't replay to the same city", and the first browser to check it
  dropped it. Found by the playthrough's four-year run on week 46, which replayed fine in Node; M44's tests only ever
  used pinned weeks. `fetchRun` now takes the generator's challenge unless the board's copy is a pin, as starting a
  challenge already did (`tests/challengeFetch.test.ts`: an ordinary week's run and a pinned week's both replay; the
  first failed before). Nothing was deployed with it: the live board comes with this pull request.
- *The Taxes card drew no arrow* (it pointed at the R1 slider while the budget showed its Overview): a control on
  a panel's tab that isn't showing points at the tab (`IN_TAB` in `src/ui/Guide.tsx`: taxes, funding, loans);
  the playthrough follows the arrow to the tab, then to the slider.
- *The Advisors card waited for good* when the advisors were opened and closed inside the tutorial's two-second
  check: what the tutorial waits for (a panel, a screen, a data map) is noted as it opens (`TutorialRunner.noteSeen`,
  from `Game.notify`; `tests/tutorial.test.ts`).
- *A phone's tutorial spoke of a mouse and keys* ("right-drag to turn, scroll to zoom", "Click your money", "Open the
  menu (Esc)", "Pause (Escape)", "City history (Y)") and so did the tools' hints ("Click or drag to draw · pan with
  middle-drag, WASD or a swipe", "brush 24 m ([ ]) · shift-click fills a road"): on a touch screen cards, tips,
  lessons and hints speak of taps, pinches and two fingers, with the keys' shortcuts left out (`touchWords` in
  `src/client/touchWords.ts`, `wordsFor`, `TutorialStep.touch`, `Tip.touch`; `Game.setHint` reads hints through it;
  `tests/tutorial.test.ts` checks every card, lesson and tip, `tests/touchWords.test.ts` the hints).
- *A phone held upright had half its map under the tutorial card*: on a phone the card folds to one line ("Tutorial ·
  step 3 of 18 · Zone homes ▾") once the player acts on it (picks a tool, or opens the Build, More or Maps sheet) or
  taps Hide (▴), and unfolds for the next card or at a tap; a first problem's card folds only for a sheet (its
  arrow's button is in one). Sideways it had covered the Build sheet's buttons, and the Coverage card the Fire map's.
- *The Taxes card stood on the sliders it pointed at* on a phone: beside a sheet the card is compact (no progress bar
  or leave/skip links), and upright it stands at the top while the sheet makes room below it.
- *The Advisors card had no arrow on a phone*: a top-bar button folded into its More menu points at More
  (`shownTarget`).
- *Notices covered the tutorial card's words* on a phone (a fire's, a crime's): they keep clear of a card or tip,
  just under it upright and beside it sideways (under it while a sheet takes the right) (`useClearOfCard` in
  `src/ui/SystemMenu.tsx`).
- *A finger stroke or road begun on a notice did nothing* ("Achievement: Breaking ground" sat where the player drew):
  on a phone plain notices let a finger through to the map; only those that do something when tapped (fly to the
  spot, reload) take it.
- *A fire in a town's first weeks went unexplained*: the tutorial's first-problem lessons came only after "Let time
  run", so a phone's small town burnt down while that card waited for 40 residents. They come from that step on
  (`tests/tutorial.test.ts`).
- *Zone paint that never grew*: lots grow only from the row of cells against the kerb, and a brush stroke painted
  a little way off a road (as a finger paints, beside the street) zoned the rows behind it; the town on a phone
  stalled at 44–117 with homes in demand. The zone tool now paints the front row in front of such a stroke as part of
  the same stroke (`kerbLines` now): the sim's rules are unchanged, so replays, shared cities and
  challenge runs aren't touched (`tests/zoneKerb.test.ts`: the brush alone grows nothing, with the front row homes
  grow). A sim-side answer (a brush always zoning down to the kerb) would have changed every recorded run's replay.
- *Zones painted blind over a data map*: a player who'd opened the fire coverage map, as the tutorial asks, then
  painted zones they couldn't see (zone paint hides under a data map). It shows while the zone tool is out.
- *"no curve 23" thrown in the render loop*: visible cars on a road that was just rebuilt or split under them (a
  street drawn across a busy one) were queued by lane from the gone road's curve before being dropped. They're left
  out of the queues (`TrafficRenderer.step`; `tests/trafficGone.test.ts` splits every road with a car on it).
- *A phone's tutorial card unfolded under the finger*: a card that came while a building was still in hand unfolded
  again when the Build sheet closed on the next building, over the spot about to be tapped (and its Skip tutorial).
  Once the player acts on a card it stays folded until tapped.
- *The Workshop's copied prompt could miss the name just typed* (WebKit, Safari's engine, copied "Landmark 2×2" for
  "Clock pavilion"): the Copy button used the prompt from the panel's last redraw, which comes on a timer. It writes
  the prompt as it's pressed. `e2e/m47-workshop.spec.ts` now records what the page copies (WebKit grants a test no
  clipboard permissions), and `playwright.webkit.config.ts` runs any spec in WebKit; the Workshop and Send it in pass
  there.
- *The owner area showed times in UTC* (a report sent at 3:47 one morning in Adelaide read "2026-11-27 17:17"): its
  lists use the owner's own clock (`src/owner/time.ts`); what's copied for Claude Code stays in UTC and says so.
- *"Kept as … open it from Load game"*: the menu's button is Load city (the results card already said so).
- *The Workshop lesson's "Lesson done" card covered My buildings' tabs* (a lesson's last card shows over whatever
  panel the lesson left open): it stands beside that panel, as a step's card does beside its own.
- *A four-player match's fourth city ran off an iPhone's scoreboard* (the row scrolled sideways): held upright, the
  chips drop their rank numbers (they're in order already) and tighten, and the clock shrinks, so four cities fit
  across a 390 px phone (a 360 px one scrolls the last few pixels). The playthrough checks every chip is in view.

## Menu tidy (the main menu's 13 buttons into Play, Multiplayer, Create)
The owner's brief: a short top level with sub-menus, every screen as it was, only the way to them changed.
- *The sub-menu is `Game.menuSub`, not a screen*: it shows in place of the main buttons (the brief: not a new
  screen on top), and it stays while a screen opened from it is up, so closing Load or Scenarios comes back to
  Play rather than the top. The test API's `getShell().menu` reports it; the menu has `data-sub`.
- *The back gesture is a history step*: opening a sub-menu pushes `{ citybloomMenu }`; Back, Esc and the browser's
  Back all go through `history.back()` when that step is there. Back from a screen opened from a sub-menu closes
  the screen and pushes the step again (still in the sub-menu). A reload, or Back from a city opened from a
  sub-menu, opens the menu in that sub-menu (`menuSubFromHistory`). `?screen=learn|scenarios` opens with Play
  behind it, a region invite with Multiplayer.
- *The title stays put*: the column hangs from 12 % down instead of being centred, which made the title jump
  ~120 px whenever a sub-menu (shorter) replaced the main buttons. The other menu screens stay centred.
- *Join with a code asks City, Region or Match*: the three kinds of code look the same (six characters; the key's
  presence only says online or peer-to-peer), and guessing would need a round trip to the relay that a
  peer-to-peer code can't make. City is the default (the commonest), so joining a mate's city is type + Join. A
  city and a match go straight in (the name is asked on the boot screen, as an invite link does); a region opens
  Play with friends with the code filled in, because a region needs the city to bring.
- *Create → My buildings opens a small town* (`?workshop=1`: the Workshop lesson's town without its cards, kept out
  of the saves and the timelapse like a lesson's): My buildings and the Workshop only exist inside a city, and the
  Workshop's See and Use steps need streets. It opens on the player's models, or on the Workshop if they have none;
  a toast says the town isn't saved and their buildings are kept for every city.
- *"Start with the tutorial" founds a city at once* on the new-city screen's defaults (river, normal, a random name
  and seed, the player's disasters and elections settings), shown under Play only while there are no saves.
- *Short lines kept where they say something the name doesn't*: the three groups list what's inside; Load (how
  many saved), Scenarios, Learn, Play with friends, Quick match, My buildings and the map editor (its phone note
  kept) keep theirs; New city and Settings have none.
- *The week's card* reads "This week: name · time left · top score n" (or "Weekly challenge: a new one every
  Monday" before the board answers), dark glass with a trophy so it doesn't read as one more button.
- *Install in the quiet row*: its old line ("Its own icon and window…") is now its tooltip; Safari's steps still
  open under the row when it's pressed. Send an idea and Report a problem sit beside it with their icons.
- *A phone held sideways shows two columns* (title and quiet row on the left, buttons and card on the right): with
  the title above, only two buttons fitted on a 390 px tall screen.
- *Keys*: the arrows (and Home/End) step through everything on the menu, top to bottom, the code field included;
  going into a sub-menu focuses its first button (not the code field, which would bring up a phone's keyboard),
  and coming back focuses the button that opened it.
- *Tests*: every spec reaches a menu button through `clickMain`/`mainButton` (`e2e/helpers.ts`, table
  `MAIN_MENU_HOME`), which opens the right sub-menu, or backs out to the main buttons for Continue, Settings, the
  card and the quiet row; dev scripts use the same table in `scripts/dev/menu.mjs`. `e2e/menu-tidy.spec.ts` checks
  the menu itself. No tutorial or lesson card points at a main-menu button (all their targets are in a city); the
  words that named the old places (the tutorial's last card, the README, the Workshop guide) now say Play, Multiplayer
  or Create.

## A real phone (the owner's iPhone in Safari, after phase 6)
The owner played on an iPhone in Safari and found the camera, building by touch and the layout "funky". An audit
in the phone emulation and of the code against what Safari really does gave 14 findings (the list is in
PROGRESS.md, "A real phone"); the owner chose the first four. Real Safari can't run in the cloud VM (its engine
can't be downloaded there), so each fix is tested by standing Safari's behaviour in (`e2e/phone-safari.spec.ts`)
and listed for the owner to try on the phone.
- *Safari's gesture events are ignored while a finger is on the map.* An iPhone sends `gesturestart/change/end`
  for two fingers beside their pointer events; the camera read both, so one pinch zoomed and turned twice (replayed:
  the zoom overshot 8–17 % and snapped back at every move, the turn flipped about 4° back and forth, and the view
  ended 7 % too close). The fingers' own maths (the ground under them stays under them) is the one kept; a
  trackpad's gestures (a Mac's Safari, no finger down) still zoom and turn.
- *The page never zooms.* `touch-action: pan-x pan-y` on the page, `#app` and (weightless, so a rule that takes the
  fingers itself still wins) every element of the interface: fingers scroll what scrolls, and a pinch or a double
  tap on a bar or panel does nothing. Safari's `gesturestart` is also turned down anywhere on the page (touch
  screens only). Tapping a text field zoomed Safari in, and it stayed zoomed: the viewport says `maximum-scale=1`
  (an iPhone then doesn't zoom on focus) and a phone's text fields are 16 px or more. Zooming the page is given
  up on purpose: the game has its own interface size setting, and a zoomed page left the game half off the screen.
  `-webkit-text-size-adjust: 100%` stops an iPhone held sideways from enlarging text by itself.
- *Back in a city steps out of what's open; it never leaves.* A city opens by a page navigation, so Safari's swipe
  in from the left edge (easily made while moving the map) went back to the menu with the city unsaved. Now the
  browser's Back does what Escape does, one step at a time (the tool, the panel, then the pause menu, and out of
  the pause menu again); leaving is the pause menu's Quit, which saves first. How (`src/client/backGuard.ts`): the
  city adds one step of its own to the history at the player's first press (browsers skip steps a page adds before
  it is touched) and, when Back takes the page off it, goes forward onto it again; going forward rather than
  adding a step each time keeps every later Back catchable. Not on the main menu (its sub-menus keep their own
  steps), in the map editor, or on a visit to a neighbour's city (whose "Back to my city" is the browser's Back).
- *A finger that starts on the map within 24 px of a side of the screen isn't offered to the browser* (its
  `touchstart` default is refused), so Safari shouldn't take it as a back or forward swipe at all. Only on the map:
  buttons at the screen's edge need their taps. Whether Safari honours it is for the phone to say; the guard above
  holds either way.
- *A hidden page saves.* A phone may close a page in the background without a word, so when the page is hidden
  (another app, the lock screen, another tab) the autosave is brought up to date: only with autosaving on, not
  within 15 s of the last save or the city's opening, and under every rule an autosave already keeps (never a
  visit, a lesson's town, a quick match or a bankrupt city).
- *Hover styles only where a pointer hovers* (`@media (hover: hover)` round all 15): a touch screen keeps a tapped
  button "hovered" until the next touch elsewhere, and the hover's pale background under the active tool's white
  label left the tool just chosen unreadable. The same pale-under-white showed with a mouse over the active tool:
  it now keeps a (darker) blue there.

The owner then asked for the rest of the list (items 2, 3, 6–9, 11–14 and the smaller ones):
- *The map turns only once two fingers have clearly turned* (`TOUCH.twist`, 12°): a hand turns a few degrees in
  every pinch, and with no threshold each zoom swung the map round (an 8° turn of the hand turned it 8°). Past the
  threshold the view follows from where the fingers are then, so nothing jumps; a 40° twist turns the view 28°.
  Zoom has no such threshold: a twist's small change of spread is expected, and a pinch is the commoner gesture.
- *A flicked map glides on* (`TOUCH.glide`): when the last finger lets go while moving the map, it carries on at
  that speed and dies away (time constant 0.32 s, about a third of a second's travel), the view moving with the
  goal so the glide takes over from the finger without a hitch. Speeds are a share of the camera's distance, so
  it feels the same at any zoom. No glide when the finger had come to rest (70 ms), after a slow drag, after a
  pinch or twist (the map would slide off as the fingers lift; zoom itself doesn't glide), with reduced motion,
  or when the browser took the touch. Any touch, key, wheel or camera move from the game stops it. Touch only:
  a mouse's drag is as it was.
- *By touch, a tap shows what would happen and asks first* (`Tool.tap`, for the place, stop and bulldoze tools):
  a finger can't hover to see the footprint or the price, and covers the spot as it taps. The footprint goes where
  the building would stand (it snaps to the road, so often not under the finger) with its hint, and a card says
  "Wind turbines here costs $3,500." with Cancel and Build it; a tap elsewhere moves the footprint and asks again;
  a spot that won't do says why and asks nothing. Clear lights up what the tap is on and asks "Clear this road?
  Refund $175." (one stray tap took out 110 m of street). Roads already asked. One more tap per building is the
  price of never building or clearing by accident; zoning and districts stay free strokes with undo a tap away,
  and aimed disasters are left as they are (a deliberate toy). After a build by touch the footprint is put away
  (it sat on the new building reading "Overlaps another building"). A mouse clicks exactly as before.
- *The card stands clear of what it asks about*: on a phone it waits by the bottom bar, or under the top bar when
  the tapped spot is in the lower half of the screen.
- *A finger's tap has a finger's width* (`pickNear`, `FINGER_REACH` 24 px): a tap on bare ground means the nearest
  building, vehicle or stop within reach, else the nearest road; a tap on something is still that thing (so a road
  beside a building is still tappable). For the select tool, its long press, and Clear.
- *Done stands above the options row* on a phone while a road is drawn (at the row's end it was off the screen),
  and a row that scrolls sideways fades at the end that has more (`moreOf`), both ends in the middle.
- *One sheet at a time*: with Build, More or a maps menu open the last tool's options step aside (and its hint
  goes), and a Build button is as tall as its name needs ("Trade, research and ports").
- *Sideways, the tools stand in two columns at the bottom left* (`--rail`), not in a third bar: a phone held
  sideways is 390 px tall (about 340 in Safari), and the top bar, a tool's options and the tool bar left about
  200 px of map, 60 with the Build sheet. Two columns of four rather than one of eight because eight 44 px
  buttons don't fit Safari's height; at the bottom left because that is under the left thumb and clear of the top
  bar, which stays as it is. Build, More and the maps open as a column beside the rail (the map keeps its full
  height); a tool's options run along the bottom, one row (zones and brushes too: there is the width). What
  stood at the left edge (the tutorial's card, a map's legend) stands beside the rail. Upright is unchanged.
- *Heights go by the screen the browser shows* (`--vh`: `dvh`, or `vh` where a browser lacks it): Safari's `vh`
  is the screen with its bars put away, so panels sized by it (the match lobby and peek, the battle map, the
  photo panel, results) ran about 80 px under its bottom bar.
- *Scenarios' list scrolls inside its card* on a narrow screen (squeezed, its last rows ran on beneath Back and
  Play). Smaller: the budget's number columns keep a gap, a tick box keeps its size beside a long label (Battery
  saver's was squeezed), City history's "Since …" stays on one line.
- *Sideways, a scenario's goals are a label over the count* ("Goals" over "2/3", "Won", "Lost"), as the bar's
  other figures are. The city's name was already hidden there and "Goals 2/3 · 13 mo left" was squeezed to
  "Goal…", yet the bar still ran 36 px past a 667 px screen (an iPhone SE held sideways), the menu button with
  it. The months left are one tap away in the goals panel. A bar that still has to fold on a phone held sideways
  also halves its gaps and shortens "Population" to "Pop.", rather than wrapping to a second row (height is
  what a phone held sideways lacks). Found reviewing every panel sideways; the panel script's check missed it
  (a button whose middle is off the screen had nothing "on top" of it, so it was skipped) and now counts any
  button of a fixed bar that passes the edge.
- *The battle map on a phone is laid out for a phone* (the owner asked after the list above was done). It was a
  sheet like every other panel: at most 62 % of the height and scrolling, which left the picture its 11 rem
  minimum (140 px of map on an iPhone 13, under the spec's own 150) and, sideways, the orders under the screen's
  edge. Upright the sheet now takes all the room between the top bar and the tools and the picture what the rest
  leaves (282 px there, never under 12.5 rem): a battle map is its picture, and the city behind it is a tap on
  the close button away. Sideways it runs from the tools' rail to the right edge as two columns: the picture down
  the left, kept in place, and beside it the title, then the orders, then who is left and what was sent. The
  orders come before the status there because they are what a commander must reach without scrolling (an iPhone's
  height sideways holds the title, All and None, and the four orders as two rows of two, each a full 44 px press); the
  clock shows only the time so far, so the title fits. No change to the map's markup order, a tablet or a
  desktop window. Its buttons are 44 px on a phone (the narrow window's 36 to 40 px rules had outranked the
  phone's). On a touch screen its hint reads for a finger ("Tap units to choose them, or press All", "tap a
  building on the map"): a finger's drag moves the picture and never draws a box, so the mouse's words sent
  a phone's player looking for something that isn't there.

## The full test run on the Mac (after phase 6, December 2026)
The whole browser suite run on the owner's Mac, in software as always and, new, on the GPU. A spec runs
about ten times faster there (m21-districts 114 s in software beside two others, 10 s on the GPU), so everything
that had leaned on a slow page came out: ten faults in the game and about twenty specs.

- *A guest says it's ready again to a region the host reopens.* In a peer-to-peer quick match the region lives
  in the host's page, and a rematch reloads both pages. A guest back first told the host's old page it was ready,
  then never told the reopened one, so the lobby waited for ever. Joining (`rwelcome`) now forgets what was said
  before; the room answers a repeated "ready" the same way, so saying it twice does no harm.
- *A toolbar button looks at the tool that is out now, not the one last drawn.* The toolbar draws at most every
  tenth of a second, and its buttons decided "take out or put away?" from that drawing: Roads pressed right after
  Escape was read as "put Roads away" and did nothing. The decision is `ToolManager.toggle` and `browsing` now, in
  one place for the desktop bar, the phone bar and its sheets.
- *On a phone, alerts go behind an open More menu and the weather.* An alert is a button too (it flies to its
  place), and it lay over the menu's own buttons for its five seconds. Behind rather than below: the menu is what
  the player just opened, and the alert is kept in the notifications list, one of the buttons it used to cover.
- *Offline, the menu doesn't ask for the week's challenge.* The generator's own is shown either way; asking only
  put a failed request in the console at every offline launch. It asks when the connection is back, which it didn't
  before. A browser that says it's offline is believed, the local relay included.
- *A board that didn't answer is asked again*, after 10 s, then 20, 40, at most every two minutes. The menu asked
  once and gave the board 8 s, so a page still busy with its first frames (or a slow connection) was left without
  the top score, and with the generator's challenge in a week the owner had pinned another.
- *While a timelapse video is made, the city behind the card is drawn once every two seconds* (`VIDEO_FPS`). Each
  of the video's pictures waited for the city's frames on the same graphics chip: in software a 15 second video was
  at 43 % after five minutes, and it is done in 11 seconds with the city held. A frame now and then, not none,
  because the frame loop also looks after autosaves and the room; the city is dimmed behind the card, so a still
  picture there reads as waiting.
- *In a match, a sideways phone's sheets and panels start under the scoreboard.* The scoreboard lay over the
  Build sheet's first row, so nobody holding a phone sideways could place a power plant, a water pump or a fire
  station in a quick match (the sheets moved beside the tools in "A real phone"; the scoreboard wasn't looked at
  then). Lower rather than on top: the clock and the scores are what a match is about, and the sheet scrolls.
- *On a phone an open sheet is on top of everything beside it, and sideways the tutorial's card moves next to it.*
  Even folded to a line the card lay across Power, Water, Garbage and Fire, so the step that asks for a power plant
  couldn't be done sideways; notices could cover a sheet the same way. What the finger just opened wins.
- *A tutorial card tapped open folds again at the next tool or sheet.* It folded by itself once per card and then
  stayed open for good once read again, over half a sideways phone's map and the very road to zone along. Opened
  with a tool in hand it stays, to be read. Choosing one of the tool's options folds it too (Jobs and shops comes
  with the zone tool already out), and so does a press on the map once it has been up three seconds.
- *On a phone a tutorial card lets a finger through for its first 0.8 s, and one folded unread comes back.* The next
  card unfolds as the last step is done, often as the player taps to build again: a tap meant for the map pressed
  Skip this step on the water lesson. A click whose press began before the card stood there isn't the card's either
  (a long press let go over it skipped the budget). And a card that came while the player was busy folded at their next press,
  unread; it unfolds again when the tool is put away (three seconds is time enough to count as read).
- *A finger's spot in the phone specs is clear by a finger's width (12 px)*, as Chrome gives a touch within 10 px of
  a button or card to it; only where a finger lands, not along the stroke.
- *A second Playwright config for the GPU (`playwright.gpu.config.ts`), not a change of the first.* The suite has to
  run in a cloud VM without one, so software stays the judge. On the Mac two or three 3D pages in software hold
  each other up for half a minute, which made peer-to-peer joins look broken there. The same headless shell is used
  with ANGLE on Metal: Chromium's new headless mode sees the Mac's mouse and gives phones the mouse's layout.
  m15-publish is left out, as it checks what a first launch picks on a software renderer.
- *Specs wait for what they need, not for how long it used to take.* A panel or card on its way out took the next
  click, a "Saved" notice was looked for by its place among others, a car was followed before any had set out, a
  crossing was watched for a number of frames. Each now waits for the thing itself. None checks less than before.
- *The timelapse specs use the installed Chrome on a Mac.* Playwright's Chromium there makes H.264 but can't play
  it, and the specs play the video they made. A video that can't be played now fails at once and says why.

## Fit and finish (the polish update, December 2026)
The owner asked for "a massive polish update: see what seems odd/glitchy and fix them", with the menus redrawn
(`docs/plans/menu-refresh.md`). Eleven hunters played the game, each with a sceptic who tried to refute its finds.

- *The night is lit by a proper moon.* Ten game hours in twenty-four are dark, and from the height a player builds at
  the town was near-black green (a new player's lesson on what people want came at 19:39, unreadable). Now about a
  quarter of noon's light, bluer, with dusk and dawn never darker than midnight; the windows and lamps still lead.
  The brightness by hour and height is `node scripts/dev/nightprobe.mjs <out>`.
- *The top bar has a second step of folding.* Folding the lesser buttons away isn't enough on a window that is always
  folded: $21,815,643 beside "Atom bomb from Adaville in 7:12" pushed the menu button out at 1,100 px. Pinched, it
  drops the jobs and the time of day and says "Bomb in 7:12".
- *The coverage lesson's map goes away once the player has moved on*, a card later (there is time to look at it), and
  only if it is still the map the lesson opened.
- *A new tutorial city opens paused, until the card that says to press play.* This overturns "a new city starts at normal
  speed" for the tutorial: the card's instruction stopped the clock, and families arrived before there was water. A city
  opened to share with friends still starts running.
- *A second press on the same spot within 400 ms is a double click's tail* when what was pressed has gone from there: it
  never reaches the map through a card that closed, clears a second house or undoes a toggle. A press elsewhere, later,
  or beside a button that is still there always counts, so quick work isn't slowed.
- *One pop-up at a time, held on the game* (`Game.popup`), so Escape, Back and a press on the map can close it.
- *A tool's question stands above notices*, because it has to be answered; starting the tutorial closes the open panel,
  which would hide its first card. Escape on a scenario's brief closes it with the clock stopped.
- *A slider holds back only the keys that move it* (it kept every key before): the shortcuts died just when a player
  wanted to unpause. A right click during a left-drag cancels the stroke and keeps the tool, as the shortcuts sheet says.
- *Why a building stands empty is worked out, not recorded*: it is the mood people would have moving back in.
- *"No police yet" is a note under 150 residents and "worth a look" from there*; the ore, oil and ground water maps go
  away with the tool that brought them.
- *Anything lying on the ground asks `world.ground`, not `heightAt`*: the lawn is drawn as flat 8 m triangles, and the
  sim's smooth ground differs from it by up to a metre on steep hills, so roads, paint, rails and zones sank into it.
  Buildings are seated and footed on the drawn ground in the client only, so saves and goldens stay put.
- *Zone cells glow while zoning* rather than being unlit, so the daytime look is unchanged; a bridge deck within 0.4 m
  of the ground is let down onto it, so the road meets its junction.
- *Flashes follow "Soften flashes" alone*, which starts on where the system asks for less motion, so a player can still
  turn it off; shaking stops for either (`src/render/calm.ts`). While paused nothing shakes and no lightning strikes;
  rain, snow and water still move, and a fire still crackles.
- *Fog never hides more than about half of what the camera looks at*: the whole-city view was a blank sheet in it.
- *Medium averages its corner shading over a 4 by 4 tile* instead of blurring it, which costs far less; the shading fades
  out from 900 to 1,800 m. A street name is left out rather than written across a building.
- *A percentage is written "69%"*, by `src/data/percent.ts`; tests/words.test.ts reads every string for that, British
  English and one name for each thing. *A weekly challenge's brief and goal labels stay as first written*: they are part
  of its city's hash, so rewording them would fail the replay of runs already on the board (`challengeWords` tidies them
  as they are shown).
- *The traffic map runs from pale blue to dark red*, darkening all the way: green to red said nothing to a red-green
  colour-blind player, and blue already means good on the other maps. Amber is for bars and marks; amber words use the
  darker `--color-warning-text`.
- *A button reached by the keyboard takes Space and Enter; after a mouse click Space still pauses* (how focus came is
  remembered when it comes: Chrome calls a clicked button keyboard-focused at the next key).
- *A siren is an event*: one wail, then 7 to 18 seconds of quiet, and routine calls count only near the view's centre.
- *One autosave for each city.* `auto` is the city played last; another city's is first put aside as "Autosave: Ashford",
  in the same transaction. A friend's room is kept as "Shared: ..." and never takes `auto`. A city of the player's own
  that has people in it is never thrown away; empty towns, older tries at a scenario and looks at friends' rooms are cut
  to the newest five. Before this a friend's room, or a second city, overwrote the first.
- *A gift to the region waits for its word*: the city holds the money until the room says what it counted, and the rest
  comes back once. If no word ever comes it goes back too: the other way would lose the player's money.
- *A place in a room is kept in this browser behind a Web Lock*, so a host who closes the tab comes back as the host and
  two tabs are still two players. (A reload in a match returned to its place with an empty map until 27 December 2026.)
- *A raid wiped out with under half its targets down reads as beaten off* (`src/sim/battle/reading.ts`): a player who
  knocked out every raider was told they had lost. The battle's own outcome stays as it was, because replays and both
  friends' pages depend on it. In a friends' war the defender's page sends that reading in the message it already sent,
  and the room alone keeps the score, so pages a version apart still share one. A wiped-out force takes no seat of power.
- *A power plant hit in a raid keeps half its output while it is repaired* (one raid blacked out a town); sabotage, bombs
  and floods still close it. It makes the war a little easier: 7 buildings lost in 20 years became 3 for the careful mayor.
- *A computer neighbour declares only a limited war on a city under 3,000 residents or two years old*, unless that city
  has fired the bomb. The neighbours' dice are untouched.
- *A battle's two colours are kept clearly apart*: the player's stays, the enemy's changes when they are too close. Units
  keep lanes and drive round wrecks in the drawing only.
- *A city played alone waits while its page is out of sight*, is saved, and takes its speed back on return: an hour in
  another tab at the fastest speed was five game years nobody saw. Rooms, regions, matches and a video being made go on.
  A glance away of under two seconds says nothing.
- *What the address asks for and can't be opened leads to the main menu*, with a plain notice and a way to try again,
  never to an empty city in its place (which then saved itself over the real one).
- *Every opened city starts framed on its town*, on computers too, as scenarios did. The last camera position isn't kept
  with the save.
- *The worker makes the save file*, the same to the byte apart from gzip's own time stamp, so the page never stops for an
  autosave: 202 to 219 ms became nothing over 50 ms on the 100,000 city with the processor slowed four times.
- *A phone has four places for things to stand, and one rule for each*: a column under the top bar, beside the tools,
  above the bottom bar, and one sheet at a time (`Game.oneSheet`). Cards placed one by one had landed on each other and on
  the tools. `scripts/dev/covered.mjs` lists anything covered or off the screen, and the phone specs use it.
- *At most two notices at once on a phone, one beside a sheet, and that one takes no taps*: they covered the tools and the
  sheet's buttons. The bell keeps the logged ones, though not passing messages.
- *A phone's top bar rounds money from ten million ("$21.8M")*, because the menu button has to stay on the screen.
- *The phone spec runs its six screens on the GPU and only the two tightest in software*: a software test took up to four
  minutes each.
- *Ambulances are sent only where they can be in time, and the calls a city makes are capped by its residents*
  (`SERVICES` in `src/data/civic.ts`): a big city drowned in calls nobody could answer. The advisor turns to "needs
  attention" when patients wait, and the balance mayor answers it with ambulance bays. Four goldens (peace, m36, v30,
  v31) were rewritten on purpose, each with a dated note; with the old rules put back all four pass as they stood.
- *A challenge keeps the rules it was set with, by week* (`SERVICES.emergencyChallengeWeek`): pages replay the board's
  top runs, and new rules in the middle of a week would have thrown good scores out. Weeks before 53 keep the old
  ambulance rules. If this ships on or after Monday 11 January 2027, raise that number to a later week first. Any later
  change to the sim needs the same thought.
- *Rail freight's test asks for under 0.7 of the trucks left, averaged over three months*, where it asked for under 0.6 in
  one month. Measured on three maps with the old rules: 0.599, 0.649 and 0.716 in that month, so the old limit held on
  one map by a hair; with the new rules 0.627, 0.652 and 0.718. Rail freight itself did not change.
- *Everything that drives shares one set of rules* (`src/render/roadFlow.ts`: cars, buses, trams and service vehicles),
  so none drives through another. Nobody enters a junction, ring or crossing without room beyond it, and whoever has
  waited longest goes next. It is drawing only: the sim's traffic is untouched.
- *A car stuck for 25 seconds at 1x shrinks away*, so a ring of full streets always comes loose; towns used to lock up for
  days. Where the sim says a junction copes, the cars on show are thinned before they queue.
- *A service vehicle may lag a little behind where the sim has it, and catch up*, rather than drive through the queue.
- *It costs about 0.3 to 0.4 ms more a frame* on the Mac (the demo town and the 20,000 town, in the morning rush), service
  vehicles now counted; worth it for a town that moves.
- *Learn's towns open well*: three were dry in most homes and the Workshop's was on fire, because three pumps give too
  little where the ground is poor. They have more pumps, on the clean side of town; whatever burns is put out before the
  save; and the Disasters town has disasters turned on only once it is ready. `tests/lessons.test.ts` holds all of it.
  The town of the services lesson stays short on purpose.
- *Every drop-down in the city's panels is drawn as the menus draw theirs*, by one rule in `main.css`.
- *A trip's car starts behind its line, or not at all where the road is too short*: one was put down on the crossing and
  people walked through it. A vehicle stops for whoever is crossing in front of it, and people wait for one standing on
  the crossing. Each person keeps a little to their own side, so two seldom stand in the same place.
- *A notice stands clear of a menu opened in a city too* (the pause menu, Settings), by the rule the main menu's screens
  had: beside the open screen, on its lid's empty end, or just above its foot.
- *An exported file leaves out what would let its reader in*: a friend's room city and its timelapse are named after the
  room's code, and a region's binding holds its invite. The save in the browser keeps them; coming back needs that
  browser's own secret anyway.

## City Life (December 2026)

Six features the owner picked from a list (`docs/plans/city-life.md`), built side by side on one foundation. Save
version 35; everything new in the state is absent until it is first used, so an old city plays on as before.

**The whole**
- *A weekly challenge's run is known by its town, not by its save version* (`Sim.runHash`): the version is part of the
  state, so the new one alone made every run on the board come to "another city".
- *Challenge towns have no season and no festival*, and weeks before 56 (1 February 2027) keep to the four old lands:
  other pages replay a run by its hash.
- *Nothing of the page's (people, paper, stickers) reaches the sim, a room or a server.*

**Residents with names**
- *A home's people are worked out from the city's seed, the home and the household, never stored*; only the followed (at
  most six) are kept in the save, with their diaries. Friends in a room meet the same people.
- *Households change over*: families stay until the children are grown, others until the eldest is about 80. Nobody ever
  does worse than move away, and sends a postcard.
- *The lists of names can't be extended once released*: a name is picked by its place in a list of that length.
- *Diaries are in the first person, use street names only* (districts are typed by players), and say at most one small
  thing a month and three in all. Sickness is never spoken of.

**The town newspaper**
- *Only what happened, with true numbers; the joke is invented, the grievance isn't.* Letters and quotes are signed by
  residents whose home really has that complaint.
- *A notice for the first issue and big news only*: a month is one to three minutes, so one each time would nag.
- *A template leads at most once in twelve issues, and trifles are dropped rather than repeated.*
- *No jokes about the atom bomb*: that page has no small ads, no weather and a grey picture.
- *An earlier save played on prints over the later issues as its own months close, and deletes none*: the later save they
  belong to may be opened again. (At first they went at once, and that save had lost its papers for good.)

**Festivals and match days**
- *None is held until the mayor chooses one*, and a choice stands every year. The first is only suggested, once.
- *Six teams, five rounds, then finals day by place* (cup, plate or wooden spoon): one fair round robin fits a year, and
  every match has a stake. Rounds missed are played away, so the table is whole.
- *Money and moods move only if the mayor backs the team*: an old city with a stadium gets results to read, no more.
- *The street closes on screen only*; the sim's traffic is untouched.
- *Goals are decided just before kick-off and stored as offsets from it*, so every page sees the same goal at once.

**Life on the water**
- *Boats go under bridges between the piers*: as a wall, a new bridge would have ended a line.
- *A ferry is the same at both ends*, so it never spins at a pier.
- *Dirt is judged cell by cell*; half the sand closed empties the beach, and it reopens at a fifth.
- *Nothing afloat casts a shadow*: it fell on the sea bed and looked like a wreck.

- *A ferry joins an island to the town for people and vans only*, as many as the boats have room for (40 a boat; more
  piers, more boats). Lorries, power, water, pipes, fire engines, ambulances, police and bins stay on their own side: the
  advisors say what an island still needs. Heavy industry wants a bridge or a seaport there.
- *A storm keeps the boats in port*: nobody new moves in, nobody loses a home. The usual rule for a cut road would have
  emptied a quarter of an island every time.
- *Challenges before week 56 refuse the long bridges they always refused* (`planRoad`'s `asItWas`). A run already on the
  board replays either way, but one recorded now with such a bridge in it would be thrown out by a page on the old build.

**The sticker book**
- *The fourteen achievements keep their ids and meaning*; new stickers are counted by the page or read from the sim, never
  as achievements, which would change saved cities.
- *A town somebody else built gives nothing it already had*, and the sandbox wins nothing.
- *Looks are only paint.* Guests in a room and visitors in a region see the host's, because it is the host's town. The flags
  are no country's.

**Two new lands**
- *Each is laid out round where the highway comes in*, which makes a good start instead of searching for one.
- *Islands may be as little as 38 % land* (the others 55 %): the sea is the point. Causeways stand above most floods.
- *The look follows the climate, not the land*, so a player's own maps get it too.
- *Flash floods have dice of their own*, by city and tick, and run down the dry riverbeds only.

**With mates**
- *A room has one newspaper*: the page that keeps the room's time prints it and the others get the same issue. Its text is
  sent but checked on arrival: only the paper's own templates and words the game or the city knows get through, so nothing a
  player types can.
- *Looks travel as ids from a fixed list*, and only the host's page may set them.
- *A guest who may not bulldoze may not take up sand either.*
- *The menu offers the way back to a friend's room* for 14 days online and 2 hours peer to peer, unless the player pressed
  Leave: a page the phone threw away used to lead to a private copy.

**The new lands, played** (seven towns from nothing through the interface, by somebody who hadn't built them)
- *A pier goes on where a street ends at the shore.* Piers faced sideways from the road only, and a beginner's street to
  the beach was refused 34 times over.
- *Each land's own thing comes in the first session*: the ferry pier at 800 residents for $10,000 (was 2,000 and $14,000),
  the oil well at 800 for $20,000 (was 10,000 and $36,000), pumping half as much again so that it pays for itself in one
  to two years. The place tool says what a spot would pay before it is bought.
- *Tough on the desert keeps its prices.* It looked twice as hard as the river, but over nine seeds the difference was the
  order of building: a clinic and a fire station when the advisors ask, and the two come out level.

**The owner's phone** (an iPhone held sideways, played from the Home Screen)
- *By touch, what is built is put down* and one finger moves the map again, its row still open; Upgrade and One-way stay in
  hand, because people do several in a row.
- *Pressing the lit choice puts it down*, but the choice that comes lit with a tool counts as chosen at its first press: a
  new player told to tap Zones, who then taps Residential, would have put it away. Districts are left out: their panel goes
  with the tool.
- *Holding a building's button shows a card* (what it does, its price and upkeep, one figure, what unlocks it), and doesn't
  pick it.
- *The page is put back at its top before each frame's measure.* Opened from the Home Screen, iOS keeps the upright status
  bar's height as a scroll when the phone is turned, and every press landed that far off.
- *An iPhone claims room for its island on both sides*; only the side it is on gets it.

**Safari**
- *The Home Screen picture is built into the page* (a `data:` address): Safari's sheet fetches it as it opens, past the page's
  service worker, and showed a letter C until it came.
- *One page to the next by `location.replace`* (`goTo`): Safari keeps every page left behind whole, and a town opened four
  times held a gigabyte.
- *Sound starts as a finger lifts*, the only moment Safari allows.

**The smaller download**
- *What no first look needs is a file of its own* (`src/late/`), fetched as a city opens or behind it. A city waits for what
  it shows at once (a war, a scenario, a festival that is on), so nobody sees a hole.
- *The files are fetched first and imported after*, because a browser never asks again on that page for a module that didn't
  come.
- *What checks a friend's newspaper comes with the paper's words*: it needs every one of them. An issue that is here first
  waits.

**The leftovers**
- *Homes emptied in the dark are lived in again if the power is back within 48 hours of it*; later they fall to ruin as
  before. None ever filled again. Challenges before week 56 keep the old rule.
- *A crime the police miss is still never gone back to*: trying again hourly caught 3 more of 163, and moved old cities.

**Read again by somebody new** (seven faults, all real)
- *A festival needs a road to its park.*
- *Every brush takes its strokes' numbers from one counter* (`src/tools/strokes.ts`), so one Undo is one stroke. Not told
  apart in the sim: a challenge's recorded undos must go on meaning what they did.
- *A round of matching keeps to the roads it began with, and forgives what has gone since*: a trip over a vanished street
  isn't shown, and a round that fails is over. Holding the player's streets back for four ticks would have moved every
  shared city's order of events.
- *A milestone's card waits while the battle map is open*, as it does for the battle's bar.
- *The browser tests' web server answers its own computer alone*: one of its switches serves any folder.

**Three hunts: what stops a city, loses a save or freezes a page**
- *A city whose every tick fails is told to the player* after ten in a row, with a save, the last save and the menu to choose
  from. It isn't restarted by itself: the same tick would fail again.
- *A save counts once the browser has committed it*, not once it has taken it: a full disk takes a save and throws it away.
- *Going back to an earlier save and playing on keeps both*: the autosave set aside is no longer the further one only.
- *What homes hear, what a route costs and how far a plough depot reaches are worked out from the city as it stands*, never
  from when somebody last asked, so a city and its copy agree. Challenges before week 56 count a comeback as they did.
- *Fire engines, ambulances and bin lorries go by the roads as they are now*, not as they were at the turn of the hour. The
  first four cities came out smaller for it (1 to 14 %), so twelve were played each way: level, -1.1 % give or take 2.3.
- *Undo pays back every stage of a big project that was paid for.* It gave back the first alone.
- *A road crossing one broken by an earthquake doesn't mend it.*
- *An online room writes down where time stopped*, three seconds after a pause, and a region what it was told, eight seconds
  after the last word: both are put to sleep at ten. A few rows more an evening, well inside the free plan.
- *Paying a loan off early still doesn't win Debt free*: the peace golden holds that, and a new rule there would move old cities.

## New buildings (the kit, December 2026)

All of it, with what each batch taught, is in `docs/plans/new-buildings.md`. The ones that bind later work:

- *Buildings are recipes of kit pieces* (`src/models/kit`, `src/models/recipes`): the same parts serve the game's own
  models, other hands making more, and the builder.
- *The game ships the recipes and the player's device makes the models*, in a worker, once, and keeps them: as meshes 300 new
  buildings would have gone well past the download the old ones took. The war buildings go ready made, in the file a peaceful city
  never fetches.
- *What a building looks like is decided before its model is made*: a design's lot, size and colours come with its recipe, so
  nothing turns into something else as it arrives.
- *The old models stay in `assets/models/`* and `MODELS_NEXT=0` draws them: to compare with, and to go back to.
- *A building is one toy, and is that toy*: the first tries that were a plain box with a toy stuck on were lost from the road
  and in the mirrored copies, so 55 were made again.
- *An ordinary street is made of ordinary houses*: characters 80 m from their like and showpieces 150 m, towers four times
  that. The menu's town had 28 towers of letter blocks before.
- *A look hangs on which buildings stand where, never on the order a page met them in*: two players see one street. The price:
  now and then a house is repainted when an older neighbour goes.
- *A sixth family of wall colours, the sunny ones*: a strong colour of a model's own would make every copy alike, and the
  pastels read grey in daylight. A test holds that no earlier model takes it.
- *What means its colour keeps it* (a bee, fruit, copper): in a role the game never repaints. The fruit shop's fruit came out blue.
- *The health sign is a white cross on a red heart*: a red cross on white belongs to the Red Cross. So hearts and red stars
  aren't used for anything else.
- *Nothing in the war buildings is grim*: a toy box of tin soldiers, and no real marks.
- *No design may flicker, lose a door or hang in the air, and a test searches them all*: a flicker is the one fault that catches the
  eye by itself. *One with letters on it is never mirrored.*

**What turns**
- *Turned in the vertex shader, said on the piece as data*: no draw call and no byte a vertex more, and the builder's pieces turn too.
- *By the display clock and the weather on show*, never the simulation's: nothing in a save or a hash knows of it.
- *Machines stop with the power, the staff or the money, but water and power works go on in the dark*: their water is still
  pumped, and a still pump would send a player looking for a fault that isn't there.
- *A city building's power is read off its nearest neighbours'*: in the simulation it draws none, and a clock ticking over a black street
  looks wrong.
- *Paid a little, a wheel goes at its full pace; paid nothing, it stands*: half-hearted wheels look broken, not poor.
- *From the skyline only what is big goes on turning, and clock hands*, which mustn't tell another time from afar.
- *The test of the shader's sum allows for the device's own sine* (`probeTurns().fair`): the software renderer's is out by
  0.0002, 1,500 times a graphics chip's, and that is a centimetre at the end of a long sail. On a chip the limit is still 4 mm.
- *And it holds the sun*: shadows creep between two pictures, further the slower the machine.

## Dressing up (buildings for the seasons and festivals)

All of it, with the reasons, is in `docs/plans/dress-up.md`. The ones that bind later work:

- *Places to hang things are read off the made building*, not written into its recipe: nothing to download, and a new
  design is dressed without anybody doing anything.
- *Homes, shops, offices and works only*, as with paints, and never an empty, burning, burnt or unfinished one.
- *The lights are steady*: no clock for each bulb, and nothing that flashes.
- *What is up must show from 200 to 600 m by day and by night*, or a player presses a card and thinks nothing happened:
  strings go along the ridges too, and from afar they are strips that never get thinner than a pixel or two
  (`src/render/dress/afar.ts`), with a halo after dark and a ribbon of the set's colour by day.

## Paints (colours for a city or a district)

All of it, with the reasons, is in `docs/plans/paints.md`. The ones that bind later work:

- *A paint is colours and nothing else*, on homes, shops, offices and works: services, landmarks and players' own say what
  they are by theirs.
- *A set's id is never used again*, and one this version doesn't know leaves the place as built.
- *Trying one on is the page's affair, keeping it the city's*: friends don't watch a player make up their mind.
- *Protocol 11, shared with the builder*: the two ship together.
- *The City panel's Achievements tab is called Awards*: six tabs have to fit a phone.
- *Walls keep their tone*: a set has colours for pale, sunny and brick walls, as painting all of them from one list made towers shout.
- *Weekly challenges before week 56 refuse a paint*: pages from before would throw such a run off the board.
- *A city being painted is no still scene* (`Game.isStill`): it takes 30 to 90 frames, which at a paused city's ten a second
  was up to nine seconds for a paint tried on.
- *A camera lent for a picture gives everything back* (`CameraController.lend`): the timelapse's pictures left the height the
  player looks from behind, and the view hopped every three hours of the game.

## The builder (building your own out of pieces)

All of it, with the reasons, is in `docs/plans/builder.md`. The ones that bind later work:

- *What a player builds is a kit recipe, kept as its text*: any building of the game's can be opened and changed, and a
  city carries a few KB. Every setting and colour is written out, so what is usual for a piece may move; what a piece
  makes of the same settings may not (`tests/builder/golden.test.ts`).
- *No save version*: a save's `models` may hold a `recipe` in place of a `glb`, which an older game skips.
- *Friends see what a player builds as soon as it stands* (the owner's choice: it is made only of the game's own pieces).
  Protocol 11 carries the recipe, the page that gets it checks all of it, and no name goes along: friends read one made of
  the game's own words.
- *A piece has a colour of its own from the first tap*, with "All like this" beside it for the shared pot, and a paint set
  paints over both: nobody should have to know what a pot is.
- *A code to a friend is a building and nothing else*, some 150 letters, by lists that only ever grow. A link shows what is in
  it and keeps nothing by itself.
- *Learn's lesson about buildings is the builder's*, and a 3D file is a line at its end.
- *In a painted city "Make it mine" opens the house in its paint*, in the kit's nearest colours: that is the house the
  player pressed. Two colours joined the kit for it, hot pink and lavender. A paint never reaches what a player built.
- *Notices pass over the builder without taking a finger*, and "New version" waits until it is closed: it lay over the
  building. (Safari told first visits of a new version, one in six when the page was busy. It no longer does.)
- *Names typed for a building never leave the device*, in a save either.
- *The Workshop is My buildings' second tab, "Bring in a 3D file"*: the builder comes first.
- *Seven pieces were mended, and their goldens written again, before the release and never after*: they flickered in themselves.
- *A piece's marks and the head that faces the wind are settings, off unless asked for*: nothing a player built changes by itself.

## Silly disasters (a flying saucer and a giant duck)

All of it, with the reasons, is in `docs/plans/silly-disasters.md`. The ones that bind later work:

- *Real disasters in the game's terms, and nobody ever hurt*: a warning, something a mayor can do, damage that is repaired, and a
  small gain, so that they are more than a film.
- *Two and no third*: a yeti, a snowball and a sneezing giant were weaker jokes; the time went into making these better.
- *They never come by themselves to a scenario, a weekly challenge, a match, the map editor or a city at war*, nor can they be
  set loose in the first three or in a raid: nothing that is scored plays otherwise than before, and no older week needs a rule.
- *Their dice are their own*: every roll is made afresh from the seed, so no other system's rolls move.
- *Where a visitor is at any tick is worked out, not kept*: the simulation and every page have it at the same spot.
- *Bread is a few stalls the duck eats, not a building*: a plaza that stayed would be cheaper than a real one.
- *Their two stickers aren't on the Silly page*, which is full at six, and count for none of the real disasters'.

## Maps shared with a code
- *A short code the relay keeps the map under, not the map as text*: a real map packs to 50 to 70 KB, far too long to paste.
- *A map lives 60 days on the relay and the maker is told the date*; whoever keeps it has it for good. Looking at one doesn't
  lengthen its life, which would cost a row written at every look.
- *At most 100 new maps a day from everybody*, so the shelf can't fill the free plan however hard it is pushed.
- *The maker's words never travel*: not the map's name, nor the seed they typed, which goes hashed part way (sealed), so that
  the scenery past the edge stays the same. A program could still guess a short word from it; nobody reads one by looking.
- *The same land always has the same code*: pressing Share twice, or passing a map on, costs nothing.
- *Only a map that can be played can be shared*, so nobody is sent one they can't use.
- *A map the owner takes down can't be shared again.*
- *Play founds a city at once from a link or Create*; from the new-city screen it goes back there with the rest as it was.

## A shared city that feels like one's own

All of it, with the measurements, is in `docs/plans/net-smooth.md`. The ones that bind later work:

- *What a player does in a shared city is on show at once, but only in the page's picture* (`src/client/ahead.ts`): the sim
  hears of it when the room has ordered it, as ever. A new thing to build is shown by a case of its own there, or waits as before.
- *No second sim runs ahead*: twice the memory on a phone, for growth nobody waits for.
- *What a player changes, takes away, moves, digs or undoes shows at the press as well* (part two): tried on a piece of the city by the
  game's own rules in the worker (`src/sim/foresee.ts`), never in the city.
- *The city goes at the pace of the best machine in it* (part two; it was the slowest): one that can't keep up is late on its own, sees
  what the others build at once all the same, and is sent the city afresh when it is a minute late and gaining nothing (`relay/late.ts`).
- *A late machine doesn't keep the time*, host or not, while there is a level one in front.
- *A game that fell behind runs quicker until it is level*, and goes straight to the tick of anything a player did.
- *A page back from a pocket gives a dead line four seconds*, not twenty: its player is looking at it.

## The bug swarm (December 2026)

Each fault is in `docs/plans/swarm-finds/`.

**Shores, ships and undo**

- *A river pump and an outflow stand with their backs to the water*, and the tool turns them that way by itself: one could
  be put with its wheel over a paddock and the road between it and the river. A pier or a marina needs water where its boats
  tie up, and a street that stops at the shore may carry on as one. Challenges before week 56 keep the old rule.
- *A pier keeps the height it was built at*, whatever is built beside it, and a flood closes it when the water reaches its
  deck, not before.
- *Ships keep to deep water*: a seaport needs a way out to the edge of the map, and its ships are drawn along it.
- *Undo is refused where taking the change back would leave something hanging*: a road without its corner, a stop without
  its road, homes standing in a wider road. Snow that has fallen or been ploughed since is no reason to refuse.
- *A building stays on its road when the road is made narrower*: its path is a little longer, that's all.

**Building roads**

- *Roads and railways are refused through civic buildings, judged by the road's own strip, and a deck may pass over
  one it clears by 2 m*: the road tool was the one builder that didn't look. Heights are those of the game's own
  models, 40 m where none is on record. Roads that already run through one stay.
- *Earth beside the water is cut only as far as every road there stays dry*: a dry height sample lowered beside a wet
  one drew the shore in under the road and made it a bridge. Pads for civic buildings follow the same rule, and roads
  already built as decks this way stay as they are.
- *A new road's preview lays its earthworks for a moment*, as an upgrade's does: it is the only way to name exactly
  the lots the slopes will take.
- *An upgrade follows the road tool's rules and costs the bridge price over water*: no dirt over water or on a
  viaduct, no wide road on a level crossing, none too wide for the roundabout it meets. "The difference between the
  two road types" is now true on bridges too, and roads that are so already stay.
- *A road under a flyover may be widened where 6 m of headroom is left at the edges of both roads*: that is the build
  clearance of 7.5 m less what the deck comes down by across a wider road. A road made no wider isn't asked for room.
- *No roundabout on a bridge or out over the water, and no civic building on a ring*: a ring lies on the ground and
  belongs to its junction, not to a road, so neither check had seen it.
- *A bridge pier moves up to 10 m to keep off the road below, or is left out*: 10 m is short of the next pier's own
  range. Piers over water keep their 24 m, which the ferries rely on.
- *All of these but the preview and the piers keep out of weekly challenges before week 56*: recorded runs may hold
  such roads, and pages replay them.

**War with neighbours**

- *A non-aggression pact, a defensive pact and an alliance stop raids and forces already on the road*: a ceasefire and
  a peace already did, and a raid landing an hour after the signing read as the neighbour breaking its word.
- *A computer neighbour gives money or land only to stop a war, to win back a quarter it lost or for its freedom*: at
  peace it paid for nothing, and each signed treaty made it fonder, so its money was there for the asking; the answer
  says why it refused.
- *A money term in the treaty builder starts as the city's to pay when the city is at peace*: that is the only way
  round a neighbour will sign it.
- *Units in a home battle can't be sent away till it ends*: the battle's picture of the city is fixed when it starts,
  so one that left fought in two places and could never be lost; selling a unit was already refused then.
- *A unit away with a force can't be stood down, and a force with nobody left in it goes on the next tick*: an empty
  force still marched and raided. It goes on the tick and not at the bulldozing, so an undo made at once finds it
  still marching.
- *A treaty names each district once*: one listed twice was paid for twice and occupied once.
- *Offers still waiting are dropped when the enemy capitulates*: they were made for a war going on, and the winner's
  own terms stand in their place.
- *The blackout tower asks again as it fires whether it may, and keeps its charge if not*: a treaty signed in its
  charging hour should hold, and the player should not lose the charge for keeping it.
- *An enemy's trade deals stop while the city is fighting it, and are not ended*: a stake there thaws in the same way,
  and a ceasefire or peace starts them again without signing them anew. A war declared but not yet begun still trades.
- *None of these war rules is kept out of the weekly challenge*: a challenge city never has war on, so none of them
  can change a run.
- *A loan's months left are counted from what is still owed*: a frozen loan isn't paid, so counting from the day it
  was made reached nought too soon.
- *A battle report says what was damaged, not what is under repair*: the report is a record of the day, and the
  buildings are mended or gone long before it is read again.
- *The recovery after a war is told in calendar months*: the date on screen moves on a month for every game day.
- *A computer neighbour's town is grown to the nearest thousand residents*: its population changes a little every
  month, so to the head each raid grew a new town and kept every copy; a town it has outgrown goes with the last
  battle that shows it.

**Rooms**

- *What stood in the city when the room opened is the host's*: nobody is on record as having built it, and it was the
  host's city; homes, shops and works that grew stay nobody's.
- *A district isn't "built" by anyone*: its number is also some road's or building's, so `builtBy` no longer lists
  districts, and dissolving one goes with Policies (undo still takes back one just made).
- *"Bulldoze others' work" covers moving, cutting back to a cheaper road, turning one-way, taking up tram track or a
  roundabout, and setting off disasters*: each takes away what somebody else made; widening a road is building.
- *Deals with neighbours go with the city's money*: they are signed for nothing and paid month by month, so the
  spending limit never sees them.
- *The city's name, elections, random disasters and weather go with Policies*: they are settings of the whole city,
  and a guest without Policies could change them.
- *A brush stroke that moves where a district's own policies or colours hold needs Policies; a plain district is
  anybody's to paint*: otherwise a guest could move a policy they may not set.
- *Nothing is ordered in a room until its first city is in*: the city says which event comes first; what the host
  allows meanwhile is ordered straight after it, and a host gone for 20 seconds with the city half up ends the wait.
- *A page queues its commands at the room's pace (now 10 a second, burst 50; was 8 and 40, the line in M33's F8
  calls)*: a brush asks for thirty a second, and holding strokes back for a moment beats refusing them and leaving
  gaps.
- *A tab takes up the place it remembers only if no other tab holds it*: a duplicated tab starts with a copy of the
  first one's memory; a reload waits up to 3 seconds for the page before it to let go, and where a browser has no
  locks the newest tab has the place and the older one stops.
- *A player the city waits for who says nothing for ten seconds while it runs is waited for no longer*: a sleeping
  computer's connection can stay open for minutes; it is looked at only as others speak, so an empty online room still
  sleeps, and pages held up say so every 2 seconds.
- *A room asks for a fresh copy again once an ask is 8 seconds old and unanswered*: clearing it as its player left
  would have left those waiting for it with nothing.
- *The spending limit stops at a billion dollars*: more than that means "no limit" in practice, and the box shows what
  the room took.

**The weekly board, reports and submissions**

- *A run that doesn't open, or that the game can't play through, counts as one that didn't replay*: the board's
  honesty rests on pages answering for every run they're given. Only a failed request, a worker that won't start, a
  browser with no DecompressionStream or a machine out of memory says nothing.
- *A page opens at most 16 MB of a run and gives its replay five minutes*: a balance mayor's run packs to under a
  kilobyte. One that takes too long gets no verdict (an honest run on a slow phone would look the same) and that
  browser leaves it alone; it counts towards the one or two runs checked a visit, so a visit's cost is bounded.
- *A replay settles the city where the player saved instead of making the save*: `Sim.settle()` is all that a save
  does to the city, so the hashes are the same and no cap on saves is needed.
- *A full week makes room in this order: dropped, removed by the owner, then the lowest on the board*: a removed entry
  is also what keeps its player from posting the same again, so it goes after the dropped ones.
- *A score the owner removes stays off for the week, whatever the player posts next*, until Put back; a dropped one
  may be posted again, to be checked afresh. (A new browser id still gets round it, as noted under M44.).
- *An entry's number is the time it came in, or one past the highest there*, and a player's better score takes a new
  one: pages remember what they checked by number. The live table can't be given AUTOINCREMENT, and a counter would
  cost a row a post.
- *Who has judged a run is kept with the board as four hex digits of a salted hash each* (kv rows `judges:<id>` and
  `salt:<week>`, deleted with their week; this replaces M44's 'in memory'): the object is put away within a minute or
  two. In kv because a new table wouldn't appear in the live store (`LazyTables` makes tables only when the first is
  missing), and four digits because they can't be turned back into an address.
- *Pages check the top runs they haven't checked themselves, ticked or not*, as M44 meant; the board writes nothing
  for a verdict that changes nothing once two homes have agreed, so visitors don't use up the 5,000 rows a day.
- *Watching a run is as strict as checking it*: a run holding a command no player could give isn't played, and the
  board hears that it didn't replay.
- *A week's challenge can't be pinned or unpinned once it has a score on the board*: the runs in were played on the
  challenge as it was. Pinning the same one again is no change and is taken; next week's can be pinned at any time.
- *A written report always opens its entry again*: they share one entry, but each is something new to read. Errors and
  desyncs keep the rule of the newer build.
- *The desks' per-address limits count an IPv6 address by its first 56 bits* (`homeOf` in `relay/limits.ts`): /56 is
  what a provider commonly gives a home, and stopping at /64 would count such a home up to 256 times. Neighbours given
  less (phones on some networks) share the count, as homes behind one IPv4 address already do.
- *A report's build date is left out if it is more than a day after the desk's own clock*: a build's date is its
  commit's, and the report still counts.

**Regions of friends and the quick match**

- *A city's deals with a town end when a friend's city takes its place, and the player is told*: the friend agreed to
  none of them, and used to be billed for them.
- *The page says so with the region's news (`RegionUpdate.endDeals`, always set by `regionUpdateFor`), and an update
  without it passes the deals on as before*: the cross-browser script's town has such a deal in its seventh month, and
  its kept hashes (`m36-war.json`) must not move. If that golden is ever rewritten for another reason, the field can
  go.
- *A city given a new place in a region gives last region's friends' places back to the towns from its seed
  (`RegionUpdate.fresh`)*: places are numbers within one region, so last night's friend 2 is not tonight's; the link
  knows from the welcome whether the place is a new one, so nothing new is saved.
- *A place held by a friend who isn't in the region's list is free when somebody needs one*: it mends cities saved
  with an earlier region's friends still in their places.
- *A city offers its friends what its own plants and pumps leave over, with towns' deals taken out*: counting a deal
  against the offer it was signed for cut every deal down to a sixth, and what a city only buys in isn't its to sell
  on.
- *A report says what went through each friend's deal last hour (`went`), beside `deals` and not in it*: both cities
  then count the same amount, and a figure that changes hourly mustn't make the room write its record at once (free
  plan, F8).
- *What each friend is offered is worked out by the page that reads the report (`offersTo`)*: no friend is offered
  what another has already, and the room needs no new message or protocol version.
- *A deal signed by the side that sends is for what it sent last hour*: the buyer pays for what comes, an hour behind,
  and the deal stands at nothing while the seller has none to send.
- *A deal a friend signed can be ended by the other city only once it has left the region*: in the region it is the
  friend's to end, and out of it nobody else could.
- *Whatever a city had with a neighbour that goes ends with it, raids and strikes too, war declared or not*: they used
  to run on against the friend who took its place.
- *Only a player who left is dropped from a rematch (`MatchPlayer.left`), not one who is `out` of the round*: a player
  who sat out was promised the next round, and a blink at the bell isn't leaving.
- *A phone in a pocket hasn't left the match, at the start, at the bell or over the results*: a player whose city stood
  ready is in the round though their line was down as the host pressed Start (they sat out a quarter of an hour for it);
  one heard from in the last fifteen seconds is waited for at the bell like one who is here (the others' last reports
  decided it at once, and the city that was ahead had "left the match"); and one away as the rematch is asked for keeps
  its place without being waited for, until the rematch after that (its page was told the match had already started). A
  place kept like that is the first to go when somebody new needs one.
- *A match page that wakes in a later round goes to it, begun or not*, and sits it out if it has begun; and one that
  slept over the end of the time catches up while the room still waits for its last report.
- *A match's city is kept for its own page's return*, each minute and as the page goes, in a slot of its own that no list
  shows (`match0` to `match3`), and forgotten as the match is left: a phone closes a page without asking, and its
  player was back in the ninth minute at an empty map. It catches up with the match by itself, as a page that slept
  does. A peer-to-peer host's page keeps the match it runs with it.

**What a player finds on coming back** (27 December 2026)

- *Whoever made a room is at their own city in it again*, after a reload or in a later tab: the room's place says which of
  their cities it is and which autosave was the last. It had become a look at a friend's room ("Shared: Ashford", one of
  the five that are kept), with nobody followed, no back issues and a timelapse begun again. Played on alone meanwhile,
  the other stands aside and neither is lost.
- *A city played on in another tab goes on from there* when the first tab is looked at again (its own state was saved as it
  went). It stood as it was an hour before, and saved itself as the newest, which is what Continue opens. Only what was
  saved while the page was away counts, so an earlier save opened to look back at is left alone.
- *A save that failed as the page went is told of as the player is back*: said to a phone on its way into a pocket, nobody
  read it, and it wasn't said again for ten minutes.
- *With nobody there to take it, the host's part goes to the first to come, and when the host went is written down*: a
  match could wait for ever for a host who had gone, also after the room had slept.
- *A match sets no timer for a moment already past*: a rematch's host waiting alone past its two minutes set one again
  and again.

**Roads joining what they cross**

- *A long or free-hand road is never cut within 12 m of a crossing*: a cut there hid the crossing from both pieces, or
  left a stub too short to build and the whole road was refused. A free-hand joint moves onto the crossing instead.
- *A joint between two pieces of one road is no junction*: a road passes over a long highway there as anywhere else,
  and rails may cross a road at one. Rails and roads still never meet at a real junction.
- *Bridges and upgrades have the same 2 % slack on their steepest climb*: a boulevard, a highway or a railway bridge
  climbs at just its limit, and rounding refused it on flat banks.
- *Nothing joins a bridge or a viaduct up on its deck, only where it is back on the ground*: the piece on land
  dropped, and the junction had a step of up to 5 m.
- *Two roads between the same two junctions must stand clear of each other in the middle*, rails and ramps aside: a
  short road is all ends, and near its ends nothing was asked.
- *A railway crosses another at 25 degrees or less*, as it branches off one; any steeper and the player is told so.
- *All of these keep out of weekly challenges before week 56*.

**Buses, trams, trains and ferries**

- *A stop with no way back to the depot is left out, and the rest of the line runs*: one side street made one-way
  ended the whole town's buses. The cards say why.
- *A depot left with a single stop gives it to the next soonest depot that has any*: with one stop it runs nothing,
  and only took the stop off a line that ran. Depots with two stops or more keep what is theirs.
- *Buses and trams go round the block rather than back up a one-way street*; service vehicles still back up to a door
  behind them, as crews do.
- *Nothing calls at a stop, a station or a siding on a closed road or track until it is mended*, and the line runs
  without it.
- *People walk to a stop or a pier only along roads its own street is joined to*: within a straight line they walked
  over the sea.
- *A line of three piers or more never runs less often than a boat between its two nearest would*: a third pier is
  meant to help.
- *A stop slides along its road to stand clear of side streets, level crossings and roundabouts*, when it is placed
  and when the roads change.
- *A station stands level with its rails*: at the foot of a viaduct it is refused, with the reason.
- *What changes where lines go keeps out of weekly challenges before week 56*.

**Undo and redo**

- *A redo writes down afresh what it takes away and what it paid*: the first time's copy brought a finished stadium
  back at its groundworks, and could be turned into money.
- *Redo needs the money, undo doesn't*: doing a thing again is doing it; a mistake can be put right in a city in debt.
- *In a shared city, undo and redo look at the ground first and say so when a friend has built there since*, and leave
  a district alone that a friend has made or painted since.
- *A district isn't in the list of who built what*: its numbers are its own, and it took a road's place there.
- *A stroke that changes a thing and then takes it away is undone as if it had only taken it away*.
- *Zoning may be done again over a home that has grown on it since*: the lot has the zone it would get.

**Homes and shops**

- *The inspector's hours come from the rules the town empties and fills by, in one place that the advisors read too*:
  a promise that people are coming back is made only where they will be in time.
- *"The town will shrink without services" counts only homes that those services would save*: joined to the highway,
  and well enough otherwise.
- *While people are matched to work again (three game minutes in every 120), the page is shown the figures from
  before*: nobody lost a job. The town itself reckons as it did.
- *The advisor counts the fires engines are on their way to, and the rest as waiting*.

**Saves, the map editor and the menus**

- *Watching a battle or a run saves to the autosave, never over a save made by hand*, and "Back to my city" opens
  that.
- *The weekly challenge's own slot is never offered for a save by hand*; a city already there is moved to a slot of
  its own.
- *A finished challenge's score can be posted until its week is over*: from the goals, and from the challenge screen.
- *What an imported save says of itself is put right as it is kept, and again as it is listed*; one from a newer
  version isn't kept, and the words say to reload the page.
- *A timelapse shows the life the city has had*: frames from later than the city is now are left out, and replaced as
  it passes those months again.
- *The map editor keeps a draft within five seconds of the first change it lacks*, not five seconds after the last;
  undo, redo, the entries and the climate count as changes and as steps.

**The road tool**

- *The pen goes on as a road is sent, alone or with friends*, and the answer touches only what is its own; a road
  refused after it stood there says so in a toast and the pen goes back, unless the player has gone on.
- *A free-hand road let go past a street joins it, and what was drawn past it makes way*, at its start too.
- *The tool in hand hears where the mouse is whenever the map moves under it*: the click builds what the ghost shows.
- *A curve's bend snaps to the angles and the grid the line showed, never to roads near it*.
- *The pen is lifted when the road it stands on goes, whoever took it*.
- *Roads snap only to roads, and railways to railways*.

**Roads, looked at again**

- A road that joins the same street twice within 3 m joins it once: two junctions that close left a scrap of street
  between them. Not in weekly challenges before week 56.
- A free-hand loop that comes back to within snapping reach of its start closes on it, once it has been well away from
  it; Alt turns this off, as it does all snapping.
- A roundabout is a junction for a railway even where only one street runs through it, so track can't cross it.

**Shores and undo, looked at again**

- *The pump tool keeps to the mouse's side of the road in a weekly challenge from before week 56*: the sim keeps its
  old rule there (all of a pump on dry land), so turning it to the water only got it refused.
- *A river pump over the water is under a flood when the water is over its deck*, as a pier is; challenges before week
  56 keep the river bed's height.
- *A road let go in the water is still refused, but says to stop at the shore or go right across*: somebody a few
  metres past the shore did not want a bridge.
- *What a friend has put on the ground since an edit is known by newer ids and by a list of older ones* (brought back
  by an undo, widened, moved): newer ids alone missed what came back with its old number.
- *A seaport or naval yard keeps its rule (on land but for its quay) and its refusal gives the distance*, about as
  many metres back from the shore as the building is deep.
- *The fuzzer accepts an undo that differs only by who is out driving*, except after building or moving something,
  since vehicles now drive on by the new way.

**Market Town**

- *Its goal is 1,900 vehicles a day, not 2,000*: the back road alone, which isn't meant to be enough, won 3 tries in 20
  by luck, on `main` as on this branch (homes that burn down take their traffic with them). At 1,900 it won 1 in 40, and the
  back road with the ban still wins every time, in as many months and with the same stars.

**The rest of the streets**

- *A road split or put back whole is driven on along; one taken up for good turns vehicles back as ever*: the find was
  about splits, and the goldens' towns have a street bulldozed under their trucks.
- *One-way streets bind engines, patrol cars and ambulances, not pupils and people off to the park*: those walk.
- *A school with places left takes in children from up a one-way street after everyone else*: the map showed them
  covered, and nobody who had a place loses it.
- *The station that would be there soonest answers a call*: by today's traffic, the arrows and how far along its
  street it stands; the first one met on the way out had been sent, however far off.
- *Engines, patrol cars and ambulances go up a one-way street against the arrows only where there is no way round*:
  late is better than nobody at all. Garbage trucks still back up their own street.
- *A landfill's or plant's trucks fetch no more than it has room for*: a deal clearing a few tonnes a day had made a
  full landfill bottomless.
- *A garbage truck doesn't go where it can't come back from*: its load vanished and nothing said why; now the piles
  show it and the advisor says so.
- *Both halves of a split road are as busy as the whole was*: a street joined to a jam isn't a cure for it.
- *Cars keep off closed and one-way roads as a matter of drawing*: how people are matched to work is unchanged, so no
  challenge is affected.
- *All these sim changes keep out of weekly challenges before week 56*: through lifeForbids, or sim.asRecorded for the
  systems scenario.ts is built on. The commuters from a neighbour need no gate: a challenge has no neighbours.

**The streets, looked at again**

- *A home counts as reached by garbage trucks only where one can drive there and back*: with the landfill's street
  one-way towards it none could set out, and the advisor said they were working through it.
- *A landfill with less room than a pile worth fetching reads as full in the Region panel too*: a deal clears a unit
  or so an hour, and the panel said 'room for about 1 hour' day after day.

**Weather, disasters and visitors**

- *With the weather off, the land gets its water back*: it never rains there, so nothing could ever end a dry spell;
  dryness falls away in about two days, in old cities too.
- *Turning disasters or the weather off calls off a flash flood already warned of*: a player who turns them off is
  promised that no home is lost to them.
- *A heatwave needs a day no home is heating (14 °C), except where the climate sets its own floor*: Lakelands called
  one at 11 °C in March; challenges before week 56 keep their weather.
- *A spell too cool for a heatwave is fine weather under a nuclear winter as well*: otherwise it drew once more from
  the weather's dice there, and every later spell moved.
- *A heatwave too mild for cooling says the land is drying out*: in the mountains it adds no power or water use, so
  the notice and the tip no longer claim it does.
- *A duck that comes up where the last one still floats is that duck*: two in one spot were drawn as one with two
  heads and both drew visitors; the same goes for eggs.
- *Ducks swim 30 m clear of roads, rails and city buildings, up to 400 m farther on, and only then in the old spot*: a
  bridge often crosses the nearest water, and a duck under a bridge is still better than none.
- *The saucer takes only homes for houses*: the card tells of a family waving, and a corner shop has none.
- *A visit from the duck or the saucer is no emergency for a festival*: a festival called off is gone for the year,
  and everybody is out of doors looking anyway.
- *A city building needs dry land all over, looked at every 16 m, except piers, river banks and the quay half of a
  seaport*: nine points of an airport are 150 m apart and a river ran between them; challenges before week 56 keep the
  nine points.
- *A building at a corner faces the road whose kerb it touches, not the closest middle line*: the narrow side street's
  line can be nearer and still out of reach; challenges before week 56 keep the old rule.
- *Sand under a house still counts as beach for the homes around it*: it is somebody's garden; only roads, city
  buildings and raised ground take it away.

**Weather, looked at again**

- *A flash flood on a map without a dry riverbed keeps the desert's own height (4.6 to 5.8 m), and comes only where a
  home by the water stands lower*: as high as a river's worst flood, it put a whole flat town with a lake under water
  about twice in three years.
- *A festival chosen late is 'any minute now' only if the city's next look at its calendar would still open it*: that
  look comes once an hour, and the last minutes before the limit are past it.

**The brushes and placing**

- *By touch a brush has its press only once the finger has moved or come up*, and the map editor's, which works on the
  ground it is held over, also after a fifth of a second held still: a second finger before that makes it a pinch, and
  nothing is painted.
- *The map editor's highway and railway go down as the button or finger comes up*, not as it goes down: a pinch moved
  them.
- *A zone stroke zones every column of plots it covers down to its kerb, on each street it reaches* (`kerbLines`, in
  place of `kerbPoint`), except where another zone or a building is in front, or where it only just reaches the back
  of the next street's lots with a street nearer: the player meant those as they are.
- *Dezone takes the front row with it only where what is left in front is too shallow for that zone's smallest lot*:
  lots may be meant to be kept, only shallower, and a corner shop fits on one row.
- *In a shared city a drag's first second of commands goes at once, and the rest is gathered to five a second*
  (`DragPath`), half of what the room takes: the player's other orders never wait behind the paint. Alone nothing is
  gathered.
- *A placement's preview counts what building it would clear by building's own test*, the levelled ground laid for a
  moment and put back, as a road's upgrade is.
- *The terrain tool's limits stop it going further and never bring ground back to them*: the map editor builds to 290
  m. Challenges before week 56 keep the old rule (`lifeForbids`).
- *The second press of a double click places nothing*, whether or not the first one could.
- *A drag of the beach brush says why nothing was laid as it ends*, and only if all of it laid nothing.
- *Upright on a phone the Districts panel keeps to 30 % of the height while its brush is in hand*, and scrolls.

**Goals, diaries and the paper**

- *The month in hand goes in the save's head beside the diaries (`SaveMeta.life.paper`), not in the sim's state*: the
  paper is the page's own, so no save version moves; an older save has none, and its first paper is as it was.
- *Work taken back with Undo is looked for as the month closes, not told by an event*: an undo sends none and gives
  the same ids back, so what stands at the month's end is the truth.
- *A diary keeps which school somebody has started at (`Followed.started`)*: a home at the edge of a full school loses
  its places and gets them back all the time, and only the first is a first day.
- *Being laid off is told after four months' rest, not six*: somebody can lose a job again five months on, and the
  line about getting it back needs the one before it.
- *The Courier's new name is told only if no paper still on the stand was a Courier*: a town that drops under 5,000
  and grows back has not got a new paper.
- *A wet month is over half rain, and the paper's weather box has to agree*: four days in ten read as 'most of the
  month' beside 'Mostly clear'.
- *A paint on trial holds the timelapse's frame back, and the paper waits twenty seconds and then goes without a
  picture*: both are kept for good, and the town was never that colour. The pause menu's photo card still shows it, as
  it shows what is on the screen.
- *Green grid counts the solar tower as sun and leaves out plants being built; Skyline counts finished landmarks
  only*: the text promises wind and sun, and three landmarks built.
- *A promised hospital is judged by which hospitals stood there, not by how many were running*: repairs, a replacement
  and a road to nowhere all fooled the count. A promise in an older save still goes by its count.
- *A month with nobody living in the city, or nobody going to work, doesn't count towards a scenario's goal for clean
  air or a short commute*: nothing measured is not a thing done well.
- *Market Town's goal is measured on the ground Old Market covered when the scenario began (`ScenarioState.area`)*: a
  district can be dissolved, rubbed out or drawn again in a field. A game already in play goes by the district as
  before, but one with no road in it can't meet the goal.
- *A new district takes the colour that the fewest wear, the lowest on a tie*: the first twelve are as they were, and
  the thirteenth starts again.
- *Each of these rule changes (achievements, scenario goals, district colours, the hospital promise) keeps out of
  challenges before week 56 through `lifeForbids`*: their runs are replayed by the rule they were played to.

**The advisors and what is drawn** (finished in the main session: the helpers were cut off)

- *An advisor tells a player to build another station only where one would help*: with a budget cut too low to crew
  what stands, it names the budget; with every garbage site at its four extra trucks, it asks for a site.
- *What the recycling centres earn shows in the budget and the top bar, from the last day's sales*: it is booked as each
  truck unloads, so it was in the treasury and in no figure.
- *"In care" counts only the sick who have a bed.*
- *A car with a roundabout's island built over it is taken off the road*, as one whose road is rebuilt under it is: the
  nearest place on the ring is seven metres away.
- *A base's units go out in turn by the clock, a few to each place.*
- *A festival is where its park is now*, stalls and good cheer both, should the park be moved in the middle of it.

### The bug swarm, second round (from 25 December 2026)

- *Short of power, water or sewage with that budget cut, the advisor names the budget where paying in full would do, or
  where it is under half*: at nothing another plant gives nothing either; otherwise it still says to build.
- *Garbage trucks and ambulances: with under half of them crewed, the advisor names the budget before it offers more of
  them*: what is bought would stand at home too.
- *The advisors' titles and severities stay as they are, only their words change*: the balance mayor acts on them.
- *A press the browser takes over, or one taken back with the other button, is no first click*: as after a pinch, the
  next press on that spot is meant.
- *Only the depot about to have a stop is asked for a way back from it*: asking every depot nearly doubled the time to
  work out the lines of a big city with one-way streets, and gave the same lines.
- *A goal's train and tram riders are the last round's, by the depot they rode from*, not by the lines as they are now:
  the lines are as old as the last page that drew them, so two players' cities could count differently. Challenges
  before week 56 keep the old count.

**Online play and saves**

- In a shared city a preview answers for the player asking: the host's rules (whose work it is, the spending limit)
  are part of it, so the tools say no before a click and the page never shows what the room would turn down.
- The slot where a room in this browser keeps its own copy (`room<CODE>`) counts as the game's own, like the
  challenge's: the Save screen doesn't offer it, and a save by hand sent there gets a new slot. It still opens from
  Load.
- An address that goes back to an autosave names the city, not the slot (`back=auto-<city>`), and `openSave` finds
  where that city's autosave stands now. An old `back=auto` still works.
- City Life's part of a save's head is left out, and reported, if it can't be made: it never stops a save.
- A room waiting for the next part of its first city is kept awake for up to two minutes a part.

**War and regions**

- *A computer neighbour pays, or gives up land, only to end a war it is losing* (or to win back a quarter, or for its
  freedom): a ceasefire can follow another for as long as a war stands and each made it fonder of the city, so a war
  nobody fought paid millions. Asked for money it offers the ceasefire or the peace alone, or says why not.
- *The winter forecast and the advisors leave out a neighbour whose deals are stopped*: nobody knows when the fighting
  will end, and a warning too many is better than a dark winter.
- *A deal a friend signed to sell the city something is for no more than the city last said it needs*
  (`regionUpdateFor`): only the friend can end it, and one who was away for weeks went on being paid for power the
  city made itself. It comes back if the city runs short again.
- *Cities in a region still pay and earn by their own months*: a pause, a faster pace or a stay away changes how many
  months pass, never the monthly rate, which both sides count alike (M32's decision, looked at again).

**A seaside town, played by hand**

- *A pier goes on past the end of its street with the pointer on the end itself*: this side of the road is tried
  first, then its end, then the other side; in water too shallow for boats it stays at the end to say so, for "run a
  road down to the shore" was said of a road that did.
- *The end of a street is only offered where no city building stands*: with a pier there already, a pump pointed at
  beside the street jumped on to the pier.
- *A beach's huts and people are put down again when a building by the sand comes, moves or goes, and not when only
  its lights or people change*: nothing did so for buildings that came after the beach.
- *A ferry goes round works on a bank only where they reach water deep enough for boats, and passes 8 m off them, not
  12*: works beside a shore road change nothing, so towns that had a ferry before works could stand past a street's
  end keep their ways, and a few pumps on either bank don't close a river. Not kept out of challenges: no ferry runs
  in one before week 56.
- *A bridge is the end of a container ship's way, a pier or marina is not*: a ship fades out short of a bridge as it
  does of land; among swings with the same reach it takes the one clearer of piers and jetties, because refusing them
  outright made ships beside a marina appear at the quay and vanish.
- *Works on a bank never part ferry piers*: a boat goes round a river pump or an outflow, but where counting them
  would leave fewer piers joined than there would be without them, the ways are found without them, as before. A town
  with no other way over is worth more than a boat drawn clear of a pump.
- *A boat turns off before a pump on the other bank, and keeps 4 m off works even by its own pier*: other things in
  the water still give way to a pier's own boats close by.
- *A road a little too steep is refused with its slope to one decimal, rounded up*, only where both figures would read
  the same as whole per cents.

**The phone**

- *By touch the map goes by its own first finger, not by the browser's primary one*: with a thumb resting on the tools
  the browser calls that the primary pointer, and all the other hand did was lost.
- *A finger's press reaches the tram track tool, the terrain brush, and a tool with a question up only once it is
  known to be no pinch*: two fingers to look closer paid for track, or lost the question. One finger on the map still
  answers no.
- *A clean-up crew asks first by touch, and not by mouse*: a mouse has the ring and the price under it before it
  clicks.
- *The second tap of a double tap never answers Delete, however late the page gets to it*: the press's own time is
  asked, not the page's.
- *A title read with a finger held on its button swallows only that press's click*: until a moment after the finger
  lifts, and the next press starts afresh. It went by the time since the title came up, so a long read pressed the
  button.
- *A question makes way for a menu or a panel opened after it, once that has come to rest*: it already kept off one
  that was open first.
- *The builder frames the whole building again when the phone is turned, and at no other change of size*: Safari's
  bars and the tray's grip change the size too, and the view the player chose is theirs.
- *The builder's grip acts as the finger lifts, not at the click*: Chrome makes no click of a tap that comes while a
  throw would still be running. Its click is left to keys and screen readers.
- *Moving a building by touch says what to do in a notice*: a finger has no outline under it, and the sheet closing
  was all that happened.
- *The budget's, the City panel's and the war room's tabs are one component (`src/ui/TabRow.tsx`), a row that scrolls
  on a phone*: with the interface made bigger the last ones lay off the screen. Such a row needs `flex: none`: it can
  shrink once it scrolls, and lost half its height under a long list.
- *The tools' names under the phone's bar grow with the interface only as far as eight fit the width* (12 px at
  least): cut to 'Sel…' and 'Ro…' they said less than small ones.
- *The second tap of a double tap never answers a card's 'Replace it?' or 'Delete it for good?'*: on a phone held
  upright Overwrite's yes lies where Overwrite was, and a saved city written over can't be brought back.
- *By touch the clean-up tool doesn't look at a spot again after sending a crew there*: a finger has no hover to move
  on, and the refusal of a second crew read as the first one failing.

**The page and its worker**

- *A weekly challenge still being played may be shared with friends, but the pause menu says first that its score
  can't go on the board, and the worker drops its run as it is shared*: a run is one player's moves played back by
  everybody, and what friends do isn't in it. Refusing to share would have taken away playing the week's challenge
  together. A try that was over before it was shared keeps its run and can still be posted.
- *A challenge city's save always says which week's it is, with or without a run*: a save that didn't was taken for a
  city of the player's own, and each autosave moved the last one to a slot of its own.
- *A score made with friends doesn't count as this device's best for the week*: that figure is what offers "Post your
  score".
- *Whether disasters come by themselves is in the city's stats (`CityStats.randomDisasters`), not remembered by the
  page*: anyone in a shared city may switch it. It is only for show, and nothing in the sim's state, saves or protocol
  changed.
- *A panel's button or switch sends its command with `Game.order`, which says why when it is turned down*; `dispatch`
  is for callers that handle the answer themselves.
- *A stop or slow-down the game makes by itself (`Game.slowTo`) is asked of the room only by players who may change
  the speed.*
- *"Choose Quit again to leave without saving" holds for the next press only*: playing on, or any save that goes in,
  ends it.
- *The weekly challenge's own slot takes only a try begun on this page, or the city that is there already* (`isTheTry`
  in `src/client/autosave.ts`): a friend's town played on after leaving their room, last week's opened from a save, or
  an earlier save of a try that is further on, goes with the ordinary autosaves, where no city is written over by
  another. A new try still takes the last one's place, as ever.
- *Play with friends, on the main menu, never picks the week's challenge while it is still being played*
  (`latestToShare`): shared from there its score was lost unasked. The pause menu still shares it, and asks first. A
  try that is over may be picked: its run is kept.
- *A city that starts to wait after its page has gone away is saved then*, as it is when the page goes.

**Roads, drawn by hand**

- *Between two roads that slant, the kerbs run on along both to where they meet, and turn there with a radius of 4 m*:
  straight from road end to road end the junction lay over the lots the sim gives out, which keep only to the roads'
  own strips.
- *A square crossroads, and the point between two roads of a kind that meet sharply, keep the cut corner they had*:
  there the pavements' backs meet at the roads' ends already, and a rounder kerb would come under the cars that turn
  there.
- *Each half of a corner is paved like the road it is on*: at a level crossing or a dirt road, the first road round
  used to decide for both.
- *A road that only runs on at its other end needs room for one crossing, not two*: free-hand roads come in pieces of
  about 50 m.
- *Where a short road's kerbs end is one sum, asked by the drawing and by the people walking* (`stopsAt`, `standBack`
  in src/render/roadShape.ts): between two slanting junctions close together the kerbs end past the road's middle, and
  people used to turn at the middle, in the carriageway.

**The builder's pieces**

- *A copy in the maker stands on something or isn't made*: a chimney's copy looks for roof first and then for what is
  under it there, a door's never goes upstairs, and a roof on its walls isn't copied alone ("Copy the walls: their
  roof comes along").
- *Undo of a plot undoes what the building is for*: the plot and the target are one choice for the player, so the last
  target of that size comes back, and a building kept with a target of another size is put right as it is opened.
- *A size that can't be brought back on to the plot is refused, not trimmed*: the kit's odd sizes (how far out a ring
  of flowers goes) aren't among those that shrink with the piece, and a press that does nothing but say why is plainer
  than one that takes the piece over the street.
- *On a smaller plot each piece shrinks at its own turn, never before the wall it is on*: pushed in early, windows and
  storeys lost their wall and hung in the air.
- *What comes in one size and is longer than the plot is left behind, hung pieces too*: the building can then be sent,
  placed and opened again as it is seen.
- *Walls stop short of the plot's edge for what hangs on them*: brought to a smaller plot, a house gives up at most a
  quarter of its room so that its awning, canopy or porch stays in front of the wall; at the very edge it was inside
  it.
- *+ on Width or Depth stops when the awning has no more room, not when the wall has none*: the press says 'That is as
  big as this plot takes' and nothing changes, plainer than an awning that sinks into its wall.

**Panels and keys**

- *A key pressed with Cmd or Ctrl is the browser's, except undo and redo*: a Mac sends no keyup for a letter let go
  while Cmd is down, so the camera would go on moving; pressing Cmd lets go of every held camera key.
- *A held key is one press for shortcuts, tools, Escape and photo mode*: a key repeats many times a second and panels
  flapped; undo and redo still repeat, as they do everywhere else.
- *Undo and redo go by the letter (`e.key`), the other shortcuts by the place on the keyboard (`e.code`)*: a German
  keyboard has Z and Y the other way round.
- *The inspector's card closes at once when Bulldoze is confirmed, and a refusal comes as a message*: the card would
  otherwise wait on the sim, or on the room in a friend's city.
- *The Budget's header shows the top bar's own figure, not the sum of its rounded lines*: two totals a dollar apart
  look like a mistake, so its lines may add up to a dollar or two more or less than the header.
- *Escape in a name field puts the old name back and leaves the field; the next Escape closes the panel*: leaving a
  field keeps what is in it, so what is in it has to be right first.
- *The demand card goes away at Escape or a second press even with the mouse on the bars*: it comes back when the
  mouse comes back to them.
- *The outcome of a blackout has a notice key of its own*: a notice with the same key is quiet for twenty seconds, and
  an hour of charging is six.
- *In photo mode only its own keys (Esc, K, H, Space, Enter) count once when held*: a held Tab must go on from button
  to button.
- *The builder's undo, redo and copy go by the letter on the key, as the city's do* (`letterKey`): two rules for one
  shortcut had Ctrl+Z redoing on a German keyboard.
- *What a panel's button is refused is said by `Game.order`, the inspector's Bulldoze included (`clearAway`)*: in a
  shared city the picture may have said it already, and one message is enough.

**What is drawn**

- *Only cars end their trip where the road ahead has gone; a truck, engine or ambulance at its work stays until the
  sim says it is done*: it stands at the very end of its way, and read as a car with nowhere left to go.
- *A unit given another turn at its base shrinks away and grows where it is now*, as one going into a battle does: a
  unit joining or leaving a full base changes whose turn it is.
- *A plane or ship on its way as its port closes finishes its round, and the next comes at the start of one*; a port
  seen for the first time, or after a leap of the clock, has them out at once, and a seaport's first ship is there
  with its first loads.
- *Planes climb and come in up to 110 m higher where a hill is in the way*, all of it reached 220 m past the fence:
  steeper than a real one, better than through the rock.
- *A landmark of 8 or 16 m in the game's own look is the plaza made smaller, without benches at 8 m.*
- *A building site with no room on its lot for gravel or steel does without them.*

**The tutorial, photos and playing offline**

- *The first-city tutorial waits wherever the city isn't the player's own to learn in*: a lesson's town, a visit, a
  scenario, a challenge and a match already hold what its steps ask for, so it was played through unseen; Settings and
  the pause menu don't offer it there, and the tips it held back come.
- *A card that holds time gives it back to the open menu, not to the city*: a card passed in the menu used to set the
  city running under the word Paused.
- *Lessons and scenarios kept for offline play carry a fingerprint of what is in them*: an update fetches again only
  those the player had opened and that changed, so nobody plays an old town in a new version or downloads what they
  never opened.
- *Photo mode hides the other players' cursors, names and outlines*: they are not part of the city, and a photo is of
  the city.
- *Tutorial and lesson cards wait while photo mode is open*: they can't be seen there, and one that stops time or
  moves the camera spoils the shot.
- *The owner area always comes from the network*: it isn't kept offline, and the offline copy answered for it with the
  game.
- *The first-city tutorial waits in a friend's room too, by whose city it is and not by who is host now*: a friend's
  town is as far on as they built it, and a guest who becomes host would have had it played through; whoever opened
  their own city to friends keeps the tutorial.
- *Photo mode leaves out 'Keep the city running' in a shared city*: a room's city runs at the room's speed, so the
  switch did nothing.

**The builder on screen**

- *One of the player's own buildings that has stood in a city stays on the device when it is changed or deleted, off
  the builder's shelf and marked "(an earlier one)", and counts among the friends' models that make room when there
  are too many*: undo, a save or a shared city may still ask for it, and it is not a friend's to be hidden.
- *The builder reads the shelf again when a building is opened and when its page comes back into sight; the newer copy
  wins and the builder says so*: work done in another tab was written over without a word.
- *A building's picture is always taken by day*: a card on a shelf of daylight pictures should show its colours,
  whatever the view was set to.
- *The builder's view judges whether the top is in sight from where it is going, not from where it is*: floors put on
  quickly grew out of view while it was still moving.
- *My buildings and the Workshop go by what is on the player's list, not by what is on the device*: one deleted may
  still be kept for a city it stood in.
- *In the builder the second press of a double click does nothing to what the first one brought on show (the pieces
  that come up where Keep it was, a panel just opened); the ways back are left out*: two quick steps back lose
  nothing, and the shelf under the way back from a panel is often what is wanted next.

**A phone too busy to keep up** (found by the browser round on a slow machine)

- *Whether a finger tapped or held goes by the events' own times, not by when the page got to them*: after half a second's
  freeze a quick tap showed a button's title and pressed nothing.
- *The second click of a double click on a tool, a choice or a panel's button does nothing for six seconds, not one and a
  half*, when the page is that late in hearing of it: a building taken up was put straight down again, and the budget
  opened and went. (A panel the first click put away may still come back after one and a half: panels are also opened by
  the game itself, and that must not be held up.)
- *What was tapped comes out from under its card however late the card is*: the card waits for the city's answer, and the
  view was asked to move once, a frame after the tap. In a big city the answer came later and the building stayed hidden.
- *A building held with a finger comes out from under its card when the finger lifts*: the card comes up while the finger
  is still there, the view mustn't move under it, and it was never asked again, so the building stayed hidden. Not after a
  pinch, which has put the view where the player wants it.
- *A tutorial card that has just folded by itself doesn't open at a tap for 0.8 s*, as long as one that has just come lets
  a finger through: the tap was for Hide.

## Step Inside (going down into the city, December 2026)

All of it, with the reasons, is in the plans: `docs/plans/step-inside.md`, `street-jobs.md`, `street-mates.md`, `street-looks.md`,
`street-sounds.md`, `inside.md`, `inside-rooms.md`, `mates-inside.md`, `zoo.md`, `theme-park.md`, `first-steps.md`, `street-hunt.md`,
`light-feet.md`, and what joining them settled in `join-inside.md`. The ones that bind later work:

**In the street**

- *Nothing down there is a command*: walking, driving, jobs, coins and friends are the page's own, and the city never hears of
  them. So nothing in the street can put two friends' cities out of step, and a job goes on in a paused city.
- *With Go held and nobody steering, a car keeps to its lane, behind whoever is in front, and finds its own way out*: a child who
  only holds one button gets a tour of the town. The stick has the last word at once.
- *In a queue it waits nine seconds, then goes round* (fourteen before): longer than that reads as broken.
- *Nobody is ever hurt*: traffic brakes for walkers, trains are hopped away from, the robber is tagged and says sorry, flames
  have faces.
- *Coins, not dollars*, for jobs: nobody takes pocket money for the city's.
- *A street and what goes over it are two floors*: whoever drives, walks or calls a car looks for a road at their own height.
- *Whoever something is built over is set down beside it, and told*: a ride, a stall, a hedge, a zoo pen, a house.
- *It can be switched off for a city, when it is founded* (the owner's idea: "Step inside" on the New city screen, on unless it is
  tapped; `GameOptions.walk`, there only when it is false, so saves stay at 35 and every older city lets people down). Off means
  all of being a person: the street, the rooms and the rides. The zoo and the theme park are still built, and seen from above.
  In a shared city it is the city's, so it goes for everybody in it. It isn't remembered for the next city, as rival neighbours
  aren't, and can't be changed afterwards. Whatever new part takes a player down asks `Game.walks` (`canGoDown` does).

**Getting it out**

- *Nothing goes out before every test has passed*: the relay used to go out beside the tests, and when one of them failed on GitHub's
  slow computer the live game was left without shared online cities until the release was run again.

**Behind the doors**

- *A doll's house, seen from outside, and not a first-person room*: all of it and everybody in it are on a phone at once.
- *A room is data, read as a stranger's* (`readRoom`), and a file of its own, fetched as somebody comes up to its door.
- *Opening any building uses the people the city says live or work there*; a friend's page finds the same ones.

**With friends**

- *Friends walk through each other, and make room*: one who could block another could spoil the game.
- *The room referees races and hide and seek; a room's toys have no referee*, only a count that every page settles alike: a
  journey there and back would be felt at each tap.
- *Riding together has no driver*: everybody says when they are ready, and each page works out the same moment to leave, so
  nobody's bad line can hold a train.
- *What is timed together goes by the room's clock*, never by the city's ticks, which stop with a pause.
- *Nothing a player types is shown*: looks are numbers, names of stars, coasters and parks come from lists.
- *Doing something again is held to the host's rules as they are by then; taking it back never is.* What a treaty costs at once
  counts against the spending limit, for whoever proposes it and whoever signs.
- *Protocol 13*: the room passes on places in the street, rooms, toys, seats on a train and the room's time.

**The zoo and the theme park**

- *One of each to a city, with one gate*: one crowd and one price are easier to understand than three.
- *A zoo's pieces are buildings, a park's rides are not*: pens then get price, undo and a friend's checks for nothing, while a park
  of forty things on a 4 m grid would have cost the city a building each. A park is a layer of its own beside the city.
- *A coaster is a line drawn with a finger, kept as a ring of corners*, not as pieces: it always meets itself, and what is wrong
  with it is one thing that can be said in words.
- *Neither is in scenarios, weekly challenges or their replays*: those were made without them, and no recorded score moves.
- *Nothing sad happens in a zoo, and no ride is scary.*

**What it may cost**

- *The first download stays about what it was before the update* (1,606 KB, 23 more): whole features are late parts, and a build stops where one of them
  comes back into it (`scripts/vite-late.ts`, `tests/firstDownload.test.ts`).
- *A rule of the city is never fetched late, but for the sums that only drawing needs*: two players' cities could disagree about it.
- *Saves stay at version 35*: whatever is new in one is absent until it is used.

## After Step Inside (three hunts for faults, December 2026)

- *A press the city refuses always says why*, whatever it was pressed on: a tick or a slider that only jumps back looks broken
  (`Game.order`; `tests/refusals.test.ts` reads the whole interface for a press that keeps quiet).
- *On a phone a card's name and × never scroll away*, and nothing there names a key.
- *A building changed in two tabs is kept twice* rather than one of them being lost (`src/client/works.ts`).
- *Undo in the builder has no empty steps*: pressing the colour a piece has already is no step.
- *A flood puts fires out, and nothing catches fire under it; nobody lies on a flooded beach.*
- *An engine never vanishes at the door it was called to*: at the end of one-way streets it backs out, and it goes round a road that
  closed after it set out.
- *A port that closes takes in what is on its way, and sends out nothing new.*
- *Disasters switched off call off a duck or a saucer that comes by itself*, not one the mayor sent for.
- *All of these that are rules of the city keep out of weekly challenges before week 56* (`lifeForbids`, `asRecorded`).
- *The way down into the street saves the city first*: a phone may close the page down there, and nothing built should go with it.
- *Of two ways to the teacups' shape the release's stays* (both teams had one; the same walls on all fourteen rides, the same time).
- *A test of a thing that rights itself stops it from inside the page*: the wedged bus's thumb lets go as "Lift me out" is drawn.
- *The three hunts and the swarm's second round had each mended some of the same faults; one mend of each stays, with both sides'
  tests.* The swarm's: a refusal is said by `Game.order` (once, in one place) and a building's card goes at the press; planes rise
  over a hill with their noses (never through one, where ours cut a steep one's top), and ships keep clear of piers and bridges;
  one's own building stays one's own because it *stood* in a city (`StoredModel.stood`, still known after a reload); a step that
  changes nothing is left out by the history itself; a held + counts by itself; panels' tabs scroll in one row. The hunts': a
  building open in two tabs is kept twice and none of it lost; an undone plot brings back what it was for; ferries lie in port
  while a pier is under water; a phone's card keeps its name and × in sight, and names no key.
- *Every ride is drawn in a ride's gears* (`src/seat/gears.ts`), the wheel and the tower as the coasters: whoever sits in one looks
  about, and a phone that falls to thirty frames for one busy moment would stay there for a whole round.
- *On a ride the keys are the ride's*, from the map as from the street: Escape opened the pause menu under it, unseen.

## Rides, rooms and the first hour (the update after that, December 2026)

- *A theme park opens at 1,000 residents, the tutorial's last step*: whoever gets that far has a treat to build and to ride in. It can't
  ruin a town of that size by its keep, and it asks first where its price would (docs/plans/first-hour-2.md).
- *A city's first gate costs $5,000 and its first helter-skelter nothing, the travelling fair's present*: with the ride alone for
  nothing a small town still waited months for the gate; for nothing at all it would be no decision (docs/plans/first-ride.md).
- *Whoever was shown "Free" never pays*: the wish says so (`placeRide.gift`), and is refused if a friend was quicker.
- *Whoever goes down second comes out beside a friend on foot*, within 400 m of what they look at: further off they mean to go there.
- *But not beside one who is in a race or hides*: they would have somebody in the way, or be given away by whoever dropped down
  next to them. Found or home, they are company again.
- *"Step inside" can be switched in a running city, in its own Settings, and is the host's alone in a shared one.* Whoever is down
  there comes up the way they would by themselves and is told why: out of a room, off a ride, out of the haunted house.
- *A card never offers what this city hasn't got*: with "Step inside" off, the tutorial's last card speaks of the park and not of a ride.
- *The inside of a ride may be a scene of its own* (`GameRenderer.stage`): bigger inside than out, and cheaper than the city round it.
- *A friend who comes late to a ride floats into the seat*, and never appears out of thin air.
- *Shaders asked for ahead never throw where the graphics have been taken away* (`GameRenderer`'s `compile`): only a picture may wait
  for them to come back, and a city always opens.
- *What is in hand in a room is what somebody faces, not what is nearest*: one toy in seven was never offered before.
- *A build stops when a worker's late file asks for the worker's first file again*: Safari runs that one twice, and it can't be seen in
  Chromium.

## Lights at night for what flies and sails (after that, December 2026)

- *Every lamp in the city is in one draw* (`VehicleLights`): a plane's, a ship's and a runway's go into the list the cars' are in, each
  with a size and a place on its model (`src/render/navLights.ts`). What they light of the water and of the runway is one draw more
  (`src/render/glowPools.ts`), two triangles each, 64 of them at the most on a phone.
- *Red to the left, green to the right, whichever way it goes*: a ferry has two bows, so its lamps turn round with it. The forces'
  aircraft and boats wear theirs at the ends of their own shape, so a new model has them in the right places by itself.
- *A light that winks asks `Calm.wink`*: once in 1.3 seconds; with flashes softened it swells and ebbs and is never out, and with less
  motion it just shines.
- *Lamps say what a thing is doing*: a plane stands dark at its gate but for its windows, has its landing lights on to land, to taxi (dimmer)
  and to take off, and puts them out once it is up; a ship at the quay keeps only its deck lit.
- *A runway goes dark with the city* (put out by its mayor, or by a friend's tower), and a plane's own lights don't.
- *The light a plane throws ahead stays on the airport*: past its fence the ground is another, and the light hung in the air over it.
- *From far off these lamps keep the size they have on a phone's screen*: a plane is alone up there, where a street has a hundred cars.
- *Trains had theirs already* (white ahead, red behind, lit windows); only the goods engine's cab was dark.
- *Nothing of it is the city's*: no rule, no save, no message between players has changed.

Before and after: `docs/screenshots/night-lights.jpg` (`scripts/dev/nightlights.mjs`, and `unitshot.mjs` with `NIGHT=1`).

## The dodgems, driven (December 2026)

- *Nobody's page decides a bump, and nobody is asked who was right*: every page reckons all nine cars by one rule from the only thing
  that is anybody's own, which way each thumb pushed in each tenth of a second. A car that its own page moves would have hit on one
  page and missed on the other.
- *A car flies at once, and a hat three tenths later*: the first has to feel good, the second has to be true, and it is in the air for
  that long anyway.
- *The score is the pile on their heads.* No table, no number over a car: the leader can be seen from across the floor, and is chased.
- *Nose to nose swaps the piles*, so nobody is out of it before the bell, and whoever has nine is afraid of whoever has one.
- *Everybody's own hat is at the foot of their pile*, the last to go: losing it is worth a word ("Sam has YOUR hat!"), a park's hat isn't.
- *A hen picks the winner*, because a tall pile looks like a nest. Of two that are as tall a player's goes before a guest's (nobody
  minds losing to more hats, but to a guest with as many they do), and among players whoever got there first. She drives too, badly, and
  can't pick herself. "So close!" is said of one hat too few, never of as many.
- *One sees oneself on this ride*, the only one seen from outside: half the joke is on one's own head.
- *"Steady" looks from the back of the ride*: over the way in there is a sign as high as a house.
- *No guest drives in a colour that could be taken for a player's*, a broad ring lies on the floor round one's own car, and an arrow is over
  it as they set off and after a swap: one knows oneself by one's hats, and those have just gone.
- *At the end the view goes round to the winner's face, not straight there*: whoever won themselves was looked at from right above on the way.
- *A coaster over another ride leaves its legs out there* instead of the ride being refused: parks that have one like that already are
  mended by it, and nothing in the sim changes.
- *The view is near rather than wide* (3.7 m behind, 54 degrees): from further off, half the time some guest's car was larger than one's own.
- *Friends' names are over their hats here*, though on the other rides whoever sits beside one has none: here one looks for them.
- *A whole round is said in three words* and not with a higher limit for one: a word that is lost is a third of it.
- *The guests drive a fifth slower and mostly in each other's way*: with quicker ones a player lost a hat every four seconds and never
  knew to whom.
- *A round is longer than on any other ride* (88 seconds): it is a game, and the first half minute goes into finding out how it steers.
- *Protocol 16*: a page of before knows nothing of how somebody drives and would have another round.

## Something under the hill (December 2026)

- *A dig is paid for in five bites of $5,000 to $20,000, a month apart*: a town of 2,000 that never stops growing can't save up, but it can
  always spare a little, and each bite shows a bit more (docs/plans/the-dig.md).
- *The flag is no part of the city*: it is worked out when a page asks where it stands, on ground nobody has zoned or built on. Build there, and
  it stands somewhere else. So a city that never digs is the same city to the bit.
- *Everybody gets a flag in the end*: with no free land by a road it stands on an empty lot somebody has zoned (the zone gives way when the hole is
  dug, as under any building), and with every lot built on, in the fields behind the houses, with a path. Nothing is ever pulled down for it.
- *Only something under the hill may lie 122 m from its road* (`findAccess`): the hall that ends there wants visitors, and a path is enough for them.
- *The pit is cut out of the lawn, not pressed into it*: the land is known every eight metres, and a hole of that would be a bowl.
- *A piece brushed free is a command like any other*, so friends see it, a save keeps it, and no new message goes through the street.
- *The diggers begin with the last piece and whoever comes down to help with the first*, so that nobody stands in anybody's way.
- *A gnome moves only while neither the player nor a friend has him in sight*, and on each page for itself: two friends can hold them all, and
  nothing of it needs to be sent.
- *Nobody buys a hole*: filling one in pays nothing, and says so before it does it.
- *The flag grows with the distance*: at its own size it was a red dot from as high as one plays.
- *Whoever goes down is set down along the front rank, not with their back to the wall*: the pit's edge filled a third of a phone held upright.
- *A phone draws forty gnomes in 2,000 triangles from the map* (3,600 with the earth on them), and only the two nearest with every button when
  somebody stands among them.
- *Each find has a movement of its own for a thumb*: the gnomes are rubbed, the digger is knocked at, the 8:14 is wound up. Four times the same
  rubbing would have been one find with four pictures.
- *What a find is lives in its own files* (docs/plans/the-dig.md has the list), so that two can be made at once and a sixth later.
- *The digger works to music and the snail doesn't*: whoever plays on its ribs sees at once that something came of it.
- *Held sideways the ribs go up through the left half of the picture and the band has the right one*: from the side, as it was first, all eight
  lay across the picture and nobody saw who worked to them.
- *The 8:14 has a shorter pit than the others, a crowd with tomatoes and then a queue*: from the map a tram is a thin thing in a big square.
- *The driver's sandwich is never finished, and the tram's bell only says that it has stopped*: nothing down there can be used up, so whoever comes
  later finds what the first one found.
- *What friends do down there goes over the street's own small numbers* (which rib, which end), checked and capped, so `STREET_PROTOCOL` stays 13; a
  page that doesn't know them hears nothing.
- *The lamps of a pit are one more mesh with their light on it, not lights of three.js's*: those would have every material in the city made again.
- *Diggers step out of the picture of whoever is bent over a piece*: on a phone held upright one of them filled a third of it.
- *The ship is hauled, not dug*: a rope to pull on hand over hand, because a rub, a knock and a winch were taken, and because it is the one thing one
  would do to a ship. It slips back a little, never past where a lump of earth has come off, so nobody loses what they have done.
- *A sock flies at whoever is nearest to the cannon*, and nobody aims: every page works out the same head from the same places, so all a friend's page
  has to hear is that somebody fired.
- *A room may lean* (`Toy.roll`): the picture is turned, not the room, so nobody falls over and a finger still finds what it points at. With less
  motion asked for it stays level, and only what is loose slides.
- *What slides takes its time* (`Turn.slow`): everything else in a room opens in a blink, which is right for a drawer and wrong for a barrel.
- *`ShutIn` counts its steps from where it begins*: counted from the city's corner, a step lay on the edge between two squares as often as not, and
  somebody in an open pit was told that something new stands there, and set down outside.
- *The first hole of the ship has her pole in it, sprung up out of the ground with its flag*: a short pole in a hole said nothing from the map.
- *A room is set out so that a phone held upright has nearly all of it in sight of the door* (`tests/inside/upright.ts` asks a room): two or three toys
  by the side walls may want a step, none may be out of reach altogether.
- *The teapot is held shut and let go*: a rub, a knock, a winch and a rope were taken, and a kettle that is about to whistle is something everybody has
  waited for. There is no wrong moment: too soon costs a second, too late goes off by itself.
- *The town on the pot is the player's own* (`FindShow.look`): asked for once, as the pot is made, from the page's own copy of the city, so nothing is
  sent or saved, and a friend sees the same as they have the same city.
- *Two ropes six steps apart hold for four seconds*: enough for two who shout, and for one who runs. A thing for two that one can't do at all is
  a thing most players never see.
- *Whoever has the lid off is lifted to its rim for four seconds* (`Peek`): from beside a pot three floors high one would hear of moles and never see one. A
  finger ends it, and a friend who only stands there keeps their own view.
- *The town goes all the way round the pot, high and low by turns*: each on the side it stands on was truer, but a dig lies at the edge of a town and had
  trees on three sides of its pot, and in a city of towers the biggest of each side made a blue fence.
- *Whoever sits in the cup is tea, and the cup is the way to be in it*: no rule, no seat and no message; the biscuit is a ramp, and the tea has a floor.
- *A noise is measured before it is kept* (`peak` and loudness beside the street's own): the pot's moo, toot and slurp were louder than a bus's horn, and
  its hiss couldn't be heard on a phone.
- *The next hole can be ordered from the bottom of the last one, but the hall only from the card*: before a roof goes over it one should have walked round all of it.
- *A tap a little beside the dig's flag is the flag's only on bare ground*: a flag may be anywhere, so it mustn't take its neighbours' taps with it.
- *Of two friends in the dig the one who came into the room later begins with the last piece*, as the plan had it ("each takes another piece") and the game hadn't. Not at the ship's rope and
  the teapot's steam, where a second pair of hands at the same one is the point. A friend before the lens is drawn a step aside, as the diggers are.

## The mayor's house (December 2026)
- *It is given, and only what is done to it costs money*: a house one had to save up for would be one more building. *One a city*, so that a shared city has one door to ring at.
- *It pays nothing and costs nothing to keep*: a home that was worth it for the balance would be a business.
- *"Have it put straight" never ends* and costs twice as much each time: it is the joke of the house, and where money goes once everything else is bought.
- *It leans by pushing the picture over, not the model*: four models do for every way it can stand, and nobody downloads a fifth.
- *A thing can't be put down wrong*: under the thumb lies the nearest place it fits. *Near a wall it turns its back to it*, which is what one wants nine times in ten.
- *Whatever was touched last is still in hand*, so a drag on the bare floor moves it: held in two hands, a phone's far side is out of a thumb's reach.
- *The tray is a column at the side held sideways, and a strip at the foot held upright*: at the foot it took a third of a sideways phone.
- *The shelf is worked out, not kept*: it needs no state, friends see the same one, and a city that is years old finds it full.
- *A guest book without a word in it*: a friend who rings brings a duck in their own colour. Nothing anybody wrote is ever shown.
- *Its card opens as soon as it stands*, for there is one, and what comes next is going in.
- *The bell's card lies over an open panel*: somebody at the door is only there for twenty seconds.
- *Nobody's own model can stand in for it*: the slide begins at its window.
- *What is on stays on when the room is furnished*, and whoever sits is moved with the chair: a room that is made anew takes over what was going on in the old one.
- *A tap puts things too*: some thumbs would sooner point than pull. With something in hand, only what is really under the finger is picked up instead.
- *The tray's pictures come along on one sheet* (52 KB, with the tray): drawn on the spot they cost ten frames.
- *A call or a second finger undoes what is in the air*, never does it: nobody pays for something they were still carrying.
- *A sale can be had back while one arranges, for what it fetched*: nothing is lost for good by a slip of the thumb. The house remembers its last eight sales, so every friend's city agrees.
- *The present comes before the dig's flag, and the flag a month after it*: both begin at 2,000 residents. A present is free and answered in a moment; a dig costs $5,000 and goes on for months.
- *`slideDown` is a command that changes nothing*: it is how friends who look from the map get to see who comes down.
- *The High Street is told of last, a month after the flag*: an old city that opens with all three waiting would have three things said at once, and read none.
- *A bench of the High Street stands aside from the mayor's gate*: whoever hears the bell and goes down comes out right there, and stood in it.

## The High Street (docs/plans/high-street.md)

- *Engines and dustcarts drive into a closed street*: kept out, there would be houses that nobody comes to. They go as fast as ever: at a walk,
  as first built, whoever lived there was as good as further from the fire station and the clinic, and was gloomier for it in 23 small towns.
- *Closed only as long as there is a way round, and worked out afresh with every road*: a rule against each thing that could take the way round
  away would have had to forbid a flood. So nobody can be trapped, and there is nothing to mend.
- *The street says no before it is paid for when the way round would jam or is a long one*: in Town20k some streets made the way to work three
  times as long. The "no" names the road to widen, because that is what a mayor can do about it.
- *A car is left at the nearest corner one can also drive home from*, not the nearest: with an arrow behind it, one could get there and never leave.
- *What a street would do is worked out from the roads as they are, never from the page's kept costs*: a friend whose page has looked at the traffic
  map and one whose hasn't would otherwise come to two answers.
- *The step is one number for the whole town, and undone only while nothing came after it*: a friend who has paid for the market can't have the
  street opened to cars from under it, and two who press at once pay once.
- *Stops, trams and stations aren't moved for the player*: it would move the houses' way to work without a word.
- *One a town, from 3,000 residents, with three shops*: with four, one more of fifteen saved towns had no street for it.
- *Given back, a quarter comes back*, as with whatever is bulldozed.
- *A town without one saves, hashes and plays to the bit as before* (the peace, war and challenge goldens haven't moved).
- *A street that is refused lights up three that wouldn't be*: a plain no is a riddle in a town where 39 pieces of 88 get one. The road that
  would jam is lit up too, since that is what to widen.
- *What is in the clock goes by the street's name, not by dice*: a street made wider keeps its goose, and a friend's street has something else.
- *Fairs and match stalls keep off the High Street*, though the plan had them move in: its own stalls stand there, and two rows of stalls in one place
  are none.
- *No street lamps, no benches of the city's there*: it brings its own, and they stood in one another.
- *All one does there is on the one button there is*: one sits, serves or plays until one walks off. Nothing has a menu, nothing can be lost, nothing is
  paid for or paid out. If serving paid, somebody would stand behind the counter for it.
- *At a stall for two, one hears and can only point*: with words alone it would be a game for friends on a call.
- *Which customers come is worked out on both pages, and only what is handed over is sent*: no new message, no new protocol, and a page can't make the other's say
  anything.
- *A friend's drum sounds on the next beat*: word of it takes a tenth of a second or two, and on the beat late is wrong and a beat later is right.
- *Whoever sits in the fountain is put out as the siren comes*, before it goes down: nobody is ever under the street.
- *The bulldozer asks before a piece of the High Street goes, by mouse as well*: five steps of it were paid for, and a click is quick.
- *The townsfolk leave every third table free*: the nearest chairs are the first to be taken, and then there was never one for two friends.
- *Each kind of people has its share of the phone's 54*: a long market had them all behind its stalls, and nobody sat, listened or strolled.
- *Cars are off a street the moment it is paved*, also in a city that is paused: they stood about among the tables until somebody pressed play.
- *One sits in the fountain with one's back to the rim*, feet to the fish: the other way round one's legs went through the stone.
- *One crowd in the street, not one each for passers-by, zoo, park and High Street*: the nearest six have a round body and a face, on a phone, whoever sent them, and
  all the others the same body made plainer. By number and not by distance alone, because round a dog with an accordion everybody is near.
- *The plainer body has the round one's outline and square eyes*, not a box's: the change from one to the other at 9 m should be hard to see, and a face without eyes isn't funny.
- *Seven would be one too many*: whoever is one of the six stays one until two others are nearer, so two people who overtake each other don't flicker.
- *Whoever meets an engine steps away from it*, not to the nearer kerb: at the kerb of a wide street is the engine's own lane, and that is where they went.
- *Nobody turns round on the High Street*: engines and dustcarts drive on to the next corner. Eight metres of engine across a street of tables hit a stall and up to three people. The way
  home gets a little longer.
- *A dead end can be the High Street, and keeps its last 15 m empty for an engine to turn in*, not refused: refusing was simpler and took the only street that nearly would do from
  most small towns.
- *Of two friends on one place the one who came into the room later moves over*, by itself: both pages know who that is without a word between them, and a question would be longer than the matter.
- *Who is near is asked of the camera, and only of those in the picture*: with the player's back to a crowd the plain ones stood right before the lens.
- *An awning over the camera fades*, the camera doesn't duck: it would bob at every stall one walks past.
- *Its noises are as loud as the street's others, as measured*, but for the clock: it is one's own, and strikes once a day.
- *What lies on a stall is what its buttons sell, in their order*: one looks down and has what the customer means under one's thumb.
- *It shines a little by itself*: an awning's shade is honest and hides everything one is there for.
- *Behind a counter the friends' number goes*: it lay over what the customer says, and the friend stands beside one.
- *The street's name keeps out of its middle on the map*: there is the fountain.
- *What a town gains follows from the step and the roads, and is saved nowhere*: nothing to migrate, nothing two pages could disagree about. While the cars
  are back it is worth what flags are worth, or the way round would be nobody's business.

## The update trap (28 December 2026)
- *The file that lists the late parts changes its name with every build* (`builtFrom` in `scripts/vite-late.ts`): the list was written into it
  after it had its name, so two versions had one name for two files, and the copy kept for offline play gave the old one out. Whoever had played
  the live game would have had the menu of the next one and no city. Found by playing, not by a test: none went from one real version to the next.
- *The version goes along in every address the game goes to* (`goTo`, `&v=`), *and the service worker hands the page out with `no-cache`*: Safari
  keeps the page under its whole address for the ten minutes GitHub Pages allows, and Continue, right after Reload, gave the page of the version
  before. The first half already helps on the way out of a version that has the fault, the second from then on.
- *An update is tried on the live game before a pull request is called ready* (`scripts/dev/updatetrial.mjs`), in both engines, ten minutes on and at
  once.

## Somebody else's eyes on the three updates (28 December 2026, `fresh-eyes`)
- *What is said once waits for whoever is down in the street or on a ride*, as it did for whoever is in a room: no notice shows there.
- *A mesh that has colours has them from the start* (`withColours` in `src/render/geom.ts`): with the first `setColorAt`, in a frame that draws no shadows, three.js never hears of them.
- *The mayor's card says where the house will be after "Later"*, on the card itself: a notice after the press went under the next card.
- *On a phone the present steps aside for a tip; anywhere else both are there*: two cards with two buttons each, and two notices, were a phone's whole screen. At first tips waited
  until the present was answered, and whoever left its card standing was never told that the power was nearly used up, that a loan would help or that a friend had come. Now it has the
  first 12 seconds to itself each time it comes up, so that nothing changes under a finger (an urgent tip doesn't wait), and it is back, still offered, once the tip is gone (`HomeClient.shows`, `alone`).
- *In a room the bell is a line, not the card*: whoever is furnishing keeps their hands free, and finds the card on the map when they come out.
- *A paid step of the High Street comes up out of the street, one thing after another, and nothing lies over it*: it cost $20,000 and one saw a shop's back wall and a card. The view goes along the street
  itself (`alongStreet`), where no building can stand before it; the card folds away, and afterwards a small one has a picture to take and what comes next. No new model and nothing saved: the same
  mesh, with a mark on what is new (`src/render/high/rise.ts`).
- *A friend's step comes up as well, but takes nobody's view away.*
- *The house is looked at from its garden's side after every step paid for it, and on a phone its card folds away as the street's does*: sideways the house lay under the rail and a
  tip, upright under the card's sheet. On a larger screen the card stays, with the house beside it.
- *Whoever pays for the slide or the pond sees somebody go down it*: it is what it is for, and nobody had thought of trying it.
- *People come to look at a new step at any hour* (a minute, then they go home): most towns are paused, half of them at dawn, and one took a picture of an empty street. Drawn only;
  the street's own visitors are counted as before.
- *The dog is looked at over its listeners' heads, from the side with no string of flags before it, and the clock at its face, not its feet.*
- *Marks from high up, as the dig's flag is one*: from 670 m, where the game opens, a flag 2 m long is a pixel and a half, and the first tower hides the street. Balloons and a
  flag keep their size in the picture; a ribbon in the colour of its lanterns is what one sees of the street by night. Larger flags on the strings and a larger house were not worth
  it. None of it is there within 170 m.
- *On a phone news waits while a card asks something* (`AfterCard`), the newest two for three quarters of a minute; "Fire!" never does.
- *The mayor's rooms wear the usual paint in the pots their furniture has*, not the dice's: less than taking the pictures again, and both rooms match the one sheet of them.
- *A lamp post doesn't fade before the camera*: only what hangs over the street does. A pole hides little; half a pole with a light over it looks broken.
- *The friend behind the same counter is drawn at its end*, on this page alone: they stand where they stand.
- *Undo keeps its rule and says it*: "Its mayor lives in it, so only the bulldozer takes it away now."

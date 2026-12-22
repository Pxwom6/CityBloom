# Polish notes (seen in pictures, 22 Dec 2026) — for the proposal; nothing sent before the owner's OK
User: "massive polish update … odd/glitchy and fix them, subagents fine, use opus 5.6, what should we add as next content update … propose everything with reasons, then once i give the ok, send them"; 39 % weekly used, resets Thursday 24 Dec.
SEEN
- Tutorial + lesson text: "Green streets are covered; red ones need another" but the map is BLUE for covered (tutorial.ts:195, lessons.ts:234).
- Night/dusk nearly black at 19:39 in March: tutorial step 8 (What people want) shows an unreadable town; roads navy.
- Main menu 1280x800 with the crash-report note: footer "Version…" cut off at the bottom.
- White dots/blobs on tower tops in daylight on the menu's demo town.
- "Graphics set to High" toast overlaps the New city card.
- Cards with sticky actions (match lobby, results): the footer is a paler box than the card.
- Match results: notice "Adawick won the match." covers the table's header; iPhone table touches the card's right edge; "Money over the 1 minute · from $171,452 to $171,819" reads wrong (min–max, not start–end); a dead tie names a winner.
- Phone: square blue tap flash on rounded chips; date sits high beside the speed buttons; top bar has a blank where the city's name was.
- Match chips sideways: 4th city cut off ("Louto").
- Match bar hid Power/Water/Garbage/Fire sideways (FIXED 9f4d66d) → sweep every overlay × every screen for covered buttons.
- Timelapse video took minutes on slow graphics (FIXED).
FROM PROGRESS: ideas list 0–9, known issues (cars keep driving closed roads 2 h, walkers cross closed crossings, lane changing, commercial demand low, warm-up of neglect advice, depth-of-field halo, cutting faces soft, odds line in Send tab, young-city war grace, wrecked power plant blackout, softer toy cloud puffs…)
- Phone sideways: the tutorial's bouncing arrow for Zones covers Select's label above it; the open tutorial card has big empty gaps round its buttons (44 px targets stacked).
- Tutorial card stayed open over the map once reread (FIXED d3600ca).
- Tests found 8 game faults in total this round; by-touch and fast-click paths were the richest seam → a "fast hands" sweep (click everything twice quickly, open/close each panel, back-to-back tools).
- Placing: two neighbouring spots that touch edge to edge are ok/overlap by a centimetre.
- Tutorial step 11 Taxes: arrow + highlight on the MEDIUM slider ("no one pays") rather than Low, which brings the money.
- Phone upright: top bar two rows (~17 % of the screen); blank left of Treasury where the city's name was; "Mar, Year 1" sits high (its clock line is hidden).
- Phone menu: the "Graphics set to Phone" notice covers the title; the crash-report note is cut off below the fold.
- Coverage map stays on after its lesson (blue town through steps 14–17 on the phone).
- Advisor words: "our biggest cost is fire".
- Toasts stack in the middle of a phone's map, right where building happens.

# To do when the branches are brought together
- menus-scenarios: retake public/scenarios/*.jpg (scripts/dev/scenarioshots.mjs) by day, lower, no problem icons or zone paint; lessons.ts war card "ticked" -> the switch's words; clear unused CSS listed in its report; ChallengeFacts words 11 px.
- menus-settings: its `#ui .mscreen input[role='switch']` rule moves to menus.css; Quit in a Learn lesson says "could not be saved" (game.ts saveTo with lessonTown); "Autosave … in a slot of its own" words vs the autosave fix; atomshot/weatherui scripts not run.
- Menu screens still showing notices over them on a phone for a few seconds (postcard).
- Replay e2e/phase5-finale part 3 (the bomb race at 1,100 px) with the pinched top bar.
- Results chart starts at -70; land cards loading.
- menus-start: new-city screen should use mapPictures.ts for a player's own maps (icon there now); diorama grass zigzags on Flat meadow (mapDiorama.ts paint blotch); its .mapsnew Back patch is now redundant (kit fixed); docs/screenshots of old menus to retake; clear old rules in main.css.
- Agents' false failures at load 160: rerun everything on a quiet Mac before the PR.

# Parked 18:20 on 22 Dec (5-hour limit; resets 22:00; alarm set for 22:04). Resume with SendMessage to the agent ids:
traffic a935129a4234ce97e (0 of 14 fixed; roadShape.ts + roadFlow.ts drafted, not imported; DON'T merge yet) · multiplayer a996c700764f19c69 (all 14 + second-city autosave coded, tsc passes, tests part-run) · war a12bef566dd1fba07 · phones a03382ad5c2055f2f · weather a65f28f323d63ad86 · ground ae0594510738da677 · fast-hands aa0952c2a5ba9cb81 · words-sound a9c4691b350fb5057 · first-hour aecceacc535b97991 · big-city a468c50c2765a2f42
Not yet given to a fixer: slow-devices finds (being checked), except the autosave one (multiplayer has it).
Menu wiring for multiplayer: Match.tsx uses lobbyHint/rematchButton/matchBarNote (src/client/matchWords.ts), Keep this city when m.canKeep; Friends.tsx empties the chat box only when session.chat() is true; menus/Saves.tsx Save list hides isAutosave(slot).
weather (parked): all its finds coded; flood shader, labels' last change and Medium/Low/Phone not seen; costs not measured; lint + e2e not run. On resume tell it: rain, snow and water keep moving on a paused city (as before). Settings.tsx "Soften flashes" hint = SOFTEN_FLASHES_HINT (src/render/calm.ts).
war (parked): 1 find + plant/grace coded, 12 finds not started. ground (parked): 6 coded, 9 not started. phones (parked): all coded, none seen; port 4258 may be shared (weather's server used 4257/4258: stopped now).
Resume order: multiplayer first (owner: "if they finish with usage left, continue on with the rest"), then weather, phones, ground, traffic, war.
fast-hands (parked, all 14 coded, 5 commits, 01da967): needs tsc/lint on tip, fast-hands + fix-input + m49-phone town by touch + the 16 edited specs. WIRE (needed): menus/Saves.tsx SaveScreen `save` body = `if (await saveFromScreen(game, slot, name)) refresh();` (src/client/saveOnce.ts). Optional: closePanel('goals') / closePanel('room') / beginScenario(). DECISIONS line 861 (sliders) changes. Trade tab lacks the one-order guard.
words-sound (parked, b936c33b, 4 of 7; DON'T merge yet: tests/war/atomWinter.test.ts 882/928 expect "55 %"): left: traffic-map-colour-blind, faded-text, space-does-not-press. Vote bar fix overlaps big-city's vote-bar-always-full. WIRE: percent/percentPoints (src/data/percent.ts) in Match.tsx, Scenario.tsx, Timelapse.tsx, menus/MapStage.tsx, then drop them from REDRAWN in tests/words.test.ts; Challenge.tsx shows challengeWords(...). Challenge briefs/goal labels are hashed: never reword them.
big-city (stopped, 6d7ab091, all coded; DON'T merge yet): goldens 6 of 217 failed (saveV31, saveV32 + 4 unnamed), scenario/legacy run left going -> scratchpad/bigcity/golden.{json,log,done}. DECIDE on evidence: with the ambulance rule and cap switched back to the old numbers the goldens must pass, then update them on purpose (saveV32's note "never rewrite" is about unexplained moves). Balance: 5 seeds not enough (treasury up to 37 % apart, single seeds differ far more): more seeds, before/after. Not run: m5, m9, m17, m21, m23, fixes-ui, phones, xbrowser.
!! SIM CHANGES (ambulances, war plant/grace) and the WEEKLY CHALLENGE: runs already on this week's board replay on the new sim and may fail. Find out how checkBoard treats a run from an older build before merging; if they'd be dropped, merge just after Monday 00:00 or keep old runs' rule.
slow-devices finds: 11 real, NO FIXER YET (autosave one is with multiplayer).
first-hour (DONE coding, dbecfeba): run m42-tutorial first, then m42-learn, m11-shell, fixes-tour, fix-layout, m32-region, playthrough, phase6-finale; phones and pictures unchecked (pump map + legend, card beside advisors; fh-look.mjs); corpus-b Legacy-no-rail timed out at load 150. LOOK INTO: homes emptied by a power cut may never refill (abandoned building keeps its old power figure). War screens still count days.
- menus-friends: README "Another way to host" before "Host on this computer"; CLAUDE/DECISIONS: src/render/toyScenes.ts + useCardPictures (any menu); confetti lies over the draw's words (lid text above it); drop its local fixes for select arrows and switches (kit fixed); m43-match and the finales not run; multiplayer's Match.tsx/Friends.tsx wiring goes on top.
- menus-challenge: milestone banner lies over the timelapse card (and other cards): behind open cards; one unexplained page error "reading 'indexOf'" on a sideways phone under load; Back can't be disabled while a video is made; phase6-finale part 1 needs real Chrome for the video (PHASE6_GPU=1 / pw.chrome.config); phone's back gesture with the timelapse card open; its local tint/switch/tap fixes now in the kit.
- menus-main: its .mm-box .mscreen-back rule can go (kit fixed); loading pictures; very small screens scroll a little; README/PROGRESS. White dots = problem icons (icons.ts colour space + hidden behind the menu): being fixed on polish.
- add an e2e check to menu-tidy after merging: no problem icons drawn behind the menu (drawnPixels('icons') = 0 / groupShown)

# 18:46, limit at 93 %: state
All six menu groups handed in (branches menus-*); reviews done: settings, scenarios, start; going: friends, challenge, main; corrections going: start, settings, scenarios. After 22:00: Workflow({scriptPath: <session>/workflows/scripts/menu-refresh-wf_89845eca-731.js, resumeFromRunId: "wf_89845eca-731"}) if it was cut off; check `git log`/status in each worktree first.
Joined branch polish-next (wt-tests): first-hour + fast-hands; its e2e run is t1/progress.log, second goes after it (t1/again.txt). ui-labels failed there: look at it.
Then: merge menus into polish, wire multiplayer/fast-hands/words items (see above), resume fixers (order above), new fixer for slow-devices finds, retake scenario pictures, every test, docs, PR.
t1 result 19:05: 21 of 26 sets pass; second goes running (t1/progress.log). LOOK AT after 22:00 on polish-next: m49-phone 3 failed (the question card after a tap never came, iphone landscape first), fast-hands (double click on Build it built no road), ui-labels (restart-tutorial from Settings: no card; paused new city or fold?), m10 (waits for the map legend's button: the ore map now goes with its tool, so the spec is out of date), m42-tutorial (spec fixed, in second goes).

# 23 Dec run: merged into polish so far: first-hour, fast-hands, ground, weather. Resumed: multiplayer, phones, words-sound, traffic, big-city. Waiting: war, slow-devices (no fixer yet).
Wire after the menus merge: Saves.tsx saveFromScreen + isAutosave; Settings.tsx SOFTEN_FLASHES_HINT; Match/Friends (multiplayer); percent + challengeWords (words); closePanel tidy.
- iCloud syncs ~/Documents: it leaves "name 2" copies in .git (refs, indexes), dist-test and the worktrees. Harmless so far (GitHub has everything), but tell the owner: move the project out of Documents, or turn off Desktop & Documents sync. Don't delete the copies without asking. Merged into polish 23:4x: menus start, scenarios, challenge, friends, settings; wired saveFromScreen, SOFTEN_FLASHES_HINT, closePanel. Left: menus-main (correct running).

# 23:55, 22 Dec: STATE (read this first)
In polish (1d428dc3): first-hour, fast-hands, ground, weather, words-sound, multiplayer (80 finds) and menus start, scenarios, challenge, friends, settings, all wired up (saveFromScreen, isAutosave, SOFTEN_FLASHES_HINT, percent, challengeWords, matchWords, chat, closePanel).
Still out: menus-main (workflow wf_89845eca-731, correct:main), polish-traffic, polish-war, polish-big-city, polish-phones, polish-slow (agent a93f198ae9413156d).
Tests: t2 33/35 (both since fixed), t3 running (t3/progress.log): polish-ground "city limit is one line" STILL fails under cloud: look at the picture, water glints or a real second line?
Then: merge the rest one by one (tsc + near unit tests + DECISIONS each), final pictures of every menu to the owner, retake scenario previews, clear unused CSS in main.css, README/CLAUDE/PROGRESS, full unit suite, whole e2e on the GPU, playthroughs, xbrowser; weekly-challenge question from big-city; PR "Fit and finish" from polish into main (never merge). Tell the owner about iCloud. Then City Life (docs/plans/city-life.md). Alarm at 03:07.
TRAFFIC HOOK after polish-traffic merges: war-fix/traffic-hook.patch (4 steps in the war report). war MERGED.

# 00:25, 23 Dec
War MERGED (39979ed7): 94 finds in. t3 23/24, the city limit spec since fixed and passing (e4cb7449). t4 running: war sets + phase 5 finale parts 1 to 3 (t4/progress.log, task biys54q3d).
City Life's foundation started: agent a5da7af6ab3edc489, branch city-life on polish (save v35, data files, flags off, docs/plans/city-life-parts.md). The six feature agents start only after it reports.
Still out: menus-main (correct:main), polish-traffic a935129a4234ce97e, polish-big-city a468c50c2765a2f42 (its tip bbcb4d5f rewrites FOUR GOLDENS: read why, and settle the weekly challenge question, before merging), polish-phones a03382ad5c2055f2f (conflict expected in RaidChip: keep its chip-in spans and openWarRoom('map')), polish-slow a93f198ae9413156d.
Alarms: 03:07 and 08:07.
polish-slow MERGED. When menus-main merges: conflict in src/main.ts bootFailed, resolved copy at slowwork/main-merged-with-menus-main.ts (check it against the current main.ts first).

# 01:05, 23 Dec
MERGED: slow devices, phones. t4 17/17 (war + phase 5 finale 1-3). t5 running (41 sets, copy taken BEFORE phones): t5/progress.log.
After it: t6 = phone sets on the joined game (polish-phone, m49-phone, phone-safari, m43-phone, m44-phone, m45-phone, m46-phone, m47-phone, m48-phone, m33-narrow, m39-narrow, m39-touch-scale, review-touch, fast-hands, m35-battle, fixes-tour).
Still out: menus-main, polish-traffic, polish-big-city, city-life foundation.
Known small ones: a notice under a bomb card plus a full lesson card (phone, upright) is cut off at the tool bar; the tutorial's demand card doesn't say the bars can be pressed.

# 01:22, 23 Dec
MERGED: big cities (goldens rewritten on purpose; challenge weeks < 53 keep the old rules: IF SHIPPING ON/AFTER 11 JAN 2027 raise SERVICES.emergencyChallengeWeek). Freight limit checked by me on 3 maps, fair. Population leans 7 % lower by year 10 (maybe luck): look in the final balance, also rerun `balance 20 careful --rivals --difficulty normal` as war and big city both moved it.
q/sync.sh now copies scripts, public, index.html, owner.html, vite.config too (t6's phone sets failed to start without scripts/dev/covered.mjs). t7 = those again + big city's.
Still out: menus-main, polish-traffic, city-life foundation.

# 01:32, 23 Dec
ALL polish pieces merged on local `polish` (menus-main, traffic too), NOT PUSHED since f070e24c because tests/footways.test.ts fails (a walker walks through a car stopped on the crossing): traffic agent a935129a4234ce97e is fixing it on polish-traffic. Merge it, then push.
Lesson towns rebuilt (v34) on polish: city-life must take them and run `npx tsx scripts/lessons.ts --resave`.
city-life = 87b14277 (foundation + polish up to 6c42ba19, golden retaken). Six builders start after the 03:00 reset (docs/plans/city-life-parts.md), on Opus 5.6 = no model given.
Final menu pictures: final-menus/ (sent to the owner).
Then: t8 = all browser sets again on the final code + unit suite + software + playthroughs + xbrowser + balance (rivals too) + bench + frame times (traffic +0.3-0.4 ms, phone not measured), docs/screenshots, unused menu CSS in main.css, README, CLAUDE.md, PROGRESS.md, PR.

# 01:36: balance on 66d1b969 (seed as before, normal), year 20
careful, peace: 59,592 residents, $1.14M, 69 % (phase 6 end: 67,373, $1.84M, 73 %). All five elections won, all goals met.
careful, rivals: 58,281, $0.74M, 77 %; 25 raids (raided 14, repelled 3, withdrew 8), 3 buildings lost, no wars. (war branch alone 67,486; before 65,786)
neglectful 326 residents, loses every vote (as it should). greedy: approval 16 %, loses every vote.
So: big cities settle about 10 % smaller since the ambulances' new rules (ten seeds said 7 to 9 % at years 8 to 10). Say it plainly in PROGRESS; not a blocker: every goal, vote and scenario is still won.
t7 17/17.

# 01:55, 23 Dec: ALL POLISH CODE IS IN and pushed (polish 1fe7d82b)
Unit 2,609 of 2,610 before the crossing fix (that one since fixed: footways 9 tests pass). xbrowser Chromium + WebKit pass. t8 running: all 104 browser sets on the final code, GPU, two lanes (t8/progress.log, task bg53e1zbk).
LEFT FOR THE POLISH PR, in order:
 1. t8's failures, if any. 2. m15-publish + a spread of sets in software (the judge). 3. Playthroughs: phase6-finale, playthrough, finale, fixes-tour (PLAYTHROUGH=1; phase5 done). 4. bench 12 --big, frame times (framebench on city.gz: traffic + phone quality), against main. 5. docs/screenshots retaken, unused .shell-*/.menu-*/.boot/.join-prompt CSS in main.css removed, README ("Another way to host"), CLAUDE.md notes, PROGRESS.md (honest: big cities ~10 % smaller, amber Advisors badge contrast, crimes never retried, no real iPhone tried). 6. PR polish -> main, titled "Fit and finish"; bind it; NEVER merge. Say in it: if merged on/after 11 Jan 2027 raise SERVICES.emergencyChallengeWeek.
CITY LIFE: branch city-life 028325b4 (pushed) = foundation + all of polish. Start the six builders after 03:00, one worktree each FROM city-life (they start on main: `git reset --hard city-life`), brief = docs/plans/city-life-parts.md + city-life.md, Opus 5.6 = leave model out; bq.sh for heavy commands; own e2e ports each. Then the join-up agent.

# 02:32: t8 = 104 of 104 browser sets pass on polish 1fe7d82b (GPU). Speed on city.gz, live main e8012afc vs polish, avg frame ms (two runs each, High): overview 7.99/7.83 vs 8.71/8.62; city 13.25/13.29 vs 13.47/13.26; street 11.29/10.94 vs 11.22/11.09. Phone quality: city 2.70 vs 2.57, street 1.77 vs 1.66. Sim bench month 6: 0.241 vs 0.244 ms a tick, worst 14.3 vs 14.5.
t9 = playthroughs (lane4, GPU), t10 = software spread (lane1).

# 03:10, 23 Dec: limit reset; 7 agents started (Opus 5.6)
City Life, each from city-life 028325b4 in its own worktree: 1 people a7a3f2be9e06ccfaa (life-people, ports 4271/8871), 2 paper aa6276003d13e86c9 (life-paper, 4272), 3 festivals ae55236eeaad09052 (life-festivals, 4273), 4 water a2986528db8dda444 (life-water, 4274), 5 stickers aa5651effbd689e17 (life-stickers, 4275), 6 lands a82a6bf03e4c15452 (life-lands, 4276). Join order: 6, 4, 3, 5, 1, 2, then the join-up list at the end of city-life-parts.md.
Polish tidy a4fd9facc70d38fd6 (polish-tidy, 4277): old menu CSS, badge contrast, screenshots, README, CLAUDE.md. Then PROGRESS (me), quick recheck, PR.
t9 playthroughs 4 of 4 (phase 6 finale 7 tests with real Chrome, first city, finale, fixes tour). t10 software 17 of 17 so far (of 20).

# 05:0x, 23 Dec: PR #28 OPEN (polish 6699f1d9). Still to do on it: last run of all 104 browser sets when the Mac is quieter (t12 stopped at 3 sets), then edit the PR body's last line. Unit flake explained (region's 30 s news).
City Life: people DONE (life-people 9fc836ad, flag on, worktree agent-a7a3f2be9e06ccfaa; report in the transcript; pictures life-people/shots). city-life now has runHash (challenge runs hashed at version 34: without it every run on the board failed after the v35 bump) and the latest polish.
paper DONE (life-paper 2127f221, flag on, worktree agent-aa6276003d13e86c9)
stickers DONE (life-stickers fc35e6b0, flag on, worktree agent-aa5651effbd689e17). Touches src/game.ts onEvents, Timelapse.tsx, covered.mjs, buildings.ts materials: frame times to be measured on a quiet Mac. Friends don't see each other's looks.
lands DONE (life-lands 3fcc240d, flag on, worktree agent-a82a6bf03e4c15452). First in the join order. Touches game.ts, sim.ts, disasters, renderer...; m44-phone must be run (port written in). Desert starts slowly (900 residents for 2 years): tune at the join-up.
lands MERGED into city-life. Next: water, festivals, stickers, people, paper.
festivals DONE (life-festivals 7ee6f1e2, flag on, worktree agent-ae55236eeaad09052). Join after water. Left: New Year finale frame time on a quiet Mac, two-player test, parade under reduced motion.
t12 104/104 on b9a30e10. PR #28 READY for the owner.
06:0x: ALL SIX MERGED into city-life worktree (local, unpushed until tests pass): lands, water, festivals, stickers, people, paper; flags all on. Next: unit suite, then the join-up agent (end of city-life-parts.md + each report's "for the join-up").
06:15: city-life c4a19fae pushed, all six joined. Two agents: a8918eeddf21a7094 (life-connect, ports 4281/8881: paper, diaries, stickers, tips, lesson, top bar) and a383ff7ef911aa569 (life-check, 4282/8882: friends, challenge, speed, balance, phones). Unit + xbrowser run b529eav1q on the joined tip. Old polish worktrees removed (all merged, clean); branches kept. backup/* branches on GitHub still to delete at the end (mine).

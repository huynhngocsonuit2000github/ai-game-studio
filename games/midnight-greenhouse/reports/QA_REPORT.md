# QA report

State at handoff: this is a production pack. Static verification passed for 35 listed art/audio/layout files and all three authored schedules. Asset checks decoded all images/audio, checked RGBA sprite anchors and file references, and inspected the three empty arena plates and static silhouettes. Supplied runtime assets total 2,137,759 bytes before integration. Decoded audio peaks span -16.7 to -6.4 dBFS. Browser audio playback and animation remain untested. Browser gameplay evidence is pending implementation.

| Test | Acceptance | State at handoff |
| --- | --- | --- |
| Q01 | Clean install/build via repository rules, click from real built candidate portal, return via relative link, no runtime console/network errors. | NOT_RUN |
| Q02 | Four lanes remain distinct. Legal placements charge once. Occupied, enemy-covered, insufficient and invalid placements never debit. Removing a plant refunds once at 25% floor. | NOT_RUN |
| Q03 | Combat opens after prep. Payout occurs on exact simulation interval, matching wet and dry income. Pause does not pay or count toward time. | NOT_RUN |
| Q04 | Verify only one wet lane through repeated input, 4 s cooldown, blocked requests, wet/dry damage and deterministic multi-target geometry. Raincoat never receives shock. | NOT_RUN |
| Q05 | Verify ranges, blocker/contact behavior, physical lob against armor, root/slow, kill stock awarded exactly once and escape at same-tick arbitration. Win after schedules and all live enemies clear. | NOT_RUN |
| Q06 | Play 1280×720 mouse/keyboard and minimum 844×390 landscape touch. Check all board edges, focus and rotate hint, reduced motion, readable HUD and Vietnamese labels with correct diacritics. | NOT_RUN |
| Q07 | Start L1, intentionally lose after three breaches, retry then finish. Pause and return from tab without skipped waves or unpaused timers. | NOT_RUN |
| Q08 | Per-frame reviewed units and effects at target scale; no clipping, cross-cell sheet fragments, invisible warnings or contradictory art/UI states. | NOT_RUN |
| Q09 | Gesture unlock, audible mix, mixer/mute persistence, bounded voices, pause/resume, repeated retry and inaudible loop joins; record audible browser check separately from file decode. | NOT_RUN |
| Q10 | Lose and regain L2 water route through scheduled fault; reroute legally while blocked, then demonstrate alternate lane economy and correct raincoat/mender behavior. | NOT_RUN |
| Q11 | Play L3 both boss phases, dodge a telegraphed lock and observe one completed lock. Kill boss yet win only later if other enemies remain. Verify separate fault/lock state, L3 victory and boss breach defeat. | NOT_RUN |
| Q12 | Fresh save opens L1 only. Finish L1→L2→L3 via normal Next buttons, reload after each win, replay earlier level, preserve already earned records and verify ending. | NOT_RUN |
| Q13 | Corrupt/unknown save, storage disabled, fastest-time and star improvements independently, repeated result event and locked level access by normal controls. | NOT_RUN |
| Q14 | Run each level at normal speed. Record one no-breach clear route for each, a distinct alternate L1 opening, completion times, one failed route and reason. Check first-run 25–30 min target and tune only with evidence. Record human unaided run separately. | NOT_RUN |
| Q15 | Benchmark budget at heavy L3, cold title and repeated restart on stated environment. Verify no memory/resource growth, downgrade effects at reduced motion and retain timing signals. | NOT_RUN |
| Q16 | Production-assembled candidate tested using trusted preflight with temporary catalog, proper subpath, no leaked private catalog entry, source files, debug controls or concept media in runtime. Preserve canonical catalog. | NOT_RUN |
| Q17 | Once authorized, verify actual live published SHA, catalog and direct route, enter/play/return from public URL, and exhibit rollback target and prior routes. Record Producer G4 and live identifiers. | BLOCKED |

## Sân Mưa candidate

- Runtime candidate [`5b34762f240f93e8b1b4892fd116430d9e7e3dea`](https://github.com/huynhngocsonuit2000github/ai-game-studio/commit/5b34762f240f93e8b1b4892fd116430d9e7e3dea). Draft [PR #35](https://github.com/huynhngocsonuit2000github/ai-game-studio/pull/35). The runtime build contains 32 files, totaling 1,344,085 bytes before HTTP compression. The standalone playtest ZIP came to 1,251,672 bytes in local packaging.
- Node 24.22.3, pnpm 11.25.0, Playwright 1.65.1 and Debian Chromium 156.0.8078.79. Desktop 1280×720, Chromium touch emulation 844×390 and portrait rotation 390×844. Production files served over HTTP in the real project subpath. The six authored waves have no random seed. Browser play used actual card, tile and valve inputs and the ordinary 30 Hz simulation at normal speed.
- Visual evidence and both complete normal-speed routes are from the exact runtime candidate above. The input recordings repeated the original routes after the compact forecast and delayed-audio repairs. [Desktop wave 3](screenshots/s03-raincourt-desktop.webp) · [Touch wave 3](screenshots/s03-raincourt-touch.webp) · [Defeat](screenshots/s03-raincourt-defeat.webp).

| Check | Result | Observed evidence |
| --- | --- | --- |
| Q01 | PASS | Frozen install, locked TypeScript build, direct and temporary catalog entry, play via the assembled project subpath, relative library return and zero browser errors in the targeted suite. |
| Q02 | PASS | Unit checks for occupied, invalid, enemy-covered, unaffordable and locked placements. Touch planted and removed an outer tile, with stock 150 → 105 → 116. |
| Q03 | PASS | Unit checks confirmed baseline interval and +18 wet / +10 dry collector payouts. Browser pause held the same countdown. |
| Q04 S03 | PASS | A reroute during cooldown left only one lane wet. Unit checks covered dry damage, wet geometry, four-target ceiling and skipping shock-immune raincoats. Pump closures are Q10. |
| Q05 | PASS | Roots, reduced frontal damage against Chậu Giáp, fern impact timing, single kill reward, impact-before-breach and immediate lethal loss passed simulation checks. Both browser routes cleared all six waves with no breach. |
| Q06 | PASS | Desktop keyboard selection, arrow traversal and Enter placement. Compact touch placement, removal, both outer valves and ≥44 px valve controls. The forecast clears the board. Portrait rotate hint, focus and reduced-motion settings checked. Physical devices and assistive technology are pending. |
| Q07 | PASS | No-defense route lost after the third breach, then retry restored 150 Ánh Hạt, three core HP, a dry board and preparation. Explicit pause tested. Visibility change also exercised by synthetic browser event. Real tab switching awaits device playtest. |
| Q08 | PASS | Reviewed the supplied sprites in motion at desktop and compact sizes. Iterated on forecast placement to clear the top aisle and preserve the bottom valve. Captures show active wave, health/stock/wet status, physical projectiles and a lane entrance warning. |
| Q09 technical | PASS | A strict-autoplay check found that the initial HTMLAudio implementation could suppress delayed clips. Replaced it with gesture-unlocked Web Audio. Rain, watch music and an Orchid shock advanced on the running audio clock. Pause suspended the context and the mute toggle zeroed master gain. Both exact-candidate runs exercised the attack, warning, reroute and victory sources with zero browser errors, and the loss route exercised breach and defeat. Human listening and loop continuity are NOT_RUN. |
| Q12–Q13 S03 slice | PASS | Reload returned to campaign and retained the winning record. Audio and motion toggles persisted. Later stage unlocks and full save hardening are S04. |
| Q14 S03 | PASS | Collector-first desktop and two-Fern-first touch routes cleared at normal speed. No-defense route was a reproducible loss. See timings below. First-run campaign duration and unaided play are pending. |
| Q16 S03 | PASS | Trusted catalog preflight exited 0 on the exact runtime candidate. All 36 browser checks passed across the temporary assembled site and its games. The canonical release manifest excluded this game. The playable ZIP excludes source sheets, concept art and designed S04 content. |
| Q10–Q11, Q12–Q16 campaign | NOT_RUN | Blocked by the S04–S05 dependency on Producer G2; both later arenas are designed and scoped. |
| Q17 | BLOCKED | Pages publication and G4 are separate Producer decisions. |

### Normal-speed routes

Actions and timings are in [playtest.mjs](../tests/playtest.mjs). Combat times exclude the 20-second preparation and use the simulation clock on the result screen.

| Route | Opening | Outcome |
| --- | --- | --- |
| Collector first | Put Bình Hứng and Dương Xỉ in luống 2, water that lane, defend luống 3 and add Lan Sét to luống 2 once funded. | 7:09.867 combat, 3/3 Hạt Tim, two stars, best chain two. |
| Two Ferns first | Start Dương Xỉ in luống 2 and 3, build collectors in luống 4, then add Gai Cuộn and route water to Lan Sét in luống 2 when targets bunch. | 7:13.400 combat, 3/3 Hạt Tim, three stars, best chain three. |
| No defense | Let enemies through with no plants and retry from the result dialog. | Defeat after three breaches. Retry starts a fresh attempt. |

The shipped Sân Mưa waves and plant values match the approved tuning. The runs confirm two materially different openings and an observable trade between wet income and an Orchid combo. Once both collectors and several Ferns are established, players can retain a large stock reserve in the final waves. Producer feedback should assess whether those waves need more decisions before scaling.

### Reproduce

- From the repository root, run `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm test` and `python3 -B -m unittest discover -s scripts/tests -p 'test_game_pack.py'`.
- Build and run the focused unit suite with `pnpm --filter @studio/midnight-greenhouse typecheck` and `pnpm --filter @studio/midnight-greenhouse test`.
- Run `STUDIO_PAGES_BASE_SHA=$(git rev-parse origin/main) node scripts/catalog-preflight.mjs` from the committed candidate. Set `STUDIO_CHROMIUM_PATH` only when using a system Chromium.
- For the long game-local run, serve the built game on the project subpath, set `GREENHOUSE_PLAYTEST_URL` to its entry and run `node games/midnight-greenhouse/tests/playtest.mjs`. This runner sends regular browser inputs and takes about eight minutes. See the [standalone launch and Producer checklist](../README.md#s03-playtest).

## Three-level candidate

GH-D05 expressly deferred the Producer G2 playtest for GH-THREE-LEVELS. See [PR #35](https://github.com/huynhngocsonuit2000github/ai-game-studio/pull/35) for the exact tested head, full normal-speed browser results, hosted check outcomes and artifact link. The approved tuning and three authored schedules are retained.

| Checks | Evidence |
| --- | --- |
| Q01–Q09 | Five production-layout Playwright tests passed, including direct and catalog entry, return, keyboard and touch input, pause and strict-autoplay audio. Existing S03 behavior is also covered by simulation regressions. |
| Q10 | Unit tests cover authored warnings, forced flow cut, preserved cooldown, blocked reroutes, reopening, healing selection, shock immunity, Moss recovery and the full Hầm Bơm route. The normal-speed browser runner checks the live warning, cutoff, closed-lane rejection and restored route. |
| Q11 | Tests cover the two boss phases, Bramble slowdown, overlapping lock sources, pump preservation after boss death, completed lock, dodge, post-boss cleanup, Pod timing and lethal boss breach. The browser route checks the fixed warning target, successful dodge, later forced flow cut and phase-two HUD. |
| Q12–Q14 | The production browser runner starts with a fresh profile, plays via the ordinary seed/valve/tile controls, uses Next, reloads earned unlocks and checks victory, defeat, retry and record persistence. Unit tests and seeded browser cases cover S03 saves, corrupt saves, denied writes, invalid gaps and independent best-time and star updates. |
| Q15 | Chromium 156, Linux, cold title and illustration decode completed in 1,308 ms under CDP at 10 Mbps / 100 ms. JS used heap after collection was 1,871,352 B after one attempt and 2,146,108 B after ten additional abandon/start cycles. This excludes decoded media and GPU memory. Cached arena reuse and four intentionally blocked Ogg requests left gameplay and controls usable. The exact-head PR records frame measurements from the 30-second boss interval. |
| Q16 | Canonical registry and publication remain separate. The trusted preflight assembles a temporary catalog, exercises the project subpath and builds the test-only standalone ZIP. The game runtime contains 40 files totaling 2,236,463 B before transfer compression. Source sheets, concept artwork and test code are outside the runtime. |
| Q17 | BLOCKED pending a separate Producer release decision and Studio registration. |

Physical phone and Firefox/Safari verification, assistive technology, an unaided human clear and subjective audio review remain pending. Frame samples are browser requestAnimationFrame intervals on Cloud Chromium and desktop touch emulation.

The normal-speed runs use a fresh Chromium context with no pacing override. Serve the build under the Pages project subpath, set `GREENHOUSE_PLAYTEST_URL` to the game entry and run:

```sh
node games/midnight-greenhouse/tests/playtest.mjs campaign
node games/midnight-greenhouse/tests/playtest.mjs dome-touch
```

The main run verifies end-to-end campaign progression. The separate touch replay starts Đài Chớp from a fixture with Sân Mưa and Hầm Bơm completed. [Exact input routes](../tests/campaign-routes.json)

[Active Sân Mưa](screenshots/s05-san-mua.webp) · [Hầm Bơm valve warning](screenshots/s05-ham-bom.webp) · [Đài Chớp phase one warning](screenshots/s05-dai-chop-pha-mot.webp) · [Đài Chớp phase two lock](screenshots/s05-dai-chop-pha-hai.webp).

The 844×390 emulated touch sample had 1,350 frames with median 16.7 ms and p95 49.9 ms while other checks shared the Cloud instance. This exceeds the 45 ms comparison target. A physical Android measurement is still pending.

## GH-STAGE-MOTION-01

Runtime `f5dc55b36f7c2ea1e31a4fdf26873f92790d34d8` was exercised from the canonical Pages assembly at `/ai-game-studio/` using Debian Chromium 156.0.8078.79. The approved baseline was `f854b0055ed66c5a53e9cf100a1cf58d97f7cfce`. The baseline and candidate captures use the same 1920×1080 viewport, Sân Mưa placement and displayed combat time. The visible board grew from 979×526 to 1607×948 CSS pixels. [Before](screenshots/stage-motion-before.webp) · [After](screenshots/stage-motion-after.webp)

| Case | Result | Observed evidence |
| --- | --- | --- |
| Window layout and input | PASS | Chromium at 1280×720, 1920×1080 and 2560×1440. The board cleared the 1480×850 threshold at 1920×1080. All four rows' first and last tile hit points resolved to their DOM controls. A planting click landed after resize at DPR 3, with the backing canvas capped at six million pixels. The live attempt retained both plants on return to the original viewport. |
| Native fullscreen | PASS | Chrome's Fullscreen API entered and exited via the on-screen control. A separate headed Chromium run used an X11 Escape keypress and observed the button state reset, the timer remain in combat and the same planted Fern. The virtual window kept its geometry during that Escape check. An unsupported API test displayed the Vietnamese windowed status and still accepted planting. |
| Touch and portrait | PASS | Chromium touch emulation at 844×390 hit the outer tile and removed the plant at the same point. All eight outer hit areas were at least 44×44 CSS pixels. Rotating to 390×844 showed the rotate hint and settings with zero horizontal overflow. |
| Atlas readiness and recovery | PASS | Holding the Fern sheet response delayed battle entry. The manifest and stage sheets loaded under the assembled game subpath. An aborted Fern sheet request left still art and working planting, then retried successfully on stage re-entry. |
| Motion and pause | PASS | Canvas instrumentation observed several Fern idle and fire frames and a windup. Under reduced motion the live Fern displayed the declared key frame for all three states. Sổ tay held the combat timer while the page stayed fullscreen. Guide return restored the pause controls and the same planted Fern was present after fullscreen exit. |
| Deployed baseline | PASS via Actions | The deploy job read the exact baseline commit marker and observed HTTP 200 for the catalog and game at 14:26 ICT. Independent Pages access returned a proxy 403. Candidate deployment and its live gameplay check await manual merge. [Deploy job](https://github.com/huynhngocsonuit2000github/ai-game-studio/actions/runs/46120538522/job/140905950219) |

### Normal-speed campaign and capture

A fresh browser profile launched through the production catalog and played all three stages with ordinary tile, card and valve inputs at the normal 30 Hz simulation rate. Both Continue controls advanced the campaign, and the ending opened. All three earned records were byte-for-byte identical after reload. The library return worked. The campaign recorded zero console, network or page errors.

| Stage | Combat time | Stars | Ending stock |
| --- | --- | --- | --- |
| Sân Mưa | 4:26.07 | 3 | 40 |
| Hầm Bơm | 4:39.77 | 3 | 163 |
| Đài Chớp | 5:21.43 | 2 | 176 |

The 41.5-second silent recording uses cuts from actual canvas play at normal speed. Its opening shows idle, windup and fire for Dương Xỉ Nảy and Walker gait, impact and fall. The next cuts show the Walker bite at 0:11, Mũ Tím running at 0:16 and Nấm Vá healing at 0:22. The Thợ Vườn Gốm warning starts around 0:27, followed by the phase-two change around 0:33 and the Pod arming and actual blast around 0:37–0:41. The canvas draw log corroborated the Keeper warning and phase, plus distinct Pod arm and burst rows in the same run. [Combat clip](motion/stage-motion-combat.mp4)

The standalone ZIP from the canonical game build was unpacked, served over local HTTP and verified by entering Sân Mưa and planting a Fern. The PR workflow packages its tested candidate as `midnight-greenhouse-campaign.zip` inside the `browser-evidence` artifact.

### Repository verification

The locked install, portal and game TypeScript checks, lint, 35 Vitest checks, 15 Studio Node checks, 12 pack validator checks, 15 game simulation checks and trusted scope check passed. The Pages build, project-subpath artifact verification, game-state schema and 47 Chromium browser checks passed across the portal and all four public games. The public catalog already includes this game, so the preflight found no changed private game to assemble.

Browser coverage for this task is Debian Chromium and Chromium touch emulation. Physical phones, Firefox and Safari still need device coverage. The candidate's live marker and gameplay check follow Producer merge.

### Late-wave rendering

A test harness prepared the same late Đài Chớp wave with 28 plants and three enemies. It then measured native animation-frame intervals for 30 seconds of the running game with a single headless Chromium session at DPR 1. The Keeper entered phase two during each sample.

| Viewport | Intervals | Median | p95 | Interpretation |
| --- | --- | --- | --- | --- |
| 1280×720 | 1,769 | 16.7 ms | 16.8 ms | PASS against the documented 25 ms p95 budget |
| 1920×1080 | 1,284 | 16.7 ms | 33.4 ms | More frame drops at full HD on this Cloud host |

An earlier 1920×1080 sample taken while other browser workloads and recording were active measured 33.4 ms median and 83.3 ms p95. The isolated repeat reduced that load. The 1920×1080 campaign still completed all three stages at normal simulation speed. A physical-device frame-time result remains open.

## GH-STAGE-MOTION-02

The Producer's Pages screenshot showed the Đài Chớp battlefield from PR #38 and asked for more noticeable character motion and attacks. The candidate starts from deployed commit `e8bab8048ca21ed2a322bd5ace41b1711aec7d21`. [Baseline Pages verification](https://github.com/huynhngocsonuit2000github/ai-game-studio/actions/runs/46132403220/job/140942540031)

The renderer bends the torso of each sprite around its registered feet. Dương Xỉ Nảy pulls back and snaps forward as the seed leaves, Gai Cuộn whips a vine toward the hit target, and Lan Sét charges before its arc. Bình Hứng Mưa dips and rises for payout, Rêu Thành braces and recovers, and Lựu Cầu Chì pulses before detonation. Mũ Tím uses a faster, higher stride than the heavy shield carrier. Enemies lunge when a bite lands, recoil from hits and collapse. Nấm Vá and Thợ Vườn Gốm have distinct heal and phase poses. The new shapes and trails use actual event timestamps and targets. Reduced motion retains atlas key poses and static contact marks.

Four existing deterministic routes produced identical gameplay state at each tick against the deployed baseline, including enemy and plant HP, positions, economy, cooldowns, drops and projectiles. The 16 simulation checks include the contact-tick regression that ties the bite lunge and effect to actual damage.

A 30-second animation-frame sample on the assembled game began at the same late Đài Chớp setup with 28 plants and three enemies. Isolated Debian headless Chromium at DPR 1 measured median/p95 of 16.7/16.8 ms from 1,787 intervals at 1280×720 and 16.7/33.3 ms from 1,659 intervals at 1920×1080. The 1280×720 sample passed the 25 ms p95 desktop budget. Full-HD frame drops and physical device coverage remain limitations.

The 45-second reel opens with a matched Sân Mưa lane shown before and after. Both openings used pointer placement and the normal game clock. The Hầm Bơm and Đài Chớp clips replay the existing command history to prepare their starting positions and then run at the normal game clock. The clips cover Mũ Tím's run, Lan Sét's arc and Nấm Vá's heal after 0:10, Gai Cuộn's lash and the monsters' bites after 0:23, Keeper's phase change after 0:30 and Pod detonation after 0:37. The Canvas observer and combat event log confirm the matching pose rows and effects. Console and network checks passed in each capture. [Combat animation comparison](motion/combat-animation-comparison.mp4) · [Replay commands](../tests/retro-routes.json)

Lint, game and portal TypeScript, 35 Vitest tests, 15 Studio Node tests, 12 pack-validator tests, assembled Pages verification and 16 Midnight Greenhouse simulation checks passed locally. The assembled game browser suite covers the catalog route, saves, Sổ tay, audio, touch, fullscreen and high-DPR input, plus live Canvas windup, release and fixed reduced-motion poses. The candidate's live verification follows manual merge.

## GH-STAGE-MOTION-03

The deployed baseline was `a2cd2603653d45dd6933f43ec49781da6be13533` from PR #39. The Producer requested more character poses, particularly visible footfalls and reactions like the Chậu Giáp and Áo Mưa reference. [Baseline Pages verification](https://github.com/huynhngocsonuit2000github/ai-game-studio/actions/runs/46138300772/job/140960706623)

| Measure across the 12 characters | Baseline | Candidate |
| --- | ---: | ---: |
| Character-action sequences | 65 | 138 |
| Assigned atlas cells | 390 | 2,190 |
| Distinct visible frames | 375 | 2,149 |

Visible frame counts use the decoded WebP pixels. A frame must contain alpha, and identical pixels count once per character. The 5.73× increase applies to visible frames. The 73 added sequences include separate bite windup and recovery, strong impact, stun, limping, plant entrance and wilting, and the Keeper's phase-two gait.

The gait tracks each boot through contact, push-off, lift and the opposite step. Chậu Giáp brings a painted toe out from beneath the shield and tilts the shield at a block. Áo Mưa's boots take turns swinging forward. Plants bend at the fronds, petals or attack tip while their pots stay registered. Impact strength, armor blocks, electric insulation, roots, stun and defeats have state-driven poses. Reduced motion shows an authored key pose from each relevant sequence. Sổ tay lists each action in Vietnamese. [Offline atlas baker](../assets/source/motion/bake.py)

Four existing deterministic routes matched the deployed build on every simulation tick for positions, HP, attacks, projectiles, stock, drops, cooldowns and final result. The 48-second clip uses matched screenshots from running Đài Chớp at normal speed for the two comparisons. Later waves start from the existing replay command history and then run at normal speed. The reel shows Sân Mưa planting and attack, Đài Chớp bites and blocks, Keeper phase change and Pod detonation. [Animation reel](motion/expanded-character-animations.mp4)

The encoded cold title through Sân Mưa combat second 7 transferred 4,128,903 bytes, including eight atlases. The whole assembled game occupied 7,528,625 bytes. The 30-second late Đài Chớp rendering sample measured 16.7/16.8 ms median/p95 at 1280×720 and 16.7/33.3 ms at 1920×1080 in isolated Debian headless Chromium. The documented 1280×720 p95 target is at most 25 ms. Full-HD frame drops and physical-device coverage remain limitations.

Lint, portal and game TypeScript builds, repository tests, the 17 game simulation tests and 11 assembled Chromium browser tests passed locally. The live Canvas test counted changing Fern idle, windup and release frames and Walker gait and impact frames. The same actions displayed their fixed key frames under reduced motion. Candidate verification on the live Pages route follows manual merge.

## GH-STAGE-MOTION-04

The exact GitHub Pages deployment archive for `88c658dab38c26295b19afc95860e26cbb2a1cb9` was downloaded and verified against its published SHA-256. Chromium played Sân Mưa from the archive through the production project subpath, planted Dương Xỉ Nảy using the toolbar and tile, and observed the first Nấm Gác attacks. No asset HTTP or page errors occurred. Cloud could verify live deployment through the official job. The direct Pages URL returned a proxy 403 and shared Chrome did not initialize. [Published revision and route check](https://github.com/huynhngocsonuit2000github/ai-game-studio/actions/runs/46213259531/job/141193778444)

At a 2560×1440 CSS viewport and DPR 1.25, the deployed canvas upscaled the 104×104 Fern and Walker source cells to about 368×368 backing pixels. The normal-motion run drew 24 Walker gait frames and 16 Fern release frames during the first 11 seconds of combat. Under the simulated operating-system reduced-motion preference, it drew one frame for each of those actions. The player's operating-system and browser settings were not observed.

The revised atlas uses the native 156-pixel standard and 192-pixel Keeper pose plates. Each frame was decoded and checked for at least two transparent pixels at every border. The 2,190 assigned cells contain 2,151 distinct visible frames. The assembled game occupies 12,866,690 bytes. The full library's decoded atlas pixel estimate is 172,826,700 bytes; downloads and decoding are staged by first use. The runtime keeps the approved static pose for later actors if their sheet has not decoded yet.

At the same viewport and DPR, the revised Canvas drew four Walker gait poses, three Walker hit poses and three Fern release poses in reduced motion. Fern idle held one pose. The normal-motion run drew 24 Walker gait frames. The stills compare the same character scale. The first ten seconds of the reel compare the deployed and revised Sân Mưa in reduced motion. The last nine show a normal-speed Đài Chớp clip prepared from the existing route replay, including a shield hit, a root hit, a heal and a bite. [Character comparison](screenshots/sharp-character-comparison.webp) · [Gameplay comparison](motion/sharp-motion-comparison.mp4)

Cold title through Sân Mưa combat second 7 transferred 4,033,743 bytes and loaded the Fern, Pitcher, Bramble and Walker sheets. The Đài Chớp test confirmed that the shield carrier's sheet loaded by second 110 ahead of its first spawn at 126.

Two 30-second frame-time samples in isolated headless Chromium used the same late Đài Chớp fixture with 28 plants and three enemies, after required sheets had decoded. Median and p95 were 16.7 and 16.7 ms at 1280×720 over 1,698 samples, and 16.7 and 33.3 ms at 1920×1080 over 1,628 samples, both at DPR 1. The 1280×720 result met the 25 ms p95 budget. Physical-device performance remains unverified.

Portal and game TypeScript, lint, 35 Vitest tests, 15 Studio Node tests, 12 validator tests, all 18 game simulation tests, all 11 assembled game browser cases and Pages artifact verification passed locally. Direct verification of the revised build on Pages follows manual merge.

## GH-MOONWATER-01 v2

The 55 reviewed import paths match the single validated receipt. Runtime data is built from the approved original and Moonwater schedules, with assertions on original group identity and endpoints. All nine counts match the target. Wave-one groups, wave starts, speed, attack cadence and warning duration retain their authored values. Legacy Sân Mưa, Hầm Bơm and Đài Chớp use the original map geometry, decks and progress keys.

### Rank-one gameplay

| Stage | Scheduled | Core | Active seconds |
| --- | ---: | ---: | ---: |
| Sân Mưa, collector route | 97 | 2/3 | 266.07 |
| Sân Mưa, Fern route | 97 | 3/3 | 266.80 |
| Hầm Bơm | 126 | 3/3 | 279.77 |
| Đài Chớp | 171 | 3/3 | 323.00 |
| Đèn Đầu Ngõ | 117 | 3/3 | 269.87 |
| Luống Trong Sương | 128 | 3/3 | 274.17 |
| Hội Đèn Mây | 146 | 3/3 | 271.17 |
| Bờ Trăng Lên | 137 | 3/3 | 276.87 |
| Qua Hai Dòng Nước | 151 | 3/3 | 283.57 |
| Cá Kính Trỗi Dậy | 178 | 3/3 | 324.70 |

The four supplied routes pass on built content. The added Đài Chớp replay switches water at second 282 while Keeper's first warning is visible and lets the phase-two closure resolve. The six new routes use the suggested decks, with collectors feeding staggered Fern and Orchid placements, Lamp openings in fog and Anchor protection under tide. The exact legal commands for new stages and puzzles are in [moonwater-routes.json](../tests/moonwater-routes.json).

Initial rank-one trials repeatedly lost to the second-wave multi-lane pressure with the authored opening economy. The reviewed candidate leaves scheduled spawns and strengthened hostile stats at their targets. Opening support in Ánh Hạt scales by stage.

| Stage | Starting stock | Opening ambient credit | Later ambient credit |
| --- | ---: | ---: | ---: |
| Đèn Đầu Ngõ | 170 → 235 | 28 → 55 for 6 drops | 16 |
| Luống Trong Sương | 195 → 315 | 28 → 68 for 6 drops | 16 |
| Hội Đèn Mây | 215 → 415 | 28 → 100 for 9 drops | 16 → 24 |
| Bờ Trăng Lên | 205 → 270 | 28 → 55 for 6 drops | 16 |
| Qua Hai Dòng Nước | 240 → 360 | 28 → 68 for 6 drops | 16 |
| Cá Kính Trỗi Dậy | 265 → 405 | 28 → 83 for 9 drops | 16 → 24 |

Cá Kính first warns after the phase-change pose has played for 1.3 seconds. Subsequent dives retain the 13-second cadence and each lane-change tell lasts 1.8 seconds. The rank-one route exercises both phases, adjacent-lane selection and actual surfaces. The puzzle seeds retain their original economy and rank-one cards. Ranged fog defeat, a buffed foe stopped before biting, six seconds of protected flood and a real adjacent arc all pass the four puzzle routes.

### Evidence status

Local strict TypeScript and 35 simulation checks passed. The checked routes cover manual stage pressure, legal rank-one placements, both bosses' telegraphs and cleanup, early victory records, puzzle separation, legacy credits, all nine rank costs and caps, invalid ledger reads and denied writes. The browser, performance and artifact checks below use the configured Pages project subpath. Producer acceptance and merge are pending. A direct request to the public revision marker was blocked by HTTP 403 from Cloud.

### Browser tests and artifact

| Requirement | Observation |
| --- | --- |
| MW01, MW09 | The canonical Pages assembly served the game via Game Library and direct entry at `/ai-game-studio/games/midnight-greenhouse/index.html`. The fresh browser campaign used every next-stage action, reached Trăng soi nhà kính, reloaded all nine earned levels and returned to Game Library. Asset and console observations were clear on those routes. The candidate keeps 32 calibrated tiles and Chrome fullscreen. |
| MW02, N1 | All nine stages passed with legal rank-one simulation routes and browser DOM actions. Browser time was accelerated for the whole-campaign regression. Đèn Đầu Ngõ and Bờ Trăng Lên also won at normal speed with 3/3 Hạt Tim, respectively 4:30 on 1280×720 Chromium and 4:37 on emulated 844×390 touch. The two Sân Mưa replays produced 2/3 and 3/3 core. |
| MW03, N3 | Same-origin Chromium rollback to the exact `9218e5e` game showed the original three levels and preserved the original save bytes and ranks ledger. Returning to Moonwater restored the purchased rank. Two real tabs queued the same expected-rank buy and charged 18 once. Unit checks cover denied writes, corrupt ledgers, missing predecessors, legacy/retro overlap, 378 maximum entitlement and no replay or puzzle rewards. |
| MW04, MW05, MW06 | Source-stage routes and focused tests cover the fog reveal and tunnel surface, actual tide slowdown and Anchor recovery, cap on arc transfers, eligible damage, drum, Parasol, carrier cleanup and scaled hatch, Skater and both Cá Kính phases. The boss route shows adjacent lane choice, fixed 1.8-second signal and real surfaced position. |
| MW07 | The built manifest registers 54 clips across the nine new units. Canvas traces from actual games recorded multiple frames in the emitted pose rows, including Lamp pulse, Digger tunnel and surface, Skater glide, Conductor spark, and Cá Kính walk, signal, dive, surface, bite, phase, hurt and fall. Its restrained state is covered by a real Gai Cuộn slow in the simulation test. Full, frozen and essential motion paths keep gameplay time and controls. |
| MW08 | All four puzzles passed and failed with normal browser buttons under a controlled clock. A focused dry-foot case clears every enemy with full core and still fails the unfulfilled protection objective. Retrying creates a fresh board and placement count. |
| N2, N4 | Verified title, map and prep entry, six different deck slots, locked plants and the loan rule. The rank purchase persisted across reload. Sân Mưa's Bình Hứng Mưa at Bậc 2 deposited 20 Ánh Hạt. Snapshot tests verify real hit amounts at all three Fern ranks and scaled Anchor health. Puzzles use their base stats. |

The normal assembled test suite builds a standalone ZIP into the browser evidence artifact and tests its integrity and 13 included scenarios. Its contents record the PR head and the checkout revision tested by GitHub Actions. The standalone entry uses a local HTTP server as described in its PLAYTEST.txt.

### Motion clips

- Vườn Đom Đóm at 1920×1080 shows Đèn reveal, Nấm Đào surfacing, Nấm Dù absorbing a real lob and Nấm Trống's mallet. [Grove combat](motion/moonwater-grove.mp4)
- Mương Trăng at 844×390 shows a tide warning, real flooding, Skater glide, Anchor bracing and a separate Tia Sét Qua Hai Luống fight with a real cross-lane transfer. [Canal combat](motion/moonwater-canal.mp4)
- Cá Kính shows approach, phase transition, warning and submerge, adjacent-lane surface, contact, and defeat. The first part of each replay was advanced to the sample window before the live browser recording. [Boss combat](motion/moonwater-koi-combat.mp4)
- The nursery recording shows the price and numeric preview, confirmed purchase, browser reload, restored rank and the actual 20-credit drop in Sân Mưa. [Nursery purchase and payout](motion/moonwater-nursery.mp4)

### Frame time and transfer

Measured display-frame intervals on Cloud Chromium during the same late Đài Chớp window, simulation seconds 267–298 including prep, with each revision's legal route. Both used the same software environment with other candidate checks running on the host.

| Browser viewport | Main `9218e5e` p95 | Moonwater p95 |
| --- | ---: | ---: |
| 1280×720 | 33.3 ms | 16.8 ms |
| 1920×1080 | 50.0 ms | 33.4 ms |

The separate emulated touch Bờ Trăng Lên run measured 16.8 ms p95 in its late section. Cá Kính measured 33.4 ms p95 while recording the late fight at 1280×720. The new media adds 4.50 MiB over the existing sharp assets, with original first-stage media loaded independently. The complete runtime is 16.90 MiB against the older 15 MiB target. Physical Android, Firefox, Safari, assistive technology and a subjective audio mix check are pending. The recordings use Chromium.

### Deployment and acceptance

PR #42 is the review route. Candidate build and checks are tracked there. The approved public development preview follows manual merge. The direct live marker request returned HTTP 403 from Cloud, and no Moonwater deployment is recorded. Producer playtest acceptance and final release remain pending.

## GH-GRAPH-01

Baseline `1bfd58a2773a8410d64ec2867c2e196cf5a17f90`. Candidate runtime and tests `4e82e5972d6e162dc431988726a1ee6bb95cceec`. The PR carries the review SHA and the Actions run identifies the assembled merge revision. The canonical test route was `/ai-game-studio/games/midnight-greenhouse/index.html` from `deployment/dist`.

| Requirement | Result | Evidence |
| --- | --- | --- |
| Entry and regression | PASS | A fresh profile won Sân Mưa with three stars in 266.07 simulation seconds using the normal controls and a 4× browser frame clock. Giải Đố showed four standard puzzles and four trajectory trials. The locked menu and a legacy-save unlock were also tested. Existing campaign, puzzle and nursery data remains readable. |
| Parser and trajectory | PASS | Unit tests cover token, length, depth, syntax and domain bounds, both decimal marks, powers, constant division, ascending collision order, tangency, tied stops, early exit and pot collision. |
| Gameplay | PASS | All four authored trials won through the desktop controls at normal speed. Checks cover invalid input, no firing while editing, empty ammo, last-shot delay, pot failure and example, retry, next/return and phase reset. Both split orders also pass simulation. |
| Touch and accessibility controls | PASS | Chromium emulation at 844×390 and 390×844, DPR 2, exercised the curve chips, mobile typing, pause and resume, visibility handler, reduced motion and fullscreen. No page overflow occurred in the default curve layout at either size. Desktop at 1280×720 exercised keyboard Enter and Space, hints and coordinate assist. |
| Storage | PASS | Reload retained four IDs and the existing 34 Hạt Ươm balance. Bad or blocked trajectory storage preserved corrupt bytes and in-session play. A write-denial unit case kept the earned ID in memory. |
| Playable artifact and clip | PASS | The standalone review ZIP is generated by the game Pages test and included in the PR workflow's browser evidence. Extract the ZIP and follow PLAYTEST.txt. Its files come from canonical Pages assembly. The real Chromium recording shows a shot stopped by the pot, the successful curve, and both Cá Kính phases at normal speed. [Gameplay MP4](motion/graph-shots.mp4) |
| Public Pages baseline | PASS | The deploy job separately verified the exact Moonwater marker and HTTP 200 for the game. [Baseline Pages job](https://github.com/huynhngocsonuit2000github/ai-game-studio/actions/runs/46229136578/job/141242836121) |
| Live gameplay, candidate deployment | BLOCKED | Direct live marker and game-route requests from the Cloud environment returned HTTP 403. Candidate live verification awaits the Producer's merge. |

Local commands include `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `python3 -B -m unittest discover -s scripts/tests -p test_game_pack.py`, and `pnpm --filter @studio/midnight-greenhouse typecheck` and `test`. The game suite passed 43 checks. Artifact commands were `pnpm build`, `pnpm assemble:pages`, `pnpm verify:pages` and `node scripts/game-state.mjs`. Browser commands were `pnpm exec playwright test` with `STUDIO_TEST_ASSEMBLED_PAGES=1 STUDIO_PAGES_BASE_PATH=/ai-game-studio/`, and `pnpm exec playwright test --config games/midnight-greenhouse/playwright.config.ts` on the same artifact. The 10 portal and 19 greenhouse browser cases passed. Scope was checked with `node scripts/check-change-scope.mjs` and the full baseline and candidate SHAs. Catalog preflight found no changed private playable games.

The initial hosted Chromium 159 run found 28 px of overflow at 390×844. The compact control layout now places field labels inline and the fraction chips alongside the coefficient. The viewport assertion waits for the layout to settle after rotation. After the change, local Chromium 156 fit both requested viewports and fit 390×844 at root font sizes from 16 to 19 px. [Initial hosted browser run](https://github.com/huynhngocsonuit2000github/ai-game-studio/actions/runs/46368875101/job/141680830112)

The assembled runtime is 17,772,026 bytes (16.95 MiB). This feature reuses the original runtime media. The Moonwater baseline already exceeded the older 15 MiB total-runtime target. Physical devices, Safari, Firefox, assistive technology and Producer acceptance remain pending.

## GH-GRAPH-02

The baseline is `abd774a7da958504197ccd5b895cb8d0eb7a0f2d`. The deployment job verified that exact SHA and HTTP 200 for the game. The separately downloaded `github-pages` artifact matched SHA-256 `7ae2d2e0eec120b6a3e88bf1aa6cbfaad026058816019a604bb8887c0deb70e4` and cleared Vòng Qua Chậu Gốm through the real map. A direct Cloud request to the live host remained blocked. [Deployed baseline](https://github.com/huynhngocsonuit2000github/ai-game-studio/actions/runs/46371687219/job/141693439457)

| Area | Acceptance evidence |
| --- | --- |
| Campaign styling and monitor layout | The true playfield increased from 843×461 to 1528×769 at 1920×945. It uses the original Mương Trăng art, the existing paper notebook, terracotta buttons and familiar HUD badges. Verified fit at 1280×720 and 1920×945, with an extra 2560×1260 zoom-equivalent observation. [Desktop](screenshots/graph-interface-desktop.webp) |
| Phone layouts | The game fits the viewport at 390×844 and 844×390 in Chromium touch emulation. The notebook goes below the field in portrait, and curve keys, formula entry and fullscreen remain reachable. [Portrait](screenshots/graph-interface-portrait.webp) · [Landscape](screenshots/graph-interface-landscape.webp) |
| Challenge and entry | One Sân Mưa win exposes four groups and 16 trajectory trials alongside the four standard puzzles. The new groups add 109 authored locations, pot hazards, two symmetric tangent shots and a three-phase boss. Real browser routes exercise the 16 reference solves through the formula field, plus invalid tangent, target counts and next/return. [Grouped menu](screenshots/graph-interface-menu.webp) · [Advanced routes](../tests/graph-advanced-routes.json) |
| Formula and save | Unit checks enforce radians, pi, origin, allowed operators, bounded samples and tangent continuity. Original completed IDs and the separate version-one progress key remain compatible. |

Commands include `pnpm lint`, `pnpm typecheck`, `pnpm --filter @studio/midnight-greenhouse typecheck` and `test`, `pnpm test`, `pnpm build`, `pnpm assemble:pages`, `pnpm verify:pages` and `node scripts/game-state.mjs`. Browser checks run on the project subpath with `pnpm exec playwright test` and the greenhouse Playwright config. Hosted CI and producer playtest are tracked in the follow-up PR.

## GH-ADVENTURE-01

| Requirement | Result | Evidence |
| --- | --- | --- |
| Current main and attachment integrity | PASS | Main and the ZIP pin match at `e9d6a1f4163eb1c0e74bd6eebc9fdc3d51b127d6`. Verified both uploads, all three uncompressed sizes and SHA-256 values, ZIP paths and member types, and clean scoped checkout with zero replacements or collisions. |
| Trusted ZIP import | BLOCKED | The original v1 manifest fails the pending publication evidence check and declares destinations outside the allowed roots. A byte-preserving proposal under `design/greenhouse-expedition/` passed diagnostic staging. Producer approval for the new pack and destinations is pending. [Checkpoint and exact digests](../production/PROGRESS.md#gh-adventure-01--adv-10-import-checkpoint) |
| ADV-10 and technical G2 | BLOCKED | Approved import is a prerequisite for the E01–E02 candidate, its reward and save tests and its combat footage. |
| ADV-20 | BLOCKED | Requires a passed ADV-10 technical G2 and a Producer decision for the exact slice. |
| ADV-30 | BLOCKED | Depends on ADV-20. End-to-end adventure regression, performance and final release verification are pending. |
| Baseline build, lint and deterministic checks | PASS | On `e9d6a1f4163eb1c0e74bd6eebc9fdc3d51b127d6` with Node 24.22.3 and pnpm 11.25.0, Studio lint, both typechecks, 50 Studio tests, 12 Python pack tests, 45 game tests, canonical Pages assembly, Pages verification and game-state validation passed. The baseline greenhouse packaged 109 files totaling 17,787,699 bytes. SHA-256 of served `content.json` was `2f65aa932fcf574fe465eaf62296853344323d1f23db85c996fd3e03c2dc1853`. |
| Baseline deployment | PASS | The main deploy workflow reported successful marker and HTTP verification for the pinned revision on 30 November 2026 at 17:36 ICT (10:36 UTC). A direct marker request from this Cloud shell returned HTTP 403. [Production deployment job](https://github.com/huynhngocsonuit2000github/ai-game-studio/actions/runs/46400187309/job/141789296746) |
| Live gameplay and G4 | BLOCKED | Cloud could not access the live marker. Existing build validation was local. The adventure's G4 and post-merge live gameplay checks are pending. |
| Baseline Pages browser smoke | PASS | Chromium 156 passed 20 game checks and 10 portal checks under `/ai-game-studio/`, including campaign entry and planting, existing saves, Nursery purchase persistence, six-slot Moonwater prep, standard puzzles and all 16 Graph trials. The baseline standalone review ZIP passed its archive and served-content checks, with SHA-256 `95c3521a7b5ae443e44f7807a3305abfab972472392214502b96eb228d339ba3`. |

### GH-ADVENTURE-01 ADV-10 candidate

The assembly was tested under `/ai-game-studio/` using Chromium 156 on Linux, Node 24.22.3 and pnpm 11.25.0. Source base is `e9d6a1f4163eb1c0e74bd6eebc9fdc3d51b127d6` and the runtime candidate is `1947b535731da491581fa00e8c476afada2c6bca`. An independent game build from that commit matched the served private game tree byte for byte.

| Requirement | Result | Evidence |
| --- | --- | --- |
| Revised ZIP and trusted scope | PASS | Producer-approved v2 passed the trusted base validator with three additive destinations and zero replacements. All installed hashes match. The trusted Git scope checker classified the branch as `midnight-greenhouse`. |
| Entry, deck and Keeper | PASS | Fresh browser shows the Sân Mưa unlock hint. An existing Sân Mưa win exposes E01 with E02 locked. Removing a card prevents launch, the suggested deck restores six slots and a loaned Lựu Cầu Chì stays at rank one. Gác Mầm accepts K only after prep and only while a card is cooling. Checked invalid use and exact 3 s reduction, 42 s cooldown and terrain reset in unit tests. [Map](screenshots/adv10-adventure-map.webp) |
| E01 Sân Gạch Nứt | PASS | Four authored waves with 54 required enemies. All rank-one cards, 3/3 Hạt Tim and full normal-speed browser victory in 5444 combat ticks (3:01.47). The run broke Cột Gốm and chipped, stripped and killed Kén Sành. First-clear receipt showed 14 Mảnh Mầm, 12 XP and the Dương Xỉ recipe. [Cột Gốm](screenshots/adv10-exp-courtyard-columns.webp) · [Receipt](screenshots/adv10-exp-courtyard-reward.webp) |
| E02 Luống Bị Khoan | PASS | Four authored waves with 64 required enemies. Normal-speed browser victory in 5852 combat ticks (3:15.07) with 3/3 Hạt Tim earned 16 Mảnh Mầm, 14 XP, the Nụ Gương recipe and the 4-shard mastery. [E02 receipt](screenshots/adv10-exp-burrow-reward.webp). The loaned Dương Xỉ started the match at rank three. Bọ Mũi Khoan displayed separate origin and landing circles. Tests resolved both a valid jump and a Bramble interrupt during the 1.2 s tell. [Drill cue](screenshots/adv10-exp-burrow-drill.webp) · [Gameplay clip](motion/adventure-adv10-combat.mp4) |
| Receipt, Nursery and save isolation | PASS | Browser opened Ấn Tiến Hóa from the E01 victory, saw the 14-shard balance, then verified the legacy Xưởng Ươm still gave Dương Xỉ rank one. Next opens E02 with the recipe loan. Reload retained both records, 34 Mảnh Mầm, 26 XP and byte-identical legacy progress. Four additional shards came from E02 mastery. Separate two-tab Chromium checks gave one receipt and one mastery award through Web Locks. Unit checks cover denied writes, corrupt versions, invalid unlock order, later mastery and repeat wins. Browsers without Web Locks show a read-only ledger status. |
| Presentation, controls and pause | PASS | Gameplay captured over 20.95 s at 960×540 from the live fixed-step battle. It shows articulated gait, contact attacks, drill markers, emergence, shell impacts and shot timing. Checked Vietnamese Sổ tay enemy and Keeper entries. Chromium tests covered 390×844 navigation, 844×390 touch and 1920×1080 with keyboard and reduced motion. Pause froze the clock and the controls fit each landscape viewport. [Touch](screenshots/adv10-adventure-touch.webp) |
| Production Pages and original modes | PASS | Assembly and manifest/game-state checks passed with canonical registry and production flags. Baseline entry HTML, campaign, Nursery and Sổ tay data, art and audio match by bytes. Nine campaign stages, four standard puzzles and 16 Graph Shots trials passed the existing checks. All 30 browser checks passed on the canonical assembly. Lint, Studio and game typechecks, 50 Studio tests, 12 pack tests and 51 game unit/simulation tests passed. |
| Private artifact | PASS | Game tree hash `027109c6e76b76206768ab0bab788ec108168fdd2ee8c399cb99f99cdbe73fa0` from sorted per-file SHA-256 output. Standalone ZIP SHA-256 `f82f769ff8332f66653466fa818609974b9ee536691cfd85db8f7820bdd0d3ea`. ZIP integrity, entry, touch, keyboard, pause and reduced-motion checks passed from the extracted copy. The private game build is 17,840,465 bytes over 112 files. The incremental uncompressed size over the pinned baseline is 52,766 bytes with identical art and audio assets. |
| Technical G2 | PASS | The two playable rooms, ordinary controls, state-driven animation and immediate repeat-safe reward flow passed the checks above. |
| Producer G2 and ADV-20 | BLOCKED | Human playtest and exact-slice decision are pending. The remaining rooms, two dungeons, Keeper kits, purchases and boss encounters start at ADV-20. |
| ADV-30, G4 and live rollout | NOT_RUN | Finale balance, boss performance, physical devices, human audio review and post-merge live gameplay await later gates. |

For a private playtest, check out `1947b535731da491581fa00e8c476afada2c6bca` with the locked workspace dependencies and build the archive from the assembled game.

```sh
pnpm build
GREENHOUSE_ADVENTURE_PREVIEW=1 pnpm assemble:pages
node games/midnight-greenhouse/tests/playtest-artifact.mjs \
  deployment/dist/games/midnight-greenhouse /tmp/Midnight_Greenhouse_ADV10.zip
```

The extracted ZIP includes HTTP launch instructions. The [normal-speed runner](../tests/adventure-playtest.mjs) drives the private Pages artifact and takes about seven minutes. It begins from a valid imported-style Sân Mưa record and wins both adventure rooms through ordinary controls. Its `--smoke` switch checks touch, pause, keyboard and reduced motion. The preview flag is for the Producer build. Canonical Pages uses the default build flags.

### GH-ADVENTURE-01 public Pages preview

Trusted main is `602ded5af434a36a9f36fa49f2e56d1552ed1a5a`, the merge of PR #45. The GitHub deploy job verified its Pages marker and HTTP routes. The deployed configuration builds without the old opt-in flag. Rebuilding that revision confirmed why Phiêu lưu was absent. The entry lacked the feature marker and the build omitted `adventure.json`. [GH-D09](../production/DECISIONS.md#gh-d09--e01e02-public-pages-preview) authorizes E01–E02 in the public development preview.

| Requirement | Result | Evidence |
| --- | --- | --- |
| Canonical packaging | PASS | Built and verified the assembled Pages artifact under production defaults from the scoped publication change. The game entry loads exactly `exp-courtyard` and `exp-burrow`. The packaged review ZIP contains the same campaign and adventure data served over HTTP. |
| E01 and E02 gameplay | PASS | The entire assembled game tree matches the normal-speed ADV-10 test artifact at `1947b535731da491581fa00e8c476afada2c6bca` by bytes, including both room configurations, renderer, assets and save logic. Its sorted per-file SHA-256 listing hashes to `027109c6e76b76206768ab0bab788ec108168fdd2ee8c399cb99f99cdbe73fa0`. [Full ADV-10 route and receipts](#gh-adventure-01-adv-10-candidate) |
| Pages entry and compatibility | PASS | The Chromium packaging test loaded the two-room artifact under `/ai-game-studio/` with zero HTTP or browser errors. A fresh profile shows the Sân Mưa lock hint. A valid legacy win opens Phiêu lưu from Bản đồ, retains nine original campaign entries, keeps E02 locked until E01 and launches E01 with six cards and 54 enemies. [Pages regression test](../tests/pages.spec.ts) |
| Live Phiêu lưu verification | NOT_RUN | The publication candidate awaits manual merge. GitHub Actions verified the preceding main revision at 20:49 ICT on 2 December 2026. Direct live access from Cloud returned a proxy error. [Previous deployment](https://github.com/huynhngocsonuit2000github/ai-game-studio/actions/runs/46893860322/job/143510964349) |

Rollback is a scoped revert of this PR followed by the normal Pages verification. The existing game route and save format remain compatible. The adventure key is separate and retains its progress across a rollback.

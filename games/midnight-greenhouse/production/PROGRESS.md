# Production checkpoint

Game `midnight-greenhouse` · Batch `GH-THREE-LEVELS` · Pack `midnight-greenhouse-gh-three-levels-v1`.

**S03 historical handoff / GH-30.** Technical G2 passed for Sân Mưa. Producer G2 acceptance is pending. Runtime candidate `5b34762f240f93e8b1b4892fd116430d9e7e3dea`, on `midnight-greenhouse/gh-three-levels` and [draft PR #35](https://github.com/huynhngocsonuit2000github/ai-game-studio/pull/35). This checkpoint adds evidence on that branch. The playable runtime is identical to the listed candidate.

Approved campaign scope is Sân Mưa, Hầm Bơm and Đài Chớp, six plants, five regular enemies and one boss. The current build opens Sân Mưa with its four starter plants and four enemy types. Both later encounters remain designed and gated. G0, repository asset rights and the pending G2/G4 and Pages decisions are in [DECISIONS.md](DECISIONS.md).

## S00 — GH-00 — Import

Trusted `origin/main` fetched and verified at `2fef3a8e97ae219767bad273bd67ea6724408306`, matching the preparing base. Exact game ID and folder were absent. The attached ZIP was received in full (7,455,687 bytes). SHA-256 `de9d9f0cdf4c9000680a3285dbeb064ede21d4b2a215b05f40160ba4c4af161b` matched the separately supplied approval. The trusted validator passed. Isolated before/after review found 54 additive destinations, zero replacements, no missing assets and no packaged executable configuration. The manifest, asset register and Producer approval agree on rights for the original supplied media. Raw ZIP, external approval and validator receipt are outside Git. Game AGENTS was created from the Studio template.

## S01 — GH-10 — Playable loop

G1 technical PASS. Strict TypeScript and Canvas 2D use the existing workspace tools. Deterministic 30 Hz wave simulation, 20-second prep, four lanes, calibrated layout coordinates and exact Sân Mưa timing. Card placement/removal, economy, cooldown, attacks, damage, victory, defeat and retry passed the [simulation and browser evidence](../reports/QA_REPORT.md#sân-mưa-candidate). No gameplay test controls are present in the built UI or data.

## S02 — GH-20 — Art and controls

PASS at desktop and touch-emulated minimum landscape viewports. Used the supplied raincourt painting, isolated sprites and aligned anchors, visible range and route previews, meaningful attack cues and Vietnamese HUD. Iterated on the compact placement of the threat forecast and reverified first and last valves and the outer tile. Portrait hint and settings remain operable. See [desktop](../reports/screenshots/s03-raincourt-desktop.webp) and [touch](../reports/screenshots/s03-raincourt-touch.webp) evidence.

## S03 — GH-30 — Technical G2

Two different openings cleared all six waves at normal speed with 3/3 Hạt Tim. Collector-first took 7:09.867 of combat with two stars. Two-Fern-first took 7:13.400 with three stars and a three-target wet Orchid chain. The no-defense run defeated the core and a normal Retry reset all transient gameplay. Browser reload retained the winning record and audio/motion settings. The packaged score, rain and delayed Orchid cue advanced with strict autoplay after a user gesture. The Web Audio repair is covered by the new browser regression test. Human audio and balance acceptance are pending. The original tuning is retained. Both clears could accumulate sizable stock after establishing several Ferns and collectors.

The exact-candidate trusted catalog preflight passed all 36 browser checks under the Pages project subpath, including temporary catalog launch, direct entry and portal return. The final scope check passed against refreshed main at `3d4624d018a4b69ec47a74bb042c887376b25e84`. The intervening change was confined to Monster Survivor. The packaging path produced and verified a 1.19 MiB standalone ZIP and records the exact candidate and tested checkout inside. The canonical release artifact excludes the game. There are no tracked shared, lockfile, registry, workflow or sibling-game changes. See [QA evidence](../reports/QA_REPORT.md#sân-mưa-candidate) for report and commands.

Remaining G2 device evidence includes real mobile, Firefox/Safari, real tab switch and listening for loop transitions. Full campaign timing, progression, pump closures, boss phases/locks and late-game performance wait for S04–S05. Pages registration, live publication and G4 require separate approval. No live deployment claim.

Historical next task was GH-41 after a Producer decision. Continue S04–S05 on the same branch and draft PR. Test Hầm Bơm pump/immune pressure and Đài Chớp boss lock dodge and completed locks before full-campaign verification.

## S04 resumption

Trusted main refreshed at `3d4624d018a4b69ec47a74bb042c887376b25e84`. Existing draft head `7f848b795938d34deb9b154a7929054f7dad4170` and the validated import remain the basis of this game-local batch. GH-D05 defers human G2 for this batch. GH-41 and GH-42 are implemented. GH-50 verifies the assembled campaign and the scoped PR.

## S04 — GH-41 and GH-42

The three-level build uses the approved arenas, wave timings, five ordinary opponents and Keeper. Hầm Bơm uses independent timed pump closures, armored and shock-immune pressure, Nấm Vá and wet Rêu Thành recovery. Đài Chớp adds the arming and single-use blast of Lựu Cầu Chì, two boss phases, targeted warnings, rerouting before closure and late cleanup. Campaign progression, map, replay, separate records and the skippable finale share the original local save keys. The contiguous-win check preserves valid S03 saves.

The 13 game tests cover the new simulation rules and both new authored clear routes. Five focused browser tests from the production layout passed, including a valid S03 save, locked stage access, denied storage, new seed decks and keyboard placement. The [S05 report](../reports/QA_REPORT.md#three-level-candidate) records the broader verification and points to exact-head runtime, timed plays and hosted checks on PR #35.

## S05 — GH-50

The game remains game-local and private to the temporary catalog. Candidate review requires all three end-to-end clears and green CI. The [PR verification record](https://github.com/huynhngocsonuit2000github/ai-game-studio/pull/35) carries those results, current head and the standalone three-level archive. Physical mobile, Firefox, Safari, assistive technology and subjective audio review are separate checks. Producer retains merge, Pages registration/publication and G4.

## GH-RETRO-01 v2

Trusted GitHub main was refreshed at `e25dbe3c78a4ef45105bb444e9c55fc088f079f6` (PR #35 merged and public development registration in PR #36). The user-supplied ZIP contained 12,069,094 bytes and matched the external SHA-256 `9e526d783071e163a1d386d5840fe54eb60df197c59441e4cba062bf78ab7603`. The validator staged 54 additive destinations, with zero replacements and zero missing assets. All imported files matched the staged hashes, and every asset had cleared rights. The branch originated at the pinned main with no earlier refresh work. The raw attachment, approval and single validator receipt are kept outside Git.

[GH-D06](DECISIONS.md) authorizes the game-local refresh and public development preview after manual merge. The registry entry and release workflow are inherited from main. The attachment documents prior live inspection at the baseline SHA. The Cloud shell's direct Pages marker request returned a proxy 403, so that historical inspection is kept separate from candidate verification. See the [feature brief](../design/retro/FEATURE.md) and [retro QA](../reports/RETRO_QA.md) for the implementation and acceptance evidence.

## GH-STAGE-MOTION-01

Trusted GitHub main and the approved pack baseline matched at `f854b0055ed66c5a53e9cf100a1cf58d97f7cfce`, the merge of PR #37. The 36,506-byte upload matched SHA-256 `39265dc35c25b0bf8e628a13bdb9163f99b655f4a176607ac81539576bfe1994` for pack `midnight-greenhouse-gh-stage-motion-01-v1`. The repository validator passed in an isolated checkout. The review covered the additive fix brief and six approved CSS, source and test replacements. No runtime asset imports were required. The original ZIP, separate approval and receipt were kept outside Git.

The runtime candidate is `f5dc55b36f7c2ea1e31a4fdf26873f92790d34d8`. Integration review added portrait header wrapping, retries for failed atlas downloads and canvas redraws after DPR changes. Campaign tuning, hit geometry and storage keys are inherited from the approved baseline. [Fix brief](../design/stage-motion/FIX.md) · [Candidate QA](../reports/QA_REPORT.md#gh-stage-motion-01)

The baseline Pages workflow recorded the pinned SHA and HTTP 200 for the catalog and game on 28 November 2026 at 14:26 ICT. The direct Pages request from this environment was blocked. Producer playtest, manual merge and live candidate verification remain pending. After merge, compare the served marker to the actual merged SHA and independently check catalog or direct entry, planting, character motion and fullscreen. [Baseline deploy job](https://github.com/huynhngocsonuit2000github/ai-game-studio/actions/runs/46120538522/job/140905950219)

**Candidate ready.** The canonical Pages assembly passed all 47 browser checks. A fresh normal-speed run cleared Sân Mưa and Hầm Bơm with three stars each and Đài Chớp with two stars. The ending, records after reload, fullscreen, Sổ tay, and standalone ZIP passed. Late Keeper play measured 16.8 ms p95 at 1280×720 and 33.4 ms at 1920×1080 on the Cloud Chromium host. See the [QA evidence and limitations](../reports/QA_REPORT.md#gh-stage-motion-01).

## GH-STAGE-MOTION-02

Producer feedback from the deployed Đài Chớp battle asked for noticeably more movement and attack animation for plants and enemies. Trusted main was `e8bab8048ca21ed2a322bd5ace41b1711aec7d21`, the merge of PR #38. GitHub Actions observed that exact Pages marker and HTTP 200 for the game on 28 November 2026 at 17:01 ICT. Direct Pages access from Cloud returned a proxy 403. [Baseline deployment](https://github.com/huynhngocsonuit2000github/ai-game-studio/actions/runs/46132403220/job/140942540031)

The candidate uses the original pose sheets with stronger upright-body deformation, attack anticipation and follow-through, distinct enemy strides and event-driven contact effects. Four deterministic clears matched the deployed baseline on every tick for HP, positions, stock, cooldowns, projectiles, and the final result. [QA and combat comparison](../reports/QA_REPORT.md#gh-stage-motion-02)

**Candidate ready.** The assembled-stage combat clips, 16 simulation checks and all 11 game browser cases passed locally. The 1280×720 late-wave frame-time run stayed within the desktop budget. The clip and recorded bench include the full-HD scene. Manual merge and candidate Pages verification remain pending.

## GH-STAGE-MOTION-03

The Producer asked for at least five times the visible animation detail, including clear foot contacts and individual hit reactions, using Chậu Giáp and Áo Mưa as pose references. Trusted main was `a2cd2603653d45dd6933f43ec49781da6be13533`, the merge of PR #39. GitHub Pages reported the exact marker and HTTP 200 for the game at 18:16 ICT on 28 November 2026. [Baseline Pages verification](https://github.com/huynhngocsonuit2000github/ai-game-studio/actions/runs/46138300772/job/140960706623)

The source art produces a 12-character library of registered foot, shield, crown, windup, hit, and recovery poses. The first 65 action sequences were expanded, and 73 character-specific sequences were added. Combat uses these poses on the same simulation ticks as damage, movement, and recovery. Sổ tay previews the expanded library. [QA and visual evidence](../reports/QA_REPORT.md#gh-stage-motion-03)

**Candidate ready.** The clip shows both referenced enemies before and after plus actual plant shots, bites, blocks and phase changes. The library has 2,149 distinct visible frames, 5.73 times the baseline count. All 17 game simulation checks and 11 assembled browser cases passed locally. Manual merge and candidate Pages verification are pending.

## GH-STAGE-MOTION-04

The Producer reported blurry characters and too little visible motion on the live game. Trusted main was `88c658dab38c26295b19afc95860e26cbb2a1cb9`, the merge of PR #40. The Pages deploy job observed that exact marker and HTTP 200 for the game at 09:03 ICT on 29 November 2026. The direct Pages request from Cloud was blocked and the shared Chrome connection could not initialize. The official deployment archive was downloaded, matched SHA-256 `1ca0e7cbdc1039c90f60cb5200dfd0a04c2784aa6aa9e75943b53ffc53bed5a6`, and was played in local Chromium. [Baseline deploy job](https://github.com/huynhngocsonuit2000github/ai-game-studio/actions/runs/46213259531/job/141193778444)

The candidate bakes the same actions from the native-resolution approved poses, packs them with transparent gutters, and makes movement and reactions readable at gameplay scale. Reduced motion keeps a few key steps and attacks while stopping idle animation. Atlas loading stages later assets before their first use. [QA](../reports/QA_REPORT.md#gh-stage-motion-04)

**Candidate ready.** Local QA confirmed the high-resolution sprite plates and the four gait and three attack poses in reduced motion. All 18 game simulation and 11 assembled browser cases passed. Manual merge and live Pages verification remain pending. [Before-and-after stills](../reports/screenshots/sharp-character-comparison.webp) · [Gameplay comparison](../reports/motion/sharp-motion-comparison.mp4)

## GH-MOONWATER-01 v2

The 16,413,258-byte upload matched SHA-256 `28729341dece40576d37aaea8aeef202d87da430aabd73caa3e5fa675b09cdce`. The trusted validator passed at the exact pinned base `88c658dab38c26295b19afc95860e26cbb2a1cb9`. Its isolated staging result contains 55 additive paths and zero replacements. The attachment, external approval and receipt are outside Git. No matching PR or remote branch was found. The implementation reconciled the additive paths against trusted main `9218e5e6aba447d684940b32faeb0dec2498005c`, which already contains the sharp combat change from PR #41.

[GH-D07](DECISIONS.md) records the scope and preview rights. Nine scenario pressure projections, four fixed-rank puzzles, Moonwater terrain, nine new motion atlases and the nursery ledger are integrated. The four supplied rank-one routes and the six new stage routes are legal successful simulation replays. Technical browser evidence and hosted candidate checks are tracked in [QA](../reports/QA_REPORT.md#gh-moonwater-01-v2). Manual merge remains pending. The direct Pages marker request from Cloud returned HTTP 403, and the deployed Moonwater revision has not been observed.

Local testing cleared all nine campaign stages and all four puzzles through the browser UI. The 35 simulation tests and the existing assembled browser suite cover the rank ledger and legacy rollback, lane mechanics, the original sharp motion, fullscreen and the new combat. The canonical artifact includes all nine campaign stages. The [QA report](../reports/QA_REPORT.md#gh-moonwater-01-v2) records performance, the updated opening economy, the complete runtime size, review ZIP and four browser captures. [PR #42](https://github.com/huynhngocsonuit2000github/ai-game-studio/pull/42) tracks the exact candidate checks. Candidate verification, hosted Pages deployment and Producer acceptance are separate milestones.

## GH-GRAPH-01 · Phòng Thí Nghiệm Quỹ Đạo

The prompt authorizes four selectable trajectory encounters inside Giải Đố. Trusted main was `1bfd58a2773a8410d64ec2867c2e196cf5a17f90` after PR #42. The Pages job recorded this marker and HTTP 200 for the game on 29 November 2026 at 12:35 ICT. Independent live requests from Cloud returned HTTP 403. [Baseline deployment](https://github.com/huynhngocsonuit2000github/ai-game-studio/actions/runs/46229136578/job/141242836121)

The implementation and regression tests are at `4e82e5972d6e162dc431988726a1ee6bb95cceec`. A fresh browser profile earned three stars in Sân Mưa, opened Giải Đố and saw all eight encounters. The feature has a separate version-one save and issue messaging for unavailable storage. [Feature brief](../design/graph-shots/FEATURE.md) · [QA](../reports/QA_REPORT.md#gh-graph-01)

Producer playtest and manual merge are pending. After merge, verify the live marker against the merged revision and independently enter Giải Đố and play a trajectory trial on Pages.

## GH-GRAPH-02 · Giao diện và thử thách nâng cao

Trusted main refreshed to `abd774a7da958504197ccd5b895cb8d0eb7a0f2d` after PR #43. The deployment run verified the marker and game route. The exact downloaded artifact opened the four original labs through Bản đồ → Giải Đố and cleared Vòng Qua Chậu Gốm in local Chromium. Direct Cloud requests to the live host returned HTTP 403. [Baseline Pages job](https://github.com/huynhngocsonuit2000github/ai-game-studio/actions/runs/46371687219/job/141693439457)

The Producer requested a more consistent interface and additional challenge. The trajectory lab now uses the campaign notebook and expands the illustrated board to fill the available landscape viewport. Four grouped sets cover the original four labs and twelve new quadratic, cubic, trigonometric and mixed trials. The candidate contains 109 new target positions, including a three-phase boss, with the existing progress key and unchanged campaign unlock. [Feature brief](../design/graph-shots/FEATURE.md#gh-graph-02--giao-diện-và-thử-thách-nâng-cao) · [QA](../reports/QA_REPORT.md#gh-graph-02)

Producer playtest and manual merge are pending. After merge, verify the live marker and play an advanced trial on the deployed build.

## GH-ADVENTURE-01 · ADV-10 import checkpoint

GitHub main and the pack's pinned base both resolve to `e9d6a1f4163eb1c0e74bd6eebc9fdc3d51b127d6` (PR #44). Scope is limited to `games/midnight-greenhouse/`. The registry describes the existing game as a public development preview. Its nine campaign levels, Puzzle, Graph Shots and Nursery ranks 1–3 remain in scope for regression.

The supplied `midnight-greenhouse-adventure-v1` ZIP is 11,767 bytes with SHA-256 `ca5c472970c83b751dbceb5bd5ed41c3b4e984960bd831396303d0d0835ddde7`. The separate prompt matched the ZIP note byte for byte. The three payload file sizes and digests matched. ZIP member types, paths and checkout collision checks passed for zero replacements. The V5.1 import validator rejects non-null `publicationApproval.evidence` with status `pending`; its destination check also rejects the `features/` root. Import and ADV-10 implementation are blocked. [QA evidence](../reports/QA_REPORT.md#gh-adventure-01)

A proposed `midnight-greenhouse-adventure-v2` stages successfully with a local diagnostic fixture. Its SHA-256 is `a45b303808580eaf6c448399cfb8ed03712afb083fdd1a0a09f20d0cad0712a4`. The proposal keeps all three payload bodies byte-identical, moves their destinations to `design/greenhouse-expedition/{ASSET_MANIFEST.csv,CONTENT.json,FEATURE.md}`, updates the handoff references and uses null evidence for pending publication. Producer approval for that exact archive and destinations is pending. The uploaded ZIP, proposed ZIP and diagnostic fixtures remain outside Git.

Resume on `midnight-greenhouse/greenhouse-expedition` after approval of the revised import. Reconcile main with the recorded base, stage at the pinned base in a clean checkout using the actual authorization, inspect the staged files and use the same draft PR for the E01–E02 implementation. Technical G2 and Producer playtest approval for the exact slice are pending before ADV-20. G4, manual merge and live gameplay verification remain separate decisions.

## GH-ADVENTURE-01 · ADV-10 candidate

The Producer approved pack `midnight-greenhouse-adventure-v2` on 2 December 2026 ICT. The unmodified v2 bytes (SHA-256 `a45b303808580eaf6c448399cfb8ed03712afb083fdd1a0a09f20d0cad0712a4`) passed the trusted import at main `e9d6a1f4163eb1c0e74bd6eebc9fdc3d51b127d6`. The three installed files are additive under `design/greenhouse-expedition/` and match their manifest digests. [GH-D08](DECISIONS.md#gh-d08--gh-adventure-01-v2)

ADV-10 ships the E01–E02 slice in the private build. After Sân Mưa, the player opens Phiêu lưu, configures six cards, and uses Gác Mầm’s Nhịp Ươm. Fresh progression awards 30 Mảnh Mầm and 26 XP, two recipes and an additional 4 Mảnh Mầm for finishing E02 with all Hạt Tim. The E01 recipe lends a rank-three Dương Xỉ in adventure battles. Adventure uses its own save key and the Ấn Tiến Hóa tab. Crafting, purchasable evolutions and the remaining Keepers belong to ADV-20.

The technical G2 candidate is `1947b535731da491581fa00e8c476afada2c6bca`. The privately assembled game tree and the independent rebuild of that commit match byte for byte. The production build omits the adventure entry and room data. [Technical G2 evidence](../reports/QA_REPORT.md#gh-adventure-01-adv-10-candidate) · [Draft PR #45](https://github.com/huynhngocsonuit2000github/ai-game-studio/pull/45)

Technical G2 passed for this slice. Producer G2 playtest and acceptance of that exact runtime are pending. Continue ADV-20 on `midnight-greenhouse/greenhouse-expedition` and PR #45 after the recorded decision. ADV-30, G4, manual merge and post-merge live smoke keep their original prerequisites.

## GH-ADVENTURE-01 · Public Pages preview

PR #45 merged at `602ded5af434a36a9f36fa49f2e56d1552ed1a5a`. GitHub Actions verified that revision and the HTTP routes on Pages at 20:49 ICT on 2 December 2026. The normal build omitted the preview marker and room data, so it omitted the Phiêu lưu entry. [Baseline deployment](https://github.com/huynhngocsonuit2000github/ai-game-studio/actions/runs/46893860322/job/143510964349)

Under [GH-D09](DECISIONS.md#gh-d09--e01e02-public-pages-preview), the production build now includes the two-room adventure. The assembled game matches the previously verified ADV-10 build at `1947b535731da491581fa00e8c476afada2c6bca` byte for byte. The public build test verifies the Sân Mưa unlock, E01 entry and exact two-room roster under `/ai-game-studio/`. [Packaging QA](../reports/QA_REPORT.md#gh-adventure-01-public-pages-preview)

After manual merge, compare the Pages marker to the new merge commit. Enter the existing game route and verify the Phiêu lưu lock hint on a fresh profile and the two-room map after a Sân Mưa win. Record gameplay independently from the HTTP and revision smoke. Producer G2 for ADV-20 and final G4 release are pending.

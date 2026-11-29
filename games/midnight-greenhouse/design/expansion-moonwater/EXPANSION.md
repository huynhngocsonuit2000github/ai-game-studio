# GH-MOONWATER-01 · Vườn Đom Đóm và Mương Trăng

Batch approved for a single Codex Cloud PR. Includes the new Xưởng Ươm progression and the nine-stage enemy pressure pass. Read NURSERY.md, WAVE_PRESSURE.json and NURSERY.json for their scope and data. Add six campaign levels, four puzzles, five ordinary enemies, three plant cards and one boss to Nhà Kính Sau Nửa Đêm. The result has nine campaign levels, ten ordinary enemies, nine plants, two bosses and two modes. The previously discussed 18-level roadmap remains a future design. These six levels form the complete current scope.

## Baseline and scope

Pinned main: 88c658dab38c26295b19afc95860e26cbb2a1cb9. Existing public development entry remains games/midnight-greenhouse/index.html. PR #40 merged expanded movement pose libraries and the Pages verify/deploy jobs succeeded (run 46213259531). The three existing stage IDs are raincourt, pump-gallery, lightning-dome. They stay in order with their board, roster, wave starts, saves, guide, controls and patched fullscreen. The v2 balancing pass explicitly increases scheduled groups and modest enemy strength in all nine stages. This pack is additive; extend the game as scoped on top of latest trusted main. The observed deployed evidence is the successful Pages workflow. Verify the actual live commit marker and route separately on execution; full live progression was not replayed while preparing this pack.

## Feel

The new zones look festive and magical, with lantern light sweeping fog and moonlit water climbing the stone beds. The player sees an incoming problem, finds a counter, and immediately recognizes its effect. Fog calls for Đèn Đom Đóm, flooded ground rewards Bèo Neo, and Cỏ Dẫn Sét creates a reason to plant around the active lane valve. Audio and motion emphasize timing. Behaviors use simulation state and real event timing. Use the supplied roster, art, poses and audio.

## 6 levels

All use the existing four-row, eight-column coordinate system and 30 Hz simulation. Wave and event seed: CONTENT.json. Apply WAVE_PRESSURE.json once from original stage data and the new raw schedules. It provides exact spawn groups, positions, timing plans and loan cards. Tune through normal-speed successful runs and preserve milestones and intended threats. Target new levels around 4–6 minutes each when played normally, with a turn-around decision in the final third.

| Level ID | Player-facing title | Rule and pressure |
| --- | --- | --- |
| firefly-lane | Đèn Đầu Ngõ | Start with one fog lane and loan Đèn Đom Đóm. Two paced tunnel threats introduce the surface marker, then finish with simultaneous lit and dark lanes. |
| veil-garden | Luống Trong Sương | Fog alternates lanes. Nấm Dù screens Fern lob damage while Nấm Trống accelerates groups. Use attacks behind a block and timely light. |
| lantern-festival | Hội Đèn Mây | Finale of grove. Two fog lanes, deliberately offset drum buff and carrier eggs. A late clear window lets a Lan chain wipe a real pack. |
| moon-canal | Bờ Trăng Lên | Tide shows its warning, first safe dry lane, then floods the center tiles. Loan Bèo Neo. Rêu Lướt patrols dry and wet lanes for a readable pace contrast. |
| tidal-crossing | Qua Hai Dòng Nước | Staggered two-lane tides, drum and raincoat pressure. Loan Cỏ Dẫn Sét and show a genuine cross-lane combo. |
| glass-koi | Cá Kính Trỗi Dậy | Tides, lane warnings and two boss phases. A slow early phase with clear tells lets players plant along both possible lanes. Phase two tightens the cycle and overlaps the final rush. |

## Terrain, deck and compatibility

- Fog intervals are half-open simulation time windows. They cover the relevant lane beyond x=2.0 tiles. Undetected foes cast a faint clickable-free silhouette with a strong warning icon; deck and controls remain readable. A same-lane Đèn reveals eligible objects within 3 tiles of its plant center. The first two tile lengths always reveal enemies to avoid invisible breaches. At attack acquisition, deny automatic ranged targeting of unrevealed enemies; allow near contact and damage from existing projectiles or area effects on real positions. Revalidate when the attack is about to fire but keep already-launched hits. Fog effects affect art, not input geometry. Show warning timing and hide complete fills in reduced motion.
- Tide windows include a three-second warning and cover x in [2, 7), measured from the left boundary of tile 1. Ground can always accept a plant; existing plant positions survive. A plant whose center is flooded and unprotected advances its cooldown/ability recovery at 70% of normal speed. Bèo Neo protects plants within two tile lengths in its own lane and itself, and is a low-stamina blocker. No extra tile layers. Tide and water routing are independent. Tide clears at window end and is visible through a quiet wavefront/foam line. ATK windup already scheduled stays consistent with actual combat. Show wet marks separately from tide, so the user never confuses both.
- Existing core lives, bell, manual/automatic collecting and touch controls remain. New stage selection shows enemy preview, terrain rule, star target and six plants. The seeded slots are a tested suggested deck. Choose exactly six distinct available cards. A loan card is available without unlock grind and marked on the UI. Clear its introduction stage to unlock it in the new campaign. Allow replacing other slots and a one-click suggested deck. Past levels retain their original mechanics and roster; the requested wave and enemy stat tuning plus purchased rank previews are the game-local changes.
- Retain the original save keys and nine-level order, preserve old bytes and fastest records. Store new-stage records and unlocks in a game-local versioned expansion entry; unlock first new stage from an existing win on lightning-dome. Subsequent unlocks require contiguous completion across new stages. Keep puzzle clears and the new permanent nursery rank ledger separately. Old builds should still see the original saves. Corrupt/denied storage, malformed new records, missing predecessors and rollback require coverage. Continue starts the next unlocked stage, and the existing original finale remains accessible via results/map. Add an ending for the expansion without skipping historical endings.
- Chapter map presents three clearly named zones, completed/locked cards and stage summaries. Keep the stage HUD fullscreen and keyboard/touch sized. Use Sổ tay to add all new roles, counter explanations and animation previews with data-driven stats. Update chapter selector, level typing, build, guide validator, motion atlas merge and public test routing currently pinned to the three original IDs. Preserve the game entry and portal return path.

## Character behaviors and counters

Unit percentages/cooldowns come from CONTENT.json. Integer stats are seeds for tests and play refinement.

| ID · Name | Behavior and counter |
| --- | --- |
| lamp · Đèn Đom Đóm | Reveal fog through a radius pulse and lantern petals; never shoots. Plant midlane to open sight. Revealed enemies retain vision if nearby; overlap auras have no multiplication. |
| anchor · Bèo Neo | Blocks like a light barricade and keeps two tiles on either side from tide slowdown. Pair with Fern or Orchid. Its survival enables riskier front positions. |
| conductor · Cỏ Dẫn Sét | When a real wet Orchid pulse hits in its own lane, a Conductor within two tiles of the Orchid forwards damage to the nearest susceptible enemy within 1.5 column tiles of its own x in one adjacent row. Hits once per pulse across all Conductors in the emitting lane. Resolve by smallest x distance from Conductor then lane/index for ties. Respect Raincoat immunity, fog visibility and normal eligibility. A transfer never recursively chains or adds a double star unless the stage defines the objective. Show charge, real discharge and cooldown readout. |
| digger · Nấm Đào | One tunnel at x=7.65, mark landing x=5.65 for 1.8 s. Invulnerable/untargetable while tunneling, position shown as a dirt trail. Surface even if blocked; emerge just to right of a plant at that x. No tunnel within leftmost half. Counter with a second defensive line around the marker. |
| drummer · Nấm Trống | Every 9 s if an ordinary ally is within 2.2 tiles in its row, raises mallet 0.6 s then accelerates up to three eligible allies for 2.8 s, ×1.25 movement. Aura does not multiply or self-buff; interrupted or dead source cancels pending hit. Clearly mark buffed targets and allow breaking up the group with Gai. |
| parasol · Nấm Dù | Canopy reduces Fern lob damage by 55% while open. After a real impact, folds into a 2.2 s open recovery where lob deals full damage, then raises it again. Close-range Gai and shock always bypass. Draw exact shield and hit states. |
| carrier · Nấm Gánh | On reaching x=5.8, visibly places one egg basket with 1.0 s tell. It hatches one existing Nấm Gác after 2 s if the carrier is still alive. On carrier defeat immediately remove unhatched basket with visible puff. Track one spawn per carrier, victory waits on real queued hatches only. |
| skater · Rêu Lướt | Land body slow, in flood ×1.55 movement and prominent splash. Fills a speed role, remaining physically targetable. Gai stalls it and Bèo creates stable lanes. |
| glass-koi · Cá Kính | Boss enters lane 3. Phase 1 uses 0.9 s wide bite tell. Phase 2 below 55% HP ducks once per cadence at 13 s, chooses adjacent lane with fewest frontal blockers, ties lower index, then shows fixed paired dive/surface markers for 1.8 s. Change lane at resolve and advance at most 0.55 tiles, never use dive left of x=3.5. Targetability returns at resolve, original core and hostile cleanup apply. During dive skip collisions only for that boss, display ripple and shadow. No instant damage on row change, no bypass of occupied landing slot. Model the second phase in two distinct color and silhouette treatments, and stop pending effects on defeat. |

## Puzzle mode

Four authored compact puzzles in CONTENT.json. Deterministic loadout, no random starting economy. Restart resets all action counters and board. Result explains which constraint failed. Unlock from mode tile after first victory, no puzzle point affects the story. Solve by normal input and record successful input routes for all four. Seed limits can be relaxed if pilot runs find no solution while preserving the intended teaching constraint.

## Deliver and govern

One scoped PR, using current repository scripts, internal vertical slice on firefly-lane and moon-canal before rolling out remaining content. This feature batch authorizes implementation through all six levels and puzzles within one PR. Review all actual browser and art evidence before Ready for review. Producer performs final playtest and manual merge. A deployment success is distinct from Producer acceptance.

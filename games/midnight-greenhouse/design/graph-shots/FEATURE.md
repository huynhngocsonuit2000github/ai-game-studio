# GH-GRAPH-01 · Phòng Thí Nghiệm Quỹ Đạo

The Producer requested this prompt-only feature for `midnight-greenhouse` 0.1.0. The inspected main revision is `1bfd58a2773a8410d64ec2867c2e196cf5a17f90` from PR #42. The implementation and acceptance tests are at `4e82e5972d6e162dc431988726a1ee6bb95cceec`. The pull request identifies the review head and GitHub Actions identifies the tested merge revision.

All changes are under `games/midnight-greenhouse/`. The four trials reuse the Fern, Walker and Glass Koi poses, the Moonwater canal plate, effects and original audio. Artwork and audio provenance follow the existing asset manifests. The new save is `midnight-greenhouse.graph-puzzles.v1`. Existing first-campaign-win saves continue to unlock Giải Đố. A scoped revert restores the previous menu and keeps older saves readable. The trajectory save can be read again if the feature is restored.

| Requirement | Player outcome | Implementation and evidence |
| --- | --- | --- |
| GRAPH.1 | All four trials are selectable in Giải Đố after Sân Mưa. | Four stable trial IDs under Phòng Thí Nghiệm Quỹ Đạo. Browser coverage exercises the lock, a legacy win, an existing puzzle and direct selection of the final trial. |
| GRAPH.2 | A correct preview predicts target impacts and what stops the shot. | A bounded parser accepts Vietnamese decimals and literal powers. One world-space sweep orders circle and pot intersections and truncates the preview and shot. Unit coverage includes unsafe formulas, between-sample bounds, direction, ties, piercing and early stop. |
| GRAPH.3 | Each trial resolves within its assigned ammo, and Cá Kính opens phase two after the first shot resolves. | Unit and browser play cover all four reference routes, both split orders in the unit suite, empty ammo, replays, a pot collision, next/return and the boss transition. |
| GRAPH.4 | Mouse, keyboard and touch can aim without firing. | Shared input for typed and generated formulas, native button activation, assist coordinates, hints and examples. Browser checks cover landscape and portrait, input Enter, button Space, pause, visibility, fullscreen, reduced motion and viewport fit. |
| GRAPH.5 | Completed trials survive reload independently of stars and Hạt Ươm. | Verified separate saves, corrupt and blocked graph storage, in-session replay and the same balance after reload. The unit suite covers denied writes. |
| GRAPH.6 | Review uses the regular Pages assembly and actual gameplay footage. | Local checks, the browser-evidence package and producer review are tracked in the QA report. |

[Exact checks and motion recording](../../reports/QA_REPORT.md#gh-graph-01) · [Original preview and release decisions](../../production/DECISIONS.md)

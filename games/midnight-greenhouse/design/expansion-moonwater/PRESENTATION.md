# GH-MOONWATER-01 · Motion, art and interface

## Art inventory and use

- Two new calibrated board plates with original painted props and clear combat lanes. Keep sharp individual sprite proportions, align visual pads and hit targets during resize. Every zone gets its own painted map card crop.
- Each of the nine new units has one portrait and one transparent atlas from independently illustrated key poses. Cels and manifests live under assets/runtime/art/moonwater. Each row is a named clip. State mapping is explicit below and in motion.json. Source sheets are stored outside runtime. Import frames as registered, without cropping away the transparent pivot or applying auto sprite positions between frames. Preserve final launch pose and real projectile/impact anchor.
- Four original frame-animated effect sheets under the same runtime art root, with VFX metadata. Extend the seasonal tint and layering, render fog, lane signals and water geometry from simulation. The authored transparent effects serve short feedback and garnish.
- Two original zone themes and eight cues. Respect existing gesture-unlocked audio, separate music/SFX volumes, declared cooldown and mix priority; crescendo at phase change and final notice. Priority first: boss/dive, incoming wave, tide and bell. Cap cue voices and stop them on pause or map.

## Motion timing on a 30 Hz simulation

| Event/state | Draw and feedback |
| --- | --- |
| Đèn Đom Đóm | Idle flicker and open/close petals. Play pulse only when the lantern is active. Spread a brief reveal halo before nearby units become crisp, leave clear outer radius as a line/dot boundary. |
| Bèo Neo | Settle into wide leaf loop, visibly brace when a nearby tile would flood and when bitten. A blue root/line can connect actual protected attackers once at the tide edge. |
| Cỏ Dẫn Sét | Stem pulls inward and slings out during linked charge/transfer. The colored arc starts from the actual charged source and bends toward actual adjacent target. Show a brief lifetime plus buff chip. |
| Nấm Đào | Alternate boot poses while on the surface. Crouch at start, then render a moving dirt ridge instead of upper body while underground and a dirt flash on actual emerge. Bite anticipates/collides and then settles. |
| Nấm Trống | Use two opposing walk and arm-swing poses. Drum windup distinct mallet up, then hit/dust shape with subtle tempo accent. Aura uses the exact affected allies; shortened limb swing during buffed gait. |
| Nấm Dù | Distinct alternate steps, raises canopy from angled open position, bent shield recoil and folding confirmation. Draw a crumpled look through the real defense-disabled window. Damage type feedback comes from actual simulation. |
| Nấm Gánh | Opposing leg positions, baskets sway and land during tell; show basket stand-in at real placement anchor. Hatch puff only when spawned; carrier death uses a different collapse. |
| Rêu Lướt | Opposing stroking poses, horizontal glide rhythm independent from dry gait. Short wake only when flooded and actually moving. Held enemies show restrained posture. |
| Cá Kính | Fins move during lane swim. Dive starts on full-body tell; cast two fixed marked lanes through the window, retain a water ripple while submerged, show rising crest then actual lunge. Bite, phase 2, stagger and curling death have separate poses and sound. Cinematic ripple should leave all active controls available. |

Use simulation time for clip counters, with interpolation only for visual transitions. Gait derives from commanded movement. Freeze gait on pause, tab hidden, root or waiting at a blocker. In reduced motion use clear contact/phase/closed/open key states, soften ambient and zoom effects. Event ordering must ensure a blow feels committed before its own impact; align impact pose to attack resolution, with recovery. Do not shift model hit timing from the renderer. Two phase changes should be visible at gameplay size, not just in Sổ tay. Death playback persists as a bounded visual record after entity removal; do not count it as an opponent or duplicate rewards. Trailing dust and wake cannot affect hit testing or overlay buttons.

Per-clip progression uses durationTicks from the manifest; same-row supersampled cels add follow-through between hand-drawn keys. Motion pack is per loaded zone; lazy-load new stage assets, never put new art in the original first encounter's cold path. Atlas or audio failures surface as real build/CI errors, with conservative in-game static/fallback still accessible to the player. Target each full expansion zone under 6 MiB download, 60 Hz desktop if device permits with p95 measured, and no fixed blank margins in fullscreen.

## UI and sound routing

1. Use one home screen with Chiến dịch, Giải Đố and Xưởng Ươm as real actions and no coming-soon tiles. Chapter map uses clear headings and level status. Prep shows suggested cards, unlocked cards with stats, mode/counters and small threat previews. Support keyboard focused selection, touch and cancel without losing current loadout. Preserve the original one-click flow for a returning early-game player.
2. Darken fog or tide strictly behind character/interaction layers so hitboxes remain clear. Show one zone-rule icon and a compact countdown in HUD. For boss, show two-part health bar, named warning phase and lane marker. Retain topbar/fullscreen and leave active tile targets at least 44px in existing supported landscape geometry. In puzzle results show objective success and meaningful retry hint. Sổ tay displays previews, pros/cons, roles, counters and rank context. Reuse existing ceramic card and portrait art for the workbench described in NURSERY.md.
3. Themes: lantern-theme plays in grove, moonwater-theme in canal. Events lantern-pulse, burrow-up, drum-command, parasol-block, basket-hatch, tide-warning, arc-transfer and koi-surge match the exact successful transitions; route by cue not playing all sample files together.

## Browser evidence to provide

Show evidence from normal running Canvas fights with no automation UI or edit-only battle view. Deliver three short clips or one timeline with timecodes:

1. Grove key events: reveal a moving enemy, dirt trail to emerging digger, drum mallet visibly strikes, and parasol open-to-closed + impact.
2. Canal: calm→warning→tide, Rêu glide and Bèo protect, literal cross-row discharge from the target player's board.
3. Cá Kính: approach, tell, new row emerge and attack, phase transition and defeat. Normal virtual time, readable HP and lane markers. Capture at 1920×1080 and 844×390 across the evidence set.

Observe idle, windup, attack, hit and defeat using real animation paths for all nine new units. Test individual crops and pose state counters along actual page draws. Pixel differences from floating generation or camera are insufficient; check correct source row or event/clip binding in gameplay. Check no cached old-art route, network errors, frame-thrash or audio overlap. Test fullscreen resize, game focus, reduced motion, touch, tutorial and guide entry.

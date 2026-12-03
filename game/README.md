# Aura the Guillotine

A shared, asynchronous Frieren-versus-Aura battle for this GitHub profile. The game uses plain JavaScript, supplied character artwork composed into SVG scenes, GitHub Issues, and GitHub Actions. No hosted server, database, personal access token, or runtime dependencies are required.

## Local commands

Use Node.js 24 or later, from the repository root:

```sh
node --watch game/local.mjs
```

Open **http://127.0.0.1:4173** to play immediately. Attack, Guard, Focus, Zoltraak (Prep / Cast), mana, cooldowns, critical hits, endings, and Play Again use the real battle engine and SVG renderer. Each attack gets fresh random rolls; recent moves show the current encounter's last five completed turns. The demo keeps its state only in the browser tab. Refresh or choose Reset demo to start over. It never writes the saved game, makes commits, or contacts GitHub. Stop the server with Ctrl+C. If the port is busy, use `PORT=4174 node --watch game/local.mjs`.

Watch mode restarts the server when its code changes, including new asset routes. Refresh the browser to load client changes. If an older server was started without `--watch`, stop it and run the command above; refreshing alone cannot update that server's routes.

This tests gameplay and artwork locally; GitHub issue handling and Actions still need separate live verification.

Other commands:

```sh
node --test game/test/*.test.mjs
node game/generate.mjs
node game/preview.mjs
```

Open `game/preview/index.html` to inspect the ready, focused, ultimate-prepared, attacking, guarding, critical, victory, defeat, Aura charge, and Aura assault, ultimate, and depleted-mana states at 640px and 320px. Preview files are ignored by Git. Browser motion and theme preferences apply to the preview. Rendering never advances the game or rolls damage.

The scene is 640 × 360: the full forest battlefield with the compact HUD overlaid at the top. At 320px wide it scales to 320 × 180. There is no bottom status panel; the README summary and local demo text retain attack focus, cooldown counts, and the next enemy intent. A finishing blow knocks the loser flat, then an ending card plays over the battlefield (see [Endings](#endings)). The supplied background keeps its original 16:9 proportions; the battlefield is not cropped or stretched into a narrow strip.

`game/generate.mjs` defaults to this repository and `main` for local rendering. For a different repository or default branch:

```sh
GITHUB_REPOSITORY=owner/profile DEFAULT_BRANCH=trunk node game/generate.mjs
```

## Pixel HUD

The HUD occupies about 108 pixels over the top of the forest, with no separate header band. It uses a compact fighting-game layout: inset vector portraits at the outer edges, gold pixel frames, teal/magenta character accents, and a central **TURNS** medallion. HP is green and MP is blue for both characters, with smaller current/max counts centered inside each bar. Portraits have internal padding and a separate gutter before the bars; compact nameplates and resource rows leave breathing room around the turn medallion. The fills mirror each other and update with their numeric values at the existing action-resolution times. Portraits are lossless crops of the current pixel sprites; frames, bars, medallion, and ultimate badge are SVG geometry. Encounter numbers stay outside the HUD.

Below Frieren's mana bar, the borderless pixel nameplate separates Ultimate from Focus. **ULT READY** (gold) means the spell can be prepared: at least 80 MP, no cooldown, and an active battle. **ULT CHARGED** (violet with a bright center) means preparation has been paid for and the spell can be cast without spending more mana. **ULT COOLDOWN** and **ULT LOW MP** are grey; ended encounters show **ULT NOT READY**. The button changes from **PREPARE ULT** to **CAST ULT**. Ready/charged badges settle when the turn finishes; still images and reduced-motion mode show the resulting state immediately. The Markdown summary and local demo text show whether normal Attack is focused. Aura's mirrored badge uses the same words for her own ultimate: **ULT READY** at 30 MP or more, **ULT CHARGED** after she prepares, and **ULT LOW MP** below 30 MP.

`hud.mjs` renders the committed state through the same health/mana snapshots as the battle. `hud-source.mjs` stores the cropped vector portraits; regenerate them with `python3 game/tools/prepare-hud.py` followed by the normal scene generator. The forest retains its full 640 × 360 dimensions beneath the HUD.

## Pixel art conventions

Use these rules for any new sprite or effect so it sits with the supplied art:

- **Canvas and cells.** Character sprites are 128 × 96 grids of 1 × 1 cells with integer coordinates; the forest is 320 × 180. Keep `assets/<name>-original.svg` untouched and generate everything else from it with a script in `tools/`.
- **Scene scale.** Forest and Aura draw at 2 scene pixels per cell, soldiers at 1.75, Frieren at 1.6. A new character should use 2 unless it must be balanced against a larger head or frame, as Frieren is.
- **Grounding.** Feet (or a lying body) end on sprite row 90-91, which lands on scene row ≈ 304 with the existing transforms.
- **Colors and outline.** Reuse the source palette. Outlines are one cell of each sprite's own near-black (`#0e080e` Frieren, `#07020e` Aura, `#070110`-`#090315` soldiers). New details such as Frieren's staff shaft take colors already in the sprite. No gradients, blur or anti-aliasing inside sprites; `shape-rendering="crispEdges"` on every sprite group.
- **Compact paths.** Store same-color runs as `M x y h n v 1 h -n z` paths, or vertical runs (`v n h 1 v -n`) when a layer is turned a quarter; `prepare-fallen.py` keeps whichever is shorter.
- **New poses.** Compose them from original cells using quarter turns, mirrors and integer offsets only (as `tools/prepare-fallen.py` does), then patch small gaps with source colors. Never rotate by other angles or resample. A turned sprite only looks collapsed once you rearrange it: bring the limbs together, cut away anything that would hang below the body, and add a contact shadow.
- **Motion.** Idle motion moves whole layers by one cell with `steps(1,end)` keyframes. Smooth easing is reserved for one-off moments (a fall, the ending card) and screen-space overlays. Put CSS animations on wrapper groups without a `transform` attribute, because a CSS transform replaces the attribute on the same element.
- **Reduced motion.** Every new animated class needs a `prefers-reduced-motion` rule that shows its finished state.
- **Overlays.** HUD and card frames are notched SVG geometry (`frame()` in `hud.mjs`), gold `#c8a76a` with ivory `#fff0cb` highlights over `#0d1520` panels.

## Endings

A finishing blow plays a short fall before the result:

- **The fall (0.95s from the killing hit).** The loser recoils, then the standing sprite tips over around an anchor that slides from the feet to the quarter-turn pivot. It lands exactly on the composed lying sprite, which takes over with a small bounce and a puff of dust. Victory starts this at 0.75s; defeat starts it when Aura's damage lands on Frieren.
- **Fallen Frieren** lies on her back with her eyes closed and her legs together, still holding her staff, which rests on the grass behind her. A one-to-two-cell contact shadow along her lower edge keeps her on the ground. A few blue flowers bloom beside her afterwards, a nod to her favourite spell, which makes a field of flowers.
- **Fallen Aura** lies flat with her eyes closed and her empty glove folded over her chest. The cape flare and sword hand that would prop her up once turned are cut away along a new outline. Her hips slope down to the grass, and her sword lies flat under her legs. She has the same contact shadow as Frieren. The Scales of Obedience drop beside her head and settle, one pixel at a time, tipped toward Frieren's side. In the series the soul with more mana takes control. Pale motes rise from her for as long as the ending shows, because slain demons dissolve into mana.
- **The ending card** starts 0.95s after the killing hit, styled like a GTA "Wasted" screen. Defeat drains the battlefield to grey with a crimson **EXECUTED**, because Aura is "the Guillotine". Victory warms it with a gold **DEMON SLAIN** and "Frieren holds the walls". A black ribbon carries the title, then a lower-third scorecard slides in over the flower strip, where it never covers a fighter. The scorecard shows the encounter and turn count, the final blow or last stand, and the encounter's **top 3 contributors** with medals, turns and damage. A small tipped Scales of Obedience marks the verdict.

Contributors are ranked by turns, then damage, then login, and include every player of that encounter. Play Again is not a battle turn, so it starts a new card but still counts toward the lifetime Top 10. Logins are drawn in the HUD's capitals (GitHub logins are case-insensitive); the README repeats the same top 3 with real-case links for screen readers and small screens. Still images and reduced-motion mode show the lying pose and the finished card immediately. The local demo unlocks Play Again after the card has played.

`fallen.mjs` holds the fall, dust, flowers and motes. `ending.mjs` holds the wash, title and scorecard. `fallen-source.mjs` is generated by `python3 game/tools/prepare-fallen.py`, which also writes the standalone `assets/frieren-fallen.svg` and `assets/aura-fallen.svg`.

## Lettering

All visible scene labels and action-button lettering use SVG paths derived from **IM Fell DW Pica** by Igino Marini. This is a Frieren-inspired approximation of the supplied logos' old-style serif lettering, not a verified official Frieren typeface. Character names, HP/MP, charge, cooldowns, turn/encounter numbers, enemy intent, damage, and endings share the same style. Counters remain dynamic: numeric glyphs are aligned to a consistent height and given equal advance widths so values do not jump around as they change.

Glyph definitions are reused within each SVG. No installed font, external font request, embedded font file, or browser font-loading support is required. Text remains available through SVG titles/accessible labels and the existing Markdown summary. The local page's explanatory text and ordinary README prose keep their normal fonts.

The original font and SIL Open Font License are committed under `fonts/`; [font research and regeneration notes](fonts/README.md) document the source and approximation. The runtime uses only committed plain-JavaScript glyph data. Rebuilding that data uses the build-time Python `fonttools` package:

```sh
python3 game/tools/prepare-font.py
node game/generate.mjs
node game/preview.mjs
```

## Turn playback

Each accepted move plays once per image load: Frieren acts (0-0.7s), Aura's damage appears on her right (0.75-1.6s), Aura responds (1.7-2.4s), then Frieren's damage appears on her left (2.45-3.3s). The next local move unlocks at 3.4s. A killing blow skips Aura's response and settles at 1.7s. Damage of zero does not produce a floating number. Guard labels use smaller text just above and in front of the defender's head, and disappear. Guard visuals remain through the incoming hit because they protect that hit.

Aura's normal Attack summons the supplied headless halberd soldier. It takes two small steps (16 scene pixels total), keeping its body upright while the feet alternately lift and plant. The halberd's edge brightens after the steps, holds its glow for about 1.4 seconds, then fades with the soldier before her damage popup. The walking speed is unchanged. This response takes 3.4 seconds (1.7-5.1s); damage appears at 5.15s and the next move unlocks at 6.1s. Other responses keep their existing timings. Guard uses the supplied shield soldier: it takes one small step, plants its feet, and braces its shield with a restrained rim glow before the player's damage resolves. It stays through the hit, then fades. Assault commands five vector soldiers: two halberdiers closely behind three swordsmen, all at the same 1.75 scale as the individual Attack and Guard soldiers. The overlapping ranks share one small area of ground. Their short steps and weapon glows are staggered after a scales command cue. The whole formation fades before a single combined damage popup. Assault responds from 1.7-5.7s; damage appears at 5.75s and controls unlock at 6.7s. Its 30 MP cost and 10 damage remain unchanged.

The event records pre-turn health and mana. The SVG updates those values at their resolution times and uses the recorded enemy action, rather than animating the next announced intent. Old receipts without a pre-turn snapshot keep final health/mana visible. Rendering never rolls or reapplies a move. Damage popups, critical labels, attack effects, and guard barriers disappear; ambient character/forest motion and focused/prepared mana effects may remain.

The local demo locks all combat buttons during playback, starts its clock after the scene loads, and cancels pending callbacks on Reset. Reduced-motion mode shows the final state immediately, with no artificial wait. A failed image load releases controls and leaves the textual result available.

GitHub's self-contained SVG can play the same CSS timeline, but it cannot disable the separate README issue links. The README and issue result always contain the committed final state. Refreshing/reloading an SVG may replay its presentation without taking another turn. Live GitHub compatibility still needs verification after publication.

## Rules

Frieren starts with **26 HP and 240/240 MP**. Aura starts with **100 HP and 40/60 MP**. Frieren's larger reserve reflects the story; these quantities are game balance values, not canonical mana measurements. Everyone shares both resources and cooldowns.

| Action | Effect | Mana / restriction |
| --- | --- | --- |
| Attack | 5-7 damage, or 14-18 while focused. Consumes Focus. | 10 MP normally, 20 MP focused. Independent 10% critical chance; ×1.5 rounded down. |
| Guard | Reduce this turn's incoming damage to at most 1. Preserve Focus and ultimate preparation. | 15 MP. Take one other accepted turn before guarding again. |
| Focus | Restore up to 40 MP and empower the next normal Attack. | Free. Can refill while focused; the boost never stacks. Unavailable only when focused and at full MP. Does not prepare Ultimate. |
| Prepare Ult | Spend a turn preparing **Unleashed Zoltraak**; deal no damage and let Aura respond. | 80 MP, paid now. Requires zero cooldown. Preparation persists through Attack, Guard, and Focus. |
| Cast Ult | Cast the prepared spell for 32 fixed damage. Preserve Focus. | No further mana cost; no critical hit or Focus multiplier. Starts a cooldown of six other accepted turns. |

The ultimate is an adaptation of Zoltraak and Frieren's mana revelation, not an official named ultimate form. [Research and ability notes](ABILITIES.md) separate canonical abilities from game rules.

Aura's next move stays hidden until the turn resolves. She reads the last few turns, and she cannot see the move played this turn. Attack deals 4 damage, or 8 after Focus, and costs nothing. Guard costs 15 MP and halves the hit, rounded up, including Ultimate. Focus restores up to 35 MP and makes her next Attack deal 8. Prepare costs 30 MP and deals nothing; the next turn casts for 10. Under 15 MP she uses Focus. If your Attack is focused or your Ultimate is ready, she Guards when she can pay. A string of Attacks draws Guard more often.

Aura pays for Guard before the player's hit, because it protects that hit. Other enemy effects and costs resolve only if Aura survives. Killing blows prevent retaliation and mana recovery. Invalid moves, unavailable actions, stale links, rendering, and duplicate issue retries spend nothing and never tick cooldowns. A cooldown of 6 means six other accepted turns, with reuse possible on the following turn. Guard's cooldown is 1 under the same rule.

Victory and defeat persist until Play Again. Restart restores health and mana, clears Focus and ultimate preparation, and resets the pattern and both cooldowns, while preserving lifetime results and incrementing the encounter number. Nothing advances on a timer.

## Balance validation

Run `node game/balance.mjs` for reproducible seeded simulations (10,000 encounters per policy):

| Policy | Wins | Winning turn range | Mean winning turns |
| --- | ---: | --- | ---: |
| Guard her prepared ultimate and empowered attack, then cast | 10,000 | 27-49 | 36.90 |
| Same approach without the ultimate | 2,137 | 20-51 | 32.77 |
| Attack repeatedly, Focus only when necessary | 42 | 17-23 | 20.07 |
| Rush Focus/Attack/Ultimate without guarding | 4,282 | 10-20 | 16.30 |

These are fixed-policy simulations, not a guarantee about every player strategy. They establish that answering her prepared ultimate and empowered attack makes the fight reliable, the ultimate is what carries those wins, and ignoring defense is unreliable. The policies cannot see her unannounced choice.

## Architecture

- `engine.mjs`: pure state transitions, input validation, and injectable integer randomness.
- `frieren-source.mjs`: the supplied 128 × 96 uniform pixel SVG, partitioned into body and twin-tail layers without changing its pixel geometry or palette. `assets/frieren-original.svg` preserves the input; `assets/frieren.svg` is the compact standalone version. Regenerate with `python3 game/tools/prepare-frieren.py game/assets/frieren-original.svg`.
- `frieren.mjs`: independent one-pixel twin-tail movements, gentle breathing, and open/half-closed/closed eye frames. Attack casts a spell from her staff, Guard raises a barrier, Focus gathers teal mana, and ultimate preparation gathers violet mana. Only casting releases the ultimate beam. Both characters now use vector geometry without embedded bitmaps.
- `aura.mjs` / `aura-source.mjs`: Aura's supplied 128 × 96 uniform pixel SVG, divided into six vector layers with stepped hair/cape motion, balancing scale pans, blinking eyes, mana glow, and controlled-army effects. Aura uses two scene pixels per source pixel; Frieren uses 1.6 to balance her wider, larger-headed sprite against Aura. Her effects scale with her, and both remain grounded on the clearing. `assets/aura-original.svg` preserves the input; `assets/aura.svg` preserves its pixel geometry and palette. Regenerate the standalone asset and embedded layers with `python3 game/tools/prepare-aura.py game/assets/aura-original.svg`.
- `knight-source.mjs`: the supplied 96 × 96 true pixel halberd soldier, preserved as 2,035 vector cells across front-leg, back-leg, body, and weapon layers. Short stepped strides move the legs separately, with original joint pixels beneath them to avoid gaps. The upright body and halberd stay steady; the glow follows the blade's actual light steel pixels. `assets/knight-original.svg` preserves the input and `assets/knight.svg` is its compact vector version. Regenerate with `python3 game/tools/prepare-halberd.py`. Reduced motion omits the transient attack.
- `shield-knight-source.mjs`: the supplied 96 × 96 true pixel shield soldier, separated into front-leg, back-leg, body, and shield vector layers. It takes one short step, plants its feet, then raises its shield a pixel into the block. A purple pixel halo and light rim hold through the hit. `assets/shield-knight-original.svg` preserves the input; `assets/shield-knight.svg` is the compact standalone vector. Regenerate with `python3 game/tools/prepare-knight.py`. Both soldiers now use vector geometry with no embedded PNGs.
- `forest-source.mjs`: the supplied 320 × 180 forest, compacted into lossless pixel paths. `assets/forest-original.svg` preserves the input, and `assets/forest.svg` is the compact standalone version. Regenerate with `python3 game/tools/prepare-forest.py game/assets/forest-original.svg`.
- `art.mjs` / `render.mjs`: the full forest clearing, character composition, buttons, accessible Markdown, and issue URLs. Leaf highlights sway, sunlight changes gently, and pollen drifts behind the fighters. Frieren breathes, blinks, and sways her hair; turn effects play in sequence and disappear; charged-idle mana effects pulse slowly. Reduced-motion mode displays complete still poses and scenery.
- `army.mjs` / `sword-knight-source.mjs`: five independently animated army instances reuse two sets of vector layer definitions. Sword artwork is preserved in `assets/sword-knight-original.svg`, with a compact standalone `assets/sword-knight.svg`. Regenerate its 1,953 pixel cells with `python3 game/tools/prepare-sword.py`. The rear halberdiers reuse the normal Attack artwork.
- `hud.mjs` / `hud-source.mjs`: mirrored resource bars with centered values, vector portraits, the turn counter and an ultimate-readiness indicator.
- `lettering.mjs` / `font-source.mjs`: per-image glyph definitions, proportional serif labels, aligned numeric counters, SVG-path button labels, and accessible text equivalents. `tools/prepare-font.py` rebuilds the glyph outlines from the committed licensed font.
- `playback.mjs`: shared turn timings and the recorded-action playback descriptor, including when a finishing blow's fall and ending card start; presentation never changes battle state.
- `fallen.mjs` / `fallen-source.mjs`: lying poses for both characters, composed from the original cells by `tools/prepare-fallen.py`, plus the fall animation, dust, Frieren's flowers and Aura's dissolving motes.
- `ending.mjs`: the GTA-style ending wash, title ribbon and encounter scorecard with the top 3 contributors.
- `tools/prepare-restart-icon.py`: paints the Play Again icon (a golden ↻ of mana around a medallion of Frieren's face) at 4×, reduces it to the 320 × 320 icon grid, quantizes it like the ability icons and wraps it in the shared frame from `assets/arcane-frame.svg`. Her face is pasted after quantization from the exact cells of `assets/frieren-original.svg` (4 grid units per sprite pixel), so it matches the battle sprite and HUD portrait. Play Again is a full 128 × 128 card like the ability buttons.
- `generate.mjs`: writes the current state, scene, and marked README section; creates initial assets locally.
- `process.mjs`: persistence-first move handling with durable duplicate detection and up to three commit attempts.
- `github.mjs`: GitHub API feedback and Git persistence in a disposable Actions checkout only.
- `state.json`: current versioned state. `events.jsonl`: append-only accepted-move receipts, including issue number, actor, random outcomes, and resulting revision.

State version 7 adds `contributors`, a login-to-`{ turns, damage }` map for the current encounter only, reset by Play Again. Upgrading a version 6 save rebuilds it from `events.jsonl` (the Actions runner and `generate.mjs` pass the log in), keeps the revision, and leaves current links valid. State version 6 replaces Aura's fixed intent index with `bossIntent`, `bossCharged`, and `bossUltimatePrepared`. Older saves start her on Attack with both boosts clear and keep their revision. State version 5 adds `players`, a login-to-count map of accepted moves, including Play Again. Older saves gain an empty map and keep their revision, so current links stay valid. Counts start from the upgrade. State version 4 adds `ultimatePrepared`. The legacy `charged` field now means only the Focus boost for normal Attack. Upgrading a version 3 save preserves HP, MP, Focus, cooldowns, results, and history, sets `ultimatePrepared: false`, and increments the revision once so links from the old rules must refresh. Versions 1/2 first migrate mana/HP as before. The migration is idempotent and does not rewrite event receipts or apply a battle turn. New ultimate receipts include `ultimatePhase: prepare|cast`, resource changes, and resulting preparation state, so retrying preparation cannot cast or spend twice. Pre-turn HP/MP snapshots continue to drive playback.

Only the content between `<!-- README-RAID:START -->` and `<!-- README-RAID:END -->` is regenerated. Missing or duplicated markers after insertion fail closed. The initial insertion uses the existing technology-section heading as its anchor.

Issues use `raid|<encounter>|<revision>|<action>`. Links carry the exact visible turn, so simultaneous submissions cannot unexpectedly act on a later turn. Only the first persisted move for a revision is accepted. User commands are parsed as data; no issue title or body is executed as shell code.

The Actions concurrency group uses `queue: max`, with no in-progress cancellation. GitHub currently permits up to 100 queued runs; additional submissions may need a manual retry. Ordinary issues, pull requests, and bots do not play. Editing or reopening an issue does not automatically trigger another run.

Moves are committed atomically with the scene, README, and event log before feedback is posted. If feedback fails, rerunning the same issue repairs its existing bot comment and closes it without replaying the move. Each turn saves the scene under a new name, such as `battle-e1t5.svg`, so the profile loads that picture immediately. The Markdown status and issue result provide the textual state.

## Enable on GitHub

1. Publish the game files and both raid workflows on the repository's default branch. The included game state starts at encounter 1, revision 0.
2. Ensure Issues and GitHub Actions are enabled. Allow the official `actions/checkout` and `actions/setup-node` actions used by the workflows.
3. The game workflow requests `contents: write` and `issues: write` through the built-in `GITHUB_TOKEN`. Repository or organization policy must permit these permissions and bot pushes to the default branch. If rules require pull requests for every change, adjust the policy deliberately before enabling the game.
4. Wait for **Aura the Guillotine checks** to pass, then choose Focus from the profile README and submit the prefilled issue.
5. Verify that **Aura the Guillotine** commits revision 1, posts a result, closes the issue, and updates the profile after refresh.

The check workflow has read-only permissions. No personal token or secret setup is needed under the supported repository policy. Existing profile content and the snake workflow are not modified by the game.

## Live acceptance checklist

Local tests and previews do not prove GitHub rendering or repository permissions. After publication, verify:

- Complete a win by focusing during openings, attacking when focused, and guarding the assault; confirm the victory scene persists.
- Check mana spending/recovery, ultimate prerequisites and six-turn cooldown, and rejection of consecutive Guards. Confirm unavailable README controls are not links.
- Restart, then attack repeatedly to reach defeat; verify the defeat scene and restart again.
- Submit an old turn URL; confirm it closes with a refresh message and makes no game commit.
- Submit two actions for the same revision; only one may advance the game.
- Rerun a processed issue; confirm there is no second move or duplicate result comment.
- Inspect the actual profile at desktop and mobile sizes, in light/dark themes, and with reduced motion enabled. Check image freshness, all action links, and the still-image appearance.

These are real public game turns and will appear in the issue history and lifetime results.

## Recovery

Open **Actions → Aura the Guillotine → Run workflow**, select the default branch, and enter the game issue number. This retries a missed run, failed push, or missing acknowledgment. Refresh the profile for a new action if the original turn is now stale. Do not edit the event log or decrement revisions to replay an issue.

Failed workflow runs and still-open game issues are the operational signals. A persistence failure leaves the issue open; the job log reports the failure without dumping tokens or authenticated remote URLs. Missing/corrupt state, log revision mismatch, and malformed README markers stop processing rather than resetting a live battle.

To stop the game, disable the **Aura the Guillotine** workflow. To remove the visible section, delete its entire marked region; preserve state and event history if the game may return.

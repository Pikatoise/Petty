# Remaining Pocket windows

## Folder audit

| Files | Decision and evidence |
| --- | --- |
| `index.html`, `catalog.js`, `catalog.css` | Keep. The offline catalog loads the styles, scripts and data in order. Its router, demo session, localization helpers, preview stage and common controls serve the Pocket previews. |
| `pocket.css`, `pocket-creator.js`, `pocket-setup.js` | Keep as the accepted implementation of the palette, controls, creator, settings, confirmation and licenses. |
| `creator.js`, `pocket-creator.css` | Keep. The creator supplies selection, validation and notices. The stylesheet defines the Pocket first-pet and replacement forms. |
| `desktop.js`, `online.js` | Keep. These register the Pocket desktop and online windows, state selectors, demo actions and transitions. |
| `petty-data.js`, `export-data.py` | Keep the snapshot for offline use and the exporter for maintenance. The export check passed. The snapshot contains 232 string keys per language, 120 appearances and the license text. All 120 referenced atlas files exist. Preserve complete dictionaries because several keys are assembled at runtime. |
| `fonts/minecraft.ttf`, `icons/*.png`, `icons/Pixelarticons-LICENSE.txt` | Keep. Pocket loads Minecraft Rus. Its controls use all seven glyphs (arrows, check, cross, close, copyright and heart). Keep the attribution with the icons. |
| `fonts/modula.ttf` | Cleanup candidate. No catalog stylesheet or script references this font. Removing it would be a separate cleanup change. |
| [Earlier adaptation plan](adaptation-plan.md) | Links and feedback states for the accepted Pocket setup previews. |

The catalog also reads the existing sprite tree in `../assets/sprites/` for pets, the visitor, scene objects and tray artwork. Keep those relative paths when opening the catalog locally.

## Accepted references

| Reference | Reuse for |
| --- | --- |
| [First pet](index.html#pocket-first-pet) and [replacement form](index.html#pocket-creator/replace) | Pixel portrait, compact fields, selection controls, primary action and feedback. |
| [Settings](index.html#pocket-settings) | Lavender shell, heading, tabs, green display, secondary actions and anchored status messages. |
| [Replacement confirmation](index.html#pocket-replace) | Modal hierarchy, destructive action, cancel, focus and return to the originating control. |
| [Licenses](index.html#pocket-licenses) | Readable system body font for long text, scrolling and close control. |

All five references and their existing states are accepted. The work below covers eleven remaining catalog screens and their integration in the desktop scene. The catalog opens on the Pocket tutorial and provides direct navigation to the other Pocket previews.

## Implementation order

| Batch | Screens and design work | Acceptance walkthrough |
| --- | --- | --- |
| 1. Tutorial | [Tutorial](index.html#pocket-tutorial). Place each of the four existing illustrations in the Pocket display. Keep the step indicator and navigation in consistent positions across both languages. | Step forward and back, skip, finish and exercise the completion save error. First run leads to accepted first-pet creation. Replay from Pocket settings restores the originating settings state and focus. |
| 2. Desktop controls | [Tray](index.html#pocket-tray), [pet actions](index.html#pocket-interaction), [rewards](index.html#pocket-reward), integrated in the [desktop scene](index.html#pocket-scene). Use compact menu surfaces and pixel controls. Position the reward by the pet and keep its sprite visible. | Check release and debug trays, local and signed-in actions, sleep and busy restrictions. Play, pet and feed in the scene. Verify both rewards, tray destinations, guest entry and exit. |
| 3. Diagnostics and messages | [Developer panel](index.html#pocket-debug) and [system messages](index.html#pocket-system). Group diagnostics and the five tuning sections in a scrollable Pocket window. Use the confirmation pattern for recovery and short dialogs for informational messages. | Exercise numeric and slider synchronization, reset, load/save errors, invalid input and unavailable commands. Open all seven system states. Check log path readability and recovery accept/cancel. Verify that Network opens sign-in directly when signed out, even without a server connection. |
| 4. Account and friends | [Account](index.html#pocket-account), [friends](index.html#pocket-friends), [conversation](index.html#pocket-history). Use the accepted form, tabs and modal patterns. Give each contact action a clear target. Use the licenses body type for conversation text. | Sign in, register, handle validation, duplicate login, expiry, offline sign-out and errors. Exercise all four social sections, requests, duplicate/unavailable users, removal and blocking. Open history, load older letters, retry and return to the same contact context. Check empty, loading and unavailable views. |
| 5. Letters | [Compose](index.html#pocket-compose) and [incoming letters](index.html#pocket-incoming). Keep recipient and quota beside the draft, and show read status beside each visitor letter. Fit long messages in the reading area with the action still reachable. | Exercise loading, invalid text, no friends, missing recipient, quota reached, error, uncertain send and success. Retry with the same draft and recipient. Open a visitor letter, read all and simulate confirmation failure. Only confirmed reads change the displayed status. |

## Review and completion

1. Add a stable Pocket preview for each screen and expose its existing states. Use the shared demo data so the flow uses the same pet, contact, messages and quota.
2. Wire each batch into the Pocket flow as its destinations become available. Preserve return context across the tutorial, settings, scene, social dashboard and letters. Check direct state links as well as navigation from the preceding window.
3. Review each batch at the standard catalog preview width in Russian and English. Check the longest labels, body text, keyboard order, focus after close, disabled actions and high-contrast selection. At smaller widths verify that scaling and scrolling keep controls reachable.
4. Share links to each new window and its error or recovery states for owner acceptance. Apply feedback within the batch. Recheck the accepted references if shared styles or handlers change.
5. Finish with two offline walkthroughs from `index.html`: first run through creation and tray settings, then sign-in through friendship, compose, visitor reading and history. Confirm that the Pocket path visits the accepted and newly approved windows throughout. All implementation and review deliverables are confined to the HTML prototype.

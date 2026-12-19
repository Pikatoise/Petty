# Desktop development

## Build and run

Build on Windows with **.NET SDK 10**. From the repository root:

```powershell
dotnet build Petty.Desktop.slnx -c Release
dotnet run --project src/Petty.App
```

## Product and architecture

- Target Windows 11 x64; Windows 10 is best effort. Keep one active local pet on
  the primary monitor, Pocket UI, Russian/English and the custom tray popup.
  Appearance definitions live in `assets/breed-designs.json` and PNG/JSON packs.
- `Petty.Core` owns WPF/Win32-free domain rules, FSM, motion, clocks, scene math
  and persistence. `Petty.App` owns Windows integration, rendering and composition.
  `Petty.Assets` generates and validates sprites; the app never runs the generator.
- Behavior decides actions; animation renders them. Keep `App` and `PetSession`
  focused and tune defaults in `PetTuning`, rather than UI handlers.

## Behavior and persistence

- Creation selects species, breed, coat and name; coat arrows wrap. Rename existing
  pets in place while their bond is at nine points. Confirming replacement clears the
  state, backup and temporary copy before opening a fresh creator. Closing it exits.
  Subsequent startup resumes creation without a tutorial. Preferences and the
  signed-in account survive replacement. Each Settings tab has its own Save
  action. Language and autostart are saved together. Switching tabs keeps drafts.
  Closing Settings discards unsaved edits and keeps the app running.
- Pocket windows measure once, then keep their viewport stable across focus,
  tabs and expanded sections. Monitor bounds still constrain the window.
  Center ordinary windows and dialogs on screen. Content scrolls with the mouse
  wheel inside the frame without visible scrollbars. Speaker notices use a separate
  pixel bubble and restore a minimized owner before opening.
  UI scale is 75% of the design size, or 67.5% for the tutorial.
- Needs decay during active running time, including lock/fullscreen and pet sleep.
  Freeze while closed or during PC sleep/hibernation; use monotonic active time
  without offline catch-up. Pets never die; awake/sleep cycles are session-local.
- Bond uses local calendar days. The first completed meal with a satiety gain,
  play session, or petting session earns one point, up to nine. Every completed
  day without care costs one point, including while the app is closed. From five
  points, a pet that is not hungry can greet the owner once per launch.
- Sleep blocks play; petting pauses and resumes remaining sleep. Food can wake a
  hungry sleeper. Eating starts a fresh awake cycle. Actions cannot overlap;
  eating and exit reject user actions, and exit has highest priority.
- The hover menu follows at normal movement speed without freezing the pet.
  Detect the exposed pet rectangle, including transparent pixels, while preserving
  click-through. Hide on hover loss and during interactions, eating and exit.
- Bowl inventory is separate from satiety. Preserve `PetTuning` capacity and fill
  values; ignore clicks during pouring, and never feed through dragging.
  Pet and props share the eased floor.
- Preserve schema v1, atomic state replacement and `.bak` recovery. Never implicitly
  overwrite newer saves or missing appearances. Migrate `cat-orange-white` to
  `british-shorthair-blue` only after replacement art loads, preserving identity,
  needs and bowl data.
- User data defaults to `%LOCALAPPDATA%\Petty`, overridden by `--data-dir` or
  `PETTY_DATA_DIR`. Verification must use isolated data and leave owner saves and
  autostart untouched.
- Preserve the single-instance mutex. Tray Exit animates departure; Windows
  shutdown/logoff saves and closes promptly without animation or cancellation.
  Fatal errors log and close. Stop timers, release native icons and unsubscribe
  shell/power events. Explorer restart restores existing tray/window integration.
- Autostart defaults on after successful startup. Repair moved paths when enabled,
  respect disabled preferences and skip registry synchronization for isolated data.
- Keep developer UI/tuning Debug-only and `dev-tuning.json` separate. Exclude owner
  data and Debug settings from portable output.

## Rendering and Windows constraints

- Sprite cells are 64x64 pixel art with genuine alpha, nearest-neighbor scaling
  and consistent ground alignment. Keep props separate; validate PNG/grid/metadata
  and pixels, cache decoded frozen frames and advance by elapsed time. Read
  [sprite documentation](sprites.md) for format/regeneration.
- Default `AboveDesktop` uses a top-level, non-topmost window above Progman via
  `GetWindow(progman, GW_HWNDPREV)`. WorkerW is experimental: reparented layered WPF
  windows rendered nothing on the verified shell. Preserve the default strategy.
- WPF owns layered styles. Add only `WS_EX_TOOLWINDOW` with read-modify-write;
  replacing the style word breaks rendering. `ShowInTaskbar=False` uses a hidden
  owner; inspect ancestry with `GetAncestor`, rather than `GetParent`.
- `WM_NCHITTEST` returns `HTTRANSPARENT` on transparent pixels;
  `WM_MOUSEACTIVATE` returns `MA_NOACTIVATE`. Keep pet/props out of Alt+Tab and the
  taskbar, behind normal apps.
- The topmost taskbar covers the pet; standing on its upper edge is intentional.
  `WalkSurface` combines monitor bounds/work area with a genuinely visible taskbar;
  ignore auto-hide slivers and top bars. Preserve eased floor movement, full-width
  walking, arrival-driven completion and monitor-relative bowl recovery.
- Preserve `InvariantGlobalization=false` for WPF text input and
  `ShutdownMode.OnExplicitShutdown`: cancelling first creation exits explicitly,
  while closing secondary windows keeps the app running.

## Validation

Run the checks in [Desktop validation](desktop-validation.md). For changes to
accounts, friends, correspondence or postman visits, read [Desktop online](desktop-online.md).

## Windows release

```powershell
./scripts/publish-portable.ps1
# Optional ZIP for distribution:
./scripts/publish-portable.ps1 -Zip
```

The Windows x64 release is a single `Petty.exe` that uses the installed .NET 10
Desktop Runtime and opens directly from its folder. It stores data in
`%LOCALAPPDATA%/Petty` by default. To carry a separate local pet and settings with a
portable copy, start it with `--data-dir` pointing to a writable folder beside the
executable. Custom data directories skip Windows autostart. Online credentials
remain tied to the Windows user through DPAPI.

## Desktop release CI

[`desktop-release.yml`](../.github/workflows/desktop-release.yml) is manual and restricted to `master`. It
checks Desktop only, requires an unused matching version tag, builds the existing
single `Petty.exe`, atomically creates that tag at the built commit, and creates a
**draft** GitHub Release. Configure the `desktop-release`
GitHub environment with required reviewers and a `master` branch restriction before
using it; review/publication of the draft remains explicit. No ZIP is generated.
Actions are pinned to reviewed commit SHAs; maintain those pins intentionally.

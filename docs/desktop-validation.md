# Desktop validation

## Automated checks

Run from the repository root on Windows with .NET SDK 10. Use both test
configurations for Debug guards or shared behavior changes.

```powershell
dotnet test Petty.Desktop.slnx -c Debug
dotnet test Petty.Desktop.slnx -c Release

dotnet run --project scripts/ContentVerification -c Debug
dotnet run --project scripts/ContentVerification -c Release
dotnet run --project src/Petty.Assets -c Release -- --verify
```

Preserve regression coverage for recovery, clocks and sleep, interactions, metadata,
localization and shell geometry.

## Content verification

Loads all 120 regular and 120 mail atlases through the WPF runtime loader, validates
pack metadata and pixels, checks frozen frames and alpha hit testing, verifies
24 distinct breed silhouettes, and exercises both species, all breed previews,
coat cycling and wraparound, and existing-coat recreation in RU/EN. It compares
regenerated PNG bytes against the repository assets after WPF DPI initialization.

Creator content is rendered without showing windows at 200% into `artifacts/verification/content/creator-*.png`.
Debug also opens an invisible developer panel to verify stable dimensions and scrolling when expanding all sections.
Adaptive layout checks cover RU/EN dialogs and tray content at normal and compact DIP budgets,
including Pocket window frames, the species/breed/coat selector, explicit per-tab
settings saves, discarded drafts and scrolling to final actions. Interaction action previews cover
720p, Full HD, the reference display and 4K at representative DPI scales.
Tutorial checks exercise four independent WPF Pages in a Frame, passive scenes in RU/EN,
first-run/replay navigation, fixed header/footer bounds, last-page Skip visibility,
completion-save failure feedback and scrolling confined to each page. Preview frames are written
to `artifacts/verification/content/tutorial-*.png` without showing tutorial windows.
Online window checks use an in-memory token store and fake HTTP responses, without
starting SignalR or contacting a server. They render account/friends/composition/history/
incoming views in RU/EN, verify compact friends scrolling, quota refresh after 10/10,
and closing/reopening and acknowledging an incoming snapshot.
Additional regressions hold a friend mutation in flight while publishing newer
snapshots, verify unchanged mailbox publications retain friend rows, and load 1000
history letters while checking bounded/recycled visual rows and cursor/reset behavior.
A hidden native pet window counts placement messages to verify identical rounded
geometry skips positioning while movement, floor, scale and reattachment still apply.
`artifacts/verification/content/play/` contains a contact sheet and standalone animated preview
sampled by the real Core scene implementation, with the runtime WPF frame controller.
This does not modify pet data, registry settings, preferences or the running pet.
Verification output is disposable and can be deleted after inspection.

## Windows release verification

For Windows lifecycle changes, close other Petty instances first and run the
harness with isolated data from the repository root.

```powershell
dotnet run --project scripts/WindowsReleaseVerification -c Release

# Optional isolated tutorial startup/replay scenarios:
$env:PETTY_VERIFY_TUTORIAL = '1'
dotnet run --project scripts/WindowsReleaseVerification -c Release
Remove-Item Env:PETTY_VERIFY_TUTORIAL
```

Routine visual and desktop acceptance belongs to the owner. Automated and
simulated checks leave animation quality, live hover, DPI, z-order, shell restart and logoff for
owner verification. Report these limits. Use [local online acceptance](online-acceptance.md)
for combined server and client checks.

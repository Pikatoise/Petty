# Production sprite packs

Paths below are relative to `assets/sprites/` unless otherwise indicated.

The bundled catalog contains 120 regular atlases for 24 breeds with five coats
each. [`assets/breed-designs.json`](../assets/breed-designs.json) defines anatomy,
palettes, markings and ordering. The first coat of each breed is its creator default.

## Files and format

`packs/<breed-id>/<breed-id>-<coat-id>.png` and its matching JSON form one variant.
Petty.Assets generates the original pixel art in C#.
All atlases are 512×512: eight columns and eight rows of 64×64 cells. Frames are
row-major and clips occupy contiguous ranges; they need not start on a row boundary.
Artwork uses a 32×32 logical grid expanded exactly 2×, binary alpha and ground row 53.
The app caches decoded frames and displays them with nearest-neighbour scaling.

| Clip | Frames | FPS | Loop |
|---|---:|---:|---|
| idle | 8 | 6 | yes |
| walk | 8 | 10 | yes |
| run | 8 | 14 | yes |
| eat | 6 | 7 | yes |
| sleep | 4 | 3 | yes |
| play | 12 | 10 | yes |
| pet | 6 | 5 | yes |
| tired | 4 | 4 | yes |
| exit | 8 | 10 | no |

The head, ears, torso proportions and tail vary by breed. Coat markings are applied in
local body-part coordinates, preserving identity across poses. Breeds share the
gait structure. Review the rendered animations when changing the generator or designs.

Props and icons are separate files at the root of `assets/sprites/`: five bowl levels (24×24), six pouring frames
(24×32), ball and hand (16×16), tray icon (32×32), plus `petty.ico`.
Regular pet frames and interaction props are separate.

## Reproduce and verify

Run from the repository root on Windows with .NET 10:

```powershell
dotnet run --project src/Petty.Assets -c Release -- --regenerate
dotnet run --project src/Petty.Assets -c Release -- --verify
dotnet run --project src/Petty.Assets -c Release -- --verify --pack assets/sprites/packs/siamese
```

See [Desktop validation](desktop-validation.md#content-verification) for runtime
and screenshot checks.

Normal generation creates missing atlas pairs. Use `--regenerate` after editing design
configurations or renderer code. Valid handcrafted packs can be supplied unchanged in the
same metadata format; runtime never runs the generator. Pack validation accepts the old
three-coat pack format as well as the current five-coat format. New repository packs are
covered by tests enforcing exactly twenty-four breeds and 120 variants.

PNG DPI metadata is fixed at 96 for repeatability across console/WPF rendering contexts.

## Runtime and compatibility

Optional metadata fields include speciesId, breedId, coatId, displayName and isDefault.
`playContactX`/`playContactY` identify the extended paw in sprite pixels. The runtime
uses this point to align the ball for each breed; older/custom sheets use a fallback.
Play frames and ball contacts share an absolute scene clock (frames 3/9 in the installed
12-frame clips); the final strike rolls the ball past the primary display edge.
User sprite roots at `<data-dir>/sprites/`, including nested packs, take precedence over
bundled IDs. Duplicate IDs within a root, invalid metadata and malformed sheets are rejected.
Existing recursive build/publish rules include every pack PNG/JSON.

See [Desktop persistence](desktop-development.md#behavior-and-persistence) for
legacy appearance migration and missing-appearance recovery.

## Mail sprite packs

`mail-packs/<breed-id>/<asset-id>-mail.png` and matching JSON contain the 120
prebuilt visitor appearances. These compact 512×320 atlases use the same 64×64
cells, 2× logical pixel grid, binary alpha and ground row 53 as regular pets.
They contain 36 frames; the four unused cells remain transparent.

| Clip | Frames | FPS | Loop |
|---|---:|---:|---|
| mail-walk | 8 | 10 | yes |
| mail-sit | 8 | 10 | no |
| mail-idle | 8 | 6 | yes |
| mail-exit | 12 | 10 | no |

The leather satchel and envelope emblem are baked into each breed's body pose
at asset generation time. Sitting folds the rear legs; exit first rises from the
seated pose, then walks. No runtime composition or image generation is needed.
The normal generation/verification commands cover both regular and mail packs.

Mail packs are embedded in Desktop by the existing extraction scheme, but kept
outside `packs/` so they never appear in the creator or replace a local pet.
Load an explicit mail atlas through `SpriteSheetLoader.Load(directory, assetId +
"-mail", mail: true)`; this validates the four mail clips and retains the existing
frozen-frame and alpha-mask behavior. See [guest delivery](desktop-online.md#guest-delivery)
for runtime fallback and visit scheduling.

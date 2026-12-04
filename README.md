<p align="center"><strong>English</strong> | <a href="README.ru.md">Русский</a></p>
<p align="center"><img src="assets/sprites/tray-cat.png" width="64" height="64" alt="Petty pixel cat"></p>
<h1 align="center">Petty</h1>
<p align="center">A pixel-art pet that lives on your Windows desktop.</p>
<p align="center">
  <a href="https://github.com/Pikatoise/Petty/releases/latest"><img src="https://img.shields.io/github/v/release/Pikatoise/Petty?style=flat-square" alt="Latest release"></a>
  <a href="https://github.com/Pikatoise/Petty/actions/workflows/server-build.yml"><img src="https://img.shields.io/github/actions/workflow/status/Pikatoise/Petty/server-build.yml?branch=master&amp;style=flat-square&amp;label=Server%20CI" alt="Server CI status"></a>
  <a href="LICENSE.txt"><img src="https://img.shields.io/badge/license-MIT-64748B?style=flat-square" alt="MIT License"></a>
</p>
<p align="center">
  <img src="https://img.shields.io/badge/Windows_11-x64-0078D4?style=flat-square" alt="Windows 11 x64">
  <img src="https://img.shields.io/badge/.NET-10-512BD4?style=flat-square" alt=".NET 10">
</p>
<p align="center"><a href="#getting-started">Getting Started</a> · <a href="#usage">Usage</a> · <a href="#documentation">Documentation</a> · <a href="https://github.com/Pikatoise/Petty/issues">Report an Issue</a></p>

<p align="center"><img src="assets/readme/desktop-life.gif" width="900" alt="Five Petty animations above a Windows taskbar: running, sleeping, eating, playing and petting"></p>
<p align="center"><em>Petty on the desktop, from left to right: running, sleeping, eating, playing and petting.</em></p>

## Overview

Petty keeps one cat or dog on your primary monitor. It walks and rests behind ordinary windows, while a tray menu gives you access to settings. You can raise your pet offline or connect to a compatible Petty server for friends and letters.

## Features

- Choose from eight breeds with five coats each. Walks, sleep, meals, petting and ball play use animated pixel art.
- Save the pet's name, needs, and bowl level and position between sessions. Needs change only while the app is running and the computer is awake.
- Use the interface in English or Russian, replay the tutorial and manage autostart in Settings.
- With a configured server, add friends by login, manage blocks, exchange text letters and browse conversation history. The sender's pet arrives as an animated postman.

<details>
<summary>Available breeds</summary>

| Cats | Dogs |
| :---: | :---: |
| <img src="assets/readme/breeds/british-shorthair.png" width="72" alt=""><br>British Shorthair | <img src="assets/readme/breeds/cardigan-corgi.png" width="72" alt=""><br>Cardigan Welsh Corgi |
| <img src="assets/readme/breeds/maine-coon.png" width="72" alt=""><br>Maine Coon | <img src="assets/readme/breeds/dachshund.png" width="72" alt=""><br>Dachshund |
| <img src="assets/readme/breeds/siamese.png" width="72" alt=""><br>Siamese | <img src="assets/readme/breeds/border-collie.png" width="72" alt=""><br>Border Collie |
| <img src="assets/readme/breeds/persian.png" width="72" alt=""><br>Persian | <img src="assets/readme/breeds/siberian-husky.png" width="72" alt=""><br>Siberian Husky |

</details>

## Tech Stack

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://skillicons.dev/icons?i=cs,dotnet,postgres,docker&amp;theme=dark">
  <source media="(prefers-color-scheme: light)" srcset="https://skillicons.dev/icons?i=cs,dotnet,postgres,docker&amp;theme=light">
  <img src="https://skillicons.dev/icons?i=cs,dotnet,postgres,docker&amp;theme=light" alt="C#, .NET, PostgreSQL and Docker">
</picture>

## Technical Highlights

### A local simulation and an optional server

The WPF client handles Windows placement and rendering. A separate .NET library handles behavior, active time and local saves. The ASP.NET Core backend stores accounts, friendships and letters in PostgreSQL. SignalR notifies the client about changes and REST fetches the updated state.

## Screenshots

<p align="center"><img src="assets/readme/create-pet.png" width="700" alt="Petty creation wizard with Juniper, a Maine Coon, and the coat selector"></p>
<p align="center"><em>Choose a breed, cycle through coats and name your pet.</em></p>

<p align="center"><img src="assets/readme/incoming-letter.png" width="640" alt="Petty incoming mail from the fictional account maple_post with one letter expanded and marked Read"></p>
<p align="center"><em>Expanding a letter marks it as read after the server confirms the update.</em></p>

## Getting Started

### Play the released version

1. On Windows 11 x64, install the [.NET 10 Desktop Runtime x64](https://dotnet.microsoft.com/download/dotnet/10.0). Windows 10 support is best effort.
2. Download `Petty.exe` from the [latest release](https://github.com/Pikatoise/Petty/releases/latest) and run it from a folder of your choice. The executable includes artwork and license notices and runs without administrator privileges or a separate Petty installer.
3. Finish or skip the tutorial, then choose a species, breed, coat and name.

The latest published release is [v2.0.0](https://github.com/Pikatoise/Petty/releases/tag/v2.0.0). The default branch also contains subsequent backend changes.

### Build the desktop client from source

With the .NET 10 SDK installed, run these commands from the repository root in PowerShell.

```powershell
dotnet build Petty.Desktop.slnx -c Release
dotnet run --project src/Petty.App -c Release --no-build
```

Exit any running Petty through its tray icon before launching the build. Petty allows one instance per Windows session.

## Configuration

- **Local data.** Petty keeps saves and preferences in `%LOCALAPPDATA%\Petty`. Autostart is enabled after a successful first launch and can be disabled in Settings.
- **Online.** Set `PETTY_SERVER_URL` to the origin of a compatible server before launching Petty. Use HTTPS for hosted servers. The client also accepts HTTP on loopback for local development. See the [connection settings](DEVELOPMENT.md#desktop-online-infrastructure) and [server deployment guide](deploy/README.md).
- **Account data.** Accounts, friendships and letters live on the server. Windows protects locally stored session tokens. Registration uses a login and password without email. Password recovery is unavailable, and a new sign-in ends the previous session.

## Usage

- Hover over your pet and choose **Play** or **Pet**. You can pet a sleeping companion and play once it wakes.
- Click the bowl to add 25 units of food, up to 100. Drag it to move it while the pet is away from the bowl and it is not pouring.
- Open Settings from the tray to rename or replace your pet, change languages or replay the tutorial. Closing Settings leaves Petty running. Choose **Exit** from the tray to save state and close.
- With a server configured, open **Account and friends**, register or sign in, and add another user by login. Use **Write a letter** in the pet's interaction menu. The postman waits until you read all letters in the visit and close the reading window. You can send up to ten unread letters to each friend.

<details>
<summary>Move, update or uninstall Petty</summary>

- After moving the executable, launch it once to refresh its autostart path if enabled.
- To update, exit through the tray and replace `Petty.exe`. Leave the separate save folder in place.
- To uninstall, disable autostart in Settings, exit Petty and delete the executable. Deleting the save folder removes your local pet and preferences. Server data remains on the server.

</details>

## Documentation

- [Development, architecture, API and tests](DEVELOPMENT.md)
- [Server deployment, backups and CI](deploy/README.md)
- [Local online acceptance walkthrough](tests/E2E/README.md)
- [Sprite format and asset generation](assets/sprites/README.md)

## License

Petty is available under the [MIT License](LICENSE.txt). The bundled pet sprites are original procedural artwork from the repository's asset generator. The release includes the MIT license for WPF UI and its upstream notices, including the terms for Segoe Fluent Icons, under the license control in Settings.

<p align="center"><a href="https://github.com/Pikatoise"><img src="https://avatars.githubusercontent.com/u/89105378?v=4" width="48" alt="Pikatoise"></a></p>
<p align="center"><strong>Pikatoise</strong> · <a href="https://github.com/Pikatoise">GitHub</a></p>

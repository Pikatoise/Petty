<p align="center"><strong>English</strong> | <a href="README.ru.md">Русский</a></p>
<h1 align="center"><img src="assets/sprites/tray-cat.png" width="48" alt=""> Petty</h1>
<p align="center">A free, open-source desktop pet for Windows 11. Raise a pixel-art cat or dog offline.</p>
<p align="center"><a href="https://pikatoise.github.io/Petty/">Petty website</a> · <a href="#faq">FAQ</a></p>
<p align="center"><a href="https://github.com/Pikatoise/Petty/releases/latest/download/Petty.exe"><img src="https://img.shields.io/badge/Download-Petty.exe-644780?style=for-the-badge" alt="Download Petty.exe"></a></p>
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

Petty keeps one cat or dog on your primary monitor. It walks and rests behind ordinary windows, while a tray menu gives you access to settings. Care works offline. When you and a friend connect to the same compatible Petty server, their pet can visit your desktop to deliver a letter.

## Features

- Pick one of 24 breeds and five coats per breed for 120 different looks. Watch your companion run, nap, eat and chase a ball.
- Build a bond with daily care. At **5 points**, a pet that isn’t hungry can greet you once per launch. At **9 points**, you can change its name.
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
| <img src="assets/readme/breeds/ragdoll.png" width="72" alt=""><br>Ragdoll | <img src="assets/readme/breeds/french-bulldog.png" width="72" alt=""><br>French Bulldog |
| <img src="assets/readme/breeds/exotic.png" width="72" alt=""><br>Exotic Shorthair | <img src="assets/readme/breeds/labrador-retriever.png" width="72" alt=""><br>Labrador Retriever |
| <img src="assets/readme/breeds/devon-rex.png" width="72" alt=""><br>Devon Rex | <img src="assets/readme/breeds/golden-retriever.png" width="72" alt=""><br>Golden Retriever |
| <img src="assets/readme/breeds/abyssinian.png" width="72" alt=""><br>Abyssinian | <img src="assets/readme/breeds/german-shepherd.png" width="72" alt=""><br>German Shepherd Dog |
| <img src="assets/readme/breeds/siberian.png" width="72" alt=""><br>Siberian | <img src="assets/readme/breeds/poodle.png" width="72" alt=""><br>Poodle |
| <img src="assets/readme/breeds/american-shorthair.png" width="72" alt=""><br>American Shorthair | <img src="assets/readme/breeds/beagle.png" width="72" alt=""><br>Beagle |
| <img src="assets/readme/breeds/russian-blue.png" width="72" alt=""><br>Russian Blue | <img src="assets/readme/breeds/rottweiler.png" width="72" alt=""><br>Rottweiler |
| — | <img src="assets/readme/breeds/german-shorthaired-pointer.png" width="72" alt=""><br>German Shorthaired Pointer |
| — | <img src="assets/readme/breeds/bulldog.png" width="72" alt=""><br>Bulldog |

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

<details>
<summary>Explore the Pocket interface</summary>

| Pocket | Preview |
| :---: | :---: |
| <img src="assets/readme/tutorial.png" width="320" alt="Meet your companion"><br>Meet your companion | <img src="assets/readme/create-pet.png" width="320" alt="Pick a coat and name"><br>Pick a coat and name |
| <img src="assets/readme/settings.png" width="320" alt="Check your bond"><br>Check your bond | <img src="assets/readme/tray.png" width="320" alt="Open the tray menu"><br>Open the tray menu |
| <img src="assets/readme/login.png" width="320" alt="Sign in or register"><br>Sign in or register | <img src="assets/readme/friends.png" width="320" alt="Manage friends"><br>Manage friends |
| <img src="assets/readme/write-letter.png" width="320" alt="Write a letter"><br>Write a letter | <img src="assets/readme/incoming-letter.png" width="320" alt="Read visiting mail"><br>Read visiting mail |
| <img src="assets/readme/history.png" width="320" alt="Browse past letters"><br>Browse past letters | <img src="assets/readme/actions.png" width="180" alt="Play, pet or write"><br>Play, pet or write |

</details>

## Getting Started

### Play the released version

1. On Windows 11 x64, install the [.NET 10 Desktop Runtime x64](https://dotnet.microsoft.com/download/dotnet/10.0). Windows 10 support is best effort.
2. Download `Petty.exe` from the [latest release](https://github.com/Pikatoise/Petty/releases/latest) and run it from a folder of your choice. The executable includes artwork and license notices and runs without administrator privileges or a separate Petty installer.
3. Finish or skip the tutorial, then choose a species, breed, coat and name.

For online play with the new breeds, update the server to 2.1.0 as well. Offline play needs no account.

### Build the desktop client from source

With the .NET 10 SDK installed, run these commands from the repository root in PowerShell.

```powershell
dotnet build Petty.Desktop.slnx -c Release
dotnet run --project src/Petty.App -c Release --no-build
```

Exit any running Petty through its tray icon before launching the build. Petty allows one instance per Windows session.

## Configuration

- **Local data.** Petty keeps saves and preferences in `%LOCALAPPDATA%\Petty`. Autostart is enabled after a successful first launch and can be disabled in Settings.
- **Separate saves.** Run `Petty.exe --data-dir .\PettyData` from a writable folder. Custom save locations skip autostart and Windows credentials stay on the original machine.
- **Online.** Set `PETTY_SERVER_URL` to the origin of a compatible server before launching Petty. Use HTTPS for hosted servers. The client also accepts HTTP on loopback for local development. See the [connection settings](docs/desktop-online.md) and [server deployment guide](docs/deployment.md).
- **Account data.** Accounts, friendships and letters live on the server. Windows protects locally stored session tokens. Registration uses a login and password without email. Password recovery is unavailable, and a new sign-in ends the previous session.

## Usage

- The first completed play session, petting session or meal that increases satiety earns one point per local day. Each full day without care costs one point, even while Petty is closed.
- Hover over your pet and choose **Play** or **Pet**. You can pet a sleeping companion and play once it wakes.
- Click the bowl to add 25 units of food, up to 100. Drag it to move it while the pet is away from the bowl and it is not pouring.
- Open Settings from the tray to rename your pet at 9 points or replace it, change languages or replay the tutorial. Closing Settings leaves Petty running. Choose **Exit** from the tray to save state and close.
- With a server configured, open **Network**, register or sign in, and add another user by login. Use **Write a letter** in the pet's interaction menu. The postman waits until you read all letters in the visit and close the reading window. You can send up to ten unread letters to each friend.
- Save each Settings tab separately. Closing the window discards unsaved edits. Replacing a pet deletes its local save and backup.

<details>
<summary>Move, update or uninstall Petty</summary>

- After moving the executable, launch it once to refresh its autostart path if enabled.
- To update, exit through the tray and replace `Petty.exe`. Leave the separate save folder in place.
- To uninstall, disable autostart in Settings, exit Petty and delete the executable. Deleting the save folder removes your local pet and preferences. Server data remains on the server.

</details>

## FAQ

**Do I need to install Petty?** Run the single `Petty.exe` file after installing the .NET 10 Desktop Runtime x64. See the [Windows setup guide](https://pikatoise.github.io/Petty/download/).

**Do I need an account?** Only for [friends and letters](https://pikatoise.github.io/Petty/friends/). Feeding, playing and building a bond work offline.

**Where is my pet saved?** The default folder is `%LOCALAPPDATA%\Petty`. Keep it when updating the executable.

## Documentation

- [Desktop development](docs/desktop-development.md) · [Validation](docs/desktop-validation.md) · [Online setup](docs/desktop-online.md)
- [Backend and tests](docs/backend-development.md) · [Accounts](docs/accounts-api.md) · [Friends](docs/friends-api.md) · [Letters](docs/letters-api.md) · [Mailbox](docs/mailbox-realtime.md)
- [Server deployment, backups and CI](docs/deployment.md)
- [Local online acceptance walkthrough](docs/online-acceptance.md)
- [Sprite format and asset generation](docs/sprites.md)

## License

Petty is available under the [MIT License](LICENSE.txt). The bundled pet sprites are original procedural artwork from the repository's asset generator. The release includes the MIT license for WPF UI and its upstream notices, including the terms for Segoe Fluent Icons, under the license control in Settings.
The app also includes [Pixelarticons](src/Petty.App/Resources/Icons/Pixelarticons-LICENSE.txt).

<p align="center"><a href="https://github.com/Pikatoise"><img src="https://avatars.githubusercontent.com/u/89105378?v=4" width="48" alt="Pikatoise"></a></p>
<p align="center"><strong>Pikatoise</strong> · <a href="https://github.com/Pikatoise">GitHub</a></p>

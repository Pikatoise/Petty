# Petty - project instructions

## Working agreement

- Respond briefly in Russian. Write code, comments and documentation in English;
  every Markdown file except `README.md` must be in English.
- Commit, push and build distribution ZIPs only when explicitly requested.
- Review proposed `README.md` changes with the owner before editing it.
- Follow `.editorconfig` and `Settings.XamlStyler`. Use `scripts/format.ps1` to
  format code and `scripts/format.ps1 -Check` to verify it.
- Keep changes focused; report changes, checks and remaining uncertainty.
- Keep project documentation in `docs/` and use the index below to find it.
  Avoid session handoff archives and progress logs.
- Use `artifacts/` for disposable verification output and remove it after the task.
  Retain only the newest requested portable release under `artifacts/portable/`.
- Prefer built-in .NET and existing modules; justify additional dependencies.

## Read the relevant instructions

- **Desktop:** read [Desktop development](docs/desktop-development.md) before
  changing `Petty.App`, `Petty.Core`, `Petty.Assets`, desktop tests, sprite assets
  or Windows verification and publishing scripts. Read [Desktop online](docs/desktop-online.md)
  for account, friends, correspondence or postman changes.
- **Backend:** read [Backend development](docs/backend-development.md) before
  changing any `Petty.Server.*` project, server tests or deployment configuration.
  Read the relevant API and delivery documents below before changing contracts,
  authorization, transactions or delivery semantics.
- **Shared online client or protocol:** read the Desktop and Backend guidance,
  [Desktop online](docs/desktop-online.md) and the affected API or realtime contract
  before changing `Petty.Online.Client` or REST/SignalR contracts consumed by Desktop.

These documents supplement this file. Their rules also apply to the related
projects and scripts listed above, outside their own directories.

## Project boundaries and validation

Petty has a Windows desktop client and an independently buildable Windows/Linux
backend. Optional accounts, friends and letters are implemented; local simulation
and local saves remain independent of network availability. Sounds, runtime AI
and an automatic updater are outside the product scope.

- `Petty.Desktop.slnx` builds the client; `Petty.Server.slnx` builds the backend.
  Server projects must remain independent of Desktop, Core, Assets, WPF and Win32.
- `Petty.Online.Client` is platform-neutral and independent of server assemblies,
  WPF and the local pet model. Keep server configuration and credentials out of
  `pet-state.json`.
- Use .NET SDK 10. Run targeted checks during development and the relevant
  solution/harness checks from the component instructions before completion.
  Cross-component changes require both sets of checks.
- Preserve regression coverage when removing redundant tests; test count is not
  a quality target. Documentation-only changes need link/content checks rather
  than application builds.

## Documentation

| Document | What to find |
| --- | --- |
| [README](README.md) | Features, installation, everyday use and local data. |
| [Desktop development](docs/desktop-development.md) | Windows architecture, pet behavior, saves, rendering, build and portable releases. |
| [Desktop validation](docs/desktop-validation.md) | Debug and Release checks, content and Windows harnesses, generated previews and owner acceptance limits. |
| [Desktop online](docs/desktop-online.md) | Server origin, session storage, retries, synchronization, account UI and guest visits. |
| [Backend development](docs/backend-development.md) | Server architecture, persistence rules, local setup, migrations, health checks and PostgreSQL tests. |
| [Accounts API](docs/accounts-api.md) | Registration, authentication, sessions, profiles, errors and rate limits. |
| [Friends API](docs/friends-api.md) | Requests, consent, blocking, public profiles and relationship locking. |
| [Letters API](docs/letters-api.md) | Letter sends, read confirmations, quota, history and idempotent retries. |
| [Mailbox and realtime](docs/mailbox-realtime.md) | Mailbox snapshots, SignalR events, session routing and recovery. |
| [Sprite packs](docs/sprites.md) | Regular and mail atlas formats, generation, validation and compatibility. |
| [Production deployment](docs/deployment.md) | Server hosting, migrations, backups, recovery, monitoring and CI. |
| [Local online acceptance](docs/online-acceptance.md) | Isolated backend and client setup, fixtures and manual E2E checks. |
| [Optimization measurements](docs/OPTIMIZATION.md) | Dated Desktop and backend CPU, memory and allocation measurements. |

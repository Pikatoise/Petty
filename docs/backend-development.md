# Backend development

## Architecture and persistence

`Petty.Server.slnx` contains the cross-platform .NET 10 Domain, Application,
Infrastructure and Api projects and server tests. The Desktop solution builds
separately.

Use ASP.NET Core Controllers and scoped Mediator. Domain is platform-free,
Application owns use cases, Infrastructure owns storage, and Api owns transport
and composition. Keep business decisions in use cases.

Business persistence uses EF Core, feature-specific repositories and Unit of Work.
`AccountRepository`, `SessionRepository`, `FriendshipRepository` and `LetterRepository`
share the scoped `ServerDbContext`, which implements `IUnitOfWork`. Identity's
user store also defers saving to Unit of Work. Handlers commit explicitly through
`IUnitOfWork`. Session changes lock the account row in a transaction. A partial
unique index enforces one unrevoked session per account.

Preserve transaction and row-lock boundaries for session rotation, friendship
changes and letter/quota checks. Idempotent retries must preserve ownership,
friendship and concurrency guarantees. Preserve password hashing strength and
keep tokens and letter bodies out of logs.

## Local setup

Use .NET SDK 10 and PostgreSQL 17 or newer. Supply the connection string through
`ConnectionStrings__Petty` (environment variable) or a local secret provider. Never
commit credentials. For example, in PowerShell, replace the placeholders locally:

```powershell
$env:ConnectionStrings__Petty = 'Host=localhost;Port=5432;Database=petty;Username=<user>;Password=<password>;Maximum Pool Size=20;Timeout=5;Command Timeout=10'
# Development key for this shell. Keep a stable key in a secret provider for hosting.
$keyBytes = New-Object byte[] 32
$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($keyBytes)
$rng.Dispose()
$env:Auth__SigningKey = [Convert]::ToBase64String($keyBytes)
dotnet tool restore
dotnet ef database update --project src/Petty.Server.Infrastructure --startup-project src/Petty.Server.Api --configuration Release
dotnet run --project src/Petty.Server.Api --configuration Release --no-launch-profile -- --urls http://127.0.0.1:5080
```

On Linux, use `export ConnectionStrings__Petty='...'` and
`export Auth__SigningKey='<base64-encoded random key>'`; the `dotnet` commands are
identical. The signing key must contain at least 32 random bytes before base64
encoding. Optional `Auth__Issuer` and `Auth__Audience` default to `Petty.Server` and
`Petty.Desktop`. Apply migrations explicitly before running the API. The migrations
include an empty baseline, Identity/session, friendship/block and letter tables. Startup never
creates or migrates a database automatically.

- `GET /health/live`: process liveness, without querying PostgreSQL.
- `GET /health/ready`: 200 only when PostgreSQL is reachable and all migrations
  are applied; otherwise 503. Responses contain no database or exception details.

## Validation

Run from the repository root on Windows or Linux with .NET SDK 10.

```powershell
dotnet build Petty.Server.slnx -c Release
dotnet test Petty.Server.slnx -c Release
```

## PostgreSQL integration tests

The normal test command runs composition tests and explicitly skips PostgreSQL
tests when `PETTY_TEST_POSTGRES` is absent. To exercise registration, rotation,
revocation, concurrent login/refresh, profile ownership, token validation,
friend consent, crossed requests, block races, stale-request rejection, mail quota,
send retries, snapshot reads, history pagination, queue ordering/restart recovery,
WebSocket routing, revocation/expiry and failed-push recovery, point
it at a **disposable** database whose name starts with `petty_test_`:

```powershell
$env:PETTY_TEST_POSTGRES = 'Host=localhost;Database=petty_test_auth;Username=<test-user>;Password=<test-password>'
dotnet test Petty.Server.slnx -c Release
Remove-Item Env:PETTY_TEST_POSTGRES
```

These tests apply migrations and insert isolated test accounts. They never use
`ConnectionStrings__Petty` as a fallback. The database-name guard helps prevent
accidental use of the app's database; dispose of the test database afterward.

Run the PostgreSQL tests for changes to persistence, authentication, friendship,
letters or SignalR. Report any skips.

## Deployment and contracts

Development HTTP is loopback-only. Public hosting requires TLS/WSS and explicit
domain and proxy configuration. The default `AllowedHosts` allows only localhost.
See [production deployment](deployment.md) for operator steps. Publish backend
runtime files with `dotnet publish src/Petty.Server.Api -c Release -o artifacts/server`.

Follow the existing ProblemDetails codes and rate limits. Coordinate contracts
with the shared client and [Desktop online](desktop-online.md). Consult the
[accounts](accounts-api.md), [friends](friends-api.md), [letters](letters-api.md)
and [mailbox and realtime](mailbox-realtime.md) contracts before changing their
behavior. See [local online acceptance](online-acceptance.md) for end-to-end
verification.

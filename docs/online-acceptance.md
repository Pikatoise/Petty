# Local online acceptance

Reusable owner-operated E2E template for Windows 11, .NET SDK 10 and Docker
with Linux containers. Run commands from the repository root in Windows
PowerShell. No production deployment, release packaging or second Petty instance
is needed. Close any running Petty through its tray before starting.

Use the disposable loopback database and test accounts below. The fixture creates
friendships and letters through the API. For general Windows checks, see
[Desktop validation](desktop-validation.md#windows-release-verification).

## 1. Start an isolated backend (terminal A)

```powershell
$ErrorActionPreference = 'Stop'
$dbPassword = [Guid]::NewGuid().ToString('N')
$env:POSTGRES_PASSWORD = $dbPassword
docker run --detach --rm --name petty-e2-postgres `
    -e POSTGRES_PASSWORD -e POSTGRES_USER=petty_e2 -e POSTGRES_DB=petty_test_e2 `
    -p 127.0.0.1::5432 --tmpfs /var/lib/postgresql/data postgres:17
if ($LASTEXITCODE -ne 0) { throw 'Database startup failed; do not reuse another database.' }
Remove-Item Env:POSTGRES_PASSWORD
$portMapping = docker port petty-e2-postgres 5432/tcp
if ($LASTEXITCODE -ne 0) { throw 'Could not resolve the database port.' }
$dbPort = ($portMapping.Trim() -split ':')[-1]
$env:ConnectionStrings__Petty = "Host=127.0.0.1;Port=$dbPort;Database=petty_test_e2;Username=petty_e2;Password=$dbPassword;GSS Encryption Mode=Disable"
$bytes = New-Object byte[] 32
$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$rng.Dispose()
$env:Auth__SigningKey = [Convert]::ToBase64String($bytes)
$env:ASPNETCORE_ENVIRONMENT = 'Production'
$env:ASPNETCORE_URLS = 'http://127.0.0.1:5187'
for ($attempt = 0; $attempt -lt 30; $attempt++) {
    docker exec petty-e2-postgres pg_isready -h 127.0.0.1 -U petty_e2 -d petty_test_e2
    if ($LASTEXITCODE -eq 0) { break }
    if ($attempt -eq 29) { throw 'Database did not become ready.' }
    Start-Sleep -Milliseconds 500
}
dotnet tool restore
if ($LASTEXITCODE -ne 0) { throw 'Tool restore failed.' }
dotnet ef database update --project src/Petty.Server.Infrastructure `
    --startup-project src/Petty.Server.Api --configuration Release
if ($LASTEXITCODE -ne 0) { throw 'Migration failed.' }
dotnet run --project src/Petty.Server.Api -c Release --no-launch-profile
```

Keep terminal A open. Use a free port 5187 and stop any earlier test before
starting this one. For public TLS/WSS and VPS checks, see
[Production deployment](deployment.md).

## 2. Check local startup and seed online data (terminal B)

```powershell
$ErrorActionPreference = 'Stop'
dotnet build Petty.Desktop.slnx -c Release
if ($LASTEXITCODE -ne 0) { throw 'Desktop build failed.' }
$pettyExe = '.\src\Petty.App\bin\Release\net10.0-windows10.0.19041.0\Petty.exe'
$testData = '.\artifacts\verification\e2-owner'
Remove-Item Env:PETTY_SERVER_URL -ErrorAction SilentlyContinue
& $pettyExe --data-dir $testData
```

With an empty test directory, create a pet. Check feeding, play and switching
between RU/EN in Settings. Exit through the tray, relaunch with the same command,
and verify the pet is restored. Exit through the tray before starting online.

```powershell
Invoke-RestMethod http://127.0.0.1:5187/health/ready
powershell -NoProfile -ExecutionPolicy Bypass -File tests/E2E/Seed.ps1
if ($LASTEXITCODE -ne 0) { throw 'Fixture setup failed.' }
$env:PETTY_SERVER_URL = 'http://127.0.0.1:5187'
& $pettyExe --data-dir $testData
```

The test logins are `e2_owner`, `e2_cat` and `e2_dog`. All three use the test
password `E2TestPassword2026`. All local state
and DPAPI sessions stay under the test data directory; autostart synchronization
is skipped. Existing test pet state can be reused after a fresh database start;
log in again if its previous server session is no longer valid.

The [initial seed](../tests/E2E/Seed.ps1) requires a fresh database. The refill
command adds three cat letters and one dog letter while preserving the recipient
session. Use it when a scenario calls for fresh mail.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tests/E2E/Seed.ps1 -LettersOnly
if ($LASTEXITCODE -ne 0) { throw 'Fixture refill failed.' }
```

Run this only while the test senders remain friends with the recipient and have
enough quota. An interrupted fixture run may have already sent some letters.
Every send uses a fresh request ID; rerunning adds letters rather than retrying an
uncertain previous send.

## 3. Owner acceptance checklist

### Initial delivery

Start with the initial seed.

| Action | Expected result |
|---|---|
| Open **Account and friends** from the tray or Settings and log in as `e2_owner` | Local pet stays active and the account shows two prepared friends |
| Exit through the tray and relaunch with `& $pettyExe --data-dir $testData` | Home pet finishes entering before the cat visitor arrives with three unread letters |
| Check visitor clicks, transparent areas, app overlap, display scaling and Explorer restart while the visitor waits | The visitor responds to clicks on visible pixels, passes clicks through transparent pixels, stays on the primary monitor and reattaches after shell recovery |
| Open and close the reading window without expanding letters | Cat remains; letters stay unread |
| Expand one letter | Server-confirmed status becomes Read; no per-letter read button; other letters stay unread |
| Close and reopen the window | Same visit and read status are retained |
| Expand both remaining letters | Window remains open; cat waits while the text is visible |
| Close the fully read window | Cat rises and leaves; only after full departure does the dog arrive |
| Use **Read all** for the dog, close the reading window and inspect the conversation | The dog departs after the window closes. The confirmed letter appears in history. |

### Snapshot and recovery

1. Refill the mailbox after both initial visitors have departed. Open the cat's
   visit. Run the refill again in terminal B or another PowerShell terminal while
   that window is open. Verify its three original letters remain the only ones
   shown. With **Read all**, confirm those three, close the window and verify
   the extra letters arrive on later visits.
2. With a guest carrying unread mail, refill if fewer than two unread letters
   remain across all visits. Stop the API with Ctrl+C in terminal A.
   Expand an unread letter. Verify the client reports an error, leaves the
   letter unread, and keeps both pets active. Restart the API in terminal A with
   the same `dotnet run` command and configuration. Collapse and reopen the
   failed letter to confirm it. Leave the other letters unread.
3. Exit through the tray and relaunch the isolated client. Verify delivery
   resumes and wait for a guest with unread mail before checking relationships.

### Relationship changes and quota

1. While a sender's visit has unread letters, remove that sender from the friends
   UI. Verify the reading window closes, the guest departs, and the sender's
   pending letters stop appearing. Sign in as the sender, invite `e2_owner`,
   then sign back in as owner and accept. The same unread letters become
   deliverable again.
2. With unread letters still queued, block the sender and verify the guest
   departs and the sender is unavailable for new letters. Unblock, send a new
   friend request and accept it. Verify the unread letters return, then read
   and clear all visits before testing the quota.
3. Sign in as a sender and use the pet's **Letter** action to send ten letters
   to `e2_owner`. Verify they appear in the sender's conversation and a fresh
   draft shows `10/10` with **Send** disabled. Sign in as owner, confirm one
   letter, and switch back to the sender. A fresh draft now shows `9/10` and
   can send one more letter. The eleventh send at full quota and its `409`
   response are covered by the [PostgreSQL integration tests](backend-development.md#postgresql-integration-tests).

### Session replacement

Sign back in as `e2_owner` in Petty. In terminal B, log in to the same account
through the API.

```powershell
$body = @{ login = 'e2_owner'; password = 'E2TestPassword2026' } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:5187/api/v1/auth/login `
    -ContentType application/json -Body $body | Out-Null
```

Verify Petty returns to its signed-out state and the local pet keeps running.
This checklist uses sequential sign-ins on one PC. The integration tests cover
concurrent sends, atomic quotas and unauthorized reads.

## 4. Stop and clean up

1. Exit the test Petty through its tray.
2. Press Ctrl+C in terminal A to stop the API.
3. Run `docker stop petty-e2-postgres`. Its `--rm` container and tmpfs database
   are deleted; there is no persistent database volume.
4. Close the test terminals to discard process-scoped configuration and keys.
5. Remove only `artifacts/verification/e2-owner` after acceptance if the test pet
   and encrypted test sessions are no longer needed. Never clean the owner's
   `%LOCALAPPDATA%\Petty` directory.

Verify that port 5187 no longer serves health requests and
`docker ps -a --filter name=petty-e2-postgres` shows no container. Do not save
passwords, tokens, connection strings, owner paths or test logs in tracked files.

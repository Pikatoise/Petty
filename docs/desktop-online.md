# Desktop online

## Client library

`Petty.Online.Client` is a platform-neutral .NET 10 library, independent of server,
WPF and the local pet model. It provides typed REST operations for accounts,
profiles, friends, blocks, letters, quota, histories and mailbox snapshots.
`OnlineClient` owns its HTTP client with a 12-second timeout and cancellation.
Session changes, HTTP calls and refresh rotation are serialized. Expiring access
tokens refresh before use; an authentication challenge gets at most one refresh
and replay. Revoked/invalid refresh sessions clear local credentials.

GETs and idempotent letter sends retry a transient transport failure/502/503/504
once with jitter. Other mutations and refresh/login are not automatically retried.
The caller supplies `SendLetter.ClientRequestId` and retains it across uncertain
responses and explicit retries. Success requires the server's response. Exceptions
expose a machine code and quota fields rather than echoing server diagnostics.
Offline logout clears local credentials even if server revocation fails; callers
must surface that failure rather than claim a confirmed remote logout.

## Server configuration and account UI

Online startup is opt-in through
`PETTY_SERVER_URL`, an HTTPS origin without credentials, path or query. HTTP is
accepted only for loopback development. Without this variable Petty starts locally
without creating an online client. The account form explains that setup is missing
and disables credential entry until a server is configured. There is no built-in public service address.
Open **Account and friends** from the tray menu or through letter actions. Registration is
optional, without email or password recovery. Authentication uses a fixed 420 by 472 design viewport for both tabs.
A spinner covers pending account requests. Result messages appear in speaker bubbles.
One account window contains authentication,
the social dashboard and read-only conversations. Four independent sections show friends,
incoming requests, outgoing requests and own blocks. Older conversation pages load when
scrolling upward. Back restores dashboard expansion and scroll state. Removing
or blocking a friend closes their conversation view. See the [Letters API](letters-api.md)
for history retention.
Composition opens only through the pet's Letter action. Network failures leave the
local pet running. Session changes clear account pages and close contextual online windows.

## Letter composition

Composition shows the recipient's server quota and rechecks it before the first
send. If the selected recipient disappears during refresh, retain the draft and require
an explicit recipient selection. After an uncertain send, the text, recipient and request ID remain fixed;
Retry replays that same letter, including when a lost success response filled the
quota. A success message requires the server acknowledgement. Closing a draft
discards its in-memory retry key; sent letters remain in server history.

## Synchronization and connection lifecycle

`Petty.App.Online.OnlineCoordinator` starts after the local pet is restored, sends
pet profile changes after login/create/rename, and publishes account/friends/mailbox
updates through the WPF Dispatcher. The coordinator owns the connection/retry and
shutdown tasks; networking never participates in local simulation or state saves.
It coalesces server wakeups, fetches REST on startup/login/reconnect/visit completion,
and reconciles every randomized 10–15 minutes. Connection failures retry with capped
exponential backoff and jitter. After access token expiry the client refreshes
through REST and reconnects with the replacement token.
`SessionRevoked` clears only the matching session, preserving a newer login.
Mailbox wakeups refresh only the mailbox. Friendship wakeups refresh friends,
pending requests and the mailbox; the friends window consumes that published snapshot
without issuing duplicate reads. Account/friend events fire only when their data
changes, so a mailbox-only update retains existing friend rows, including during a
pending mutation. Invalidations arriving during a fetch remain queued for another pass.
Letter history uses WPF recycling virtualization: loaded letter data remains available
while the window is open, but visual rows are realized only around the viewport.

## Local session storage

On Windows, `ProtectedTokenStore` encrypts session tokens with DPAPI CurrentUser in
an origin-specific `online-session-*.bin` under the resolved Petty data directory.
Isolated `--data-dir`/`PETTY_DATA_DIR` runs use that directory too. Writes replace an
encrypted temporary file atomically; corrupt/unreadable DPAPI payloads are discarded.
Passwords are never persisted. Pet-state schema v1 stays unchanged, and letters
have no filesystem cache. DPAPI requires the same Windows user; it is not a portable
account backup.

## Guest delivery

`Petty.App.Delivery.PostmanCoordinator` waits for the home pet's entry to finish
and requests a fresh [mailbox snapshot](mailbox-realtime.md) from the online
coordinator. One guest walks in from a primary-monitor edge away from the bowl,
sits and waits without a timeout. It reuses `PetWindow` alpha hit-testing and
desktop placement. Visitor state is transient.

Click the waiting guest to open its letters. Expanding a letter or choosing
**Read all** marks only the selected visit letters as read after the server
confirms them. The original snapshot and read status survive closing and
reopening the window. Refresh signals never replace that snapshot. Later letters
belong to a subsequent visit. After a network failure, collapse and reopen a
letter or use **Read all** to retry.

The guest departs when all snapshot letters are confirmed and the reading window
is closed. Once the guest has walked fully off screen, the postman requests the
next visit through the online coordinator. A request generation excludes older
in-flight responses.

Recheck the active sender's friendship when relationships change. Removing or
blocking the sender closes its reading window and starts departure without
acknowledging remaining letters. Logout, session replacement, pet recreation and
shutdown immediately dispose the guest and close session-bound windows. Shell
recovery reattaches the visitor. Display and taskbar changes use the same
primary-monitor geometry and eased floor as the home pet.

Unknown or missing sender appearances use the bundled British Shorthair mail
atlas. See [sprite packs](sprites.md#mail-sprite-packs) for mail assets.

## Verification

`dotnet test tests/Petty.Online.Tests -c Release` checks refresh serialization,
idempotent retry, revocation, cancellation, coordinator shutdown and isolated Windows
DPAPI storage. See [PostgreSQL integration tests](backend-development.md#postgresql-integration-tests)
for the typed client and SignalR transport, and [local online acceptance](online-acceptance.md)
for the combined desktop and server workflow.

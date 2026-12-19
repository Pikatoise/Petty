# Mailbox and realtime

`GET /api/v1/mailbox/next` requires a valid bearer session. It returns 204 when no
deliverable unread mail exists, or a non-cacheable 200 response:

```json
{
  "sender": { "userId": "...", "login": "...", "petName": null, "petAssetId": null },
  "letters": [{ "id": "...", "body": "...", "sentAtUtc": "..." }]
}
```

Among letters whose sender is an accepted, unblocked friend, the earliest
`(sentAtUtc ASC,id ASC)` selects the sender. All available unread letters from
that sender, up to 10, form the ordered snapshot. Selection and body loading use
one SQL statement and one database snapshot. Fetching a visit never marks letters
read, reserves a guest or creates a persistent batch/visit table. API restarts and
reconnects therefore reconstruct the queue from PostgreSQL.

`/hubs/mail` is an authorized ASP.NET Core SignalR hub. The .NET client supplies a
bearer access token in the Authorization header. The hub exposes no application
commands, public presence, arbitrary group joins or letter payloads. All server
events have **zero arguments**:

| Event | Trigger / audience |
|---|---|
| `MailboxChanged` | After a new letter or read confirmation commits, to the letter recipient's current session. Accepting a pending friend request sends it to both accounts' current sessions regardless of unread mail. |
| `FriendshipsChanged` | After creating, cancelling, accepting or declining a friend request, removing a friend, or changing a block. Sent after commit to both affected accounts' current sessions. |
| `SessionRevoked` | To the replaced/logged-out session, after the revocation commits |

SignalR user routing is keyed by server session ID rather than account ID.
Normal wakeups resolve the current active session under the same account lock as
login/logout, preventing a routing decision from racing revocation. Each dispatch
is bounded by a two-second deadline. Push failures log only event/failure types,
do not expose bodies or tokens, and do not change the successful REST result or
roll back committed data. Existing-send/read retries do not create another wakeup
when nothing changed.

Connections validate session state again on connect. A hub filter checks current
database state before invocations, so a cached SignalR principal cannot authorize
a revoked session. `CloseOnAuthenticationExpiration` closes the connection when
the access JWT expires. A revoked connection may stay physically open
until expiry if its client ignores `SessionRevoked`; it receives no normal wakeups
and cannot obtain private data through the hub or REST. Multiple connections of
the same valid session can receive the same zero-payload signals.

Signals are best-effort invalidations. Clients recover missed updates by
fetching current REST state. See [Desktop synchronization](desktop-online.md#synchronization-and-connection-lifecycle)
and [guest delivery](desktop-online.md#guest-delivery) for client behavior.

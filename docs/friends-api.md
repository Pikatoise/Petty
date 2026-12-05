# Friends API

All routes require a valid bearer session. Actor IDs come from validated claims.

| Method | Route | Request / response |
|---|---|---|
| POST | `/api/v1/friends/requests` | `{login}` -> 201 `{requestId}` |
| GET | `/api/v1/friends` | Accepted friends: `[{userId,login,petName,petAssetId}]` |
| GET | `/api/v1/friends/requests` | `{incoming:[...],outgoing:[...]}`; each item has `requestId`, `user` (the other participant's public profile) and `requestedAtUtc` |
| POST | `/api/v1/friends/requests/{requestId}/accept` | Recipient only -> 204; repeated acceptance of the same accepted request also returns 204 |
| POST | `/api/v1/friends/requests/{requestId}/decline` | Recipient only -> 204; repeated decline is idempotent |
| DELETE | `/api/v1/friends/{friendUserId}` | Remove an accepted friendship -> 204; repeated removal is idempotent |
| POST | `/api/v1/users/{userId}/block` | Add own directional block and remove the relationship/pending request -> 204 |
| DELETE | `/api/v1/users/{userId}/block` | Remove only own block -> 204 |
| GET | `/api/v1/users/blocked` | Own blocked users as `{userId,login}` |
| DELETE | `/api/v1/friends/requests/{requestId}` | Original sender cancels a pending request -> 204 |

Friend requests use exact, case-insensitive login matching with the same normalization
as authentication. There is no user directory, prefix search or online status.
Only the recipient can accept or decline; crossed/duplicate pending requests return
`409 FRIEND_REQUEST_EXISTS` and never implicitly accept a friendship.

A block in either direction prevents new requests and excludes the relationship
from friend/request lists. Unblocking does not restore friendship; both people must
agree to a new request. Mutual blocks are independent. Requesting a blocked person
and requesting an unavailable login both return `404 USER_NOT_AVAILABLE`, without
identifying who blocked whom. Unrelated request IDs return
`404 FRIEND_REQUEST_NOT_AVAILABLE`; an attempt to accept one's own outgoing request
returns `403 FRIEND_REQUEST_RECIPIENT_REQUIRED`.

Each new request has a fresh `requestId`, so an old accept URL cannot approve a
later request. One canonical friendship row per pair is retained across decline,
removal, blocking and re-friending. Every relationship mutation acquires that row's
lock in a Unit of Work transaction; the repository creates a removed placeholder
when no pair exists yet. Concurrent requests/blocking use the same lock, including
the first interaction between two accounts. Mail send/read operations reuse these
stable rows for atomic friendship/quota checks.

Friend mutations have a separate per-account fixed-window limit of 20 requests/minute,
configurable with `Friends__RequestsPerMinute` (1–1000). Read routes do not consume
this budget. Accepted friends are ordered by normalized login then user ID; pending
requests are ordered by request time then request ID. Public profiles contain no
password hashes, session details, email addresses or block flags.

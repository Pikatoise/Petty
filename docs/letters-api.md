# Letters API

All routes require a valid bearer session and return private, non-cacheable data.

| Method | Route | Request / response |
|---|---|---|
| POST | `/api/v1/letters` | `{recipientUserId,body,clientRequestId}` -> 201 `{letterId,sentAtUtc,unreadCount,limit:10}` |
| GET | `/api/v1/letters/quota/{recipientUserId}` | Own directional `{unreadCount,limit:10}`, even after friendship removal/blocking |
| GET | `/api/v1/letters/outgoing?cursor=&limit=50` | `{items,nextCursor}` for all own sent letters |
| GET | `/api/v1/letters/incoming?cursor=&limit=50` | `{items,nextCursor}` for own **read** received letters |
| GET | `/api/v1/letters/conversations/{otherUserId}?cursor=&limit=50` | Combined outgoing and read incoming history, ordered by `(sentAtUtc DESC,id DESC)`. Without an accepted, unblocked friendship, returns 200 with `{items:[],nextCursor:null}` for valid pagination parameters. |
| POST | `/api/v1/letters/{letterId}/read` | Confirm one received letter -> `{letters:[{letterId,readAtUtc}],unreadCount,limit:10}` |
| POST | `/api/v1/letters/read` | `{letterIds:[...]}` -> the same response shape, confirming exactly those IDs atomically |

Sending creates one immutable text letter. There are no edit, cancel, attachment
or delete APIs. The sender comes from validated claims. New sends require accepted
friendship without a block in either direction, checked under the same pair lock
as relationship changes. The maximum is 10 unread letters **per ordered
sender/recipient pair**. At the cap, `409 UNREAD_MAIL_LIMIT_REACHED` includes
`unreadCount` and `limit`. Reading one letter releases exactly one slot. Removing
or blocking a friend retains the letters and their quota. The general outgoing
and incoming history routes still include their eligible items. Re-friending
restores conversation history and unread delivery.

Use a fresh UUID `clientRequestId` for each deliberate send and keep it on network
retry. Identical retries return the existing letter and a fresh quota count, even
if friendship was removed after the original successful send. Reusing the key
with a different recipient or body returns `409 IDEMPOTENCY_KEY_REUSED`.
The database uniquely indexes `(senderId,clientRequestId)`, including concurrent
attempts targeting different friends. Different senders have independent keys.

Bodies contain 1–500 Unicode scalar values and must contain non-whitespace text.
An emoji counts as one scalar; combining marks count separately. Newlines and
tabs are accepted, other control characters and malformed UTF-16 are rejected.
Leading/trailing whitespace and markup-like characters are preserved as plain
text. The API does not interpret HTML/Markdown or log letter bodies.

Read lists contain 1–10 distinct, nonempty IDs from one sender, all owned by the
authenticated recipient. Missing/foreign IDs return `404 LETTER_NOT_AVAILABLE`;
mixed senders or duplicate IDs are rejected without partial changes. Current
friendship and block status are checked for read operations, including retries.
Repeated successful reads keep their original `readAtUtc`. Unread bodies are
available to the recipient through the [mailbox snapshot](mailbox-realtime.md).

History items contain `id`, `senderId`, `recipientId`, `body`, `sentAtUtc`,
`readAtUtc` and `otherUser` (the correspondent's safe public profile). Page limits
are 1–100, default 50. Outgoing order is `(sentAtUtc DESC,id DESC)`; incoming order
is `(readAtUtc DESC,id DESC)`. Opaque `nextCursor` values use keyset pagination,
including ID tie-breaking, and are null on the last page. Invalid cursors/limits
return 400. The caller's identity always scopes a history query.

New sends and retries have a separate per-account limit of 30 requests/minute,
configurable with `Letters__RequestsPerMinute` (1–1000). Quota, history and read
requests do not consume that budget.

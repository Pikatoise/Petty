# Accounts API

| Method | Route | Request / response |
|---|---|---|
| POST | `/api/v1/auth/register` | `{login,password,confirmPassword}` -> 201 `{userId}` |
| POST | `/api/v1/auth/login` | `{login,password}` -> 200 `{accessToken,refreshToken,sessionId,expiresAtUtc}` |
| POST | `/api/v1/auth/refresh` | `{refreshToken}` -> 200 `{accessToken,refreshToken,sessionId,expiresAtUtc}`, with the same session ID and replacement tokens |
| POST | `/api/v1/auth/logout` | Bearer access token -> 204 |
| GET | `/api/v1/me` | Bearer access token -> 200 `{userId,login,petName,petAssetId,profileUpdatedUtc,sessionActive:true}`. The two pet fields and profile timestamp are nullable. |
| PUT | `/api/v1/me/pet` | Bearer access token, `{petName,assetId}` -> 204 |

Logins are 3–32 ASCII letters, digits or underscores, trimmed and case-insensitive.
Registration requires matching 12–128-character passwords with uppercase,
lowercase and a digit. Identity hashes passwords. **There is no email or password
recovery in v1.** Pet names follow Desktop's 1–24 UTF-16 code-unit limit after
trimming and reject control characters. Only the 120 official appearance IDs are
accepted; filesystem paths and image URLs are rejected.

Access JWTs expire after 15 minutes and validate issuer, audience, signature,
expiry and the current database session on every protected request. Signing in
again atomically revokes the previous session. Logout is idempotent and accepts
an unexpired signed access token for the same session even after revocation.
`expiresAtUtc` is the access token's expiration. Every successful refresh rotates
the refresh secret and gives its replacement a 30-day lifetime. The server
stores only SHA-256 hashes of refresh secrets. Concurrent
refreshes using one secret have at most one winner. Clients must serialize refresh
requests and persist each replacement before retrying. Responses containing tokens
must be treated as secrets.

Failures use ProblemDetails with a machine-readable `code`; examples include
`INVALID_REQUEST`, `USERNAME_TAKEN`, `INVALID_CREDENTIALS`, `SESSION_REVOKED`,
`INVALID_REFRESH_TOKEN` and `INVALID_PET_PROFILE`. Database connection failures
return `503 DATABASE_UNAVAILABLE`, including during token validation, so clients
can retry without discarding their credentials. Auth routes have an IP-based
fixed-window limit of 20 requests/minute (`Auth__RequestsPerMinute`, 1-1000).
Registration/login also share a limit of 10 requests/minute per trimmed,
case-insensitive login across IPs (`Auth__LoginRequestsPerMinute`, 1-1000).
Both return `429 RATE_LIMITED`; refresh/logout use the IP budget only.

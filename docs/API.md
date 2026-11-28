# Melune server API (v1)

JSON over HTTP. All errors look like `{"error":{"code":"...","message":"..."}}`. Authenticated routes need `Authorization: Bearer <token>`.
Run it with `node server/index.js`; configuration is by environment variables (server/config.js): `PORT`, `HOST`, `MELUNE_DB_PATH`, `MELUNE_CORS_ORIGINS` (comma-separated allowlist of page origins), `MELUNE_ALLOW_SIGNUP`, `MELUNE_SESSION_DAYS`, `MELUNE_TRUST_PROXY`, `MELUNE_MAX_BODY_BYTES`, `MELUNE_STATIC_DIR`, `MELUNE_LOGIN_MAX_ATTEMPTS`, `MELUNE_LOGIN_WINDOW_SECONDS`, `MELUNE_LOG_LEVEL`.

| Route | Purpose |
|---|---|
| `GET /v1/health` | `{ok,version,signup}` |
| `POST /v1/auth/signup` `{email,password,name?,device?}` | 201 `{token,user}`. Password 10 to 200 chars. |
| `POST /v1/auth/login` `{email,password,device?}` | `{token,user}`. Rate limited per IP and per account (429 with `Retry-After`). Unknown accounts cost the same time as wrong passwords. |
| `POST /v1/auth/logout` | Ends this session (204). |
| `GET /v1/me` | `{user,counts,cursor,sessions}` |
| `PATCH /v1/me` `{name}` | Rename. |
| `POST /v1/me/password` `{current,next}` | Changes the password and ends all other sessions. |
| `GET /v1/me/export` | Every record the server holds for you. |
| `DELETE /v1/me` `{password}` | Deletes the account, its sessions and all records. |
| `POST /v1/sync` | See docs/SYNC.md. |

Passwords are stored as per-user-salted scrypt hashes. Session tokens are random and stored only as SHA-256 hashes. There is no password reset or email verification yet.
Back up the database with `node server/backup.js <dest>` (uses `VACUUM INTO` and verifies the copy).

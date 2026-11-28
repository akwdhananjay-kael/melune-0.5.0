# Self-hosting Melune

Melune works without any server. A server is only needed if you want an account that syncs your library between devices. **Melune runs no public server**: the instance you host is yours alone, with its own users and database. Instances never talk to each other. The server stores no music and has no rights to any.

> The Docker files in this repository were written but could not be built in the environment they were authored in (no Docker daemon). Run the checklist at the end the first time you deploy and report problems.

## What you need
- A machine that can run Docker (or Node.js 22.5 or newer), and a domain name with HTTPS. The app refuses plain `http://` server addresses except `localhost`.
- Nothing else: there are no npm dependencies, no external database and no email service.

## Quick start with Docker
```
git clone <this repository> melune && cd melune
cp .env.example .env          # review it; at minimum decide MELUNE_ALLOW_SIGNUP
docker compose up -d --build
curl http://127.0.0.1:8787/v1/health      # {"ok":true,...}
```
The container serves both the API and the web app, so open your public address in a browser, go to Settings → Account & Profile → Create account, and enter that same address as the server. Data lives in the `melune-data` volume (SQLite at `/data/melune.db`). The container runs as an unprivileged user with a read-only filesystem.

## Without Docker
```
node build.mjs
MELUNE_STATIC_DIR=dist MELUNE_DB_PATH=./data/melune.db node --no-warnings server/index.js
```
(`mkdir data` first.) Use systemd or similar to keep it running.

## TLS reverse proxy
Publish the container only on localhost (the compose file does) and terminate HTTPS in front of it. Set `MELUNE_TRUST_PROXY=true` only when the proxy sets `X-Forwarded-For`, so rate limits see real client addresses.

Caddy (automatic certificates):
```
music.example.com {
  reverse_proxy 127.0.0.1:8787
}
```
nginx (certificates from your own tooling):
```
location / {
  proxy_pass http://127.0.0.1:8787;
  proxy_set_header Host $host;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  client_max_body_size 2m;
}
```

## Settings
See `.env.example`; every setting is an environment variable. Important ones: `MELUNE_ALLOW_SIGNUP` (turn off after your people have accounts; existing accounts keep working), `MELUNE_CORS_ORIGINS` (only needed if the web app is hosted somewhere other than this server), `MELUNE_TRUST_PROXY`.

## Backups and restore
Back up regularly, and test a restore.
```
docker compose exec melune node --no-warnings server/backup.js /data/backup-$(date +%F).db
docker compose cp melune:/data/backup-$(date +%F).db ./
```
The backup tool takes a consistent copy while the server runs and verifies it (integrity check and row counts); it refuses to overwrite a file. To restore: stop the container, replace `/data/melune.db` with the backup (delete any `melune.db-wal` and `melune.db-shm`), start it again. Copying the live database file by hand can give a broken copy; use the tool.

## Upgrading
`git pull && docker compose up -d --build`. The database schema migrates itself on start; take a backup first. Read CHANGELOG.md before upgrading.

## Operating
- Logs are JSON lines on stdout (`docker compose logs -f melune`). Passwords, tokens and email addresses are not logged.
- `GET /v1/health` is the health endpoint (also used by the container healthcheck).
- Not provided yet: password reset, email verification, an admin interface. To remove a user, they delete their own account in the app, or delete the user's row in the SQLite file while the server is stopped.
- A user can export everything the server holds about them and delete their account from the app.

## What the server holds
Per user: email, optional name, a scrypt password hash, hashed session tokens, and the synced records (likes, saved albums, follows, playlists, settings; listening events only for users who turn that on). See docs/PRIVACY.md.

## First-deployment checklist
1. `docker compose up -d --build` succeeds and the container becomes healthy.
2. Opening your HTTPS address shows Melune; Create account works.
3. A second browser signs in and sees the first one's likes.
4. `server/backup.js` produces a file and reports `backup_ok`.
5. `docker compose down && docker compose up -d` keeps the account (the volume persists).

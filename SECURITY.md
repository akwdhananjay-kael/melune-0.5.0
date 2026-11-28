# Security policy

Report vulnerabilities privately to the maintainers (use the repository host's private vulnerability reporting, or the contact the maintainers publish in the repository profile). Please include steps to reproduce and the version. Do not open a public issue or test against servers you do not own.

Expect an acknowledgement within a few days and a fix or mitigation plan after triage. We credit reporters who want credit.

## What the server does today
scrypt password hashes with per-user salts; random 256-bit session tokens stored only as SHA-256; sign-in and sign-up rate limits; constant-ish timing for unknown accounts; strict input validation and body-size limits; CORS allowlist; security headers; no request bodies, tokens or emails in logs; static-file serving guarded against traversal and symlink escape; unprivileged read-only container.

## Known limits
No password reset, email verification, two-factor sign-in or admin tooling yet. Synced data is not end-to-end encrypted: whoever runs a server can read it. Session tokens live in the browser's IndexedDB (readable by scripts running in the same origin, so host the app on an origin you control). Sign-up reveals whether an email is registered. No independent security audit has been done.

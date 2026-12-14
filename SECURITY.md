# Security

Single-user app holding private reflections. The model is: **nobody reaches the
app without a verified identity (owner password session or Cloudflare Access),
and every row is scoped to that identity.**

## Authentication

Two modes, chosen by the `AUTH_MODE` var in `wrangler.jsonc`:

| Mode | When | How |
|---|---|---|
| `password` (**current**) | No Cloudflare Zero Trust organisation (it asks for a card) | Built-in owner password, see below |
| `access` | Zero Trust is set up | Cloudflare Access at the edge + JWT re-verified in the Worker, see below |

### Password mode

- Only a PBKDF2-SHA256 hash of the password is stored, in the `APP_PASSWORD_HASH`
  Worker **secret**; it is set with `npm run auth:set-password`, which reads the
  password with hidden input and pipes only the hash to `wrangler secret put`.
  The password is never in the repo, logs, or chat. Minimum 12 characters.
- 30 000 PBKDF2 iterations (about 4–5 ms) to stay inside the Workers Free CPU limit;
  acceptable because the hash is a server-side secret and online guessing is rate-limited.
- Sign-in sets an `HttpOnly; Secure; SameSite=Lax` cookie with an HMAC-SHA256
  signed payload (`SESSION_SECRET` secret, ≥ 32 chars), valid 30 days. The payload
  includes a fingerprint of the password hash, so **changing the password signs out
  every session**. Rotating `SESSION_SECRET` does the same.
- Lockout (`login_attempts` table): 5 wrong passwords from one IP within 15 min lock
  that IP for 15 min; 50 failures from anywhere within 1 h lock sign-in for 30 min.
  The global lock can be triggered by an attacker to keep the owner out temporarily;
  it cannot be used to keep guessing.
- `/login` and `/logout` are served by `proxy.ts` (no React), with a strict CSP;
  `next` redirects are limited to local paths. Missing or malformed secrets fail closed (500).
- Verified against the built worker: signed-out page views redirect to `/login`,
  API calls get 401, wrong password 401, cross-site POST 403, 6th wrong attempt 429,
  `next=//evil.com` → `/`, logout clears the session.

### Access mode

1. **Edge:** a Cloudflare Access self-hosted application protects the hostname.
2. **Worker:** `proxy.ts` and `requireUser()` both call `authenticate()`
   (`lib/auth/access.ts`), which verifies the `Cf-Access-Jwt-Assertion` header (or
   `CF_Authorization` cookie) with `jose` against
   `https://<team>.cloudflareaccess.com/cdn-cgi/access/certs`, checking
   signature (RS256), issuer, audience (`CF_ACCESS_AUD`) and expiry.
   This prevents bypass through `*.workers.dev` or any other route to the Worker.
3. **Identity headers are never trusted.** `Cf-Access-Authenticated-User-Email`
   is ignored; the email comes only from the verified JWT.
4. **Fail closed.** If `CF_ACCESS_TEAM_DOMAIN` or `CF_ACCESS_AUD` is missing,
   every request gets `500 Server authentication is not configured`.

| Situation | Response |
|---|---|
| Access not configured | 500 |
| No token | 401 |
| Invalid / expired / wrong audience or issuer / no email | 403 |

These were verified against the production build (`wrangler dev` on `dist/`),
including a forged `alg: none` token and a spoofed email header.

### Local development bypass

Applies to both modes. Allowed only when **all** hold: `AUTH_DEV_BYPASS="true"`,
`ENVIRONMENT` is set and is not `production`, and the request hostname is
loopback. `wrangler.jsonc` ships `ENVIRONMENT=production` and
`AUTH_DEV_BYPASS=false`; `.dev.vars` is git-ignored and is never uploaded by
`wrangler deploy`. Unit tests cover each condition.

## Request safeguards

- **CSRF:** non-GET requests must be same-origin (`Origin` match or
  `Sec-Fetch-Site: same-origin`), else 403. Server Actions additionally use
  Next's action-id mechanism. A literal `Origin: null` is not treated as a match;
  the check then falls back to `Sec-Fetch-Site`. The login page uses
  `Referrer-Policy: same-origin`, because with `no-referrer` browsers send
  `Origin: null` on the form POST.
- **Headers:** `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff`,
  `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`,
  `Permissions-Policy`.
- **Input validation:** every server action and API route parses input with Zod
  (lengths, enums, dates, numeric ranges); ownership is checked before updates
  and deletes.
- **SQL injection:** all queries go through Drizzle's parameterized builders; no
  string-built SQL.
- **XSS:** user Markdown is rendered with raw HTML disabled and `rehype-sanitize`
  (links limited to http/https/mailto). Curated content is compiled from the
  repository at build time. React escapes everything else. e2e tests assert that
  `<script>` and `onerror` payloads are not rendered.
- **Imports:** backup files are validated structurally before any destructive
  step and require typed confirmation (see DATABASE.md).
- **Secrets:** none are required by the app. `CF_ACCESS_AUD` and the team domain
  are identifiers, not secrets, but can be set as secrets if preferred. No
  secret is sent to the browser.

## Reporting

This is a personal project. If you find an issue, open a private note to the
owner rather than a public issue.

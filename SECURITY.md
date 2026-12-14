# Security

Single-user app holding private reflections. The model is: **nobody reaches the
app without a verified Cloudflare Access identity, and every row is scoped to
that identity.**

## Authentication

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

Allowed only when **all** hold: `AUTH_DEV_BYPASS="true"`,
`ENVIRONMENT` is set and is not `production`, and the request hostname is
loopback. `wrangler.jsonc` ships `ENVIRONMENT=production` and
`AUTH_DEV_BYPASS=false`; `.dev.vars` is git-ignored and is never uploaded by
`wrangler deploy`. Unit tests cover each condition.

## Request safeguards

- **CSRF:** non-GET requests must be same-origin (`Origin` match or
  `Sec-Fetch-Site: same-origin`), else 403. Server Actions additionally use
  Next's action-id mechanism.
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

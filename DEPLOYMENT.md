# Deployment (Cloudflare Free Plan)

Nothing here runs automatically. Do these steps yourself when ready.

## 1. Create the D1 database

```bash
npx wrangler login
npx wrangler d1 create the-art-of-mastery
```

Copy the returned `database_id` into `wrangler.jsonc` (replace
`00000000-0000-0000-0000-000000000000`), then apply migrations:

```bash
npm run db:migrate:remote
```

## 2. First deploy (to get the hostname)

```bash
npm run build
npm run deploy
```

Until step 3 is done, every request returns
`500 Server authentication is not configured` — that is intended (fail closed).

## 3a. Password mode (current — no Zero Trust, no card)

`wrangler.jsonc` sets `"AUTH_MODE": "password"`. After the first deploy:

```bash
npm run db:migrate:remote      # includes the login_attempts table
npm run auth:set-password      # hidden prompt; uploads APP_PASSWORD_HASH (+ SESSION_SECRET if missing)
```

Then open the site → `/login`. Run `npm run auth:set-password` again any time to
change the password (signs out all sessions).

## 3b. Cloudflare Access mode (alternative)

Set `"AUTH_MODE": "access"` in `wrangler.jsonc`, then:

1. Cloudflare dashboard → **Zero Trust** → Access → Applications → **Add an application → Self-hosted**.
2. Application domain: your Worker hostname (custom domain or `the-art-of-mastery.<subdomain>.workers.dev`).
   If you use a custom domain, also add the `workers.dev` hostname or disable it
   (`"workers_dev": false` in `wrangler.jsonc`).
3. Add a policy: **Allow**, Include → Emails → your email only.
4. Save, then open the application's **Overview** and copy the **Application Audience (AUD) tag**.
5. Your team domain is shown under Zero Trust → Settings → Custom Pages
   (e.g. `yourteam.cloudflareaccess.com`).

Set both on the Worker (dashboard → Worker → Settings → Variables, or):

```bash
npx wrangler secret put CF_ACCESS_TEAM_DOMAIN   # yourteam.cloudflareaccess.com
npx wrangler secret put CF_ACCESS_AUD           # the AUD tag
```

Secrets override the empty `vars` in `wrangler.jsonc`. Do **not** set
`AUTH_DEV_BYPASS` in production.

## 4. Verify

- Visit the site in a private window → Access login page → after login, the dashboard.
- `curl -i https://<host>/` without a cookie → redirected by Access (or 401 from the Worker
  on an unprotected hostname).

## Updating

```bash
npm run typecheck && npm test
npm run build && npm run deploy
npm run db:migrate:remote   # only when a new migration was added
```

### Automatic deploy on push (Workers Builds)

Workers Builds is included in the Free plan. Once connected, every push to `main`
builds and deploys the Worker.

1. Cloudflare dashboard → **Workers & Pages** → `the-art-of-mastery` → **Settings** →
   **Builds** → **Connect**.
2. Choose **GitHub**, authorize the Cloudflare app for the repository, and pick the
   repository and branch `main`.
3. Build settings:
   - Build command: `npm run build`
   - Deploy command: `npm run deploy`
   - Root directory: `/`
4. Save. Pushes to `main` now deploy automatically; the build log is under
   **Deployments**.

Workers Builds runs the build and deploy only. It does **not** apply D1 migrations:
when a commit adds a file under `migrations/`, run `npm run db:migrate:remote`
yourself **before** pushing, so the new code never runs against an old schema.
Secrets (`APP_PASSWORD_HASH`, `SESSION_SECRET`) are stored on the Worker and are
kept across builds.

## Free Plan notes

- D1 free limits apply (storage, reads/writes per day). A single user is far below them.
- Worker bundle: content is split into per-lesson modules loaded on demand.
- Backup restore is chunked to respect per-invocation query limits.

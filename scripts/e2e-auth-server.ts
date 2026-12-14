/**
 * Starts the BUILT worker in password mode for the sign-in e2e tests
 * (playwright.auth.config.ts). Uses a throwaway test password and an isolated
 * local D1 state directory, so it never touches real data or real secrets.
 *
 * Requires `npm run build` first.
 */
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { hashPassword } from "../lib/auth/password";

export const E2E_PASSWORD = "e2e-test-password-not-real";
const PORT = process.env.E2E_AUTH_PORT ?? "8791";
const STATE = ".wrangler/e2e-auth-state";
const shell = process.platform === "win32";

const migrate = spawnSync(
  "npx",
  ["wrangler", "d1", "migrations", "apply", "DB", "--local", "--persist-to", STATE, "--config", "wrangler.jsonc"],
  { shell, stdio: "inherit", env: { ...process.env, CI: "1" } },
);
if (migrate.status !== 0) process.exit(migrate.status ?? 1);

const hash = await hashPassword(E2E_PASSWORD);
const secret = randomBytes(48).toString("base64url");

const child = spawn(
  "npx",
  [
    "wrangler", "dev", "--config", "dist/server/wrangler.json", "--port", PORT, "--persist-to", STATE,
    "--var", "ENVIRONMENT:production",
    "--var", "AUTH_DEV_BYPASS:false",
    "--var", "AUTH_MODE:password",
    "--var", `APP_PASSWORD_HASH:${hash}`,
    "--var", `SESSION_SECRET:${secret}`,
  ],
  { shell, stdio: "inherit" },
);
const stop = () => child.kill();
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
child.on("exit", (code) => process.exit(code ?? 0));

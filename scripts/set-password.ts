/**
 * Sets the owner password for password mode (AUTH_MODE="password").
 *
 *   npm run auth:set-password
 *
 * - Prompts for the password twice with hidden input (never echoed, never logged).
 * - Hashes it locally with PBKDF2 and uploads ONLY the hash as the APP_PASSWORD_HASH
 *   Worker secret, piped to `wrangler secret put` on stdin.
 * - If the Worker has no SESSION_SECRET yet, generates a random one and uploads it too.
 *
 * Changing the password signs out every existing session.
 * Requires `npx wrangler login` first.
 */
import { spawn, spawnSync } from "node:child_process";
import { hashPassword, MIN_PASSWORD_LENGTH } from "../lib/auth/password";

function promptHidden(question: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const stdin = process.stdin;
    if (!stdin.isTTY) {
      reject(new Error("Run this command in an interactive terminal."));
      return;
    }
    process.stdout.write(question);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    let value = "";
    const onData = (chunk: string) => {
      for (const ch of chunk) {
        if (ch === "\r" || ch === "\n") {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.off("data", onData);
          process.stdout.write("\n");
          resolve(value);
          return;
        }
        if (ch === "\u0003") {
          stdin.setRawMode(false);
          process.stdout.write("\n");
          process.exit(130);
        }
        if (ch === "\u0008" || ch === "\u007f") {
          value = value.slice(0, -1);
          continue;
        }
        value += ch;
      }
    };
    stdin.on("data", onData);
  });
}

function putSecret(name: string, value: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn("npx", ["wrangler", "secret", "put", name], {
      shell: process.platform === "win32",
      stdio: ["pipe", "inherit", "inherit"],
    });
    child.on("error", reject);
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`wrangler secret put ${name} exited with ${code}`))));
    child.stdin.end(value);
  });
}

function existingSecretNames(): string[] {
  const res = spawnSync("npx", ["wrangler", "secret", "list", "--format", "json"], {
    shell: process.platform === "win32",
    encoding: "utf8",
  });
  if (res.status !== 0) return [];
  try {
    const start = res.stdout.indexOf("[");
    return (JSON.parse(res.stdout.slice(start)) as { name: string }[]).map((s) => s.name);
  } catch {
    return [];
  }
}

async function main() {
  console.log("Set the owner password for The Art of Mastery (input is hidden).");
  const password = await promptHidden("New password: ");
  if (password.length < MIN_PASSWORD_LENGTH) {
    console.error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters. Nothing was changed.`);
    process.exit(1);
  }
  const again = await promptHidden("Repeat password: ");
  if (again !== password) {
    console.error("Passwords do not match. Nothing was changed.");
    process.exit(1);
  }

  const hash = await hashPassword(password);
  console.log("Uploading APP_PASSWORD_HASH (hash only)…");
  await putSecret("APP_PASSWORD_HASH", hash);

  if (!existingSecretNames().includes("SESSION_SECRET")) {
    const bytes = crypto.getRandomValues(new Uint8Array(48));
    const secret = Buffer.from(bytes).toString("base64url");
    console.log("Uploading a new random SESSION_SECRET…");
    await putSecret("SESSION_SECRET", secret);
  }

  console.log("Done. Existing sessions are signed out; sign in at /login with the new password.");
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});

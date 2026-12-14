import { describe, expect, it } from "vitest";
import { authenticate, isPasswordModeConfigured, type AuthConfig } from "@/lib/auth/access";
import { afterFailure, IP_POLICY, lockRemaining } from "@/lib/auth/lockout";
import { escapeHtml, renderLoginPage } from "@/lib/auth/login-page";
import {
  createSessionToken,
  hashPassword,
  parsePasswordHash,
  safeNextPath,
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  sessionCookie,
  verifyPassword,
  verifySessionToken,
} from "@/lib/auth/password";

const SECRET = "x".repeat(48);
const NOW = 1_800_000_000;

describe("password hashing", () => {
  it("verifies the right password and rejects others", async () => {
    const hash = await hashPassword("correct horse battery staple");
    expect(hash).toMatch(/^pbkdf2\$30000\$[\w-]+\$[\w-]+$/);
    expect(await verifyPassword("correct horse battery staple", hash)).toBe(true);
    expect(await verifyPassword("correct horse battery stapl", hash)).toBe(false);
    expect(await verifyPassword("", hash)).toBe(false);
  });

  it("uses a random salt", async () => {
    expect(await hashPassword("same password here")).not.toBe(await hashPassword("same password here"));
  });

  it("rejects malformed or out-of-range hashes", () => {
    expect(parsePasswordHash("plaintext")).toBeNull();
    expect(parsePasswordHash("pbkdf2$1000$AAAAAAAAAAAAAAAAAAAAAA$AAAA")).toBeNull();
    expect(parsePasswordHash("pbkdf2$200000$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA")).toBeNull();
  });
});

describe("session tokens", () => {
  it("accepts a fresh token and rejects tampering, expiry, wrong key and a changed password", async () => {
    const hash = await hashPassword("a long enough password");
    const token = await createSessionToken(SECRET, hash, NOW);
    expect(await verifySessionToken(token, SECRET, hash, NOW + 60)).toBe(true);

    const [body, sig] = token.split(".");
    const forgedBody = Buffer.from(JSON.stringify({ iat: NOW, exp: NOW + 10 ** 9, pwv: "x" })).toString("base64url");
    expect(await verifySessionToken(`${forgedBody}.${sig}`, SECRET, hash, NOW)).toBe(false);
    expect(await verifySessionToken(`${body}.${sig}x`, SECRET, hash, NOW)).toBe(false);
    expect(await verifySessionToken(`${body}`, SECRET, hash, NOW)).toBe(false);
    expect(await verifySessionToken(token, SECRET, hash, NOW + SESSION_MAX_AGE_SECONDS + 1)).toBe(false);
    expect(await verifySessionToken(token, "y".repeat(48), hash, NOW)).toBe(false);

    const newHash = await hashPassword("a different password");
    expect(await verifySessionToken(token, SECRET, newHash, NOW)).toBe(false);
  });

  it("sets an HttpOnly, SameSite, Secure cookie", () => {
    const c = sessionCookie("abc", true);
    expect(c).toContain(`${SESSION_COOKIE}=abc`);
    expect(c).toContain("HttpOnly");
    expect(c).toContain("SameSite=Lax");
    expect(c).toContain("Secure");
  });
});

describe("authenticate() in password mode", () => {
  const url = new URL("https://mastery.example.com/");

  async function config(): Promise<AuthConfig> {
    return {
      environment: "production",
      teamDomain: "",
      audience: "",
      devBypass: false,
      devUserEmail: "",
      mode: "password",
      passwordHash: await hashPassword("a long enough password"),
      sessionSecret: SECRET,
      ownerEmail: "Owner@Local",
    };
  }

  it("fails closed without a valid hash or a strong secret", async () => {
    const c = await config();
    expect(isPasswordModeConfigured(c)).toBe(true);
    for (const bad of [{ ...c, passwordHash: "" }, { ...c, passwordHash: "nope" }, { ...c, sessionSecret: "short" }]) {
      expect(await authenticate(bad, url, new Headers())).toMatchObject({ ok: false, status: 500 });
    }
  });

  it("requires a valid session cookie", async () => {
    const c = await config();
    expect(await authenticate(c, url, new Headers(), undefined, NOW)).toMatchObject({ ok: false, status: 401 });
    expect(
      await authenticate(c, url, new Headers({ cookie: `${SESSION_COOKIE}=garbage` }), undefined, NOW),
    ).toMatchObject({ ok: false, status: 401 });

    const token = await createSessionToken(SECRET, c.passwordHash!, NOW);
    const res = await authenticate(c, url, new Headers({ cookie: `other=1; ${SESSION_COOKIE}=${token}` }), undefined, NOW + 5);
    expect(res).toEqual({ ok: true, identity: { email: "owner@local", subject: "owner", method: "password" } });
  });

  it("ignores Cloudflare Access identity headers", async () => {
    const c = await config();
    const res = await authenticate(c, url, new Headers({ "cf-access-authenticated-user-email": "owner@local" }), undefined, NOW);
    expect(res).toMatchObject({ ok: false, status: 401 });
  });
});

describe("lockout policy", () => {
  it("locks after the maximum failures within the window", () => {
    let s = afterFailure(null, NOW, IP_POLICY);
    for (let i = 1; i < IP_POLICY.maxFailures - 1; i++) s = afterFailure(s, NOW + i, IP_POLICY);
    expect(lockRemaining(s, NOW + 10)).toBe(0);
    s = afterFailure(s, NOW + 10, IP_POLICY);
    expect(lockRemaining(s, NOW + 10)).toBe(IP_POLICY.lockSeconds);
    expect(lockRemaining(s, NOW + 10 + IP_POLICY.lockSeconds)).toBe(0);
  });

  it("forgets old failures after the window", () => {
    let s = afterFailure(null, NOW, IP_POLICY);
    for (let i = 0; i < IP_POLICY.maxFailures - 2; i++) s = afterFailure(s, NOW + i, IP_POLICY);
    s = afterFailure(s, NOW + IP_POLICY.windowSeconds + 1, IP_POLICY);
    expect(s.failures).toBe(1);
    expect(lockRemaining(s, NOW + IP_POLICY.windowSeconds + 1)).toBe(0);
  });
});

describe("redirects and the login page", () => {
  it("only redirects to local paths", () => {
    expect(safeNextPath("/lessons/a?x=1")).toBe("/lessons/a?x=1");
    for (const bad of ["https://evil.example.com", "//evil.example.com", "/\\evil.example.com", "", null, "/login", "/logout"]) {
      expect(safeNextPath(bad)).toBe("/");
    }
  });

  it("escapes the next value and messages", () => {
    const html = renderLoginPage({ next: '/"><script>alert(1)</script>', error: "<b>x</b>" });
    expect(html).not.toContain("<script>alert");
    expect(html).not.toContain("<b>x</b>");
    expect(escapeHtml(`<a href="x">'&`)).toBe("&lt;a href=&quot;x&quot;&gt;&#39;&amp;");
  });
});

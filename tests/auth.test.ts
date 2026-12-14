import { describe, expect, it } from "vitest";
import { SignJWT, exportJWK, generateKeyPair, jwtVerify, createLocalJWKSet, type JWTPayload } from "jose";
import { authenticate, isDevBypassAllowed, isSameOriginMutation, normalizeTeamDomain, readAccessToken, type AuthConfig, type JwtVerifier } from "@/lib/auth/access";

const TEAM = "https://team.cloudflareaccess.com";
const AUD = "aud-tag-123";

const prod: AuthConfig = { environment: "production", teamDomain: "team.cloudflareaccess.com", audience: AUD, devBypass: false, devUserEmail: "" };

async function setup() {
  const { publicKey, privateKey } = await generateKeyPair("RS256");
  const jwk = { ...(await exportJWK(publicKey)), kid: "k1", alg: "RS256" };
  const jwks = createLocalJWKSet({ keys: [jwk] });
  // Same verification options as verifyWithAccess, but against a local key set.
  const verify: JwtVerifier = async (token, teamDomain, audience) =>
    (await jwtVerify(token, jwks, { issuer: teamDomain, audience, algorithms: ["RS256"] })).payload as JWTPayload;
  const sign = (claims: JWTPayload, opts: { aud?: string; iss?: string; exp?: string } = {}) =>
    new SignJWT(claims)
      .setProtectedHeader({ alg: "RS256", kid: "k1" })
      .setIssuer(opts.iss ?? TEAM)
      .setAudience(opts.aud ?? AUD)
      .setIssuedAt()
      .setExpirationTime(opts.exp ?? "5m")
      .sign(privateKey);
  return { verify, sign };
}

const url = new URL("https://mastery.example.com/");

describe("Cloudflare Access authentication", () => {
  it("accepts a valid token from the header and lowercases the email", async () => {
    const { verify, sign } = await setup();
    const token = await sign({ email: "Owner@Example.com", sub: "user-1" });
    const res = await authenticate(prod, url, new Headers({ "cf-access-jwt-assertion": token }), verify);
    expect(res).toEqual({ ok: true, identity: { email: "owner@example.com", subject: "user-1", method: "cloudflare-access" } });
  });

  it("reads the token from the CF_Authorization cookie", async () => {
    const { verify, sign } = await setup();
    const token = await sign({ email: "a@b.c", sub: "s" });
    const res = await authenticate(prod, url, new Headers({ cookie: `foo=1; CF_Authorization=${token}` }), verify);
    expect(res.ok).toBe(true);
  });

  it("rejects missing tokens with 401", async () => {
    const { verify } = await setup();
    const res = await authenticate(prod, url, new Headers(), verify);
    expect(res).toMatchObject({ ok: false, status: 401 });
  });

  it("rejects wrong audience, wrong issuer and expired tokens with 403", async () => {
    const { verify, sign } = await setup();
    for (const token of [
      await sign({ email: "a@b.c", sub: "s" }, { aud: "other" }),
      await sign({ email: "a@b.c", sub: "s" }, { iss: "https://evil.example.com" }),
      await sign({ email: "a@b.c", sub: "s" }, { exp: "-1m" }),
    ]) {
      const res = await authenticate(prod, url, new Headers({ "cf-access-jwt-assertion": token }), verify);
      expect(res).toMatchObject({ ok: false, status: 403 });
    }
  });

  it("never trusts identity headers without a valid token", async () => {
    const { verify } = await setup();
    const res = await authenticate(
      prod,
      url,
      new Headers({ "cf-access-authenticated-user-email": "owner@example.com", "cf-access-jwt-assertion": "not-a-jwt" }),
      verify,
    );
    expect(res).toMatchObject({ ok: false, status: 403 });
  });

  it("fails closed when Access is not configured", async () => {
    const res = await authenticate({ ...prod, teamDomain: "", audience: "" }, url, new Headers());
    expect(res).toMatchObject({ ok: false, status: 500 });
  });
});

describe("development bypass", () => {
  const dev: AuthConfig = { environment: "development", teamDomain: "", audience: "", devBypass: true, devUserEmail: "me@localhost" };

  it("is allowed only on loopback hosts outside production", () => {
    expect(isDevBypassAllowed(dev, new URL("http://localhost:5173/"))).toBe(true);
    expect(isDevBypassAllowed(dev, new URL("http://127.0.0.1/"))).toBe(true);
    expect(isDevBypassAllowed(dev, new URL("https://mastery.example.com/"))).toBe(false);
    expect(isDevBypassAllowed({ ...dev, environment: "production" }, new URL("http://localhost/"))).toBe(false);
    expect(isDevBypassAllowed({ ...dev, environment: "" }, new URL("http://localhost/"))).toBe(false);
    expect(isDevBypassAllowed({ ...dev, devBypass: false }, new URL("http://localhost/"))).toBe(false);
  });

  it("authenticates as the dev user when allowed", async () => {
    const res = await authenticate(dev, new URL("http://localhost:5173/"), new Headers());
    expect(res).toMatchObject({ ok: true, identity: { email: "me@localhost", method: "dev-bypass" } });
  });

  it("does not bypass on a public host even if the flag is set", async () => {
    const res = await authenticate(dev, new URL("https://mastery.example.com/"), new Headers());
    expect(res).toMatchObject({ ok: false, status: 500 });
  });
});

describe("helpers", () => {
  it("normalizes team domains", () => {
    expect(normalizeTeamDomain("team.cloudflareaccess.com/")).toBe(TEAM);
    expect(normalizeTeamDomain(TEAM)).toBe(TEAM);
    expect(normalizeTeamDomain("  ")).toBe("");
  });

  it("prefers the header over the cookie", () => {
    expect(readAccessToken(new Headers({ "cf-access-jwt-assertion": "h", cookie: "CF_Authorization=c" }))).toBe("h");
    expect(readAccessToken(new Headers({ cookie: "a=1" }))).toBeNull();
  });

  it("enforces same-origin for mutations (CSRF)", () => {
    const u = new URL("https://mastery.example.com/x");
    expect(isSameOriginMutation("GET", u, new Headers())).toBe(true);
    expect(isSameOriginMutation("POST", u, new Headers({ origin: "https://mastery.example.com" }))).toBe(true);
    expect(isSameOriginMutation("POST", u, new Headers({ origin: "https://evil.example.com" }))).toBe(false);
    expect(isSameOriginMutation("POST", u, new Headers({ "sec-fetch-site": "same-origin" }))).toBe(true);
    expect(isSameOriginMutation("POST", u, new Headers({ "sec-fetch-site": "cross-site" }))).toBe(false);
    expect(isSameOriginMutation("POST", u, new Headers())).toBe(false);
    // Origin "null" (privacy contexts) falls back to Sec-Fetch-Site.
    expect(isSameOriginMutation("POST", u, new Headers({ origin: "null", "sec-fetch-site": "same-origin" }))).toBe(true);
    expect(isSameOriginMutation("POST", u, new Headers({ origin: "null", "sec-fetch-site": "cross-site" }))).toBe(false);
    expect(isSameOriginMutation("POST", u, new Headers({ origin: "null" }))).toBe(false);
  });
});

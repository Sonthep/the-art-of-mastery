/**
 * Request gate (Next.js 16 "proxy", formerly middleware).
 *
 * Every page and API route is private. Two authentication modes (AUTH_MODE):
 * - "access" (default): Cloudflare Access protects the hostname at the edge, and this
 *   gate re-verifies the Access JWT so a direct request to the Worker cannot bypass it.
 * - "password": single-owner password with an HMAC-signed session cookie; this gate
 *   serves /login and /logout itself. See lib/auth/password.ts.
 */
import { NextResponse, type NextRequest } from "next/server";
import { authenticate, isDevBypassAllowed, isPasswordModeConfigured, isSameOriginMutation, type AuthConfig } from "@/lib/auth/access";
import { LOGIN_PAGE_CSP, renderLoginPage } from "@/lib/auth/login-page";
import { clearSessionCookie, createSessionToken, safeNextPath, sessionCookie, verifyPassword } from "@/lib/auth/password";
import { clearSignInFailures, recordSignInFailure, signInLockRemaining } from "@/lib/server/login-guard";
import { getAuthConfig } from "@/lib/server/session";

const nowSeconds = () => Math.floor(Date.now() / 1000);

function text(body: string, status: number) {
  return new NextResponse(body, {
    status,
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
  });
}

function loginPage(next: string, status: number, error?: string) {
  return new NextResponse(renderLoginPage({ next, error }), {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "content-security-policy": LOGIN_PAGE_CSP,
      "x-frame-options": "DENY",
      "x-content-type-options": "nosniff",
      // Not "no-referrer": with it, browsers send `Origin: null` on the form POST and the CSRF check rejects sign-in.
      "referrer-policy": "same-origin",
    },
  });
}

function redirect(url: URL, to: string, cookie?: string) {
  const res = NextResponse.redirect(new URL(to, url), 303);
  res.headers.set("cache-control", "no-store");
  if (cookie) res.headers.append("set-cookie", cookie);
  return res;
}

async function handleLogin(request: NextRequest, config: AuthConfig, url: URL) {
  if (!isPasswordModeConfigured(config)) return text("Server authentication is not configured.", 500);

  if (request.method === "GET" || request.method === "HEAD") {
    const next = safeNextPath(url.searchParams.get("next"));
    const current = await authenticate(config, url, request.headers);
    if (current.ok) return redirect(url, next);
    return loginPage(next, 200);
  }
  if (request.method !== "POST") return text("Method not allowed", 405);
  if (!isSameOriginMutation(request.method, url, request.headers)) return text("Cross-site request rejected", 403);

  const now = nowSeconds();
  let password = "";
  let next = "/";
  try {
    const form = await request.formData();
    password = String(form.get("password") ?? "").slice(0, 1024);
    next = safeNextPath(String(form.get("next") ?? "/"));
  } catch {
    return loginPage("/", 400, "คำขอไม่ถูกต้อง");
  }

  const locked = await signInLockRemaining(request.headers, now);
  if (locked > 0) {
    return loginPage(next, 429, `พยายามเข้าสู่ระบบผิดหลายครั้ง — ลองใหม่ในอีก ${Math.ceil(locked / 60)} นาที`);
  }

  if (!(await verifyPassword(password, config.passwordHash!))) {
    await recordSignInFailure(request.headers, now);
    return loginPage(next, 401, "รหัสผ่านไม่ถูกต้อง");
  }

  await clearSignInFailures(request.headers);
  const token = await createSessionToken(config.sessionSecret!, config.passwordHash!, now);
  return redirect(url, next, sessionCookie(token, url.protocol === "https:"));
}

function handleLogout(request: NextRequest, url: URL) {
  if (request.method !== "POST") return redirect(url, "/");
  if (!isSameOriginMutation(request.method, url, request.headers)) return text("Cross-site request rejected", 403);
  return redirect(url, "/login", clearSessionCookie(url.protocol === "https:"));
}

export async function proxy(request: NextRequest) {
  const url = new URL(request.url);
  // The site icon is public (the sign-in page uses it); everything else is gated.
  if (url.pathname === "/favicon.svg" && request.method === "GET") return NextResponse.next();
  const config = getAuthConfig();

  // Internal compiled lesson JSON assets are fetched server-side via env.ASSETS in production;
  // allow only in local dev bypass mode where Vite serves public/ over HTTP.
  if (url.pathname.startsWith("/_content/")) {
    if (isDevBypassAllowed(config, url) && request.method === "GET") return NextResponse.next();
    return text("Not found", 404);
  }

  if (config.mode === "password" && !isDevBypassAllowed(config, url)) {
    if (url.pathname === "/login") return handleLogin(request, config, url);
    if (url.pathname === "/logout") return handleLogout(request, url);
  }

  const result = await authenticate(config, url, request.headers);
  if (!result.ok) {
    const isPageView =
      (request.method === "GET" || request.method === "HEAD") &&
      (request.headers.get("accept") ?? "").includes("text/html") &&
      !request.headers.has("rsc");
    if (config.mode === "password" && result.status === 401 && isPageView) {
      return redirect(url, `/login?next=${encodeURIComponent(url.pathname + url.search)}`);
    }
    return text(result.status === 500 ? "Server authentication is not configured." : "Unauthorized", result.status);
  }

  if (!isSameOriginMutation(request.method, url, request.headers)) {
    return new NextResponse("Cross-site request rejected", { status: 403 });
  }

  const response = NextResponse.next();
  // Personal data must never be stored by shared caches.
  response.headers.set("cache-control", "private, no-store");
  response.headers.set("x-content-type-options", "nosniff");
  response.headers.set("referrer-policy", "strict-origin-when-cross-origin");
  response.headers.set("x-frame-options", "DENY");
  response.headers.set("permissions-policy", "camera=(), microphone=(), geolocation=()");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static).*)"],
};

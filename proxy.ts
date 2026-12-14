/**
 * Request gate (Next.js 16 "proxy", formerly middleware).
 *
 * Every page and API route is private. Cloudflare Access protects the hostname
 * at the edge; this gate re-verifies the Access JWT inside the Worker so that a
 * direct request to the Worker (e.g. *.workers.dev) cannot bypass Access.
 */
import { NextResponse, type NextRequest } from "next/server";
import { authenticate, isSameOriginMutation } from "@/lib/auth/access";
import { getAuthConfig } from "@/lib/server/session";

export async function proxy(request: NextRequest) {
  const url = new URL(request.url);

  const result = await authenticate(getAuthConfig(), url, request.headers);
  if (!result.ok) {
    return new NextResponse(result.status === 500 ? "Server authentication is not configured." : "Unauthorized", {
      status: result.status,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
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

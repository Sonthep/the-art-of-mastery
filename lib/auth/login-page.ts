/**
 * Self-contained sign-in page for password mode. Rendered by proxy.ts, outside the
 * authenticated app layout. No scripts; only static messages are interpolated, and
 * every dynamic value is HTML-escaped.
 */

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export const LOGIN_PAGE_CSP =
  "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'";

export function renderLoginPage(opts: { next: string; error?: string }): string {
  const error = opts.error
    ? `<p class="error" role="alert">${escapeHtml(opts.error)}</p>`
    : "";
  return `<!DOCTYPE html>
<html lang="th">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>เข้าสู่ระบบ · The Art of Mastery</title>
<link rel="icon" href="/favicon.svg">
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #0B0D10; color: #EAEAEA;
         font-family: "Inter", "Noto Sans Thai", system-ui, sans-serif; }
  main { width: min(360px, calc(100vw - 32px)); background: #13161B; border: 1px solid #292E37; border-radius: 12px; padding: 32px 28px; }
  h1 { font-family: Georgia, "Noto Serif Thai", serif; font-weight: 500; font-size: 22px; margin: 0 0 4px; }
  .sub { color: #939AA5; font-size: 13px; margin: 0 0 24px; }
  label { display: block; font-size: 13px; color: #939AA5; margin-bottom: 6px; }
  input { width: 100%; padding: 10px 12px; border-radius: 8px; border: 1px solid #292E37; background: #1B1F26; color: #EAEAEA; font-size: 15px; }
  input:focus { outline: 2px solid #C5A572; outline-offset: 1px; border-color: transparent; }
  button { width: 100%; margin-top: 16px; padding: 10px 12px; border: 0; border-radius: 8px; background: #C5A572; color: #0B0D10; font-weight: 600; font-size: 15px; cursor: pointer; }
  button:hover { background: #d4b88a; }
  .error { background: rgba(220, 80, 80, 0.12); border: 1px solid rgba(220, 80, 80, 0.4); color: #f0a0a0; border-radius: 8px; padding: 8px 10px; font-size: 13px; margin: 0 0 16px; }
</style>
</head>
<body>
<main>
  <h1>The Art of Mastery</h1>
  <p class="sub">ศาสตร์แห่งความเชี่ยวชาญ</p>
  ${error}
  <form method="post" action="/login">
    <input type="hidden" name="next" value="${escapeHtml(opts.next)}">
    <label for="password">รหัสผ่าน</label>
    <input id="password" name="password" type="password" autocomplete="current-password" required autofocus maxlength="1024">
    <button type="submit">เข้าสู่ระบบ</button>
  </form>
</main>
</body>
</html>`;
}

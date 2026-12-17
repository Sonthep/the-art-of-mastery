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
  body {
    margin: 0; min-height: 100vh; display: grid; place-items: center;
    background: #0C0D0A;
    background-image: radial-gradient(ellipse 75% 45% at 50% -10%, rgba(200, 176, 122, 0.14), transparent 70%);
    color: #EDE9DF;
    font-family: "Inter", "Noto Sans Thai", system-ui, sans-serif;
    padding: 20px;
  }
  main {
    width: min(400px, 100%);
    background: #131510;
    border: 1px solid rgba(200, 176, 122, 0.25);
    border-radius: 16px;
    padding: 38px 32px 34px;
    box-shadow: 0 1px 0 rgba(223, 208, 168, 0.06) inset, 0 28px 64px -22px rgba(0, 0, 0, 0.9);
  }
  .hero { text-align: center; margin-bottom: 28px; }
  .emblem { width: 58px; height: 58px; margin: 0 auto 14px; display: block; color: #C8B07A; }
  .eyebrow { font-size: 10px; letter-spacing: 0.24em; text-transform: uppercase; color: #C8B07A; margin: 0 0 6px; }
  h1 { font-family: Georgia, "Noto Serif Thai", serif; font-weight: 500; font-size: 24px; margin: 0 0 6px; letter-spacing: 0.02em; }
  .sub { color: #9E998B; font-size: 12.5px; font-style: italic; margin: 0; }
  label { display: block; font-size: 12.5px; font-weight: 500; color: #9E998B; margin-bottom: 7px; }
  input {
    width: 100%; height: 44px; padding: 0 14px; border-radius: 8px;
    border: 1px solid #2A2C24; background: #0C0D0A; color: #EDE9DF; font-size: 15px;
    transition: border-color 150ms ease, box-shadow 150ms ease;
  }
  input:focus { outline: none; border-color: rgba(200, 176, 122, 0.7); box-shadow: 0 0 0 3px rgba(200, 176, 122, 0.14); }
  button {
    width: 100%; height: 44px; margin-top: 18px; border: 0; border-radius: 8px;
    background: linear-gradient(180deg, #DFD0A8, #C8B07A);
    color: #0D0E0A; font-weight: 600; font-size: 14.5px; cursor: pointer;
    transition: filter 150ms ease, transform 120ms ease;
  }
  button:hover { filter: brightness(1.06); }
  button:active { transform: scale(0.99); }
  .error {
    background: rgba(201, 122, 114, 0.12); border: 1px solid rgba(201, 122, 114, 0.4);
    color: #F2B2AB; border-radius: 8px; padding: 10px 12px; font-size: 13px; margin: 0 0 18px;
  }
</style>
</head>
<body>
<main>
  <div class="hero">
    <svg class="emblem" viewBox="0 0 120 120" fill="none" aria-hidden="true">
      <circle cx="60" cy="60" r="46" stroke="currentColor" stroke-opacity="0.48" stroke-width="1"/>
      <polygon points="60,14 99.8,83 20.2,83" stroke="currentColor" stroke-opacity="0.88" stroke-width="1.25"/>
      <polygon points="60,106 20.2,37 99.8,37" stroke="currentColor" stroke-opacity="0.88" stroke-width="1.25"/>
      <circle cx="60" cy="60" r="4.2" fill="currentColor"/>
    </svg>
    <p class="eyebrow">The Pursuit of Human Potential</p>
    <h1>The Art of Mastery</h1>
    <p class="sub">Know yourself. Master yourself. Transcend yourself.</p>
  </div>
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

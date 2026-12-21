/**
 * Bare `/` language gate (SEO-safe):
 * - Always temporary redirect (302) — never 301 from `/`
 * - No cookie + no Accept-Language (bots / empty AL) → /pl/
 * - Humans → cookie `innser_lang`, else Accept-Language, else /pl/
 *
 * Locale URLs (/pl/, /ru/, /uk/, /en/…) are NOT matched — URL language wins.
 * uk-* / ua-* Accept-Language must map to /uk/ (checked before ru).
 *
 * Must NOT be overridden by vercel.json `/` → `/pl/` (redirects run before middleware).
 */
export const config = {
  matcher: '/',
};

function localeFromCookie(cookieHeader) {
  if (!cookieHeader) return null;
  const m = cookieHeader.match(/(?:^|;\s*)innser_lang=(pl|en|ru|uk|ua)\b/i);
  if (!m) return null;
  const v = m[1].toLowerCase();
  return v === 'ua' ? 'uk' : v;
}

function localeFromAcceptLanguage(header) {
  if (!header) return null;
  const tags = header.split(',').map((s) => s.trim().split(';')[0].toLowerCase());
  // uk/ua before ru — bilingual UA browsers often list ru too
  for (const nav of tags) {
    if (nav.startsWith('uk') || nav.startsWith('ua')) return 'uk';
  }
  for (const nav of tags) {
    if (nav.startsWith('ru')) return 'ru';
    if (nav.startsWith('pl')) return 'pl';
    if (nav.startsWith('en')) return 'en';
  }
  return null;
}

export default function middleware(request) {
  const fromCookie = localeFromCookie(request.headers.get('cookie') || '');
  const fromAl = localeFromAcceptLanguage(request.headers.get('accept-language') || '');
  // No cookie + no Accept-Language (Googlebot etc.) → /pl/
  const loc = fromCookie || fromAl || 'pl';
  const dest = `/${loc}/`;
  return Response.redirect(new URL(dest, request.url), 302);
}

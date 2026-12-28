#!/usr/bin/env node
/**
 * INNSER (warszawa-laweta.com): исходники в корне репо — innser-v6.html, assets/, public/.
 * Сборка в sites/innser/dist/ (Vercel: Root Directory = sites/innser).
 * sites/innser/vercel.json в git: мост laweta-pomoc-* → warszawa-laweta.com (без laweta-warszawa.net).
 */
import crypto from 'crypto';
import { spawnSync } from 'child_process';
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  buildGalleryJsonLd,
  buildImageSitemapXml,
  collectGalleryItems,
  collectSvcDetailImages,
  injectGalleryJsonLd,
  injectGalleryStaticHtml,
} from './gallery-seo.mjs';
import {
  districtSlugs,
  districtBySlug,
  districtsJsonForRuntime,
  getDistrictSeoMeta,
  getDistrictsIndexSeoMeta,
  renderDistrictStaticHtml,
  renderDistrictsIndexStaticHtml,
} from './districts-data.mjs';
import { districtRichJsonForRuntime } from './districts-content.mjs';
import {
  roadSlugs,
  roadsJsonForRuntime,
  getRoadSeoMeta,
  getRoadsIndexSeoMeta,
  renderRoadStaticHtml,
  renderRoadsIndexStaticHtml,
} from './roads-data.mjs';
import { roadRichJsonForRuntime } from './roads-content.mjs';
import { landingGalleryJsonForRuntime, loadLandingGallery } from './landing-photos.mjs';
import {
  injectStaticSvcGrids,
  injectSvcPageJsonLd,
  stripServiceJsonLdOnDeepRoute,
  stripArticleJsonLd,
  keepArticleJsonLdForSlug,
} from './svc-seo.mjs';
import {
  extraPublicTail,
  extraRoutesForSeg,
  extraSeoLinks,
  extraJsonLd,
  extraSlugList,
  injectDiscoveryLinks,
  renderExtraPage,
  sitemapExtraXml,
} from './extra-landing-pages.mjs';
import {
  getSvcReviews,
  getHomeReviews,
  getPartnersReviews,
  getContactReviews,
  getPricesReviews,
  getDistrictsIndexReviews,
  reviewsHtmlList,
} from './svc-google-reviews.mjs';
import {
  geoReviewsForDistrictSlug,
  geoReviewsForRoadSlug,
} from './geo-google-reviews.mjs';
import { lastmodForPath, updateLastmodStore } from './page-lastmod.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.join(__dirname, '..');
/** Куда кладём готовый сайт INNSER (не смешивать с laweta-warszawa.net). */
const INNSER_DIST_ROOT = path.join(REPO_ROOT, 'sites', 'innser');
const INNSER_PKG_JSON = path.join(INNSER_DIST_ROOT, 'package.json');
const SRC = path.join(REPO_ROOT, 'innser-v6.html');
const OUT = path.join(INNSER_DIST_ROOT, 'dist');
const ASSETS_SRC = path.join(REPO_ROOT, 'assets');
const IMAGES_SRC = path.join(REPO_ROOT, 'images');
/** Файлы из этой папки копируются в корень dist/ (например google123….html для Search Console). */
const PUBLIC_SRC = path.join(REPO_ROOT, 'public');

const SITE = 'https://www.warszawa-laweta.com';
/** SPA-вкладки меню с отдельным URL (как gallery/blog) — синхрон с INNSER_NAV_PAGES в innser-v6.html */
const NAV_PAGE_TAILS = ['services', 'prices', 'about', 'contact', 'partners'];
const PRIVACY_PAGE_TAIL = 'polityka-prywatnosci';
/** Public price-page slugs. Page id stays `prices`; URL differs per locale. */
const PRICES_TAILS = {
  pl: 'pomoc-drogowa-warszawa-cena',
  en: 'tow-truck-warsaw-price',
  ru: 'evakuator-varshava-cena',
  uk: 'evakuator-varshava-cina',
};
const PRICES_TAIL_SET = new Set(Object.values(PRICES_TAILS));

function isPricesTail(tail) {
  const trimmed = String(tail || '').replace(/^\/+|\/+$/g, '');
  return trimmed === 'prices' || PRICES_TAIL_SET.has(trimmed);
}

/** Map an internal or public tail onto the public URL segment for `seg`. */
function publicRouteTail(tail, seg) {
  const trimmed = String(tail || '').replace(/^\/+|\/+$/g, '');
  if (isPricesTail(trimmed)) return PRICES_TAILS[seg] || PRICES_TAILS.pl;
  const extra = extraPublicTail(trimmed, seg);
  if (extra) return extra;
  return trimmed;
}

function navFileTail(nav, seg) {
  return nav === 'prices' ? PRICES_TAILS[seg] : nav;
}

/**
 * Своя іконка (вкладка, Google, apple-touch з цього ж PNG):
 * ім’я файлу в assets/, наприклад 'innser-logo.png' або 'my-favicon.png'.
 * Залиш '' — тоді береться ланцюжок: SVG emergency → PNG triangle-alert → favicon.png → …
 * Перебити без правки файлу: змінна середовища INNSER_FAVICON (наприклад у Vercel).
 */
/** Світлий дорожній трикутник (без чорного квадрата в центрі, на відміну від innser-mark). */
const FAVICON_SOURCE_FILE = 'favicon-emergency-triangle.svg';
/**
 * Мост SEO: laweta-pomoc-drogowa24-7 → канонический INNSER (www.warszawa-laweta.com), путь сохраняется.
 * laweta-warszawa.net — окремий сайт (папка ~/Desktop/MINI COD, не цей репозиторій).
 */
const LEGACY_SITE_HOSTS = [
  'laweta-pomoc-drogowa24-7.com',
  'www.laweta-pomoc-drogowa24-7.com',
];
/** Apex primary brand host → www (301). Avoid Vercel default temporary 307. */
const PRIMARY_APEX_HOST = 'warszawa-laweta.com';
const PRIMARY_HOST = 'www.warszawa-laweta.com';
/** Open Graph / Twitter — innser-logo.png (окремо від favicon). */
const OG_IMAGE_PATH = '/assets/innser-logo.png';
const OG_IMAGE_WIDTH = '1024';
const OG_IMAGE_HEIGHT = '811';
/**
 * Джерело: assets/favicon-emergency-triangle.svg (або PNG у ланцюжку resolveFaviconSource).
 * Вкладка + Apple: один URL /assets/favicon-<hash>.png (без data-URI) — те саме зображення на всіх мовах;
 * інакше частина браузерів тягне /favicon.ico або інший розмір і іконка виглядає «іншою».
 * Корінь: favicon.ico з того ж PNG.
 */
let FAVICON_ASSET_NAME = 'favicon.png';
/** Маленький PNG для вкладки — Safari гірше малює великий favicon і дає «подвійний»/обрізаний трикутник. */
let FAVICON_TAB_ASSET_NAME = '';

/** Білий фон при ресайзі: прозорість у .ico / частини клієнтів дає «чорний квадрат». */
const FAVICON_RESIZE_BG = { r: 255, g: 255, b: 255, alpha: 1 };

function resolveFaviconSource() {
  const override = (process.env.INNSER_FAVICON || FAVICON_SOURCE_FILE || '').trim();
  if (override) {
    const p = path.join(ASSETS_SRC, override);
    if (fs.existsSync(p)) return p;
    console.warn('Favicon: файл не знайдено (INNSER_FAVICON / FAVICON_SOURCE_FILE):', p);
  }
  for (const name of [
    'favicon-emergency-triangle.svg',
    'favicon-triangle-alert.png',
    'favicon.png',
    'favicon-emergency-triangle.png',
  ]) {
    const p = path.join(ASSETS_SRC, name);
    if (fs.existsSync(p)) return p;
  }
  return null;
}

async function loadFaviconRasterBuffer(sourcePath) {
  const lower = sourcePath.toLowerCase();
  if (lower.endsWith('.svg')) {
    const requireInnser = createRequire(INNSER_PKG_JSON);
    const sharp = requireInnser('sharp');
    return sharp(sourcePath)
      .resize(512, 512, { fit: 'contain', background: FAVICON_RESIZE_BG })
      .png()
      .toBuffer();
  }
  return fs.readFileSync(sourcePath);
}

/** Підвантаження іконки вкладки дуже агресивно кешує Chrome; новий query після кожного деплою змушує підтягнути той самий PNG знову. */
function faviconCacheQuery() {
  const id =
    process.env.VERCEL_DEPLOYMENT_ID ||
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.FAVICON_CACHE_BUST ||
    '';
  const safe = String(id).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24);
  return safe ? `?v=${safe}` : '';
}

function faviconPngHref() {
  return `/assets/${FAVICON_ASSET_NAME}${faviconCacheQuery()}`;
}

function faviconTabPngHref() {
  const name = FAVICON_TAB_ASSET_NAME || FAVICON_ASSET_NAME;
  return `/assets/${name}${faviconCacheQuery()}`;
}

/** Той самий файл, що й writeAppleTouchIconPng у корені dist — один URL для <link> і для автозапиту Safari. */
function appleTouchIconHref() {
  return `/apple-touch-icon.png${faviconCacheQuery()}`;
}

function faviconHeadBlock() {
  const tab = faviconTabPngHref();
  const full = faviconPngHref();
  const apple = appleTouchIconHref();
  const q = faviconCacheQuery();
  return `<link rel="icon" href="/favicon.ico${q}" sizes="48x48">
<link rel="icon" type="image/png" href="${tab}" sizes="32x32">
<link rel="icon" type="image/png" href="${full}" sizes="64x64">
<link rel="icon" type="image/png" href="/assets/favicon-192.png${q}" sizes="192x192">
<link rel="apple-touch-icon" href="${apple}" sizes="180x180">`;
}

const LOCALES = {
  pl: {
    pathSeg: 'pl',
    htmlLang: 'pl',
    cl: 'pl',
    title: 'Pomoc Drogowa Warszawa 24h | 506-001-057 | Szybki dojazd 20 min | Tanio | Profesjonalnie | INNSER',
    description:
      'Laweta i holowanie Warszawa 24h. Dojazd 15–20 min. Odpalanie, wymiana koła, otwieranie aut. 506-001-057.',
    ogTitle: 'Pomoc Drogowa Warszawa 24h | 506-001-057 | Szybki dojazd 20 min | Tanio | Profesjonalnie | INNSER',
    ogDescription:
      'Pomoc drogowa Warszawa 24h — laweta, holowanie, odpalanie, wymiana koła. Dojazd 15–20 min. 506-001-057.',
    ogLocale: 'pl_PL',
    twitterTitle: 'Pomoc Drogowa Warszawa 24h | 506-001-057 | Szybki dojazd 20 min | Tanio | Profesjonalnie | INNSER',
    twitterDescription:
      'Tanio: laweta i holowanie Warszawa 24h. Szybki dojazd, uczciwa wycena. 506-001-057.',
    ogImageAlt: 'INNSER — logo pomocy drogowej Warszawa 24h',
  },
  en: {
    pathSeg: 'en',
    htmlLang: 'en',
    cl: 'en',
    title: 'Tow Truck Warsaw 24/7 | We Speak English | 506-001-057 | Arrival in 20 min | INNSER',
    description:
      'Tow truck & towing Warsaw 24/7. 15–20 min arrival. Jump start, tire change, lockout. Call 506-001-057.',
    ogTitle: 'Tow Truck Warsaw 24/7 | We Speak English | 506-001-057 | Arrival in 20 min | INNSER',
    ogDescription:
      'Tow truck & towing Warsaw 24/7: jump start, tire change, lockout. 15–20 min ETA. Call 506-001-057.',
    ogLocale: 'en_US',
    twitterTitle: 'Tow Truck Warsaw 24/7 | We Speak English | 506-001-057 | Arrival in 20 min | INNSER',
    twitterDescription:
      'Affordable tow truck & towing Warsaw 24/7. Fast arrival, fair quote. 506-001-057.',
    ogImageAlt: 'INNSER — roadside assistance Warsaw logo',
  },
  ru: {
    pathSeg: 'ru',
    htmlLang: 'ru',
    cl: 'ru',
    title: 'Эвакуатор Варшава 24/7 | Разговариваем на Русском | 506-001-057 | Приедем за 20 мин | INNSER',
    description:
      'Эвакуатор в Варшаве 24/7. Приезд 15–20 мин, лавета, прикурить, открыть машину. Говорим по-русски. ☎ 506-001-057',
    ogTitle: 'Эвакуатор Варшава 24/7 | Разговариваем на Русском | 506-001-057 | Приедем за 20 мин | INNSER',
    ogDescription:
      'Эвакуатор в Варшаве 24/7. Приезд 15–20 мин, лавета, прикурить, открыть машину. Говорим по-русски. ☎ 506-001-057',
    ogLocale: 'ru_RU',
    twitterTitle: 'Эвакуатор Варшава 24/7 | Разговариваем на Русском | 506-001-057 | Приедем за 20 мин | INNSER',
    twitterDescription:
      'Эвакуатор в Варшаве 24/7. Приезд 15–20 мин. Говорим по-русски. ☎ 506-001-057',
    ogImageAlt: 'INNSER — эвакуатор Варшава 24/7',
  },
  uk: {
    pathSeg: 'uk',
    htmlLang: 'uk',
    cl: 'ua',
    title: 'Евакуатор Варшава 24/7 | Розмовляємо Українською | 506-001-057 | Приїдемо через 20 хв | INNSER',
    description:
      'Евакуатор і лавета Варшава 24/7: прикурити авто, евакуація. Приїзд 15–20 хв. 506-001-057.',
    ogTitle: 'Евакуатор Варшава 24/7 | Розмовляємо Українською | 506-001-057 | Приїдемо через 20 хв | INNSER',
    ogDescription:
      'Евакуатор і лавета Варшава 24/7: допомога на дорозі, прикур, евакуація. Приїзд 15–20 хв. 506-001-057.',
    ogLocale: 'uk_UA',
    twitterTitle: 'Евакуатор Варшава 24/7 | Розмовляємо Українською | 506-001-057 | Приїдемо через 20 хв | INNSER',
    twitterDescription:
      'Евакуатор і лавета Варшава: прикур, евакуація. 506-001-057.',
    ogImageAlt: 'INNSER — евакуатор і лавета Варшава 24/7',
  },
};

const AUTO_DETECT_SNIPPET = `  // URL locale wins on /pl|/en|/ru|/uk/… — browser auto-detect only on bare /
var route0 = parsePathToPage();
var urlLangSeg = (function(){
  try{
    if(location.protocol==='file:') return null;
    var parts=new URL(location.href).pathname.split('/').filter(Boolean);
    if(parts.length&&parts[parts.length-1].toLowerCase()==='index.html') parts.pop();
    if(!parts.length) return null;
    if(parts[0]==='ua') parts[0]='uk';
    return /^(pl|en|ru|uk)$/.test(parts[0]) ? parts[0] : null;
  }catch(e){ return null; }
})();
var startLang;
if(urlLangSeg){
  startLang = urlLangSeg === 'uk' ? 'ua' : urlLangSeg;
}else{
  var list = (typeof navigator.languages !== 'undefined' && navigator.languages && navigator.languages.length) ? Array.prototype.slice.call(navigator.languages) : [navigator.language || navigator.userLanguage || 'pl'];
  var detectedLang = 'pl';
  for (var ri = 0; ri < list.length; ri++) {
    var userLang = String(list[ri] || '').toLowerCase();
    if (userLang.startsWith('uk') || userLang.startsWith('ua')) { detectedLang = 'ua'; break; }
  }
  if(detectedLang==='pl'){
    for (var rj = 0; rj < list.length; rj++) {
      var u2 = String(list[rj] || '').toLowerCase();
      if (u2.startsWith('ru')) { detectedLang = 'ru'; break; }
      if (u2.startsWith('pl')) { detectedLang = 'pl'; break; }
      if (u2.startsWith('en')) { detectedLang = 'en'; break; }
    }
  }
  startLang = detectedLang;
}
SL(startLang);
  var _svcHome=document.getElementById('svc-grid-home');
  if(_svcHome) _svcHome.innerHTML=SVCS.map(function(s){return buildSvcCard(s,'home');}).join('');
  var _svcFull=document.getElementById('svc-grid-full');
  if(_svcFull) _svcFull.innerHTML=SVCS.map(function(s){return buildSvcCard(s,'services');}).join('');
  var _blogGrid=document.getElementById('blog-grid');
  if(_blogGrid) _blogGrid.innerHTML=BLOGS.map(buildBlogCard).join('');
    initReveals();
renderAreas(startLang);
innserApplyHomeHashScroll();`;

function fixedLangSnippet(cl) {
  return `  // Locale fixed for this URL (/${cl === 'ua' ? 'uk' : cl}/)
var PAGE_FIXED_LANG = '${cl}';
SL(PAGE_FIXED_LANG);
  var _svcHome=document.getElementById('svc-grid-home');
  if(_svcHome) _svcHome.innerHTML=SVCS.map(function(s){return buildSvcCard(s,'home');}).join('');
  var _svcFull=document.getElementById('svc-grid-full');
  if(_svcFull) _svcFull.innerHTML=SVCS.map(function(s){return buildSvcCard(s,'services');}).join('');
  var _blogGrid=document.getElementById('blog-grid');
  if(_blogGrid) _blogGrid.innerHTML=BLOGS.map(buildBlogCard).join('');
    initReveals();
renderAreas(PAGE_FIXED_LANG);
innserApplyHomeHashScroll();`;
}

function hreflangBlock(canonicalUrl, xDefaultUrl) {
  // Home pages: x-default → site root `/`. Deep routes pass Polish URL explicitly.
  const xDefault = xDefaultUrl || `${SITE}/`;
  const lines = [
    `<link rel="canonical" id="innser-canonical" href="${canonicalUrl}">`,
    `<link rel="alternate" id="innser-href-pl" hreflang="pl" href="${SITE}/pl/">`,
    `<link rel="alternate" id="innser-href-en" hreflang="en" href="${SITE}/en/">`,
    `<link rel="alternate" id="innser-href-ru" hreflang="ru" href="${SITE}/ru/">`,
    `<link rel="alternate" id="innser-href-uk" hreflang="uk" href="${SITE}/uk/">`,
    `<link rel="alternate" id="innser-href-xdefault" hreflang="x-default" href="${xDefault}">`,
  ];
  return lines.join('\n');
}

const LANG_BLOCK_START = { pl: 'pl:{', en: 'en:{', ru: 'ru:{', ua: 'ua:{' };

function langClFromPathSeg(seg) {
  return seg === 'uk' ? 'ua' : seg;
}

function extractTranslationField(raw, langCl, field) {
  const startMark = LANG_BLOCK_START[langCl];
  if (!startMark) return null;
  const start = raw.indexOf(startMark);
  if (start < 0) return null;
  let end = raw.length;
  for (const mark of Object.values(LANG_BLOCK_START)) {
    if (mark === startMark) continue;
    const i = raw.indexOf(mark, start + startMark.length);
    if (i > start && i < end) end = i;
  }
  const chunk = raw.slice(start, end);
  const esc = field.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(?:^|[^A-Za-z0-9_])${esc}:"((?:\\\\.|[^"\\\\])*)"`);
  const m = chunk.match(re);
  if (!m) return null;
  return m[1]
    .replace(/\\n/g, '\n')
    .replace(/\\"/g, '"')
    .replace(/\\\\/g, '\\');
}

function stripHtmlForSeo(s) {
  if (!s) return '';
  return String(s)
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\s+([?!,.;:…])/g, '$1')
    .trim();
}

function truncSeoDesc(s, n = 158) {
  if (!s || s.length <= n) return s || '';
  return s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…';
}

/** Декодирует значение из JS-строки T{} в innser-v6.html */
function decodeJsTranslation(s) {
  if (!s) return '';
  return String(s)
    .replace(/\\n/g, '\n')
    .replace(/\\"/g, '"')
    .replace(/\\\\/g, '\\');
}

function discoverDataTKeys(html) {
  const set = new Set();
  const re = /\sdata-t="([^"]+)"/g;
  let m;
  while ((m = re.exec(html)) !== null) set.add(m[1]);
  return [...set];
}

/** Подставляет переводы data-t в статический HTML (Google видит H1/тексты без ожидания JS). */
function replaceDataTContent(html, field, value) {
  const esc = field.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(
    `(<([a-zA-Z][a-zA-Z0-9]*)[^>]*data-t="${esc}"[^>]*>)([\\s\\S]*?)(<\\/\\2>)`,
    'g'
  );
  return html.replace(re, `$1${value}$4`);
}

function bakeDataTTranslations(html, raw, langCl) {
  let out = html;
  for (const key of discoverDataTKeys(html)) {
    const val = extractTranslationField(raw, langCl, key);
    if (val == null) continue;
    out = replaceDataTContent(out, key, decodeJsTranslation(val));
  }
  return out;
}

/** Static aria-label for data-t-aria, so call buttons are in the page language before JS. */
function bakeDataTAria(html, raw, langCl) {
  return html.replace(
    /<([a-zA-Z0-9-]+)(\s[^>]*\bdata-t-aria="([^"]+)"[^>]*)>/g,
    (full, tag, attrs, key) => {
      const val = extractTranslationField(raw, langCl, key);
      if (val == null) return full;
      const text = escHtmlAttr(decodeJsTranslation(val));
      let next = attrs;
      if (/\baria-label="/.test(next)) {
        next = next.replace(/\baria-label="[^"]*"/, `aria-label="${text}"`);
      } else {
        next += ` aria-label="${text}"`;
      }
      return `<${tag}${next}>`;
    }
  );
}

/** Static img alt from data-t-alt (same translation keys as link titles). */
function bakeDataTAlt(html, raw, langCl) {
  return html.replace(
    /<([a-zA-Z0-9-]+)(\s[^>]*\bdata-t-alt="([^"]+)"[^>]*)>/g,
    (full, tag, attrs, key) => {
      const val = extractTranslationField(raw, langCl, key);
      if (val == null) return full;
      const text = escHtmlAttr(decodeJsTranslation(val));
      // Use (\s)alt= — not \balt= — so we never rewrite data-t-alt="…".
      let next = attrs;
      if (/(^|\s)alt="/.test(next)) {
        next = next.replace(/(\s)alt="[^"]*"/, `$1alt="${text}"`);
      } else {
        next += ` alt="${text}"`;
      }
      return `<${tag}${next}>`;
    }
  );
}

/** Language switcher is a real link to the same page in the other locale. */
function patchLangSwitcher(html, pathSeg, tail) {
  const trimmed = String(tail || '').replace(/^\/+|\/+$/g, '');
  const idToSeg = { pl: 'pl', en: 'en', ru: 'ru', ua: 'uk' };
  return html.replace(
    /<a class="lb(?: on)?" href="\/(?:pl|en|ru|uk)\/[^"]*" id="lb-(pl|en|ru|ua)"/g,
    (_full, id) => {
      const seg = idToSeg[id];
      const on = seg === pathSeg ? ' on' : '';
      const localeTail = publicRouteTail(trimmed, seg);
      const suffix = localeTail ? `${localeTail}/` : '';
      return `<a class="lb${on}" href="/${seg}/${suffix}" id="lb-${id}"`;
    }
  );
}

/** District/road article + gallery photos: only on the page that renders them. */
function stripGeoScripts(html, pathSeg) {
  return html.replace(
    new RegExp(`<script src="/assets/geo/${pathSeg}/[^"]+\\.js" defer></script>`, 'g'),
    ''
  );
}

function injectGeoScripts(html, pathSeg, tail) {
  const trimmed = String(tail || '').replace(/^\/+|\/+$/g, '');
  const srcs = [];
  const needsPlaces =
    trimmed === '' ||
    trimmed === 'dzielnice' ||
    trimmed.startsWith('dzielnice/') ||
    trimmed === 'trasy' ||
    trimmed.startsWith('trasy/');
  if (needsPlaces) srcs.push(`/assets/geo/${pathSeg}/places.js`);
  let m;
  if ((m = /^dzielnice\/([a-z0-9-]+)$/.exec(trimmed))) {
    srcs.push(`/assets/geo/${pathSeg}/dzielnice/${m[1]}.js`);
    srcs.push(`/assets/geo/${pathSeg}/gallery.js`);
  } else if ((m = /^trasy\/([a-z0-9-]+)$/.exec(trimmed))) {
    srcs.push(`/assets/geo/${pathSeg}/trasy/${m[1]}.js`);
    srcs.push(`/assets/geo/${pathSeg}/gallery.js`);
  }
  if (!srcs.length) return html;
  const tag = `<script src="/assets/innser-app-${pathSeg}.js" defer></script>`;
  if (!html.includes(tag)) throw new Error('app tag missing for geo inject: ' + pathSeg);
  const extra = srcs.map((s) => `<script src="${s}" defer></script>`).join('');
  return html.replace(tag, tag + extra);
}

/** LocalBusiness `name` always matches Google Business Profile; ru/ua only localize alt/description. */
const LOCAL_BUSINESS_NAME = 'INNSER Pomoc Drogowa';
/** Official Maps URLs API — never use /maps/place/?q=place_id: (breaks iOS Maps app). */
const LOCAL_BUSINESS_HAS_MAP =
  'https://www.google.com/maps/search/?api=1&query=INNSER%20Pomoc%20Drogowa%20P%C5%82owiecka%202%20Warszawa&query_place_id=ChIJwfawkL_THkcRMYzVRrnwmbw';
const LOCAL_BUSINESS_LOGO = 'https://www.warszawa-laweta.com/assets/innser-logo.png';
const LOCAL_BUSINESS_SAME_AS = [
  LOCAL_BUSINESS_HAS_MAP,
  'https://www.instagram.com/laweta_evakuator_warszawa',
  'https://www.tiktok.com/@warszawa.pomoc.dr',
  'https://www.youtube.com/@Pomoc_Drogowa_Warszawa_INNSER',
];
const LOCAL_BUSINESS_AREA_SERVED = [
  { '@type': 'City', name: 'Warszawa' },
  { '@type': 'City', name: 'Piaseczno' },
  { '@type': 'City', name: 'Pruszków' },
  { '@type': 'City', name: 'Legionowo' },
  { '@type': 'City', name: 'Otwock' },
  { '@type': 'City', name: 'Marki' },
  { '@type': 'City', name: 'Ząbki' },
  { '@type': 'City', name: 'Łomianki' },
  {
    '@type': 'GeoCircle',
    geoMidpoint: {
      '@type': 'GeoCoordinates',
      latitude: '52.2353215',
      longitude: '21.1240566',
    },
    geoRadius: '50000',
  },
];

function isRootLocalBusiness(obj) {
  const typ = obj && obj['@type'];
  return typ === 'LocalBusiness' || (Array.isArray(typ) && typ.includes('LocalBusiness'));
}

const LOCAL_BUSINESS_KNOWS_ABOUT = [
  'pomoc drogowa',
  'laweta',
  'holowanie pojazdów',
  'odpalanie z boostera',
  'awaryjne otwieranie samochodów',
  'transport motocykli',
];

function applySharedLocalBusinessFields(obj) {
  obj['@type'] = ['AutomotiveBusiness', 'LocalBusiness'];
  obj['@id'] = `${SITE}/#business`;
  obj.additionalType = 'http://www.productontology.org/id/Towing';
  obj.knowsAbout = LOCAL_BUSINESS_KNOWS_ABOUT.slice();
  obj.availableLanguage = ['pl', 'ru', 'uk', 'en'];
  obj.sameAs = LOCAL_BUSINESS_SAME_AS.slice();
  obj.logo = LOCAL_BUSINESS_LOGO;
  obj.image = LOCAL_BUSINESS_LOGO;
  obj.areaServed = JSON.parse(JSON.stringify(LOCAL_BUSINESS_AREA_SERVED));
  obj.name = LOCAL_BUSINESS_NAME;
  obj.hasMap = LOCAL_BUSINESS_HAS_MAP;
  // Also on ContactPoint (schema.org's preferred place for languages).
  obj.contactPoint = {
    '@type': 'ContactPoint',
    telephone: '+48506001057',
    contactType: 'customer service',
    areaServed: 'PL',
    availableLanguage: ['pl', 'ru', 'uk', 'en'],
  };
}

const LOCAL_BUSINESS_SCHEMA = {
  en: {
    description:
      'Tow truck and roadside assistance in Warsaw, 24/7. Car and motorcycle towing, jump start, car opening. We speak Polish, Ukrainian, Russian and English.',
  },
  ru: {
    alternateName: [
      'Эвакуатор Варшава',
      'Лавета Варшава',
      'Лафета Варшава',
      'Evakuator Warszawa',
      'Laweta Warszawa 24h',
    ],
    description:
      'Эвакуатор и лавета Варшава 24/7. Дешевый эвакуатор, помощь на дороге: прикурить машину, эвакуация авто, замена колеса. Приезд 15–20 мин. 506-001-057.',
  },
  ua: {
    alternateName: [
      'Евакуатор Варшава',
      'Лавета Варшава',
      'Лафета Варшава',
      'Evakuator Warszawa',
      'Laweta Warszawa 24h',
    ],
    description:
      'Евакуатор і лавета Варшава 24/7. Дешевий евакуатор, допомога на дорозі: прикурити авто, евакуація, заміна колеса. Приїзд 15–20 хв. 506-001-057.',
  },
};

const SERVICE_TYPE_BY_LANG = {
  pl: 'Pomoc drogowa',
  en: 'Tow truck',
  ru: 'Эвакуатор',
  ua: 'Евакуатор',
};

/** Polish `name` in hasOfferCatalog → page language; Polish stays in alternateName. /pl/ keeps the template. */
const OFFER_CATALOG_TITLE = {
  en: 'Tow truck services',
  ru: 'Услуги эвакуатора',
  ua: 'Послуги евакуатора',
};

const OFFER_NAMES_BY_LANG = {
  en: {
    'Pomoc drogowa 24h': 'Tow truck 24/7',
    'Awaryjne odpalanie samochodu na kable': 'Jump start with cables',
    'Awaryjne odpalanie z Boostera': 'Jump start with booster',
    'Wymiana koła na drodze': 'Wheel change',
    'Awaryjne otwieranie samochodów': 'Emergency car opening',
    'Holowanie z parkingów podziemnych': 'Recovery from underground parking',
    'Holowanie samochodów osobowych dostawczych motocykli': 'Towing cars, vans and motorcycles',
    'Skup samochodów': 'Car buyout',
    'Złomowanie pojazdów': 'Vehicle scrapping',
    'Laweta Warszawa 24h': 'Flatbed Warsaw 24/7',
    'Współpraca B2B — pomoc drogowa dla firm': 'B2B partnership — tow truck for companies',
  },
  ru: {
    'Pomoc drogowa 24h': 'Эвакуатор 24/7',
    'Awaryjne odpalanie samochodu na kable': 'Прикуривание кабелями',
    'Awaryjne odpalanie z Boostera': 'Прикуривание бустером',
    'Wymiana koła na drodze': 'Замена колеса',
    'Awaryjne otwieranie samochodów': 'Аварийное открытие авто',
    'Holowanie z parkingów podziemnych': 'Эвакуация с подземного паркинга',
    'Holowanie samochodów osobowych dostawczych motocykli': 'Эвакуация легковых, фургонов и мотоциклов',
    'Skup samochodów': 'Скупка авто',
    'Złomowanie pojazdów': 'Утилизация авто',
    'Laweta Warszawa 24h': 'Лавета Варшава 24/7',
    'Współpraca B2B — pomoc drogowa dla firm': 'Сотрудничество B2B — эвакуатор для фирм',
  },
  ua: {
    'Pomoc drogowa 24h': 'Евакуатор 24/7',
    'Awaryjne odpalanie samochodu na kable': 'Прикурювання кабелями',
    'Awaryjne odpalanie z Boostera': 'Прикурювання бустером',
    'Wymiana koła na drodze': 'Заміна колеса',
    'Awaryjne otwieranie samochodów': 'Аварійне відкриття авто',
    'Holowanie z parkingów podziemnych': 'Евакуація з підземного паркінгу',
    'Holowanie samochodów osobowych dostawczych motocykli': 'Евакуація легкових, фургонів і мотоциклів',
    'Skup samochodów': 'Викуп авто',
    'Złomowanie pojazdów': 'Утилізація авто',
    'Laweta Warszawa 24h': 'Лафета Варшава 24/7',
    'Współpraca B2B — pomoc drogowa dla firm': 'Співпраця B2B — евакуатор для фірм',
  },
};

function applyOfferCatalogLang(obj, langCl) {
  const names = OFFER_NAMES_BY_LANG[langCl];
  if (!names || !obj.hasOfferCatalog) return;
  if (OFFER_CATALOG_TITLE[langCl]) obj.hasOfferCatalog.name = OFFER_CATALOG_TITLE[langCl];
  const items = obj.hasOfferCatalog.itemListElement || [];
  for (const offer of items) {
    const svc = offer && offer.itemOffered;
    if (!svc || typeof svc.name !== 'string') continue;
    const polish = svc.name;
    const next = names[polish];
    if (!next) throw new Error(`offer catalog name has no ${langCl} translation: ${polish}`);
    svc.name = next;
    const alt = svc.alternateName;
    const list = Array.isArray(alt) ? alt.slice() : alt ? [alt] : [];
    if (!list.includes(polish)) list.unshift(polish);
    svc.alternateName = list;
  }
}

/** Generic Service JSON-LD is Polish in the template; bake the page language. */
function patchServiceType(html, langCl) {
  const label = SERVICE_TYPE_BY_LANG[langCl] || SERVICE_TYPE_BY_LANG.pl;
  const encoded = JSON.stringify(label);
  return html
    .replace(/"serviceType":"Pomoc drogowa"/g, `"serviceType":${encoded}`)
    .replace(/"category":"Pomoc drogowa"/g, `"category":${encoded}`);
}

/** Walk any JSON-LD tree and force GBP-matching LocalBusiness name + hasMap. */
function normalizeLocalBusinessNodes(node) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) normalizeLocalBusinessNodes(item);
    return;
  }
  if (isRootLocalBusiness(node)) {
    node.name = LOCAL_BUSINESS_NAME;
    node.hasMap = LOCAL_BUSINESS_HAS_MAP;
  }
  for (const v of Object.values(node)) normalizeLocalBusinessNodes(v);
}

function patchLocalBusinessSchema(html, langCl) {
  const patch = LOCAL_BUSINESS_SCHEMA[langCl];
  const marker = '<script type="application/ld+json">';
  let from = 0;
  let out = '';
  let cursor = 0;
  while (true) {
    const idx = html.indexOf(marker, from);
    if (idx < 0) break;
    const endIdx = html.indexOf('</script>', idx);
    if (endIdx < 0) break;
    const block = html.slice(idx, endIdx + 9);
    const jsonStart = block.indexOf('{');
    const jsonEnd = block.lastIndexOf('}');
    out += html.slice(cursor, idx);
    if (jsonStart >= 0 && jsonEnd > jsonStart) {
      try {
        const obj = JSON.parse(block.slice(jsonStart, jsonEnd + 1));
        // Root LocalBusiness / AutomotiveBusiness: shared fields + locale alt/description/offers.
        if (isRootLocalBusiness(obj) && obj['@context']) {
          applySharedLocalBusinessFields(obj);
          if (patch) {
            if (patch.alternateName) obj.alternateName = patch.alternateName;
            if (patch.description) obj.description = patch.description;
          }
          applyOfferCatalogLang(obj, langCl);
        } else {
          normalizeLocalBusinessNodes(obj);
        }
        out +=
          block.slice(0, jsonStart) + JSON.stringify(obj) + block.slice(jsonEnd + 1);
      } catch (err) {
        if (!(err instanceof SyntaxError)) throw err;
        out += block;
      }
    } else {
      out += block;
    }
    cursor = endIdx + 9;
    from = cursor;
  }
  out += html.slice(cursor);
  return out || html;
}

/** FAQPage JSON-LD из faq_q и faq_a переводов; ставим только на главную локали. */
function buildFaqJsonLd(raw, langCl) {
  const items = [];
  for (let i = 1; i <= 12; i++) {
    const q = extractTranslationField(raw, langCl, `faq_q${i}`);
    const a = extractTranslationField(raw, langCl, `faq_a${i}`);
    if (!q || !a) continue;
    items.push({
      '@type': 'Question',
      name: stripHtmlForSeo(decodeJsTranslation(q)),
      acceptedAnswer: {
        '@type': 'Answer',
        text: stripHtmlForSeo(decodeJsTranslation(a)),
      },
    });
  }
  if (!items.length) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items,
  };
}

function injectFaqJsonLd(html, raw, langCl) {
  const faq = buildFaqJsonLd(raw, langCl);
  if (!faq) return html;
  const tag = `<script type="application/ld+json">${JSON.stringify(faq)}</script>\n`;
  if (html.includes('"@type":"FAQPage"')) return html;
  return html.replace('</head>', `${tag}</head>`);
}

/** HowTo JSON-LD («как заказать / вызвать эвакуатор») — только на главные локали. */
function buildHowToOrderJsonLd(raw, langCl) {
  const name = extractTranslationField(raw, langCl, 'howto_name');
  const desc = extractTranslationField(raw, langCl, 'howto_desc');
  if (!name) return null;
  const steps = [];
  for (let i = 1; i <= 3; i++) {
    const sn = extractTranslationField(raw, langCl, `howto_s${i}`);
    const st = extractTranslationField(raw, langCl, `howto_s${i}t`);
    if (!sn || !st) continue;
    steps.push({
      '@type': 'HowToStep',
      position: i,
      name: stripHtmlForSeo(decodeJsTranslation(sn)),
      text: stripHtmlForSeo(decodeJsTranslation(st)),
    });
  }
  if (steps.length < 2) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: stripHtmlForSeo(decodeJsTranslation(name)),
    description: desc
      ? stripHtmlForSeo(decodeJsTranslation(desc))
      : stripHtmlForSeo(decodeJsTranslation(name)),
    step: steps,
  };
}

function injectHowToOrderJsonLd(html, raw, langCl) {
  const howto = buildHowToOrderJsonLd(raw, langCl);
  if (!howto) return html;
  if (html.includes('"@type":"HowTo"')) return html;
  const tag = `<script type="application/ld+json">${JSON.stringify(howto)}</script>\n`;
  return html.replace('</head>', `${tag}</head>`);
}

/**
 * Remove one JSON-LD <script> by @type. Must not span across tags — a naive
 * [\s\S]*?"@type":"HowTo" match starts at LocalBusiness and eats <style> + fonts.
 */
function stripJsonLdByType(html, typeName) {
  const typeRe = new RegExp(`"@type"\\s*:\\s*"${typeName}"`);
  return html.replace(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>\s*/g,
    (full, body) => (typeRe.test(body) ? '' : full)
  );
}

/** HowTo belongs only on locale homes — strip from deep-route copies. */
function stripHowToJsonLd(html) {
  return stripJsonLdByType(html, 'HowTo');
}

/** FAQPage belongs only on locale homes — strip from deep-route copies. */
function stripFaqJsonLd(html) {
  return stripJsonLdByType(html, 'FAQPage');
}

/** Подпись вкладки: ALL CAPS → первая буква заглавная, остальные строчные (как у галереи/главной). */
function tabTitleCase(s) {
  if (!s) return '';
  s = String(s).trim();
  const m = s.match(/^(.*?)(\s*\|\s*INNSER\s*)$/i);
  let main = (m ? m[1] : s).trim();
  const suffix = m ? m[2] : '';
  const letters = main.match(/\p{L}/gu);
  if (!letters?.length) return s;
  const upper = letters.filter((c) => /\p{Lu}/u.test(c)).length;
  if (upper / letters.length < 0.65) return s;
  main = main.toLocaleLowerCase('pl-PL');
  const fi = main.search(/\p{L}/u);
  if (fi >= 0) {
    main = main.slice(0, fi) + main.charAt(fi).toLocaleUpperCase('pl-PL') + main.slice(fi + 1);
  }
  return main + (suffix || '');
}

function seoPageTitle(title) {
  const raw = title.includes('INNSER') ? title : `${title} | INNSER`;
  return tabTitleCase(raw);
}

function seoMetaForTail(raw, localePathSeg, tail) {
  const langCl = langClFromPathSeg(localePathSeg);
  const trimmed = String(tail).replace(/^\/+|\/+$/g, '');
  if (!trimmed) return null;

  if (/^svc\d+$/.test(trimmed)) {
    const id = trimmed;
    const title =
      extractTranslationField(raw, langCl, `${id}_seo_title`) ||
      stripHtmlForSeo(extractTranslationField(raw, langCl, `${id}_t`));
    const desc =
      extractTranslationField(raw, langCl, `${id}_seo_desc`) ||
      stripHtmlForSeo(extractTranslationField(raw, langCl, `${id}_d`));
    const kw = extractTranslationField(raw, langCl, `${id}_keywords`);
    if (!title) return null;
    return {
      title: id === 'svc1' && (langCl === 'ru' || langCl === 'ua' || langCl === 'en') ? tabTitleCase(title) : seoPageTitle(title),
      desc: truncSeoDesc(desc),
      kw,
    };
  }

  const blogM = /^blog\/(b\d+)$/.exec(trimmed);
  if (blogM) {
    const bid = blogM[1];
    const title = stripHtmlForSeo(extractTranslationField(raw, langCl, `${bid}_t`));
    const desc = stripHtmlForSeo(extractTranslationField(raw, langCl, `bp_${bid}_p1`));
    if (!title) return null;
    return { title: seoPageTitle(title), desc: truncSeoDesc(desc), kw: null };
  }

  if (trimmed === 'blog') {
    const title = stripHtmlForSeo(extractTranslationField(raw, langCl, 'blog_title'));
    const desc = stripHtmlForSeo(extractTranslationField(raw, langCl, 'blog_desc'));
    if (!title) return null;
    return { title: seoPageTitle(title), desc: truncSeoDesc(desc), kw: null };
  }

  if (trimmed === 'gallery') {
    const title =
      extractTranslationField(raw, langCl, 'gal_seo_title') ||
      stripHtmlForSeo(extractTranslationField(raw, langCl, 'gal_title'));
    const desc =
      extractTranslationField(raw, langCl, 'gal_seo_desc') ||
      stripHtmlForSeo(extractTranslationField(raw, langCl, 'gal_desc'));
    const kw = extractTranslationField(raw, langCl, 'gal_keywords');
    if (!title) return null;
    return {
      title: seoPageTitle(title),
      desc: truncSeoDesc(desc),
      kw,
    };
  }

  const seoKey = isPricesTail(trimmed) ? 'prices' : trimmed;
  const NAV_SEO = {
    services: { title: 'svc_title', desc: 'svc_desc' },
    prices: { title: 'prices_title', desc: 'prices_desc' },
    about: { title: 'abt_title', desc: 'abt_desc' },
    map: { title: 'map_title', desc: 'map_desc' },
    contact: { title: 'cnt_title', desc: 'cnt_seo_desc' },
    partners: { title: 'coop_seo_title', desc: 'coop_seo_desc', kw: 'coop_keywords' },
  };
  if (NAV_SEO[seoKey]) {
    const cfg = NAV_SEO[seoKey];
    const override = NAV_TITLE_OVERRIDE[langCl]?.[seoKey];
    const title =
      override || stripHtmlForSeo(extractTranslationField(raw, langCl, cfg.title));
    const desc =
      seoKey === 'prices'
        ? extractTranslationField(raw, langCl, 'prices_seo_desc') ||
          stripHtmlForSeo(extractTranslationField(raw, langCl, cfg.desc))
        : stripHtmlForSeo(extractTranslationField(raw, langCl, cfg.desc));
    const kw = cfg.kw ? extractTranslationField(raw, langCl, cfg.kw) : null;
    if (!title) return null;
    return {
      title: seoPageTitle(title),
      desc: truncSeoDesc(desc),
      kw,
    };
  }

  if (trimmed === 'dzielnice') {
    const meta = getDistrictsIndexSeoMeta(langCl);
    return { title: seoPageTitle(meta.title), desc: truncSeoDesc(meta.desc), kw: null };
  }

  if (trimmed === 'trasy') {
    const meta = getRoadsIndexSeoMeta(langCl);
    return { title: seoPageTitle(meta.title), desc: truncSeoDesc(meta.desc), kw: null };
  }

  if (trimmed === PRIVACY_PAGE_TAIL) {
    const title = extractTranslationField(raw, langCl, 'priv_seo_title');
    const desc = extractTranslationField(raw, langCl, 'priv_seo_desc');
    if (!title) return null;
    return { title: seoPageTitle(title), desc: truncSeoDesc(desc), kw: null };
  }

  const distM = /^dzielnice\/([a-z0-9-]+)$/.exec(trimmed);
  if (distM) {
    const meta = getDistrictSeoMeta(langCl, distM[1]);
    if (!meta) return null;
    return { title: seoPageTitle(meta.title), desc: truncSeoDesc(meta.desc), kw: null };
  }

  const roadM = /^trasy\/([a-z0-9-]+)$/.exec(trimmed);
  if (roadM) {
    const meta = getRoadSeoMeta(langCl, roadM[1]);
    if (!meta) return null;
    return { title: seoPageTitle(meta.title), desc: truncSeoDesc(meta.desc), kw: null };
  }

  return null;
}

/** Keyword-rich <title> для nav-страниц (H1/data-t не меняем — только SEO title). */
const NAV_TITLE_OVERRIDE = {
  pl: {
    services: 'Usługi INNSER: laweta, odpalanie, holowanie 24h | 506-001-057',
    prices: 'Pomoc Drogowa Warszawa Cena | Kalkulator za km | Policz koszt sam | 506-001-057 | INNSER',
    about: 'O firmie INNSER — pomoc drogowa w Warszawie 24h',
    map: 'Strefa obsługi INNSER — dzielnice i okolice',
    contact: 'Kontakt INNSER — 506-001-057, WhatsApp, Telegram, Viber',
  },
  ru: {
    services: 'Услуги INNSER: лавета, прикурка, эвакуация 24/7 | 506-001-057',
    prices: 'Эвакуатор Варшава Цена | Калькулятор по км | Посчитай стоимость сам | 506-001-057 | INNSER',
    about: 'О компании INNSER — эвакуатор в Варшаве 24/7',
    map: 'Зона обслуживания INNSER — районы и пригороды',
    contact: 'Контакты INNSER — 506-001-057, WhatsApp, Telegram, Viber',
  },
  ua: {
    services: 'Послуги INNSER: лафета, прикур, евакуація 24/7 | 506-001-057',
    prices: 'Евакуатор Варшава Ціна | Калькулятор за км | Порахуй вартість сам | 506-001-057 | INNSER',
    about: 'Про компанію INNSER — евакуатор у Варшаві 24/7',
    map: 'Зона обслуговування INNSER — райони та передмістя',
    contact: 'Контакти INNSER — 506-001-057, WhatsApp, Telegram, Viber',
  },
  en: {
    services: 'INNSER services: flatbed, jump start, towing 24/7 | 506-001-057',
    prices: 'Tow Truck Warsaw Price | Per-km Calculator | Check the Cost Yourself | 506-001-057 | INNSER',
    about: 'About INNSER — tow truck in Warsaw 24/7',
    map: 'INNSER service area — districts and suburbs',
    contact: 'INNSER contact — 506-001-057, WhatsApp, Telegram, Viber',
  },
};

function escHtmlAttr(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
}

/** Один и тот же SPA-файл отдаётся на все пути; без этого в сыром HTML каноникал = только главная локали → GSC «каноникал от пользователя отсутствует». */
function tailToPageId(tail) {
  const trimmed = String(tail).replace(/^\/+|\/+$/g, '');
  if (!trimmed) return 'home';
  const blogM = /^blog\/(b\d+)$/.exec(trimmed);
  if (blogM) return `blog-post-${blogM[1]}`;
  if (trimmed === 'dzielnice') return 'districts';
  if (/^dzielnice\/[a-z0-9-]+$/.test(trimmed)) return 'district';
  if (trimmed === 'trasy') return 'roads';
  if (/^trasy\/[a-z0-9-]+$/.test(trimmed)) return 'road';
  if (trimmed === PRIVACY_PAGE_TAIL) return 'privacy';
  if (isPricesTail(trimmed)) return 'prices';
  return trimmed;
}

function pageIdToPathTail(pageId, districtSlug, roadSlug, localePathSeg) {
  if (pageId === 'home') return '';
  if (pageId === 'districts') return 'dzielnice';
  if (pageId === 'district' && districtSlug) return `dzielnice/${districtSlug}`;
  if (pageId === 'roads') return 'trasy';
  if (pageId === 'road' && roadSlug) return `trasy/${roadSlug}`;
  if (pageId === 'privacy') return PRIVACY_PAGE_TAIL;
  if (pageId === 'prices') return PRICES_TAILS[localePathSeg] || PRICES_TAILS.pl;
  const blogM = /^blog-post-(b\d+)$/.exec(pageId);
  if (blogM) return `blog/${blogM[1]}`;
  return pageId;
}

function innserHrefForPage(pageId, localePathSeg, districtSlug, roadSlug) {
  const tail = pageIdToPathTail(pageId, districtSlug, roadSlug, localePathSeg);
  return tail ? `/${localePathSeg}/${tail}/` : `/${localePathSeg}/`;
}

function injectDistrictStaticBlock(html, langCl, localePathSeg, tail) {
  const trimmed = String(tail).replace(/^\/+|\/+$/g, '');
  if (trimmed === 'dzielnice') {
    const inner = renderDistrictsIndexStaticHtml(langCl, localePathSeg);
    return html.replace(
      /<!--innser-districts-index-static-->[\s\S]*?<!--\/innser-districts-index-static-->/,
      `<!--innser-districts-index-static-->\n${inner}\n<!--/innser-districts-index-static-->`
    );
  }
  const m = /^dzielnice\/([a-z0-9-]+)$/.exec(trimmed);
  if (m) {
    const inner = renderDistrictStaticHtml(langCl, m[1], localePathSeg);
    return html.replace(
      /<!--innser-district-page-static-->[\s\S]*?<!--\/innser-district-page-static-->/,
      `<!--innser-district-page-static-->\n${inner}\n<!--/innser-district-page-static-->`
    );
  }
  return html;
}

function injectRoadStaticBlock(html, langCl, localePathSeg, tail) {
  const trimmed = String(tail).replace(/^\/+|\/+$/g, '');
  if (trimmed === 'trasy') {
    const inner = renderRoadsIndexStaticHtml(langCl, localePathSeg);
    return html.replace(
      /<!--innser-roads-index-static-->[\s\S]*?<!--\/innser-roads-index-static-->/,
      `<!--innser-roads-index-static-->\n${inner}\n<!--/innser-roads-index-static-->`
    );
  }
  const m = /^trasy\/([a-z0-9-]+)$/.exec(trimmed);
  if (m) {
    const inner = renderRoadStaticHtml(langCl, m[1], localePathSeg);
    return html.replace(
      /<!--innser-road-page-static-->[\s\S]*?<!--\/innser-road-page-static-->/,
      `<!--innser-road-page-static-->\n${inner}\n<!--/innser-road-page-static-->`
    );
  }
  return html;
}

/** Localize inactive district/road detail shells (View Source / crawlers on every locale page). */
function injectInactiveDetailShells(html, langCl) {
  const distH1 = {
    pl: 'Laweta — dzielnica',
    en: 'Flatbed — district',
    ru: 'Район',
    ua: 'Район',
  };
  const roadH1 = {
    pl: 'Laweta — trasa',
    en: 'Flatbed — road',
    ru: 'Трасса',
    ua: 'Траса',
  };
  const d = distH1[langCl] || distH1.pl;
  const r = roadH1[langCl] || roadH1.pl;
  html = html.replace(
    /<!--innser-district-page-static-->[\s\S]*?<!--\/innser-district-page-static-->/,
    `<!--innser-district-page-static-->\n  <h1 class="sh">${d}</h1>\n  <!--/innser-district-page-static-->`
  );
  html = html.replace(
    /<!--innser-road-page-static-->[\s\S]*?<!--\/innser-road-page-static-->/,
    `<!--innser-road-page-static-->\n  <h1 class="sh">${r}</h1>\n  <!--/innser-road-page-static-->`
  );
  return html;
}

function injectDistrictsRuntimeData(html, galleryItems) {
  const json = districtsJsonForRuntime();
  html = html.replace(/var DISTRICTS=\[\];/, `var DISTRICTS=${json};`);
  const richJson = districtRichJsonForRuntime();
  html = html.replace(/var DISTRICT_RICH=\{\};/, `var DISTRICT_RICH=${richJson};`);
  const roadsJson = roadsJsonForRuntime();
  html = html.replace(/var ROADS=\[\];/, `var ROADS=${roadsJson};`);
  const roadRichJson = roadRichJsonForRuntime();
  html = html.replace(/var ROAD_RICH=\{\};/, `var ROAD_RICH=${roadRichJson};`);
  const gal = galleryItems || loadLandingGallery();
  const galJson = landingGalleryJsonForRuntime(gal);
  return html.replace(/var LANDING_GALLERY=\[\];/, `var LANDING_GALLERY=${galJson};`);
}

/**
 * Remove inactive SPA .page sections from deep-route HTML so crawlers
 * do not see home/blog/services as hidden text on every URL.
 */
function pruneInactivePages(html, keepPageId) {
  if (!keepPageId) return html;
  const openRe = /<div class="page(?: on)?" id="p-([^"]+)">/g;
  let out = '';
  let last = 0;
  let m;
  while ((m = openRe.exec(html)) !== null) {
    const id = m[1];
    const start = m.index;
    const tagEnd = html.indexOf('>', start);
    if (tagEnd < 0) break;
    let depth = 1;
    let i = tagEnd + 1;
    while (i < html.length && depth > 0) {
      const nextOpen = html.indexOf('<div', i);
      const nextClose = html.indexOf('</div>', i);
      if (nextClose < 0) break;
      if (nextOpen >= 0 && nextOpen < nextClose) {
        // Only count real <div ...> tags (not strings in scripts casually — rare in .page)
        const ch = html[nextOpen + 4];
        if (ch === ' ' || ch === '>' || ch === '\n' || ch === '\r' || ch === '\t') {
          depth++;
        }
        i = nextOpen + 4;
      } else {
        depth--;
        i = nextClose + 6;
      }
    }
    const end = i;
    out += html.slice(last, start);
    if (id === keepPageId) {
      let block = html.slice(start, end);
      block = block.replace(
        /<div class="page(?: on)?" id="/,
        '<div class="page on" id="'
      );
      out += block;
    }
    last = end;
    openRe.lastIndex = end;
  }
  out += html.slice(last);
  return out;
}

/** Replace `var NAME={...};` / `var NAME=[...];` with brace/bracket awareness (JSON may be one line). */
function replaceRuntimeVar(html, varName, newLiteral) {
  const needle = `var ${varName}=`;
  const start = html.indexOf(needle);
  if (start < 0) return html;
  let i = start + needle.length;
  while (i < html.length && /\s/.test(html[i])) i++;
  const open = html[i];
  if (open !== '{' && open !== '[') return html;
  const close = open === '{' ? '}' : ']';
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (; i < html.length; i++) {
    const ch = html[i];
    if (inStr) {
      if (esc) {
        esc = false;
        continue;
      }
      if (ch === '\\') {
        esc = true;
        continue;
      }
      if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') {
      inStr = true;
      continue;
    }
    if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) {
        i++;
        if (html[i] === ';') i++;
        return `${html.slice(0, start)}var ${varName}=${newLiteral};${html.slice(i)}`;
      }
    }
  }
  return html;
}

/** Shrink DISTRICT_RICH / ROAD_RICH on deep copies to the active slug (or empty). */
function scopeRichRuntimeJson(html, tail) {
  const trimmed = String(tail || '').replace(/^\/+|\/+$/g, '');
  const distM = /^dzielnice\/([a-z0-9-]+)$/.exec(trimmed);
  const roadM = /^trasy\/([a-z0-9-]+)$/.exec(trimmed);
  const distJson = distM ? districtRichJsonForRuntime(distM[1]) : '{}';
  const roadJson = roadM ? roadRichJsonForRuntime(roadM[1]) : '{}';
  html = replaceRuntimeVar(html, 'DISTRICT_RICH', distJson);
  html = replaceRuntimeVar(html, 'ROAD_RICH', roadJson);
  return html;
}

/** Locale-specific ALGO SERWIS partner URLs (partners page). */
const PARTNER_ALGO_URL = {
  pl: 'https://algoservice.eu/',
  en: 'https://algoservice.eu/indexen.html',
  ru: 'https://algoservice.eu/indexru.html',
  uk: 'https://algoservice.eu/indexua.html',
};

/** Real href on a[data-p] for crawlers (nav, footer, CTAs). */
function patchHtmlLinkHrefs(html, localePathSeg) {
  html = html.replace(/<a(\s[^>]*?\bdata-p="([^"]+)"[^>]*)>/gi, (match, attrs, pageId) => {
    // Skip JS template placeholders inside app scripts (e.g. data-p="blog-post-${b.post}").
    // Rewriting those produced dead hrefs like /ru/blog-post-${b.post}/ → /ru/blog-post-b4/.
    if (/[`${}]/.test(pageId)) return match;
    const distM = attrs.match(/\bdata-district="([^"]+)"/);
    const roadM = attrs.match(/\bdata-road="([^"]+)"/);
    const href = innserHrefForPage(
      pageId,
      localePathSeg,
      distM ? distM[1] : '',
      roadM ? roadM[1] : ''
    );
    const cleaned = attrs.replace(/\bhref="[^"]*"/, '').trim();
    return `<a href="${href}" ${cleaned}>`;
  });
  const algoUrl = PARTNER_ALGO_URL[localePathSeg] || PARTNER_ALGO_URL.pl;
  html = html.replace(/<a(\s[^>]*?\bdata-partner-url="algo"[^>]*)>/gi, (match, attrs) => {
    const cleaned = attrs.replace(/\bhref="[^"]*"/, '').trim();
    return `<a href="${algoUrl}" ${cleaned}>`;
  });
  return html;
}

/**
 * Logo / «Главная» must be /{pl|en|ru|uk}/, never bare "/".
 * Do NOT rewrite WebSite / Organization / LocalBusiness "url" — site name in SERP uses the root.
 * Locale home is OK only in WebPage / BreadcrumbList (already baked per route).
 */
function patchLocaleHomeUrls(html, localePathSeg) {
  const relHome = `/${localePathSeg}/`;
  return html.replace(/<a(\s[^>]*?)>/gi, (full, attrs) => {
    if (!/\bhref="\/"/.test(attrs)) return full;
    const isHome =
      /\bclass="[^"]*\blogo\b/.test(attrs) ||
      /\bdata-p="home"/.test(attrs) ||
      /\bdata-t="nav_home"/.test(attrs);
    if (!isHome) return full;
    return `<a${attrs.replace(/\bhref="\/"/, `href="${relHome}"`)}>`;
  });
}

/** В сыром HTML только .page.on видна (display:block). Без этого GSC видит главную при URL /pl/svc3/ и т.д. */
function patchHtmlActivePage(html, tail) {
  const pageId = tailToPageId(tail);
  if (pageId === 'home') return html;
  html = html.replace(/<div class="page on" id="p-/g, '<div class="page" id="p-');
  const escaped = pageId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  html = html.replace(
    new RegExp(`<div class="page" id="p-${escaped}">`),
    `<div class="page on" id="p-${pageId}">`
  );
  return html;
}

function patchHtmlSeoForTail(html, localePathSeg, tail, raw) {
  const trimmed = String(tail).replace(/^\/+|\/+$/g, '');
  function loc(langSeg) {
    return `${SITE}/${langSeg}/${publicRouteTail(trimmed, langSeg)}/`;
  }
  const block = [
    `<link rel="canonical" id="innser-canonical" href="${loc(localePathSeg)}">`,
    `<link rel="alternate" id="innser-href-pl" hreflang="pl" href="${loc('pl')}">`,
    `<link rel="alternate" id="innser-href-en" hreflang="en" href="${loc('en')}">`,
    `<link rel="alternate" id="innser-href-ru" hreflang="ru" href="${loc('ru')}">`,
    `<link rel="alternate" id="innser-href-uk" hreflang="uk" href="${loc('uk')}">`,
    `<link rel="alternate" id="innser-href-xdefault" hreflang="x-default" href="${loc('pl')}">`,
  ].join('\n');
  let out = html.replace(
    /<!--innser-seo-links-->[\s\S]*?<!--\/innser-seo-links-->/,
    `<!--innser-seo-links-->\n${block}\n<!--/innser-seo-links-->`
  );
  const pageUrl = loc(localePathSeg);
  out = out.replace(
    /<meta property="og:url" id="innser-og-url" content="[^"]*">/,
    `<meta property="og:url" id="innser-og-url" content="${pageUrl}">`
  );

  const meta = raw ? seoMetaForTail(raw, localePathSeg, tail) : null;
  if (meta?.title) {
    const t = escHtmlAttr(meta.title);
    out = out.replace(/<title>[^<]*<\/title>/, `<title>${t}</title>`);
    out = out.replace(
      /<meta property="og:title" content="[^"]*">/,
      `<meta property="og:title" content="${t}">`
    );
    out = out.replace(
      /<meta name="twitter:title" content="[^"]*">/,
      `<meta name="twitter:title" content="${t}">`
    );
  }
  if (meta?.desc) {
    const d = escHtmlAttr(meta.desc);
    out = out.replace(
      /<meta name="description" content="[^"]*">/,
      `<meta name="description" content="${d}">`
    );
    out = out.replace(
      /<meta property="og:description" content="[^"]*">/,
      `<meta property="og:description" content="${d}">`
    );
    out = out.replace(
      /<meta name="twitter:description" content="[^"]*">/,
      `<meta name="twitter:description" content="${d}">`
    );
  }
  return out;
}

/** Blog posts: strip shared Google reviews + inject topic links (unique content ratio). */
const BLOG_RELATED_POSTS = {
  b4: [],
};
const BLOG_RELATED_SVCS = {
  b4: ['svc9', 'svc6'],
};

/** Retired blog posts → closest service page (same locale). Keep b4. */
const RETIRED_BLOG_REDIRECTS = {
  b1: 'svc2',
  b2: 'svc1',
  b3: 'svc6',
  b5: 'svc2',
  b6: 'svc1',
  b7: 'svc5',
  b8: 'svc1',
  b9: 'svc8',
  b10: 'svc7',
};

function buildBlogSeoExtrasHtml(pid, langCl, seg, extract) {
  const posts = BLOG_RELATED_POSTS[pid] || [];
  const svcs = BLOG_RELATED_SVCS[pid] || ['svc1', 'svc6'];
  const svcTitle = extract(langCl, 'blog_related_svc') || 'Related services';
  const postTitle = extract(langCl, 'blog_related') || 'Related articles';
  let html = '';
  if (svcs.length) {
    html += `<h3>${escHtmlAttr(svcTitle)}</h3><ul>`;
    for (const sid of svcs) {
      const label = extract(langCl, `${sid}_t`) || sid;
      html += `<li><a href="/${seg}/${sid}/">${escHtmlAttr(label)}</a></li>`;
    }
    html += '</ul>';
  }
  if (posts.length) {
    html += `<h3>${escHtmlAttr(postTitle)}</h3><ul>`;
    for (const bp of posts) {
      const label = extract(langCl, `${bp}_t`) || bp;
      html += `<li><a href="/${seg}/blog/${bp}/">${escHtmlAttr(label)}</a></li>`;
    }
    html += '</ul>';
  }
  return html;
}

function addBodyClass(html, className) {
  return html.replace(/<body\b([^>]*)>/i, (full, attrs) => {
    if (new RegExp(`\\b${className}\\b`).test(attrs)) return full;
    if (/\bclass\s*=/.test(attrs)) {
      return `<body${attrs.replace(/class\s*=\s*"([^"]*)"/i, `class="$1 ${className}"`)}>`;
    }
    return `<body class="${className}"${attrs}>`;
  });
}

function stripGoogleReviewsSection(html) {
  return html.replace(
    /<!-- Google Reviews:[\s\S]*?<\/section>\s*(?=<\/main>)/,
    ''
  );
}

function slimBlogPostBoilerplate(html, keepId, langCl, seg, extract) {
  // Blog index + posts: no shared Google reviews block.
  if (keepId === 'blog') {
    html = stripGoogleReviewsSection(html);
    return addBodyClass(html, 'blog-view');
  }
  const m = /^blog-post-(b\d+)$/.exec(keepId);
  if (!m) return html;
  const pid = m[1];
  html = stripGoogleReviewsSection(html);
  // Post pages: hide footer USŁUGI column + inject topic links.
  html = addBodyClass(html, 'blog-view');
  html = addBodyClass(html, 'blog-post-view');
  const extras = buildBlogSeoExtrasHtml(pid, langCl, seg, extract);
  const re = new RegExp(
    `(<div id="blog-seo-${pid}" class="blog-seo-extras">)([\\s\\S]*?)(</div>)`
  );
  if (re.test(html)) {
    html = html.replace(re, `$1${extras}$3`);
  }
  return html;
}

function replaceGoogleReviewsListHtml(html, reviews) {
  const openRe = /<div id="google-reviews-list"[^>]*>/;
  const m = openRe.exec(html);
  if (!m) return html;
  const start = m.index;
  const openEnd = start + m[0].length;
  let depth = 1;
  let i = openEnd;
  while (i < html.length && depth > 0) {
    const nextOpen = html.indexOf('<div', i);
    const nextClose = html.indexOf('</div>', i);
    if (nextClose < 0) break;
    if (nextOpen >= 0 && nextOpen < nextClose) {
      const ch = html[nextOpen + 4];
      if (ch === ' ' || ch === '>' || ch === '\n' || ch === '\r' || ch === '\t') depth++;
      i = nextOpen + 4;
    } else {
      depth--;
      if (depth === 0) {
        const inner = reviewsHtmlList(reviews);
        return html.slice(0, openEnd) + inner + html.slice(nextClose);
      }
      i = nextClose + 6;
    }
  }
  return html;
}

function bakeGoogleReviewsForPage(html, langCl, pageId, tail) {
  if (!pageId || pageId === 'blog' || pageId === 'gallery' || String(pageId).startsWith('blog-post-')) {
    return html;
  }
  const trimmed = String(tail || '').replace(/^\/+|\/+$/g, '');
  let reviews;
  const distM = /^dzielnice\/([a-z0-9-]+)$/.exec(trimmed);
  const roadM = /^trasy\/([a-z0-9-]+)$/.exec(trimmed);
  if (distM) {
    reviews = geoReviewsForDistrictSlug(langCl, distM[1]);
  } else if (roadM) {
    reviews = geoReviewsForRoadSlug(langCl, roadM[1]);
  } else if (/^svc\d+$/.test(pageId)) {
    reviews = getSvcReviews(langCl, pageId);
  } else if (pageId === 'partners') {
    reviews = getPartnersReviews(langCl);
  } else if (pageId === 'contact') {
    reviews = getContactReviews(langCl);
  } else if (pageId === 'prices') {
    reviews = getPricesReviews(langCl);
  } else if (pageId === 'districts') {
    reviews = getDistrictsIndexReviews(langCl);
  } else {
    reviews = getHomeReviews(langCl);
  }
  if (!reviews || !reviews.length) return html;
  return replaceGoogleReviewsListHtml(html, reviews);
}

function writeDeepRouteHtmlCopies(raw) {
  const blogSlugs = discoverBlogPostSlugs(raw);
  const svcIds = discoverSvcPageIds(raw);
  const distSlugs = districtSlugs();
  const rdSlugs = roadSlugs();
  const galleryItems = collectGalleryItems(raw);
  loadLandingGallery(raw);
  const tails = [
    'blog',
    'gallery',
    'dzielnice',
    'trasy',
    PRIVACY_PAGE_TAIL,
    ...NAV_PAGE_TAILS,
    ...blogSlugs.map((b) => `blog/${b}`),
    ...svcIds,
    ...distSlugs.map((s) => `dzielnice/${s}`),
    ...rdSlugs.map((s) => `trasy/${s}`),
  ];
  let n = 0;
  for (const key of Object.keys(LOCALES)) {
    const L = LOCALES[key];
    const seg = L.pathSeg;
    const langCl = L.cl;
    const basePath = path.join(OUT, seg, 'index.html');
    const baseHtml = fs.readFileSync(basePath, 'utf8');
    for (const tail of tails) {
      const routeTail = tail === 'prices' ? PRICES_TAILS[seg] : tail;
      const parts = routeTail.split('/');
      const dir = path.join(OUT, seg, ...parts);
      fs.mkdirSync(dir, { recursive: true });
      let html = patchHtmlSeoForTail(baseHtml, seg, routeTail, raw);
      html = stripFaqJsonLd(html);
      html = stripHowToJsonLd(html);
      html = patchHtmlActivePage(html, routeTail);
      html = patchHtmlLinkHrefs(html, seg);
      // Keep index shells localized on every deep page (baseHtml already has them from home bake).
      if (routeTail.startsWith('dzielnice')) {
        html = injectDistrictStaticBlock(html, langCl, seg, routeTail);
      }
      if (routeTail.startsWith('trasy')) {
        html = injectRoadStaticBlock(html, langCl, seg, routeTail);
      }
      if (tail === 'gallery' && galleryItems.length) {
        const pageUrl = `${SITE}/${seg}/gallery/`;
        html = injectGalleryStaticHtml(html, galleryItems, seg);
        html = injectGalleryJsonLd(
          html,
          buildGalleryJsonLd(galleryItems, pageUrl, seg, SITE)
        );
      }
      // SEO: drop hidden SPA pages + unused rich JSON (noise for Google on every URL).
      const keepId = tailToPageId(routeTail);
      html = pruneInactivePages(html, keepId);
      html = scopeRichRuntimeJson(html, routeTail);
      const extract = (lc, field) => extractTranslationField(raw, lc, field);
      if (keepId && String(keepId).startsWith('blog-post-')) {
        html = keepArticleJsonLdForSlug(html, String(keepId).replace(/^blog-post-/, ''));
      } else {
        html = stripArticleJsonLd(html);
      }
      if (keepId === 'blog' || (keepId && String(keepId).startsWith('blog-post-'))) {
        html = slimBlogPostBoilerplate(html, keepId, langCl, seg, extract);
      }
      if (keepId === 'gallery') {
        html = stripGoogleReviewsSection(html);
        html = addBodyClass(html, 'gallery-view');
      }
      if (keepId && /^svc\d+$/.test(keepId)) {
        html = injectSvcPageJsonLd(html, extract, langCl, seg, keepId);
      } else {
        html = stripServiceJsonLdOnDeepRoute(html, keepId);
      }
      // Re-bake crawlable cards on /services/ (and home shell if ever kept).
      if (keepId === 'services' || keepId === 'home') {
        html = injectStaticSvcGrids(html, extract, langCl, seg);
      }
      html = bakeGoogleReviewsForPage(html, langCl, keepId || 'home', routeTail);
      html = patchLangSwitcher(html, seg, routeTail);
      html = patchLocaleHomeUrls(html, seg);
      html = stripGeoScripts(html, seg);
      html = injectGeoScripts(html, seg, routeTail);
      fs.writeFileSync(path.join(dir, 'index.html'), html, 'utf8');
      n++;
    }
  }
  console.log(
    `Wrote ${n} deep-route copies (${Object.keys(LOCALES).length} locales × routes) — pruned SPA + canonical/hreflang`
  );
}

function buildLocaleHtml(raw, key) {
  const L = LOCALES[key];
  const url = `${SITE}/${L.pathSeg}/`;

  let html = raw;

  html = html.replace(
    /(?:<link rel="icon"[^>]*>\s*\n)+(?:<link rel="shortcut icon"[^>]*>\s*\n)?<link rel="apple-touch-icon"[^>]*>/,
    faviconHeadBlock()
  );

  html = html.replace(/<html lang="[^"]*">/, `<html lang="${L.htmlLang}">`);

  html = html.replace(
    /<title>[^<]*<\/title>/,
    `<title>${L.title.replace(/</g, '&lt;')}</title>`
  );

  html = html.replace(
    /<meta name="description" content="[^"]*">/,
    `<meta name="description" content="${L.description.replace(/"/g, '&quot;')}">`
  );

  html = html.replace(/\s*<meta name="keywords" content="[^"]*">/g, '');

  html = html.replace(
    /<!--innser-seo-links-->[\s\S]*?<!--\/innser-seo-links-->/,
    `<!--innser-seo-links-->\n${hreflangBlock(url)}\n<!--/innser-seo-links-->`
  );

  html = html.replace(
    /<meta property="og:title" content="[^"]*">/,
    `<meta property="og:title" content="${L.ogTitle.replace(/"/g, '&quot;')}">`
  );
  html = html.replace(
    /<meta property="og:description" content="[^"]*">/,
    `<meta property="og:description" content="${L.ogDescription.replace(/"/g, '&quot;')}">`
  );
  // Match id="innser-og-url" (source HTML) — bare content= pattern never hit.
  html = html.replace(
    /<meta property="og:url"(?:\s+id="[^"]*")?\s+content="[^"]*">/,
    `<meta property="og:url" id="innser-og-url" content="${url}">`
  );
  html = html.replace(
    /<meta property="og:locale" content="[^"]*">/,
    `<meta property="og:locale" content="${L.ogLocale}">`
  );

  const ogImgAbs = `${SITE}${OG_IMAGE_PATH}`;
  html = html.replace(
    /<meta property="og:image" content="[^"]*">/,
    `<meta property="og:image" content="${ogImgAbs}">`
  );
  html = html.replace(
    /<meta property="og:image:width" content="[^"]*">/,
    `<meta property="og:image:width" content="${OG_IMAGE_WIDTH}">`
  );
  html = html.replace(
    /<meta property="og:image:height" content="[^"]*">/,
    `<meta property="og:image:height" content="${OG_IMAGE_HEIGHT}">`
  );
  html = html.replace(
    /<meta property="og:image:alt" content="[^"]*">/,
    `<meta property="og:image:alt" content="${L.ogImageAlt.replace(/"/g, '&quot;')}">`
  );
  html = html.replace(
    /<meta name="twitter:image" content="[^"]*">/,
    `<meta name="twitter:image" content="${ogImgAbs}">`
  );

  html = html.replace(
    /<meta name="twitter:title" content="[^"]*">/,
    `<meta name="twitter:title" content="${L.twitterTitle.replace(/"/g, '&quot;')}">`
  );
  html = html.replace(
    /<meta name="twitter:description" content="[^"]*">/,
    `<meta name="twitter:description" content="${L.twitterDescription.replace(/"/g, '&quot;')}">`
  );

  html = html.replace(
    new RegExp(`^let CL='pl';`, 'm'),
    `let CL='${L.cl}';`
  );

  html = html.replace(AUTO_DETECT_SNIPPET, fixedLangSnippet(L.cl));

  const langCl = L.cl;
  html = bakeDataTTranslations(html, raw, langCl);
  html = bakeDataTAria(html, raw, langCl);
  html = bakeDataTAlt(html, raw, langCl);
  html = patchLocalBusinessSchema(html, langCl);
  html = patchServiceType(html, langCl);
  html = injectFaqJsonLd(html, raw, langCl);
  html = injectHowToOrderJsonLd(html, raw, langCl);
  // Lockout Service JSON-LD belongs on svc5 only — remove from locale homes.
  // Match the root type only: LocalBusiness lists that service inside its catalog.
  html = html.replace(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>\s*/g,
    (full, body) => {
      if (
        /^\s*\{[^}]*"@type"\s*:\s*"Service"/.test(body) &&
        /otwieranie|lockout|Открытие|Відкриття/i.test(body)
      )
        return '';
      return full;
    }
  );
  const extract = (lc, field) => extractTranslationField(raw, lc, field);
  html = injectStaticSvcGrids(html, extract, langCl, L.pathSeg);
  html = injectDistrictsRuntimeData(html, collectGalleryItems(raw));
  // Localize inactive dzielnice/trasy shells so every locale HTML has correct H1s.
  html = injectDistrictStaticBlock(html, langCl, L.pathSeg, 'dzielnice');
  html = injectRoadStaticBlock(html, langCl, L.pathSeg, 'trasy');
  html = injectInactiveDetailShells(html, langCl);

  html = patchHtmlLinkHrefs(html, L.pathSeg);
  html = patchLocaleHomeUrls(html, L.pathSeg);
  html = bakeLocaleImgAlts(html, langCl);
  html = bakeGoogleReviewsForPage(html, langCl, 'home', '');
  html = html.replace(/\s*<meta name="keywords" content="[^"]*">/g, '');
  html = externalizeMainCss(html);
  html = externalizeHeavyScripts(html, langCl, L.pathSeg);
  html = patchLangSwitcher(html, L.pathSeg, '');
  html = injectGeoScripts(html, L.pathSeg, '');

  return html;
}

/**
 * Built pages must not ship every locale's dictionary or the ~167KB app script.
 * One language stays in /assets/innser-app-{locale}.js; shared UI is innser-ui.js.
 * Both are classic scripts with defer so they run in document order, before DOMContentLoaded,
 * and the UI file is placed before the Firebase module so it can hear fbReady.
 */
const EXTERNAL_APP_JS = new Map();
let EXTERNAL_UI_JS = null;
const EXTERNAL_UI_EXTRA = new Map();
let EXTERNAL_CSS = null;
const EXTERNAL_GEO_JS = new Map();

function externalizeMainCss(html) {
  const open = html.indexOf('<style>');
  const close = html.indexOf('</style>', open);
  if (open < 0 || close < 0) throw new Error('main stylesheet not found');
  const css = html.slice(open + '<style>'.length, close).replace(/^\n/, '');
  if (css.length < 10000) throw new Error('main stylesheet unexpectedly short');
  if (EXTERNAL_CSS == null) EXTERNAL_CSS = css;
  else if (EXTERNAL_CSS !== css) throw new Error('main stylesheet differs between locales');
  return (
    html.slice(0, open) +
    '<link rel="stylesheet" href="/assets/innser.css">' +
    html.slice(close + '</style>'.length)
  );
}

function matchBrace(src, openIdx) {
  if (src[openIdx] !== '{') throw new Error('expected { at ' + openIdx);
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = openIdx; i < src.length; i++) {
    const ch = src[i];
    if (inStr) {
      if (esc) {
        esc = false;
        continue;
      }
      if (ch === '\\') {
        esc = true;
        continue;
      }
      if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') {
      inStr = true;
      continue;
    }
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return i;
    }
  }
  throw new Error('unclosed {');
}

function keepOnlyTranslationLang(script, langCl) {
  const head = 'const T = {';
  const start = script.indexOf(head);
  if (start < 0) throw new Error('const T = { not found in app script');
  const braceAt = start + head.length - 1;
  const end = matchBrace(script, braceAt);
  const inner = script.slice(braceAt + 1, end);
  const mark = `${langCl}:{`;
  const idx = inner.indexOf(mark);
  if (idx < 0) throw new Error('translation block missing: ' + langCl);
  const langBrace = inner.indexOf('{', idx);
  const langEnd = matchBrace(inner, langBrace);
  const langObj = inner.slice(langBrace, langEnd + 1);
  const slim = `const T = {\n${langCl}:${langObj}\n}`;
  return script.slice(0, start) + slim + script.slice(end + 1);
}

function cutScript(html, openExact) {
  const open = html.indexOf(openExact);
  if (open < 0) throw new Error('script not found: ' + openExact.slice(0, 48));
  const gt = html.indexOf('>', open);
  const close = html.indexOf('</script>', gt);
  if (close < 0) throw new Error('script not closed: ' + openExact.slice(0, 48));
  const code = html.slice(gt + 1, close).replace(/^\n/, '');
  if (code.length < 8000) throw new Error('script unexpectedly short: ' + openExact.slice(0, 48));
  if (code.includes('</script>')) throw new Error('nested </script> in ' + openExact.slice(0, 48));
  return { open, closeEnd: close + '</script>'.length, code };
}

function matchDelim(src, openIdx, open, close) {
  if (src[openIdx] !== open) throw new Error('expected ' + open + ' at ' + openIdx);
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = openIdx; i < src.length; i++) {
    const ch = src[i];
    if (inStr) {
      if (esc) {
        esc = false;
        continue;
      }
      if (ch === '\\') {
        esc = true;
        continue;
      }
      if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') {
      inStr = true;
      continue;
    }
    if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) return i;
    }
  }
  throw new Error('unclosed ' + open);
}

function takeRuntimeAssignment(code, varName) {
  const needle = `var ${varName}=`;
  const start = code.indexOf(needle);
  if (start < 0) throw new Error('missing var ' + varName);
  const i = start + needle.length;
  const open = code[i];
  const close = open === '{' ? '}' : open === '[' ? ']' : '';
  if (!close) throw new Error(varName + ' is not a JSON literal');
  const endBrace = matchDelim(code, i, open, close);
  let end = endBrace + 1;
  if (code[end] === ';') end++;
  const json = code.slice(i, endBrace + 1);
  const empty = open === '{' ? '{}' : '[]';
  return {
    code: code.slice(0, start) + `var ${varName}=${empty};` + code.slice(end),
    json,
  };
}

/** District articles, road articles and landing photos leave the shared app script. */
function splitGeoFromApp(appCode, langCl, pathSeg) {
  let code = appCode;
  const districts = takeRuntimeAssignment(code, 'DISTRICTS');
  code = districts.code;
  const roadsList = takeRuntimeAssignment(code, 'ROADS');
  code = roadsList.code;
  EXTERNAL_GEO_JS.set(
    `geo/${pathSeg}/places.js`,
    `DISTRICTS=${districts.json};\nROADS=${roadsList.json};\n`
  );
  const district = takeRuntimeAssignment(code, 'DISTRICT_RICH');
  code = district.code;
  const road = takeRuntimeAssignment(code, 'ROAD_RICH');
  code = road.code;
  const gallery = takeRuntimeAssignment(code, 'LANDING_GALLERY');
  code = gallery.code;
  const rich = JSON.parse(district.json);
  const roads = JSON.parse(road.json);
  const gal = JSON.parse(gallery.json);
  for (const slug of Object.keys(rich)) {
    const block = rich[slug];
    const text = block && (block[langCl] || block.pl);
    if (!text) continue;
    EXTERNAL_GEO_JS.set(
      `geo/${pathSeg}/dzielnice/${slug}.js`,
      `DISTRICT_RICH[${JSON.stringify(slug)}]=${JSON.stringify({ [langCl]: text })};\n`
    );
  }
  for (const slug of Object.keys(roads)) {
    const block = roads[slug];
    const text = block && (block[langCl] || block.pl);
    if (!text) continue;
    EXTERNAL_GEO_JS.set(
      `geo/${pathSeg}/trasy/${slug}.js`,
      `ROAD_RICH[${JSON.stringify(slug)}]=${JSON.stringify({ [langCl]: text })};\n`
    );
  }
  const slimGal = gal.map((item) => {
    const alt = (item.alt && (item.alt[langCl] || item.alt.pl)) || '';
    const alts = { pl: alt };
    if (langCl !== 'pl') alts[langCl] = alt;
    return { src: item.src, alt: alts };
  });
  EXTERNAL_GEO_JS.set(
    `geo/${pathSeg}/gallery.js`,
    `LANDING_GALLERY=${JSON.stringify(slimGal)};\n`
  );
  const bytes = Buffer.byteLength(code);
  // Soft cap for per-locale app chunks (raised for svc9 parking copy and photo captions).
  if (bytes > 220 * 1024) {
    throw new Error(
      `innser-app-${pathSeg}.js is ${(bytes / 1024).toFixed(1)} KB, limit is 220 KB`
    );
  }
  return code;
}

function rememberUiScript(pathSeg, code) {
  if (EXTERNAL_UI_JS == null) {
    EXTERNAL_UI_JS = code;
    return 'innser-ui.js';
  }
  if (EXTERNAL_UI_JS === code) return 'innser-ui.js';
  EXTERNAL_UI_EXTRA.set(pathSeg, code);
  return `innser-ui-${pathSeg}.js`;
}

function externalizeHeavyScripts(html, langCl, pathSeg) {
  const app = cutScript(html, '<script>\nconst T = {');
  const ui = cutScript(html, '<script>\nfunction toggleMenu(){');
  if (!(app.closeEnd < ui.open)) throw new Error('app script must precede UI script');
  const moduleAt = html.indexOf('<script type="module">');
  if (moduleAt < app.closeEnd || moduleAt > ui.open) {
    throw new Error('firebase module must sit between app and UI scripts');
  }
  const appCode = splitGeoFromApp(keepOnlyTranslationLang(app.code, langCl), langCl, pathSeg);
  if (appCode.includes('\nen:{') || appCode.includes('\nru:{') || appCode.includes('\nua:{') || appCode.includes('\npl:{')) {
    const kept = langCl;
    const others = ['pl', 'en', 'ru', 'ua'].filter((k) => k !== kept);
    for (const k of others) {
      if (appCode.includes(`\n${k}:{`)) throw new Error('failed to drop language ' + k + ' from ' + pathSeg);
    }
  }
  EXTERNAL_APP_JS.set(pathSeg, appCode);
  const uiFile = rememberUiScript(pathSeg, ui.code);
  const appTag = `<script src="/assets/innser-app-${pathSeg}.js" defer></script>`;
  const uiTag = `<script src="/assets/${uiFile}" defer></script>`;
  return (
    html.slice(0, app.open) +
    appTag +
    html.slice(app.closeEnd, moduleAt) +
    uiTag +
    '\n' +
    html.slice(moduleAt, ui.open) +
    html.slice(ui.closeEnd)
  );
}

function flushExternalScripts() {
  const dir = path.join(OUT, 'assets');
  fs.mkdirSync(dir, { recursive: true });
  const written = [];
  function writeJs(name, code) {
    const file = path.join(dir, name);
    fs.writeFileSync(file, code);
    written.push(file);
    console.log(`Wrote assets/${name} (${(Buffer.byteLength(code) / 1024).toFixed(1)} KB)`);
  }
  for (const [seg, code] of EXTERNAL_APP_JS) writeJs(`innser-app-${seg}.js`, code);
  let geoBytes = 0;
  for (const [rel, code] of EXTERNAL_GEO_JS) {
    const file = path.join(dir, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, code);
    written.push(file);
    geoBytes += Buffer.byteLength(code);
  }
  if (EXTERNAL_GEO_JS.size) {
    console.log(
      `Wrote ${EXTERNAL_GEO_JS.size} geo scripts (${(geoBytes / 1024).toFixed(1)} KB total)`
    );
  }
  if (EXTERNAL_UI_JS != null) writeJs('innser-ui.js', EXTERNAL_UI_JS);
  for (const [seg, code] of EXTERNAL_UI_EXTRA) writeJs(`innser-ui-${seg}.js`, code);
  if (EXTERNAL_CSS != null) writeJs('innser.css', EXTERNAL_CSS);
  for (const file of written) {
    if (!file.endsWith('.js')) continue;
    const check = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    if (check.status !== 0) {
      throw new Error(`syntax error in ${path.basename(file)}:\n${check.stderr || check.stdout}`);
    }
  }
}

/** Set img alt from data-alt-{lang} for static HTML (crawlers don't run applyLang). */
function bakeLocaleImgAlts(html, langCl) {
  const suf = langCl === 'ua' ? 'uk' : langCl;
  return html.replace(/<img\b[^>]*>/gi, (tag) => {
    const m = tag.match(new RegExp(`\\sdata-alt-${suf}="([^"]*)"`, 'i'));
    if (!m) return tag;
    const alt = m[1];
    let out = tag;
    if (/\salt="/i.test(out)) {
      out = out.replace(/\salt="[^"]*"/i, ` alt="${alt}"`);
    } else {
      out = out.replace(/<img\b/i, `<img alt="${alt}"`);
    }
    if (/\stitle="/i.test(out)) {
      out = out.replace(/\stitle="[^"]*"/i, ` title="${alt}"`);
    } else {
      out = out.replace(/<img\b/i, `<img title="${alt}"`);
    }
    return out;
  });
}

function writeRootRedirect() {
  // Fallback when Edge Middleware is unavailable (e.g. local/static). Vercel uses middleware.js for `/`.
  // Browser detect only here; uk/ua before ru. Locale URLs must never use this page.
  const ogImg = `${SITE}${OG_IMAGE_PATH}`;
  const redirectHtml = `<!DOCTYPE html>
<html lang="pl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${faviconHeadBlock()}
<title>Pomoc Drogowa Warszawa 24h | 506-001-057 | Szybki dojazd 20 min | Tanio | Profesjonalnie | INNSER</title>
<meta name="description" content="INNSER — pomoc drogowa Warszawa 24h. Zadzwoń: 506-001-057">
${hreflangBlock(`${SITE}/`, `${SITE}/`)}
<meta property="og:title" content="Pomoc Drogowa Warszawa 24h | 506-001-057 | Szybki dojazd 20 min | Tanio | Profesjonalnie | INNSER">
<meta property="og:url" content="${SITE}/">
<meta property="og:image" content="${ogImg}">
<meta name="twitter:title" content="Pomoc Drogowa Warszawa 24h | 506-001-057 | Szybki dojazd 20 min | Tanio | Profesjonalnie | INNSER">
<script>
(function(){
  var list=(typeof navigator.languages!=='undefined'&&navigator.languages&&navigator.languages.length)?Array.prototype.slice.call(navigator.languages):[navigator.language||navigator.userLanguage||'pl'];
  var dest='pl';
  var i,L;
  for(i=0;i<list.length;i++){L=String(list[i]||'').toLowerCase();if(L.indexOf('uk')===0||L.indexOf('ua')===0){dest='uk';break;}}
  if(dest==='pl'){for(i=0;i<list.length;i++){L=String(list[i]||'').toLowerCase();if(L.indexOf('ru')===0){dest='ru';break;}if(L.indexOf('pl')===0){dest='pl';break;}if(L.indexOf('en')===0){dest='en';break;}}}
  location.replace('/'+dest+'/');
})();
</script>
</head>
<body>
<p><a href="/pl/">INNSER — Pomoc Drogowa Warszawa</a></p>
</body>
</html>`;
  fs.writeFileSync(path.join(OUT, 'index.html'), redirectHtml, 'utf8');
}


/** Slugi постов из массива BLOGS: `post:'b1'` — добавили строку в innser-v6.html → пересобрали dist. */
function discoverBlogPostSlugs(html) {
  const set = new Set();
  const re = /post:'(b\d+)'/g;
  let m;
  while ((m = re.exec(html)) !== null) set.add(m[1]);
  return [...set].sort((a, b) => parseInt(a.slice(1), 10) - parseInt(b.slice(1), 10));
}

/** Страницы услуг: `id="p-svc7"` — новая услуга в HTML → после `node scripts/build-i18n.mjs` попадёт в sitemap и _redirects. */
function discoverSvcPageIds(html) {
  const set = new Set();
  const re = /id="p-(svc\d+)"/g;
  let m;
  while ((m = re.exec(html)) !== null) set.add(m[1]);
  return [...set].sort(
    (a, b) => parseInt(a.replace(/^svc/, ''), 10) - parseInt(b.replace(/^svc/, ''), 10)
  );
}

/** Один канонический URL со слэшем — Google не видит /ru и /ru/ как две страницы. */

/** Legacy price URLs → locale price URL. Both slash variants, one hop, HTTP 301. */
function appendLegacyPricesRedirects(redirects) {
  for (const seg of ['pl', 'en', 'ru', 'uk']) {
    const dest = `/${seg}/${PRICES_TAILS[seg]}/`;
    redirects.push({ source: `/${seg}/prices`, destination: dest, statusCode: 301 });
    redirects.push({ source: `/${seg}/prices/`, destination: dest, statusCode: 301 });
  }
}

function appendLegacyPricesNetlify(lines) {
  lines.push('# legacy price URLs → locale price URLs');
  for (const seg of ['pl', 'en', 'ru', 'uk']) {
    const dest = `/${seg}/${PRICES_TAILS[seg]}/`;
    lines.push(`/${seg}/prices  ${dest}  301`);
    lines.push(`/${seg}/prices/  ${dest}  301`);
  }
}

/** Removed svc9 ramp photos: old image URLs → current svc9 header photo. */
const REMOVED_SVC9_PHOTO_URLS = [
  '/assets/gallery/svc9-laweta-rampa-parking-podziemny-warszawa-innser.jpg',
  '/assets/gallery/svc9-laweta-rampa-parking-podziemny-warszawa-innser.webp',
  '/assets/gallery/svc9-laweta-rampa-parking-podziemny-nomera-warszawa-innser.jpg',
  '/assets/gallery/svc9-laweta-rampa-parking-podziemny-nomera-warszawa-innser.webp',
  '/assets/gallery/svc9-laweta-wyjazd-z-garazu-podziemnego-warszawa-innser.jpg',
  '/assets/gallery/svc9-laweta-wyjazd-z-garazu-podziemnego-warszawa-innser.webp',
];
const SVC9_HEADER_PHOTO = '/assets/gallery/svc9-laweta-parking-podziemny-dom-warszawa-innser.jpg';

function appendRemovedSvc9PhotoRedirects(redirects) {
  for (const source of REMOVED_SVC9_PHOTO_URLS) {
    redirects.push({ source, destination: SVC9_HEADER_PHOTO, statusCode: 301 });
  }
}

/** Removed service: keep old /svc10 URLs alive → ditch/parking recovery (svc9). */
function appendRetiredSvcRedirects(redirects) {
  for (const seg of ['pl', 'en', 'ru', 'uk']) {
    // Must run before trailing-slash rules; both slash variants go straight to svc9.
    redirects.push({ source: `/${seg}/svc10`, destination: `/${seg}/svc9/`, permanent: true });
    redirects.push({ source: `/${seg}/svc10/`, destination: `/${seg}/svc9/`, permanent: true });
  }
}

/** Retired blog posts → service pages (301). Must run before trailing-slash / SPA rewrites. */
function appendRetiredBlogRedirects(redirects) {
  for (const seg of ['pl', 'en', 'ru', 'uk']) {
    for (const [slug, dest] of Object.entries(RETIRED_BLOG_REDIRECTS)) {
      redirects.push({
        source: `/${seg}/blog/${slug}`,
        destination: `/${seg}/${dest}/`,
        permanent: true,
      });
      redirects.push({
        source: `/${seg}/blog/${slug}/`,
        destination: `/${seg}/${dest}/`,
        permanent: true,
      });
    }
  }
}

/** Old SPA paths /{lang}/blog-post-bN/ → canonical /{lang}/blog/bN/ (all langs). */
function legacyBlogPostSlugs(html) {
  const set = new Set(discoverBlogPostSlugs(html));
  const re = /id="p-blog-post-(b\d+)"/g;
  let m;
  while ((m = re.exec(html)) !== null) set.add(m[1]);
  for (const slug of Object.keys(RETIRED_BLOG_REDIRECTS)) set.add(slug);
  return [...set].sort((a, b) => parseInt(a.slice(1), 10) - parseInt(b.slice(1), 10));
}

function appendLegacyBlogPostPathRedirects(redirects, html) {
  for (const seg of ['pl', 'en', 'ru', 'uk']) {
    for (const slug of legacyBlogPostSlugs(html)) {
      redirects.push({
        source: `/${seg}/blog-post-${slug}`,
        destination: `/${seg}/blog/${slug}/`,
        permanent: true,
      });
      redirects.push({
        source: `/${seg}/blog-post-${slug}/`,
        destination: `/${seg}/blog/${slug}/`,
        permanent: true,
      });
    }
  }
}

function appendRetiredBlogNetlify(lines) {
  lines.push('# retired blog posts → closest service (301)');
  for (const seg of ['pl', 'en', 'ru', 'uk']) {
    for (const [slug, dest] of Object.entries(RETIRED_BLOG_REDIRECTS)) {
      lines.push(`/${seg}/blog/${slug}  /${seg}/${dest}/  301`);
      lines.push(`/${seg}/blog/${slug}/  /${seg}/${dest}/  301`);
    }
  }
}

function appendLegacyBlogPostPathNetlify(lines, html) {
  lines.push('# legacy /blog-post-bN/ → /blog/bN/ (301)');
  for (const seg of ['pl', 'en', 'ru', 'uk']) {
    for (const slug of legacyBlogPostSlugs(html)) {
      lines.push(`/${seg}/blog-post-${slug}  /${seg}/blog/${slug}/  301`);
      lines.push(`/${seg}/blog-post-${slug}/  /${seg}/blog/${slug}/  301`);
    }
  }
}

/** Legacy price folders must not stay published after the URL rename. */
function removeLegacyPricesOrphans() {
  for (const seg of ['pl', 'en', 'ru', 'uk']) {
    const dir = path.join(OUT, seg, 'prices');
    if (fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
      console.log('Removed orphan', path.relative(REPO_ROOT, dir));
    }
  }
}

/** Drop stale retired service folders left from previous builds (OUT is not wiped). */
function removeRetiredSvcOrphans() {
  for (const seg of ['pl', 'en', 'ru', 'uk']) {
    const dir = path.join(OUT, seg, 'svc10');
    if (fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
      console.log('Removed orphan', path.relative(REPO_ROOT, dir));
    }
  }
}

/** Drop retired blog post folders from previous builds so catch-all SPA rewrites cannot 200 them. */
function removeRetiredBlogOrphans() {
  for (const seg of ['pl', 'en', 'ru', 'uk']) {
    for (const slug of Object.keys(RETIRED_BLOG_REDIRECTS)) {
      const dir = path.join(OUT, seg, 'blog', slug);
      if (fs.existsSync(dir)) {
        fs.rmSync(dir, { recursive: true, force: true });
        console.log('Removed orphan', path.relative(REPO_ROOT, dir));
      }
    }
  }
}

function appendTrailingSlashRedirects(redirects, html) {
  const svcIds = discoverSvcPageIds(html);
  const blogSlugs = discoverBlogPostSlugs(html);
  const distSlugs = districtSlugs();
  const rdSlugs = roadSlugs();
  for (const seg of ['pl', 'en', 'ru', 'uk']) {
    redirects.push({ source: `/${seg}`, destination: `/${seg}/`, permanent: true });
    redirects.push({ source: `/${seg}/blog`, destination: `/${seg}/blog/`, permanent: true });
    redirects.push({ source: `/${seg}/gallery`, destination: `/${seg}/gallery/`, permanent: true });
    redirects.push({ source: `/${seg}/dzielnice`, destination: `/${seg}/dzielnice/`, permanent: true });
    redirects.push({ source: `/${seg}/trasy`, destination: `/${seg}/trasy/`, permanent: true });
    redirects.push({
      source: `/${seg}/${PRIVACY_PAGE_TAIL}`,
      destination: `/${seg}/${PRIVACY_PAGE_TAIL}/`,
      permanent: true,
    });
    for (const nav of NAV_PAGE_TAILS) {
      const fileTail = navFileTail(nav, seg);
      redirects.push({ source: `/${seg}/${fileTail}`, destination: `/${seg}/${fileTail}/`, permanent: true });
    }
    for (const svc of svcIds) {
      if (svc === 'svc10') continue;
      redirects.push({ source: `/${seg}/${svc}`, destination: `/${seg}/${svc}/`, permanent: true });
    }
    for (const extra of extraSlugList().filter((row) => row.seg === seg)) {
      redirects.push({ source: `/${seg}/${extra.slug}`, destination: `/${seg}/${extra.slug}/`, permanent: true });
    }
    for (const slug of blogSlugs) {
      redirects.push({
        source: `/${seg}/blog/${slug}`,
        destination: `/${seg}/blog/${slug}/`,
        permanent: true,
      });
    }
    for (const dslug of distSlugs) {
      redirects.push({
        source: `/${seg}/dzielnice/${dslug}`,
        destination: `/${seg}/dzielnice/${dslug}/`,
        permanent: true,
      });
    }
    for (const rslug of rdSlugs) {
      redirects.push({
        source: `/${seg}/trasy/${rslug}`,
        destination: `/${seg}/trasy/${rslug}/`,
        permanent: true,
      });
    }
  }
}

function appendTrailingSlashNetlify(lines, html) {
  const svcIds = discoverSvcPageIds(html);
  const blogSlugs = discoverBlogPostSlugs(html);
  const distSlugs = districtSlugs();
  const rdSlugs = roadSlugs();
  lines.push('# canonical trailing slash — один URL на страницу для Google');
  for (const seg of ['pl', 'en', 'ru', 'uk']) {
    lines.push(`/${seg}  /${seg}/  301`);
    lines.push(`/${seg}/blog  /${seg}/blog/  301`);
    lines.push(`/${seg}/gallery  /${seg}/gallery/  301`);
    lines.push(`/${seg}/dzielnice  /${seg}/dzielnice/  301`);
    lines.push(`/${seg}/trasy  /${seg}/trasy/  301`);
    lines.push(`/${seg}/${PRIVACY_PAGE_TAIL}  /${seg}/${PRIVACY_PAGE_TAIL}/  301`);
    for (const nav of NAV_PAGE_TAILS) {
      const fileTail = navFileTail(nav, seg);
      lines.push(`/${seg}/${fileTail}  /${seg}/${fileTail}/  301`);
    }
    for (const svc of svcIds) {
      if (svc === 'svc10') continue;
      lines.push(`/${seg}/${svc}  /${seg}/${svc}/  301`);
    }
    for (const extra of extraSlugList().filter((row) => row.seg === seg)) {
      lines.push(`/${seg}/${extra.slug}  /${seg}/${extra.slug}/  301`);
    }
    lines.push(`/${seg}/svc10  /${seg}/svc9/  301`);
    lines.push(`/${seg}/svc10/  /${seg}/svc9/  301`);
    for (const slug of blogSlugs) {
      lines.push(`/${seg}/blog/${slug}  /${seg}/blog/${slug}/  301`);
    }
    for (const dslug of distSlugs) {
      lines.push(`/${seg}/dzielnice/${dslug}  /${seg}/dzielnice/${dslug}/  301`);
    }
    for (const rslug of rdSlugs) {
      lines.push(`/${seg}/trasy/${rslug}  /${seg}/trasy/${rslug}/  301`);
    }
  }
}

/** Google sitemap: главные URL, блог, посты и услуги из innser-v6.html × 4 языка; в каждом url — hreflang */
function sitemapPathnames(html) {
  const pathSegs = ['pl', 'en', 'ru', 'uk'];
  const blogSlugs = discoverBlogPostSlugs(html);
  const svcIds = discoverSvcPageIds(html);
  const distSlugs = districtSlugs();
  const rdSlugs = roadSlugs();
  const tails = [
    null,
    'blog',
    'gallery',
    'dzielnice',
    'trasy',
    PRIVACY_PAGE_TAIL,
    ...NAV_PAGE_TAILS,
    ...blogSlugs.map((b) => `blog/${b}`),
    ...svcIds,
    ...distSlugs.map((s) => `dzielnice/${s}`),
    ...rdSlugs.map((s) => `trasy/${s}`),
  ];
  const paths = [];
  for (const tail of tails) {
    for (const seg of pathSegs) {
      if (tail == null) paths.push(`/${seg}/`);
      else paths.push(`/${seg}/${publicRouteTail(tail, seg)}/`);
    }
  }
  for (const route of extraSlugList()) {
    paths.push(`/${route.seg}/${route.slug}/`);
  }
  return paths;
}

function writeSitemapAndRobots(html) {
  const pathnames = sitemapPathnames(html);
  const lastmodStore = updateLastmodStore(OUT, pathnames);
  const lastmodForLoc = (loc) => lastmodForPath(lastmodStore, new URL(loc).pathname);
  const pathSegs = ['pl', 'en', 'ru', 'uk'];
  const blogSlugs = discoverBlogPostSlugs(html);
  const svcIds = discoverSvcPageIds(html);
  const distSlugs = districtSlugs();
  const rdSlugs = roadSlugs();
  /** @type {(string|null)[]} null = корень локали */
  const tails = [
    null,
    'blog',
    'gallery',
    'dzielnice',
    'trasy',
    PRIVACY_PAGE_TAIL,
    ...NAV_PAGE_TAILS,
    ...blogSlugs.map((b) => `blog/${b}`),
    ...svcIds,
    ...distSlugs.map((s) => `dzielnice/${s}`),
    ...rdSlugs.map((s) => `trasy/${s}`),
  ];
  console.log(
    'Sitemap: blog posts',
    blogSlugs.join(', ') || '(none)',
    '| services',
    svcIds.join(', ') || '(none)',
    '| districts',
    distSlugs.length,
    '| roads',
    rdSlugs.length
  );
  if (tails.some((t) => String(t || '').includes('blog-post'))) {
    throw new Error('sitemap must not include blog-post-* paths; use blog/bN/');
  }

  function locFor(seg, tail) {
    if (tail == null) return `${SITE}/${seg}/`;
    return `${SITE}/${seg}/${publicRouteTail(tail, seg)}/`;
  }

  function alternateBlock(tail) {
    const lines = pathSegs.map(
      (h) =>
        `    <xhtml:link rel="alternate" hreflang="${h}" href="${locFor(h, tail)}"/>`
    );
    // Home cluster: x-default → `/`. Deep pages keep Polish as x-default.
    const xDefault = tail == null ? `${SITE}/` : locFor('pl', tail);
    lines.push(
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${xDefault}"/>`
    );
    return lines.join('\n');
  }

  function changefreqFor(tail) {
    if (
      tail == null ||
      tail === 'blog' ||
      tail === 'gallery' ||
      tail === 'dzielnice' ||
      tail === 'trasy' ||
      NAV_PAGE_TAILS.includes(tail) ||
      /^svc\d+$/.test(String(tail || ''))
    )
      return 'weekly';
    return 'monthly';
  }

  function priorityFor(tail) {
    if (tail == null) return '1.0';
    if (tail === 'svc1' || tail === 'svc6') return '0.9';
    if (/^svc\d+$/.test(String(tail || ''))) return '0.85';
    if (
      tail === 'blog' ||
      tail === 'services' ||
      tail === 'contact' ||
      tail === 'prices'
    )
      return '0.85';
    if (tail === 'dzielnice' || tail === 'trasy') return '0.65';
    if (String(tail).startsWith('dzielnice/')) {
      const slug = String(tail).slice('dzielnice/'.length);
      const kind = districtBySlug(slug)?.kind || 'district';
      // Keep districts below home/services to reduce citywide query cannibalization.
      return kind === 'suburb' ? '0.45' : '0.55';
    }
    if (String(tail).startsWith('trasy/')) return '0.55';
    if (tail === 'gallery' || tail === 'about' || tail === 'partners' || tail === PRIVACY_PAGE_TAIL) return '0.82';
    if (String(tail).startsWith('blog/')) return '0.75';
    return '0.8';
  }

  const urlChunks = [];
  for (const tail of tails) {
    const alt = alternateBlock(tail);
    const cf = changefreqFor(tail);
    const pr = priorityFor(tail);
    for (const seg of pathSegs) {
      urlChunks.push(`  <url>
    <loc>${locFor(seg, tail)}</loc>
${alt}
    <lastmod>${lastmodForLoc(locFor(seg, tail))}</lastmod>
    <changefreq>${cf}</changefreq>
    <priority>${pr}</priority>
  </url>`);
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urlChunks.join('\n')}
${sitemapExtraXml(lastmodForLoc)}
</urlset>
`;
  fs.writeFileSync(path.join(OUT, 'sitemap.xml'), xml, 'utf8');

  const robots = `User-agent: *
Allow: /

Sitemap: ${SITE}/sitemap.xml
Sitemap: ${SITE}/sitemap-images.xml
`;
  fs.writeFileSync(path.join(OUT, 'robots.txt'), robots, 'utf8');
}

function writeImageSitemap(raw) {
  const items = collectGalleryItems(raw);
  if (!items.length) {
    console.warn('Image sitemap: no gallery items found in innser-v6.html');
    return;
  }
  const galleryPageUrls = ['pl', 'en', 'ru', 'uk'].map((seg) => `${SITE}/${seg}/gallery/`);
  const langClBySeg = { pl: 'pl', en: 'en', ru: 'ru', uk: 'ua' };
  const svcImages = collectSvcDetailImages(raw);
  const extraPages = [];
  for (const seg of ['pl', 'en', 'ru', 'uk']) {
    const langCl = langClBySeg[seg];
    const bySvc = new Map();
    for (const item of svcImages) {
      const cap =
        (item.capKey && extractTranslationField(raw, langCl, item.capKey)) ||
        item.capFallback;
      const localized = {
        src: item.src,
        alt: item.alt,
        cap: {
          pl: cap,
          en: cap,
          ru: cap,
          ua: cap,
        },
      };
      if (!bySvc.has(item.svcId)) bySvc.set(item.svcId, []);
      bySvc.get(item.svcId).push(localized);
    }
    for (const [svcId, pageItems] of bySvc) {
      extraPages.push({
        url: `${SITE}/${seg}/${svcId}/`,
        langSeg: seg,
        items: pageItems,
      });
    }
  }
  const xml = buildImageSitemapXml(items, SITE, galleryPageUrls, extraPages);
  fs.writeFileSync(path.join(OUT, 'sitemap-images.xml'), xml, 'utf8');
  console.log(
    `Wrote image sitemap (${items.length} gallery images × ${galleryPageUrls.length} pages, ${svcImages.length} service photos)`
  );
}

/**
 * Netlify: явные подстановки index.html для /pl, /en, /ru, /uk (иногда без этого — 404 при смене языка).
 * Файл _redirects должен лежать в корне заливки вместе с index.html.
 * Apex↔www не задаём здесь: в Netlify → Domain management основной домен должен совпадать с SITE
 * (https://www.…), иначе встроенный редирект Netlify и правила ниже дают цикл «слишком много перенаправлений».
 */
function writeNetlifyRedirects(html) {
  const svcIds = discoverSvcPageIds(html);
  const distSlugs = districtSlugs();
  const rdSlugs = roadSlugs();
  const lines = [
    '# INNSER i18n — отдаём index.html внутри каждой языковой папки',
    '# SPA: блог и карточки услуг (история + прямые ссылки); svc* из разметки innser-v6.html',
    '# Мост: старые домены → www.warszawa-laweta.com (тот же :splat); laweta-warszawa.net — отдельный проект MINI COD',
  ];
  for (const host of LEGACY_SITE_HOSTS) {
    lines.push(`https://${host}/favicon.ico  /favicon.ico  200!`);
  }
  for (const host of LEGACY_SITE_HOSTS) {
    lines.push(`https://${host}/*  ${SITE}/:splat  301!`);
  }
  // Brand apex → www (permanent)
  lines.push(`https://${PRIMARY_APEX_HOST}/*  ${SITE}/:splat  301!`);
  lines.push(`https://${PRIMARY_APEX_HOST}/  ${SITE}/  301!`);
  // Netlify has no Edge Middleware — temporary / → /pl/. On Vercel, middleware.js negotiates / only (uk before ru; no cookie/AL → /pl/); locale URLs are never rewritten by Accept-Language.
  lines.push(`/  /pl/  302`);
  // Кореневий /favicon.ico у dist (copyRootFaviconIco); для Netlify — рядки 200! вище.
  // Legacy /ua → canonical /uk/ (hreflang uk). Absolute URL + trailing slash = один 301 (без /ua/→/uk→/uk/).
  // Порядок: сначала /ua/* и /ua/, потом /ua — иначе Netlify может сопоставить /ua/ с правилом /ua и отдать Location: /uk (второй хоп).
  lines.push(`/ua/*  ${SITE}/uk/:splat  301`);
  lines.push(`/ua/  ${SITE}/uk/  301`);
  lines.push(`/ua  ${SITE}/uk/  301`);
  // Старые URL прежнего сайта/шаблона (product-page, book-online…) — не из innser-v6; 301 на корень локали.
  lines.push('# legacy paths (demo store) → locale home');
  for (const seg of ['pl', 'en', 'ru', 'uk']) {
    lines.push(`/${seg}/book-online  ${SITE}/${seg}/  301`);
    lines.push(`/${seg}/book-online/  ${SITE}/${seg}/  301`);
    lines.push(`/${seg}/category/all-products  ${SITE}/${seg}/  301`);
    lines.push(`/${seg}/category/all-products/  ${SITE}/${seg}/  301`);
    lines.push(`/${seg}/product-page/*  ${SITE}/${seg}/  301`);
  }
  lines.push(`# старый мусорный путь из индекса`);
  lines.push(`/uk/blog/evo1  ${SITE}/uk/blog/  301`);
  lines.push(`/uk/blog/evo1/  ${SITE}/uk/blog/  301`);
  // Карта перенесена в About — старые URL /map/ → /about/
  for (const seg of ['pl', 'en', 'ru', 'uk']) {
    lines.push(`/${seg}/map  ${SITE}/${seg}/about/  301`);
    lines.push(`/${seg}/map/  ${SITE}/${seg}/about/  301`);
  }
  appendLegacyBlogPostPathNetlify(lines, html);
  appendRetiredBlogNetlify(lines);
  appendLegacyPricesNetlify(lines);
  appendTrailingSlashNetlify(lines, html);
  lines.push('# SPA: отдельный HTML на каждый URL (каноникал + title для Google)');
  for (const seg of ['pl', 'en', 'ru', 'uk']) {
    lines.push(`/${seg}/  /${seg}/index.html  200`);
    lines.push(`/${seg}/blog/  /${seg}/blog/index.html  200`);
    lines.push(`/${seg}/gallery/  /${seg}/gallery/index.html  200`);
    lines.push(`/${seg}/dzielnice/  /${seg}/dzielnice/index.html  200`);
    lines.push(`/${seg}/trasy/  /${seg}/trasy/index.html  200`);
    for (const nav of NAV_PAGE_TAILS) {
      const fileTail = navFileTail(nav, seg);
      lines.push(`/${seg}/${fileTail}/  /${seg}/${fileTail}/index.html  200`);
    }
    lines.push(`/${seg}/blog/*/  /${seg}/blog/:splat/index.html  200`);
    for (const svc of svcIds) {
      lines.push(`/${seg}/${svc}/  /${seg}/${svc}/index.html  200`);
    }
    for (const extra of extraSlugList().filter((row) => row.seg === seg)) {
      lines.push(`/${seg}/${extra.slug}/  /${seg}/${extra.slug}/index.html  200`);
    }
    for (const dslug of distSlugs) {
      lines.push(`/${seg}/dzielnice/${dslug}/  /${seg}/dzielnice/${dslug}/index.html  200`);
    }
    for (const rslug of rdSlugs) {
      lines.push(`/${seg}/trasy/${rslug}/  /${seg}/trasy/${rslug}/index.html  200`);
    }
  }
  fs.writeFileSync(path.join(OUT, '_redirects'), lines.join('\n') + '\n', 'utf8');
}

/**
 * Vercel (INNSER): те же SPA/i18n подстановки, что в _redirects.
 * Пишем sites/innser/vercel.json — второй проект Vercel: Root Directory = sites/innser.
 */
function writeVercelProjectJson(html) {
  const svcIds = discoverSvcPageIds(html);
  const blogSlugs = discoverBlogPostSlugs(html);
  const distSlugs = districtSlugs();
  const rdSlugs = roadSlugs();
  // Внешний destination: Vercel не подставляет :path* в абсолютный URL — только $1 из группы в source.
  // Google «Смена адреса» проверяет именно 301 с главной; permanent:true в Vercel даёт 308.
  // ВАЖНО (Domains UI): для laweta-pomoc-* НЕ включать «Redirect to www» на том же домене —
  // иначе apex→www даст 308 и только потом сработает 301 на warszawa (2 хопа). Apex и www
  // старого домена должны оба идти одним 301 на www.warszawa-laweta.com (эти правила ниже).
  const legacyFaviconToCanonical = LEGACY_SITE_HOSTS.map((host) => ({
    source: '/favicon.ico',
    has: [{ type: 'host', value: host }],
    destination: `${SITE}/favicon.ico`,
    statusCode: 301,
  }));
  const legacyRedirects = LEGACY_SITE_HOSTS.flatMap((host) => [
    { source: '/', has: [{ type: 'host', value: host }], destination: `${SITE}/`, statusCode: 301 },
    { source: '/(.*)', has: [{ type: 'host', value: host }], destination: `${SITE}/$1`, statusCode: 301 },
  ]);
  // Apex brand host → www with real 301 (Google prefers permanent; Vercel Domains often emits 307).
  const primaryApexRedirects = [
    { source: '/', has: [{ type: 'host', value: PRIMARY_APEX_HOST }], destination: `${SITE}/`, statusCode: 301 },
    { source: '/(.*)', has: [{ type: 'host', value: PRIMARY_APEX_HOST }], destination: `${SITE}/$1`, statusCode: 301 },
  ];
  // Bare / language negotiation is Edge Middleware (sites/innser/middleware.js).
  // Do NOT add vercel.json `/` → `/pl/` here — config redirects run before middleware.
  const redirects = [
    ...primaryApexRedirects,
    ...legacyFaviconToCanonical,
    ...legacyRedirects,
    { source: '/ua/:path*', destination: '/uk/:path*', permanent: true },
    { source: '/ua/', destination: '/uk/', permanent: true },
    { source: '/ua', destination: '/uk/', permanent: true },
  ];
  for (const seg of ['pl', 'en', 'ru', 'uk']) {
    redirects.push(
      { source: `/${seg}/book-online`, destination: `/${seg}/`, permanent: true },
      { source: `/${seg}/book-online/`, destination: `/${seg}/`, permanent: true },
      { source: `/${seg}/category/all-products`, destination: `/${seg}/`, permanent: true },
      { source: `/${seg}/category/all-products/`, destination: `/${seg}/`, permanent: true },
      { source: `/${seg}/product-page/:path*`, destination: `/${seg}/`, permanent: true }
    );
  }
  redirects.push(
    { source: '/uk/blog/evo1', destination: '/uk/blog/', permanent: true },
    { source: '/uk/blog/evo1/', destination: '/uk/blog/', permanent: true }
  );
  for (const seg of ['pl', 'en', 'ru', 'uk']) {
    redirects.push(
      { source: `/${seg}/map`, destination: `/${seg}/about/`, permanent: true },
      { source: `/${seg}/map/`, destination: `/${seg}/about/`, permanent: true }
    );
  }
  // Retired / legacy URLs first so /svc10 and old blog paths never hit SPA/orphan HTML.
  appendRemovedSvc9PhotoRedirects(redirects);
  appendRetiredSvcRedirects(redirects);
  appendLegacyBlogPostPathRedirects(redirects, html);
  appendRetiredBlogRedirects(redirects);
  appendLegacyPricesRedirects(redirects);
  appendTrailingSlashRedirects(redirects, html);
  const rewrites = [];
  for (const seg of ['pl', 'en', 'ru', 'uk']) {
    rewrites.push({ source: `/${seg}/`, destination: `/${seg}/index.html` });
    rewrites.push({ source: `/${seg}/blog/`, destination: `/${seg}/blog/index.html` });
    rewrites.push({ source: `/${seg}/gallery/`, destination: `/${seg}/gallery/index.html` });
    rewrites.push({ source: `/${seg}/dzielnice/`, destination: `/${seg}/dzielnice/index.html` });
    rewrites.push({ source: `/${seg}/trasy/`, destination: `/${seg}/trasy/index.html` });
    for (const nav of NAV_PAGE_TAILS) {
      const fileTail = navFileTail(nav, seg);
      rewrites.push({ source: `/${seg}/${fileTail}/`, destination: `/${seg}/${fileTail}/index.html` });
    }
    for (const slug of blogSlugs) {
      rewrites.push({
        source: `/${seg}/blog/${slug}/`,
        destination: `/${seg}/blog/${slug}/index.html`,
      });
    }
    for (const svc of svcIds) {
      if (svc === 'svc10') continue;
      rewrites.push({ source: `/${seg}/${svc}/`, destination: `/${seg}/${svc}/index.html` });
    }
    for (const extra of extraSlugList().filter((row) => row.seg === seg)) {
      rewrites.push({ source: `/${seg}/${extra.slug}/`, destination: `/${seg}/${extra.slug}/index.html` });
    }
    for (const dslug of distSlugs) {
      rewrites.push({
        source: `/${seg}/dzielnice/${dslug}/`,
        destination: `/${seg}/dzielnice/${dslug}/index.html`,
      });
    }
    for (const rslug of rdSlugs) {
      rewrites.push({
        source: `/${seg}/trasy/${rslug}/`,
        destination: `/${seg}/trasy/${rslug}/index.html`,
      });
    }
  }
  const cfg = {
    $schema: 'https://openapi.vercel.sh/vercel.json',
    framework: null,
    buildCommand: 'npm run build',
    outputDirectory: 'dist',
    redirects,
    rewrites,
    headers: [
      {
        source: '/favicon.ico',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' },
        ],
      },
      {
        source: '/favicon.png',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' },
        ],
      },
      {
        source: '/apple-touch-icon.png',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' },
        ],
      },
      {
        source: '/llms.txt',
        headers: [
          { key: 'Content-Type', value: 'text/plain; charset=utf-8' },
        ],
      },
    ],
  };
  fs.writeFileSync(path.join(INNSER_DIST_ROOT, 'vercel.json'), JSON.stringify(cfg, null, 2) + '\n', 'utf8');
}

/** macOS junk / AppleDouble — cpSync+chmod often ENOENT on these during large gallery copies. */
function shouldSkipCopyName(name) {
  return name === '.DS_Store' || name === '.gitkeep' || name.startsWith('._') || name === 'Thumbs.db';
}

function sleepMs(ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    /* retry backoff for flaky copyFile */
  }
}

/** Robust recursive copy (avoids fs.cpSync chmod races on large assets/gallery). */
function copyTreeRobust(srcRoot, dstRoot) {
  let copied = 0;
  let skipped = 0;
  function walk(srcDir, dstDir) {
    fs.mkdirSync(dstDir, { recursive: true });
    let entries;
    try {
      entries = fs.readdirSync(srcDir, { withFileTypes: true });
    } catch (e) {
      console.warn('copyTree: cannot read', srcDir, e.message);
      return;
    }
    for (const ent of entries) {
      if (shouldSkipCopyName(ent.name)) {
        skipped++;
        continue;
      }
      const s = path.join(srcDir, ent.name);
      const d = path.join(dstDir, ent.name);
      let st;
      try {
        st = fs.lstatSync(s);
      } catch (e) {
        console.warn('copyTree: skip missing', s, e.message);
        skipped++;
        continue;
      }
      if (st.isSymbolicLink()) {
        skipped++;
        continue;
      }
      if (st.isDirectory()) {
        walk(s, d);
        continue;
      }
      if (!st.isFile()) {
        skipped++;
        continue;
      }
      let ok = false;
      for (let attempt = 1; attempt <= 4; attempt++) {
        try {
          fs.copyFileSync(s, d);
          ok = true;
          copied++;
          break;
        } catch (e) {
          if (attempt === 4) {
            console.warn('copyTree: failed', path.relative(REPO_ROOT, s), e.message);
            skipped++;
          } else {
            sleepMs(40 * attempt);
          }
        }
      }
      void ok;
    }
  }
  walk(srcRoot, dstRoot);
  return { copied, skipped };
}

function replaceDirFromSource(src, dstLabel) {
  const dst = path.join(OUT, dstLabel);
  fs.rmSync(dst, { recursive: true, force: true });
  const { copied, skipped } = copyTreeRobust(src, dst);
  console.log(
    'Copied',
    path.relative(REPO_ROOT, src),
    '->',
    path.relative(REPO_ROOT, dst),
    `(${copied} files` + (skipped ? `, skipped ${skipped}` : '') + ')'
  );
}

/** Копирует assets/ в dist/assets — на Netlify заливай только содержимое dist/ (и index.html будет рядом с assets/). */
function copyAssetsIntoDist() {
  if (!fs.existsSync(ASSETS_SRC)) {
    console.warn(
      'Нет папки assets/ рядом с innser-v6.html — картинки галереи не попадут в dist. Добавь assets/gallery/*.png и перезапусти сборку.'
    );
    return;
  }
  replaceDirFromSource(ASSETS_SRC, 'assets');
}

/** Фото для карточек услуг 7–9: skup-samochodow.png, zlomowanie-pojazdow.png, laweta-warszawa-24h.png */
function copyServiceImagesIntoDist() {
  if (!fs.existsSync(IMAGES_SRC)) {
    console.warn(
      'Нет папки images/ — положи рядом с innser-v6.html: images/skup-samochodow.png, zlomowanie-pojazdow.png, laweta-warszawa-24h.png и пересобери.'
    );
    return;
  }
  replaceDirFromSource(IMAGES_SRC, 'images');
}

function copyPublicRootFiles() {
  if (!fs.existsSync(PUBLIC_SRC)) return;
  let n = 0;
  for (const name of fs.readdirSync(PUBLIC_SRC)) {
    if (name.startsWith('.')) continue;
    // Не класти public/favicon.png у dist — він часто старий/інший; кореневий favicon.png пишемо з assets у main().
    if (name === 'favicon.png') continue;
    // Safari тягне /apple-touch-icon.png окремо від <link>; public/ був інший файл → різні іконки в Safari.
    if (name === 'apple-touch-icon.png') continue;
    const src = path.join(PUBLIC_SRC, name);
    if (!fs.statSync(src).isFile()) continue;
    fs.copyFileSync(src, path.join(OUT, name));
    console.log('Copied', path.relative(REPO_ROOT, src), '->', path.join(path.relative(REPO_ROOT, OUT), name));
    n++;
  }
}

/** Кореневий /favicon.ico з того ж PNG (квадрат 256 через sharp → png-to-ico). Fallback: assets/favicon-root.ico. */
async function generateRootFavicons() {
  const outRoot = path.join(OUT, 'favicon.ico');
  const pngPath = path.join(OUT, 'assets', FAVICON_ASSET_NAME);
  const sqPath = path.join(OUT, '.favicon-256-square.png');
  const bundledIco = path.join(OUT, 'assets', 'favicon-root.ico');
  if (!fs.existsSync(pngPath)) {
    console.warn('dist/assets/favicon.png missing; skip favicon.ico');
    return;
  }
  try {
    const requireInnser = createRequire(INNSER_PKG_JSON);
    const sharp = requireInnser('sharp');
    const pngToIco = requireInnser('png-to-ico');
    await sharp(pngPath)
      .resize(256, 256, { fit: 'contain', background: FAVICON_RESIZE_BG })
      .png()
      .toFile(sqPath);
    const icoBuf = await pngToIco(sqPath);
    fs.writeFileSync(outRoot, icoBuf);
    fs.rmSync(sqPath, { force: true });
    console.log('Wrote', path.relative(REPO_ROOT, outRoot), '(sharp + png-to-ico)');
  } catch (e) {
    console.warn('favicon.ico generation failed:', e.message);
    if (fs.existsSync(bundledIco)) {
      fs.copyFileSync(bundledIco, outRoot);
      console.log('Fallback:', path.relative(REPO_ROOT, bundledIco), '→ favicon.ico');
    }
  }
}

/** 32×32 для rel=icon sizes=32x32 — краще для смуги вкладок Safari/Chrome. */
async function writeFaviconTabPng(pngBuffer) {
  const name = FAVICON_TAB_ASSET_NAME;
  if (!name) return;
  const outPath = path.join(OUT, 'assets', name);
  try {
    const requireInnser = createRequire(INNSER_PKG_JSON);
    const sharp = requireInnser('sharp');
    await sharp(pngBuffer)
      .resize(32, 32, { fit: 'contain', background: FAVICON_RESIZE_BG })
      .png()
      .toFile(outPath);
    console.log('Wrote', path.relative(REPO_ROOT, outPath), '(32×32 tab)');
  } catch (e) {
    console.warn('favicon-tab 32×32 (sharp) failed:', e.message);
    fs.writeFileSync(outPath, pngBuffer);
    console.log('Wrote', path.relative(REPO_ROOT, outPath), '(fallback: raw favicon)');
  }
}

/** 192×192 для Android / PWA-style icon hints (Bing/Chrome). */
async function writeFavicon192Png(pngBuffer) {
  const outPath = path.join(OUT, 'assets', 'favicon-192.png');
  try {
    const requireInnser = createRequire(INNSER_PKG_JSON);
    const sharp = requireInnser('sharp');
    await sharp(pngBuffer)
      .resize(192, 192, { fit: 'contain', background: FAVICON_RESIZE_BG })
      .png()
      .toFile(outPath);
    console.log('Wrote', path.relative(REPO_ROOT, outPath), '(192×192)');
  } catch (e) {
    console.warn('favicon-192.png (sharp) failed:', e.message);
    fs.writeFileSync(outPath, pngBuffer);
  }
}

/** 180×180 з того ж PNG, що й favicon — щоб Safari (який часто бере /apple-touch-icon.png) не показував іншу картинку. */
async function writeAppleTouchIconPng(pngBuffer) {
  const outPath = path.join(OUT, 'apple-touch-icon.png');
  try {
    const requireInnser = createRequire(INNSER_PKG_JSON);
    const sharp = requireInnser('sharp');
    await sharp(pngBuffer)
      .resize(180, 180, { fit: 'contain', background: FAVICON_RESIZE_BG })
      .png()
      .toFile(outPath);
    console.log('Wrote', path.relative(REPO_ROOT, outPath), '(180×180 from favicon)');
  } catch (e) {
    console.warn('apple-touch-icon.png (sharp) failed:', e.message);
    fs.writeFileSync(outPath, pngBuffer);
    console.log('Wrote', path.relative(REPO_ROOT, outPath), '(fallback: raw favicon bytes)');
  }
}

function escapeHtmlAttr(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;');
}

function injectExtraDiscoveryLinks() {
  const jobs = [
    ['services', 'services'],
    ['svc1', 'svc1'],
    ['svc6', 'svc6'],
  ];
  for (const seg of ['pl', 'en', 'ru', 'uk']) {
    for (const [tail, kind] of jobs) {
      const file = path.join(OUT, seg, tail, 'index.html');
      if (!fs.existsSync(file)) continue;
      const html = fs.readFileSync(file, 'utf8');
      fs.writeFileSync(file, injectDiscoveryLinks(html, seg, kind), 'utf8');
    }
  }
  const plJobs = [
    ['svc5', 'svc5'],
    ['svc3', 'svc3'],
    [path.join('dzielnice', 'wola'), 'wola'],
    [path.join('dzielnice', 'mokotow'), 'mokotow'],
    [path.join('dzielnice', 'piastow'), 'piastow'],
  ];
  for (const [tail, kind] of plJobs) {
    const file = path.join(OUT, 'pl', tail, 'index.html');
    if (!fs.existsSync(file)) {
      console.warn('Missing page for extra link inject:', file);
      continue;
    }
    const html = fs.readFileSync(file, 'utf8');
    const next = injectDiscoveryLinks(html, 'pl', kind);
    if (next === html) console.warn('Extra link inject made no change:', kind);
    fs.writeFileSync(file, next, 'utf8');
  }
}

function writeExtraLandingPages(raw) {
  let n = 0;
  for (const key of Object.keys(LOCALES)) {
    const L = LOCALES[key];
    const seg = L.pathSeg;
    const baseHtml = fs.readFileSync(path.join(OUT, seg, 'index.html'), 'utf8');
    for (const route of extraRoutesForSeg(seg)) {
      const rendered = renderExtraPage(route, seg);
      let html = baseHtml;
      html = html.replace(
        /<!--innser-seo-links-->[\s\S]*?<!--\/innser-seo-links-->/,
        `<!--innser-seo-links-->\n${extraSeoLinks(route, seg)}\n<!--/innser-seo-links-->`
      );
      const pageUrl = `${SITE}/${seg}/${route.slug}/`;
      html = html.replace(
        /<meta property="og:url" id="innser-og-url" content="[^"]*">/,
        `<meta property="og:url" id="innser-og-url" content="${pageUrl}">`
      );
      const title = escHtmlAttr(rendered.copy.title);
      const desc = escHtmlAttr(rendered.copy.desc);
      html = html.replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`);
      html = html.replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${title}">`);
      html = html.replace(/<meta name="twitter:title" content="[^"]*">/, `<meta name="twitter:title" content="${title}">`);
      html = html.replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${desc}">`);
      html = html.replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${desc}">`);
      html = html.replace(/<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="${desc}">`);
      html = stripFaqJsonLd(html);
      html = stripHowToJsonLd(html);
      html = stripArticleJsonLd(html);
      html = stripServiceJsonLdOnDeepRoute(html, route.id);
      html = html.replace('</head>', `${extraJsonLd(route, seg, rendered.copy)}\n</head>`);
      if (!html.includes('id="p-home"') && !html.includes(`id="p-${route.id}"`)) {
        throw new Error('extra page shell missing home marker for ' + route.slug);
      }
      if (!html.includes('id="google-reviews-global"')) {
        throw new Error('reviews marker missing for extra page ' + route.slug);
      }
      html = html.replace(
        '<section class="sec" id="google-reviews-global"',
        `${rendered.html}\n<section class="sec" id="google-reviews-global"`
      );
      html = pruneInactivePages(html, route.id);
      html = patchHtmlLinkHrefs(html, seg);
      html = patchLangSwitcher(html, seg, route.slug);
      html = patchLocaleHomeUrls(html, seg);
      html = stripGeoScripts(html, seg);
      const dir = path.join(OUT, seg, route.slug);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'index.html'), html, 'utf8');
      n++;
    }
  }
  console.log(`Wrote ${n} extra landing pages`);
}

async function main() {
  if (!fs.existsSync(SRC)) {
    console.error('Missing source:', SRC);
    process.exit(1);
  }
  let raw = fs.readFileSync(SRC, 'utf8');
  const mapsKey = (process.env.GOOGLE_MAPS_API_KEY || '').trim();
  raw = raw.replace(/__GOOGLE_MAPS_API_KEY__/g, escapeHtmlAttr(mapsKey));
  if (!mapsKey) {
    console.warn('GOOGLE_MAPS_API_KEY not set — svc1 tow calculator uses manual km input only.');
  }
  if (!raw.includes(AUTO_DETECT_SNIPPET)) {
    console.error('Source HTML: auto-detect block not found (file changed?)');
    process.exit(1);
  }

  const faviconSrc = resolveFaviconSource();
  if (!faviconSrc) {
    console.error('Немає джерела favicon: додай assets/favicon-emergency-triangle.svg або assets/favicon.png');
    process.exit(1);
  }
  const faviconBuf = await loadFaviconRasterBuffer(faviconSrc);
  FAVICON_ASSET_NAME =
    'favicon-' + crypto.createHash('sha256').update(faviconBuf).digest('hex').slice(0, 10) + '.png';
  FAVICON_TAB_ASSET_NAME =
    'favicon-tab-' + crypto.createHash('sha256').update(faviconBuf).update(':32').digest('hex').slice(0, 10) + '.png';

  fs.mkdirSync(OUT, { recursive: true });

  const galleryItems = collectGalleryItems(raw);

  for (const key of Object.keys(LOCALES)) {
    const L = LOCALES[key];
    const dir = path.join(OUT, L.pathSeg);
    fs.mkdirSync(dir, { recursive: true });
    let html = buildLocaleHtml(raw, key);
    if (galleryItems.length) {
      html = injectGalleryStaticHtml(html, galleryItems, L.pathSeg);
    }
    fs.writeFileSync(path.join(dir, 'index.html'), html, 'utf8');
    console.log('Wrote', path.relative(REPO_ROOT, path.join(dir, 'index.html')));
  }

  writeDeepRouteHtmlCopies(raw);
  injectExtraDiscoveryLinks();
  writeExtraLandingPages(raw);
  removeLegacyPricesOrphans();
  removeRetiredSvcOrphans();
  removeRetiredBlogOrphans();

  // Prune locale homes AFTER deep copies (deep routes need the full SPA base).
  for (const key of Object.keys(LOCALES)) {
    const L = LOCALES[key];
    const homePath = path.join(OUT, L.pathSeg, 'index.html');
    let html = fs.readFileSync(homePath, 'utf8');
    html = pruneInactivePages(html, 'home');
    html = stripArticleJsonLd(html);
    fs.writeFileSync(homePath, html, 'utf8');
  }

  writeRootRedirect();
  console.log('Wrote', path.relative(REPO_ROOT, path.join(OUT, 'index.html')));

  writeSitemapAndRobots(raw);
  writeImageSitemap(raw);
  console.log('Wrote', path.relative(REPO_ROOT, path.join(OUT, 'sitemap.xml')));
  console.log('Wrote', path.relative(REPO_ROOT, path.join(OUT, 'sitemap-images.xml')));
  console.log('Wrote', path.relative(REPO_ROOT, path.join(OUT, 'robots.txt')));

  writeNetlifyRedirects(raw);
  console.log('Wrote', path.relative(REPO_ROOT, path.join(OUT, '_redirects')));

  writeVercelProjectJson(raw);
  console.log('Wrote', path.relative(REPO_ROOT, path.join(INNSER_DIST_ROOT, 'vercel.json')));

  copyAssetsIntoDist();
  flushExternalScripts();
  copyServiceImagesIntoDist();
  copyPublicRootFiles();
  fs.writeFileSync(path.join(OUT, 'assets', FAVICON_ASSET_NAME), faviconBuf);
  fs.writeFileSync(path.join(OUT, 'assets', 'favicon.png'), faviconBuf);
  fs.writeFileSync(path.join(OUT, 'favicon.png'), faviconBuf);
  console.log('Wrote', path.relative(REPO_ROOT, path.join(OUT, 'favicon.png')), '(same bytes as assets favicon)');
  await writeFaviconTabPng(faviconBuf);
  await writeFavicon192Png(faviconBuf);
  await generateRootFavicons();
  await writeAppleTouchIconPng(faviconBuf);

  console.log(
    '\nNetlify: перетащи на Deploy ОДНУ папку — ВСЁ СОДЕРЖИМОЕ папки dist/ (index.html, pl, en, ru, uk, assets, images, robots.txt, sitemap.xml, _redirects, файлы из public/).'
  );
  console.log('Не оборачивай в лишнюю папку: в корне заливки должен лежать index.html.');
  console.log(
    'Vercel (INNSER): отдельный проект, Root Directory = sites/innser, build: npm run build, output: dist; vercel.json лежит в sites/innser/.'
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

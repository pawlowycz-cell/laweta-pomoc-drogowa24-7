/**
 * Honest sitemap lastmod: hash page content, keep the previous date when the hash is unchanged.
 * Initial dates come from the last first-parent commit that changed that page's source content.
 */
import crypto from 'crypto';
import { spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.join(__dirname, '..');
const STORE_PATH = path.join(__dirname, 'lastmod.json');

const PRICES_TAILS = {
  pl: 'pomoc-drogowa-warszawa-cena',
  en: 'tow-truck-warsaw-price',
  ru: 'evakuator-varshava-cena',
  uk: 'evakuator-varshava-cina',
};

const SOURCE_FILES = [
  'innser-v6.html',
  'scripts/districts-data.mjs',
  'scripts/districts-content.mjs',
  'scripts/roads-data.mjs',
  'scripts/roads-content.mjs',
  'scripts/extra-landing-pages.mjs',
  'scripts/home-lead-link.mjs',
  'scripts/svc-seo.mjs',
  'scripts/build-i18n.mjs',
];

export function warsawToday() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Warsaw',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function git(args, opts = {}) {
  const res = spawnSync('git', args, {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
    env: { ...process.env, TZ: 'Europe/Warsaw' },
    ...opts,
  });
  if (res.status !== 0) return null;
  return res.stdout;
}

function sha256(text) {
  return crypto.createHash('sha256').update(text).digest('hex');
}

function stripVolatile(html) {
  return String(html || '')
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/\?v=[^"'&\s]*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Content fingerprint of a built page: title, description, main block. */
export function fingerprintBuiltHtml(html) {
  const title = (html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '';
  const desc =
    (html.match(/<meta\s+name="description"\s+content="([^"]*)"/i) || [])[1] || '';
  const main = (html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i) || [])[1] || html;
  return sha256([stripVolatile(title), stripVolatile(desc), stripVolatile(main)].join('\n'));
}

export function distFileForPath(outDir, pathname) {
  const clean = pathname.endsWith('/') ? `${pathname}index.html` : pathname;
  return path.join(outDir, clean.replace(/^\//, ''));
}

function langCl(seg) {
  return seg === 'uk' ? 'ua' : seg;
}

function extractLangObject(html, cl) {
  const start = html.indexOf(`${cl}:{`);
  if (start < 0) return '';
  let i = start + cl.length + 2;
  let depth = 1;
  while (i < html.length && depth > 0) {
    const ch = html[i];
    if (ch === '{') depth++;
    else if (ch === '}') depth--;
    i++;
  }
  return html.slice(start, i);
}

function keysFromBlock(block) {
  const keys = new Set();
  for (const m of block.matchAll(/\bdata-t(?:-aria)?="([^"]+)"/g)) keys.add(m[1]);
  return [...keys];
}

function translationValues(langObj, keys) {
  const out = [];
  for (const key of keys) {
    const needle = `${key}:"`;
    const i = langObj.indexOf(needle);
    if (i < 0) continue;
    let j = i + needle.length;
    let val = '';
    while (j < langObj.length) {
      if (langObj[j] === '\\') {
        val += langObj[j] + (langObj[j + 1] || '');
        j += 2;
        continue;
      }
      if (langObj[j] === '"') break;
      val += langObj[j];
      j++;
    }
    out.push(`${key}=${val}`);
  }
  return out.join('\n');
}

function pageBlock(html, pageId) {
  const marker = `id="${pageId}"`;
  const start = html.indexOf(marker);
  if (start < 0) return '';
  const next = html.indexOf('<div class="page"', start + marker.length);
  return html.slice(start, next < 0 ? start + 80000 : next);
}

function readAt(commit, file) {
  return git(['show', `${commit}:${file}`]);
}

function sourceFingerprint(commit, pathname, cache) {
  const parts = pathname.replace(/\/+$/, '').split('/').filter(Boolean);
  const seg = parts[0];
  const tail = parts.slice(1).join('/');
  const cl = langCl(seg);
  const html = cache.html ?? (cache.html = readAt(commit, 'innser-v6.html') || '');
  if (!html) return null;

  const priceTail = Object.values(PRICES_TAILS).includes(tail);
  let pageId = 'p-home';
  let prefix = '';
  if (!tail) pageId = 'p-home';
  else if (/^svc\d+$/.test(tail)) {
    pageId = `p-${tail}`;
    prefix = `${tail}_`;
  } else if (tail === 'contact') pageId = 'p-contact';
  else if (tail === 'about') pageId = 'p-about';
  else if (tail === 'services') pageId = 'p-services';
  else if (tail === 'partners') pageId = 'p-partners';
  else if (tail === 'gallery') pageId = 'p-gallery';
  else if (tail === 'blog') pageId = 'p-blog';
  else if (tail.startsWith('blog/')) pageId = `p-blog-post-${tail.slice(5)}`;
  else if (tail === 'polityka-prywatnosci') pageId = 'p-privacy';
  else if (priceTail || tail === 'prices') pageId = 'p-prices';
  else if (tail === 'dzielnice' || tail.startsWith('dzielnice/') || tail === 'trasy' || tail.startsWith('trasy/')) {
    pageId = '';
  } else {
    pageId = '';
  }

  if (tail.startsWith('dzielnice/') || tail === 'dzielnice') {
    const slug = tail.startsWith('dzielnice/') ? tail.slice('dzielnice/'.length) : '';
    const data = cache.distData ?? (cache.distData = readAt(commit, 'scripts/districts-data.mjs') || '');
    const content = cache.distContent ?? (cache.distContent = readAt(commit, 'scripts/districts-content.mjs') || '');
    const lead = cache.lead ?? (cache.lead = readAt(commit, 'scripts/home-lead-link.mjs') || '');
    if (!data && !content) return null;
    const blob = slug ? sliceAround(data + '\n' + content, slug) : data + '\n' + content;
    return sha256(`${cl}\n${blob}\n${lead}`);
  }
  if (tail.startsWith('trasy/') || tail === 'trasy') {
    const slug = tail.startsWith('trasy/') ? tail.slice('trasy/'.length) : '';
    const data = cache.roadData ?? (cache.roadData = readAt(commit, 'scripts/roads-data.mjs') || '');
    const content = cache.roadContent ?? (cache.roadContent = readAt(commit, 'scripts/roads-content.mjs') || '');
    const lead = cache.lead ?? (cache.lead = readAt(commit, 'scripts/home-lead-link.mjs') || '');
    if (!data && !content) return null;
    const blob = slug ? sliceAround(data + '\n' + content, slug) : data + '\n' + content;
    return sha256(`${cl}\n${blob}\n${lead}`);
  }
  if (!pageId) {
    const extra = cache.extra ?? (cache.extra = readAt(commit, 'scripts/extra-landing-pages.mjs') || '');
    if (!extra) return null;
    return sha256(`${pathname}\n${sliceAround(extra, tail.split('/').pop())}`);
  }

  const block = pageBlock(html, pageId);
  if (!block && pageId !== 'p-home') return null;
  const langObj = extractLangObject(html, cl);
  const keys = keysFromBlock(block);
  if (prefix) {
    for (const m of langObj.matchAll(new RegExp(`\\b(${prefix}[a-z0-9_]+):"`, 'g'))) keys.push(m[1]);
  }
  if (pageId === 'p-home') {
    for (const key of ['home_seo_title', 'home_seo_desc', 'seo_title', 'seo_desc']) keys.push(key);
  }
  if (pageId === 'p-contact') {
    for (const key of ['contact_seo_title', 'cnt_seo_desc', 'cnt_desc', 'cnt_title']) keys.push(key);
  }
  if (pageId === 'p-prices') {
    for (const m of langObj.matchAll(/\b((?:prices|price)_[a-z0-9_]+):"/g)) keys.push(m[1]);
  }
  return sha256(`${pathname}\n${stripVolatile(block)}\n${translationValues(langObj, [...new Set(keys)])}`);
}

function sliceAround(text, needle) {
  if (!needle) return text;
  const i = text.indexOf(needle);
  if (i < 0) return '';
  return text.slice(Math.max(0, i - 400), Math.min(text.length, i + 6000));
}

function firstParentCommits() {
  const out = git(['log', '--first-parent', '--reverse', '--format=%H']);
  if (!out) return [];
  return out.split('\n').map((s) => s.trim()).filter(Boolean);
}

function commitDate(commit) {
  const out = git(['show', '-s', '--format=%cd', '--date=format:%Y-%m-%d', commit]);
  return out ? out.trim() : null;
}

function commitTouchesContent(commit) {
  const out = git(['diff-tree', '--no-commit-id', '--name-only', '-r', commit]);
  if (!out) return false;
  const names = out.split('\n');
  return names.some((name) => SOURCE_FILES.includes(name));
}

/** Last first-parent commit date whose source fingerprint changed, for every path. One history walk. */
export function initialLastmodsFromGit(pathnames) {
  const commits = firstParentCommits();
  const prev = new Map();
  const dates = new Map();
  for (const commit of commits) {
    if (!commitTouchesContent(commit)) continue;
    const cache = {};
    const date = commitDate(commit);
    for (const pathname of pathnames) {
      const fp = sourceFingerprint(commit, pathname, cache);
      if (!fp) continue;
      if (!prev.has(pathname) || prev.get(pathname) !== fp) {
        dates.set(pathname, date);
        prev.set(pathname, fp);
      }
    }
  }
  return dates;
}

export function loadLastmodStore() {
  if (!fs.existsSync(STORE_PATH)) return {};
  try {
    return JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
  } catch {
    return {};
  }
}

export function saveLastmodStore(store) {
  const ordered = {};
  for (const key of Object.keys(store).sort()) ordered[key] = store[key];
  fs.writeFileSync(STORE_PATH, JSON.stringify(ordered, null, 2) + '\n', 'utf8');
}

/**
 * Update lastmod.json from built HTML files.
 * @param {string} outDir
 * @param {string[]} pathnames URL paths like /pl/svc1/
 */
export function updateLastmodStore(outDir, pathnames) {
  const store = loadLastmodStore();
  const today = warsawToday();
  const missing = pathnames.filter((pathname) => !store[pathname]);
  const gitDates = missing.length ? initialLastmodsFromGit(missing) : new Map();
  for (const pathname of pathnames) {
    const file = distFileForPath(outDir, pathname);
    if (!fs.existsSync(file)) {
      throw new Error(`lastmod: missing built page ${pathname}`);
    }
    const hash = fingerprintBuiltHtml(fs.readFileSync(file, 'utf8'));
    const prev = store[pathname];
    if (!prev) {
      store[pathname] = { hash, lastmod: gitDates.get(pathname) || today };
      continue;
    }
    if (prev.hash !== hash) {
      store[pathname] = { hash, lastmod: today };
    }
  }
  for (const key of Object.keys(store)) {
    if (!pathnames.includes(key)) delete store[key];
  }
  saveLastmodStore(store);
  return store;
}

export function lastmodForPath(store, pathname) {
  return store[pathname]?.lastmod || warsawToday();
}

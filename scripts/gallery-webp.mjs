/**
 * Gallery WebP variants for mobile. Original JPG/PNG files stay in place
 * because their URLs are indexed and listed in sitemap-images.xml.
 */
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.join(__dirname, '..');
const GALLERY = path.join(REPO_ROOT, 'assets', 'gallery');
const INNSER_PKG = path.join(REPO_ROOT, 'sites', 'innser', 'package.json');
const WIDTHS = [480, 960];
const QUALITY = 75;

function loadSharp() {
  const requireInnser = createRequire(INNSER_PKG);
  return requireInnser('sharp');
}

export async function generateGalleryWebp() {
  if (!fs.existsSync(GALLERY)) return { made: 0, skipped: 0 };
  const sharp = loadSharp();
  const sources = fs.readdirSync(GALLERY).filter((name) => /\.(jpe?g|png)$/i.test(name));
  let made = 0;
  let skipped = 0;
  for (const name of sources) {
    const src = path.join(GALLERY, name);
    const base = name.replace(/\.(jpe?g|png)$/i, '');
    const srcMtime = fs.statSync(src).mtimeMs;
    for (const width of WIDTHS) {
      const dest = path.join(GALLERY, `${base}-${width}.webp`);
      if (fs.existsSync(dest) && fs.statSync(dest).mtimeMs >= srcMtime) {
        skipped++;
        continue;
      }
      await sharp(src)
        .rotate()
        .resize({ width, withoutEnlargement: true })
        .webp({ quality: QUALITY })
        .toFile(dest);
      made++;
    }
  }
  console.log(`Gallery WebP: wrote ${made}, already current ${skipped}`);
  return { made, skipped };
}

function alreadyWrapped(html, index) {
  const open = html.lastIndexOf('<picture>', index);
  const close = html.lastIndexOf('</picture>', index);
  return open > close;
}

function wrapGalleryImages(html) {
  return html.replace(/<img\b[^>]*>/gi, (tag, index) => {
    const src = (tag.match(/\ssrc="(\/assets\/gallery\/[^"]+\.(?:jpe?g|png))"/i) || [])[1];
    if (!src || alreadyWrapped(html, index)) return tag;
    const base = src.replace(/\.(?:jpe?g|png)$/i, '');
    return (
      `<picture><source type="image/webp" srcset="${base}-480.webp 480w, ${base}-960.webp 960w" sizes="(max-width:960px) 100vw, 660px">` +
      tag +
      `</picture>`
    );
  });
}

function tuneImgTag(tag) {
  if (/\ssrc="data:/i.test(tag) || /\sid="lightbox-img"/i.test(tag)) return tag;
  let out = tag;
  const eager = /\sloading="eager"/i.test(out) || /\sfetchpriority="high"/i.test(out);
  if (!/\sdecoding=/i.test(out)) out = out.replace(/<img\b/i, '<img decoding="async"');
  if (!eager && !/\sloading=/i.test(out)) out = out.replace(/<img\b/i, '<img loading="lazy"');
  if (eager && !/\sfetchpriority=/i.test(out)) out = out.replace(/<img\b/i, '<img fetchpriority="high"');
  return out;
}

async function fillMissingDimensions(html, sharp) {
  const tags = html.match(/<img\b[^>]*>/gi) || [];
  let out = html;
  for (const tag of tags) {
    if (/\swidth=/i.test(tag) && /\sheight=/i.test(tag)) continue;
    const src = (tag.match(/\ssrc="([^"]+)"/i) || [])[1];
    if (!src || !src.startsWith('/')) continue;
    const file = path.join(REPO_ROOT, 'sites', 'innser', 'dist', src.replace(/^\//, ''));
    const fallback = path.join(REPO_ROOT, src.replace(/^\//, ''));
    const target = fs.existsSync(file) ? file : fallback;
    if (!fs.existsSync(target)) continue;
    const meta = await sharp(target).metadata();
    if (!meta.width || !meta.height) continue;
    let next = tag;
    if (!/\swidth=/i.test(next)) next = next.replace(/<img\b/i, `<img width="${meta.width}"`);
    if (!/\sheight=/i.test(next)) next = next.replace(/<img\b/i, `<img height="${meta.height}"`);
    out = out.replace(tag, next);
  }
  return out;
}

export async function optimizeDistHtml(distDir) {
  const sharp = loadSharp();
  const files = [];
  const walk = (dir) => {
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name);
      if (fs.statSync(full).isDirectory()) walk(full);
      else if (name.endsWith('.html')) files.push(full);
    }
  };
  walk(distDir);
  for (const file of files) {
    let html = fs.readFileSync(file, 'utf8');
    html = wrapGalleryImages(html);
    html = html.replace(/<img\b[^>]*>/gi, (tag) => tuneImgTag(tag));
    html = await fillMissingDimensions(html, sharp);
    fs.writeFileSync(file, html);
  }
  console.log(`Optimized images in ${files.length} HTML files`);
}

const isDirect = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirect) {
  await generateGalleryWebp();
}

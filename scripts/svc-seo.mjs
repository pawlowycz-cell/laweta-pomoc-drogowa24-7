/**
 * Crawlable service cards + per-page Service/FAQ JSON-LD for INNSER build.
 */

import { SAME_AS } from './same-as.mjs';

const SITE = 'https://www.warszawa-laweta.com';

function stripHtmlForSeo(s) {
  if (!s) return '';
  return String(s)
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\s+([?!,.;:…])/g, '$1')
    .trim();
}

function decodeJsTranslation(s) {
  if (!s) return '';
  return String(s)
    .replace(/\\n/g, '\n')
    .replace(/\\"/g, '"')
    .replace(/\\\\/g, '\\');
}

/** Card photo alts for svc1 — titles stay unchanged; alt is independent of svc1_t. */
const SVC1_CARD_ALT = {
  ru: 'Эвакуатор в Варшаве 24/7 Warszawa INNSER',
  ua: 'Евакуатор у Варшаві 24/7 Warszawa INNSER',
  pl: 'Pomoc drogowa Warszawa 24h INNSER',
  en: 'Tow truck Warsaw 24/7 INNSER',
};

/** Mirrors SVCS + getSvcPhoto defaults in innser-v6.html */
export const SVC_DEFS = [
  { id: 'svc1', icon: '🚨', img: '/assets/gallery/svc1-laweta-noca-skoda-warszawa-innser.jpg' },
  { id: 'svc2', icon: '🔌', img: '/assets/gallery/svc2-odpalanie-na-kable-warszawa-innser.jpg' },
  { id: 'svc3', icon: '🔋', img: '/assets/gallery/svc3-odpalanie-z-boostera-warszawa-innser.jpg' },
  { id: 'svc4', icon: '🛞', img: '/assets/gallery/svc4-wymiana-kola-warszawa-innser.jpg' },
  { id: 'svc5', icon: '🔑', img: '/assets/gallery/svc5-awaryjne-otwieranie-auta-warszawa-innser.jpg' },
  { id: 'svc6', icon: '🚛', img: '/assets/gallery/svc6-laweta-noca-policja-suv-warszawa-innser.jpg' },
  { id: 'svc7', icon: '💵', img: '/assets/gallery/svc7-skup-aut-laweta-noca-warszawa-innser.jpg' },
  { id: 'svc8', icon: '♻️', img: '/assets/gallery/svc8-skup-auta-na-czesci-laweta-warszawa-innser.jpg' },
  { id: 'svc9', icon: '🅿️', img: '/assets/gallery/svc9-jaguar-dolly-parking-podziemny-warszawa-innser.jpg' },
];

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/"/g, '&quot;');
}

function plain(s) {
  return stripHtmlForSeo(decodeJsTranslation(s || ''));
}

/**
 * @param {(langCl: string, field: string) => string|null} extractField
 */
function galleryPicture(src, alt) {
  const img = `<img src="${esc(src)}" alt="${esc(alt)}" width="360" height="220" loading="lazy" decoding="async">`;
  if (!/\.jpe?g$/i.test(src)) return img;
  const base = src.replace(/\.jpe?g$/i, '');
  return (
    `<picture><source type="image/webp" srcset="${esc(base)}-480.webp 480w, ${esc(base)}-960.webp 960w" sizes="(max-width:960px) 100vw, 660px">` +
    img +
    `</picture>`
  );
}

export function buildStaticSvcCardsHtml(extractField, langCl, pathSeg, from) {
  const cta = plain(extractField(langCl, 'cta_btn')) || '506-001-057';
  return SVC_DEFS.map((s) => {
    const title = plain(extractField(langCl, `${s.id}_t`)) || s.id;
    const href = `/${pathSeg}/${s.id}/`;
    const alt =
      s.id === 'svc1'
        ? SVC1_CARD_ALT[langCl] || SVC1_CARD_ALT.pl
        : `${title} Warszawa INNSER`;
    const imgHTML = s.img
      ? `<div class="svcc-img">${galleryPicture(s.img, alt)}</div>`
      : `<div class="svcc-img svcc-img-icon">${s.icon}</div>`;
    const phone = `<a href="tel:+48506001057" class="svcc-phone" onclick="event.stopPropagation()">📞 <span data-t="cta_btn">${esc(cta)}</span></a>`;
    const idAttr = from === 'home' ? ` id="${s.id}"` : '';
    return (
      `<article class="svcc rv svc-clickable"${idAttr} data-page="${s.id}" data-svc-from="${esc(from)}">` +
      imgHTML +
      `<div class="svcc-body"><h3><a href="${href}" data-t="${s.id}_t">${esc(title)}</a></h3>` +
      `${phone}</div></article>`
    );
  }).join('');
}

/** Compact link list for /services/ hub (extra crawl path). */
export function buildSvcHubLinksHtml(extractField, langCl, pathSeg) {
  const items = SVC_DEFS.map((s) => {
    const title = plain(extractField(langCl, `${s.id}_t`)) || s.id;
    return `<li><a href="/${pathSeg}/${s.id}/">${esc(title)}</a></li>`;
  }).join('');
  const label =
    {
      pl: 'Wszystkie usługi',
      en: 'All services',
      ru: 'Все услуги',
      ua: 'Усі послуги',
    }[langCl] || 'Services';
  return `<nav class="svc-hub-links" aria-label="${esc(label)}"><ul class="dist-links">${items}</ul></nav>`;
}

export function injectStaticSvcGrids(html, extractField, langCl, pathSeg) {
  const homeCards = buildStaticSvcCardsHtml(extractField, langCl, pathSeg, 'home');
  const fullCards = buildStaticSvcCardsHtml(extractField, langCl, pathSeg, 'services');
  const hubLinks = buildSvcHubLinksHtml(extractField, langCl, pathSeg);
  html = html.replace(
    /<div class="svc-g" id="svc-grid-home"><\/div>/,
    `<div class="svc-g" id="svc-grid-home">${homeCards}</div>`
  );
  html = html.replace(
    /<div class="svc-g" id="svc-grid-full"><\/div>/,
    `<div class="svc-g" id="svc-grid-full">${fullCards}</div>\n  ${hubLinks}`
  );
  return html;
}

/** Remove global head Service schemas (lockout + generic) — wrong on most URLs. */
export function stripGlobalServiceJsonLd(html) {
  return html.replace(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>\s*/g,
    (full, body) => {
      // Root type only. LocalBusiness embeds Service items in its offer catalog.
      if (!/^\s*\{[^}]*"@type"\s*:\s*"Service"/.test(body)) return full;
      return '';
    }
  );
}

export function buildSvcServiceJsonLd(extractField, langCl, pathSeg, svcId) {
  const name =
    plain(extractField(langCl, `${svcId}_seo_title`)) ||
    plain(extractField(langCl, `${svcId}_t`));
  const description =
    plain(extractField(langCl, `${svcId}_seo_desc`)) ||
    plain(extractField(langCl, `${svcId}_d`));
  if (!name) return null;
  const url = `${SITE}/${pathSeg}/${svcId}/`;
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name,
    description: description || name,
    url,
    provider: {
      '@type': 'LocalBusiness',
      name: 'INNSER Pomoc Drogowa',
      telephone: '+48506001057',
      url: SITE,
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Płowiecka 2',
        postalCode: '04-501',
        addressLocality: 'Warszawa',
        addressRegion: 'Mazowieckie',
        addressCountry: 'PL',
      },
      openingHours: 'Mo-Su 00:00-23:59',
      sameAs: SAME_AS.slice(),
      hasMap:
        'https://www.google.com/maps/search/?api=1&query=INNSER%20Pomoc%20Drogowa%20P%C5%82owiecka%202%20Warszawa&query_place_id=ChIJwfawkL_THkcRMYzVRrnwmbw',
    },
    areaServed: {
      '@type': 'City',
      name: 'Warszawa',
    },
    availableChannel: {
      '@type': 'ServiceChannel',
      serviceUrl: url,
      servicePhone: {
        '@type': 'ContactPoint',
        telephone: '+48506001057',
        contactType: 'customer service',
        availableLanguage: ['Polish', 'Russian', 'English', 'Ukrainian'],
      },
    },
    hoursAvailable: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: [
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
        'Sunday',
      ],
      opens: '00:00',
      closes: '23:59',
    },
  };
}

export function buildSvcFaqJsonLd(extractField, langCl, svcId) {
  const items = [];
  for (let i = 1; i <= 6; i++) {
    const q = extractField(langCl, `${svcId}_faq${i}q`);
    const a = extractField(langCl, `${svcId}_faq${i}a`);
    if (!q || !a) continue;
    const qPlain = plain(q);
    const aPlain = plain(a);
    if (!qPlain || !aPlain) continue;
    items.push({
      '@type': 'Question',
      name: qPlain,
      acceptedAnswer: { '@type': 'Answer', text: aPlain },
    });
  }
  if (!items.length) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items,
  };
}

function collectBuiltSvcPhotos(html) {
  const photos = [];
  const figRe = /<figure class="svc-detail-photo">([\s\S]*?)<\/figure>/g;
  let m;
  while ((m = figRe.exec(html)) !== null) {
    const body = m[1];
    const src = (body.match(/\ssrc="([^"]+)"/) || [])[1];
    if (!src) continue;
    const alt = ((body.match(/\salt="([^"]*)"/) || [])[1] || '').trim();
    const cap = ((body.match(/<figcaption[^>]*>([\s\S]*?)<\/figcaption>/) || [])[1] || '')
      .replace(/<[^>]+>/g, '')
      .trim();
    const url = src.startsWith('http') ? src : `${SITE}${src}`;
    photos.push({
      '@type': 'ImageObject',
      url,
      contentUrl: url,
      name: alt || cap,
      caption: cap || alt,
      description: alt || cap,
    });
  }
  return photos;
}

export function injectSvcPageJsonLd(html, extractField, langCl, pathSeg, svcId) {
  html = stripGlobalServiceJsonLd(html);
  const chunks = [];
  const service = buildSvcServiceJsonLd(extractField, langCl, pathSeg, svcId);
  if (service) {
    const photos = collectBuiltSvcPhotos(html);
    if (photos.length) service.image = photos;
    chunks.push(
      `<script type="application/ld+json">${JSON.stringify(service)}</script>`
    );
  }
  const faq = buildSvcFaqJsonLd(extractField, langCl, svcId);
  if (faq) {
    chunks.push(
      `<script type="application/ld+json">${JSON.stringify(faq)}</script>`
    );
  }
  if (!chunks.length) return html;
  return html.replace('</head>', `${chunks.join('\n')}\n</head>`);
}

/** Drop blog Article JSON-LD from non-blog pages (noise on svc/geo URLs). */
export function stripArticleJsonLd(html) {
  return html.replace(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>\s*/g,
    (full, body) => (/"@type"\s*:\s*"Article"/.test(body) ? '' : full)
  );
}

/** Keep only the Article block whose url is this post. */
export function keepArticleJsonLdForSlug(html, slug) {
  const needle = `/blog/${slug}/`;
  return html.replace(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>\s*/g,
    (full, body) => {
      if (!/"@type"\s*:\s*"Article"/.test(body)) return full;
      return body.includes(needle) ? full : '';
    }
  );
}

/** On non-svc deep routes: drop misleading lockout/generic Service from head. */
export function stripServiceJsonLdOnDeepRoute(html, keepPageId) {
  if (keepPageId && /^svc\d+$/.test(keepPageId)) return html;
  return stripGlobalServiceJsonLd(html);
}

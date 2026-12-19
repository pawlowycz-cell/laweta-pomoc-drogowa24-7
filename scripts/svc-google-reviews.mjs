/**
 * Google reviews shown on INNSER pages — ONLY real reviews from the Google Maps profile
 * (see real-google-reviews.mjs). Earlier invented "Google-style" reviews were removed.
 */
import { realReviewsFor } from './real-google-reviews.mjs';

const LANGS = ['pl', 'en', 'ru', 'ua'];
const SVC_IDS = ['svc1', 'svc2', 'svc3', 'svc4', 'svc5', 'svc6', 'svc7', 'svc8', 'svc9'];
const byLang = (key, n) => Object.fromEntries(LANGS.map((l) => [l, realReviewsFor(l, key, n)]));

export const GOOGLE_REVIEWS_BY_SVC = Object.fromEntries(
  LANGS.map((l) => [l, Object.fromEntries(SVC_IDS.map((id) => [id, realReviewsFor(l, id, 3)]))]),
);
export const GOOGLE_REVIEWS_HOME = byLang('home', 6);
export const GOOGLE_REVIEWS_PARTNERS = byLang('partners', 4);
export const GOOGLE_REVIEWS_CONTACT = byLang('contact', 4);
export const GOOGLE_REVIEWS_PRICES = byLang('prices', 4);
export const GOOGLE_REVIEWS_DISTRICTS = byLang('districts', 4);

export function reviewsHtmlList(reviews) {
  return (reviews || [])
    .map((r) => {
      const stars = '&#9733;'.repeat(r.stars || 5);
      const name = String(r.name || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/"/g, '&quot;');
      const text = String(r.text || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/"/g, '&quot;');
      return (
        `<div style="background:var(--b4);border-radius:12px;padding:16px;">` +
        `<div style="display:flex;justify-content:space-between;margin-bottom:6px;">` +
        `<span style="font-weight:600;color:var(--w);font-size:.88rem;">${name}</span>` +
        `<span style="color:#fbbc04;">${stars}</span></div>` +
        `<p style="color:var(--gl);font-size:.84rem;line-height:1.65;margin:0;">${text}</p>` +
        `</div>`
      );
    })
    .join('');
}

export function getSvcReviews(langCl, svcId) {
  const pack = GOOGLE_REVIEWS_BY_SVC[langCl] || GOOGLE_REVIEWS_BY_SVC.pl;
  return (pack && pack[svcId]) || [];
}

export function getHomeReviews(langCl) {
  return GOOGLE_REVIEWS_HOME[langCl] || GOOGLE_REVIEWS_HOME.pl;
}

export function getPartnersReviews(langCl) {
  return GOOGLE_REVIEWS_PARTNERS[langCl] || GOOGLE_REVIEWS_PARTNERS.pl;
}

export function getContactReviews(langCl) {
  return GOOGLE_REVIEWS_CONTACT[langCl] || GOOGLE_REVIEWS_CONTACT.pl;
}

export function getPricesReviews(langCl) {
  return GOOGLE_REVIEWS_PRICES[langCl] || GOOGLE_REVIEWS_PRICES.pl;
}

export function getDistrictsIndexReviews(langCl) {
  return GOOGLE_REVIEWS_DISTRICTS[langCl] || GOOGLE_REVIEWS_DISTRICTS.pl;
}

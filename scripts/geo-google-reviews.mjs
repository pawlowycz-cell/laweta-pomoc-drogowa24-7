/**
 * Google reviews for district / suburb / road pages.
 * ONLY real reviews from the Google Maps profile (real-google-reviews.mjs);
 * each page gets a stable but different set of 3. No invented texts, no place-name substitution.
 */
import { districtBySlug, NAMES as DISTRICT_NAMES } from './districts-data.mjs';
import { ROADS, NAMES as ROAD_NAMES } from './roads-data.mjs';
import { realReviewsFor, realReviewsRuntimeJs } from './real-google-reviews.mjs';

/**
 * @param {string} langCl
 * @param {string} _placeName (unused, kept for API compatibility)
 * @param {string} slug
 * @param {'district'|'suburb'|'road'} kind
 */
export function geoReviewsFor(langCl, _placeName, slug, kind) {
  return realReviewsFor(langCl, `${kind}:${slug}`, 3);
}

export function geoReviewsForDistrictSlug(langCl, slug) {
  const d = districtBySlug(slug);
  if (!d) return [];
  const names = DISTRICT_NAMES[slug] || d.names || {};
  const kind = d.kind === 'suburb' ? 'suburb' : 'district';
  return geoReviewsFor(langCl, names[langCl] || names.pl || slug, slug, kind);
}

export function geoReviewsForRoadSlug(langCl, slug) {
  const names = ROAD_NAMES[slug] || {};
  const exists = ROADS.some((r) => r.slug === slug);
  if (!exists && !names.pl) return [];
  return geoReviewsFor(langCl, names[langCl] || names.pl || slug, slug, 'road');
}

/** Runtime for innser-v6.html (same selection as the static build). */
export function geoReviewsRuntimeJs() {
  return `/*__INNSER_GEO_GOOGLE_REVIEWS__*/
${realReviewsRuntimeJs()}
function innserGeoGoogleReviews(lang,placeName,slug,kind){
  return innserRealReviews(lang,kind+':'+slug,3);
}
`;
}

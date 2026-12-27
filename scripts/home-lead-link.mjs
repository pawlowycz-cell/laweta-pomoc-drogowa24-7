const HOME_LINK = {
  pl: { text: 'pomoc drogowa Warszawa', lead: 'Miasto:' },
  en: { text: 'tow truck Warsaw', lead: 'Citywide:' },
  ru: { text: 'эвакуатор Варшава', lead: 'Общий вызов:' },
  ua: { text: 'евакуатор Варшава', lead: 'Загальний виклик:' },
};

/** One homepage link in the first paragraph, same language only. */
export function injectHomeLinkInFirstLead(html, lang, localePathSeg) {
  const spec = HOME_LINK[lang] || HOME_LINK.pl;
  const href = `/${localePathSeg}/`;
  const leadRe = /<p class="dist-lead">([\s\S]*?)<\/p>/;
  const m = String(html).match(leadRe);
  if (!m) return html;
  const inner = m[1];
  if (inner.includes(`href="${href}"`) && inner.includes(spec.text)) return html;
  const sentence = ` ${spec.lead} <a href="${href}">${spec.text}</a>.`;
  return html.replace(leadRe, `<p class="dist-lead">${inner}${sentence}</p>`);
}

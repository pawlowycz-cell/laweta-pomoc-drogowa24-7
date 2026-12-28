/**
 * Extra service landings generated at build time.
 * Existing svc/district copy stays in place; discovery links are injected after the fact.
 */

const SITE = 'https://www.warszawa-laweta.com';

const PRICES = {
  pl: 'pomoc-drogowa-warszawa-cena',
  en: 'tow-truck-warsaw-price',
  ru: 'evakuator-varshava-cena',
  uk: 'evakuator-varshava-cina',
};

const HOME_SVC = {
  ru: { href: '/ru/svc1/', label: 'эвакуатор в Варшаве' },
  uk: { href: '/uk/svc1/', label: 'евакуатор у Варшаві' },
  pl: { href: '/pl/svc1/', label: 'pomoc drogowa Warszawa' },
  en: { href: '/en/svc1/', label: 'tow truck Warsaw' },
};

const FLATBED = {
  ru: { href: '/ru/svc6/', label: 'лавета Варшава' },
  uk: { href: '/uk/svc6/', label: 'лафета Варшава' },
  pl: { href: '/pl/svc6/', label: 'laweta Warszawa' },
  en: { href: '/en/svc6/', label: 'flatbed tow truck Warsaw' },
};

const PRICE_LABEL = {
  ru: 'цены на эвакуатор',
  uk: 'ціни на евакуатор',
  pl: 'cennik pomocy drogowej',
  en: 'tow truck prices',
};

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/"/g, '&quot;');
}

function a(href, label) {
  return `<a href="${href}">${label}</a>`;
}

function contacts(lang) {
  const wa = '<a href="https://wa.me/48506001057" target="_blank" rel="noopener noreferrer">WhatsApp</a>';
  const tg = '<a href="https://t.me/+48506001057" target="_blank" rel="noopener noreferrer">Telegram</a>';
  const vb = '<a href="viber://chat?number=%2B48506001057">Viber</a>';
  const tel = '<a href="tel:+48506001057">506-001-057</a>';
  if (lang === 'ru') return `Позвонить ${tel}, либо написать в ${wa}, ${tg} или ${vb}.`;
  if (lang === 'uk') return `Зателефонувати ${tel} або написати в ${wa}, ${tg} чи ${vb}.`;
  if (lang === 'pl') return `Zadzwoń ${tel} albo napisz na ${wa}, ${tg} lub ${vb}.`;
  return `Call ${tel}, or message ${wa}, ${tg} or ${vb}.`;
}

function galleryPicture(src, alt, w, h, loading, priority) {
  const prio = priority ? ' fetchpriority="high"' : '';
  const img = `<img src="${src}" alt="${esc(alt)}" width="${w}" height="${h}" loading="${loading}" decoding="async"${prio}>`;
  if (!/\.jpe?g$/i.test(src)) return img;
  const base = src.replace(/\.jpe?g$/i, '');
  return `<picture><source type="image/webp" srcset="${base}-480.webp 480w, ${base}-960.webp 960w" sizes="(max-width:960px) 100vw, 660px">${img}</picture>`;
}

function fig(src, alt, w, h, cap) {
  return `<figure class="svc-detail-photo">${galleryPicture(src, alt, w, h, 'lazy')}<figcaption>${esc(cap)}</figcaption></figure>`;
}

function faqHtml(items) {
  return items
    .map(
      (it) =>
        `<div class="faq-item"><div class="faq-q">${it.q}</div><div class="faq-a">${it.a}</div></div>`
    )
    .join('');
}

function priceTable(lang) {
  const rows = {
    ru: [
      ['Услуга', 'Цена нетто'],
      ['Эвакуация до 15 км', 'от 250 zł'],
      ['Участок 60–100 км', '10 zł/км'],
      ['Более 100 км', '9 zł/км'],
      ['Прикурить легковой автомобиль', 'от 150 zł'],
      ['Открыть автомобиль', 'от 300 zł'],
      ['Заблокированные колёса', '+100 zł'],
      ['Подземный паркинг', '+200 zł'],
      ['Ночь 22:00–07:00', '+50–100 zł'],
    ],
    uk: [
      ['Послуга', 'Ціна нетто'],
      ['Евакуація до 15 км', 'від 250 zł'],
      ['Ділянка 60–100 км', '10 zł/км'],
      ['Понад 100 км', '9 zł/км'],
      ['Прикурити легкове авто', 'від 150 zł'],
      ['Відкрити автомобіль', 'від 300 zł'],
      ['Заблоковані колеса', '+100 zł'],
      ['Підземний паркінг', '+200 zł'],
      ['Ніч 22:00–07:00', '+50–100 zł'],
    ],
    pl: [
      ['Usługa', 'Cena netto'],
      ['Holowanie do 15 km', 'od 250 zł'],
      ['Odcinek 60–100 km', '10 zł/km'],
      ['Powyżej 100 km', '9 zł/km'],
      ['Odpalenie auta osobowego', 'od 150 zł'],
      ['Awaryjne otwarcie auta', 'od 300 zł'],
      ['Zablokowane koła', '+100 zł'],
      ['Parking podziemny', '+200 zł'],
      ['Noc 22:00–07:00', '+50–100 zł'],
    ],
    en: [
      ['Service', 'Net price'],
      ['Towing up to 15 km', 'from 250 zł'],
      ['Stretch of 60–100 km', '10 zł/km'],
      ['Over 100 km', '9 zł/km'],
      ['Jump-start a passenger car', 'from 150 zł'],
      ['Unlock a car', 'from 300 zł'],
      ['Locked wheels', '+100 zł'],
      ['Underground car park', '+200 zł'],
      ['Night 22:00–07:00', '+50–100 zł'],
    ],
  }[lang];
  const body = rows
    .slice(1)
    .map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`)
    .join('');
  return `<table class="xl-price"><thead><tr><th>${rows[0][0]}</th><th>${rows[0][1]}</th></tr></thead><tbody>${body}</tbody></table>`;
}

/** @type {Record<string, any>} */
export const EXTRA_CLUSTERS = {
  cheap: {
    id: 'xl-cheap',
    slugs: {
      ru: 'deshevyj-evakuator-varshava',
      uk: 'deshevyj-evakuator-varshava',
      pl: 'tania-laweta-warszawa',
      en: 'cheap-tow-truck-warsaw',
    },
  },
  truck: {
    id: 'xl-truck',
    slugs: {
      ru: 'prikurit-gruzovik-tir-varshava',
      uk: 'prykuryty-vantazhivku-tir-varshava',
      pl: 'odpalanie-ciezarowek-tir-warszawa',
      en: 'truck-jump-start-warsaw',
    },
  },
  night: {
    id: 'xl-night',
    slugs: {
      ru: 'evakuator-nochyu-varshava',
      uk: 'evakuator-vnochi-varshava',
      pl: 'nocna-pomoc-drogowa-warszawa',
      en: 'night-tow-truck-warsaw',
    },
  },
};

export const PL_ONLY = [
  {
    id: 'xl-lock-wola',
    slug: 'awaryjne-otwieranie-samochodu-wola',
    fallback: { pl: 'awaryjne-otwieranie-samochodu-wola', en: 'svc5', ru: 'svc5', uk: 'svc5' },
  },
  {
    id: 'xl-lock-piastow',
    slug: 'awaryjne-otwieranie-samochodu-piastow',
    fallback: { pl: 'awaryjne-otwieranie-samochodu-piastow', en: 'svc5', ru: 'svc5', uk: 'svc5' },
  },
  {
    id: 'xl-jump-mokotow',
    slug: 'odpalanie-samochodu-mokotow',
    fallback: { pl: 'odpalanie-samochodu-mokotow', en: 'svc3', ru: 'svc3', uk: 'svc3' },
  },
];

const SLUG_INDEX = new Map();
for (const cluster of Object.values(EXTRA_CLUSTERS)) {
  for (const [seg, slug] of Object.entries(cluster.slugs)) {
    SLUG_INDEX.set(`${seg}:${slug}`, { kind: 'cluster', cluster, seg, slug });
  }
}
for (const page of PL_ONLY) {
  SLUG_INDEX.set(`pl:${page.slug}`, { kind: 'pl', page, seg: 'pl', slug: page.slug });
}

export function findExtraRoute(seg, tail) {
  return SLUG_INDEX.get(`${seg}:${String(tail || '').replace(/^\/+|\/+$/g, '')}`) || null;
}

export function extraPublicTail(tail, seg) {
  const trimmed = String(tail || '').replace(/^\/+|\/+$/g, '');
  for (const cluster of Object.values(EXTRA_CLUSTERS)) {
    if (Object.values(cluster.slugs).includes(trimmed)) return cluster.slugs[seg] || cluster.slugs.pl;
  }
  const pl = PL_ONLY.find((p) => p.slug === trimmed);
  if (pl) return pl.fallback[seg] || pl.fallback.pl;
  return null;
}

export function extraRoutesForSeg(seg) {
  const out = [];
  for (const cluster of Object.values(EXTRA_CLUSTERS)) {
    out.push({ id: cluster.id, slug: cluster.slugs[seg], cluster, plOnly: false });
  }
  if (seg === 'pl') {
    for (const page of PL_ONLY) out.push({ id: page.id, slug: page.slug, page, plOnly: true });
  }
  return out;
}

function pageShell({ id, back, h1, heroSrc, heroAlt, heroW, heroH, body, faqTitle, faq, moreTitle, more }) {
  return `<div class="page" id="p-${id}">
<button type="button" class="page-back-btn" aria-label="${esc(back)}"><span>${esc(back)}</span></button>
<section class="svc-detail">
  <div class="mx">
    <div class="svc-detail-hero">
      <div class="svc-detail-hero-img">${galleryPicture(heroSrc, heroAlt, heroW, heroH, 'eager', true)}</div>
      <div>
        <span class="stag">INNSER</span>
        <h1 class="sh">${esc(h1)}</h1>
        <a href="tel:+48506001057" class="btn btn-y">📞 506-001-057</a>
        <p style="margin-top:12px;"><a href="https://wa.me/48506001057" target="_blank" rel="noopener noreferrer">WhatsApp</a> · <a href="https://t.me/+48506001057" target="_blank" rel="noopener noreferrer">Telegram</a> · <a href="viber://chat?number=%2B48506001057">Viber</a></p>
      </div>
    </div>
    <div class="svc-detail-body">
      <div class="svc-detail-text">
        ${body}
        <h2 class="ar-title">${esc(moreTitle)}</h2>
        <ul class="dist-links">${more}</ul>
        <div class="svc-detail-tel-wrap"><a href="tel:+48506001057" class="btn btn-y svc-detail-mid-tel">📞 506-001-057</a></div>
      </div>
      <div class="svc-detail-faq">
        <h3>${esc(faqTitle)}</h3>
        ${faqHtml(faq)}
      </div>
    </div>
  </div>
</section>
</div>
<style>
.xl-price{width:100%;border-collapse:collapse;margin:16px 0 22px;font-size:.95rem;}
.xl-price th,.xl-price td{border:1px solid rgba(255,209,0,.28);padding:10px 12px;text-align:left;}
.xl-price th{color:var(--y);}
</style>`;
}

function moreLinks(lang, currentSlug) {
  const items = [];
  for (const cluster of Object.values(EXTRA_CLUSTERS)) {
    const slug = cluster.slugs[lang];
    if (slug === currentSlug) continue;
    items.push(`<li><a href="/${lang}/${slug}/">${esc(LABELS[cluster.id][lang])}</a></li>`);
  }
  if (lang === 'pl') {
    for (const p of PL_ONLY) {
      if (p.slug === currentSlug) continue;
      items.push(`<li><a href="/pl/${p.slug}/">${esc(LABELS[p.id].pl)}</a></li>`);
    }
  }
  return items.join('');
}

const LABELS = {
  'xl-cheap': {
    ru: 'Дешёвый эвакуатор Варшава',
    uk: 'Дешевий евакуатор Варшава',
    pl: 'Tania laweta Warszawa',
    en: 'Cheap tow truck Warsaw',
  },
  'xl-truck': {
    ru: 'Прикурить грузовик TIR Варшава',
    uk: 'Прикурити вантажівку TIR Варшава',
    pl: 'Odpalanie ciężarówek TIR Warszawa',
    en: 'Truck and TIR jump start Warsaw',
  },
  'xl-night': {
    ru: 'Эвакуатор ночью Варшава',
    uk: 'Евакуатор вночі Варшава',
    pl: 'Nocna pomoc drogowa Warszawa',
    en: 'Night tow truck Warsaw',
  },
  'xl-lock-wola': { pl: 'Awaryjne otwieranie samochodu Wola' },
  'xl-lock-piastow': { pl: 'Awaryjne otwieranie samochodu Piastów' },
  'xl-jump-mokotow': { pl: 'Odpalanie samochodu Mokotów' },
};

const BACK = { ru: '← Главная', uk: '← Головна', pl: '← Strona główna', en: '← Home' };
const FAQ_H = { ru: 'Вопросы по этой услуге', uk: 'Питання щодо цієї послуги', pl: 'Pytania o tę usługę', en: 'Questions about this service' };
const MORE_H = { ru: 'Другие услуги', uk: 'Інші послуги', pl: 'Inne usługi', en: 'Other services' };

function cheapCopy(lang) {
  const home = HOME_SVC[lang];
  const flat = FLATBED[lang];
  const priceHref = `/${lang}/${PRICES[lang]}/`;
  if (lang === 'ru') {
    return {
      title: 'Дешёвый эвакуатор Варшава 24/7 | 506-001-057 | INNSER',
      h1: 'Дешёвый эвакуатор Варшава 24/7',
      desc: 'Дешёвый эвакуатор в Варшаве: цену называем до выезда, без скрытых доплат. Работаем 24/7, приезд 15–20 минут. INNSER, 506-001-057.',
      heroAlt: 'Дешёвый эвакуатор Варшава — лавета INNSER ночью',
      hero: ['/assets/gallery/svc6-laweta-noca-policja-suv-warszawa-innser.jpg', 1024, 617],
      body: `
<p>Дешёвый эвакуатор имеет смысл только тогда, когда сумма известна заранее. В INNSER мы не обещаем «потом разберёмся на месте». Диспетчер слушает адрес, тип машины и куда её везти, после чего называет цену до выезда. Если нужна обычная перевозка легкового авто, начните с описания на странице ${a(home.href, home.label)} — там общий порядок вызова. Здесь речь именно о том, почему поездка может быть недорогой и при этом прозрачной.</p>
<p>Низкая цена держится не на скидке «для рекламы», а на коротком городском плече и понятной сетке. До 15 км по Варшаве эвакуация легкового автомобиля стоит от 250 zł нетто. Дальше километраж считается отдельно: на участке 60–100 км — 10 zł за километр, свыше 100 км — 9 zł за километр. Полная сетка и калькулятор есть на странице ${a(priceHref, PRICE_LABEL.ru)}. Если машина высокая или её удобнее везти на платформе, смотрите ${a(flat.href, flat.label)} — принцип расчёта тот же, меняется только способ погрузки.</p>
${priceTable('ru')}
<p>Таблица выше — видимые ориентиры нетто, без VAT. Итог зависит от адреса, состояния колёс и этажа паркинга, поэтому финальную сумму всё равно подтверждаем по телефону. Доплаты тоже называем сразу: заблокированные колёса +100 zł, подземный паркинг +200 zł, ночной интервал с 22:00 до 07:00 добавляет 50–100 zł. Скрытых строк «за срочность» или «за выезд диспетчера» нет.</p>
<h2>Почему выезд остаётся недорогим</h2>
<p>Мы работаем по Варшаве и ближайшим окрестностям, поэтому машина не едет через полстраны, чтобы только забрать авто. Приезд по городу обычно занимает 15–20 минут. Чем короче пустой пробег, тем меньше причин раздувать счёт. Водители говорят по-польски, украински, русски и английски, так что адрес и условия не теряются в переводе. Это экономит время на месте, а время на обочине тоже стоит денег.</p>
<p>Дешёвый не значит «без проверки». Перед погрузкой смотрим, крутятся ли колёса, есть ли ключ, не стоит ли авто в низком гараже. Если выясняется доплата, она звучит до начала работ. Клиент может отказаться, если сумма не подходит. Так дешёвый эвакуатор остаётся честным: вы сравниваете названную цифру, а не узнаёте её после того, как машина уже на платформе.</p>
${fig('/assets/gallery/svc6-laweta-osobowka-zaladunek-innser.jpg', 'Погрузка легкового авто на лавету — недорогой эвакуатор Варшава', 1024, 737, 'Погрузка легкового автомобиля перед короткой городской перевозкой')}
<h2>Что входит в названную сумму</h2>
<p>В базовую городскую эвакуацию входит выезд, погрузка и перевозка до согласованного адреса в пределах оговорённого расстояния. Если авто нужно отвезти в сервис в соседнем районе, диспетчер сразу считает километры туда. Мы не добавляем плату за разговор, за ожидание подтверждения адреса или за то, что вы позвонили вечером — вечер учитывается только ночным тарифом после 22:00.</p>
<p>Прикурить легковой автомобиль стоит от 150 zł, открыть машину — от 300 zł. Эти работы дешевле полной перевозки, и если авто можно завести на месте, эвакуатор не нужен. Мы прямо говорим об этом по телефону: незачем платить за платформу, когда достаточно запуска. Если же машина не едет, сразу считаем перевозку, чтобы не было второго сюрприза.</p>
<h2>Как заказать без переплаты</h2>
<p>Назовите точный адрес или пришлите геометку, марку, и едет ли машина сама. Скажите, заблокированы ли колёса и какой этаж паркинга. По этим данным цена получается близкой к итоговой. ${contacts('ru')} Работаем 24/7, включая праздники. Варшава и окрестности, приезд обычно 15–20 минут.</p>
<p>После согласования суммы водитель едет без торга на месте. Если ситуация на адресе совпала с описанием, платите ровно то, что услышали. Если на месте открылись новые условия — например, колёса всё-таки заблокированы — доплату называем до погрузки. Так дешёвый эвакуатор в Варшаве остаётся предсказуемым и днём, и ночью.</p>
<p>Мы не держим «акционную» цену, которая действует только в будний полдень. Сетка одна и та же, меняются лишь понятные доплаты. Поэтому человек, который ищет недорогой выезд, может заранее прикинуть порядок суммы и не тратить время на обзвон. INNSER, телефон 506-001-057.</p>`,
      faq: [
        { q: 'Почему эвакуатор может быть дешёвым?', a: 'Короткое городское плечо, заранее известная сетка и отсутствие скрытых доплат. Цену называем до выезда.' },
        { q: 'Когда действует ночная доплата?', a: 'С 22:00 до 07:00 добавляется 50–100 zł. Об этом говорим при расчёте, до выезда.' },
        { q: 'Что если колёса заблокированы?', a: 'Доплата 100 zł нетто. Её называют до погрузки, если это следует из описания или видно на месте.' },
        { q: 'Можно ли сначала попробовать запуск?', a: 'Да. Запуск легкового авто дешевле перевозки. Если машина поедет сама, эвакуация не нужна.' },
        { q: 'Цены указаны с VAT?', a: 'Нет. В таблице суммы нетто. Итог подтверждаем по телефону до выезда.' },
      ],
    };
  }
  if (lang === 'uk') {
    return {
      title: 'Дешевий евакуатор Варшава 24/7 | 506-001-057 | INNSER',
      h1: 'Дешевий евакуатор Варшава 24/7',
      desc: 'Дешевий евакуатор у Варшаві: суму називаємо до виїзду, без прихованих доплат. Працюємо 24/7, приїзд 15–20 хвилин. INNSER.',
      heroAlt: 'Дешевий евакуатор Варшава — лафета INNSER уночі',
      hero: ['/assets/gallery/svc6-laweta-noca-policja-suv-warszawa-innser.jpg', 1024, 617],
      body: `
<p>Дешевий евакуатор має сенс лише тоді, коли сума відома до виїзду машини. В INNSER диспетчер не відкладає розмову про гроші «на потім». Ви називаєте адресу, тип авто і куди його везти, а ми одразу кажемо ціну. Загальний порядок виклику описаний на сторінці ${a(home.href, home.label)}. Тут ідеться саме про те, звідки береться невисока і водночас прозора вартість.</p>
<p>Невисока ціна тримається на короткому міському плечі, а не на випадковій знижці. До 15 км евакуація легкового авто коштує від 250 zł нетто. Далі кілометраж рахується окремо: на відрізку 60–100 км — 10 zł за кілометр, понад 100 км — 9 zł за кілометр. Повну сітку дивіться на сторінці ${a(priceHref, PRICE_LABEL.uk)}. Якщо авто зручніше везти на платформі, є окремий опис послуги ${a(flat.href, flat.label)} — принцип підрахунку той самий.</p>
${priceTable('uk')}
<p>У таблиці — видимі орієнтири нетто, без VAT. Остаточну суму все одно підтверджуємо телефоном, бо вона залежить від адреси, коліс і поверху паркінгу. Доплати теж називаємо одразу: заблоковані колеса +100 zł, підземний паркінг +200 zł, ніч з 22:00 до 07:00 додає 50–100 zł. Окремої плати «за терміновість» немає.</p>
<h2>Чому виїзд лишається недорогим</h2>
<p>Працюємо по Варшаві та найближчих околицях, тож машина не їде здалеку лише щоб забрати авто. Приїзд містом зазвичай 15–20 хвилин. Короткий порожній пробіг не дає роздувати рахунок. Водії говорять польською, українською, російською та англійською, тому адресу не доводиться пояснювати кілька разів. Менше плутанини на узбіччі — менше зайвого часу.</p>
<p>Дешевий не означає «без огляду». Перед навантаженням дивимося, чи крутяться колеса, чи є ключ, чи не стоїть авто в низькому гаражі. Якщо з’являється доплата, вона звучить до початку робіт. Можна відмовитися, якщо сума не підходить. Так дешевий евакуатор лишається чесним: ви порівнюєте названу цифру, а не дізнаєтеся її вже після навантаження.</p>
${fig('/assets/gallery/svc6-laweta-osobowka-zaladunek-innser.jpg', 'Навантаження легкового авто на лафету — недорогий евакуатор Варшава', 1024, 737, 'Навантаження легкового авто перед короткою міською поїздкою')}
<h2>Що входить у названу суму</h2>
<p>Базова міська евакуація — це виїзд, навантаження і перевезення до узгодженої адреси в межах обумовленої відстані. Якщо авто треба відвезти в сервіс у сусідньому районі, кілометри рахуємо одразу. Немає плати за саму розмову чи за те, що ви зателефонували ввечері: вечір враховує лише нічний тариф після 22:00.</p>
<p>Прикурити легкове авто коштує від 150 zł, відкрити машину — від 300 zł. Якщо авто можна завести на місці, платформа не потрібна. Ми прямо кажемо про це телефоном. Якщо ж машина не їде, одразу рахуємо перевезення, щоб не було другого сюрпризу вже на місці.</p>
<h2>Як замовити без переплати</h2>
<p>Назвіть точну адресу або надішліть геомітку, марку і чи їде авто само. Скажіть, чи заблоковані колеса і який поверх паркінгу. За цими даними ціна близька до підсумкової. ${contacts('uk')} Працюємо 24/7, включно зі святами. Варшава та околиці, приїзд зазвичай 15–20 хвилин.</p>
<p>Після погодження суми водій їде без торгу на місці. Якщо ситуація збіглася з описом, платите рівно те, що почули. Якщо на місці відкрилися нові умови, доплату називаємо до навантаження. Так дешевий евакуатор у Варшаві лишається передбачуваним і вдень, і вночі.</p>
<p>Ми не тримаємо «акційну» ціну лише на будній полудень. Сітка одна, змінюються тільки зрозумілі доплати. Людина, яка шукає недорогий виїзд, може заздалегідь прикинути порядок суми. INNSER, телефон 506-001-057.</p>`,
      faq: [
        { q: 'Чому евакуатор може бути дешевшим?', a: 'Коротке міське плече, відома сітка і відсутність прихованих доплат. Ціну називаємо до виїзду.' },
        { q: 'Коли діє нічна доплата?', a: 'З 22:00 до 07:00 додається 50–100 zł. Про це кажемо під час розрахунку.' },
        { q: 'Що як колеса заблоковані?', a: 'Доплата 100 zł нетто. Її називають до навантаження.' },
        { q: 'Чи можна спочатку спробувати запуск?', a: 'Так. Запуск легкового авто дешевший за перевезення. Якщо машина поїде сама, евакуація не потрібна.' },
        { q: 'Ціни вказані з VAT?', a: 'Ні. У таблиці суми нетто. Підсумок підтверджуємо телефоном до виїзду.' },
      ],
    };
  }
  if (lang === 'pl') {
    return {
      title: 'Tania laweta Warszawa 24h | Tanio pomoc drogowa | 506-001-057 | INNSER',
      h1: 'Tania laweta Warszawa 24h',
      desc: 'Tania pomoc drogowa Warszawa i tanie holowanie: wycenę podajemy przed wyjazdem, bez ukrytych dopłat. INNSER 24h, dojazd 15–20 min.',
      heroAlt: 'Tania laweta Warszawa — platforma INNSER nocą',
      hero: ['/assets/gallery/svc6-laweta-noca-policja-suv-warszawa-innser.jpg', 1024, 617],
      body: `
<p>Tania laweta Warszawa ma sens tylko wtedy, gdy kwota jest znana przed wyjazdem. W INNSER nie zostawiamy rozliczenia „na miejscu, jakoś będzie”. Dyspozytor słucha adresu, rodzaju auta i celu transportu, po czym podaje cenę. Ogólny opis wezwania jest na stronie ${a(home.href, home.label)}. Tutaj chodzi wyłącznie o to, skąd bierze się tania pomoc drogowa Warszawa i dlaczego rachunek da się sprawdzić przed startem.</p>
<p>Niska stawka wynika z krótkiego miejskiego odcinka, a nie z hasła reklamowego. Holowanie auta osobowego do 15 km kosztuje od 250 zł netto. Dalej liczy się kilometr: na odcinku 60–100 km laweta cena za km wynosi 10 zł, powyżej 100 km — 9 zł. Pełną siatkę znajdziesz w ${a(priceHref, PRICE_LABEL.pl)}. Gdy auto lepiej wieźć na platformie, osobny opis jest przy usłudze ${a(flat.href, flat.label)}. Zasada wyceny zostaje ta sama.</p>
${priceTable('pl')}
<p>Tabela pokazuje kwoty netto, bez VAT. Ostateczną sumę i tak potwierdzamy telefonicznie, bo zależy od adresu, kół i kondygnacji parkingu. Dopłaty też padają od razu: zablokowane koła +100 zł, parking podziemny +200 zł, noc od 22:00 do 07:00 dokłada 50–100 zł. Nie ma ukrytej opłaty za „pilny wyjazd”.</p>
<h2>Skąd bierze się pomoc drogowa tanio</h2>
<p>Jeździmy po Warszawie i najbliższych okolicach, więc auto nie startuje z drugiego końca województwa tylko po odbiór. Dojazd w mieście trwa zwykle 15–20 minut. Krótki pusty przebieg nie podbija rachunku. Kierowcy mówią po polsku, ukraińsku, rosyjsku i angielsku, więc adres nie ginie w tłumaczeniu. Mniej zamieszania na poboczu to mniej zbędnego czasu.</p>
<p>Tanio nie znaczy „bez sprawdzenia”. Przed załadunkiem patrzymy, czy koła się kręcą, czy jest kluczyk i czy auto nie stoi w niskim garażu. Jeśli pojawia się dopłata, pada przed rozpoczęciem pracy. Można zrezygnować, gdy kwota nie pasuje. Dzięki temu tanie holowanie Warszawa zostaje uczciwe: porównujesz podaną liczbę, a nie poznajesz ją po załadunku.</p>
${fig('/assets/gallery/svc6-laweta-osobowka-zaladunek-innser.jpg', 'Załadunek auta osobowego na lawetę — tania laweta Warszawa', 1024, 737, 'Załadunek auta osobowego przed krótkim przejazdem po mieście')}
<h2>Co jest w podanej kwocie</h2>
<p>Podstawowe holowanie miejskie obejmuje wyjazd, załadunek i przejazd pod ustalony adres w uzgodnionej odległości. Gdy auto ma trafić do warsztatu w sąsiedniej dzielnicy, kilometry liczymy od razu. Nie doliczamy rozmowy ani samego telefonu wieczorem — wieczór rozlicza wyłącznie taryfa nocna po 22:00.</p>
<p>Odpalenie auta osobowego kosztuje od 150 zł, awaryjne otwarcie — od 300 zł. Jeśli auto da się uruchomić na miejscu, platforma nie jest potrzebna. Mówimy o tym wprost przez telefon. Gdy samochód nie jedzie, od razu liczymy transport, żeby na miejscu nie było drugiej niespodzianki.</p>
<h2>Jak zamówić bez dopłaty z zaskoczenia</h2>
<p>Podaj dokładny adres albo pinezkę, markę i czy auto jedzie samo. Powiedz, czy koła są zablokowane i na której kondygnacji stoi parking. Przy takich danych wycena jest bliska końcowej. ${contacts('pl')} Działamy 24h, także w święta. Warszawa i okolice, dojazd zwykle 15–20 minut.</p>
<p>Po akceptacji kwoty kierowca jedzie bez targowania się na miejscu. Jeśli sytuacja zgadza się z opisem, płacisz dokładnie to, co usłyszałeś. Gdy na miejscu wyjdą nowe warunki, dopłatę podajemy przed załadunkiem. Tak tania laweta w Warszawie zostaje przewidywalna w dzień i w nocy.</p>
<p>Nie trzymamy ceny „promocyjnej” tylko w południe w dzień roboczy. Siatka jest jedna, zmieniają się wyłącznie jasne dopłaty. Osoba, która szuka taniego wyjazdu, może wcześniej oszacować rząd kwoty. INNSER, telefon 506-001-057.</p>`,
      faq: [
        { q: 'Skąd wiadomo, że pomoc drogowa jest tania?', a: 'Z krótkiego miejskiego odcinka, jawnej siatki i braku ukrytych dopłat. Cenę podajemy przed wyjazdem.' },
        { q: 'Kiedy obowiązuje dopłata nocna?', a: 'Od 22:00 do 07:00 dochodzi 50–100 zł. Mówimy o tym przy wycenie.' },
        { q: 'Ile kosztuje laweta za km?', a: 'Na odcinku 60–100 km 10 zł/km, powyżej 100 km 9 zł/km. Do 15 km holowanie od 250 zł netto.' },
        { q: 'Czy najpierw można spróbować odpalić auto?', a: 'Tak. Odpalenie auta osobowego jest tańsze niż holowanie. Jeśli samochód pojedzie sam, laweta nie jest potrzebna.' },
        { q: 'Czy kwoty są z VAT?', a: 'Nie. W tabeli są kwoty netto. Sumę końcową potwierdzamy telefonicznie przed wyjazdem.' },
      ],
    };
  }
  return {
    title: 'Cheap Tow Truck Warsaw 24/7 | 506-001-057 | INNSER',
    h1: 'Cheap Tow Truck Warsaw 24/7',
    desc: 'Cheap tow truck in Warsaw with the price given before dispatch and no hidden extras. INNSER works 24/7, arrival usually 15–20 minutes.',
    heroAlt: 'Cheap tow truck Warsaw — INNSER flatbed at night',
    hero: ['/assets/gallery/svc6-laweta-noca-policja-suv-warszawa-innser.jpg', 1024, 617],
    body: `
<p>A cheap tow truck is only useful when the amount is known before the vehicle leaves. At INNSER the dispatcher does not postpone the money talk until the driver is already beside the car. You give the address, the vehicle type and the destination, and we quote the job. The general call procedure is on the ${a(home.href, home.label)} page. This page is only about why the trip can stay inexpensive and still be transparent.</p>
<p>The lower price comes from a short city run, not from a slogan. Towing a passenger car up to 15 km starts at 250 zł net. After that the distance is counted separately: 10 zł per km on the 60–100 km stretch, and 9 zł per km beyond 100 km. The full grid is on the ${a(priceHref, PRICE_LABEL.en)} page. If the car is better carried on a platform, see ${a(flat.href, flat.label)} — the way the quote is built stays the same.</p>
${priceTable('en')}
<p>The table shows net figures, without VAT. We still confirm the final amount by phone, because it depends on the address, the wheels and the car-park level. Extras are named at once: locked wheels +100 zł, underground parking +200 zł, and the night window from 22:00 to 07:00 adds 50–100 zł. There is no hidden “urgent call-out” line.</p>
<h2>Why the call-out stays inexpensive</h2>
<p>We work across Warsaw and the nearby suburbs, so the truck does not cross the region just to collect a car. Arrival in the city is usually 15–20 minutes. A short empty run keeps the bill from growing. Drivers speak Polish, Ukrainian, Russian and English, so the address does not get lost in translation. Less confusion at the roadside means less wasted time.</p>
<p>Cheap does not mean unchecked. Before loading we look at whether the wheels turn, whether there is a key, and whether the car sits in a low garage. If an extra applies, it is said before work starts. You can decline if the amount does not fit. That is what keeps a cheap tow honest: you compare a stated figure instead of learning it after the car is already on the deck.</p>
${fig('/assets/gallery/svc6-laweta-osobowka-zaladunek-innser.jpg', 'Loading a passenger car onto a flatbed — cheap tow truck Warsaw', 1024, 737, 'Loading a passenger car before a short city transfer')}
<h2>What the quoted amount covers</h2>
<p>A basic city tow covers the call-out, loading and the trip to the agreed address within the stated distance. If the car should go to a workshop in the next district, we count those kilometres immediately. We do not add a fee for the conversation itself, or for calling in the evening — evening is covered only by the night rate after 22:00.</p>
<p>Jump-starting a passenger car starts at 150 zł, and unlocking a car starts at 300 zł. If the car can be started on the spot, a platform is unnecessary. We say that plainly on the phone. If the car cannot move, we quote the tow at once so there is no second surprise on site.</p>
<h2>How to book without a surprise extra</h2>
<p>Give the exact address or a map pin, the make, and whether the car can move. Say if the wheels are locked and which car-park level it is on. With those facts the quote sits close to the final sum. ${contacts('en')} We work 24/7, including public holidays. Warsaw and the surrounding area, arrival usually 15–20 minutes.</p>
<p>Once the amount is accepted, the driver does not renegotiate on site. If new conditions appear, the extra is named before loading.</p>
<p>The grid stays the same; only the clear extras change. INNSER, phone 506-001-057.</p>`,
    faq: [
      { q: 'Why can the tow stay inexpensive?', a: 'A short city run, a published grid and no hidden extras. We name the price before dispatch.' },
      { q: 'When does the night extra apply?', a: 'From 22:00 to 07:00 we add 50–100 zł. We say so when we quote the job.' },
      { q: 'What if the wheels are locked?', a: 'The extra is 100 zł net. We name it before loading.' },
      { q: 'Can we try a jump start first?', a: 'Yes. Starting a passenger car costs less than a tow. If the car can drive, a tow is not needed.' },
      { q: 'Are the prices including VAT?', a: 'No. The table shows net amounts. We confirm the total by phone before dispatch.' },
    ],
  };
}

function truckCopy(lang) {
  const home = HOME_SVC[lang];
  const priceHref = `/${lang}/${PRICES[lang]}/`;
  if (lang === 'ru') {
    return {
      title: 'Прикурить грузовик TIR Варшава 24/7 | 506-001-057 | INNSER',
      h1: 'Прикурить грузовик TIR Варшава 24/7',
      desc: 'Запуск грузовика и TIR в Варшаве пусковым устройством 12/24V. Выезд на базы, склады и трассы. Цена по звонку. INNSER 24/7.',
      heroAlt: 'Пусковое устройство для запуска грузовика — помощь INNSER',
      hero: ['/assets/gallery/svc3-odpalanie-z-boostera-warszawa-innser.jpg', 934, 1024],
      body: `
<p>Прикурить грузовик или TIR — это запуск двигателя пусковым устройством, а не перевозка машины. Если после морозной ночи или долгой стоянки стартер крутит вяло, водитель остаётся на базе, складе или парковке и не может выехать в рейс. INNSER приезжает с пусковым устройством 12/24V и запускает грузовик на месте. Общий вызов легкового эвакуатора описан на странице ${a(home.href, home.label)}; здесь только запуск грузового аккумулятора.</p>
<p>Чаще всего звонят утром, когда машина простояла ночь с включённой печкой, холодильником кабины или габаритами. Второй типичный случай — долгая стоянка на площадке под Варшавой: аккумулятор садится сам, даже если рейса не было несколько дней. Третий — выезд не состоялся, потому что после короткой остановки на трассе двигатель уже не схватывает. Во всех этих ситуациях сначала проверяем, можно ли безопасно подать пусковой ток.</p>
${fig('/assets/gallery/odpalanie-auta-boosterem-noco-pomoc-drogowa-warszawa-innser.jpg', 'Пусковое устройство 12/24V для запуска грузовика в Варшаве', 768, 1024, 'Пусковое устройство подключают только после проверки клемм и напряжения сети')}
<h2>Куда выезжаем запускать грузовик</h2>
<p>Работаем по Варшаве и окрестностям. Выезжаем на базы перевозчиков, склады, стоянки и парковки для грузовиков, а также на подъезды к трассам S8, S2, S7 и A2. Если водитель стоит на обочине съезда, важно назвать направление, ближайший съезд и есть ли безопасное место для остановки второй машины. Приезд по городу обычно занимает 15–20 минут; до площадки за кольцом время зависит от адреса.</p>
<p>На базе часто мешают узкие проезды между прицепами и закрытые ворота после смены. По телефону просим описать въезд, высоту ворот и где именно стоит тягач. Так водитель не кружит по территории. Если охрана пускает только по списку, предупредите её заранее. Мы не оставляем машину «у шлагбаума на удачу» — лучше сразу согласовать точку встречи.</p>
<h2>Как проходит запуск 12/24V</h2>
<p>У грузовиков сеть чаще 24V, у части машин и спецтехники встречается 12V. Перед подключением уточняем напряжение, смотрим клеммы и нет ли явного повреждения кабеля. Пусковое устройство не заменяет диагностику: если аккумулятор не принимает заряд или стартер неисправен, запуск может не получиться. Тогда честно говорим об этом на месте. Мы не обещаем, что любой севший аккумулятор оживёт с первой попытки.</p>
<p>Водителю не нужно искать легковой кабель и просить соседа по стоянке. Соседская машина редко даёт нужный ток для грузовика, а ошибка с полярностью опасна для электроники. Профессиональное устройство держит пусковой режим и защищает цепь. После запуска просим не глушить двигатель сразу и проверить, заряжается ли сеть на холостых. Если напряжение не растёт, аккумулятор или генератор лучше показать в сервисе уже своим ходом, если машина завелась.</p>
${fig('/assets/gallery/svc3-odpalanie-z-boostera-toyota-noca-innser.jpg', 'Ночной запуск двигателя пусковым устройством под Варшавой', 817, 1024, 'Ночью запуск часто нужен после стоянки с включёнными потребителями')}
<h2>Что сказать при вызове</h2>
<p>Назовите адрес или координаты, марку тягача, напряжение сети если знаете, и сколько машина стояла. Скажите, крутит ли стартер и горит ли панель. Эти детали помогают взять подходящее устройство. Цену запуска грузовика называем по телефону до выезда — фиксированной строки в открытой таблице для этой работы нет. ${contacts('ru')}</p>
<p>Работаем 24/7, включая праздники. Диспетчеры и водители говорят по-польски, украински, русски и английски. Варшава и окрестности. Если после запуска выяснится другая неисправность, водитель решает сам, куда ехать своим ходом. Наша задача на этом выезде — именно запуск двигателя.</p>
<p>Не стоит ждать до утра, если рейс уже сорван: аккумулятор за ночь садится глубже, и утренний запуск становится тяжелее. Один звонок 506-001-057 позволяет понять, успеем ли мы до планового выезда. Ориентир по легковым работам и другим услугам собран на странице ${a(priceHref, PRICE_LABEL.ru)}, а стоимость запуска грузовика всегда подтверждаем отдельно в разговоре.</p>`,
      faq: [
        { q: 'Вы запускаете грузовик на месте?', a: 'Да. Приезжаем с пусковым устройством 12/24V и запускаем двигатель там, где стоит машина.' },
        { q: 'Едете ли на трассы S8, S2, S7 и A2?', a: 'Да, выезжаем на подъезды к этим трассам, а также на базы, склады и стоянки под Варшавой.' },
        { q: 'Сколько стоит прикурить грузовик?', a: 'Цену называем по телефону до выезда. Она зависит от адреса и типа сети 12V или 24V.' },
        { q: 'Что если стартер не крутит совсем?', a: 'Сначала проверяем клеммы и напряжение. Если запуск невозможен, говорим об этом на месте.' },
        { q: 'Можно вызвать ночью?', a: 'Да, работаем 24/7, включая праздники. Приезд по Варшаве обычно 15–20 минут.' },
      ],
    };
  }
  if (lang === 'uk') {
    return {
      title: 'Прикурити вантажівку TIR Варшава 24/7 | 506-001-057 | INNSER',
      h1: 'Прикурити вантажівку TIR Варшава 24/7',
      desc: 'Запуск вантажівки і TIR у Варшаві пусковим пристроєм 12/24V. Виїзд на бази, склади й траси. Ціна за дзвінком. INNSER 24/7.',
      heroAlt: 'Пусковий пристрій для запуску вантажівки — INNSER',
      hero: ['/assets/gallery/svc3-odpalanie-z-boostera-warszawa-innser.jpg', 934, 1024],
      body: `
<p>Прикурити вантажівку або TIR означає запустити двигун пусковим пристроєм. Якщо після морозної ночі чи довгої стоянки стартер крутить слабко, водій лишається на базі, складі або стоянці й не може виїхати в рейс. INNSER приїжджає з пристроєм 12/24V і запускає вантажівку на місці. Загальний виклик легкового евакуатора описаний на сторінці ${a(home.href, home.label)}. Тут ідеться лише про запуск вантажного акумулятора.</p>
<p>Найчастіше телефонують уранці, коли машина простояла ніч із увімкненою пічкою, холодильником кабіни чи габаритами. Другий типовий випадок — довга стоянка на майданчику під Варшавою: акумулятор сідає сам, навіть якщо рейсу не було кілька днів. Третій — виїзд зірвався, бо після короткої зупинки на трасі двигун уже не схоплює. У всіх цих ситуаціях спочатку перевіряємо, чи можна безпечно подати пусковий струм.</p>
${fig('/assets/gallery/odpalanie-auta-boosterem-noco-pomoc-drogowa-warszawa-innser.jpg', 'Пусковий пристрій 12/24V для запуску вантажівки у Варшаві', 768, 1024, 'Пусковий пристрій підключають після перевірки клем і напруги мережі')}
<h2>Куди виїжджаємо запускати вантажівку</h2>
<p>Працюємо по Варшаві та околицях. Виїжджаємо на бази перевізників, склади, стоянки й паркінги для вантажівок, а також на під’їзди до трас S8, S2, S7 і A2. Якщо водій стоїть на узбіччі з’їзду, важливо назвати напрямок, найближчий з’їзд і чи є безпечне місце для другої машини. Приїзд містом зазвичай 15–20 хвилин; до майданчика за кільцем час залежить від адреси.</p>
<p>На базі часто заважають вузькі проїзди між причепами і зачинені ворота після зміни. Телефоном просимо описати в’їзд, висоту воріт і де саме стоїть тягач. Так водій не кружляє територією. Якщо охорона пускає лише за списком, попередьте її заздалегідь. Краще одразу узгодити точку зустрічі.</p>
<h2>Як відбувається запуск 12/24V</h2>
<p>У вантажівок мережа частіше 24V, у частини машин трапляється 12V. Перед підключенням уточнюємо напругу, дивимося клеми і чи немає явного пошкодження кабелю. Пусковий пристрій не замінює діагностику: якщо акумулятор не приймає заряд або стартер несправний, запуск може не вдатися. Тоді чесно кажемо про це на місці.</p>
<p>Водієві не треба шукати легковий кабель і просити сусіда по стоянці. Сусідня машина рідко дає потрібний струм для вантажівки, а помилка з полярністю небезпечна для електроніки. Після запуску просимо не глушити двигун одразу і перевірити, чи заряджається мережа на холостих. Якщо напруга не росте, акумулятор або генератор варто показати в сервісі вже своїм ходом, якщо машина завелася.</p>
${fig('/assets/gallery/svc3-odpalanie-z-boostera-toyota-noca-innser.jpg', 'Нічний запуск двигуна пусковим пристроєм під Варшавою', 817, 1024, 'Уночі запуск часто потрібен після стоянки з увімкненими споживачами')}
<h2>Що сказати під час виклику</h2>
<p>Назвіть адресу або координати, марку тягача, напругу мережі якщо знаєте, і скільки машина стояла. Скажіть, чи крутить стартер і чи світиться панель. Ці деталі допомагають взяти відповідний пристрій. Ціну запуску вантажівки називаємо телефоном до виїзду — окремого рядка у відкритій таблиці для цієї роботи немає. ${contacts('uk')}</p>
<p>Працюємо 24/7, включно зі святами. Диспетчери й водії говорять польською, українською, російською та англійською. Варшава та околиці. Якщо після запуску виявиться інша несправність, водій сам вирішує, куди їхати своїм ходом. Наше завдання на цьому виїзді — саме запуск двигуна.</p>
<p>Не варто чекати до ранку, якщо рейс уже зірваний: за ніч акумулятор сідає глибше. Один дзвінок 506-001-057 дозволяє зрозуміти, чи встигнемо до планового виїзду. Орієнтир щодо легкових робіт зібраний на сторінці ${a(priceHref, PRICE_LABEL.uk)}, а вартість запуску вантажівки завжди підтверджуємо окремо в розмові.</p>`,
      faq: [
        { q: 'Ви запускаєте вантажівку на місці?', a: 'Так. Приїжджаємо з пусковим пристроєм 12/24V і запускаємо двигун там, де стоїть машина.' },
        { q: 'Чи їдете на траси S8, S2, S7 і A2?', a: 'Так, виїжджаємо на під’їзди до цих трас, а також на бази, склади й стоянки під Варшавою.' },
        { q: 'Скільки коштує прикурити вантажівку?', a: 'Ціну називаємо телефоном до виїзду. Вона залежить від адреси та мережі 12V або 24V.' },
        { q: 'Що як стартер зовсім не крутить?', a: 'Спочатку перевіряємо клеми й напругу. Якщо запуск неможливий, кажемо про це на місці.' },
        { q: 'Чи можна викликати вночі?', a: 'Так, працюємо 24/7, включно зі святами. Приїзд Варшавою зазвичай 15–20 хвилин.' },
      ],
    };
  }
  if (lang === 'pl') {
    return {
      title: 'Odpalanie ciężarówek TIR Warszawa 24h | Pomoc drogowa TIR | 506-001-057 | INNSER',
      h1: 'Odpalanie ciężarówek TIR Warszawa 24h',
      desc: 'Odpalanie ciężarówek i TIR w Warszawie boosterem 12/24V. Dojazd na bazy, magazyny i trasy. Cena przez telefon. INNSER 24h.',
      heroAlt: 'Booster do odpalenia ciężarówki — INNSER Warszawa',
      hero: ['/assets/gallery/svc3-odpalanie-z-boostera-warszawa-innser.jpg', 934, 1024],
      body: `
<p>Odpalanie ciężarówek TIR to uruchomienie silnika boosterem, gdy po mroźnej nocy albo długim postoju rozrusznik kręci słabo. Kierowca zostaje na bazie, magazynie albo parkingu i nie może wyjechać w trasę. INNSER przyjeżdża z urządzeniem 12/24V i odpala ciężarówkę na miejscu. Ogólne wezwanie pomocy do auta osobowego opisuje strona ${a(home.href, home.label)}. Tutaj chodzi wyłącznie o rozruch akumulatora ciężarowego.</p>
<p>Najczęściej dzwonią rano, gdy pojazd stał noc z włączonym ogrzewaniem kabiny, lodówką albo światłami. Drugi typowy przypadek to długi postój na placu pod Warszawą: akumulator siada sam, nawet gdy kursu nie było od kilku dni. Trzeci — wyjazd się nie udał, bo po krótkim postoju przy trasie silnik już nie łapie. W każdej z tych sytuacji najpierw sprawdzamy, czy da się bezpiecznie podać prąd rozruchowy.</p>
${fig('/assets/gallery/odpalanie-auta-boosterem-noco-pomoc-drogowa-warszawa-innser.jpg', 'Booster 12/24V do odpalenia ciężarówki w Warszawie', 768, 1024, 'Booster podłączamy po sprawdzeniu klem i napięcia instalacji')}
<h2>Gdzie dojeżdżamy odpalić ciężarówkę</h2>
<p>Działamy w Warszawie i okolicach. Dojeżdżamy na bazy przewoźników, magazyny, parkingi dla ciężarówek oraz na dojazdy do tras S8, S2, S7 i A2. Jeśli kierowca stoi na poboczu zjazdu, ważny jest kierunek, najbliższy zjazd i czy jest bezpieczne miejsce dla drugiego auta. Dojazd w mieście trwa zwykle 15–20 minut; na plac za obwodnicą czas zależy od adresu.</p>
<p>Na bazie przeszkadzają wąskie przejazdy między naczepami i zamknięta brama po zmianie. Przez telefon prosimy opisać wjazd, wysokość bramy i gdzie dokładnie stoi ciągnik. Kierowca nie krąży wtedy po placu. Jeśli ochrona wpuszcza tylko z listy, uprzedź ją wcześniej. Lepiej od razu ustalić punkt spotkania.</p>
<h2>Jak wygląda rozruch 12/24V</h2>
<p>W ciężarówkach instalacja ma najczęściej 24V, w części pojazdów zdarza się 12V. Przed podłączeniem ustalamy napięcie, oglądamy klemy i czy przewód nie jest uszkodzony. Booster nie zastępuje diagnostyki: gdy akumulator nie przyjmuje ładunku albo rozrusznik jest uszkodzony, odpalenie może się nie udać. Mówimy o tym wprost na miejscu.</p>
<p>Kierowca nie musi szukać kabli od auta osobowego i prosić sąsiada z parkingu. Sąsiedni pojazd rzadko daje prąd potrzebny ciężarówce, a pomyłka z biegunami jest groźna dla elektroniki. Po rozruchu prosimy nie gasić silnika od razu i sprawdzić, czy instalacja ładuje na wolnych obrotach. Jeśli napięcie nie rośnie, akumulator albo alternator warto pokazać w serwisie już o własnych siłach, o ile silnik zapalił.</p>
${fig('/assets/gallery/svc3-odpalanie-z-boostera-toyota-noca-innser.jpg', 'Nocne odpalanie silnika boosterem pod Warszawą', 817, 1024, 'Nocą rozruch często jest potrzebny po postoju z włączonymi odbiornikami')}
<h2>Co powiedzieć przy wezwaniu</h2>
<p>Podaj adres albo współrzędne, markę ciągnika, napięcie instalacji jeśli je znasz i jak długo pojazd stał. Powiedz, czy rozrusznik kręci i czy świeci się deska. Te szczegóły pomagają zabrać właściwe urządzenie. Cenę odpalenia ciężarówki podajemy przez telefon przed wyjazdem — nie ma jej w otwartej tabeli. ${contacts('pl')}</p>
<p>Działamy 24h, także w święta. Dyspozytorzy i kierowcy mówią po polsku, ukraińsku, rosyjsku i angielsku. Warszawa i okolice. Jeśli po rozruchu wyjdzie inna usterka, kierowca sam decyduje, dokąd jechać o własnych siłach. Naszym zadaniem na tym wyjeździe jest właśnie uruchomienie silnika.</p>
<p>Nie warto czekać do rana, gdy kurs już przepadł: przez noc akumulator siada głębiej. Jeden telefon 506-001-057 pozwala ocenić, czy zdążymy przed planowanym wyjazdem. Orientacyjne stawki innych usług są na stronie ${a(priceHref, PRICE_LABEL.pl)}, a koszt odpalenia ciężarówki zawsze potwierdzamy osobno w rozmowie.</p>`,
      faq: [
        { q: 'Czy odpalacie ciężarówkę na miejscu?', a: 'Tak. Przyjeżdżamy z boosterem 12/24V i uruchamiamy silnik tam, gdzie stoi pojazd.' },
        { q: 'Czy dojeżdżacie na S8, S2, S7 i A2?', a: 'Tak, dojeżdżamy na dojazdy do tych tras oraz na bazy, magazyny i parkingi pod Warszawą.' },
        { q: 'Ile kosztuje odpalenie ciężarówki?', a: 'Cenę podajemy przez telefon przed wyjazdem. Zależy od adresu i instalacji 12V albo 24V.' },
        { q: 'Co jeśli rozrusznik wcale nie kręci?', a: 'Najpierw sprawdzamy klemy i napięcie. Jeśli rozruch jest niemożliwy, mówimy o tym na miejscu.' },
        { q: 'Czy można wezwać w nocy?', a: 'Tak, działamy 24h, także w święta. Dojazd po Warszawie trwa zwykle 15–20 minut.' },
      ],
    };
  }
  return {
    title: 'Truck & TIR Jump Start Warsaw 24/7 | 506-001-057 | INNSER',
    h1: 'Truck & TIR Jump Start Warsaw 24/7',
    desc: 'Jump start for trucks and TIR units in Warsaw with a 12/24V booster. Call-outs to yards, warehouses and routes. Price by phone. INNSER 24/7.',
    heroAlt: 'Booster used to jump-start a truck — INNSER Warsaw',
    hero: ['/assets/gallery/svc3-odpalanie-z-boostera-warszawa-innser.jpg', 934, 1024],
    body: `
<p>A truck or TIR jump start means starting the engine with a booster when a cold night or a long stand has left the starter turning slowly. The driver is stuck at a yard, warehouse or truck park and cannot leave for the run. INNSER arrives with a 12/24V booster and starts the truck where it stands. The general call for a passenger-car tow is described on the ${a(home.href, home.label)} page. This page covers only the starting of a truck battery.</p>
<p>Most calls come in the morning, after the cab heater, fridge or marker lights stayed on overnight. Another common case is a long stand on a yard outside Warsaw: the battery drops even if there has been no trip for several days. A third case is a departure that fails because the engine will not catch after a short stop near the route. In each of these situations we first check whether starting current can be applied safely.</p>
${fig('/assets/gallery/odpalanie-auta-boosterem-noco-pomoc-drogowa-warszawa-innser.jpg', '12/24V booster for a truck jump start in Warsaw', 768, 1024, 'The booster is connected after the terminals and system voltage are checked')}
<h2>Where we go to start a truck</h2>
<p>We cover Warsaw and the surrounding area. We go to carrier yards, warehouses, truck parks and the approaches to the S8, S2, S7 and A2 routes. If the driver is on the shoulder of an exit, the direction, the nearest junction and a safe place for a second vehicle all matter. Arrival in the city is usually 15–20 minutes; a yard beyond the ring depends on the address.</p>
<p>On a yard the narrow lanes between trailers and a closed gate after the shift often get in the way. On the phone we ask for the entrance, the gate height and exactly where the tractor is standing. That way the driver does not circle the site. If security admits vehicles only from a list, tell them in advance. It is better to agree the meeting point at once.</p>
<h2>How a 12/24V start is done</h2>
<p>Truck systems are most often 24V; some vehicles use 12V. Before connecting we confirm the voltage, look at the terminals and check that the cable is not obviously damaged. A booster is not a diagnosis: if the battery will not take a charge or the starter is faulty, the start may fail. We say so on the spot.</p>
<p>The driver does not need to borrow passenger-car leads from a neighbour on the park. A neighbouring vehicle rarely supplies the current a truck needs, and a polarity mistake is dangerous for the electronics. After the start we ask the driver not to switch the engine off at once and to check that the system charges at idle. If the voltage does not rise, the battery or alternator should be shown to a workshop under the truck’s own power, provided the engine started.</p>
${fig('/assets/gallery/svc3-odpalanie-z-boostera-toyota-noca-innser.jpg', 'Night engine start with a booster outside Warsaw', 817, 1024, 'At night a start is often needed after a stand with consumers left on')}
<h2>What to say when you call</h2>
<p>Give the address or coordinates, the tractor make, the system voltage if you know it, and how long the vehicle has stood. Say whether the starter turns and whether the dashboard lights up. Those details help us bring the right unit. We quote the truck jump start by phone before dispatch — this job is not a line in the open table. ${contacts('en')}</p>
<p>We work 24/7, including public holidays. Dispatchers and drivers speak Polish, Ukrainian, Russian and English. Warsaw and the surrounding area. If another fault appears after the start, the driver decides where to go under the vehicle’s own power. Our task on this call is the engine start itself.</p>
<p>Do not wait until morning if the run is already lost. Call 506-001-057. The jump-start price is confirmed by phone. Other figures are on the ${a(priceHref, PRICE_LABEL.en)} page.</p>`,
    faq: [
      { q: 'Do you start the truck where it stands?', a: 'Yes. We arrive with a 12/24V booster and start the engine at the vehicle.' },
      { q: 'Do you go to the S8, S2, S7 and A2 routes?', a: 'Yes. We cover the approaches to those routes, plus yards, warehouses and truck parks around Warsaw.' },
      { q: 'What does a truck jump start cost?', a: 'We quote it by phone before dispatch. The amount depends on the address and whether the system is 12V or 24V.' },
      { q: 'What if the starter does not turn at all?', a: 'We first check the terminals and voltage. If a start is not possible, we say so on site.' },
      { q: 'Can I call at night?', a: 'Yes. We work 24/7, including holidays. Arrival in Warsaw is usually 15–20 minutes.' },
    ],
  };
}

function nightCopy(lang) {
  const home = HOME_SVC[lang];
  const priceHref = `/${lang}/${PRICES[lang]}/`;
  if (lang === 'ru') {
    return {
      title: 'Эвакуатор ночью Варшава 24/7 | 506-001-057 | INNSER',
      h1: 'Эвакуатор ночью Варшава 24/7',
      desc: 'Эвакуатор ночью в Варшаве: круглосуточно и в праздники, приезд 15–20 минут. Ночная доплата называется до выезда. INNSER.',
      heroAlt: 'Эвакуатор ночью на трассе под Варшавой — лавета INNSER',
      hero: ['/assets/gallery/pomoc-drogowa-noca-na-trasie-laweta-innser-warszawa-innser.jpg', 768, 1024],
      body: `
<p>Эвакуатор ночью нужен, когда поломка не ждёт утра. Диспетчер INNSER отвечает круглосуточно, включая праздники, и отправляет машину сразу после согласования адреса. По Варшаве приезд обычно занимает 15–20 минут. Общий порядок вызова легкового эвакуатора есть на странице ${a(home.href, home.label)}. Здесь — именно ночной выезд: что происходит после 22:00, какие ситуации повторяются и что сделать до приезда.</p>
<p>С 22:00 до 07:00 действует ночная доплата 50–100 zł. Её называем при расчёте, до выезда, вместе с основной суммой. Днём этой доплаты нет. Остальные условия те же: цена известна заранее, скрытых строк нет. Ориентиры по услугам собраны на странице ${a(priceHref, PRICE_LABEL.ru)}. Ночью особенно важно не торговаться на обочине — поэтому сумму фиксируем в разговоре.</p>
${fig('/assets/gallery/laweta-innser-na-trasie-noca-holowanie-24-7-warszawa-innser.jpg', 'Лавета INNSER ночью на трассе — эвакуатор Варшава 24/7', 1024, 768, 'Ночной выезд на трассу после остановки легкового автомобиля')}
<h2>Типичные ночные ситуации</h2>
<p>Первая — сел аккумулятор. После короткой поездки и долгой стоянки у дома или у клуба машина не заводится. Иногда достаточно запуска на месте. Если стартер молчит или после запуска двигатель снова глохнет, нужна перевозка. Вторая — авария или поломка на трассе. Ночью поток реже, но скорость выше, и стоять на полосе опасно. Третья — захлопнулись ключи: водитель вышел заплатить за парковку или закрыл дверь с ключом внутри. Для каждой ситуации свой порядок, и диспетчер уточняет его до выезда.</p>
<p>Ночью сложнее найти точный адрес. Двор без таблички, съезд без освещения, паркинг с несколькими въездами — всё это затягивает поиск. Лучше прислать геометку и коротко описать ориентир: цвет ворот, номер корпуса, название заправки. Водители говорят по-польски, украински, русски и английски, поэтому описание можно дать на удобном языке. Варшава и окрестности, один номер 506-001-057.</p>
<h2>Что делать до приезда</h2>
<p>Включите аварийную сигнализацию. Если стоите на трассе и это безопасно, выставьте знак аварийной остановки и отойдите за ограждение. Не стойте между машиной и потоком. Подготовьте документы и ключи, если они при вас. Сфотографируйте положение авто, если была авария. Сообщите, заблокированы ли колёса и можно ли включить нейтраль. Эти сведения нужны, чтобы водитель сразу взял подходящий способ погрузки.</p>
<p>Не пытайтесь чинить электрику на мокрой обочине и не оставляйте детей или животных в салоне, если машину будут грузить. Если ждёте на подземном паркинге, поднимитесь к въезду и встретьте эвакуатор — так проще найти уровень. Ночью охрана часто закрывает ворота; предупредите её, что приедет помощь. Пока ждёте, оставайтесь на связи: водитель может перезвонить, если въезд перекрыт.</p>
${fig('/assets/gallery/svc1-laweta-noca-skoda-warszawa-innser.jpg', 'Погрузка легкового авто ночью — эвакуатор INNSER Варшава', 1024, 654, 'Ночная погрузка легкового автомобиля на платформу')}
<h2>Как проходит ночной вызов</h2>
<p>${contacts('ru')} Назовите адрес, что случилось и куда везти машину, если она не поедет сама. Диспетчер называет время и сумму с учётом ночной доплаты. После согласования водитель выезжает. На месте ещё раз сверяем условия. Если описание совпало, работа идёт по названной цене. Если открылось новое обстоятельство, доплату говорим до начала погрузки.</p>
<p>Праздники не меняют порядок. Новый год, длинные выходные и ночь после городского мероприятия — телефон тот же. Очередь может быть длиннее, поэтому лучше звонить сразу, а не ждать, пока поток на трассе станет плотнее. Мы говорим реальное время, а не обещаем минуты, которых нет.</p>
<p>Эвакуатор ночью в Варшаве — это обычный выезд в неудобный час, а не отдельная «ночная служба» с другим прайсом на всё. Меняется только понятная доплата 50–100 zł с 22:00 до 07:00. Остальное решается так же, как днём: адрес, состояние машины, безопасная погрузка и доставка туда, куда вы сказали. INNSER, 506-001-057.</p>`,
      faq: [
        { q: 'Работаете ли ночью и в праздники?', a: 'Да, круглосуточно, включая праздники. Диспетчер отвечает и отправляет машину после согласования адреса.' },
        { q: 'Какая ночная доплата?', a: 'С 22:00 до 07:00 добавляется 50–100 zł. Сумму называем до выезда.' },
        { q: 'Сколько ждать ночью?', a: 'По Варшаве обычно 15–20 минут. Точное время зависит от адреса и загрузки.' },
        { q: 'Что сделать до приезда на трассе?', a: 'Включить аварийку, по возможности выставить знак и отойти за ограждение. Не стоять в полосе движения.' },
        { q: 'Поможете, если сел аккумулятор ночью?', a: 'Да. Сначала оцениваем, можно ли запустить двигатель. Если нет — согласуем перевозку.' },
      ],
    };
  }
  if (lang === 'uk') {
    return {
      title: 'Евакуатор вночі Варшава 24/7 | 506-001-057 | INNSER',
      h1: 'Евакуатор вночі Варшава 24/7',
      desc: 'Евакуатор вночі у Варшаві: цілодобово і у свята, приїзд 15–20 хвилин. Нічну доплату називаємо до виїзду. INNSER.',
      heroAlt: 'Евакуатор вночі на трасі під Варшавою — лафета INNSER',
      hero: ['/assets/gallery/pomoc-drogowa-noca-na-trasie-laweta-innser-warszawa-innser.jpg', 768, 1024],
      body: `
<p>Евакуатор вночі потрібен, коли поломка не чекає ранку. Диспетчер INNSER відповідає цілодобово, включно зі святами, і відправляє машину одразу після узгодження адреси. Варшавою приїзд зазвичай займає 15–20 хвилин. Загальний порядок виклику легкового евакуатора є на сторінці ${a(home.href, home.label)}. Тут — саме нічний виїзд: що відбувається після 22:00, які ситуації повторюються і що зробити до приїзду.</p>
<p>З 22:00 до 07:00 діє нічна доплата 50–100 zł. Її називаємо під час розрахунку, до виїзду, разом з основною сумою. Удень цієї доплати немає. Решта умов ті самі: ціна відома заздалегідь, прихованих рядків немає. Орієнтири щодо послуг зібрані на сторінці ${a(priceHref, PRICE_LABEL.uk)}. Уночі особливо важливо не торгуватися на узбіччі — тому суму фіксуємо в розмові.</p>
${fig('/assets/gallery/laweta-innser-na-trasie-noca-holowanie-24-7-warszawa-innser.jpg', 'Лафета INNSER вночі на трасі — евакуатор Варшава 24/7', 1024, 768, 'Нічний виїзд на трасу після зупинки легкового авто')}
<h2>Типові нічні ситуації</h2>
<p>Перша — сів акумулятор. Після короткої поїздки і довгої стоянки біля дому чи клубу машина не заводиться. Іноді досить запуску на місці. Якщо стартер мовчить або після запуску двигун знову глухне, потрібне перевезення. Друга — аварія або поломка на трасі. Уночі потік рідший, але швидкість вища, і стояти на смузі небезпечно. Третя — зачинилися ключі: водій вийшов або закрив двері з ключем усередині. Для кожної ситуації свій порядок, і диспетчер уточнює його до виїзду.</p>
<p>Уночі важче знайти точну адресу. Двір без таблички, з’їзд без освітлення, паркінг із кількома в’їздами — усе це затягує пошук. Краще надіслати геомітку і коротко описати орієнтир: колір воріт, номер корпусу, назву заправки. Водії говорять польською, українською, російською та англійською, тож опис можна дати зручною мовою. Варшава та околиці, один номер 506-001-057.</p>
<h2>Що зробити до приїзду</h2>
<p>Увімкніть аварійну сигналізацію. Якщо стоїте на трасі і це безпечно, виставте знак аварійної зупинки й відійдіть за огорожу. Не стійте між машиною і потоком. Підготуйте документи й ключі, якщо вони при вас. Сфотографуйте положення авто, якщо була аварія. Повідомте, чи заблоковані колеса і чи можна увімкнути нейтраль. Ці відомості потрібні, щоб водій одразу взяв відповідний спосіб навантаження.</p>
<p>Не намагайтеся лагодити електрику на мокрому узбіччі і не лишайте дітей чи тварин у салоні, якщо машину вантажитимуть. Якщо чекаєте на підземному паркінгу, підніміться до в’їзду і зустріньте евакуатор. Уночі охорона часто зачиняє ворота; попередьте її, що приїде допомога. Поки чекаєте, лишайтеся на зв’язку: водій може передзвонити, якщо в’їзд перекритий.</p>
${fig('/assets/gallery/svc1-laweta-noca-skoda-warszawa-innser.jpg', 'Навантаження легкового авто вночі — евакуатор INNSER Варшава', 1024, 654, 'Нічне навантаження легкового авто на платформу')}
<h2>Як проходить нічний виклик</h2>
<p>${contacts('uk')} Назвіть адресу, що сталося і куди везти машину, якщо вона не поїде сама. Диспетчер називає час і суму з урахуванням нічної доплати. Після узгодження водій виїжджає. На місці ще раз звіряємо умови. Якщо опис збігся, робота йде за названою ціною. Якщо відкрилася нова обставина, доплату кажемо до початку навантаження.</p>
<p>Свята не змінюють порядок. Новий рік, довгі вихідні і ніч після міської події — телефон той самий. Черга може бути довшою, тому краще телефонувати одразу. Ми кажемо реальний час, а не обіцяємо хвилини, яких немає.</p>
<p>Евакуатор вночі у Варшаві — це звичайний виїзд у незручну годину, а не окрема служба з іншим прайсом на все. Змінюється лише зрозуміла доплата 50–100 zł з 22:00 до 07:00. Решта вирішується так само, як удень: адреса, стан машини, безпечне навантаження і доставка туди, куди ви сказали. INNSER, 506-001-057.</p>`,
      faq: [
        { q: 'Чи працюєте вночі та у свята?', a: 'Так, цілодобово, включно зі святами. Диспетчер відповідає і відправляє машину після узгодження адреси.' },
        { q: 'Яка нічна доплата?', a: 'З 22:00 до 07:00 додається 50–100 zł. Суму називаємо до виїзду.' },
        { q: 'Скільки чекати вночі?', a: 'Варшавою зазвичай 15–20 хвилин. Точний час залежить від адреси і завантаження.' },
        { q: 'Що зробити до приїзду на трасі?', a: 'Увімкнути аварійку, за можливості виставити знак і відійти за огорожу.' },
        { q: 'Чи допоможете, якщо вночі сів акумулятор?', a: 'Так. Спочатку оцінюємо, чи можна запустити двигун. Якщо ні — узгоджуємо перевезення.' },
      ],
    };
  }
  if (lang === 'pl') {
    return {
      title: 'Nocna pomoc drogowa Warszawa 24h | 506-001-057 | INNSER',
      h1: 'Nocna pomoc drogowa Warszawa 24h',
      desc: 'Nocna pomoc drogowa w Warszawie: całodobowo i w święta, dojazd 15–20 minut. Dopłatę nocną podajemy przed wyjazdem. INNSER.',
      heroAlt: 'Nocna pomoc drogowa na trasie pod Warszawą — laweta INNSER',
      hero: ['/assets/gallery/pomoc-drogowa-noca-na-trasie-laweta-innser-warszawa-innser.jpg', 768, 1024],
      body: `
<p>Nocna pomoc drogowa jest potrzebna wtedy, gdy awaria nie poczeka do rana. Dyspozytor INNSER odbiera całodobowo, także w święta, i wysyła auto zaraz po ustaleniu adresu. Po Warszawie dojazd trwa zwykle 15–20 minut. Ogólny opis wezwania jest na stronie ${a(home.href, home.label)}. Tutaj chodzi wyłącznie o wyjazd nocny: co dzieje się po 22:00, jakie sytuacje się powtarzają i co zrobić przed przyjazdem.</p>
<p>Od 22:00 do 07:00 obowiązuje dopłata nocna 50–100 zł. Podajemy ją przy wycenie, przed wyjazdem, razem z kwotą podstawową. W dzień tej dopłaty nie ma. Pozostałe warunki są te same: cena znana z góry, bez ukrytych pozycji. Orientacyjne stawki są na stronie ${a(priceHref, PRICE_LABEL.pl)}. W nocy szczególnie nie warto targować się na poboczu, dlatego kwotę ustalamy w rozmowie.</p>
${fig('/assets/gallery/laweta-innser-na-trasie-noca-holowanie-24-7-warszawa-innser.jpg', 'Laweta INNSER nocą na trasie — pomoc drogowa Warszawa 24h', 1024, 768, 'Nocny wyjazd na trasę po zatrzymaniu auta osobowego')}
<h2>Typowe nocne sytuacje</h2>
<p>Pierwsza — rozładowany akumulator. Po krótkiej jeździe i długim postoju pod domem albo klubem auto nie odpala. Czasem wystarczy rozruch na miejscu. Jeśli rozrusznik milczy albo silnik gaśnie zaraz po odpaleniu, potrzebny jest transport. Druga — kolizja albo awaria na trasie. W nocy ruch jest mniejszy, ale prędkość wyższa i stanie na pasie jest niebezpieczne. Trzecia — zatrzaśnięte kluczyki. Dla każdej sytuacji jest inna kolejność i dyspozytor ustala ją przed wyjazdem.</p>
<p>W nocy trudniej trafić pod dokładny adres. Podwórko bez tabliczki, zjazd bez światła, parking z kilkoma wjazdami — to wydłuża szukanie. Lepiej wysłać pinezkę i krótko opisać punkt: kolor bramy, numer klatki, nazwę stacji. Kierowcy mówią po polsku, ukraińsku, rosyjsku i angielsku, więc opis można podać w wygodnym języku. Warszawa i okolice, jeden numer 506-001-057.</p>
<h2>Co zrobić przed przyjazdem</h2>
<p>Włącz światła awaryjne. Jeśli stoisz na trasie i jest to bezpieczne, ustaw trójkąt i zejdź za barierę. Nie stój między autem a ruchem. Przygotuj dokumenty i kluczyki, jeśli są przy Tobie. Zrób zdjęcia ustawienia auta, jeśli była kolizja. Powiedz, czy koła są zablokowane i czy da się wrzucić luz. Te informacje są potrzebne, żeby kierowca od razu dobrał sposób załadunku.</p>
<p>Nie naprawiaj elektryki na mokrym poboczu i nie zostawiaj dzieci ani zwierząt w kabinie, jeśli auto będzie ładowane. Jeśli czekasz na parkingu podziemnym, wyjdź do wjazdu i spotkaj lawetę. W nocy ochrona często zamyka bramę; uprzedź ją, że przyjedzie pomoc. Podczas oczekiwania zostań pod telefonem: kierowca może oddzwonić, gdy wjazd jest zastawiony.</p>
${fig('/assets/gallery/svc1-laweta-noca-skoda-warszawa-innser.jpg', 'Załadunek auta osobowego nocą — INNSER Warszawa', 1024, 654, 'Nocny załadunek auta osobowego na platformę')}
<h2>Jak wygląda nocne wezwanie</h2>
<p>${contacts('pl')} Podaj adres, co się stało i dokąd zawieźć auto, jeśli samo nie pojedzie. Dyspozytor podaje czas i kwotę z dopłatą nocną. Po akceptacji kierowca wyjeżdża. Na miejscu jeszcze raz sprawdzamy warunki. Jeśli opis się zgadza, praca idzie po podanej cenie. Gdy wyjdzie nowa okoliczność, dopłatę mówimy przed załadunkiem.</p>
<p>Święta nie zmieniają kolejności. Sylwester, długi weekend i noc po imprezie w mieście — telefon jest ten sam. Kolejka może być dłuższa, dlatego lepiej dzwonić od razu. Podajemy realny czas, a nie minuty, których nie ma.</p>
<p>Nocna pomoc drogowa w Warszawie to zwykły wyjazd o niewygodnej godzinie, a nie osobna służba z innym cennikiem na wszystko. Zmienia się tylko jasna dopłata 50–100 zł od 22:00 do 07:00. Reszta wygląda jak w dzień: adres, stan auta, bezpieczny załadunek i dojazd tam, gdzie wskażesz. INNSER, 506-001-057.</p>`,
      faq: [
        { q: 'Czy działacie w nocy i w święta?', a: 'Tak, całodobowo, także w święta. Dyspozytor odbiera i wysyła auto po ustaleniu adresu.' },
        { q: 'Jaka jest dopłata nocna?', a: 'Od 22:00 do 07:00 dochodzi 50–100 zł. Kwotę podajemy przed wyjazdem.' },
        { q: 'Ile czeka się w nocy?', a: 'Po Warszawie zwykle 15–20 minut. Dokładny czas zależy od adresu i ruchu.' },
        { q: 'Co zrobić przed przyjazdem na trasie?', a: 'Włączyć awaryjne, w miarę możliwości ustawić trójkąt i zejść za barierę.' },
        { q: 'Pomożecie, gdy w nocy padnie akumulator?', a: 'Tak. Najpierw oceniamy, czy da się odpalić silnik. Jeśli nie, ustalamy transport.' },
      ],
    };
  }
  return {
    title: 'Night Tow Truck Warsaw 24/7 | 506-001-057 | INNSER',
    h1: 'Night Tow Truck Warsaw 24/7',
    desc: 'Night tow truck in Warsaw, available around the clock and on holidays, with arrival usually in 15–20 minutes. The night extra is named before dispatch.',
    heroAlt: 'Night tow truck on a route outside Warsaw — INNSER flatbed',
    hero: ['/assets/gallery/pomoc-drogowa-noca-na-trasie-laweta-innser-warszawa-innser.jpg', 768, 1024],
    body: `
<p>A night tow truck is needed when a breakdown will not wait until morning. The INNSER dispatcher answers around the clock, including holidays, and sends a vehicle as soon as the address is agreed. Arrival in Warsaw is usually 15–20 minutes. The general call procedure is on the ${a(home.href, home.label)} page. This page covers the night call itself: what changes after 22:00, which situations repeat, and what to do before we arrive.</p>
<p>From 22:00 to 07:00 a night extra of 50–100 zł applies. We name it when we quote, before dispatch, together with the base amount. There is no such extra during the day. The other terms stay the same: the price is known in advance, with no hidden lines. Guide figures are on the ${a(priceHref, PRICE_LABEL.en)} page. At night it is especially unhelpful to bargain on the shoulder, so the amount is fixed in the conversation.</p>
${fig('/assets/gallery/laweta-innser-na-trasie-noca-holowanie-24-7-warszawa-innser.jpg', 'INNSER flatbed at night on a route — tow truck Warsaw 24/7', 1024, 768, 'Night call-out to a route after a passenger car has stopped')}
<h2>Typical night situations</h2>
<p>The first is a flat battery. After a short drive and a long stand outside a home or a club, the car will not start. Sometimes a jump start on the spot is enough. If the starter stays silent, or the engine dies again after a start, the car needs moving. The second is a crash or breakdown on a route. Traffic is lighter at night, but speeds are higher and standing in a lane is dangerous. The third is a key locked inside. Each situation has its own order, and the dispatcher settles it before dispatch.</p>
<p>At night an exact address is harder to find. A courtyard without a sign, an unlit exit, a car park with several entrances — all of that slows the search. Send a map pin and a short landmark: the colour of the gate, the building number, the name of the fuel station. Drivers speak Polish, Ukrainian, Russian and English, so the description can be given in the language that is easiest. Warsaw and the surrounding area, one number: 506-001-057.</p>
<h2>What to do before we arrive</h2>
<p>Switch on the hazard lights. If you are on a route and it is safe, place the warning triangle and step behind the barrier. Do not stand between the car and the traffic. Have documents and keys ready if they are with you. Photograph the position of the car if there was a crash. Say whether the wheels are locked and whether neutral can be selected. The driver needs that to choose the loading method at once.</p>
<p>Do not try to repair electrics on a wet shoulder, and do not leave children or animals in the cabin if the car will be loaded. If you are waiting in an underground car park, go up to the entrance and meet the truck. At night security often locks the gate; tell them help is coming. Stay reachable while you wait: the driver may call back if the entrance is blocked.</p>
${fig('/assets/gallery/svc1-laweta-noca-skoda-warszawa-innser.jpg', 'Loading a passenger car at night — INNSER Warsaw', 1024, 654, 'Night loading of a passenger car onto the platform')}
<h2>How a night call works</h2>
<p>${contacts('en')} Give the address, what happened, and where the car should go if it cannot move. The dispatcher names the time and the amount including the night extra. After you accept, the driver leaves. On site we check the conditions again. If the description matches, the work follows the quoted price. If something new appears, we name the extra before loading starts.</p>
<p>Holidays use the same number. We give a real arrival time.</p>
<p>A night tow truck in Warsaw is an ordinary call at an inconvenient hour. Only the extra of 50–100 zł from 22:00 to 07:00 changes. INNSER, 506-001-057.</p>`,
    faq: [
      { q: 'Do you work at night and on holidays?', a: 'Yes, around the clock, including holidays. The dispatcher answers and sends a vehicle after the address is agreed.' },
      { q: 'What is the night extra?', a: 'From 22:00 to 07:00 we add 50–100 zł. We name the amount before dispatch.' },
      { q: 'How long is the wait at night?', a: 'In Warsaw usually 15–20 minutes. The exact time depends on the address and traffic.' },
      { q: 'What should I do on a route before you arrive?', a: 'Switch on the hazards, place the triangle if it is safe, and step behind the barrier.' },
      { q: 'Can you help if the battery dies at night?', a: 'Yes. We first judge whether the engine can be started. If not, we agree the tow.' },
    ],
  };
}

function districtCopy(id) {
  const priceHref = '/pl/pomoc-drogowa-warszawa-cena/';
  if (id === 'xl-lock-wola') {
    return {
      title: 'Awaryjne otwieranie samochodu Wola 24h | 506-001-057 | INNSER',
      h1: 'Awaryjne otwieranie samochodu Wola 24h',
      desc: 'Awaryjne otwieranie samochodu na Woli bez uszkodzeń. Dojazd 15–20 min, praca 24h. INNSER, 506-001-057.',
      heroAlt: 'Awaryjne otwieranie samochodu na Woli — INNSER',
      hero: ['/assets/gallery/svc5-awaryjne-otwieranie-auta-warszawa-innser.jpg', 873, 1024],
      districtHref: '/pl/dzielnice/wola/',
      districtLabel: 'pomoc drogowa Wola',
      svcHref: '/pl/svc5/',
      svcLabel: 'awaryjne otwieranie auta',
      body: `
<p>Awaryjne otwieranie samochodu na Woli zaczyna się od telefonu, a nie od szarpania klamką. Kluczyki zostają w stacyjce przy Wola Park, na parkingu podziemnym Browarów Warszawskich albo pod biurowcem przy Rondzie Daszyńskiego. INNSER dojeżdża i otwiera auto bez uszkodzeń. Ogólny opis usługi jest na stronie ${a('/pl/svc5/', 'awaryjne otwieranie auta')}, a szerszy kontekst wyjazdu — przy ${a('/pl/svc1/', 'pomoc drogowa Warszawa')}. Ta strona dotyczy wyłącznie Woli.</p>
<p>Na Woli łatwo o pomyłkę z wjazdem. Prosta, Towarowa i Kasprzaka mają kilka bram, a parking centrum handlowego bywa podzielony na strefy. Gdy dzwonisz, podaj nazwę obiektu, poziom i kolor auta. Dojazd po Warszawie trwa zwykle 15–20 minut. Działamy 24h, także w święta. Kierowcy mówią po polsku, ukraińsku, rosyjsku i angielsku. Okolica dzielnicy jest opisana na stronie ${a('/pl/dzielnice/wola/', 'pomoc drogowa Wola')}.</p>
${fig('/assets/gallery/awaryjne-otwieranie-samochodow-laweta-innser-warszawa-innser.jpg', 'Otwarcie auta bez uszkodzeń na parkingu na Woli', 796, 1024, 'Narzędzia ślusarskie zamiast siłowego otwierania drzwi')}
<h2>Gdzie na Woli najczęściej zostają kluczyki</h2>
<p>Przy Wola Park kierowcy wysiadają „na chwilę” po zakupy i zamykają drzwi pilotem, a kluczyk zostaje w kabinie albo w torbie na siedzeniu. Przy Browarach i Fabryce Norblina dochodzą parkingi podziemne: telefon nie zawsze łapie zasięg, więc lepiej wyjść do wjazdu i tam czekać. Na osiedlach przy Górczewskiej i Okopowej częsty jest drugi komplet kluczy w domu, ale nie zawsze da się po niego wrócić, gdy dziecko albo pies zostali w aucie. Wtedy liczy się czas i spokojne otwarcie, bez wybijania szyby.</p>
<p>Biurowce przy Prostej i Towarowej mają szlabany. Uprzedź portiernię i podaj numer rejestracyjny. Przy Dworcu Zachodnim nie zostawiaj auta na pasie, jeśli da się zjechać na postój.</p>
<h2>Jak otwieramy bez uszkodzeń</h2>
<p>Używamy narzędzi ślusarskich, nie łomu. Przed pracą prosimy o dokument, który potwierdza, że auto jest Twoje albo że możesz nim dysponować. Bez tego nie otwieramy. Otwarcie bez uszkodzeń kosztuje od 300 zł netto. Kwotę podajemy przed wyjazdem. Jeśli na miejscu okaże się, że zamek jest nietypowy albo drzwi są już uszkodzone, mówimy o tym przed dalszą pracą. Cennik innych usług jest na stronie ${a(priceHref, PRICE_LABEL.pl)}.</p>
<p>Na tej stronie zostajemy przy otwarciu drzwi. ${contacts('pl')}</p>
<p>Kluczyki na Woli zostają w aucie rano przy dostawie, w dzień pod biurem i wieczorem po zakupach. Numer 506-001-057 wystarczy, żeby podać miejsce i usłyszeć czas dojazdu. Nie wyważaj drzwi samodzielnie.</p>`,
      faq: [
        { q: 'Czy otwieracie auto na Woli bez uszkodzeń?', a: 'Tak. Pracujemy narzędziami ślusarskimi. Otwarcie kosztuje od 300 zł netto, wycena przed wyjazdem.' },
        { q: 'Czy dojedziecie na parking Wola Park albo Browarów?', a: 'Tak. Podaj nazwę obiektu, poziom parkingu i kolor auta. W razie słabego zasięgu wyjdź do wjazdu.' },
        { q: 'Czy sprawdzacie dokumenty?', a: 'Tak. Otwieramy auto dopiero wtedy, gdy wiadomo, że możesz nim dysponować.' },
        { q: 'Ile trwa dojazd na Wolę?', a: 'Po Warszawie zwykle 15–20 minut. Dokładny czas zależy od adresu i ruchu.' },
        { q: 'Czy działacie w nocy?', a: 'Tak, 24h, także w święta. Telefon 506-001-057.' },
      ],
    };
  }
  if (id === 'xl-lock-piastow') {
    return {
      title: 'Awaryjne otwieranie samochodu Piastów 24h | 506-001-057 | INNSER',
      h1: 'Awaryjne otwieranie samochodu Piastów 24h',
      desc: 'Awaryjne otwieranie samochodu w Piastowie bez uszkodzeń. Dojazd z Warszawy, praca 24h. INNSER, 506-001-057.',
      heroAlt: 'Awaryjne otwieranie samochodu w Piastowie — INNSER',
      hero: ['/assets/gallery/svc5-awaryjne-otwieranie-auta-warszawa-innser.jpg', 873, 1024],
      districtHref: '/pl/dzielnice/piastow/',
      districtLabel: 'pomoc drogowa Piastów',
      svcHref: '/pl/svc5/',
      svcLabel: 'awaryjne otwieranie auta',
      body: `
<p>Awaryjne otwieranie samochodu w Piastowie dotyczy aut zostawionych pod domem, przy stacji i na parkingu przy granicy z Pruszkowem. Kluczyk zostaje w stacyjce albo w zamkniętym bagażniku, a kierowca stoi na chodniku przy Warszawskiej, 11 Listopada albo Bohaterów Wolności. INNSER dojeżdża z Warszawy i otwiera auto bez uszkodzeń. Ogólny opis jest na stronie ${a('/pl/svc5/', 'awaryjne otwieranie auta')}. Kontekst wezwania pomocy opisuje ${a('/pl/svc1/', 'pomoc drogowa Warszawa')}. Ta strona mówi tylko o Piastowie.</p>
<p>Piastów jest zwarty, ale łatwo pomylić stronę torów i wjazd od DK720. Podaj ulicę, numer i czy auto stoi na posesji, czy przy krawężniku. Dojazd z Warszawy zależy od ruchu na wylocie, zwykle mieści się w podobnym rzędzie co miejskie 15–20 minut, a dokładny czas mówimy przy telefonie. Działamy 24h, także w święta. Rozmawiamy po polsku, ukraińsku, rosyjsku i angielsku. Opis okolicy jest na stronie ${a('/pl/dzielnice/piastow/', 'pomoc drogowa Piastów')}.</p>
${fig('/assets/gallery/awaryjne-otwieranie-samochodow-laweta-innser-warszawa-innser.jpg', 'Otwarcie samochodu bez uszkodzeń w Piastowie', 796, 1024, 'Spokojne otwarcie drzwi zamiast wyważania zamka')}
<h2>Typowe miejsca w Piastowie</h2>
<p>Przy ulicy Warszawskiej auta stają przy sklepach i przystankach. Kierowca wysiada po pieczywo, zamyka drzwi i orientuje się, że kluczyk został w środku. Na 11 Listopada i Bohaterów Wolności częściej chodzi o podjazd pod domem: pilot zadziałał, a kluczyk został w kieszeni kurtki w kabinie. Przy Sienkiewicza i w rejonie centrum zdarza się parking przy budynku wielorodzinnym, gdzie nie widać auta z ulicy. Wtedy pomaga informacja o klatce i kolorze nadwozia.</p>
<p>Bliskość Pruszkowa i Factory Ursus sprawia, że część kierowców wraca z zakupów i odkrywa brak kluczyka dopiero na własnym podjeździe. Nie warto wracać na parking centrum, jeśli auto już stoi w Piastowie — podaj aktualne miejsce. Jeśli w aucie zostało dziecko albo zwierzę, powiedz to od razu. Kolejność wyjazdu ustalamy według sytuacji, nie według samej odległości.</p>
<h2>Otwarcie bez uszkodzeń i cena</h2>
<p>Pracujemy narzędziami ślusarskimi. Nie wybijamy szyby i nie ciągniemy drzwi na siłę. Przed otwarciem sprawdzamy, czy możesz dysponować autem. Awaryjne otwarcie kosztuje od 300 zł netto. Kwotę podajemy przed wyjazdem, bez dopłaty „za miejscowość”, jeśli adres mieści się w uzgodnionej strefie dojazdu. Inne stawki są na stronie ${a(priceHref, PRICE_LABEL.pl)}.</p>
<p>Czasem po otwarciu okazuje się, że światła zostały włączone i auto nie odpali. To już osobna sprawa, ustalana po otwarciu drzwi. Na tej stronie zostajemy przy samym dostępie do kabiny. ${contacts('pl')}</p>
<p>Zadzwoń 506-001-057, podaj ulicę i zostań przy aucie. Nie próbuj otwierać drzwi śrubokrętem.</p>`,
      faq: [
        { q: 'Czy dojeżdżacie do Piastowa otworzyć auto?', a: 'Tak. Podaj ulicę i numer. Czas dojazdu mówimy przy telefonie.' },
        { q: 'Ile kosztuje otwarcie?', a: 'Od 300 zł netto. Wycenę podajemy przed wyjazdem.' },
        { q: 'Czy otwarcie uszkodzi lakier?', a: 'Nie. Używamy narzędzi ślusarskich, bez wyważania drzwi.' },
        { q: 'Co podać przy wezwaniu?', a: 'Ulicę, numer, kolor auta i czy w środku ktoś został. Przygotuj dokument do auta.' },
        { q: 'Czy działacie w nocy?', a: 'Tak, 24h, także w święta.' },
      ],
    };
  }
  return {
    title: 'Odpalanie samochodu Mokotów 24h | 506-001-057 | INNSER',
    h1: 'Odpalanie samochodu Mokotów 24h',
    desc: 'Odpalanie samochodu na Mokotowie, gdy padnie akumulator. Booster, dojazd 15–20 min, praca 24h. INNSER.',
    heroAlt: 'Odpalanie samochodu boosterem na Mokotowie — INNSER',
    hero: ['/assets/gallery/svc3-odpalanie-z-boostera-warszawa-innser.jpg', 934, 1024],
    districtHref: '/pl/dzielnice/mokotow/',
    districtLabel: 'pomoc drogowa Mokotów',
    svcHref: '/pl/svc3/',
    svcLabel: 'odpalanie z boostera',
    body: `
<p>Odpalanie samochodu na Mokotowie jest potrzebne wtedy, gdy po postoju pod blokiem, przy biurze albo na parkingu galerii auto nie kręci. Najczęściej winny jest akumulator: krótka jazda, mróz albo światła zostawione na noc. INNSER dojeżdża z boosterem i uruchamia silnik na miejscu. Ogólny opis tej pracy jest na stronie ${a('/pl/svc3/', 'odpalanie z boostera')}. Szerszy kontekst wezwania opisuje ${a('/pl/svc1/', 'pomoc drogowa Warszawa')}. Ta strona dotyczy tylko Mokotowa.</p>
<p>Mokotów ma kilka różnych rytmów. Służewiec rano zapełnia się autami pracowników, którzy po całym dniu wracają do samochodu z rozładowanym akumulatorem. Przy Puławskiej i Wołoskiej auta stoją wzdłuż ulicy, a kierowca nie chce blokować pasa dłużej niż to konieczne. Na Sadybie i Stegnach problem częściej wychodzi rano pod blokiem. Dojazd po Warszawie trwa zwykle 15–20 minut. Działamy 24h, także w święta. Mówimy po polsku, ukraińsku, rosyjsku i angielsku. Okolica jest opisana na stronie ${a('/pl/dzielnice/mokotow/', 'pomoc drogowa Mokotów')}.</p>
${fig('/assets/gallery/svc3-odpalanie-z-boostera-toyota-noca-innser.jpg', 'Nocne odpalanie auta na Mokotowie', 817, 1024, 'Rozruch po postoju, gdy akumulator nie kręci rozrusznika')}
<h2>Gdzie na Mokotowie najczęściej pada akumulator</h2>
<p>Parkingi biurowe na Służewcu mają szlabany i ochronę. Uprzedź, że przyjedzie pomoc, i podaj numer rejestracyjny. Przy Galerii Mokotów kierowcy wracają z zakupami i zastają ciszę zamiast rozrusznika. Na podziemnym poziomie zasięg bywa słaby, więc lepiej zadzwonić z wjazdu. Przy Dolince Służewieckiej i na uliczkach Starego Mokotowa auta stoją ciasno. Wtedy ważny jest numer miejsca albo opis, przy którym budynku stoi samochód.</p>
<p>Zimą auto, które wieczorem odpaliło, rano tylko cyka. Nie kręć rozrusznikiem wielokrotnie. Zadzwoń i poczekaj. Przy Puławskiej włącz awaryjne i nie wychodź na jezdnię.</p>
<h2>Odpalenie z boostera i cena</h2>
<p>Odpalenie samochodu z boostera kosztuje od 150 zł netto. Kwotę podajemy przed wyjazdem. Booster ma zabezpieczenia i nie zastępuje kabli „od sąsiada”, które przy nowszych autach bywają ryzykowne dla elektroniki. Po rozruchu sprawdzamy, czy silnik trzyma obroty. Jeśli gaśnie od razu, mówimy o tym na miejscu i ustalamy dalszy krok osobno. Inne stawki są na stronie ${a(priceHref, PRICE_LABEL.pl)}.</p>
<p>Nie każdy brak zapłonu to akumulator. Czasem winny jest rozrusznik albo immobilizer. Dlatego przy telefonie pytamy, czy słychać cykanie, czy deska gaśnie i czy światła jeszcze świecą. ${contacts('pl')}</p>
<p>Podaj ulicę i punkt orientacyjny. Numer 506-001-057 wystarczy, żeby zamówić odpalenie. Im szybciej przestaniesz kręcić rozrusznikiem, tym większa szansa na udany rozruch.</p>`,
    faq: [
      { q: 'Ile kosztuje odpalenie auta na Mokotowie?', a: 'Od 150 zł netto. Cenę podajemy przed wyjazdem.' },
      { q: 'Czy dojedziecie na Służewiec i pod Galerię Mokotów?', a: 'Tak. Podaj nazwę obiektu, poziom parkingu i numer rejestracyjny, jeśli jest szlaban.' },
      { q: 'Czy booster jest bezpieczny?', a: 'Tak. Używamy urządzenia z zabezpieczeniami. Nie kręć rozrusznikiem wielokrotnie przed naszym przyjazdem.' },
      { q: 'Ile trwa dojazd?', a: 'Po Warszawie zwykle 15–20 minut, zależnie od adresu i ruchu.' },
      { q: 'Czy działacie w nocy i w święta?', a: 'Tak, 24h. Telefon 506-001-057.' },
    ],
  };
}

const COPY_FN = { cheap: cheapCopy, truck: truckCopy, night: nightCopy };

export function renderExtraPage(route, seg) {
  const copy = route.plOnly ? districtCopy(route.id) : COPY_FN[route.cluster === EXTRA_CLUSTERS.cheap ? 'cheap' : route.cluster === EXTRA_CLUSTERS.truck ? 'truck' : 'night'](seg);
  const lang = seg;
  let more = moreLinks(lang, route.slug);
  if (route.plOnly) {
    const d = districtCopy(route.id);
    more =
      `<li><a href="${d.svcHref}">${esc(d.svcLabel)}</a></li>` +
      `<li><a href="/pl/svc1/">pomoc drogowa Warszawa</a></li>` +
      `<li><a href="${d.districtHref}">${esc(d.districtLabel)}</a></li>` +
      more;
  }
  const html = pageShell({
    id: route.id,
    back: BACK[lang],
    h1: copy.h1,
    heroSrc: copy.hero[0],
    heroAlt: copy.heroAlt,
    heroW: copy.hero[1],
    heroH: copy.hero[2],
    body: copy.body,
    faqTitle: FAQ_H[lang],
    faq: copy.faq,
    moreTitle: MORE_H[lang],
    more,
  });
  return { html, copy };
}

export function extraJsonLd(route, seg, copy) {
  const url = `${SITE}/${seg}/${route.slug}/`;
  const homeName = { ru: 'Главная', uk: 'Головна', pl: 'Strona główna', en: 'Home' }[seg];
  const service = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: copy.h1,
    description: copy.desc,
    url,
    provider: { '@id': `${SITE}/#business` },
    areaServed: { '@type': 'City', name: 'Warszawa' },
  };
  const faq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: copy.faq.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };
  const crumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: homeName, item: `${SITE}/${seg}/` },
      { '@type': 'ListItem', position: 2, name: copy.h1, item: url },
    ],
  };
  return [service, faq, crumbs]
    .map((obj) => `<script type="application/ld+json">${JSON.stringify(obj)}</script>`)
    .join('\n');
}

export function extraSeoLinks(route, seg) {
  const canonical = `${SITE}/${seg}/${route.slug}/`;
  if (route.plOnly) {
    return `<link rel="canonical" id="innser-canonical" href="${canonical}">`;
  }
  const cluster = route.cluster;
  const lines = [
    `<link rel="canonical" id="innser-canonical" href="${canonical}">`,
    `<link rel="alternate" id="innser-href-pl" hreflang="pl" href="${SITE}/pl/${cluster.slugs.pl}/">`,
    `<link rel="alternate" id="innser-href-en" hreflang="en" href="${SITE}/en/${cluster.slugs.en}/">`,
    `<link rel="alternate" id="innser-href-ru" hreflang="ru" href="${SITE}/ru/${cluster.slugs.ru}/">`,
    `<link rel="alternate" id="innser-href-uk" hreflang="uk" href="${SITE}/uk/${cluster.slugs.uk}/">`,
    `<link rel="alternate" id="innser-href-xdefault" hreflang="x-default" href="${SITE}/pl/${cluster.slugs.pl}/">`,
  ];
  return lines.join('\n');
}

export function injectDiscoveryLinks(html, seg, kind) {
  if (html.includes('data-extra-links="1"')) return html;
  const lang = seg;
  const block = (title) =>
    `<div data-extra-links="1"><h2 class="ar-title">${title}</h2><ul class="dist-links">${moreLinks(lang, '')}</ul></div>`;
  if (kind === 'services') {
    return html.replace(
      /(<nav class="svc-hub-links"[\s\S]*?<\/nav>)/,
      `$1\n  ${block(MORE_H[lang])}`
    );
  }
  if (kind === 'svc1' || kind === 'svc6') {
    return html.replace(
      /(<h2 class="ar-title" data-t="svc_more">[\s\S]*?<\/ul>)/,
      `$1\n        ${block(MORE_H[lang])}`
    );
  }
  if (seg === 'pl' && kind === 'svc5') {
    const extra =
      `<div data-extra-links="1"><ul class="dist-links"><li><a href="/pl/awaryjne-otwieranie-samochodu-wola/">Awaryjne otwieranie samochodu Wola</a></li><li><a href="/pl/awaryjne-otwieranie-samochodu-piastow/">Awaryjne otwieranie samochodu Piastów</a></li></ul></div>`;
    return html.replace(/(<h2 class="ar-title" data-t="svc_more">[\s\S]*?<\/ul>)/, `$1\n        ${extra}`);
  }
  if (seg === 'pl' && kind === 'svc3') {
    const extra =
      `<div data-extra-links="1"><ul class="dist-links"><li><a href="/pl/odpalanie-samochodu-mokotow/">Odpalanie samochodu Mokotów</a></li></ul></div>`;
    return html.replace(/(<h2 class="ar-title" data-t="svc_more">[\s\S]*?<\/ul>)/, `$1\n        ${extra}`);
  }
  if (seg === 'pl' && kind === 'wola') {
    return html.replace(
      '</ul>\n<h2 class="ar-title">Wola — obsługujemy również sąsiednie dzielnice:</h2>',
      '<li><a href="/pl/awaryjne-otwieranie-samochodu-wola/">Awaryjne otwieranie samochodu Wola</a></li></ul>\n<h2 class="ar-title">Wola — obsługujemy również sąsiednie dzielnice:</h2>'
    );
  }
  if (seg === 'pl' && kind === 'mokotow') {
    return html.replace(
      /(<ul class="dist-links">[\s\S]*?<\/ul>)/,
      (m) => m.replace('</ul>', '<li><a href="/pl/odpalanie-samochodu-mokotow/">Odpalanie samochodu Mokotów</a></li></ul>')
    );
  }
  if (seg === 'pl' && kind === 'piastow') {
    return html.replace(
      /(<ul class="dist-links">[\s\S]*?<\/ul>)/,
      (m) => m.replace('</ul>', '<li><a href="/pl/awaryjne-otwieranie-samochodu-piastow/">Awaryjne otwieranie samochodu Piastów</a></li></ul>')
    );
  }
  return html;
}

export function sitemapExtraXml(lastmod) {
  const mod = (loc) => (typeof lastmod === 'function' ? lastmod(loc) : lastmod);
  const chunks = [];
  for (const cluster of Object.values(EXTRA_CLUSTERS)) {
    const alts = ['pl', 'en', 'ru', 'uk']
      .map((seg) => `    <xhtml:link rel="alternate" hreflang="${seg}" href="${SITE}/${seg}/${cluster.slugs[seg]}/"/>`)
      .join('\n');
    const xdef = `    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}/pl/${cluster.slugs.pl}/"/>`;
    for (const seg of ['pl', 'en', 'ru', 'uk']) {
      const loc = `${SITE}/${seg}/${cluster.slugs[seg]}/`;
      chunks.push(`  <url>
    <loc>${loc}</loc>
${alts}
${xdef}
    <lastmod>${mod(loc)}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`);
    }
  }
  for (const page of PL_ONLY) {
    const loc = `${SITE}/pl/${page.slug}/`;
    chunks.push(`  <url>
    <loc>${loc}</loc>
    <lastmod>${mod(loc)}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>`);
  }
  return chunks.join('\n');
}

export function extraSlugList() {
  const rows = [];
  for (const seg of ['pl', 'en', 'ru', 'uk']) {
    for (const route of extraRoutesForSeg(seg)) rows.push({ seg, slug: route.slug });
  }
  return rows;
}

import { DEFAULTS } from './booking/landing-price';
import { CURRENCIES, formatPrice } from './booking/price-region';
import { FAQ_ITEMS } from './practice-landing.content';

// JSON-LD визитки kotlarewski.gr: персона, услуга с ценами, FAQ. В index.html —
// граф продукта; визитка подменяет его этим (practicePreviewHtml). Цены — дефолты
// кода, при отдаче landingPriceText ставит цены из админки (№4).

const SITE = 'https://kotlarewski.gr';
const PERSON_ID = `${SITE}/#person`;
const SESSION = 'Индивидуальная онлайн-сессия 50 минут';

/** Утверждённая владельцем формула вместо звания (правило №12, пин — self-title.spec). */
export const PRACTICE_JOB_TITLE = 'Веду практику в подходе схема-терапии';

const person = {
  '@type': 'Person',
  '@id': PERSON_ID,
  name: 'Котляревский Григорий Юрьевич',
  givenName: 'Григорий',
  familyName: 'Котляревский',
  jobTitle: PRACTICE_JOB_TITLE,
  description:
    'Веду практику в подходе схема-терапии и КПТ. Работаю с повторяющимися паттернами – в отношениях, самооценке, хронической тревоге. Онлайн-сессии.',
  url: SITE,
  image: `${SITE}/gregory.jpg`,
  email: 'gregorykot@gmail.com',
  taxID: '450163793969',
  sameAs: ['https://t.me/kotlarewski', 'https://t.me/SchemeHappens'],
  knowsAbout: [
    'Схема-терапия',
    'Когнитивно-поведенческая терапия',
    'КПТ',
    'Психологическое консультирование',
    'Работа с психологическими паттернами',
    'Жизнь после переезда и эмиграция',
    'СДВГ у взрослых',
    'РАС (аутизм) у взрослых',
  ],
};

const offer = (
  name: string,
  description: string,
  price: number,
  c: string,
) => ({
  '@type': 'Offer',
  name,
  description,
  price: String(price),
  priceCurrency: c,
});

const service = {
  '@type': 'ProfessionalService',
  '@id': `${SITE}/#service`,
  name: 'Онлайн-консультации по схема-терапии',
  description:
    'Индивидуальные онлайн-консультации в подходе схема-терапии и КПТ. Работа с паттернами, тревогой, самооценкой, отношениями.',
  url: SITE,
  provider: { '@id': PERSON_ID },
  serviceType: 'Психологическое консультирование',
  areaServed: { '@type': 'Country', name: 'Россия' },
  availableChannel: {
    '@type': 'ServiceChannel',
    serviceUrl: SITE,
    serviceType: 'Онлайн',
  },
  offers: [
    offer(
      'Вводная встреча',
      'Первая встреча 15 минут – бесплатно, без обязательств',
      0,
      'RUB',
    ),
    ...CURRENCIES.map((c) => offer('Онлайн-сессия', SESSION, DEFAULTS[c], c)),
  ],
};

const faq = {
  '@type': 'FAQPage',
  '@id': `${SITE}/#faq`,
  mainEntity: FAQ_ITEMS.map((f) => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: {
      '@type': 'Answer',
      text: f.a.replace('{PRICE}', formatPrice(DEFAULTS.RUB, 'RUB')),
    },
  })),
};

/** Граф визитки — тот же FAQ, что видит человек (FAQ_ITEMS). */
export const PRACTICE_GRAPH = {
  '@context': 'https://schema.org',
  '@graph': [person, service, faq],
};

const LD = /<script type="application\/ld\+json">[\s\S]*?<\/script>/;

/** index.html с графом визитки вместо графа продукта; `<` экранирован, чтобы текст не закрыл тег. */
export function withPracticeJsonLd(html: string): string {
  const json = JSON.stringify(PRACTICE_GRAPH).replace(/</g, '\\u003c');
  return html.replace(
    LD,
    () => `<script type="application/ld+json">${json}</script>`,
  );
}

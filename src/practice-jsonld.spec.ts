// Граф визитки ↔ источники и граф продукта в index.html (правило №4): до 2026-12
// граф визитки стоял в webapp/index.html и уходил на все страницы schemehappens.ru.
import { readFileSync } from 'fs';
import { join } from 'path';
import { DEFAULTS } from './booking/landing-price';
import { formatPrice } from './booking/price-region';
import { FAQ_ITEMS } from './practice-landing.content';
import { PRACTICE_GRAPH, withPracticeJsonLd } from './practice-jsonld';

interface LdNode {
  '@type': string;
  '@id'?: string;
  name?: string;
  price?: string;
  priceCurrency?: string;
  offers?: LdNode[];
  author?: { '@id': string };
  sameAs?: string[];
  mainEntity?: { name: string; acceptedAnswer: { text: string } }[];
}

const source = readFileSync(
  join(__dirname, '..', 'webapp', 'index.html'),
  'utf8',
);
const graphOf = (html: string): LdNode[] => {
  const all = [
    ...html.matchAll(
      /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,
    ),
  ];
  expect(all).toHaveLength(1);
  return (JSON.parse(all[0][1]) as { '@graph': LdNode[] })['@graph'];
};
const byType = (nodes: LdNode[], t: string) =>
  nodes.find((n) => n['@type'] === t);

describe('JSON-LD: продукт в файле, визитка — подменой', () => {
  it('в index.html — граф продукта с автором по @id визитки, без услуг и FAQ', () => {
    const nodes = graphOf(source);
    expect(nodes.map((n) => n['@type'])).toEqual([
      'WebSite',
      'SoftwareApplication',
      'Person',
    ]);
    const app = byType(nodes, 'SoftwareApplication');
    expect(app?.author?.['@id']).toBe('https://kotlarewski.gr/#person');
    expect(app?.offers).toMatchObject({ price: '0' });
    expect(source).not.toMatch(/ProfessionalService|FAQPage/);
  });

  it('визитка: блок заменён целиком, граф — PRACTICE_GRAPH', () => {
    const page = withPracticeJsonLd(source);
    expect(graphOf(page)).toEqual(PRACTICE_GRAPH['@graph']);
    expect(page).not.toContain('SoftwareApplication');
  });

  it('персона визитки: sameAs — Telegram и профили на площадках', () => {
    const person = byType(graphOf(withPracticeJsonLd(source)), 'Person');
    const hosts = person?.sameAs?.map((u) => new URL(u).hostname);
    expect(hosts).toEqual([
      't.me',
      't.me',
      'vk.ru',
      'dzen.ru',
      'teletype.in',
      'yandex.ru',
      'www.avito.ru',
    ]);
  });

  it('офферы сессии — дефолты кода по каждой валюте', () => {
    const service = byType(
      graphOf(withPracticeJsonLd(source)),
      'ProfessionalService',
    );
    const session = service?.offers?.filter((o) => o.name === 'Онлайн-сессия');
    expect(
      Object.fromEntries(
        session!.map((o) => [o.priceCurrency, Number(o.price)]),
      ),
    ).toEqual(DEFAULTS);
  });

  it('FAQPage — видимый FAQ визитки, цена в рублях подставлена', () => {
    const faq = byType(graphOf(withPracticeJsonLd(source)), 'FAQPage');
    expect(faq?.mainEntity?.map((q) => q.name)).toEqual(
      FAQ_ITEMS.map((i) => i.q),
    );
    const texts = faq!.mainEntity!.map((q) => q.acceptedAnswer.text).join('\n');
    expect(texts).not.toContain('{PRICE}');
    expect(texts).toContain(formatPrice(DEFAULTS.RUB, 'RUB'));
  });
});

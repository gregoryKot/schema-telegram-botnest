// Реплики справочника пересказаны своими словами (аудит 2026-12, C-5): длинных кавычек нет,
// общих с цитатами карт `docs/guide-sources/` 8-грамм не становится больше.
import { describe, it, expect } from 'vitest';
import {
  countByKey,
  guideFieldsBothForms,
  longQuotes,
  mapQuoteGrams,
  quoteGrams,
  sharedGrams,
} from './guideEntries.test-helpers';

/** Поле → число общих 8-грамм. Только убывает: пересказал — убери строку или опусти число. */
const SHARED_GRAMS_BASELINE: Record<string, number> = {
  // Название заметки и название рабочего листа книги: имя, а не реплика.
  'anger_modes_differentiation.title': 1,
  'angry_protector.more': 4,
};

/** Поле → число кавычек длиннее 15 слов. Только убывает. */
const LONG_QUOTES_BASELINE: Record<string, number> = {};

const fields = guideFieldsBothForms();

/** Что именно найдено сверх списка — в сообщении упавшей проверки. */
function over(
  found: [string, string][],
  baseline: Record<string, number>,
): string {
  const counts = countByKey(found);
  const lines = found
    .filter(([key]) => counts[key] > (baseline[key] ?? 0))
    .map(([key, item]) => `${key}: ${item}`);
  return [...new Set(lines)].sort().join('\n');
}

describe('детекторы близости к книге', () => {
  const book =
    'Шаг первый. «Мне важно, чтобы вы остались сегодня до самого конца нашей встречи» — и пауза.';

  it('длинная кавычка: краснеет на 16 словах, молчит на 15', () => {
    const w = (n: number) =>
      Array.from({ length: n }, (_, i) => `слово${i}`).join(' ');
    expect(longQuotes(`Терапевт говорит: «${w(16)}».`)).toHaveLength(1);
    expect(
      longQuotes(`Терапевт говорит: «${w(15)}». И ещё «${w(3)}».`),
    ).toEqual([]);
  });

  it('8-грамма: ловит реплику из карты со сменой регистра, «ё» и метки; пересказ проходит', () => {
    const quoted = quoteGrams(book);
    expect(
      sharedGrams(
        'Сказать: МНЕ важно, чтобы вы остались [Райс, гл. 2] сегодня до самого.',
        quoted,
      ),
    ).toEqual(['мне важно чтобы вы остались сегодня до самого']);
    expect(
      sharedGrams(
        'Попросить клиента не уходить, пока встреча не закончится.',
        quoted,
      ),
    ).toEqual([]);
  });

  it('8-граммы берутся только из кавычек карты, не из пересказа вокруг', () => {
    expect(
      quoteGrams(
        'Райс просит клиента пообещать, что он не уйдёт с сессии раньше времени.',
      ).size,
    ).toBe(0);
  });
});

describe('справочник не повторяет формулы книг', () => {
  it('карты прочитаны, поля собраны', () => {
    expect(mapQuoteGrams().size).toBeGreaterThan(500);
    expect(fields.length).toBeGreaterThan(10000);
  });

  it('кавычек длиннее 15 слов не больше, чем в списке', () => {
    const found = fields.flatMap((f) =>
      longQuotes(f.text).map((q): [string, string] => [f.key, q]),
    );
    expect(countByKey(found), over(found, LONG_QUOTES_BASELINE)).toEqual(
      LONG_QUOTES_BASELINE,
    );
  });

  it('общих с цитатами карт 8-грамм не больше, чем в списке', () => {
    const quoted = mapQuoteGrams();
    const found = fields.flatMap((f) =>
      sharedGrams(f.text, quoted).map((g): [string, string] => [f.key, g]),
    );
    expect(countByKey(found), over(found, SHARED_GRAMS_BASELINE)).toEqual(
      SHARED_GRAMS_BASELINE,
    );
  });
});

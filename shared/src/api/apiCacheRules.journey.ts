import type { Rule } from './apiCacheRules.kit';

// Источники «Моего пути» (src/bot/journey.service.ts): любая запись/правка/
// удаление в них сбрасывает и ленту со счётчиками (№4). Пример-адрес на
// каждую мутацию — по нему же сверяет тест; новый источник — строка здесь.
export const JOURNEY_SOURCE_MUTATIONS: ReadonlyArray<
  readonly [Rule['method'], string]
> = [
  ['POST', '/api/note'],
  ['POST', '/api/rating'],
  ['DELETE', '/api/rating'],
  ['POST', '/api/practices'],
  ['DELETE', '/api/practices/7'],
  ['POST', '/api/practice-session'],
  ['POST', '/api/plan'],
  ['POST', '/api/plan/7/checkin'],
  ['POST', '/api/childhood-ratings'],
  ...(['schema', 'mode', 'gratitude'] as const).flatMap(
    (k) =>
      [
        ['POST', `/api/diary/${k}`],
        ['DELETE', `/api/diary/${k}/7`],
      ] as const,
  ),
  ['POST', '/api/schema-notes'],
  ['POST', '/api/mode-notes'],
  ['DELETE', '/api/mode-notes/x'],
  // Слова себе — счётчик selfAnswers (journey-self-answers.ts).
  ['POST', '/api/phrase-checks'],
  ['PATCH', '/api/phrase-checks/7'],
  ['DELETE', '/api/phrase-checks/7'],
  ['POST', '/api/self-answers'],
  ['DELETE', '/api/self-answers/7'],
  // Факт «план сохранён» — шаг пути (journey-path-facts.ts).
  ['POST', '/api/hard-day-plan'],
  ['DELETE', '/api/hard-day-plan'],
  ['POST', '/api/belief-checks'],
  ['DELETE', '/api/belief-checks/7'],
  ['POST', '/api/letters'],
  ['PATCH', '/api/letters/7'],
  ['DELETE', '/api/letters/7'],
  ['POST', '/api/flashcards'],
  ['DELETE', '/api/flashcards/7'],
  ['POST', '/api/safe-place'],
];

const JOURNEY = '/api/journey';

export const withJourney = (rules: Rule[]): Rule[] =>
  rules.map((r) =>
    JOURNEY_SOURCE_MUTATIONS.some(
      ([m, u]) => m === r.method && r.pattern.test(u),
    )
      ? {
          ...r,
          targets: (m, b) => {
            const t = r.targets?.(m, b) ?? [];
            return t.includes(JOURNEY) ? t : [...t, JOURNEY];
          },
        }
      : r,
  );

// Слова терапевта: каким вопросом ищут лист, в названии которого этих слов нет («чем схема отличается от режима»).
// Фраза — начала слов через пробел, порядок не важен; подходит, когда в запросе есть каждое. На экран не выводится.
import { normalizeSearchText } from '../utils/searchNormalize';

const PHRASES: Record<string, readonly string[]> = {
  'note:first_session': [
    'перв сесси',
    'перв встреч',
    'перв консультац',
    'перв прием',
  ],
  'note:schema_vs_mode_vs_belief': [
    'схем режим отлич',
    'схем режим разниц',
    'схем режим различ',
    'схем режим одно',
    'что такое схем',
    'что такое режим',
  ],
  'note:angry_client': [
    'клиент злит',
    'клиент крич',
    'клиент раздраж',
    'клиент груб',
    'клиент недовол',
    'клиент агресс',
  ],
  'note:silent_client': [
    'клиент молч',
    'молчит',
    'молчание',
    'говор не знаю',
    'отвеча не знаю',
    'клиент не знаю',
    'клиент не отвеча',
  ],
  'note:advice_seeking': [
    'прос совет',
    'ждет совет',
    'хочет совет',
    'клиент совет',
    'дава совет',
    'дать совет',
  ],
  'note:homework_not_done': ['не домашн', 'не выполн задан', 'не дела задан'],
  'note:chatting': ['много говор', 'болта', 'не по делу', 'уход от темы'],
  'note:same_behavior_by_schema': ['опазд', 'опозд'],
  'note:avoidant_dropout_prevention': [
    'пропуска сесси',
    'пропуска встреч',
    'отменя сесси',
    'отменя встреч',
    'не приходит',
  ],
  'note:premature_ending': [
    'уйти из терапи',
    'уходит из терапи',
    'брос терапи',
    'прекра терапи',
    'законч терапи',
  ],
  'note:imagery_avoidance': ['не вид образ', 'не представ'],
  'technique:rupture_repair': ['обид на меня', 'обесценива меня', 'разрыв'],
  'technique:critic_argument_complexity': [
    'критик не подда',
    'критик сильнее',
    'критик не уход',
    'критик спор',
  ],
  'technique:imagery_rescripting': ['имагин'],
  'phase:assessment': ['переход оценк работ', 'законч оценк', 'сколько оценк'],
  'phase:progress_markers': ['есть прогресс', 'понять помога'],
  'phase:stuck_reasons': [
    'нет прогресс',
    'нет результат',
    'не двига',
    'топч',
    'застря',
    'ничего не меня',
  ],
};

/** Запрос целиком из этих слов; рядом с другим словом («покинутость, с чего начать») они не в счёт. */
const WHOLE_QUERY: Record<string, readonly string[]> = {
  'phase:overview': [
    'с чего начат',
    'с чего начина',
    'что дальше',
    'что потом',
  ],
  'note:silent_client': ['не знаю'],
  'note:advice_seeking': ['что мне делать'],
};

const words = (text: string) =>
  normalizeSearchText(text)
    .split(/[^a-zа-я0-9]+/)
    .filter(Boolean);
/** Короткое слово («не», «из») сверяется целиком, иначе «не» нашлось бы в «неделе». */
const SHORT = 3;
const fits = (word: string, root: string) =>
  root.length <= SHORT ? word === root : word.startsWith(root);

const split = (table: Record<string, readonly string[]>) =>
  new Map(
    Object.entries(table).map(([key, list]) => [
      key,
      list.map((phrase) => phrase.split(' ')),
    ]),
  );
const phrases = split(PHRASES);
const whole = split(WHOLE_QUERY);

/** Сколько слов вопроса узнал лист (короткие не в счёт); ни одна фраза не подошла — 0. */
export function searchPhraseWords(
  kind: string,
  id: string,
  query: string,
): number {
  const key = `${kind}:${id}`;
  const own = phrases.get(key);
  const alone = whole.get(key);
  if (!own && !alone) return 0;
  const asked = words(query);
  const all = (roots: string[]) =>
    roots.every((root) => asked.some((word) => fits(word, root)));
  const hits = [
    ...(own ?? []).filter(all),
    ...(alone ?? []).filter((r) => r.length === asked.length && all(r)),
  ];
  return Math.max(
    0,
    ...hits.map((roots) => roots.filter((r) => r.length >= SHORT).length),
  );
}

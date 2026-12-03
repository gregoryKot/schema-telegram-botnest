// Пределы длины пользовательского текста на фронтах — зеркало
// `src/utils/text-limits.ts` бэкенда (имя в имя, значение в значение).
// Расхождение двух файлов роняет `src/utils/text-limits.parity.spec.ts`.
//
// Лимит один и стоит в DTO сервера: превышение там — 400 (раньше хвост резался
// молча, backend#29). Поле ввода берёт `maxLength` отсюда, `CharCounter` — остаток.
export const SESSION_NOTE_MAX = 10000; // заметка терапевта по сессии
export const CLIENT_MEMO_MAX = 5000; // заметка терапевта «О клиенте» в карточке
export const DAY_NOTE_MAX = 500; // заметка к дню в трекере (счётчик «N/500» в обоих фронтах)
export const DIARY_FIELD_MAX = 10000; // поле записи дневника / пункт благодарности
export const PRACTICE_TEXT_MAX = 200; // своя практика в плане
export const BOOKING_SLOT_MESSAGE_MAX = 2000; // запись на слот (/api/booking/book): запрос
export const MODE_MAP_TITLE_MAX = 120; // название карты режимов
export const MODE_MAP_NODE_TEXT_MAX = 2000; // карта режимов: любая строка узла или связи (название, заметка, ответ Здорового Взрослого, подпись стрелки)
export const CONCEPT_FIELD_TEXT_MAX = 5000; // концептуализация, вид «Поля»: каждое текстовое поле (цели, ранний опыт, триггеры…)
export const CONCEPT_MODE_ALIAS_MAX = 80; // графическая концептуализация: как режим называет клиент
export const CONCEPT_MODE_TEXT_MAX = 1000; // графическая концептуализация: истоки / проявления / работа с режимом
export const CONCEPT_SCHEMA_TEXT_MAX = 1000; // графическая концептуализация: убеждение схемы / как нарушалась потребность
export const CONCEPT_TECHNIQUE_MARKS_MAX = 50; // графическая концептуализация: отметок «Делали сегодня» у одной связи режима или схемы (худшее тело запроса < потолка, concept-save.dto.spec.ts)
export const CONCEPT_SCHEMA_IDS_MAX = 40; // концептуализация: схем в общем списке (в форме Янга 18, потолок — ради худшего тела запроса)
export const CUSTOM_MODE_NAME_MAX = 80; // название своего режима на карте
export const CUSTOM_MODE_EMOJI_MAX = 8; // значок своего режима
export const THERAPIST_REQUEST_NAME_MAX = 100; // заявка «Я психолог»: ФИО
export const THERAPIST_REQUEST_QUAL_MAX = 500; // заявка «Я психолог»: квалификация
export const THERAPIST_REQUEST_CONTACTS_MAX = 200; // заявка «Я психолог»: контакты
export const THERAPIST_REQUEST_MESSAGE_MAX = 1000; // заявка «Я психолог»: сообщение админу
export const BOOKING_NAME_MAX = 100; // заявка с сайта: имя
export const BOOKING_CONTACT_MAX = 100; // заявка с сайта: контакт
export const BOOKING_MESSAGE_MAX = 500; // заявка с сайта: запрос
export const BOOKING_SOURCE_MAX = 200; // заявка с сайта: откуда (leadSource())
export const CLIENT_NAME_MAX = 100; // имя/псевдоним клиента у терапевта (добавление офлайн-клиента и переименование)
export const TASK_TEXT_MAX = 10000; // «Своё задание»: текст задания (терапевта клиенту или своей цели)
export const EXERCISE_TEXT_MAX = 3000; // упражнения: проверка убеждения (мысль, доказательство, новый взгляд), разбор фразы критика (фраза и ответ), флешкарта (отклик и шаг)
export const NOTE_CARD_FIELD_MAX = 3000; // карточка схемы или режима: каждое поле (триггеры, чувства, голос, истоки…)
export const LETTER_TEXT_MAX = 10000; // письмо себе в детстве
export const SAFE_PLACE_TEXT_MAX = 10000; // безопасное место: описание целиком (общее впечатление и органы чувств одной строкой)

/** С какой доли заполнения показывать остаток: до этого счётчик — шум. */
export const COUNTER_FROM_RATIO = 0.8;

export interface CharCounterState {
  /** Сколько знаков ещё можно ввести (не меньше нуля). */
  left: number;
  /** Предел достигнут: дальше браузер ввод не пропустит. */
  atLimit: boolean;
}

/**
 * Состояние счётчика остатка. `null` — рано показывать: человеку с короткой
 * заметкой цифра ни к чему, а вот перед границей она обязана быть видна.
 * `always` — короткое поле, где предел часть замысла (заметка к дню, «N/500»):
 * счётчик виден с первого знака.
 */
export function charCounterState(
  length: number,
  max: number,
  always = false,
): CharCounterState | null {
  if (!always && length < Math.floor(max * COUNTER_FROM_RATIO)) return null;
  const left = Math.max(0, max - length);
  return { left, atLimit: left === 0 };
}
export const PLAN_ITEM_TEXT_MAX = 5000; // пункт плана работы с клиентом (рубрика справочника целиком помещается)
export const GUIDE_MARK_NOTE_MAX = 1000; // «Про клиента» из справочника: строка «как это у него»
export const GUIDE_MARK_SNAPSHOT_MAX = 20000; // «Про клиента»: текст раздела справочника на момент отметки
export const GUIDE_MARK_FRAGMENT_MAX = 3000; // «Про клиента»: выделенный в справочнике фрагмент (лежит в snapshot)
export const CONCEPT_COPING_NOTE_MAX = 300; // схема случая: «как это у клиента» к стилю копинга схемы (отметка «Про клиента» из «Справочника»)
export const CONSENT_DOC_MAX = 64; // заявка с сайта: идентификатор принятого документа (не ввод человека)

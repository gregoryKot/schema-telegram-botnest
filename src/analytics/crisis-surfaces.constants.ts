// Экран, где показалась кризисная карточка (meta.surface для crisis_*): только
// перечислимый источник, без свободного текста (правило №7). Файл — правило №10.
//   schema, mode — заметка к схеме / к режиму;
//   gratitude    — практика благодарности;
//   note, practice — дневниковая заметка / упражнение-практика;
//   letter       — письмо себе (упражнение-письмо);
//   safe_place   — безопасное место;
//   weekly       — вопрос недели;
//   belief_check — проверка убеждения;
//   flashcard    — карточки-упражнения (schema flashcard);
//   task         — своё задание/цель (TaskCreateSheet, тип custom);
//   phrase_check — «Критик или забота?» (PhraseCheck, RewriteStep, HistoryCard);
//   search       — запрос в общем поиске (CommandPalette);
//   booking      — поле «Запрос» и экран «Заявка отправлена» на визитке;
//   bot, max     — свободный текст боту в Telegram / в MAX.
export const CRISIS_SURFACES = [
  'schema',
  'mode',
  'gratitude',
  'note',
  'practice',
  'letter',
  'safe_place',
  'weekly',
  'belief_check',
  'flashcard',
  'task',
  'phrase_check',
  'self_answer',
  'hard_day_plan',
  'search',
  'booking',
  'bot',
  'max',
] as const;

/**
 * Другие переводы названий схем, живущие в текстах. Где вариант не различает пару схем сайта, id —
 * через «|»: связью считается любая из двух.
 */
export const SCHEMA_NAME_VARIANTS: readonly { id: string; name: string }[] = [
  { id: 'emotional_deprivation', name: 'Эмоциональная депривированность' },
  { id: 'enmeshment', name: 'Запутанность' },
  {
    id: 'emotional_inhibition|emotion_inhibition_fear',
    name: 'Подавление эмоций',
  },
  {
    id: 'emotional_inhibition|emotion_inhibition_fear',
    name: 'Подавленность эмоций',
  },
  { id: 'punitiveness_self|punitiveness_others', name: 'Пунитивность' },
];

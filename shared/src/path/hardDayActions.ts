// «Что сделать» в плане на трудный день: один список для экрана и проверки на сервере.
export const HARD_DAY_ACTIONS = [
  { id: 'write_close', label: 'Написать близкому' },
  { id: 'walk', label: 'Пройтись' },
  { id: 'breathe', label: 'Подышать' },
] as const;

export const HARD_DAY_ACTION_IDS: string[] = HARD_DAY_ACTIONS.map((a) => a.id);

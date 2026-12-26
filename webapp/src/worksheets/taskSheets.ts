import { taskRoute } from '../../../shared/src/tasks/taskRoute';
import type { SheetRequest } from './sheets/request';

/** Пункт выбора, когда у задания несколько листов. */
export interface SheetOption { label: string; request: SheetRequest }

const one = (request: SheetRequest): SheetOption[] => [{ label: 'Бланк', request }];

export const MODE_DIARY_SHEETS: SheetOption[] = [
  { label: 'На одну ситуацию', request: { id: 'mode_diary' } },
  { label: 'На неделю', request: { id: 'mode_week' } },
];

/** Бланки задания. Пусто — у теста схем: он считается в приложении, бумажного вида нет. */
export function taskSheets(task: { type: string; text: string }): SheetOption[] {
  const route = taskRoute(task as Parameters<typeof taskRoute>[0]);
  switch (route.kind) {
    case 'exercise':
      return one({ id: ({ belief_check: 'belief', letter_to_self: 'letter', safe_place: 'safe', flashcard: 'flashcard' } as const)[route.exercise] });
    case 'schema': return one({ id: 'schema', schemaId: route.id });
    case 'mode': return one({ id: 'mode', modeId: route.id });
    case 'childhood_wheel': return one({ id: 'wheel' });
    case 'tracker': return one({ id: 'tracker_week' });
    case 'diary':
      if (task.type === 'mode_diary') return MODE_DIARY_SHEETS;
      if (task.type === 'schema_diary') return one({ id: 'schema_diary' });
      return [
        { label: 'Дневник режимов, одна ситуация', request: { id: 'mode_diary' } },
        { label: 'Дневник режима на неделю', request: { id: 'mode_week' } },
        { label: 'Дневник схем', request: { id: 'schema_diary' } },
        { label: 'Дневник благодарности', request: { id: 'gratitude' } },
      ];
    case 'self': return task.text.trim() ? one({ id: 'own_task', text: task.text.trim() }) : [];
    case 'ysq':
    case 'none': return [];
  }
}

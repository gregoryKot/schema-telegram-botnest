import type { ModeDiaryEntry } from '../types';
import { MODE_DIARY_SHEETS, type SheetOption } from './taskSheets';

/** Листы сохранённой записи режима: с ответами и пустые бланки (на новой записи кнопки нет). */
export const modeEntrySheets = (answers: ModeDiaryEntry): SheetOption[] => [
  { label: 'С ответами', request: { id: 'mode_diary', answers } },
  ...MODE_DIARY_SHEETS.map((s) => ({ ...s, label: `Пустой бланк ${s.label.toLowerCase()}` })),
];

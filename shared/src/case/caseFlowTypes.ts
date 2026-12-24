/** Общая часть записи «Разбора случая» (правило №3): что уходит в карточку режима. */
import type { ModeNoteField } from '../notes/types';

/** Поля, которые разбор пишет в карточку режима только в пустое место: один
 *  момент дополняет портрет, а не переписывает его (QA 2026-11, К1). Имя части
 *  (alias) дают явно на шаге «Как назовёшь» — оно обновляется как обычно. */
export const CASE_CARD_FILL: ModeNoteField[] = [
  'triggers',
  'feelings',
  'behavior',
];

/** Тело onSaveCard — карточка режима (UserModeNote, частичный апсерт). */
export interface CaseCardBody {
  modeId: string;
  alias?: string;
  triggers?: string;
  feelings?: string;
  behavior?: string;
  fillIfEmpty: ModeNoteField[];
}

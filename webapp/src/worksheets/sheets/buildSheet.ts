import type { Sheet } from '../types';
import type { SheetTr } from './day';
import type { SheetRequest } from './request';
import { flashcardSheet, modeSheet, schemaSheet } from './cards';
import { caseSheet } from './case';
import { beliefSheet, letterSheet, phraseSheet, safeSheet, warmSheet, wheelSheet } from './exercises';
import { gratitudeSheet, modeDiarySheet, modeWeekSheet, ownTaskSheet, schemaDiarySheet, trackerWeekSheet } from './diaries';

/** Описание листа по запросу. Новый id без ветки не соберётся: switch полный. */
export function buildSheet(r: SheetRequest, tr: SheetTr): Sheet {
  switch (r.id) {
    case 'belief': return beliefSheet(r, tr);
    case 'schema': return schemaSheet(r, tr);
    case 'mode': return modeSheet(r, tr);
    case 'letter': return letterSheet(r, tr);
    case 'safe': return safeSheet(r, tr);
    case 'wheel': return wheelSheet(r, tr);
    case 'warm': return warmSheet(r, tr);
    case 'phrase': return phraseSheet(r, tr);
    case 'flashcard': return flashcardSheet(tr);
    case 'schema_diary': return schemaDiarySheet(r, tr);
    case 'mode_diary': return modeDiarySheet(r, tr);
    case 'mode_week': return modeWeekSheet(tr);
    case 'gratitude': return gratitudeSheet(r);
    case 'tracker_week': return trackerWeekSheet(tr);
    case 'case': return caseSheet(r);
    case 'own_task': return ownTaskSheet(r);
  }
}

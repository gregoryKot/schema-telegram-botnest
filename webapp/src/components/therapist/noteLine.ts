import type { TherapistNote } from '../../api';
import { workTitle } from '../../../../shared/src/therapy/sessionWork/names';
import { notePreview } from './sessionArchiveModel';

/** Строка свёрнутой записи: первая фраза, а без текста — что делали. */
export const noteLine = (note: Pick<TherapistNote, 'text' | 'work'>): string =>
  notePreview(note.text ?? '') || (note.work ?? []).map(workTitle).join(', ');
